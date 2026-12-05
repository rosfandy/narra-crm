# app CRM

AI-powered CRM: core CRM (contacts, companies, deals, pipeline, tasks, notes) + provider-agnostic AI (analysis, insights, assistant, follow-up drafts) with Hindsight memory.

- `server/` — Express + Prisma + PostgreSQL backend (`/api/v1`)
- `app/` — React + Vite frontend

## Prerequisites

- Node.js 22+
- Docker (for the PostgreSQL databases)
- An OpenAI-compatible LLM endpoint for AI features (optional — the CRM works without it)

## Setup

```bash
# 1. Start the databases (dev on 5435, test on 5434)
docker compose up -d

# 2. Install dependencies
cd server && npm install && cd ..
cd app && npm install && cd ..

# 3. Configure the API environment
cp server/.env.example server/.env
# edit server/.env: JWT_SECRET, AI_* (LLM endpoint), HINDSIGHT_* (memory)

# 4. Create the schema and demo data
cd server
npx prisma migrate deploy
npm run seed
```

## Run

```bash
# both apps (API on :4000, web on :5173)
./dev.ps1        # Windows
./dev.sh         # macOS / Linux
```

Then open http://localhost:5173 and sign in with `demo@app.test` / `demo1234`.

Or run them separately:

```bash
cd server && npm run dev     # API  → http://localhost:4000
cd app && npm run dev         # Web  → http://localhost:5173 (proxies /api → :4000)
```

## Test

```bash
cd server
npm test                        # uses the test database on :5434
```

## Environment (server/.env)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (dev db on port 5435) |
| `JWT_SECRET` | Session signing secret (min 16 chars) |
| `CORS_ORIGIN` | Frontend origin (`http://localhost:5173`) |
| `AI_PROVIDER` | `openai-compatible` \| `openai` \| `fake` |
| `AI_BASE_URL` | OpenAI-compatible endpoint, e.g. `https://host/v1` |
| `AI_API_KEY` | API key for the endpoint |
| `AI_MODEL` | Model name, e.g. `zai/glm-5.3-flash` |
| `AI_TEMPERATURE` / `AI_MAX_TOKENS` / `AI_TIMEOUT` | Generation settings |
| `HINDSIGHT_API_URL` | Hindsight memory service (optional; unset = memory features report unavailable) |
| `HINDSIGHT_API_KEY` / `HINDSIGHT_TIMEOUT` | Hindsight auth and timeout |

AI features degrade gracefully: if the LLM or Hindsight is down, the CRM keeps working and AI endpoints return `503` with a retryable error.

## Useful commands

```bash
cd server
npm run seed                    # reset the demo workspace with sample data (safe to re-run)
npx prisma migrate deploy       # apply migrations
npx prisma studio               # inspect the database
```

