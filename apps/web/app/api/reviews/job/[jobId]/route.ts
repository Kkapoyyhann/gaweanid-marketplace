import type { NextRequest } from 'next/server';
import { z } from 'zod';

import type { ReviewResponse } from '@gaweanid/types';
import type { Job, Profile, Review } from '@gaweanid/db';

import { getSupabaseServerClient } from '@/lib/auth/server';
import { jsonError, jsonOk } from '@/lib/api/response';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const JobIdParamSchema = z.object({ jobId: z.string().uuid() });

/**
 * GET /api/reviews/job/[jobId] — public list of reviews for one job.
 *
 * A job has at most two reviews (client→worker, worker→client) so we don't
 * paginate. Returned in chronological order (oldest first).
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> },
) {
  const params = JobIdParamSchema.safeParse(await context.params);
  if (!params.success) return jsonError('jobId tidak valid', 400);

  const supabase = await getSupabaseServerClient();

  const [reviewsResult, jobResult] = await Promise.all([
    supabase
      .from('reviews')
      .select('*')
      .eq('job_id', params.data.jobId)
      .order('created_at', { ascending: true })
      .returns<Review[]>(),
    supabase
      .from('jobs')
      .select('*')
      .eq('id', params.data.jobId)
      .maybeSingle<Job>(),
  ]);

  if (reviewsResult.error) return jsonError(reviewsResult.error.message, 400);

  const rows = reviewsResult.data ?? [];
  const jobTitle = jobResult.data?.title ?? '';

  const reviewerIds = Array.from(new Set(rows.map((r) => r.reviewer_id)));
  const reviewersResult =
    reviewerIds.length === 0
      ? { data: [] as Profile[], error: null }
      : await supabase.from('profiles').select('*').in('id', reviewerIds).returns<Profile[]>();

  if (reviewersResult.error) return jsonError(reviewersResult.error.message, 400);

  const reviewerMap = new Map((reviewersResult.data ?? []).map((p) => [p.id, p.full_name]));

  const reviews: ReviewResponse[] = rows.map((row) => ({
    id: row.id,
    job_id: row.job_id,
    job_title: jobTitle,
    reviewer_id: row.reviewer_id,
    reviewer_name: reviewerMap.get(row.reviewer_id) ?? '',
    reviewee_id: row.reviewee_id,
    rating: row.rating,
    comment: row.comment,
    created_at: row.created_at,
  }));

  return jsonOk({ data: reviews });
}
