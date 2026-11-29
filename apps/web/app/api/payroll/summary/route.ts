import type { PayrollRecord } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/payroll/summary?org_id=X&period_start=&period_end= — aggregated
 * totals for a period (T40). Members only.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const orgId = url.searchParams.get('org_id');
    if (!orgId) return fail(400, 'org_id wajib diisi');

    const periodStart = url.searchParams.get('period_start');
    const periodEnd = url.searchParams.get('period_end');

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, orgId, user.id, 'viewer');

    let query = supabase
      .from('payroll_records')
      .select('total_hours, total_amount, deductions, net_amount, status')
      .eq('org_id', orgId);
    if (periodStart) query = query.gte('pay_period_start', periodStart);
    if (periodEnd) query = query.lte('pay_period_end', periodEnd);

    const { data, error } = await query.returns<
      Pick<PayrollRecord, 'total_hours' | 'total_amount' | 'deductions' | 'net_amount' | 'status'>[]
    >();
    if (error) return fail(400, 'Gagal memuat ringkasan gaji', error.message);

    const rows = data ?? [];
    const byStatus: Record<string, number> = {};
    let totalHours = 0;
    let totalAmount = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const r of rows) {
      totalHours += Number(r.total_hours);
      totalAmount += Number(r.total_amount);
      totalDeductions += Number(r.deductions);
      totalNet += Number(r.net_amount);
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    }

    return ok({
      total_workers: rows.length,
      total_hours: Math.round(totalHours * 100) / 100,
      total_amount: totalAmount,
      total_deductions: totalDeductions,
      total_net: totalNet,
      by_status_count: byStatus,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
