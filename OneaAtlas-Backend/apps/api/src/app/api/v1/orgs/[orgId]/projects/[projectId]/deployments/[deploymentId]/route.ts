// =============================================================================
// apps/api/src/app/api/v1/orgs/[orgId]/projects/[projectId]/deployments/[deploymentId]/route.ts
//
// GET    /deployments/:id          — fetch single deployment + build log
// POST   /deployments/:id/rollback — roll back to this version (body: empty)
// DELETE /deployments/:id          — undeploy (take offline)
// =============================================================================

export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { prisma } from "@oneatlas/db";
import { NotFoundError, DeploymentError } from "@oneatlas/shared";
import { requireOrgMember } from "../../../../../../../../../lib/auth";
import { ok, noContent, errorResponse } from "../../../../../../../../../lib/response";
import { createAuditLog } from "@oneatlas/db";
import { enqueue } from "../../../../../../../../../lib/queue";
import { runUndeploy } from "../../../../../../../../../lib/deploymentService";

interface RouteContext {
  params: Promise<{ orgId: string; projectId: string; deploymentId: string }>;
}

function buildDeploymentContract(
  deployment: {
    id: string;
    projectId: string;
    version: number;
    status: string;
    env: string;
    deployedUrl: string | null;
    deployedAt: Date | null;
    buildDuration: number | null;
    errorMessage: string | null;
    buildLog?: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  jobId: string | null = null
) {
  return {
    deploymentId: deployment.id,
    projectId: deployment.projectId,
    jobId,
    version: deployment.version,
    status: deployment.status,
    env: deployment.env,
    deployedUrl: deployment.deployedUrl,
    deployedAt: deployment.deployedAt?.toISOString() ?? null,
    buildDurationMs: deployment.buildDuration,
    errorMessage: deployment.errorMessage,
    buildLog: deployment.buildLog ?? null,
    createdAt: deployment.createdAt.toISOString(),
    updatedAt: deployment.updatedAt.toISOString(),
    isTerminal: ["LIVE", "FAILED", "ROLLED_BACK"].includes(deployment.status),
  };
}

// ── GET — single deployment ───────────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { orgId, projectId, deploymentId } = await params;
    const auth = await requireOrgMember(orgId);

    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: {
        project: { select: { orgId: true } },
      },
    });

    if (
      !deployment ||
      deployment.projectId !== projectId ||
      deployment.project.orgId !== auth.orgId
    ) {
      throw new NotFoundError("Deployment");
    }

    // Strip the joined project field from the response
    const { project: _p, ...rest } = deployment;
    return ok(buildDeploymentContract(rest));
  } catch (error) {
    return errorResponse(error);
  }
}

// ── POST — rollback to this deployment ───────────────────────────────────────
export async function POST(req: NextRequest, { params }: RouteContext) {
  // We check the path segment to decide action
  const url = new URL(req.url);
  const isRollback = url.pathname.endsWith("/rollback");
  if (!isRollback) {
    return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
  }

  try {
    const { orgId, projectId, deploymentId } = await params;
    const auth = await requireOrgMember(orgId, "MEMBER");

    const target = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: { project: { select: { orgId: true } } },
    });

    if (
      !target ||
      target.projectId !== projectId ||
      target.project.orgId !== auth.orgId
    ) {
      throw new NotFoundError("Deployment");
    }

    if (target.status !== "LIVE" && target.status !== "FAILED") {
      throw new DeploymentError(
        "Can only roll back to a LIVE or FAILED deployment version."
      );
    }

    // Block if another deploy is already in progress
    const inProgress = await prisma.deployment.findFirst({
      where: {
        projectId,
        status: { in: ["QUEUED", "BUILDING", "DEPLOYING"] },
      },
    });
    if (inProgress) {
      throw new DeploymentError(
        "A deployment is already in progress. Wait for it to complete before rolling back."
      );
    }

    const lastDeployment = await prisma.deployment.findFirst({
      where: { projectId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    const rollback = await prisma.deployment.create({
      data: {
        projectId,
        version: (lastDeployment?.version ?? 0) + 1,
        status: "QUEUED",
        env: target.env,
        triggeredBy: auth.userId,
        codeSnapshot: target.codeSnapshot as any,
      },
    });

    const jobId = await enqueue({
      type: "deploy",
      maxRetries: 3,
      payload: {
        deploymentId: rollback.id,
        triggeredByUserId: auth.userId,
      },
    });

    // Mark the original as ROLLED_BACK
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: "ROLLED_BACK" },
    });

    await createAuditLog({
      orgId: auth.orgId,
      userId: auth.userId,
      projectId,
      action: "deployment.rolled_back",
      metadata: {
        fromDeploymentId: deploymentId,
        newDeploymentId: rollback.id,
        toVersion: target.version,
        jobId,
      },
    });

    return ok({
      deployment: buildDeploymentContract(rollback, jobId),
      statusUrl: `/api/v1/orgs/${orgId}/projects/${projectId}/deployments/${rollback.id}/status`,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// ── DELETE — undeploy ─────────────────────────────────────────────────────────
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const { orgId, projectId, deploymentId } = await params;
    const auth = await requireOrgMember(orgId, "ADMIN");

    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: { project: { select: { orgId: true } } },
    });

    if (
      !deployment ||
      deployment.projectId !== projectId ||
      deployment.project.orgId !== auth.orgId
    ) {
      throw new NotFoundError("Deployment");
    }

    if (deployment.status !== "LIVE") {
      throw new DeploymentError("Only LIVE deployments can be undeployed.");
    }

    await runUndeploy(deploymentId, auth.userId);

    return noContent();
  } catch (error) {
    return errorResponse(error);
  }
}
