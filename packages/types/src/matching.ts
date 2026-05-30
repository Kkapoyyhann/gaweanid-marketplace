import { z } from 'zod';
import { UuidSchema } from './common';

export const ApplicationStatusSchema = z.enum(['pending', 'accepted', 'rejected']);
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

export const MatchInputSchema = z.object({
  job_id: UuidSchema,
  /** Optional override; defaults to the worker's `service_radius_km` setting. */
  radius_km: z.number().int().min(1).max(50).optional(),
  /** How many candidates to return — plan default is 5 (broadcast model). */
  limit: z.number().int().min(1).max(20).default(5),
});
export type MatchInput = z.infer<typeof MatchInputSchema>;

export const MatchResultSchema = z.object({
  worker_id: UuidSchema,
  full_name: z.string(),
  avatar_url: z.string().url().nullable(),
  rating_avg: z.number().min(0).max(5),
  rating_count: z.number().int().min(0),
  hourly_rate: z.number().int().nullable(),
  distance_m: z.number().int().min(0),
});
export type MatchResult = z.infer<typeof MatchResultSchema>;

export const ApplicationInputSchema = z.object({
  message: z.string().max(500).optional(),
  proposed_rate: z.number().int().min(0).optional(),
});
export type ApplicationInput = z.infer<typeof ApplicationInputSchema>;
