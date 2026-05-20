import { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';

export async function getTenantId(request: NextRequest): Promise<string> {
  try {
    const session = await auth();
    if (session.orgId) return session.orgId;
    if (session.userId) return session.userId;
  } catch {
    // Generated apps may run before Clerk is configured. Header fallback keeps previews usable.
  }

  const headerTenant =
    request.headers.get('x-org-id') ??
    request.headers.get('x-tenant-id');

  if (headerTenant) return headerTenant;

  throw new Error('Tenant context is required. Configure Clerk organizations or provide x-org-id.');
}
