import { z } from 'zod';
import { UuidSchema } from './common';

export const RatingSchema = z.number().int().min(1).max(5);
export type Rating = z.infer<typeof RatingSchema>;

export const CreateReviewInputSchema = z.object({
  job_id: UuidSchema,
  reviewee_id: UuidSchema,
  rating: RatingSchema,
  comment: z.string().min(10).max(500).optional(),
});
export type CreateReviewInput = z.infer<typeof CreateReviewInputSchema>;

export const ReviewResponseSchema = z.object({
  id: UuidSchema,
  job_id: UuidSchema,
  reviewer_id: UuidSchema,
  reviewee_id: UuidSchema,
  rating: RatingSchema,
  comment: z.string().nullable(),
  created_at: z.string(),
});
export type ReviewResponse = z.infer<typeof ReviewResponseSchema>;
