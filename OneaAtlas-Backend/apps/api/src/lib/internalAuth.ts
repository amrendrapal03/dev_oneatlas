// =============================================================================
// apps/api/src/lib/internalAuth.ts
//
// Shared protection for internal/admin routes that are called by cron, workers,
// deployment systems, or operational dashboards rather than browser sessions.
// =============================================================================

import { NextRequest } from "next/server";
import { UnauthorizedError } from "@oneatlas/shared";

interface InternalAuthOptions {
  allowCronSecret?: boolean;
  allowDevWithoutSecret?: boolean;
}

function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(a);
  const right = encoder.encode(b);

  if (left.length !== right.length) return false;

  let diff = 0;
  for (let i = 0; i < left.length; i++) {
    diff |= left[i]! ^ right[i]!;
  }

  return diff === 0;
}

function extractPresentedSecret(req: NextRequest): string | null {
  const authorization = req.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim();
  }

  return (
    req.headers.get("x-internal-api-secret") ??
    req.headers.get("x-cron-secret") ??
    null
  );
}

export function verifyInternalRequest(
  req: NextRequest,
  options: InternalAuthOptions = {}
): boolean {
  const presented = extractPresentedSecret(req);
  const accepted = [
    process.env.INTERNAL_API_SECRET,
    options.allowCronSecret ? process.env.CRON_SECRET : undefined,
  ].filter((value): value is string => Boolean(value));

  if (accepted.length === 0) {
    return Boolean(options.allowDevWithoutSecret && process.env.NODE_ENV === "development");
  }

  if (!presented) return false;

  return accepted.some((secret) => timingSafeEqual(presented, secret));
}

export function requireInternalRequest(
  req: NextRequest,
  options?: InternalAuthOptions
): void {
  if (!verifyInternalRequest(req, options)) {
    throw new UnauthorizedError("Invalid internal API credentials");
  }
}
