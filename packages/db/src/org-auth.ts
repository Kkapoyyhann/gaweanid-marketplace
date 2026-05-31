/**
 * Organization role authorization (T35).
 * Role hierarchy: owner(4) > admin(3) > manager(2) > viewer(1).
 *
 * requireOrgRole(supabase, orgId, userId, minimumRole) resolves the caller's
 * membership row and throws a tagged error if they lack the minimum role.
 * The thrown error carries a `status` (401/403) so API routes can map it.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, OrgMember } from './index';

type Supa = SupabaseClient<Database>;

export type OrgRole = 'owner' | 'admin' | 'manager' | 'viewer';

const RANK: Record<OrgRole, number> = { owner: 4, admin: 3, manager: 2, viewer: 1 };

export class OrgAuthError extends Error {
  constructor(
    public status: 401 | 403 | 404,
    message: string
  ) {
    super(message);
    this.name = 'OrgAuthError';
  }
}

/**
 * Ensure `userId` has at least `minimumRole` in `orgId`.
 * Returns the membership row, or throws OrgAuthError.
 */
export async function requireOrgRole(
  supabase: Supa,
  orgId: string,
  userId: string | null,
  minimumRole: OrgRole
): Promise<OrgMember> {
  if (!userId) {
    throw new OrgAuthError(401, 'Anda harus masuk untuk tindakan ini');
  }

  const { data: member } = await supabase
    .from('org_members')
    .select('*')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .maybeSingle<OrgMember>();

  if (!member) {
    throw new OrgAuthError(403, 'Anda bukan anggota organisasi ini');
  }

  const memberRank = RANK[member.role as OrgRole] ?? 0;
  if (memberRank < RANK[minimumRole]) {
    throw new OrgAuthError(403, 'Peran Anda tidak memiliki izin untuk tindakan ini');
  }

  return member;
}
