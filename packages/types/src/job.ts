import { z } from 'zod';
import { LatLngSchema, UuidSchema } from './common';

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

export const JobUrgencySchema = z.enum(['low', 'normal', 'urgent']);
export type JobUrgency = z.infer<typeof JobUrgencySchema>;

/**
 * Shared validation rules for job creation. Mirrors the constraints from T5 / T10.
 *   - title       : 3..100 chars
 *   - description : 10..1000 chars
 *   - budget      : optional, IDR rupiah, integers only
 *   - location    : LatLng inside Indonesia bounds
 */
export const CreateJobInputSchema = z
  .object({
    category_id: UuidSchema,
    title: z.string().min(3).max(100),
    description: z.string().min(10).max(1000),
    location: LatLngSchema,
    address_text: z.string().max(280).optional(),
    budget_min: z.number().int().min(0).optional(),
    budget_max: z.number().int().min(0).optional(),
    urgency: JobUrgencySchema.default('normal'),
    scheduled_date: z.string().datetime().optional(),
  })
  .refine(
    (v) =>
      v.budget_min === undefined ||
      v.budget_max === undefined ||
      v.budget_max >= v.budget_min,
    { message: 'Budget maksimum harus lebih besar atau sama dengan budget minimum' },
  );
export type CreateJobInput = z.infer<typeof CreateJobInputSchema>;

export const UpdateJobInputSchema = CreateJobInputSchema.innerType().partial();
export type UpdateJobInput = z.infer<typeof UpdateJobInputSchema>;

export const JobFilterSchema = z.object({
  category_id: UuidSchema.optional(),
  status: JobStatusSchema.optional(),
  urgency: JobUrgencySchema.optional(),
  search: z.string().max(120).optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(10),
});
export type JobFilter = z.infer<typeof JobFilterSchema>;

export const JobSchema = z.object({
  id: UuidSchema,
  client_id: UuidSchema,
  category_id: UuidSchema,
  title: z.string(),
  description: z.string(),
  address_text: z.string().nullable(),
  budget_min: z.number().int().nullable(),
  budget_max: z.number().int().nullable(),
  urgency: JobUrgencySchema,
  scheduled_date: z.string().nullable(),
  status: JobStatusSchema,
  assigned_worker_id: UuidSchema.nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Job = z.infer<typeof JobSchema>;
