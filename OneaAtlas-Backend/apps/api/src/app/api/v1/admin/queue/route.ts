// =============================================================================
// apps/api/src/app/api/v1/admin/queue/route.ts
//
// GET  /api/v1/admin/queue         — queue depths + dead-letter counts
// GET  /api/v1/admin/queue?jobId=  — single job status lookup
//
// Admin-only. Requires CRON_SECRET or a future admin auth check.
// =============================================================================

export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { getQueueStats, getJobStatus } from "../../../../../lib/queue";
import { requireInternalRequest } from "../../../../../lib/internalAuth";
import { errorResponse, ok } from "../../../../../lib/response";

export async function GET(req: NextRequest) {
  try {
    requireInternalRequest(req, {
      allowCronSecret: true,
      allowDevWithoutSecret: true,
    });

    const jobId = req.nextUrl.searchParams.get("jobId");

    // Single job status lookup
    if (jobId) {
      const status = await getJobStatus(jobId);
      if (!status) {
        return ok({
          jobId,
          status: "unknown",
          found: false,
        });
      }
      return ok({ found: true, job: status });
    }

    // All queue stats
    const [deploy, ai] = await Promise.all([
      getQueueStats("deploy"),
      getQueueStats("ai_generation"),
    ]);

    return ok({
      queues: { deploy, ai_generation: ai },
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

