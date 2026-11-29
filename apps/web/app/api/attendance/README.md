# GPS Attendance API (T36)

Workers clock in/out with GPS; org managers/admins view records and monthly
summaries. All geo + lateness logic runs in PostGIS (`ST_DWithin`, `ST_MakePoint`)
inside the SQL functions, so it can't be bypassed. Backed by migration
`20260319000001_attendance.sql`.

> Note: T36's `attendance_logs` references `organizations` (T35) and `shifts`
> (T37), which aren't implemented yet. This migration bootstraps those tables
> with `CREATE TABLE IF NOT EXISTS` (matching their specs) so attendance works
> now; when T35/T37 land, their migrations should also be guarded so whichever
> runs first wins.

## Endpoints

| Method | Path | Auth | Notes |
| :--- | :--- | :--- | :--- |
| POST | `/api/attendance/clock-in` | org member | `{ org_id, shift_id?, location{lat,lng}, notes? }`. Validates membership, open-session, shift ownership, 500m geofence, lateness. |
| POST | `/api/attendance/clock-out` | worker | `{ org_id, location{lat,lng} }`. Closes open session; flags `early_leave`. |
| GET | `/api/attendance` | worker / org mgr | `?org_id=&worker_id=&status=&date_from=&date_to=&page=&limit=`. RLS: workers see own, managers see all org. |
| GET | `/api/attendance/summary` | org mgr/admin | `?org_id=&month=YYYY-MM`. Per-worker totals. |

## Status detection
- **late** — clock-in > shift start + 15 min.
- **early_leave** — clock-out < shift end − 15 min.
- **on_time** — within tolerance.
- Geofence: clock-in must be within 500m of the shift location (when the shift has one).

## Plan compliance (T36 "TIDAK boleh")
- No continuous GPS tracking — location captured only at clock-in/out.
- No mobile location services — uses the browser Geolocation API (frontend).
- No automatic absence cron — `absent` is manual/admin only for now.
- No biometrics — GPS + timestamp only.

## QA (run once Supabase is up — `supabase start` + `db reset`)

```bash
# Clock in (worker who is an org member)
curl -X POST http://localhost:3000/api/attendance/clock-in -H "Cookie: $WORKER_SESSION" \
  -H 'Content-Type: application/json' \
  -d '{"org_id":"'"$ORG"'","location":{"lat":-6.2,"lng":106.816}}'   # 201 on_time

# Clock out
curl -X POST http://localhost:3000/api/attendance/clock-out -H "Cookie: $WORKER_SESSION" \
  -d '{"org_id":"'"$ORG"'","location":{"lat":-6.2,"lng":106.816}}'

# List + monthly summary (org manager/admin)
curl "http://localhost:3000/api/attendance?org_id=$ORG" -H "Cookie: $MGR_SESSION"
curl "http://localhost:3000/api/attendance/summary?org_id=$ORG&month=2026-03" -H "Cookie: $MGR_SESSION"
```
