import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

import {
  ReviewListQuerySchema,
  type ReviewListResponse,
  type ReviewResponse,
} from '@gaweanid/types';

import { decodeCursor, encodeCursor } from '@/lib/api/cursor';
import { jsonError, validationError } from '@/lib/api/errors';
import { asJobList, asProfileList, asReviewList } from '@/lib/api/supabase-types';
import { getSupabaseServerClient } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UserIdParamSchema = z.object({ userId: z.string().uuid() });

/**
 * GET /api/reviews/user/[userId] — public list of reviews where the given user
 * is the reviewee. Cursor-based pagination (keyset on created_at + id).
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
): Promise<NextResponse> {
  const params = UserIdParamSchema.safeParse(await context.params);
  if (!params.success) return jsonError(400, 'userId tidak valid');

  const url = new URL(request.url);
  const queryParse = ReviewListQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!queryParse.success) return validationError(queryParse.error);
  const { cursor, limit } = queryParse.data;

  const decoded = decodeCursor(cursor);

  const supabase = await getSupabaseServerClient();

  // Fetch limit+1 to detect whether there's a next page.
  let query = supabase
    .from('reviews')
    .select('*')
    .eq('reviewee_id', params.data.userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (decoded) {
    // Keyset: rows strictly older than the cursor (created_at, id) tuple.
    query = query.or(
      `created_at.lt.${decoded.created_at},and(created_at.eq.${decoded.created_at},id.lt.${decoded.id})`,
    );
  }

  const { data, error } = await query;
  if (error) {
    return jsonError(500, 'Gagal memuat ulasan', { details: error.message });
  }

  const rows = asReviewList(data);
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  // Resolve reviewer names + job titles in one round-trip each.
  const reviewerIds = Array.from(new Set(page.map((r) => r.reviewer_id)));
  const jobIds = Array.from(new Set(page.map((r) => r.job_id)));

  const [reviewerResult, jobResult] = await Promise.all([
    reviewerIds.length === 0
      ? Promise.resolve({ data: null, error: null })
      : supabase.from('profiles').select('*').in('id', reviewerIds),
    jobIds.length === 0
      ? Promise.resolve({ data: null, error: null })
      : supabase.from('jobs').select('*').in('id', jobIds),
  ]);

  if (reviewerResult.error) {
    return jsonError(500, 'Gagal memuat data peninjau', {
      details: reviewerResult.error.message,
    });
  }
  if (jobResult.error) {
    return jsonError(500, 'Gagal memuat data pekerjaan', { details: jobResult.error.message });
  }

  const reviewerMap = new Map(asProfileList(reviewerResult.data).map((p) => [p.id, p.full_name]));
  const jobMap = new Map(asJobList(jobResult.data).map((j) => [j.id, j.title]));

  const reviews: ReviewResponse[] = page.map((row) => ({
    id: row.id,
    job_id: row.job_id,
    job_title: jobMap.get(row.job_id) ?? '',
    reviewer_id: row.reviewer_id,
    reviewer_name: reviewerMap.get(row.reviewer_id) ?? '',
    reviewee_id: row.reviewee_id,
    rating: row.rating,
    comment: row.comment,
    created_at: row.created_at,
  }));

  const last = page[page.length - 1];
  const next_cursor =
    hasMore && last ? encodeCursor({ created_at: last.created_at, id: last.id }) : null;

  const payload: ReviewListResponse = { data: reviews, next_cursor };
  return NextResponse.json(payload);
}
