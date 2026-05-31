import { UpdateMemberRoleSchema } from '@gaweanid/types';
import type { OrgMember } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string; memberId: string }>;
}

/** PUT /api/organizations/[id]/members/[memberId] — Update member role (owner/admin). */
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id, memberId } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = UpdateMemberRoleSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    // Guard: cannot change the owner's role.
    const { data: target } = await supabase
      .from('org_members')
      .select('role')
      .eq('id', memberId)
      .eq('org_id', id)
      .maybeSingle<Pick<OrgMember, 'role'>>();

    if (!target) return fail(404, 'Anggota tidak ditemukan');
    if (target.role === 'owner') {
      return fail(400, 'Peran pemilik tidak dapat diubah');
    }

    const { data, error } = await supabase
      .from('org_members')
      .update({ role: input.role })
      .eq('id', memberId)
      .eq('org_id', id)
      .select('*')
      .single<OrgMember>();

    if (error) return fail(400, 'Gagal memperbarui anggota', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** DELETE /api/organizations/[id]/members/[memberId] — Remove member (owner/admin). */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id, memberId } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data: target } = await supabase
      .from('org_members')
      .select('role')
      .eq('id', memberId)
      .eq('org_id', id)
      .maybeSingle<Pick<OrgMember, 'role'>>();

    if (!target) return fail(404, 'Anggota tidak ditemukan');
    if (target.role === 'owner') {
      return fail(400, 'Pemilik tidak dapat dihapus dari organisasi');
    }

    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('id', memberId)
      .eq('org_id', id);

    if (error) return fail(400, 'Gagal menghapus anggota', error.message);

    return ok({ id: memberId, removed: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
