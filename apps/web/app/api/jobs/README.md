# Jobs API (T10)

Job posting, listing, and applications. All routes use `requireAuth()` /
`requireRole()` from `apps/web/lib/auth/server.ts`. Geo is handled in SQL
(PostGIS) via the helpers in migration `20260310000001_job_api.sql` — never in JS.

## Endpoints

| Method | Path | Auth | Notes |
| :--- | :--- | :--- | :--- |
| POST | `/api/jobs` | CLIENT | Create job. Body = `CreateJobInput`. Returns 201 + job. |
| GET | `/api/jobs` | public | Filter + sort + keyset pagination. |
| GET | `/api/jobs/[id]` | public* | Single job (RLS governs visibility). |
| PATCH | `/api/jobs/[id]` | creator | Only while `status = open`. |
| DELETE | `/api/jobs/[id]` | creator | Soft delete → `status = cancelled`. |
| POST | `/api/jobs/[id]/applications` | WORKER | One per worker per job; job must be `open`. |
| GET | `/api/jobs/[id]/applications` | creator | List applicants (+ name, avatar). |
| PATCH | `/api/jobs/[id]/applications/[appId]` | creator | `{ status: accepted \| rejected }`. |

\* open jobs are public; non-open jobs are visible only to participants/admin.

## GET /api/jobs query params

- `category` (uuid), `status` (job_status), `urgency` (low/normal/urgent)
- `search` — matches title + description (ILIKE)
- `sort` — `newest` (default) | `nearest` | `budget`
- `near_lat`, `near_lng` — required when `sort=nearest`
- `cursor` — opaque keyset cursor from the previous response
- `limit` — 1..50 (default 10)

Response: `{ "data": JobListItem[], "nextCursor": string | null }`.
Pagination is cursor-based (keyset on `created_at,id` or `budget_max,id`), not offset.

## Status codes

- `400` validation error (Zod field issues in `details`) / bad request
- `401` not authenticated
- `403` wrong role / not the resource owner
- `404` not found
- `409` conflict (job not editable; worker already applied)

## QA (run once Supabase is up — `supabase start` + `db reset`)

```bash
# Create (CLIENT token)
curl -X POST http://localhost:3000/api/jobs \
  -H "Authorization: Bearer $CLIENT_TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Servis AC","description":"AC tidak dingin, butuh teknisi untuk cek dan servis","category_id":"'"$CAT"'","location":{"lat":-6.2,"lng":106.816},"budget_min":100000,"budget_max":300000,"urgency":"normal"}'

# List + detail
curl http://localhost:3000/api/jobs
curl http://localhost:3000/api/jobs/$JOB_ID

# Validation / authz
curl -X POST http://localhost:3000/api/jobs -H "Authorization: Bearer $CLIENT_TOKEN" -d '{"title":""}'   # 400
curl -X POST http://localhost:3000/api/jobs                                                              # 401
curl -X POST http://localhost:3000/api/jobs -H "Authorization: Bearer $WORKER_TOKEN" -d '{...}'          # 403

# Application accept flow
curl -X POST  http://localhost:3000/api/jobs/$JOB_ID/applications -H "Authorization: Bearer $WORKER_TOKEN"   # 201
curl         http://localhost:3000/api/jobs/$JOB_ID/applications -H "Authorization: Bearer $CLIENT_TOKEN"    # list
curl -X PATCH http://localhost:3000/api/jobs/$JOB_ID/applications/$APP_ID \
  -H "Authorization: Bearer $CLIENT_TOKEN" -d '{"status":"accepted"}'   # job -> assigned, others rejected
```
