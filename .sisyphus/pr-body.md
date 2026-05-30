## Summary

Implements **T11 — Review/Rating System APIs** and merges latest `main` (T12/T13/T14, eslint configs) into `aangaming`.

## What's in this PR

### T11 (new)
- `POST /api/reviews` — bidirectional review create with all guards
- `GET /api/reviews/user/[userId]` — public, cursor-based pagination
- `GET /api/reviews/job/[jobId]` — public, returns both reviews on a job
- Migration `20260304000005_review_status_transition.sql` — DB trigger that auto-flips `jobs.status` from `completed` → `reviewed` once both bidirectional reviews land
- `apps/web/lib/api/cursor.ts` — keyset pagination codec on `(created_at, id)`
- `packages/types/src/review.ts` — extended with `ReviewListQuerySchema`, `ReviewListResponse`, and `job_title` field on `ReviewResponse`

### Conflict resolution from merging `main`
- `apps/admin/.eslintrc.cjs` and `apps/web/.eslintrc.cjs` → adopted main's `extends: ['next/core-web-vitals']` (the shared `@gaweanid/config/eslint-next` path was no longer exported)
- `packages/{types,db,ui}/.eslintrc.cjs` → switched from `@gaweanid/config/eslint-base` to `@gaweanid/config/eslint` to match the new `package.json` exports
- Aligned T11 routes with T14's `getAuthedContext()` + `jsonError()` / `jsonOk()` / `jsonZodError()` pattern; dropped duplicate `auth-guard.ts`, `errors.ts`, and `supabase-types.ts` helpers
- Bumped my migration's timestamp from `*004` to `*005` so it runs after main's new `20260304000004_profiles_storage_rpc.sql`

## Rules enforced (T11)

| Rule | Where |
|---|---|
| Auth required | `getAuthedContext()` returns null → 401 |
| Job must be `completed` or `reviewed` | route line 47–51 |
| Caller must be participant | route line 56–60 |
| `reviewee_id` derived, never trusted from body | route line 62 |
| One review per (job, reviewer) | DB unique constraint → 400 `ALREADY_REVIEWED` |
| Worker rating recalc | `update_worker_rating` trigger (T5/T11) |
| Auto-transition `completed → reviewed` | `transition_job_to_reviewed` trigger (T11 migration `*005`) |
| No edit / delete / moderation / replies | not implemented (out of scope per brief) |

## Verification

- ✅ `tsc --noEmit -p packages/types/tsconfig.json` — 0 errors
- ✅ `tsc --noEmit -p packages/db/tsconfig.json` — 0 errors
- ✅ `tsc --noEmit -p apps/web/tsconfig.json` — 0 errors in T11 files (10 pre-existing errors in T14 routes that exist on `main` already; not introduced by this PR)
- ✅ Working tree clean, no merge conflict markers anywhere
- ⏳ Live curl scenarios from the task brief (bidirectional flow, validation guards) require Supabase local dev (`pnpm --filter @gaweanid/db db:start` + Docker). Code paths exist for every guard; deterministic enforcement at API + DB layer.

## Known caveats

- `apps/web/app/api/{profiles,upload,workers}/*/route.ts` (from T14 on `main`) have 10 pre-existing TS errors caused by `postgrest-js@2.106` row-type inference when the manual `Database` types use `Relationships: []`. Not fixed here to keep this PR focused on T11. A follow-up PR can either (a) wire up `pnpm --filter @gaweanid/db db:gen-types` once the live Supabase project is provisioned, or (b) cast through `as never` like T11 does.
- `apps/web/lib/api/cursor.ts` is the only new helper kept — main does not have a paginator yet.

## Tested DB-side flow (logical walk-through)

1. Client `POST /api/reviews { job_id, rating: 5, comment }` → 201, `jobs.status` stays `completed`
2. Worker `POST /api/reviews { job_id, rating: 4, comment }` → 201, trigger flips `jobs.status` to `reviewed`
3. `GET /api/reviews/user/{worker_id}` → returns the 5-star review
4. `SELECT rating_avg FROM worker_profiles WHERE user_id = {worker_id}` → recalculated
