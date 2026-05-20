// =============================================================================
// apps/api/src/app/api/v1/admin/queue/process/route.ts
//
// POST /api/v1/admin/queue/process
//
// Called by Vercel Cron (every minute) to drain the job queues.
// Also callable manually by admins for debugging.
//
// Security: protected by CRON_SECRET header (set in vercel.json).
// =============================================================================

export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { runWorker } from "../../../../../../lib/queue";
import { requireInternalRequest } from "../../../../../../lib/internalAuth";
import { errorResponse, ok } from "../../../../../../lib/response";

export async function POST(req: NextRequest) {
  try {
    requireInternalRequest(req, {
      allowCronSecret: true,
      allowDevWithoutSecret: true,
    });

    const body = await req.json().catch(() => ({})) as { batchSize?: number };
    const batchSize = Math.min(body.batchSize ?? 5, 20);

    // Run both queues in parallel
    const [deployResult, aiResult] = await Promise.all([
      runWorker("deploy", batchSize),
      runWorker("ai_generation", batchSize),
    ]);

    return ok({
      results: {
        deploy: deployResult,
        ai_generation: aiResult,
      },
      processedAt: new Date().toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// Also support GET for Vercel Cron (which sends GET by default)
export async function GET(req: NextRequest) {
  return POST(req);
}

