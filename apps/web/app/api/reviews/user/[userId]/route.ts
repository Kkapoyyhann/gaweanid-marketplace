import { z } from 'zod';

import {
  ReviewListQuerySchema,
  type ReviewListResponse,
  type ReviewResponse,
} from '@gaweanid/types';
import type { Job, Profile, Review } from '@gaweanid/db';

import { decodeCursor, encodeCursor } from '@/lib/api/cursor';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UserIdParamSchema = z.object({ userId: z.string().uuid() });

/**
 * GET /api/reviews/user/[userId] — public list of reviews where the given user
 * is the reviewee. Cursor-based pagination (keyset on created_at + id).
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    const params = UserIdParamSchema.parse(await context.params);

    const url = new URL(req.url);
    const { cursor, limit } = ReviewListQuerySchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const decoded = decodeCursor(cursor);

    const supabase = await getServerSupabase();

    // Fetch limit+1 to detect whether there's a next page.
    let query = supabase
      .from('reviews')
      .select('*')
      .eq('reviewee_id', params.userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit + 1);

    if (decoded) {
      query = query.or(
        `created_at.lt.${decoded.created_at},and(created_at.eq.${decoded.created_at},id.lt.${decoded.id})`,
      );
    }

    const { data, error } = await query.returns<Review[]>();
    if (error) return fail(400, error.message);

    const rows = data ?? [];
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;

    // Resolve reviewer names + job titles in one round-trip each.
    const reviewerIds = Array.from(new Set(page.map((r) => r.reviewer_id)));
    const jobIds = Array.from(new Set(page.map((r) => r.job_id)));

    const reviewersPromise =
      reviewerIds.length === 0
        ? Promise.resolve({ data: [] as Profile[], error: null })
        : supabase
            .from('profiles')
            .select('*')
            .in('id', reviewerIds)
            .returns<Profile[]>();

    const jobsPromise =
      jobIds.length === 0
        ? Promise.resolve({ data: [] as Job[], error: null })
        : supabase.from('jobs').select('*').in('id', jobIds).returns<Job[]>();

    const [reviewersResult, jobsResult] = await Promise.all([reviewersPromise, jobsPromise]);

    if (reviewersResult.error) return fail(400, reviewersResult.error.message);
    if (jobsResult.error) return fail(400, jobsResult.error.message);

    const reviewerMap = new Map(
      (reviewersResult.data ?? []).map((p) => [p.id, p.full_name]),
    );
    const jobMap = new Map((jobsResult.data ?? []).map((j) => [j.id, j.title]));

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
      hasMore && last
        ? encodeCursor({ created_at: last.created_at, id: last.id })
        : null;

    const payload: ReviewListResponse = { data: reviews, next_cursor };
    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
