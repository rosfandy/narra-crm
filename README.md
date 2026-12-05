# Narra CRM

AI-powered CRM for small sales teams. Core CRM (contacts, companies, deals, pipeline, tasks, notes) plus provider-agnostic AI: customer analysis, insights, a grounded chat assistant, and follow-up drafts — with optional long-term memory via [Hindsight](https://github.com/hindsight-ai).

## Structure

| Path | What it is |
| --- | --- |
| `app/` | React 19 + Vite + Tailwind frontend |
| `server/` | Express 5 + Prisma + PostgreSQL API (`/api/v1`, envelope responses, workspace-scoped) |
| `docker-compose.yml` | Two PostgreSQL instances: dev (`:5435`) and test (`:5434`) |

Single npm package at the root — all scripts run from the repo root.

## Requirements

- Node.js 22+
- Docker (for the databases)
- An OpenAI-compatible LLM endpoint for AI features — optional; the CRM works without it

## Quick start

```bash
# 1. Databases
docker compose up -d          # or: npm run db:up

# 2. Dependencies (single install for app + server, runs prisma generate)
npm install

# 3. Environment
cp server/.env.example server/.env
#   edit server/.env — set JWT_SECRET, and AI_* / HINDSIGHT_* if you want AI features

# 4. Schema + demo data
npx prisma migrate deploy --schema server/prisma/schema.prisma
npm run seed

# 5. Run both apps
npm run dev
```

Open **http://localhost:5173** and sign in with **demo@narra.test / demo1234**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API (`:4000`) + web (`:5173`) together via `dev.ps1` / `dev.sh` |
| `npm run dev:api` / `npm run dev:app` | Run one side only |
| `npm run build` | Type-check and build the frontend (`app/dist`) |
| `npm run test` | Server test suite (uses the `:5434` test database) |
| `npm run lint` / `npm run typecheck` | oxlint and `tsc --noEmit` for both sides |
| `npm run seed` | Wipe and re-create the demo workspace with sample data (safe to re-run) |
| `npm run db:up` / `db:push` / `db:studio` | Start databases / push schema / inspect data |

## Configuration (`server/.env`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (dev db on `:5435`) |
| `JWT_SECRET` | Session signing secret (min 16 chars) |
| `CORS_ORIGIN` | Frontend origin (`http://localhost:5173`) |
| `AI_PROVIDER` | `openai-compatible` \| `openai` \| `fake` |
| `AI_BASE_URL` | OpenAI-compatible endpoint, e.g. `https://host/v1` |
| `AI_API_KEY` | API key for that endpoint |
| `AI_MODEL` | Model name, e.g. `zai/glm-5.3-flash` |
| `AI_TEMPERATURE` / `AI_MAX_TOKENS` / `AI_TIMEOUT` | Generation settings |
| `HINDSIGHT_API_URL` | Hindsight memory service (unset = memory features report unavailable) |
| `HINDSIGHT_API_KEY` / `HINDSIGHT_TIMEOUT` | Hindsight auth and timeout |

No provider or model is hardcoded — any OpenAI-compatible endpoint works, and `AI_PROVIDER=fake` runs the AI surface deterministically for local development and tests.

## Design notes

- **Graceful degradation** — if the LLM or Hindsight is down, the CRM keeps working; AI endpoints return `503` with a stable, retryable error code.
- **Memory isolation** — Hindsight is never called from route handlers, and memory scopes map to `workspace:{id}:contact:{id}` banks.
- **Human-in-the-loop AI** — the assistant and follow-up generator never send anything automatically; drafts are user-editable, and a task can be created from a recommendation.
- **Grounding** — AI answers cite their sources (contact, notes, deals, tasks) and must not present assumptions as recorded facts.
