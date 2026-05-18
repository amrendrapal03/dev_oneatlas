// =============================================================================
// apps/api/src/lib/auth.ts
// Auth helpers — resolve Clerk session → DB user + org membership.
// Use requireAuth() at the top of every protected route handler.
// =============================================================================

import { auth } from "@clerk/nextjs/server";
import { prisma } from "@oneatlas/db";
import { UnauthorizedError, ForbiddenError, NotFoundError } from "@oneatlas/shared";
import type { UserRole } from "@oneatlas/db";

export interface AuthContext {
  userId: string;
  orgId: string;
  role: UserRole;
  clerkUserId: string;
}

/**
 * Resolve the current session and load the DB user.
 * Throws UnauthorizedError if no valid session.
 */
export async function requireAuth() {
  const { userId: clerkUserId } = await auth();

  if (!clerkUserId) {
    throw new UnauthorizedError("No valid session found");
  }

  let user = await prisma.user.findUnique({
    where: { clerkId: clerkUserId },
    select: { id: true, status: true, email: true },
  });

  // Auto-onboarding fallback for local development & new Clerk apps
  if (!user) {
    try {
      const { currentUser } = await import("@clerk/nextjs/server");
      const clerkUser = await currentUser();
      if (clerkUser) {
        const email = clerkUser.emailAddresses[0]?.emailAddress ?? `${clerkUserId}@oneatlas.dev`;
        user = await prisma.user.create({
          data: {
            clerkId: clerkUserId,
            email,
            name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || "User",
            avatarUrl: clerkUser.imageUrl,
            status: "ACTIVE",
          },
          select: { id: true, status: true, email: true },
        });
      } else {
        throw new UnauthorizedError("Clerk user details not found");
      }
    } catch (err) {
      console.error("[Auto-Onboarding] Failed to auto-create user:", err);
      throw new UnauthorizedError("User not found. Please complete onboarding.");
    }
  }

  if (user.status === "SUSPENDED") {
    throw new ForbiddenError("Your account has been suspended. Contact support.");
  }

  return { user, clerkUserId };
}

/**
 * Resolve auth + verify the user is a member of the given org.
 * Throws ForbiddenError if not a member.
 * Optionally require a minimum role level.
 */
export async function requireOrgMember(
  orgId: string,
  minimumRole?: UserRole
) {
  const { user, clerkUserId } = await requireAuth();
  const session = await auth();

  // Try to find organization first by ID or Clerk ID
  const organization = await prisma.organization.findFirst({
    where: { OR: [{ id: orgId }, { clerkOrgId: orgId }] },
    select: { id: true },
  });

  let membership = null;
  let resolvedOrgId = orgId;

  if (organization) {
    resolvedOrgId = organization.id;
    membership = await prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId: organization.id, userId: user.id } },
      select: { role: true },
    });
  }

  // Auto-create Organization and OrgMember if Clerk session matches
  if (!membership && session.orgId === orgId) {
    try {
      let dbOrg = organization;
      if (!dbOrg) {
        const orgName = session.orgSlug ? session.orgSlug.toUpperCase() : "My Organization";
        const slug = session.orgSlug ?? `org-${Date.now()}`;
        dbOrg = await prisma.organization.create({
          data: {
            clerkOrgId: orgId,
            name: orgName,
            slug,
            ownerId: user.id,
            plan: "FREE",
            status: "ACTIVE",
          },
          select: { id: true },
        });
      }

      resolvedOrgId = dbOrg.id;

      const roleMap: Record<string, UserRole> = {
        "org:admin": "ADMIN",
        "org:owner": "OWNER",
        "org:member": "MEMBER",
      };
      const assignedRole: UserRole = roleMap[session.orgRole ?? ""] ?? "MEMBER";

      await prisma.orgMember.upsert({
        where: { orgId_userId: { orgId: dbOrg.id, userId: user.id } },
        create: {
          orgId: dbOrg.id,
          userId: user.id,
          role: assignedRole,
        },
        update: {
          role: assignedRole,
        },
      });

      membership = { role: assignedRole };
    } catch (err) {
      console.error("[Auto-Onboarding] Failed to create org/member:", err);
    }
  }

  // Direct DB organization lookup fallback
  if (!membership && organization) {
    const directMembership = await prisma.orgMember.findFirst({
      where: {
        orgId: organization.id,
        userId: user.id,
      },
      select: { role: true },
    });
    if (directMembership) {
      membership = { role: directMembership.role };
    }
  }

  if (!membership) {
    throw new ForbiddenError("You are not a member of this organization");
  }

  if (minimumRole && !hasMinimumRole(membership.role as UserRole, minimumRole)) {
    throw new ForbiddenError(
      `This action requires ${minimumRole} role or higher`
    );
  }

  return {
    userId: user.id,
    orgId: resolvedOrgId,
    role: membership.role as UserRole,
    clerkUserId,
  } satisfies AuthContext;
}

/**
 * Require the user to be an OWNER or ADMIN of an org.
 */
export async function requireOrgAdmin(orgId: string) {
  return requireOrgMember(orgId, "ADMIN");
}

/**
 * Require the user to be the OWNER of an org.
 */
export async function requireOrgOwner(orgId: string) {
  return requireOrgMember(orgId, "OWNER");
}

// ── Role hierarchy ────────────────────────────────────────────────────────────

const ROLE_HIERARCHY: Record<UserRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  MEMBER: 2,
  VIEWER: 1,
};

export function hasMinimumRole(
  actual: UserRole,
  required: UserRole
): boolean {
  const actualLevel = ROLE_HIERARCHY[actual] ?? 0;
  const requiredLevel = ROLE_HIERARCHY[required] ?? 0;
  return actualLevel >= requiredLevel;
}
