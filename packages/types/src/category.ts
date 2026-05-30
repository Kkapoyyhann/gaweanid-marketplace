import { z } from 'zod';

export const CategoryInputSchema = z.object({
  name: z.string().min(2).max(60),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  icon: z.string().max(40).optional(),
  description: z.string().max(300).optional(),
  is_active: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof CategoryInputSchema>;

export const CategoryUpdateSchema = CategoryInputSchema.partial();
export type CategoryUpdate = z.infer<typeof CategoryUpdateSchema>;

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  description: string | null;
  is_active: boolean;
  job_count?: number;
}
