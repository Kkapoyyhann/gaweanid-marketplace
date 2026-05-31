import { UpdateOrganizationSchema } from '@gaweanid/types';
import type { Organization } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/organizations/[id] — Org detail (members only). */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    // Membership (any role) required.
    await requireOrgRole(supabase, id, user.id, 'viewer');

    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .maybeSingle<Organization>();

    if (error) return fail(400, 'Gagal memuat organisasi', error.message);
    if (!data) return fail(404, 'Organisasi tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** PUT /api/organizations/[id] — Update org (owner/admin). */
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = UpdateOrganizationSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'admin');

    const { data, error } = await supabase
      .from('organizations')
      .update(input)
      .eq('id', id)
      .select('*')
      .maybeSingle<Organization>();

    if (error) return fail(400, 'Gagal memperbarui organisasi', error.message);
    if (!data) return fail(404, 'Organisasi tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** DELETE /api/organizations/[id] — Delete org (owner only). */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'owner');

    const { error } = await supabase.from('organizations').delete().eq('id', id);
    if (error) return fail(400, 'Gagal menghapus organisasi', error.message);

    return ok({ id, deleted: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
