import { z } from 'zod';

import { LatLngSchema } from './common';

export const UserRoleSchema = z.enum(['CLIENT', 'WORKER', 'ADMIN']);
export type UserRole = z.infer<typeof UserRoleSchema>;

/** Profile fields a user may update on themselves. */
export const ProfileUpdateSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  phone: z
    .string()
    .regex(/^(\+62|62|0)[0-9]{8,13}$/, 'Nomor telepon tidak valid')
    .optional(),
  avatar_url: z.string().url().optional(),
  address: z.string().max(300).optional(),
});
export type ProfileUpdate = z.infer<typeof ProfileUpdateSchema>;

/** Worker onboarding payload (T14). */
export const WorkerOnboardingSchema = z.object({
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string().min(1)).max(20).optional(),
  category_ids: z.array(z.string().uuid()).min(1, 'Pilih minimal satu kategori'),
  service_radius_km: z.number().int().min(1).max(100).default(5),
  hourly_rate: z.number().int().min(0).optional(),
  location: LatLngSchema,
  address_text: z.string().max(300).optional(),
});
export type WorkerOnboarding = z.infer<typeof WorkerOnboardingSchema>;

export const AvailabilityToggleSchema = z.object({
  is_available: z.boolean(),
});
export type AvailabilityToggle = z.infer<typeof AvailabilityToggleSchema>;

/** Update worker-specific fields (T14, PUT /api/workers/me). All optional. */
export const WorkerUpdateSchema = z.object({
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string().min(1)).max(20).optional(),
  category_ids: z.array(z.string().uuid()).min(1).optional(),
  service_radius_km: z.number().int().min(1).max(100).optional(),
  hourly_rate: z.number().int().min(0).optional(),
  location: LatLngSchema.optional(),
  address_text: z.string().max(300).optional(),
});
export type WorkerUpdate = z.infer<typeof WorkerUpdateSchema>;
