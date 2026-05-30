import { z } from 'zod';
import { UuidSchema } from './common';

export const CategorySlugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9-]+$/u, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung');

export const CategoryInputSchema = z.object({
  name: z.string().min(2).max(80),
  slug: CategorySlugSchema,
  icon: z.string().min(1).max(40),
  description: z.string().max(280).optional(),
  is_active: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof CategoryInputSchema>;

export const CategoryResponseSchema = z.object({
  id: UuidSchema,
  name: z.string(),
  slug: CategorySlugSchema,
  icon: z.string(),
  description: z.string().nullable(),
  is_active: z.boolean(),
});
export type CategoryResponse = z.infer<typeof CategoryResponseSchema>;
