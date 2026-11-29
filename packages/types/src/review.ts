import { z } from 'zod';

import { CursorPaginationSchema } from './common';

/**
 * Body schema for `POST /api/reviews` (T11).
 *
 * Note: `reviewee_id` is intentionally NOT accepted from the client. The API
 * derives it from the job (the *other* participant) so reviewers can't redirect
 * a review at someone they didn't actually work with.
 */
export const CreateReviewInputSchema = z.object({
  job_id: z.string().uuid(),
  rating: z.number().int().min(1, 'Pilih rating').max(5, 'Rating maksimal 5'),
  comment: z
    .string()
    .min(10, 'Ulasan minimal 10 karakter')
    .max(500, 'Ulasan maksimal 500 karakter')
    .optional(),
});
export type CreateReviewInput = z.infer<typeof CreateReviewInputSchema>;

/** Cursor query for review list endpoints (`/api/reviews/user/[id]` etc). */
export const ReviewListQuerySchema = CursorPaginationSchema;
export type ReviewListQuery = z.infer<typeof ReviewListQuerySchema>;

/** Public review payload (used by GET endpoints + frontend cards). */
export interface ReviewResponse {
  id: string;
  job_id: string;
  job_title: string;
  reviewer_id: string;
  reviewer_name: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

/** Cursor pagination wrapper for `/api/reviews/...` list responses. */
export interface ReviewListResponse {
  data: ReviewResponse[];
  /** Opaque cursor for the next page; null when no more pages. */
  next_cursor: string | null;
}
