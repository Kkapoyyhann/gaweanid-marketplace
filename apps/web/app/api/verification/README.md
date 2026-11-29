# Worker Identity Verification API (T28 — KTP Upload)

Workers submit a KTP photo + selfie + KTP number; admins review in a queue and
approve/reject. On approval the public `worker_profiles.is_verified` flag flips
true. Backed by migration `20260318000001_worker_verification.sql`.

## Security model
- **KTP number is hashed** (SHA-256) — never stored in plaintext. A masked form
  (`3578********8901`) is kept for admin display.
- **Images live in a private `verifications` bucket** (no public access). Admins
  view them only via short-lived **signed URLs (1h TTL)**.
- **Clients never see KTP details** — only the boolean `is_verified` on the
  public worker profile.
- All admin endpoints use `requireAdminApi()` → 403 for non-admins.

## Endpoints

| Method | Path | Auth | Notes |
| :--- | :--- | :--- | :--- |
| POST | `/api/verification/submit` | WORKER | Multipart: `ktp_image`, `selfie_image`, `ktp_number`, `full_name_ktp`. One per worker; re-submit allowed unless approved. |
| GET | `/api/verification/status` | worker | Own status + rejection reason (no KTP details). |
| GET | `/api/verification/queue` | admin | Pending queue (FIFO), `?status=&page=&limit=`. |
| GET | `/api/verification/[id]` | admin | Detail + masked KTP + signed image URLs. |
| PATCH | `/api/verification/[id]/review` | admin | `{ status: approved\|rejected, rejection_reason? }`. Approve → `is_verified=true`. |

The public worker profile (`GET /api/workers/[id]` → `get_worker_public`) now
returns `is_verified` so the verified badge shows without exposing KTP data.

## Validation
- `ktp_number` must be exactly 16 digits (NIK).
- Images: JPEG/PNG only, max 5MB each.
- Reject requires a `rejection_reason` (min 5 chars).

## QA (run once Supabase is up — `supabase start` + `db reset`)

```bash
# Worker submits
curl -X POST http://localhost:3000/api/verification/submit -H "Cookie: $WORKER_SESSION" \
  -F 'ktp_image=@ktp.jpg' -F 'selfie_image=@selfie.jpg' \
  -F 'ktp_number=3578012345678901' -F 'full_name_ktp=Budi Santoso'   # 201 pending

# Admin queue + detail (signed URLs) + approve
curl http://localhost:3000/api/verification/queue   -H "Cookie: $ADMIN_SESSION"
curl http://localhost:3000/api/verification/$ID      -H "Cookie: $ADMIN_SESSION"   # masked KTP + signed URLs
curl -X PATCH http://localhost:3000/api/verification/$ID/review -H "Cookie: $ADMIN_SESSION" \
  -d '{"status":"approved"}'   # is_verified=true

# Client sees only the flag, never KTP
curl http://localhost:3000/api/workers/$WORKER -H "Cookie: $CLIENT_SESSION"   # is_verified:true, no ktp_number
curl http://localhost:3000/api/verification/$ID -H "Cookie: $CLIENT_SESSION"  # 403
```
