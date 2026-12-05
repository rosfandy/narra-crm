# Narra CRM

Narra is an AI-powered CRM for small sales teams. It covers the everyday sales workflow — contacts, companies, deals, tasks, notes — and adds a layer of AI that reads your own CRM data to analyze customers, surface insights, answer questions, and draft follow-ups. Every AI feature is grounded in recorded facts: the AI cites its sources, never invents commitments or conversations, and never acts on its own — drafts are suggestions a human reviews, edits, and sends.

## Features

### Core CRM

- **Contacts & companies** — full CRUD, statuses (lead → prospect → customer → inactive), company linking, per-contact activity timeline.
- **Deals & pipeline** — drag-and-drop Kanban board over customizable stages, deal values in any currency, won/lost handled as terminal states, contact/company/deal cross-links.
- **Tasks** — owners, priorities, due dates, completion flow; overdue tasks feed the dashboard.
- **Notes** — free-form notes per contact, which also serve as grounding material for AI analysis and memory.
- **Dashboard** — "needs attention" summary, pipeline distribution, upcoming tasks.
- **Workspaces & roles** — every record is workspace-scoped; members with owner/member roles; per-user settings (profile, preferences, pipeline stages).

### AI layer

- **Customer analysis** — one click summarizes a contact: needs, pain points, buying signals, concerns, and a recommended next action — derived only from that contact's CRM records.
- **AI insights** — analysis results become categorized insight cards (buying signals, customer concerns, sales opportunities, follow-up recommendations), filterable and linked back to the contact and its source notes. Re-analyzing replaces insights instead of duplicating them.
- **AI assistant** — chat about a single customer or the whole workspace. Answers are grounded in real records and cite their sources as clickable chips; questions survive provider failures so they can be retried.
- **Follow-up generator** — drafts a message, communication angle, and next action from the customer's context. Drafts are editable, nothing is sent automatically, and a recommendation can be turned into a task in one click.
- **Customer memory** — long-term recall beyond the CRM record via Hindsight: notes are retained as facts, and the assistant/recall can query "what do I remember about this customer".

## How the AI is built

- **Provider-agnostic** — any OpenAI-compatible endpoint works (`AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, key, temperature, timeouts — all configuration, nothing hardcoded). A deterministic `fake` provider runs the whole AI surface for local development and tests.
- **Grounded by design** — every AI call receives structured CRM context (the contact's records, or the workspace's open deals and overdue tasks). If the records don't contain an answer, the model is instructed to say so rather than guess.
- **Degrades gracefully** — LLM or Hindsight outages never take the CRM down: AI endpoints return `503` with stable, retryable error codes, and failed analyses are stored and visible so they can be retried.
- **Memory isolation** — Hindsight is only touched by a dedicated service; memory scopes map to `workspace:{id}:contact:{id}` banks, and routes never talk to it directly.
- **Human in the loop** — the assistant and follow-up generator cannot send messages; they produce editable drafts, and the user decides what happens next.

## Tech stack

| Layer | Choices |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, TanStack Query, React Router 7, Phosphor icons, oxlint |
| Backend | Node.js, Express 5, Prisma ORM, PostgreSQL 16, Zod validation, JWT sessions in httpOnly cookies, bcrypt, rate-limited auth |
| AI | OpenAI-compatible chat-completions (text + strict JSON-schema structured output), Hindsight for semantic memory |
| Testing | Vitest + Supertest — 120+ API tests covering auth, workspace isolation, CRUD flows, and every AI feature with injected fakes |

## Project layout

```
├── app/                    # React frontend
│   └── src/
│       ├── features/       # one folder per domain (contacts, deals, ai, assistant, …)
│       ├── components/     # layout + shared UI primitives
│       └── pages/          # route-level pages (lazy-loaded)
├── server/                 # Express API
│   ├── src/
│   │   ├── modules/        # one module per domain: routes, schemas, service
│   │   ├── services/       # cross-cutting: AI providers, orchestrator, Hindsight client
│   │   └── middleware/     # auth, validation, error mapping
│   ├── prisma/             # schema, migrations, seed
│   └── tests/              # Vitest + Supertest API suite
└── docker-compose.yml      # PostgreSQL dev (:5435) and test (:5434) databases
```

## Development

Requirements: Node 22+, Docker. `npm install` at the root, copy `server/.env.example` to `server/.env`, then:

```bash
npm run db:up     # start PostgreSQL
npm run seed      # schema + demo data (demo@narra.test / demo1234)
npm run dev       # API on :4000, web on :5173
```

All scripts (`test`, `lint`, `typecheck`, `build`, …) live in the root `package.json`.
