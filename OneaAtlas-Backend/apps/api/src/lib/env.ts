// =============================================================================
// apps/api/src/lib/env.ts
//
// Centralised environment validation for the backend API app.
// Keeps deploy-time requirements explicit without forcing every local dev
// service integration to be configured before the API can start.
// =============================================================================

export type EnvCheckStatus = "ok" | "missing";

export interface EnvCheck {
  name: string;
  status: EnvCheckStatus;
  missing: string[];
}

export interface EnvReport {
  status: EnvCheckStatus;
  environment: string;
  checks: {
    core: EnvCheck;
    clerk: EnvCheck;
    redis: EnvCheck;
    cloudflare: EnvCheck;
    monitoring: EnvCheck;
    webhooks: EnvCheck;
    internal: EnvCheck;
  };
}

const ENV_GROUPS = {
  core: ["DATABASE_URL", "DIRECT_URL", "APP_SECRET"],
  clerk: ["CLERK_SECRET_KEY", "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"],
  redis: ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
  cloudflare: [
    "CLOUDFLARE_API_TOKEN",
    "CLOUDFLARE_ACCOUNT_ID",
    "CLOUDFLARE_ZONE_ID",
  ],
  monitoring: ["POSTHOG_API_KEY", "BETTERSTACK_SOURCE_TOKEN"],
  webhooks: ["CLERK_WEBHOOK_SECRET", "CLOUDFLARE_WEBHOOK_SECRET"],
  internal: ["CRON_SECRET", "INTERNAL_API_SECRET"],
} as const;

type EnvGroupName = keyof typeof ENV_GROUPS;

function checkGroup(name: EnvGroupName): EnvCheck {
  const missing = ENV_GROUPS[name].filter((key) => !process.env[key]);

  return {
    name,
    status: missing.length === 0 ? "ok" : "missing",
    missing,
  };
}

export function getEnvReport(): EnvReport {
  const checks = {
    core: checkGroup("core"),
    clerk: checkGroup("clerk"),
    redis: checkGroup("redis"),
    cloudflare: checkGroup("cloudflare"),
    monitoring: checkGroup("monitoring"),
    webhooks: checkGroup("webhooks"),
    internal: checkGroup("internal"),
  };

  const status = Object.values(checks).some((check) => check.status === "missing")
    ? "missing"
    : "ok";

  return {
    status,
    environment: process.env.NODE_ENV ?? "development",
    checks,
  };
}

export function assertApiEnv(groups: EnvGroupName[] = ["core", "clerk"]): void {
  const missing = groups.flatMap((group) => checkGroup(group).missing);

  if (missing.length > 0) {
    throw new Error(`Missing API environment variables: ${missing.join(", ")}`);
  }
}
