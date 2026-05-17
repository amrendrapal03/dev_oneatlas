# OneAtlas Deployment Guide Index

Start here! 👇

## 🚀 Quick Start (Choose Your Path)

### ⏱️ I have 30 minutes (Let's go live!)
→ Read: [**QUICK-DEPLOY.md**](./QUICK-DEPLOY.md)
- Step-by-step deployment instructions
- Environment setup
- GitHub Actions configuration
- Verification & troubleshooting

### 📖 I want complete reference (Build understanding)
→ Read: [**DEPLOYMENT.md**](./DEPLOYMENT.md)
- Full architecture diagrams
- Component details
- Multi-tenant setup
- Generated app deployment
- Monitoring & observability
- CI/CD pipeline

### 🏗️ I need to understand the system (Architecture deep-dive)
→ Read: [**ARCHITECTURE.md**](./ARCHITECTURE.md)
- System design overview
- Component interactions
- Data flow diagrams
- Multi-tenancy strategies
- Scalability path
- Security & compliance
- Disaster recovery

### ✅ What do I need to do? (Executive summary)
→ Read: [**DEPLOYMENT-SUMMARY.md**](./DEPLOYMENT-SUMMARY.md)
- Current status (what's done)
- Next steps (what to do)
- Files created
- Costs breakdown
- Production checklist
- Launch timeline

---

## 📋 File Overview

| File | Purpose | Read Time |
|------|---------|-----------|
| `QUICK-DEPLOY.md` | 30-min deployment guide | 10 min |
| `DEPLOYMENT.md` | Complete reference | 30 min |
| `ARCHITECTURE.md` | System design & ops | 30 min |
| `DEPLOYMENT-SUMMARY.md` | Status & checklist | 10 min |
| `wrangler.toml` | Worker configuration | 5 min |
| `deploy.sh` | Manual deploy script | - |
| `.env.production.example` | Secrets template | - |
| `.github/workflows/cloudflare-deploy.yml` | GitHub Actions CI/CD | 5 min |

---

## 🎯 What You Have

✅ **Infrastructure as Code**
- Cloudflare Workers + Pages configured
- Multi-tenant architecture (Durable Objects)
- Database + Redis + Storage setup
- Automated deployment pipeline

✅ **Converted from Submodules**
- OneaAtlas-Backend/ → Regular folder
- oneatlas-frontend/ → Regular folder
- Single repository (easier collaboration)

✅ **Production-Ready**
- Health checks configured
- Environment templates
- Monitoring hooks
- Disaster recovery procedures

---

## 🚀 Deployment Timeline

```
5 min:  Setup credentials (copy .env)
5 min:  Connect GitHub to Cloudflare Pages
5 min:  Deploy backend to Workers
5 min:  Configure DNS records
5 min:  Verify deployment (health checks)
────
25 min: LIVE! 🎉
```

Add 5 min if setting up GitHub Actions (auto-deploy).

---

## 📍 Your URLs After Deployment

- **Frontend**: `https://oneatlas.app`
- **Backend API**: `https://api.oneatlas.app`
- **Generated Apps**: `https://crm.oneatlas.app`, `https://hr.oneatlas.app`, etc.
- **Admin Panel**: `https://admin.oneatlas.app`

---

## 💰 Costs

| Tier | Monthly Cost | Users | Infrastructure |
|------|-------------|-------|-----------------|
| Free | $0 | 0-100 | Cloudflare free tier |
| Growth | $50-100 | 100-10K | Upgraded databases |
| Enterprise | $500+ | 10K+ | Dedicated resources |

---

## 🆘 Need Help?

1. **Quick questions?** → Check [QUICK-DEPLOY.md](./QUICK-DEPLOY.md) FAQ
2. **Something broke?** → See Troubleshooting section in [DEPLOYMENT.md](./DEPLOYMENT.md)
3. **Understanding system?** → Read [ARCHITECTURE.md](./ARCHITECTURE.md)
4. **What's next?** → See [DEPLOYMENT-SUMMARY.md](./DEPLOYMENT-SUMMARY.md)

---

## ✨ Quick Commands

```bash
# Deploy both frontend + backend
./deploy.sh

# Deploy frontend only
cd oneatlas-frontend && pnpm wrangler pages deploy .next/public

# Deploy backend only
cd OneaAtlas-Backend && pnpm wrangler deploy --env production

# View live logs
pnpm wrangler tail --env production

# Test API health
curl https://api.oneatlas.app/health

# Test multi-tenant routing
curl -H "X-Tenant-ID: test" https://api.oneatlas.app/health
```

---

## 📚 External Resources

- **Cloudflare Docs**: https://developers.cloudflare.com
- **Wrangler CLI**: https://developers.cloudflare.com/workers/wrangler
- **Durable Objects**: https://developers.cloudflare.com/durable-objects
- **Pages Guide**: https://developers.cloudflare.com/pages
- **PostgreSQL (Neon)**: https://neon.tech/docs
- **Upstash**: https://upstash.com/docs

---

## 🎉 Ready to Deploy?

1. ✅ Read [QUICK-DEPLOY.md](./QUICK-DEPLOY.md)
2. ✅ Follow the 30-minute setup
3. ✅ Verify with health checks
4. ✅ Go live! 🚀

**Status**: Ready to deploy (all configuration complete)  
**Estimated time to live**: 30 minutes  
**Complexity**: Low (guided steps)

---

**Let's ship! 🚀**
