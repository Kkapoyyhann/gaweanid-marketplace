import type { NextRequest } from 'next/server';

import { CreateReviewInputSchema, type ReviewResponse } from '@gaweanid/types';
import type { Job, Profile, Review } from '@gaweanid/db';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk, jsonZodError } from '@/lib/api/response';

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
 *   • Job auto-transitions to `reviewed` once both reviews land via
 *     `transition_job_to_reviewed` (migration 20260304000005).
 */
export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = CreateReviewInputSchema.safeParse(body);
  if (!parsed.success) return jsonZodError(parsed.error);
  const { job_id, rating, comment } = parsed.data;

  const { data: job, error: jobError } = await ctx.supabase
    .from('jobs')
    .select('*')
    .eq('id', job_id)
    .maybeSingle<Job>();

  if (jobError) return jsonError(jobError.message, 400);
  if (!job) return jsonError('Pekerjaan tidak ditemukan', 404);

  if (job.status !== 'completed' && job.status !== 'reviewed') {
    return jsonError('Ulasan hanya bisa diberikan setelah pekerjaan selesai', 400, {
      code: 'JOB_NOT_COMPLETED',
    });
  }
  if (!job.assigned_worker_id) {
    return jsonError('Pekerjaan tidak memiliki pekerja yang ditugaskan', 400);
  }

  const isClient = job.client_id === ctx.userId;
  const isWorker = job.assigned_worker_id === ctx.userId;
  if (!isClient && !isWorker) {
    return jsonError('Hanya peserta pekerjaan yang dapat memberikan ulasan', 403);
  }

  const reviewee_id = isClient ? job.assigned_worker_id : job.client_id;

  const { data: inserted, error: insertError } = await ctx.supabase
    .from('reviews')
    // postgrest-js v2.106 narrows the insert payload type to `never` when
    // Database['Tables'][T]['Relationships'] is empty (manual types in
    // packages/db/src/database.types.ts). The cast keeps the typed payload
    // above as the source of truth without affecting runtime behavior.
    .insert({
      job_id,
      reviewer_id: ctx.userId,
      reviewee_id,
      rating,
      comment: comment ?? null,
    } as never)
    .select('*')
    .single<Review>();

  if (insertError) {
    if (insertError.code === '23505') {
      return jsonError('Anda sudah memberikan ulasan untuk pekerjaan ini', 400, {
        code: 'ALREADY_REVIEWED',
      });
    }
    return jsonError(insertError.message, 400);
  }
  if (!inserted) {
    return jsonError('Ulasan tidak terbaca setelah disimpan', 500);
  }

  const { data: reviewerProfile } = await ctx.supabase
    .from('profiles')
    .select('*')
    .eq('id', ctx.userId)
    .maybeSingle<Profile>();

  const payload: ReviewResponse = {
    id: inserted.id,
    job_id: inserted.job_id,
    job_title: job.title,
    reviewer_id: inserted.reviewer_id,
    reviewer_name: reviewerProfile?.full_name ?? '',
    reviewee_id: inserted.reviewee_id,
    rating: inserted.rating,
    comment: inserted.comment,
    created_at: inserted.created_at,
  };

  return jsonOk(payload, 201);
}
