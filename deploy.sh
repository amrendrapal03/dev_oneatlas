#!/bin/bash

###############################################################################
# OneAtlas Deployment Script
# Deploys frontend + backend API to Cloudflare Pages
#
# Usage:
#   ./deploy.sh              # deploy both
#   ./deploy.sh frontend     # deploy frontend only
#   ./deploy.sh backend      # deploy backend API only
###############################################################################

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$ROOT_DIR/oneatlas-frontend"
BACKEND_DIR="$ROOT_DIR/OneaAtlas-Backend"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}→${NC} $1"; }
log_warn()  { echo -e "${YELLOW}⚠${NC} $1"; }
log_error() { echo -e "${RED}✗${NC} $1"; }
log_step()  { echo -e "${BLUE}▸${NC} $1"; }

COMPONENT="${1:-all}"

###############################################################################
# Pre-checks
###############################################################################

log_info "Running pre-deployment checks..."

if ! command -v npx &> /dev/null; then
  log_error "npx not found. Install Node.js >= 20"
  exit 1
fi

# Ensure wrangler is available
if ! npx wrangler --version &> /dev/null 2>&1; then
  log_warn "Installing wrangler..."
  npm install -g wrangler
fi

# Check Cloudflare auth
if ! npx wrangler whoami &> /dev/null 2>&1; then
  log_warn "Not authenticated. Running 'wrangler login'..."
  npx wrangler login
fi

log_info "Pre-deployment checks passed ✓"

###############################################################################
# Deploy Frontend
###############################################################################

deploy_frontend() {
  log_info "═══ Deploying Frontend to Cloudflare Pages ═══"
  cd "$FRONTEND_DIR"

  log_step "Installing dependencies..."
  npm install

  log_step "Building with @cloudflare/next-on-pages..."
  npx @cloudflare/next-on-pages

  if [ ! -d ".vercel/output/static" ]; then
    log_error "Build failed — .vercel/output/static not found"
    exit 1
  fi

  log_step "Deploying to Cloudflare Pages (oneatlas-frontend)..."
  npx wrangler pages deploy .vercel/output/static --project-name=oneatlas-frontend

  log_info "Frontend deployment complete ✓"
}

###############################################################################
# Deploy Backend API
###############################################################################

deploy_backend() {
  log_info "═══ Deploying Backend API to Cloudflare Pages ═══"
  cd "$BACKEND_DIR"

  log_step "Installing dependencies..."
  pnpm install

  log_step "Generating Prisma client..."
  pnpm run db:generate

  log_step "Building backend (turbo)..."
  pnpm run build

  cd "$BACKEND_DIR/apps/api"

  log_step "Building with @cloudflare/next-on-pages..."
  npx @cloudflare/next-on-pages

  if [ ! -d ".vercel/output/static" ]; then
    log_error "Build failed — .vercel/output/static not found"
    exit 1
  fi

  log_step "Deploying to Cloudflare Pages (oneatlas-api)..."
  npx wrangler pages deploy .vercel/output/static --project-name=oneatlas-api

  log_info "Backend API deployment complete ✓"
}

###############################################################################
# Post-deployment verification
###############################################################################

verify_deployment() {
  log_info "Verifying deployment..."
  sleep 5

  # Check frontend
  PAGES_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "https://oneatlas-frontend.pages.dev" 2>/dev/null || echo "000")
  if [ "$PAGES_HEALTH" = "200" ]; then
    log_info "Frontend health check passed ✓"
  else
    log_warn "Frontend returned $PAGES_HEALTH (may need DNS propagation)"
  fi

  # Check API
  API_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "https://oneatlas-api.pages.dev/api/v1/ai/health" 2>/dev/null || echo "000")
  if [ "$API_HEALTH" = "200" ]; then
    log_info "API health check passed ✓"
  else
    log_warn "API returned $API_HEALTH (may need DNS propagation)"
  fi
}

###############################################################################
# Execute
###############################################################################

case "$COMPONENT" in
  frontend)
    deploy_frontend
    ;;
  backend)
    deploy_backend
    ;;
  all)
    deploy_frontend
    deploy_backend
    verify_deployment
    ;;
  *)
    log_error "Unknown component: $COMPONENT"
    echo "Usage: ./deploy.sh [frontend|backend|all]"
    exit 1
    ;;
esac

log_info "Done! 🚀"
echo ""
echo "Deployed URLs:"
echo "  • Frontend: https://oneatlas-frontend.pages.dev"
echo "  • API:      https://oneatlas-api.pages.dev"
echo ""
echo "Custom domains (after DNS setup):"
echo "  • Frontend: https://oneatlas.app"
echo "  • API:      https://api.oneatlas.app"
echo ""
