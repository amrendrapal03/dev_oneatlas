# OneAtlas Deployment Guide

Complete deployment strategy for multi-tenant SaaS using Cloudflare Pages + Workers + Durable Objects.

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Cloudflare Global Network                  │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────┐    ┌──────────────────┐          │
│  │  Pages (Frontend)│    │  Workers (API)   │          │
│  │  oneatlas.app    │    │  api.oneatlas.app│          │
│  └──────────────────┘    └──────────────────┘          │
│           │                       │                     │
│           ├───────────────────────┤                     │
│           │                       │                     │
│  ┌────────▼──────────────────────▼────────┐            │
│  │   Durable Objects (Multi-tenant)       │            │
│  │   - TenantRouter                       │            │
│  │   - Schema Isolation                   │            │
│  │   - Edge Cache                         │            │
│  └────────┬──────────────────────┬────────┘            │
│           │                      │                      │
│  ┌────────▼──┐         ┌────────▼──┐                   │
│  │  R2       │         │   Upstash │                   │
│  │ Storage   │         │   Redis   │                   │
│  └───────────┘         └───────────┘                   │
│                                                          │
│  ┌────────────────────────────────────────┐            │
│  │  Cloudflare Queues (Deployment Tasks)  │            │
│  └────────────────────────────────────────┘            │
│                                                          │
│  ┌────────────────────────────────────────┐            │
│  │  DNS Routing (Subdomains)              │            │
│  │  - crm.oneatlas.app                    │            │
│  │  - hr.oneatlas.app                     │            │
│  │  - ops.oneatlas.app                    │            │
│  └────────────────────────────────────────┘            │
│                                                          │
└─────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Database                           │
│  - PostgreSQL (Neon / Supabase)     │
│  - Multi-tenant schema isolation    │
└─────────────────────────────────────┘
```

## Step 1: Cloudflare Pages Setup

### 1.1 Connect Repository

In Cloudflare Dashboard:

1. **Go to Pages** → Create application → Connect to Git
2. **Select repository**: TheAiSignal/oneatlas (the monorepo)
3. **Set build configuration**:
   - **Framework preset**: Next.js
   - **Build command**: `cd oneatlas-frontend && npm run build`
   - **Build output directory**: `oneatlas-frontend/.next/public`
   - **Root directory**: (leave blank - root of repo)

### 1.2 Environment Variables (Pages)

In Pages Settings → Environment variables, add:

```
# Production
NEXT_PUBLIC_API_URL=https://api.oneatlas.app
NEXT_PUBLIC_APP_URL=https://oneatlas.app
NEXT_PUBLIC_ENVIRONMENT=production
DATABASE_URL=postgresql://user:pass@neon.tech/oneatlas

# Staging (for preview deployments)
NEXT_PUBLIC_API_URL=https://staging-api.oneatlas.app
NEXT_PUBLIC_APP_URL=https://staging.oneatlas.app
NEXT_PUBLIC_ENVIRONMENT=staging
```

## Step 2: Cloudflare Workers Setup (Backend API)

### 2.1 Deploy Backend API Worker

```bash
# From root of monorepo
cd /home/kevin/dev_oneatlas

# Login to Cloudflare
pnpm wrangler login

# Deploy to production
pnpm wrangler deploy --env production

# Deploy to staging
pnpm wrangler deploy --env staging
```

### 2.2 Environment Variables (Workers)

Create `.env.production.local` in root:

```env
# Database
DATABASE_URL=postgresql://user:pass@neon.tech/oneatlas
DIRECT_URL=postgresql://user:pass@neon.tech/oneatlas

# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token

# External Services
GOOGLE_AI_API_KEY=xxxxx
OPENAI_API_KEY=xxxxx
ANTHROPIC_API_KEY=xxxxx
DEEPSEEK_API_KEY=xxxxx

# Upstash Redis
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxxxx

# R2 Storage
R2_BUCKET_NAME=oneatlas-storage-prod
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=xxxxx
R2_SECRET_ACCESS_KEY=xxxxx

# PostHog Analytics
NEXT_PUBLIC_POSTHOG_KEY=xxxxx
NEXT_PUBLIC_POSTHOG_HOST=https://us.posthog.com

# Better Stack Monitoring
BETTER_STACK_API_KEY=xxxxx
```

### 2.3 Routes Configuration

In Cloudflare Dashboard → Routing → Route configuration:

```
api.oneatlas.app/* → Worker: oneatlas-api-prod
staging-api.oneatlas.app/* → Worker: oneatlas-api-staging
*.oneatlas.app/* → Worker: oneatlas-tenant-router (for generated apps)
```

## Step 3: DNS & Domain Configuration

### 3.1 Primary Domains

In Cloudflare DNS:

```
Type    Name              Content              Proxy Status
CNAME   oneatlas.app      pages.oneatlas.app  Proxied
CNAME   www               oneatlas.pages.dev  Proxied
CNAME   api               workers.oneatlas.app Proxied
```

### 3.2 Wildcard for Generated Apps

```
Type    Name              Content              Proxy Status
CNAME   *.oneatlas.app    workers.oneatlas.app Proxied
```

This allows:
- `crm.oneatlas.app` → Tenant Router → CRM App
- `hr.oneatlas.app` → Tenant Router → HR App
- `ops.oneatlas.app` → Tenant Router → Ops App

## Step 4: Multi-Tenant Router Worker (Durable Object)

Create `OneaAtlas-Backend/apps/api/src/workers/tenant-router.ts`:

```typescript
/**
 * Tenant Router - Routes requests to correct tenant's API
 * Uses Durable Objects for per-tenant state/cache
 */

export interface Env {
  TENANT_ROUTER: DurableObjectNamespace;
  DATABASE_URL: string;
  UPSTASH_REDIS_REST_URL: string;
  UPSTASH_REDIS_REST_TOKEN: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const hostname = url.hostname;

    // Extract tenant ID from subdomain
    // crm.oneatlas.app → tenant_id = crm
    const [subdomain] = hostname.split(".");

    if (!subdomain || subdomain === "oneatlas") {
      return new Response("Invalid tenant", { status: 400 });
    }

    // Get or create Durable Object instance for tenant
    const id = env.TENANT_ROUTER.idFromName(subdomain);
    const router = env.TENANT_ROUTER.get(id);

    // Forward request to tenant-specific runtime
    return router.fetch(request);
  },
};

export class TenantRouter {
  state: DurableObjectState;
  env: Env;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const tenantId = this.state.id.name;

    // Add tenant context to request
    const headers = new Headers(request.headers);
    headers.set("X-Tenant-ID", tenantId);

    // Route to main API with tenant context
    const apiUrl = `https://api.oneatlas.app${url.pathname}${url.search}`;

    return fetch(new Request(apiUrl, {
      ...request,
      headers,
    }));
  }
}
```

## Step 5: Database Multi-Tenancy

### 5.1 Schema Isolation

In Prisma (`OneaAtlas-Backend/packages/db/prisma/schema.prisma`):

```prisma
// Add tenant_id to all models
model User {
  id        String   @id @default(cuid())
  tenantId  String   // Link to tenant
  email     String
  name      String?
  
  @@unique([tenantId, email])
  @@index([tenantId])
}

model Tenant {
  id            String   @id @default(cuid())
  name          String
  slug          String   @unique
  domain        String   @unique
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

### 5.2 Middleware for Tenant Context

Create `OneaAtlas-Backend/packages/shared/src/middleware/tenant.ts`:

```typescript
/**
 * Tenant context middleware
 * Extracts tenant ID from request header and validates access
 */

export async function withTenantContext(
  request: Request,
  handler: (tenantId: string) => Promise<Response>
): Promise<Response> {
  const tenantId = request.headers.get("X-Tenant-ID");

  if (!tenantId) {
    return new Response("Missing tenant context", { status: 400 });
  }

  // Optional: validate tenant exists in DB
  try {
    return await handler(tenantId);
  } catch (error) {
    console.error(`[Tenant ${tenantId}] Error:`, error);
    return new Response("Internal server error", { status: 500 });
  }
}
```

## Step 6: Generated Apps Deployment

### 6.1 Deployment Flow

When user clicks "Deploy" on generated app:

1. **Backend generates** → App code + configuration
2. **Upload to R2** → `oneatlas-generated-apps/{tenantId}/{appId}/`
3. **Queue task** → Add to Cloudflare Queues
4. **Worker processes** → 
   - Create subdomain DNS record
   - Deploy to CDN
   - Register in database
5. **User notified** → App live at `{appName}.oneatlas.app`

### 6.2 Deployment Queue Consumer

Create `OneaAtlas-Backend/apps/api/src/workers/deployment-consumer.ts`:

```typescript
export interface DeploymentTask {
  tenantId: string;
  appId: string;
  appName: string;
  appCode: string;
  config: Record<string, unknown>;
}

export default {
  async queue(batch: MessageBatch<DeploymentTask>, env: Env): Promise<void> {
    for (const message of batch.messages) {
      const task = message.body;

      try {
        // 1. Upload to R2
        await env.R2_BUCKET_GENERATED_APPS.put(
          `${task.tenantId}/${task.appId}/index.js`,
          task.appCode
        );

        // 2. Create DNS record
        await createDNSRecord(task.appName, env);

        // 3. Register in database
        await registerDeployedApp(task, env);

        // 4. Acknowledge message
        message.ack();
      } catch (error) {
        console.error(`Deployment failed for ${task.appName}:`, error);
        message.retry();
      }
    }
  },
};
```

## Step 7: Local Development

### 7.1 Environment Setup

```bash
cd /home/kevin/dev_oneatlas

# Install dependencies
pnpm install

# Setup backend
cd OneaAtlas-Backend
pnpm db:push  # Migrate database

# Setup frontend
cd ../oneatlas-frontend
pnpm install
```

### 7.2 Development Commands

```bash
# From root - run both frontend + backend
pnpm dev

# Or separately:

# Frontend (localhost:3000)
cd oneatlas-frontend && pnpm dev

# Backend (localhost:8787)
cd OneaAtlas-Backend && pnpm dev
```

### 7.3 Local Testing with Wrangler

```bash
# Start Wrangler local development
pnpm wrangler dev --env development

# Test with curl
curl -X POST http://localhost:8787/api/v1/ai/complete \
  -H "X-Tenant-ID: test-tenant" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hello", "provider": "google"}'
```

## Step 8: CI/CD Pipeline

### 8.1 GitHub Actions - Auto-Deploy on Push

Update `.github/workflows/cloudflare-deploy.yml`:

```yaml
name: Deploy to Cloudflare

on:
  push:
    branches: [main]
    paths:
      - "OneaAtlas-Backend/**"
      - "oneatlas-frontend/**"
      - "wrangler.toml"
      - ".github/workflows/cloudflare-deploy.yml"

jobs:
  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      
      - name: Build frontend
        run: cd oneatlas-frontend && pnpm install && pnpm build
      
      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: oneatlas
          directory: oneatlas-frontend/.next/public
          productionBranch: main

  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm

      - name: Build backend
        run: cd OneaAtlas-Backend && pnpm install && pnpm build

      - name: Deploy to Cloudflare Workers
        run: |
          cd OneaAtlas-Backend
          pnpm wrangler deploy --env production
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          UPSTASH_REDIS_REST_URL: ${{ secrets.UPSTASH_REDIS_REST_URL }}
          UPSTASH_REDIS_REST_TOKEN: ${{ secrets.UPSTASH_REDIS_REST_TOKEN }}
```

## Step 9: Monitoring & Observability

### 9.1 PostHog Analytics

```typescript
// In frontend (oneatlas-frontend/src/lib/analytics.ts)
import PostHog from 'posthog-js';

PostHog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
  api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  loaded: (ph: any) => {
    if (process.env.NODE_ENV === 'development') ph.debug();
  },
});

export default PostHog;
```

### 9.2 Better Stack Uptime Monitoring

Add to `.github/workflows/health-check.yml`:

```yaml
name: Health Check

on:
  schedule:
    - cron: "*/5 * * * *"  # Every 5 minutes

jobs:
  health:
    runs-on: ubuntu-latest
    steps:
      - name: Check API health
        run: |
          curl -X GET https://api.oneatlas.app/health \
            -H "Authorization: Bearer ${{ secrets.BETTER_STACK_API_KEY }}"

      - name: Check Pages health
        run: |
          curl -X GET https://oneatlas.app/health \
            -H "Authorization: Bearer ${{ secrets.BETTER_STACK_API_KEY }}"
```

## Step 10: Deployment Checklist

Before going live:

- [ ] Cloudflare Pages connected and building
- [ ] Backend Worker deployed and responding
- [ ] Database migrations applied (`pnpm db:push`)
- [ ] Environment variables set in both Pages & Workers
- [ ] DNS records configured (CNAME for api.oneatlas.app, *.oneatlas.app)
- [ ] SSL/TLS enabled (automatic with Cloudflare)
- [ ] Durable Objects enabled in account
- [ ] R2 bucket created and linked
- [ ] Upstash Redis configured
- [ ] PostHog project created
- [ ] Better Stack uptime monitoring set up
- [ ] GitHub Actions secrets configured
- [ ] Tested E2E: Pages loading → API responding → Database working

## Step 11: Generate App Deployment Example

Once live, users can generate & deploy apps:

```bash
# 1. User fills form in UI:
#    - App name: "crm"
#    - Type: "CRM"
#    - Schema: [User, Company, Deal, etc.]

# 2. Backend generates code
# 3. Creates subdomain: crm.oneatlas.app
# 4. Deploys to Cloudflare Workers
# 5. User sees: "✓ Live at https://crm.oneatlas.app"
```

## Troubleshooting

### 502 Bad Gateway
- Check Workers are deployed: `pnpm wrangler deployments list --env production`
- Verify DATABASE_URL is correct
- Check Upstash Redis connectivity

### DNS not resolving
- Ensure CNAME records are Proxied (orange cloud) in Cloudflare
- DNS changes can take up to 48 hours
- Use `nslookup api.oneatlas.app` to verify

### Rate limiting
- Upstash Redis limits: check quotas at upstash.com
- Cloudflare Workers: 100k requests/day free tier
- Add caching headers for static content

### Tenant isolation issues
- Verify X-Tenant-ID header is present in requests
- Check middleware is applying schema isolation
- Test with different tenant IDs

---

**Next Steps:**
1. Connect GitHub repo to Cloudflare Pages (screenshot shows this)
2. Deploy frontend: `pnpm wrangler pages publish oneatlas-frontend/.next/public`
3. Deploy backend: `pnpm wrangler deploy --env production`
4. Configure DNS records
5. Monitor health checks

**Support:**
- Cloudflare Docs: https://developers.cloudflare.com
- Wrangler CLI: https://developers.cloudflare.com/workers/wrangler
- Durable Objects: https://developers.cloudflare.com/durable-objects
