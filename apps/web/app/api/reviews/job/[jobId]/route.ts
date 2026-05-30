import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

import type { ReviewResponse } from '@gaweanid/types';

import { jsonError } from '@/lib/api/errors';
import { asJob, asProfileList, asReviewList } from '@/lib/api/supabase-types';
import { getSupabaseServerClient } from '@/lib/auth/server';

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
): Promise<NextResponse> {
  const params = JobIdParamSchema.safeParse(await context.params);
  if (!params.success) return jsonError(400, 'jobId tidak valid');

  const supabase = await getSupabaseServerClient();

  const [reviewsResult, jobResult] = await Promise.all([
    supabase
      .from('reviews')
      .select('*')
      .eq('job_id', params.data.jobId)
      .order('created_at', { ascending: true }),
    supabase.from('jobs').select('*').eq('id', params.data.jobId).maybeSingle(),
  ]);

  if (reviewsResult.error) {
    return jsonError(500, 'Gagal memuat ulasan pekerjaan', {
      details: reviewsResult.error.message,
    });
  }

  const rows = asReviewList(reviewsResult.data);
  const job = asJob(jobResult.data);
  const jobTitle = job?.title ?? '';

  const reviewerIds = Array.from(new Set(rows.map((r) => r.reviewer_id)));
  const reviewerResult =
    reviewerIds.length === 0
      ? { data: null, error: null }
      : await supabase.from('profiles').select('*').in('id', reviewerIds);

  if (reviewerResult.error) {
    return jsonError(500, 'Gagal memuat data peninjau', {
      details: reviewerResult.error.message,
    });
  }

  const reviewerMap = new Map(asProfileList(reviewerResult.data).map((p) => [p.id, p.full_name]));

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

  return NextResponse.json({ data: reviews });
}
