import type { SupabaseClient } from '@supabase/supabase-js';
import type { OrgRole } from '@gaweanid/types';

const ROLE_HIERARCHY: Record<OrgRole, number> = {
  owner: 4,
  admin: 3,
  manager: 2,
  viewer: 1,
};

/**
 * Verify the caller is a member of the given org with at least the required role.
 * Throws with a `.status` property (403) if not authorized — compatible with toErrorResponse().
 */
export async function requireOrgRole(
  supabase: SupabaseClient,
  orgId: string,
  userId: string,
  minimumRole: OrgRole = 'viewer',
): Promise<{ role: OrgRole; memberId: string }> {
  const { data, error } = await supabase
    .from('org_members')
    .select('id,role')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string; role: OrgRole }>();

  if (error) throw new Error('Gagal verifikasi keanggotaan organisasi');
  if (!data) throw Object.assign(new Error('Bukan anggota organisasi ini'), { status: 403 });

  if (ROLE_HIERARCHY[data.role] < ROLE_HIERARCHY[minimumRole]) {
    throw Object.assign(new Error('Izin tidak cukup untuk tindakan ini'), { status: 403 });
  }

  return { role: data.role as OrgRole, memberId: data.id };
}
