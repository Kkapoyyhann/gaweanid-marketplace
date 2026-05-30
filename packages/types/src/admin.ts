import { z } from 'zod';

import { JobStatusSchema } from './job';
import { UserRoleSchema } from './user';

/** Admin dashboard aggregate stats (shape returned by admin_stats() RPC). */
export interface AdminStatsResponse {
  total_users: number;
  clients: number;
  workers: number;
  admins: number;
  new_users_this_week: number;
  total_jobs: number;
  jobs_by_status: Record<string, number>;
  total_reviews: number;
  total_categories: number;
}

/** GET /api/admin/users query. */
export const AdminUserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  role: UserRoleSchema.optional(),
  sort: z.enum(['created_at', 'created_at_asc', 'name']).default('created_at'),
});
export type AdminUserListQuery = z.infer<typeof AdminUserListQuerySchema>;

/** PATCH /api/admin/users/[id] — update status and/or role. */
export const AdminUserUpdateSchema = z
  .object({
    is_active: z.boolean().optional(),
    role: UserRoleSchema.optional(),
  })
  .refine((v) => v.is_active !== undefined || v.role !== undefined, {
    message: 'Tidak ada perubahan yang diberikan',
  });
export type AdminUserUpdate = z.infer<typeof AdminUserUpdateSchema>;

/** GET /api/admin/jobs query. */
export const AdminJobListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  status: JobStatusSchema.optional(),
  category: z.string().uuid().optional(),
  sort: z.enum(['created_at', 'created_at_asc']).default('created_at'),
});
export type AdminJobListQuery = z.infer<typeof AdminJobListQuerySchema>;

/** PATCH /api/admin/jobs/[id] — currently supports force_cancel. */
export const AdminJobActionSchema = z.object({
  action: z.literal('force_cancel'),
  reason: z.string().min(3, 'Alasan minimal 3 karakter').max(500),
});
export type AdminJobAction = z.infer<typeof AdminJobActionSchema>;

/** User detail with computed stats. */
export interface AdminUserDetail {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  job_count: number;
  review_count: number;
  rating_avg: number | null;
}
