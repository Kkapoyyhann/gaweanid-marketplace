# Admin API (T23)

Internal admin endpoints for stats, user/job/category management. Every route
is guarded by `requireAdminApi()` (403 "Admin access required" for non-admins).
Reads/writes that legitimately span all rows use the service-role client
(`getAdminSupabase()`); destructive ops are soft-delete only.

## Endpoints

| Method | Path | Notes |
| :--- | :--- | :--- |
| GET | `/api/admin/stats` | Aggregate counts (users by role, jobs by status, reviews, categories). |
| GET | `/api/admin/users` | Paginated; `?page=&limit=&search=&role=&sort=`. |
| GET | `/api/admin/users/[id]` | Profile + stats (job_count, review_count, rating_avg). |
| PATCH | `/api/admin/users/[id]` | `{ is_active?, role? }` — suspend/activate, change role. |
| DELETE | `/api/admin/users/[id]` | Soft-delete (`is_active = false`). |
| GET | `/api/admin/jobs` | Paginated; `?page=&limit=&search=&status=&category=`. |
| GET | `/api/admin/jobs/[id]` | Job + applicants + status_log + reviews. |
| PATCH | `/api/admin/jobs/[id]` | `{ action: "force_cancel", reason }` — overrides transition rules. |
| GET | `/api/admin/categories` | All categories with `job_count`. |
| POST | `/api/admin/categories` | Create `{ name, slug, icon?, description? }`. |
| PATCH | `/api/admin/categories/[id]` | Update fields. |
| DELETE | `/api/admin/categories/[id]` | Soft-delete (`is_active = false`); refuses hard delete if jobs exist. |

## Force-cancel & audit log

`PATCH /api/admin/jobs/[id]` with `{"action":"force_cancel","reason":"..."}`
runs `admin_force_cancel_job()`, which cancels any non-terminal job and writes
a `job_status_log` row with `actor_role = 'ADMIN'` and the reason as `note`.

## Plan compliance (T23 "TIDAK boleh")

- Soft-delete only — no real user/category deletion.
- No bulk operations (individual actions only).
- No audit log beyond `job_status_log`.
- No export/download. No admin self-creation (admin is seeded).

## QA (run once Supabase is up — `supabase start` + `db reset`)

```bash
curl http://localhost:3000/api/admin/stats          -H "Cookie: $ADMIN_SESSION"   # 200 + counts
curl http://localhost:3000/api/admin/stats          -H "Cookie: $CLIENT_SESSION"  # 403
curl http://localhost:3000/api/admin/users          -H "Cookie: $ADMIN_SESSION"   # paginated

# Force-cancel an in_progress job (normally blocked)
curl -X PATCH http://localhost:3000/api/admin/jobs/$JOB \
  -H "Cookie: $ADMIN_SESSION" -H 'Content-Type: application/json' \
  -d '{"action":"force_cancel","reason":"Violation of terms"}'   # 200, status=cancelled, logged

# Category CRUD
curl -X POST  http://localhost:3000/api/admin/categories -H "Cookie: $ADMIN_SESSION" \
  -d '{"name":"Tukang Las","slug":"tukang-las","icon":"flame"}'  # 201
curl -X PATCH http://localhost:3000/api/admin/categories/$CAT -H "Cookie: $ADMIN_SESSION" \
  -d '{"name":"Tukang Las & Besi"}'                              # 200
curl -X DELETE http://localhost:3000/api/admin/categories/$CAT -H "Cookie: $ADMIN_SESSION"  # 200, is_active=false
```
