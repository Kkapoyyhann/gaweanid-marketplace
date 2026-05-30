import { CreateReviewInputSchema, type ReviewResponse } from '@gaweanid/types';
import type { Job, Profile, Review } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/reviews — create a review (T11).
 *
 * Rules enforced here:
 *   • Caller must be authenticated.
 *   • Job must exist and be in status `completed` or `reviewed`.
 *   • Caller must be a participant (client_id or assigned_worker_id).
 *   • `reviewee_id` is derived from the job — never accepted from the client body.
 *   • One review per (job_id, reviewer_id) — DB unique constraint catches duplicates.
 *
 * Side effects (handled by triggers in packages/db/supabase/migrations):
 *   • Worker rating aggregates recompute via `update_worker_rating` (T5/T11).
 *   • Job auto-transitions to `reviewed` once both bidirectional reviews land
 *     via `transition_job_to_reviewed` (migration 20260304000005).
 */
export async function POST(req: Request) {
  try {
    const authed = await requireAuth();

    const body = await readJson(req);
    const input = CreateReviewInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', input.job_id)
      .maybeSingle<Job>();

    if (jobError) return fail(400, jobError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');

    if (job.status !== 'completed' && job.status !== 'reviewed') {
      return fail(400, 'Ulasan hanya bisa diberikan setelah pekerjaan selesai', {
        code: 'JOB_NOT_COMPLETED',
      });
    }
    if (!job.assigned_worker_id) {
      return fail(400, 'Pekerjaan tidak memiliki pekerja yang ditugaskan');
    }

    const isClient = job.client_id === authed.id;
    const isWorker = job.assigned_worker_id === authed.id;
    if (!isClient && !isWorker) {
      return fail(403, 'Hanya peserta pekerjaan yang dapat memberikan ulasan');
    }

    const reviewee_id = isClient ? job.assigned_worker_id : job.client_id;

    const { data: inserted, error: insertError } = await supabase
      .from('reviews')
      // postgrest-js v2.106 narrows the insert payload type to `never` when
      // Database['Tables'][T]['Relationships'] is empty (manual types in
      // packages/db/src/database.types.ts). The cast keeps the typed payload
      // above as the source of truth without affecting runtime behavior.
      .insert({
        job_id: input.job_id,
        reviewer_id: authed.id,
        reviewee_id,
        rating: input.rating,
        comment: input.comment ?? null,
      } as never)
      .select('*')
      .single<Review>();

    if (insertError) {
      if (insertError.code === '23505') {
        return fail(400, 'Anda sudah memberikan ulasan untuk pekerjaan ini', {
          code: 'ALREADY_REVIEWED',
        });
      }
      return fail(400, insertError.message);
    }
    if (!inserted) return fail(500, 'Ulasan tidak terbaca setelah disimpan');

    const { data: reviewerProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authed.id)
      .maybeSingle<Profile>();

    const payload: ReviewResponse = {
      id: inserted.id,
      job_id: inserted.job_id,
      job_title: job.title,
      reviewer_id: inserted.reviewer_id,
      reviewer_name: reviewerProfile?.full_name ?? authed.full_name,
      reviewee_id: inserted.reviewee_id,
      rating: inserted.rating,
      comment: inserted.comment,
      created_at: inserted.created_at,
    };

    return ok(payload, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
