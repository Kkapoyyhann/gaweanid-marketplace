import type { PayrollRecord } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';
import { sendNotification } from '@gaweanid/db/notifications';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/payroll/[id]/approve — Approve payroll (owner/admin). Only from
 * 'calculated'. Sets approved_by/approved_at and notifies the worker.
 */
export async function PUT(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: rec } = await supabase
      .from('payroll_records')
      .select('org_id, worker_id, status, pay_period_start, pay_period_end')
      .eq('id', id)
      .maybeSingle<
        Pick<PayrollRecord, 'org_id' | 'worker_id' | 'status' | 'pay_period_start' | 'pay_period_end'>
      >();

    if (!rec) return fail(404, 'Data gaji tidak ditemukan');
    await requireOrgRole(supabase, rec.org_id, user.id, 'admin');

    if (rec.status !== 'calculated') {
      return fail(400, 'Hanya gaji berstatus "calculated" yang dapat disetujui');
    }

    const admin = getAdminSupabase();
    const { data, error } = await admin
      .from('payroll_records')
      .update({ status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single<PayrollRecord>();

    if (error) return fail(400, 'Gagal menyetujui gaji', error.message);

    await sendNotification(admin, rec.worker_id, {
      type: 'payroll',
      title: 'Gaji Disetujui',
      body: `Gaji periode ${rec.pay_period_start} - ${rec.pay_period_end} telah disetujui`,
      data: { payroll_id: id },
    }).catch(() => null);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
