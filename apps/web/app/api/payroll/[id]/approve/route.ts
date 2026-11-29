import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * PUT /api/payroll/[id]/approve — Approve a calculated payroll record.
 * Only records with status 'calculated' can be approved.
 * Requires admin membership of the payroll's org.
 */
export async function PUT(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data: rec } = await supabase
      .from('payroll_records')
      .select('org_id, status')
      .eq('id', id)
      .single();

    if (!rec) return fail(404, 'Catatan penggajian tidak ditemukan');
    if (rec.status !== 'calculated') {
      return fail(400, 'Hanya catatan penggajian berstatus "calculated" yang dapat disetujui');
    }

    await requireOrgRole(supabase, rec.org_id, user.id, 'admin');

    const { data, error } = await supabase
      .from('payroll_records')
      .update({
        status: 'approved',
        approved_by: user.id,
        approved_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return fail(400, 'Gagal menyetujui penggajian', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
