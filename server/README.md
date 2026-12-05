# narra-api

Phase 1 Core CRM API: Express 5, Prisma 6, PostgreSQL.

## Run

```bash
docker compose up -d          # Postgres on 127.0.0.1:5435, test DB on 5434
cp .env.example .env          # then set JWT_SECRET to a long random string
npm install
npx prisma migrate deploy
npm run dev                   # http://localhost:4000
```

Health check: `GET /api/v1/health`.

## Demo data

```bash
npm run seed                  # demo@narra.test / demo1234
```

The seed wipes and recreates **only** the demo user's workspace, so it is safe to
rerun and will not touch other workspaces in the same database.

## Test

```bash
npm test                      # needs the test DB on 5434
```

`resetDatabase()` refuses to run unless `DATABASE_URL` contains `narra_test`.

## Layout

```
src/modules/<domain>   routes, controller, service, schemas per domain
src/middleware         auth, validation, error, rate limit
src/services           activity recorder
prisma/schema.prisma   data model, one migration
```

All responses use `{ success, data, meta }` or `{ success, error: { code, message, details } }`.
Every query is scoped to the caller's workspace; ids from another workspace
return 404, and cross-workspace references in a body return 422.

## Before production

- Rotate `JWT_SECRET`; never reuse the dev value.
- Delete the demo user before opening the app to real users.
- `npm audit --omit=dev` is clean as of the last commit; keep it that way.
