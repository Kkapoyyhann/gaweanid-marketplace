import { z } from 'zod';
import { LatLngSchema, UuidSchema } from './common';

/**
 * Roles mirror the Postgres enum `user_role` defined in T5.
 */
export const UserRoleSchema = z.enum(['CLIENT', 'WORKER', 'ADMIN']);
export type UserRole = z.infer<typeof UserRoleSchema>;

/**
 * Indonesian phone format — accepts +62 / 62 / 0 prefix followed by 8-13 digits.
 */
export const IndonesianPhoneSchema = z
  .string()
  .regex(/^(\+?62|0)8\d{8,12}$/u, 'Nomor telepon tidak valid');

export const ProfileSchema = z.object({
  id: UuidSchema,
  role: UserRoleSchema,
  full_name: z.string().min(2).max(120),
  phone: IndonesianPhoneSchema.nullable(),
  avatar_url: z.string().url().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const ProfileUpdateSchema = z.object({
  full_name: z.string().min(2).max(120).optional(),
  phone: IndonesianPhoneSchema.optional(),
  avatar_url: z.string().url().nullable().optional(),
});
export type ProfileUpdate = z.infer<typeof ProfileUpdateSchema>;

/**
 * Worker onboarding payload — used by `POST /api/workers/onboard` (T14).
 * Mirrors the columns added to `worker_profiles` in T5.
 */
export const WorkerOnboardingSchema = z.object({
  bio: z.string().min(10).max(500),
  category_ids: z.array(UuidSchema).min(1).max(8),
  service_radius_km: z.number().int().min(1).max(50),
  hourly_rate: z.number().int().min(10_000).max(10_000_000),
  location: LatLngSchema,
});
export type WorkerOnboarding = z.infer<typeof WorkerOnboardingSchema>;

export const WorkerProfileSchema = z.object({
  id: UuidSchema,
  user_id: UuidSchema,
  bio: z.string().nullable(),
  skills: z.array(z.string()),
  service_radius_km: z.number().int(),
  hourly_rate: z.number().int().nullable(),
  is_available: z.boolean(),
  rating_avg: z.number().min(0).max(5),
  rating_count: z.number().int().min(0),
  created_at: z.string(),
});
export type WorkerProfile = z.infer<typeof WorkerProfileSchema>;
