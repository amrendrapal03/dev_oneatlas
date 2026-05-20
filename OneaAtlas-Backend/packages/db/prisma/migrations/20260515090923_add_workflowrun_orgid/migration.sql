-- Add denormalized orgId to workflow_runs for fast tenant-scoped filtering.
-- Backfill from workflow -> project -> organization before enforcing NOT NULL.

ALTER TABLE "workflow_runs" ADD COLUMN "orgId" TEXT;

UPDATE "workflow_runs" AS wr
SET "orgId" = p."orgId"
FROM "workflows" AS w
JOIN "projects" AS p ON p."id" = w."projectId"
WHERE wr."workflowId" = w."id";

ALTER TABLE "workflow_runs" ALTER COLUMN "orgId" SET NOT NULL;

CREATE INDEX "workflow_runs_orgId_idx" ON "workflow_runs"("orgId");
CREATE INDEX "workflow_runs_orgId_status_idx" ON "workflow_runs"("orgId", "status");
CREATE INDEX "audit_logs_orgId_createdAt_idx" ON "audit_logs"("orgId", "createdAt" DESC);
