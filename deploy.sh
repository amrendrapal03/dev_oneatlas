#!/bin/bash

###############################################################################
# OneAtlas Deployment Script
# Deploys frontend to Cloudflare Pages and backend to Cloudflare Workers
###############################################################################

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$ROOT_DIR/oneatlas-frontend"
BACKEND_DIR="$ROOT_DIR/OneaAtlas-Backend"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
  echo -e "${GREEN}→${NC} $1"
}

log_warn() {
  echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
  echo -e "${RED}✗${NC} $1"
}

###############################################################################
# Pre-deployment checks
###############################################################################

log_info "Running pre-deployment checks..."

# Check if Wrangler is installed
if ! command -v wrangler &> /dev/null; then
  log_error "Wrangler CLI not found. Install with: pnpm add -g @cloudflare/wrangler"
  exit 1
fi

# Check if authenticated with Cloudflare
if ! wrangler whoami &> /dev/null; then
  log_warn "Not authenticated with Cloudflare. Running 'wrangler login'..."
  wrangler login
fi

# Check environment variables
if [ ! -f "$ROOT_DIR/.env.production.local" ]; then
  log_error ".env.production.local not found. Create it with required variables."
  exit 1
fi

log_info "Pre-deployment checks passed ✓"

###############################################################################
# Build frontend
###############################################################################

log_info "Building frontend..."
cd "$FRONTEND_DIR"

if [ ! -d "node_modules" ]; then
  log_info "Installing frontend dependencies..."
  pnpm install
fi

pnpm run build

if [ ! -d ".next/public" ]; then
  log_error "Frontend build failed - .next/public not found"
  exit 1
fi

log_info "Frontend build complete ✓"

###############################################################################
# Build backend
###############################################################################

log_info "Building backend..."
cd "$BACKEND_DIR"

if [ ! -d "node_modules" ]; then
  log_info "Installing backend dependencies..."
  pnpm install
fi

pnpm run build

log_info "Backend build complete ✓"

###############################################################################
# Deploy backend to Workers
###############################################################################

log_info "Deploying backend to Cloudflare Workers..."
cd "$BACKEND_DIR"

# Load environment variables
set -a
source "$ROOT_DIR/.env.production.local"
set +a

# Deploy to production
pnpm wrangler deploy --env production

if [ $? -ne 0 ]; then
  log_error "Backend deployment failed"
  exit 1
fi

log_info "Backend deployment complete ✓"

###############################################################################
# Deploy frontend to Pages
###############################################################################

log_info "Deploying frontend to Cloudflare Pages..."
cd "$FRONTEND_DIR"

# Deploy to Pages
pnpm wrangler pages deploy .next/public

if [ $? -ne 0 ]; then
  log_error "Frontend deployment failed"
  exit 1
fi

log_info "Frontend deployment complete ✓"

###############################################################################
# Post-deployment verification
###############################################################################

log_info "Verifying deployment..."

# Check API health
sleep 2
API_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "https://api.oneatlas.app/health")

if [ "$API_HEALTH" = "200" ]; then
  log_info "API health check passed ✓"
else
  log_warn "API health check returned $API_HEALTH (expected 200)"
fi

# Check Pages health
PAGES_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "https://oneatlas.app")

if [ "$PAGES_HEALTH" = "200" ]; then
  log_info "Pages health check passed ✓"
else
  log_warn "Pages health check returned $PAGES_HEALTH (expected 200)"
fi

###############################################################################
# Success
###############################################################################

log_info "Deployment complete! 🚀"
echo ""
echo "Deployed URLs:"
echo "  • Frontend: https://oneatlas.app"
echo "  • API:      https://api.oneatlas.app"
echo "  • Admin:    https://admin.oneatlas.app"
echo ""
echo "Monitoring:"
echo "  • Logs: https://dash.cloudflare.com"
echo "  • Analytics: https://us.posthog.com"
echo ""
