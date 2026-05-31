# Matches API (T15 — Geo-Matching Engine)

PostGIS-powered matching: find the nearest available workers for a job and run
the apply/accept/reject flow. All distance math happens in SQL (PostGIS
`ST_DWithin` / `ST_Distance`) — never in JS, and worker locations are queried
live (no caching). Backed by `match_job()`, `find_nearby_workers()`,
`accept_application()`, and `worker_job_distance()` in
`packages/db/supabase/migrations`.

## Endpoints

| Method | Path | Auth | Notes |
| :--- | :--- | :--- | :--- |
| POST | `/api/matches/find` | job creator | Find ≤N nearest available workers in radius; create pending applications; job → `matching`. |
| GET | `/api/matches/job/[job_id]` | job creator | Current matches (applications + worker info), sorted by distance. |
| POST | `/api/matches/[match_id]/accept` | job creator | Accept worker → job `assigned`, others rejected (atomic). |
| POST | `/api/matches/[match_id]/reject` | job creator | Reject one matched worker. |
| POST | `/api/jobs/[id]/apply` | WORKER | Worker self-applies (one per worker per job, only while `open`). |

`match_id` = `job_applications.id`.

## POST /api/matches/find

Body (`MatchInputSchema`):
```json
{ "job_id": "uuid", "radius_m": 5000, "limit": 5 }
```
- `radius_m` optional, default **5000** (5km), range 100–50000 — configurable per request.
- `limit` optional, default **5**, range 1–20.

Matching query (in `match_job` → `find_nearby_workers`):
```sql
SELECT wp.*, p.full_name, p.avatar_url,
       ST_Distance(wp.location, ST_MakePoint($lng,$lat)::geography) AS distance_m
FROM worker_profiles wp
JOIN profiles p ON p.id = wp.user_id
JOIN worker_categories wc ON wc.worker_id = wp.id
WHERE wp.is_available = true
  AND wc.category_id = $category_id
  AND ST_DWithin(wp.location, ST_MakePoint($lng,$lat)::geography, $radius_m)
ORDER BY distance_m ASC
LIMIT $limit;
```

Response: `{ "data": MatchJobResult[], "count": number }`.

## Status codes

- `400` validation / job not matchable (wrong status, no category)
- `401` not authenticated
- `403` caller is not the job creator
- `404` job / match not found

## QA (run once Supabase is up — `supabase start` + `db reset`)

```bash
# Client triggers matching (default 5km)
curl -X POST http://localhost:3000/api/matches/find \
  -H "Cookie: $CLIENT_SESSION" -H 'Content-Type: application/json' \
  -d '{"job_id":"'"$JOB"'"}'

# Client views matches
curl http://localhost:3000/api/matches/job/$JOB -H "Cookie: $CLIENT_SESSION"

# Accept / reject a matched worker
curl -X POST http://localhost:3000/api/matches/$MATCH/accept -H "Cookie: $CLIENT_SESSION"
curl -X POST http://localhost:3000/api/matches/$MATCH/reject -H "Cookie: $CLIENT_SESSION"

# Worker self-applies
curl -X POST http://localhost:3000/api/jobs/$JOB/apply -H "Cookie: $WORKER_SESSION"
```

Accuracy check: seed workers at known Surabaya coordinates, post a job at the
center, and assert only workers within the radius are returned, sorted by
distance ascending.
