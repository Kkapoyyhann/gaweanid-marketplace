import { requireOrgRole } from '@gaweanid/db/org-auth';
import { z } from 'zod';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const UpdateRoleSchema = z.object({
  role: z.enum(['admin', 'manager', 'viewer'], {
    errorMap: () => ({ message: 'Peran tidak valid. Gunakan: admin, manager, atau viewer' }),
  }),
});

/**
 * PUT /api/organizations/[id]/members/[memberId] — Update a member's role.
 * Requires admin membership. Cannot change 'owner' role.
 */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireAuth();
    const { id, memberId } = await params;
    const body = await readJson(req);
    const { role } = UpdateRoleSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data, error } = await supabase
      .from('org_members')
      .update({ role })
      .eq('id', memberId)
      .eq('org_id', id)
      .select()
      .single();

    if (error) return fail(400, 'Gagal memperbarui peran anggota', error.message);
    if (!data) return fail(404, 'Anggota tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/organizations/[id]/members/[memberId] — Remove a member.
 * Requires admin membership. Cannot remove the owner.
 */
export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  try {
    const user = await requireAuth();
    const { id, memberId } = await params;
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data: member } = await supabase
      .from('org_members')
      .select('role')
      .eq('id', memberId)
      .single();

    if (member?.role === 'owner') {
      return fail(400, 'Tidak dapat menghapus pemilik organisasi');
    }

    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('id', memberId)
      .eq('org_id', id);

    if (error) return fail(400, 'Gagal menghapus anggota', error.message);

    return ok({ deleted: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
