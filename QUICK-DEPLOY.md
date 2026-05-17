# 🚀 OneAtlas Quick Deploy Guide

Fast-track deployment of OneAtlas to Cloudflare (Pages + Workers) with multi-tenant subdomain routing.

## Prerequisites

- Cloudflare account (free tier OK to start)
- GitHub account (with TheAiSignal/oneatlas repository)
- Node.js 20+
- `pnpm` package manager

## Step 1: Get Your Credentials (5 min)

### Cloudflare
1. Go to https://dash.cloudflare.com
2. **Account ID**: Bottom right of dashboard → Copy
3. **API Token**: Menu → API Tokens → Create Token
   - Use "Edit Cloudflare Workers" template
   - Copy the token

### Database (PostgreSQL)
- Use **Neon** (free PostgreSQL hosting):
  1. Go to https://neon.tech
  2. Sign up → Create project
  3. Copy connection string: `postgresql://user:pass@host/dbname`

### External APIs (Optional, but recommended)
- **Google Generative Language**: https://makersuite.google.com/app/apikey
- **OpenAI**: https://platform.openai.com/api-keys
- **Anthropic**: https://console.anthropic.com
- **Upstash Redis**: https://console.upstash.com (free tier: 10GB)

## Step 2: Configure Environment (5 min)

```bash
cd /home/kevin/dev_oneatlas

# Copy template and fill in your credentials
cp .env.production.example .env.production.local

# Edit with your values
nano .env.production.local
```

**Minimum required:**
```env
DATABASE_URL=postgresql://user:pass@neon.tech/oneatlas
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
CLOUDFLARE_ZONE_ID=your_zone_id_for_oneatlas.app
```

## Step 3: Connect GitHub to Cloudflare Pages (5 min)

In Cloudflare Dashboard:

1. **Build & Deploy** → **Pages** → **Create application**
2. **Connect to Git**
   - Select "GitHub"
   - Authorize Cloudflare
   - Select repo: `TheAiSignal/oneatlas`
3. **Build settings:**
   ```
   Framework: Next.js
   Build command: cd oneatlas-frontend && npm run build
   Build output directory: oneatlas-frontend/.next/public
   ```
4. **Environment variables:**
   ```
   NEXT_PUBLIC_API_URL = https://api.oneatlas.app
   NEXT_PUBLIC_APP_URL = https://oneatlas.app
   NEXT_PUBLIC_ENVIRONMENT = production
   DATABASE_URL = (copy from .env.production.local)
   ```
5. Click **Save and Deploy**

## Step 4: Deploy Backend to Workers (5 min)

```bash
cd /home/kevin/dev_oneatlas

# Authenticate with Cloudflare
pnpm wrangler login

# Deploy to production
pnpm wrangler deploy --env production
```

Expected output:
```
✓ Uploaded oneatlas-api-prod (Version ID: abc123...)
✓ Published to https://api.oneatlas.app/
```

## Step 5: Configure DNS (5 min)

In Cloudflare Dashboard → DNS Records:

Add these CNAME records:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| CNAME | api | workers.oneatlas.app | Proxied 🟠 |
| CNAME | *.gen | workers.oneatlas.app | Proxied 🟠 |
| CNAME | www | oneatlas.pages.dev | Proxied 🟠 |

_Make sure records are **Proxied** (orange cloud) not DNS only (gray cloud)_

## Step 6: Verify Deployment (5 min)

```bash
# Check frontend
curl -I https://oneatlas.app/

# Expected: 200 OK

# Check API
curl https://api.oneatlas.app/health

# Expected: {"status": "ok"}
```

## Step 7: Setup GitHub Actions (Auto-Deploy)

In GitHub repository settings:

**Secrets** → **Actions** → **New repository secret**

Add these secrets:
```
CLOUDFLARE_API_TOKEN = (from dashboard)
CLOUDFLARE_ACCOUNT_ID = (from dashboard)
DATABASE_URL = (from Neon)
UPSTASH_REDIS_REST_URL = (from Upstash)
UPSTASH_REDIS_REST_TOKEN = (from Upstash)
GOOGLE_AI_API_KEY = (from Google)
OPENAI_API_KEY = (from OpenAI)
ANTHROPIC_API_KEY = (from Anthropic)
DEEPSEEK_API_KEY = (from DeepSeek)
```

Now, every push to `main` automatically deploys!

## Testing Multi-Tenant Routing

Once deployed:

```bash
# Test main app
curl https://oneatlas.app/

# Test API with tenant context
curl -H "X-Tenant-ID: test-tenant" https://api.oneatlas.app/health

# Test subdomain routing (generated apps)
# Visit https://crm.oneatlas.app in browser
# Should route through tenant router to appropriate API
```

## Creating Generated App Subdomains

Once live, users can generate apps that auto-deploy:

1. User selects: "Create CRM App"
2. Backend generates code + deploys to Cloudflare
3. Creates DNS record: `crm.oneatlas.app`
4. User sees: **Live at https://crm.oneatlas.app** ✓

## Troubleshooting

### 502 Bad Gateway on API
```bash
# Check if worker is deployed
pnpm wrangler deployments list --env production

# Check logs
pnpm wrangler tail --env production
```

### DNS not resolving
```bash
# Verify DNS records
nslookup api.oneatlas.app
nslookup crm.oneatlas.app

# DNS changes can take up to 48 hours
```

### Build fails on Pages
```bash
# Check build command in Pages settings:
# Should be: cd oneatlas-frontend && npm run build

# If failing, manually test:
cd oneatlas-frontend
npm run build
```

### Database connection error
```bash
# Verify DATABASE_URL is correct
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"
```

## Monitoring

### Real-time Logs
```bash
pnpm wrangler tail --env production
```

### Cloudflare Analytics
- https://dash.cloudflare.com → Analytics
- View requests, errors, cache performance

### PostHog Analytics (Optional)
- https://us.posthog.com → Set up your account
- Add `NEXT_PUBLIC_POSTHOG_KEY` to environment

## Next Steps

1. ✅ **Deploy** - Use this guide
2. 🔒 **Secure** - Add authentication (Clerk, Auth0)
3. 📊 **Monitor** - Set up PostHog + Better Stack
4. 🎨 **Customize** - Update branding in `oneatlas-frontend`
5. 🚀 **Launch** - Enable generated apps for users

## Production Checklist

Before going live:

- [ ] All environment variables set
- [ ] Database migrations applied (`pnpm db:push`)
- [ ] Frontend deployed to Pages
- [ ] Backend deployed to Workers
- [ ] DNS records configured (CNAME for api.*, *.gen)
- [ ] SSL/TLS enabled (automatic)
- [ ] Health checks passing
- [ ] Monitoring configured
- [ ] GitHub Actions working
- [ ] Staging environment tested

## Support

- **Cloudflare Docs**: https://developers.cloudflare.com
- **Wrangler CLI**: https://developers.cloudflare.com/workers/wrangler
- **Durable Objects**: https://developers.cloudflare.com/durable-objects
- **Pages**: https://developers.cloudflare.com/pages

---

**Deployment time:** ~30 minutes  
**Estimated cost (free tier):** $0-5/month after free limits

Happy deploying! 🎉
