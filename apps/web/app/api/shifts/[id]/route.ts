import { UpdateShiftSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/shifts/[id] — Get shift details.
 * Requires viewer membership of the shift's org.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data: shift } = await supabase
      .from('shifts')
      .select('*')
      .eq('id', id)
      .single();

    if (!shift) return fail(404, 'Jadwal tidak ditemukan');

    await requireOrgRole(supabase, shift.org_id, user.id, 'viewer');

    return ok(shift);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/shifts/[id] — Update a shift.
 * Requires admin membership of the shift's org.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await readJson(req);
    const input = UpdateShiftSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: shift } = await supabase
      .from('shifts')
      .select('org_id')
      .eq('id', id)
      .single();

    if (!shift) return fail(404, 'Jadwal tidak ditemukan');

    await requireOrgRole(supabase, shift.org_id, user.id, 'admin');

    const { data, error } = await supabase
      .from('shifts')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error) return fail(400, 'Gagal memperbarui jadwal', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/shifts/[id] — Soft-delete (cancel) a shift.
 * Sets status to 'cancelled' rather than hard deleting.
 * Requires admin membership.
 */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data: shift } = await supabase
      .from('shifts')
      .select('org_id')
      .eq('id', id)
      .single();

    if (!shift) return fail(404, 'Jadwal tidak ditemukan');

    await requireOrgRole(supabase, shift.org_id, user.id, 'admin');

    await supabase.from('shifts').update({ status: 'cancelled' }).eq('id', id);

    return ok({ cancelled: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
