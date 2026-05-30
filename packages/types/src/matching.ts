import { z } from 'zod';

export const ApplicationStatusSchema = z.enum(['pending', 'accepted', 'rejected']);
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

/** Trigger matching for a job (T15). */
export const MatchInputSchema = z.object({
  job_id: z.string().uuid(),
  radius_m: z.number().int().min(100).max(50000).optional(),
});
export type MatchInput = z.infer<typeof MatchInputSchema>;

export interface MatchResult {
  worker_profile_id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  hourly_rate: number | null;
  rating_avg: number;
  distance_m: number;
}

/** Worker applying to a job (T10/T15). */
export const ApplyInputSchema = z.object({
  message: z.string().max(500).optional(),
  proposed_rate: z.number().int().min(0).optional(),
});
export type ApplyInput = z.infer<typeof ApplyInputSchema>;

/** Accept / reject an application (T10). */
export const ApplicationDecisionSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
});
export type ApplicationDecision = z.infer<typeof ApplicationDecisionSchema>;
