import { z } from 'zod';

import { LatLngSchema } from './common';

export const JobStatusSchema = z.enum([
  'open',
  'matching',
  'assigned',
  'in_progress',
  'completed',
  'reviewed',
  'cancelled',
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const UrgencySchema = z.enum(['low', 'normal', 'urgent']);
export type Urgency = z.infer<typeof UrgencySchema>;

/** Create job (T10). */
export const CreateJobInputSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(100),
  description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(1000),
  category_id: z.string().uuid('Kategori tidak valid'),
  location: LatLngSchema,
  address_text: z.string().max(300).optional(),
  budget_min: z.number().int().min(0).optional(),
  budget_max: z.number().int().min(0).optional(),
  urgency: UrgencySchema.default('normal'),
  scheduled_date: z.string().datetime().optional(),
});
export type CreateJobInput = z.infer<typeof CreateJobInputSchema>;

export const UpdateJobInputSchema = CreateJobInputSchema.partial();
export type UpdateJobInput = z.infer<typeof UpdateJobInputSchema>;

/** List filters (T10). */
export const JobFilterSchema = z.object({
  category: z.string().uuid().optional(),
  status: JobStatusSchema.optional(),
  urgency: UrgencySchema.optional(),
  search: z.string().max(100).optional(),
  sort: z.enum(['newest', 'nearest', 'budget']).default('newest'),
});
export type JobFilter = z.infer<typeof JobFilterSchema>;
