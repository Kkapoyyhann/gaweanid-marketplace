import { z } from 'zod';

export const OrgRoleEnum = z.enum(['owner', 'admin', 'manager', 'viewer']);
export type OrgRole = z.infer<typeof OrgRoleEnum>;

export const BusinessTypeEnum = z.enum([
  'cleaning_service',
  'construction',
  'maintenance',
  'catering',
  'other',
]);
export type BusinessType = z.infer<typeof BusinessTypeEnum>;

export const SubscriptionPlanEnum = z.enum(['free', 'basic', 'premium']);
export type SubscriptionPlan = z.infer<typeof SubscriptionPlanEnum>;

export const CreateOrganizationSchema = z.object({
  name: z.string().min(2, 'Nama organisasi minimal 2 karakter').max(120),
  business_type: BusinessTypeEnum,
  address: z.string().max(300).optional(),
  logo_url: z.string().url().optional(),
});
export type CreateOrganizationInput = z.infer<typeof CreateOrganizationSchema>;

export const UpdateOrganizationSchema = z
  .object({
    name: z.string().min(2).max(120).optional(),
    business_type: BusinessTypeEnum.optional(),
    address: z.string().max(300).optional(),
    logo_url: z.string().url().optional(),
    max_workers: z.number().int().min(1).max(10000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Tidak ada perubahan yang diberikan' });
export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;

/** Invite a member by email. Role cannot be 'owner' (only one owner). */
export const InviteMemberSchema = z.object({
  email: z.string().email('Email tidak valid'),
  role: OrgRoleEnum.exclude(['owner']).default('viewer'),
});
export type InviteMemberInput = z.infer<typeof InviteMemberSchema>;

export const UpdateMemberRoleSchema = z.object({
  role: OrgRoleEnum.exclude(['owner']),
});
export type UpdateMemberRoleInput = z.infer<typeof UpdateMemberRoleSchema>;

export interface OrganizationResponse {
  id: string;
  name: string;
  business_type: BusinessType;
  address: string | null;
  logo_url: string | null;
  owner_id: string;
  subscription_plan: SubscriptionPlan;
  max_workers: number;
  created_at: string;
  /** The current viewer's role in this org (when listed for a user). */
  my_role?: OrgRole;
}

export interface OrgMemberResponse {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  full_name: string;
  invited_at: string;
  joined_at: string | null;
}

/** Role hierarchy ranking (owner highest). Mirrors org_role_rank() in SQL. */
export function orgRoleRank(role: OrgRole): number {
  return { owner: 4, admin: 3, manager: 2, viewer: 1 }[role];
}
