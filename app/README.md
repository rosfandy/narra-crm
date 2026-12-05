# narra

Phase 1 Core CRM UI: React 19, Vite, TanStack Query, Tailwind.

Requires `narra-api` running on port 4000.

```bash
npm install
npm run dev       # http://localhost:5173, proxies /api to :4000
npm run build
npm run lint
```

Sign in with the seeded demo account: `demo@narra.test` / `demo1234`
(run `npm run seed` in `narra-api` first).

## Pages

| Route | Page |
|---|---|
| `/` | Overview: needs attention, metrics, pipeline, upcoming tasks |
| `/contacts`, `/contacts/:id` | Contacts list and detail (notes, deals, tasks, activity) |
| `/companies`, `/companies/:id` | Companies list and detail |
| `/deals`, `/deals/:id` | Kanban board + table, deal detail |
| `/tasks` | Task list with complete/reopen |
| `/notifications` | Activity feed |
| `/settings/profile`, `/settings/preferences`, `/settings/pipeline` | Settings |
| `/users` | Workspace members |
