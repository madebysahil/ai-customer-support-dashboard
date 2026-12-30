# Kova — AI Customer Support Dashboard

Full-stack customer support web application built with **Next.js 16**, **React 19**, **TypeScript**, **Express.js**, **Prisma**, **PostgreSQL (`pgvector`)**, **Socket.io**, and LLM-assisted copilot workflows.

- **Live Demo:** [ai-customer-support-dashboard-front-roan.vercel.app](https://ai-customer-support-dashboard-front-roan.vercel.app/)
- **Backend API:** Hosted on Render (`free` tier — initial cold start after inactivity can take ~10–15 seconds).
- **Demo Access:** Use the **Demo Admin** or **Demo Agent** quick-login buttons on `/login`. *(Sandbox demo workspace accounts only.)*

---

## Core Features

- **Authentication & Session Rotation:** `bcrypt` password hashing, 15-minute JWT access tokens, 7-day `HttpOnly` refresh cookies (`Secure` + `SameSite=None` in production), and database-backed refresh token rotation (`Session` model).
- **Role-Based Access Control (RBAC):** Backend route guards (`ADMINISTRATOR`, `MANAGER`, `SUPPORT_AGENT`) across `/users`, `/audit-logs`, and `PATCH /settings/:key`, paired with admin-gated navigation (`Team` in sidebar and `Cmd+K` command palette).
- **Support Workspace:** Unified dashboard KPIs, priority queue, tickets with comments, customer directory (paginated, validated via Zod), knowledge base documents, notifications, and live chat inbox powered by **Socket.io**.
- **AI Copilot & RAG Foundations:** Streaming copilot endpoint (`POST /api/v1/copilot/stream`) using OpenRouter (`openrouter/free`, with an optional `GeminiProvider` class in `backend/src/ai/`), configurable confidence escalation threshold (`SystemSetting`), and `pgvector` cosine-similarity search (`GoogleEmbeddingProvider` + `PgVectorStore`).
- **Analytics & Observability:** 7D / 30D Recharts views for AI token usage and escalation distribution by priority.

> **Current Scope Notes:** PDF/HTML file parsing for RAG ingestion currently reads raw text metadata (`metadata.rawText`), `ConversationSummary` / sentiment endpoints are schema-ready but not yet exposed via routes, and optional settings channels (email digests, desktop push, 2FA) are marked unavailable in the UI.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js `16.3.0` (App Router), React `19.2.8`, TypeScript, Tailwind CSS, Radix UI, TanStack Query & Virtual, React Hook Form, Zod, Recharts, Socket.io Client |
| **Backend** | Node.js, Express `4.18.3`, TypeScript, Prisma `5.10.2`, Socket.io `4.7.4`, Zod, JWT, `bcrypt`, Helmet, CORS, Rate Limiting |
| **Database** | PostgreSQL with `pgvector` (Neon in production, Docker Compose locally) |
| **Deployment** | Vercel (Frontend + `/api/*` rewrite proxy), Render (Backend), Neon (Database) |

---

## Project Structure

```text
ai-customer-support-dashboard/
├── backend/
│   ├── prisma/          # Prisma schema (16 models, pgvector) & idempotent seed.ts
│   └── src/             # Express routes, controllers, services, AI/RAG, Socket.io, Zod validators
├── frontend/
│   └── src/             # Next.js App Router pages, layout, Radix/Tailwind components, hooks, contexts
├── tests/               # E2E and stress test suites
├── docker-compose.yml   # Local PostgreSQL with pgvector
├── render.yaml          # Render backend deployment blueprint
└── vercel.json          # Vercel frontend config
```

---

## Local Development

### 1. Start PostgreSQL (`pgvector`)
```bash
docker compose up -d
```

### 2. Configure Environment Variables
Copy `.env.example` into `backend/.env` and `frontend/.env.local`, filling in `DATABASE_URL`, JWT secrets, `OPENROUTER_API_KEY` (and optional `GEMINI_API_KEY`), `BACKEND_URL`, and `NEXT_PUBLIC_SOCKET_URL`.

> **Production Vercel Tip:** Set `BACKEND_URL` (e.g., your Render URL) on Vercel so `next.config.mjs` proxies `/api/*` requests and keeps refresh cookies first-party across page reloads. Keep `NEXT_PUBLIC_SOCKET_URL` pointed directly at your Render backend URL for WebSocket connections.

### 3. Install, Generate, Push & Seed
```bash
npm install
npm --workspace backend run db:generate
npm --workspace backend run db:push
npx --workspace backend prisma db seed   # Idempotent: safe to re-run
```

### 4. Run Dev Servers
```bash
npm run dev
```
Frontend runs on `http://localhost:3000` and backend runs on `http://localhost:5001`.
