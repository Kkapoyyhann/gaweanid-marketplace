import { CalculatePayrollSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';
import { calculatePayroll } from '@gaweanid/db/payroll-calculator';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/payroll/calculate — Calculate and upsert payroll records for a pay period.
 * If worker_id is omitted, calculates for all org members.
 * Default hourly_rate: IDR 50,000/hour if not specified.
 * Requires admin membership.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CalculatePayrollSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, input.org_id, user.id, 'admin');

    // Determine which workers to calculate for
    let workerIds: string[] = [];
    if (input.worker_id) {
      workerIds = [input.worker_id];
    } else {
      const { data: members } = await supabase
        .from('org_members')
        .select('user_id')
        .eq('org_id', input.org_id);
      workerIds = (members ?? []).map((m) => m.user_id);
    }

    if (!workerIds.length) {
      return fail(400, 'Tidak ada anggota ditemukan untuk dihitung penggajiannya');
    }

    const DEFAULT_HOURLY_RATE = 50_000; // IDR 50,000/hour
    const results = [];

    for (const workerId of workerIds) {
      const hourlyRate = input.hourly_rate ?? DEFAULT_HOURLY_RATE;
      const calc = await calculatePayroll(
        supabase,
        input.org_id,
        workerId,
        input.pay_period_start,
        input.pay_period_end,
        hourlyRate,
      );

      const netAmount = Math.max(0, calc.totalAmount);

      const { data, error } = await supabase
        .from('payroll_records')
        .upsert(
          {
            org_id: input.org_id,
            worker_id: workerId,
            pay_period_start: input.pay_period_start,
            pay_period_end: input.pay_period_end,
            total_hours: calc.totalHours,
            hourly_rate: hourlyRate,
            overtime_hours: calc.overtimeHours,
            overtime_rate: calc.overtimeRate,
            total_amount: calc.totalAmount,
            deductions: 0,
            net_amount: netAmount,
            status: 'calculated',
          },
          { onConflict: 'org_id,worker_id,pay_period_start,pay_period_end' },
        )
        .select()
        .single();

      if (!error && data) results.push(data);
    }

    return ok({ calculated: results.length, records: results });
  } catch (err) {
    return toErrorResponse(err);
  }
}
