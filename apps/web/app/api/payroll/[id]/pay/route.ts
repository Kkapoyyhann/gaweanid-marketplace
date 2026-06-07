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
 * PUT /api/payroll/[id]/pay — Mark payroll paid (owner/admin). Only from
 * 'approved'. Sets paid_at and notifies the worker. (Status only — no real
 * bank transfer, per Phase 3 scope.)
 */
export async function PUT(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: rec } = await supabase
      .from('payroll_records')
      .select('org_id, worker_id, status, net_amount')
      .eq('id', id)
      .maybeSingle<Pick<PayrollRecord, 'org_id' | 'worker_id' | 'status' | 'net_amount'>>();

    if (!rec) return fail(404, 'Data gaji tidak ditemukan');
    await requireOrgRole(supabase, rec.org_id, user.id, 'admin');

    if (rec.status !== 'approved') {
      return fail(400, 'Hanya gaji berstatus "approved" yang dapat ditandai dibayar');
    }

    const admin = getAdminSupabase();
    const { data, error } = await admin
      .from('payroll_records')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single<PayrollRecord>();

    if (error) return fail(400, 'Gagal menandai gaji dibayar', error.message);

    const formatted = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(Number(rec.net_amount));

    await sendNotification(admin, rec.worker_id, {
      type: 'payroll',
      title: 'Gaji Dibayar',
      body: `Gaji ${formatted} telah ditransfer`,
      data: { payroll_id: id },
    }).catch(() => null);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
