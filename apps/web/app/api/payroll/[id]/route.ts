import { PayrollAdjustSchema } from '@gaweanid/types';
import type { PayrollRecord } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/payroll/[id] — Single payroll record (members + own worker). */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAuth();
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('payroll_records')
      .select('*')
      .eq('id', id)
      .maybeSingle<PayrollRecord>();

    if (error) return fail(400, 'Gagal memuat data gaji', error.message);
    if (!data) return fail(404, 'Data gaji tidak ditemukan');

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/payroll/[id] — Update deductions/notes (admin). Only while the
 * record is 'draft' or 'calculated'. Recomputes net_amount.
 */
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = PayrollAdjustSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: rec } = await supabase
      .from('payroll_records')
      .select('org_id, status, total_amount, deductions')
      .eq('id', id)
      .maybeSingle<Pick<PayrollRecord, 'org_id' | 'status' | 'total_amount' | 'deductions'>>();

    if (!rec) return fail(404, 'Data gaji tidak ditemukan');
    await requireOrgRole(supabase, rec.org_id, user.id, 'admin');

    if (!['draft', 'calculated'].includes(rec.status)) {
      return fail(400, 'Hanya gaji berstatus draft/calculated yang dapat diubah');
    }

    const deductions = input.deductions ?? rec.deductions;
    const netAmount = Number(rec.total_amount) - Number(deductions);
    if (netAmount < 0) return fail(400, 'Potongan melebihi total gaji');

    const admin = getAdminSupabase();
    const { data, error } = await admin
      .from('payroll_records')
      .update({
        deductions,
        net_amount: netAmount,
        notes: input.notes ?? undefined,
      })
      .eq('id', id)
      .select('*')
      .single<PayrollRecord>();

    if (error) return fail(400, 'Gagal memperbarui gaji', error.message);
    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
