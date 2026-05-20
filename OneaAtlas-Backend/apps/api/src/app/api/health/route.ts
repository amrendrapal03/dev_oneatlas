// =============================================================================
// apps/api/src/app/api/health/route.ts
// Health check — used by uptime monitors and load balancers.
// Returns dependency status without exposing secret values.
// =============================================================================

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getHealthReport } from "../../../lib/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const report = await getHealthReport();
  const healthy = report.status !== "error";

  return NextResponse.json(
    report,
    { status: healthy ? 200 : 503 }
  );
}
