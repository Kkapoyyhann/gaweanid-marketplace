import { UpdateOrganizationSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/organizations/[id] — Get organization details.
 * Requires viewer membership.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'viewer');

    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return fail(404, 'Organisasi tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/organizations/[id] — Update organization details.
 * Requires admin membership.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await readJson(req);
    const input = UpdateOrganizationSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data, error } = await supabase
      .from('organizations')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error) return fail(400, 'Gagal memperbarui organisasi', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/organizations/[id] — Delete organization.
 * Only the owner can delete their organization.
 */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data: org } = await supabase
      .from('organizations')
      .select('owner_id')
      .eq('id', id)
      .single();

    if (!org || org.owner_id !== user.id) {
      return fail(403, 'Hanya pemilik yang dapat menghapus organisasi');
    }

    const { error } = await supabase.from('organizations').delete().eq('id', id);
    if (error) return fail(400, 'Gagal menghapus organisasi', error.message);

    return ok({ deleted: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
