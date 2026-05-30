import { NextResponse, type NextRequest } from 'next/server';

import { CreateReviewInputSchema, type ReviewResponse } from '@gaweanid/types';
import type { Database } from '@gaweanid/db';

import { requireApiAuth } from '@/lib/api/auth-guard';
import { forbidden, jsonError, notFound, validationError } from '@/lib/api/errors';
import { asJob, asProfile, asReview } from '@/lib/api/supabase-types';
import { getSupabaseServerClient } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/reviews — create a review (T11).
 *
 * Rules enforced here:
 *   • Caller must be authenticated.
 *   • Job must exist and be in status `completed` or `reviewed`.
 *   • Caller must be a participant (client_id or assigned_worker_id).
 *   • `reviewee_id` is derived from the job — never accepted from the client.
 *   • One review per (job_id, reviewer_id) — DB unique constraint catches duplicates.
 *
 * Side effects (handled by triggers in packages/db/supabase/migrations):
 *   • Worker rating aggregates recompute via `update_worker_rating` (T5/T11).
 *   • Job auto-transitions to `reviewed` once both reviews land via
 *     `transition_job_to_reviewed` (T11 migration 20260304000004).
 *
 * `asJob` / `asReview` adapters bridge the postgrest-js v2.106 type-inference
 * gap (see `lib/api/supabase-types.ts` for the full explanation).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  const { user } = auth;
  const supabase = await getSupabaseServerClient();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Body harus berupa JSON');
  }

  const parsed = CreateReviewInputSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const { job_id, rating, comment } = parsed.data;

  const jobResult = await supabase.from('jobs').select('*').eq('id', job_id).maybeSingle();
  if (jobResult.error) {
    return jsonError(500, 'Gagal memuat data pekerjaan', { details: jobResult.error.message });
  }
  const job = asJob(jobResult.data);
  if (!job) return notFound('Pekerjaan tidak ditemukan');

  if (job.status !== 'completed' && job.status !== 'reviewed') {
    return jsonError(400, 'Ulasan hanya bisa diberikan setelah pekerjaan selesai', {
      code: 'JOB_NOT_COMPLETED',
    });
  }
  if (!job.assigned_worker_id) {
    return jsonError(400, 'Pekerjaan tidak memiliki pekerja yang ditugaskan');
  }

  const isClient = job.client_id === user.id;
  const isWorker = job.assigned_worker_id === user.id;
  if (!isClient && !isWorker) {
    return forbidden('Hanya peserta pekerjaan yang dapat memberikan ulasan');
  }

  const reviewee_id = isClient ? job.assigned_worker_id : job.client_id;

  type ReviewInsert =
    Database['public']['Tables']['reviews']['Insert'];

  const insertPayload: ReviewInsert = {
    job_id,
    reviewer_id: user.id,
    reviewee_id,
    rating,
    comment: comment ?? null,
  };

  const insertResult = await supabase
    .from('reviews')
    // postgrest-js v2.106 narrows the table param to `never` here even though
    // `Database['public']['Tables']['reviews']` exists. Cast through unknown
    // so the typed payload above is still the source of truth.
    .insert(insertPayload as unknown as never)
    .select('*')
    .single();

  if (insertResult.error) {
    if (insertResult.error.code === '23505') {
      return jsonError(400, 'Anda sudah memberikan ulasan untuk pekerjaan ini', {
        code: 'ALREADY_REVIEWED',
      });
    }
    return jsonError(500, 'Gagal menyimpan ulasan', { details: insertResult.error.message });
  }

  const inserted = asReview(insertResult.data);
  if (!inserted) {
    return jsonError(500, 'Ulasan tidak terbaca setelah disimpan');
  }

  const reviewerResult = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  const reviewerProfile = asProfile(reviewerResult.data);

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

  return NextResponse.json(payload, { status: 201 });
}
