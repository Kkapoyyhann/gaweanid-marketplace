/**
 * Tiny adapters around Supabase row types.
 *
 * Background: `@supabase/postgrest-js` v2.106 has trouble inferring row types
 * when the generated `Database` shape uses `Relationships: []` (the manual
 * Database type in `packages/db/src/database.types.ts` does this). The result
 * is that `await supabase.from('x').select('*').single()` returns `data: never`
 * instead of `data: Row | null`, which then breaks every property access.
 *
 * The proper long-term fix is to run `supabase gen types typescript --local`
 * (which produces the full Relationships graph) — but that requires a live
 * Supabase project the team hasn't provisioned yet (T5 is database-files only).
 *
 * In the meantime: pass query results through `asRow*()` to recover the
 * canonical Database row type. Implementation is a single cast — runtime is
 * unaffected — so we centralize the workaround here instead of sprinkling
 * `as Row` casts across every route handler.
 */
import type { Database } from '@gaweanid/db';

type Tables = Database['public']['Tables'];

export type ProfileRow = Tables['profiles']['Row'];
export type JobRow = Tables['jobs']['Row'];
export type WorkerProfileRow = Tables['worker_profiles']['Row'];
export type CategoryRow = Tables['categories']['Row'];
export type ReviewRow = Tables['reviews']['Row'];
export type JobApplicationRow = Tables['job_applications']['Row'];

export const asProfile = (data: unknown): ProfileRow | null => (data as ProfileRow | null) ?? null;
export const asProfileList = (data: unknown): ProfileRow[] => (data as ProfileRow[] | null) ?? [];

export const asJob = (data: unknown): JobRow | null => (data as JobRow | null) ?? null;
export const asJobList = (data: unknown): JobRow[] => (data as JobRow[] | null) ?? [];

export const asReview = (data: unknown): ReviewRow | null => (data as ReviewRow | null) ?? null;
export const asReviewList = (data: unknown): ReviewRow[] => (data as ReviewRow[] | null) ?? [];

export const asWorkerProfile = (data: unknown): WorkerProfileRow | null =>
  (data as WorkerProfileRow | null) ?? null;
export const asCategory = (data: unknown): CategoryRow | null =>
  (data as CategoryRow | null) ?? null;
