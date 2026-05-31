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
export const CreateJobInputSchema = z
  .object({
    title: z.string().min(3, 'Judul minimal 3 karakter').max(100),
    description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(1000),
    category_id: z.string().uuid('Kategori tidak valid'),
    location: LatLngSchema,
    address_text: z.string().max(300).optional(),
    budget_min: z.number().int().min(0).optional(),
    budget_max: z.number().int().min(0).optional(),
    urgency: UrgencySchema.default('normal'),
    scheduled_date: z.string().datetime().optional(),
  })
  .refine(
    (v) => v.budget_min == null || v.budget_max == null || v.budget_max >= v.budget_min,
    { message: 'budget_max harus lebih besar atau sama dengan budget_min', path: ['budget_max'] }
  );
export type CreateJobInput = z.infer<typeof CreateJobInputSchema>;

export const UpdateJobInputSchema = z
  .object({
    title: z.string().min(3, 'Judul minimal 3 karakter').max(100),
    description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(1000),
    category_id: z.string().uuid('Kategori tidak valid'),
    location: LatLngSchema,
    address_text: z.string().max(300).optional(),
    budget_min: z.number().int().min(0).optional(),
    budget_max: z.number().int().min(0).optional(),
    urgency: UrgencySchema,
    scheduled_date: z.string().datetime().optional(),
  })
  .partial()
  .refine(
    (v) => v.budget_min == null || v.budget_max == null || v.budget_max >= v.budget_min,
    { message: 'budget_max harus lebih besar atau sama dengan budget_min', path: ['budget_max'] }
  );
export type UpdateJobInput = z.infer<typeof UpdateJobInputSchema>;

/** List filters + keyset pagination (T10). */
export const JobFilterSchema = z.object({
  category: z.string().uuid().optional(),
  status: JobStatusSchema.optional(),
  urgency: UrgencySchema.optional(),
  search: z.string().max(100).optional(),
  sort: z.enum(['newest', 'nearest', 'budget']).default('newest'),
  near_lat: z.coerce.number().min(-90).max(90).optional(),
  near_lng: z.coerce.number().min(-180).max(180).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
export type JobFilter = z.infer<typeof JobFilterSchema>;

/** A job row enriched with decoded coordinates + joined summaries (T10). */
export interface JobListItem {
  id: string;
  client_id: string;
  category_id: string | null;
  title: string;
  description: string;
  address_text: string | null;
  budget_min: number | null;
  budget_max: number | null;
  urgency: Urgency;
  scheduled_date: string | null;
  status: JobStatus;
  assigned_worker_id: string | null;
  created_at: string;
  updated_at: string;
  lat: number;
  lng: number;
  category_name: string | null;
  category_slug: string | null;
  category_icon: string | null;
  client_name: string | null;
  client_avatar_url: string | null;
  distance_m?: number | null;
}

export interface JobListResponse {
  data: JobListItem[];
  nextCursor: string | null;
}

/**
 * Body for `PATCH /api/jobs/[id]/status` (T20). The server validates the
 * transition with `validateTransition()` against the caller's role.
 */
export const StatusTransitionInputSchema = z.object({
  status: JobStatusSchema,
});
export type StatusTransitionInput = z.infer<typeof StatusTransitionInputSchema>;

/** One entry in a job's status timeline (`GET /api/jobs/[id]/status-log`). */
export interface StatusLogEntry {
  id: string;
  from_status: JobStatus | null;
  to_status: JobStatus;
  changed_by: string | null;
  changed_by_name: string | null;
  note: string | null;
  created_at: string;
}
