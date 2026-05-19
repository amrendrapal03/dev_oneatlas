// =============================================================================
// apps/api/src/app/api/v1/orgs/[orgId]/projects/[projectId]/generate/route.ts
//
// POST /api/v1/orgs/:orgId/projects/:projectId/generate
//   Triggers AI code generation for a project.
//   Streams progress back to the client via Server-Sent Events (SSE).
//
// GET  /api/v1/orgs/:orgId/projects/:projectId/generate
//   Returns the current generation status (for polling fallback).
// =============================================================================

export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { prisma } from "@oneatlas/db";
import { z } from "zod";
import {
  NotFoundError,
  ConflictError,
  RATE_LIMITS,
} from "@oneatlas/shared";
import { diagnoseError, gateway } from "@oneatlas/ai";
import { requireOrgMember } from "../../../../../../../../lib/auth";
import { errorResponse, ok } from "../../../../../../../../lib/response";
import { createAuditLog } from "@oneatlas/db";
import { captureGenerationCompleted } from "../../../../../../../../lib/analytics";

interface RouteContext {
  params: Promise<{ orgId: string; projectId: string }>;
}

const generateSchema = z.object({
  prompt: z.string().min(10).max(8000),
  model: z.enum(["FAST", "SMART"]).default("SMART"),
  // Optionally regenerate only specific parts
  regenerateParts: z
    .array(z.enum(["schema", "pages", "api", "workflows", "all"]))
    .default(["all"]),
});

// ── GET — check generation status ────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { orgId, projectId } = await params;
    const auth = await requireOrgMember(orgId);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        orgId: true,
        status: true,
        metadata: true,
        generatedCode: true,
        updatedAt: true,
      },
    });

    if (!project || project.orgId !== auth.orgId) {
      throw new NotFoundError("Project");
    }

    const meta = (project.metadata as Record<string, unknown>) ?? {};

    return ok({
      projectId: project.id,
      status: project.status,
      generationStatus: meta.generationStatus ?? "idle",
      generatedAt: meta.generatedAt ?? null,
      hasCode: !!project.generatedCode,
      lastUpdated: project.updatedAt,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// ── POST — trigger AI generation (SSE stream) ─────────────────────────────────
export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { orgId, projectId } = await params;
    const auth = await requireOrgMember(orgId, "MEMBER");
    const body = generateSchema.parse(await req.json());

    // Verify project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, orgId: true, status: true, metadata: true },
    });

    if (!project || project.orgId !== auth.orgId) {
      throw new NotFoundError("Project");
    }

    if (project.status === "DELETED") {
      throw new NotFoundError("Project");
    }

    // Guard: only one generation at a time
    const meta = (project.metadata as Record<string, unknown>) ?? {};
    if (meta.generationStatus === "running") {
      throw new ConflictError(
        "Generation is already in progress for this project."
      );
    }

    // Mark as running before streaming starts
    await prisma.project.update({
      where: { id: projectId },
      data: {
        metadata: {
          ...(meta as object),
          generationStatus: "running",
          generationStartedAt: new Date().toISOString(),
          generationPrompt: body.prompt,
        } as any,
        status: "ACTIVE",
      },
    });

    await createAuditLog({
      orgId: auth.orgId,
      userId: auth.userId,
      projectId,
      action: "project.generation.started",
      metadata: { model: body.model, parts: body.regenerateParts },
    });

    // ── Build the SSE stream ─────────────────────────────────────────────────
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          controller.enqueue(
            encoder.encode(
              `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
            )
          );
        };

        try {
          send("status", { step: "init", message: "Starting AI generation…" });
          send("progress", { phase: "init", completed: 0, total: 5 });

          const systemPrompt = `You are OneAtlas, an expert full-stack code generator.
Generate a complete, production-ready web application based on the user's prompt.

Respond ONLY with a JSON object matching this schema — no markdown, no explanation:
{
  "schema": { /* Prisma schema additions as string */ },
  "pages": [{ "path": string, "component": string, "description": string }],
  "apiRoutes": [{ "path": string, "method": string, "handler": string }],
  "metadata": { "title": string, "description": string, "techStack": string[] }
}`;

          send("status", { step: "ai", message: "Calling AI model…" });
          send("progress", { phase: "ai", completed: 1, total: 5 });

          const aiResult = await gateway.completeJson<Record<string, unknown>>({
            tier: body.model === "FAST" ? "fast" : "smart",
            systemPrompt,
            messages: [{ role: "user", content: body.prompt }],
            jsonMode: true,
            maxTokens: 8000,
            onProviderSelected: ({ provider, attempt, totalProviders, providerOrder }) => {
              send("provider", {
                provider,
                attempt,
                totalProviders,
                providerOrder,
                message: `Using ${provider.toUpperCase()} (${attempt}/${totalProviders})`,
              });
            },
            onProviderRetry: ({ provider, attempt, maxRetries, delayMs, diagnostic }) => {
              send("retry", {
                provider,
                attempt,
                maxRetries,
                delayMs,
                diagnostic,
                message: `${provider.toUpperCase()} transient failure (${diagnostic.code}); retrying in ${delayMs}ms.`,
              });
            },
            onFallback: (failedProvider, err, nextProvider, diagnostic) => {
              const diagnosis = diagnostic ?? diagnoseError(err);
              const nextMsg = nextProvider
                ? `Falling back to ${nextProvider.toUpperCase()}...`
                : "No further fallbacks configured.";

              send("fallback", {
                failedProvider,
                nextProvider: nextProvider ?? null,
                diagnostic: diagnosis,
                retryable: diagnosis.retryable,
                message: `${failedProvider.toUpperCase()} failed: ${diagnosis.message} ${nextMsg}`,
              });
            },
          });

          send("status", { step: "parsing", message: "Parsing generated code…" });
          send("progress", { phase: "parsing", completed: 3, total: 5 });

          const generatedCode = aiResult.data;

          send("status", { step: "saving", message: "Saving to database…" });
          send("progress", { phase: "saving", completed: 4, total: 5 });

          // Persist generated code
          await prisma.project.update({
            where: { id: projectId },
            data: {
              generatedCode: generatedCode as any,
              prompt: body.prompt,
              metadata: {
                ...(meta as object),
                generationStatus: "done",
                generatedAt: new Date().toISOString(),
                generationPrompt: body.prompt,
                generationProvider: aiResult.provider,
                generationModel: aiResult.model,
                title: (generatedCode.metadata as Record<string, unknown>)
                  ?.title,
                description: (
                  generatedCode.metadata as Record<string, unknown>
                )?.description,
              } as any,
            },
          });

          await createAuditLog({
            orgId: auth.orgId,
            userId: auth.userId,
            projectId,
            action: "project.generation.completed",
            metadata: {
              model: aiResult.model,
              provider: aiResult.provider,
              pageCount: (generatedCode.pages as unknown[])?.length ?? 0,
            },
          });

          captureGenerationCompleted({
            distinctId: auth.userId,
            orgId: auth.orgId,
            projectId,
            model: aiResult.model,
            provider: aiResult.provider,
            cached: aiResult.cached,
            latencyMs: aiResult.latencyMs,
            pageCount: (generatedCode.pages as unknown[])?.length ?? 0,
            apiRouteCount: (generatedCode.apiRoutes as unknown[])?.length ?? 0,
            tier: body.model === "FAST" ? "fast" : "smart",
          });

          send("done", {
            projectId,
            generatedAt: new Date().toISOString(),
            provider: aiResult.provider,
            model: aiResult.model,
            generationStatus: "done",
            summary: {
              pages: (generatedCode.pages as unknown[])?.length ?? 0,
              apiRoutes: (generatedCode.apiRoutes as unknown[])?.length ?? 0,
            },
          });
          send("progress", { phase: "complete", completed: 5, total: 5 });
        } catch (err) {
          const diagnosis = diagnoseError(err);
          // Mark generation as failed
          await prisma.project.update({
            where: { id: projectId },
            data: {
              metadata: {
                ...(meta as object),
                generationStatus: "failed",
                generationError: diagnosis.message,
                generationErrorCode: diagnosis.code,
              } as any,
            },
          });

          send("error", {
            message: diagnosis.message,
            diagnostic: diagnosis,
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no", // disable Nginx buffering
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// NOTE: This route uses PostHog analytics and server-side streaming which require Node.js
// Deploy this on Serverless Runtime, not Edge Runtime

