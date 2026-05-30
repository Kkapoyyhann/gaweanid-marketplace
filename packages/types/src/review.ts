import { z } from 'zod';

export const CreateReviewInputSchema = z.object({
  job_id: z.string().uuid(),
  rating: z.number().int().min(1, 'Pilih rating').max(5),
  comment: z.string().min(10, 'Ulasan minimal 10 karakter').max(500).optional(),
});
export type CreateReviewInput = z.infer<typeof CreateReviewInputSchema>;

export interface ReviewResponse {
  id: string;
  job_id: string;
  reviewer_id: string;
  reviewer_name: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}
