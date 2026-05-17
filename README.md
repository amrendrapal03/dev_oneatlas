# 🌌 OneAtlas.dev — Full-Stack AI Application Synthesizer

Welcome to the central repository for **OneAtlas.dev**, a premium, production-ready full-stack AI application synthesizer. OneAtlas transforms natural language user prompts into high-fidelity, strictly-typed schemas, database engines, serverless API routers, and dynamic web application interfaces instantly.

---

## 🗺️ Monorepo Architecture Overview

OneAtlas is organized as a decoupled, unified monorepo:

* **Frontend Client (Root)**: A premium Next.js 14 web application using Tailwind CSS, Framer Motion, and interactive canvas graphics.
* **Serverless Backend (`/OneaAtlas-Backend`)**: A modular Turborepo monorepo powered by `pnpm workspaces` containing edge API endpoints, database controllers, and a resilient AI orchestrator.

```mermaid
graph TD
    A["Next.js 14 Frontend Client"] -- SSE Stream --> B["apps/api: Edge API Server"]
    B -- Configures --> C["@oneatlas/db: Prisma + Neon Postgres"]
    B -- Calls --> D["@oneatlas/ai: Unified AI Gateway"]
    D -- Cache Lookup --> E["Upstash Redis Cache"]
    D -- Load Balances & Retries --> F["AI API Providers"]
```

---

## 📂 Codebase Mapped Directory Structure

### 🎨 1. Frontend Web Client (`/src`)
* **[src/app/page.tsx](file:///c:/Users/aayan/OneAtlas.dev_Team3/src/app/page.tsx)**: The dynamic landing experience featuring three-dimensional canvas mesh networks.
* **[src/app/dashboard](file:///c:/Users/aayan/OneAtlas.dev_Team3/src/app/dashboard)** & **[src/app/builder](file:///c:/Users/aayan/OneAtlas.dev_Team3/src/app/builder)**: Core developer workspace and drag-and-drop preview modules.
* **[src/components/landing/hero-canvas.tsx](file:///c:/Users/aayan/OneAtlas.dev_Team3/src/components/landing/hero-canvas.tsx)**: Real-time grid-glowing particle system backdrop.

### ⚙️ 2. Edge API & Serverless Services (`/OneaAtlas-Backend/apps`)
* **[apps/api](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/apps/api)**: Edge Router API endpoints. Contains Clerk webhook handlers and CF worker routers.
* **[api/v1/.../generate/route.ts](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/apps/api/src/app/api/v1/orgs/%5BorgId%5D/projects/%5BprojectId%5D/generate/route.ts)**: Implements the **Server-Sent Events (SSE)** streaming protocol to pipe structured progress telemetry directly to the browser.

### 🧠 3. Modular Workspaces & Packages (`/OneaAtlas-Backend/packages`)
* **[@oneatlas/ai](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/packages/ai)**: The gateway wrapping Anthropic, DeepSeek, Google Gemini, and OpenAI with automated fallbacks, exponential retries, and Redis response caching.
* **[@oneatlas/db](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/packages/db)**: Prisma relational client containing full schemas for Users, Billing Plans, Projects, Deployments, and Event Automation Workflows.
* **[@oneatlas/shared](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/packages/shared)**: Shared schemas, Zod validators, and standard exception definitions.

---

## 🛠️ Developer Setup & Installation Guide

Follow these sequential steps to boot the entire full-stack ecosystem:

### 1. Prerequisites
* **Node.js v20.x** or higher.
* **pnpm** installed globally (`npm install -g pnpm`).

### 2. Environment Configuration
Establish the local environment variables. Create a `.env` in the root workspace and inside the backend folder:
```bash
# 1. Create root environment configuration
cp .env.example .env

# 2. Copy config to serverless backend
cp .env OneaAtlas-Backend/.env

# 3. Copy config to database packages
cp .env OneaAtlas-Backend/packages/db/.env
```
> [!IMPORTANT]
> Enforce that both `DATABASE_URL` and `DIRECT_URL` are defined in your `.env` configuration to support transaction pools and direct database migrations on Neon Postgres.

### 3. Core Dependencies & Script Approvals
Install root dependencies and whitelist untrusted package scripts (required for `@prisma/engines` and `sharp` builds under `pnpm`):
```bash
# 1. Install root frontend dependencies
npm install

# 2. Install backend monorepo dependencies
cd OneaAtlas-Backend
pnpm install

# 3. Approve workspace dependencies
pnpm approve-builds
```

### 4. Database Setup & Seeding
Deploy database schemas and populate the local database instance with initial baseline values (Users, Org, Project, Workflows):
```bash
cd OneaAtlas-Backend/packages/db
pnpm run db:generate
npx tsx src/seed.ts
```

### 5. Running the Application locally
Launch both development servers concurrently:
```bash
# From the root directory:
npm run dev:full
```
* **Frontend client**: `http://localhost:3000`
* **Backend edge server**: `http://localhost:3001`

---

## ⚡ Unified Development Scripts

Run these core scripts directly from the workspace root directory:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev:full` | `concurrently "next dev" "cd OneaAtlas-Backend && pnpm dev"` | Spins up both local development servers. |
| `npm run build:full` | `npm run build && cd OneaAtlas-Backend && pnpm build` | Compiles production optimized Next.js builds. |
| `pnpm run type-check` | `turbo run type-check` | Performs full strict TypeScript verification. |
| `pnpm run lint` | `turbo run lint` | Runs monorepo-wide code style checks. |

---

## 🤝 Project Contribution Boundaries

* **AI Gateway Abstractions**: Located in [OneaAtlas-Backend/packages/ai](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/packages/ai).
* **Database Models & Client**: Located in [OneaAtlas-Backend/packages/db](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/packages/db).
* **SSE Endpoint / Middleware**: Located in [OneaAtlas-Backend/apps/api](file:///c:/Users/aayan/OneAtlas.dev_Team3/OneaAtlas-Backend/apps/api).

---

## 📜 License

This project is licensed under the ISC License.
