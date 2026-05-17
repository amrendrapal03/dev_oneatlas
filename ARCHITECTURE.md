# OneAtlas Architecture & Deployment

Complete reference for OneAtlas infrastructure, deployment strategy, and operational guidelines.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Deployment Strategy](#deployment-strategy)
3. [Data Flow](#data-flow)
4. [Multi-Tenancy](#multi-tenancy)
5. [Scalability](#scalability)
6. [Security](#security)
7. [Monitoring](#monitoring)
8. [Disaster Recovery](#disaster-recovery)

---

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    USER BROWSERS                            │
├─────────────────────────────────────────────────────────────┤
│                    INTERNET                                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
        ┌─────────────────────────────────────┐
        │   Cloudflare Global Network         │
        │   (Edge Locations Worldwide)        │
        └─────────────────────────────────────┘
                  ↙         ↓         ↘
          ┌──────────┐  ┌──────────┐  ┌──────────┐
          │ Pages    │  │ Workers  │  │ Durable  │
          │ Frontend │  │ API      │  │ Objects  │
          └──────────┘  └──────────┘  └──────────┘
                  │         │              │
                  └─────────┼──────────────┘
                            │
            ┌───────────────┼───────────────┐
            │               │               │
        ┌───▼────┐    ┌─────▼──────┐    ┌──▼─────┐
        │ Neon   │    │ Upstash    │    │  R2    │
        │ DB     │    │ Redis      │    │Storage │
        └────────┘    └────────────┘    └────────┘
```

### Component Details

#### Cloudflare Pages (Frontend)
- **URL**: `oneatlas.app`
- **Runtime**: Node.js (Next.js)
- **Deployment**: Git-connected auto-deploy
- **Features**: 
  - Global CDN with edge caching
  - Automatic HTTPS/SSL
  - Built-in DDoS protection
  - Serverless functions (optional)

#### Cloudflare Workers (Backend API)
- **URL**: `api.oneatlas.app`
- **Runtime**: V8 JavaScript engine (50ms cold start)
- **Regions**: 300+ edge locations
- **Features**:
  - Durable Objects for stateful computing
  - KV storage for caching
  - Queues for async tasks
  - Request routing/rewriting

#### Durable Objects (Multi-Tenant Router)
- **Class**: `TenantRouter`
- **State Storage**: Durable Object storage (not replicated)
- **Purpose**: 
  - Route requests to correct tenant
  - Edge-level tenant context
  - Per-tenant caching
  - Schema isolation enforcement

#### PostgreSQL Database (Neon)
- **Type**: Managed PostgreSQL
- **Features**:
  - Branch deployments
  - Point-in-time recovery
  - Free tier: 3GB storage
  - Schema isolation per tenant

#### Upstash Redis
- **Type**: Serverless Redis
- **Use Cases**:
  - Session caching
  - API response caching
  - Rate limiting
  - Queue storage (optional)
- **Pricing**: Pay-per-request

#### R2 Storage (Cloudflare)
- **Type**: S3-compatible object storage
- **Use Cases**:
  - Generated app code
  - User uploads
  - Static assets
- **Pricing**: $0.015/GB (cheaper than S3)

---

## Deployment Strategy

### Environments

#### Production
- **Branch**: `main`
- **Frontend URL**: `https://oneatlas.app`
- **Backend URL**: `https://api.oneatlas.app`
- **Database**: Neon production cluster
- **Auto-deploy**: On push to `main`

#### Staging
- **Branch**: `staging`
- **Frontend URL**: `https://staging.oneatlas.app`
- **Backend URL**: `https://staging-api.oneatlas.app`
- **Database**: Neon staging branch
- **Auto-deploy**: On push to `staging`

#### Development
- **Local**: `localhost:3000` (frontend), `localhost:8787` (backend)
- **Database**: Local PostgreSQL (Docker)
- **Redis**: Local Redis (Docker)

### Deployment Process

```
1. Developer pushes to main/staging branch

2. GitHub Actions workflow triggered:
   ├─ Checkout code
   ├─ Install dependencies
   ├─ Run tests/lint
   ├─ Build frontend
   ├─ Build backend
   └─ Type check

3. Frontend deployment:
   ├─ Build: npm run build
   ├─ Output: oneatlas-frontend/.next/public
   └─ Deploy: Cloudflare Pages

4. Backend deployment:
   ├─ Build: pnpm run build
   ├─ Run migrations: pnpm db:push
   └─ Deploy: wrangler deploy --env production

5. Post-deployment:
   ├─ Health checks
   ├─ Smoke tests
   └─ Slack notification
```

### Deployment Commands

```bash
# Manual deployment (if needed)
cd /home/kevin/dev_oneatlas

# Deploy both frontend + backend
./deploy.sh

# Or separately:

# Deploy frontend only
cd oneatlas-frontend && pnpm wrangler pages deploy .next/public

# Deploy backend only
cd OneaAtlas-Backend && pnpm wrangler deploy --env production

# Database migrations
cd OneaAtlas-Backend && pnpm db:push

# View worker logs
pnpm wrangler tail --env production

# Rollback (use GitHub UI or)
# git revert <commit-sha> && git push
```

---

## Data Flow

### User Request → Response

```
1. User loads oneatlas.app
   ↓
2. Cloudflare Pages serves frontend (from CDN)
   ↓
3. Frontend JS loads and makes API request to api.oneatlas.app
   ↓
4. Cloudflare Worker intercepts request at edge
   ↓
5. Worker extracts X-Tenant-ID from request headers
   ↓
6. Tenant Router Durable Object routes to correct handler
   ↓
7. Middleware adds tenant context to request
   ↓
8. API endpoint executes with tenant schema
   ↓
9. Database query (PostgreSQL) with tenant isolation
   ↓
10. Redis caches response (if cacheable)
    ↓
11. Response returned through Worker
    ↓
12. Frontend receives and renders data
```

### AI Generation Request Flow

```
User: "Generate a CRM app"
  ↓
Frontend POST /api/generate
  ↓
Backend processes through AI Gateway:
  ├─ Try Google Gemini
  ├─ If fails: Try OpenAI
  ├─ If fails: Try Anthropic
  └─ If fails: Return error
  ↓
AI returns generated code
  ↓
Backend:
  ├─ Stores in R2: /tenant-{id}/app-{id}/
  ├─ Creates DNS record: crm.oneatlas.app
  ├─ Queues deployment task
  └─ Returns deployment URL
  ↓
Deployment Worker processes queue:
  ├─ Reads code from R2
  ├─ Deploys to Cloudflare Workers
  ├─ Registers in database
  └─ Notifies user
  ↓
User: "✓ Live at crm.oneatlas.app"
```

---

## Multi-Tenancy

### Isolation Strategies

#### 1. DNS/Subdomain Isolation
- Each app gets unique subdomain: `crm.oneatlas.app`, `hr.oneatlas.app`
- Routed through Tenant Router Durable Object
- Browser sees different domain = different origin (CORS-safe)

#### 2. Schema Isolation (Database)
- PostgreSQL schema per tenant OR tenant_id column in tables
- Queries automatically filter by tenant_id
- Middleware enforces tenant context

#### 3. Cache Isolation
- Redis keys prefixed with tenant_id
- Upstash connections per tenant
- No data leakage between tenants

#### 4. Storage Isolation
- R2 paths: `/tenant-{id}/`
- Signed URLs with tenant validation
- S3 ACLs restrict access

### Enforcing Isolation

All API routes must:
1. Extract tenant_id from X-Tenant-ID header
2. Validate tenant exists and is active
3. Apply tenant_id filter to all queries
4. Include tenant_id in cache keys
5. Log request with tenant_id

Example:
```typescript
export async function withTenantContext(
  request: Request,
  handler: (tenantId: string) => Promise<Response>
): Promise<Response> {
  const tenantId = request.headers.get("X-Tenant-ID");
  
  if (!tenantId) {
    return new Response("Missing tenant", { status: 400 });
  }

  return handler(tenantId);
}
```

---

## Scalability

### Current Limits (Free Tier)

| Resource | Limit | Cost |
|----------|-------|------|
| Cloudflare Workers | 100K requests/day | Free |
| Durable Objects | 1M write units/day | Free |
| Pages bandwidth | Unlimited | Free |
| Neon PostgreSQL | 3GB storage | Free |
| Upstash Redis | 10GB storage | Free |

### Scaling Path

1. **Small (0-1K daily users)**
   - Current setup (free tier)
   - Cost: ~$0-5/month

2. **Growth (1K-10K daily users)**
   - Upgrade Neon: $15/month (100GB)
   - Upgrade Upstash: $10/month (50GB)
   - Cost: ~$25-40/month

3. **Enterprise (10K+ daily users)**
   - Cloudflare Workers: $50/month (10M requests)
   - Dedicated database: $300+/month
   - Horizontal scaling across regions
   - Cost: $500+/month

### Horizontal Scaling

```
Current (Single region):
┌──────────────────┐
│ North America    │
│ us-west (Workers)│
└──────────────────┘

Future (Global):
┌──────────────────┐
│ Global Network   │
│ Workers in 300+  │
│ edge locations   │
└──────────────────┘
   ├─ Auto-scales based on demand
   ├─ Zero latency (request served from nearest edge)
   └─ Zero management (serverless)
```

### Database Scaling

```
Current (Single Postgres):
[PostgreSQL] ← All queries

Future (Read Replicas):
[PostgreSQL Primary] ← Writes
        │
    ┌───┴───┐
    ▼       ▼
[Replica] [Replica] ← Reads (geo-distributed)
```

---

## Security

### Authentication & Authorization

1. **Frontend**: Clerk or Auth0 (OAuth/JWT)
2. **Backend**: Validate JWT token on each request
3. **Multi-tenant**: Enforce tenant_id in JWT claims
4. **API Keys**: For service-to-service auth

### Network Security

- **HTTPS/TLS**: Automatic via Cloudflare
- **DDoS Protection**: Automatic (included with Pages)
- **Rate Limiting**: Implement in Worker middleware
- **CORS**: Restrict to oneatlas.app domains

### Data Security

- **Encryption at Rest**: R2 (S3-compatible)
- **Encryption in Transit**: TLS 1.3
- **Database**: PostgreSQL connections over SSL
- **Redis**: Upstash uses TLS by default

### Secrets Management

Sensitive data in GitHub Actions Secrets:
- `CLOUDFLARE_API_TOKEN`
- `DATABASE_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `GOOGLE_AI_API_KEY`, etc.

Never commit `.env.production.local`!

---

## Monitoring

### Health Checks

```bash
# Frontend health
curl -I https://oneatlas.app/
# Expected: 200 OK

# API health
curl https://api.oneatlas.app/health
# Expected: {"status": "ok", "timestamp": "..."}

# Database health
# Run periodically to check connection

# Redis health
# Ping Upstash cluster
```

### Logging

1. **Cloudflare Workers**: `console.log()` → visible in `wrangler tail`
2. **Frontend**: Browser console + PostHog events
3. **Database**: PostgreSQL query logs (Neon dashboard)
4. **Analytics**: PostHog (behavioral), Better Stack (uptime)

### Metrics to Track

- **API Response Time**: < 500ms (p99)
- **Error Rate**: < 0.1%
- **Cache Hit Rate**: > 80% (for generated apps)
- **Database Connections**: Monitor active connections
- **Uptime**: Target 99.95% (SLA: 99.9%)

---

## Disaster Recovery

### Backup Strategy

1. **Database Backups**
   - Neon: Automatic daily backups (30-day retention)
   - Manual: Scheduled export to R2

2. **Application Code**
   - GitHub: Primary source of truth
   - Cloudflare: Deployed artifacts cached

3. **User Data**
   - R2: Versioning enabled
   - Backup to secondary bucket (monthly)

### Recovery Procedures

#### Database Corruption
```bash
# 1. Restore from Neon backup
# https://neon.tech/docs/manage/backups

# 2. Verify with staging environment
cd OneaAtlas-Backend && pnpm db:push --preview-mode

# 3. Restore production
# Use Neon UI to restore snapshot
```

#### Worker Deployment Failure
```bash
# 1. Check worker logs
pnpm wrangler tail --env production

# 2. Rollback to previous version
# https://dash.cloudflare.com → Workers → Deployments

# 3. Or redeploy latest code
pnpm wrangler deploy --env production
```

#### Complete Outage
```bash
# 1. Check Cloudflare status
# https://www.cloudflarestatus.com

# 2. Check GitHub Actions logs
# https://github.com/TheAiSignal/oneatlas/actions

# 3. Redeploy everything
cd /home/kevin/dev_oneatlas
./deploy.sh

# 4. Verify health checks
curl https://api.oneatlas.app/health
curl https://oneatlas.app/
```

---

## Operational Runbooks

### Adding New Environment Variable

1. Add to `.env.production.example`
2. Update GitHub Actions secrets
3. Set in Cloudflare Workers (Wrangler)
4. Update Docker Compose (for local dev)
5. Document in `DEPLOYMENT.md`

### Deploying Generated App

1. User fills form: "Create CRM App"
2. Backend generates TypeScript/React code
3. Code uploaded to R2: `/tenant-123/crmapp/`
4. DNS record created: `crm.oneatlas.app` → Worker
5. Worker deployed with generated code
6. User notified: "Live at crm.oneatlas.app"

### Scaling Single Tenant

If a tenant grows to need dedicated resources:

1. Clone tenant schema to new database
2. Create dedicated Worker route: `crm-prod.oneatlas.app`
3. Update routing logic to use dedicated resources
4. Migrate data with zero downtime
5. Monitor for performance improvements

---

## Emergency Contacts

- **Cloudflare Support**: https://support.cloudflare.com
- **PostgreSQL (Neon)**: https://neon.tech/support
- **Upstash Support**: https://upstash.com/docs/redis/features/serverless

---

**Last Updated**: May 2026  
**Maintained By**: OneAtlas Team  
**Next Review**: August 2026
