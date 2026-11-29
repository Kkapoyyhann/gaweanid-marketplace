import { z } from 'zod';

export const OrgBusinessTypeSchema = z.enum([
  'cleaning_service',
  'construction',
  'maintenance',
  'catering',
  'other',
]);
export type OrgBusinessType = z.infer<typeof OrgBusinessTypeSchema>;

export const OrgRoleSchema = z.enum(['owner', 'admin', 'manager', 'viewer']);
export type OrgRole = z.infer<typeof OrgRoleSchema>;

export const CreateOrganizationSchema = z.object({
  name: z.string().min(2, 'Nama organisasi minimal 2 karakter').max(100),
  business_type: OrgBusinessTypeSchema.default('other'),
  address: z.string().max(500).optional(),
});
export type CreateOrganizationInput = z.infer<typeof CreateOrganizationSchema>;

export const UpdateOrganizationSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  business_type: OrgBusinessTypeSchema.optional(),
  address: z.string().max(500).optional().nullable(),
});
export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;

export const InviteMemberSchema = z.object({
  user_id: z.string().uuid('ID pengguna tidak valid').optional(),
  identifier: z.string().min(3, 'Email atau nomor HP wajib diisi').optional(),
  role: OrgRoleSchema.default('viewer'),
}).refine((value) => Boolean(value.user_id || value.identifier), {
  message: 'Pilih pengguna atau isi email/nomor HP',
  path: ['identifier'],
});
export type InviteMemberInput = z.infer<typeof InviteMemberSchema>;

export interface OrganizationResponse {
  id: string;
  name: string;
  business_type: OrgBusinessType;
  address: string | null;
  logo_url: string | null;
  owner_id: string;
  subscription_plan: string;
  max_workers: number;
  created_at: string;
  updated_at: string;
  member_count?: number;
}

export interface OrgMemberResponse {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  invited_at: string;
  joined_at: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
}
