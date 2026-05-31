import { CalculatePayrollSchema } from '@gaweanid/types';
import { calculatePayroll } from '@gaweanid/db/payroll-calculator';
import { requireOrgRole } from '@gaweanid/db/org-auth';
import type { OrgMember, WorkerProfile } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/payroll/calculate — Calculate payroll for a period (T40).
 * Body: { org_id, pay_period_start, pay_period_end, worker_id?, hourly_rate? }.
 * Omit worker_id to calculate for all org members. Requires manager+ role.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CalculatePayrollSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, input.org_id, user.id, 'manager');

    // Resolve the worker list + their hourly rates.
    const targets: { workerId: string; rate: number }[] = [];

    async function rateFor(workerId: string): Promise<number> {
      if (input.hourly_rate) return input.hourly_rate;
      const { data } = await supabase
        .from('worker_profiles')
        .select('hourly_rate')
        .eq('user_id', workerId)
        .maybeSingle<Pick<WorkerProfile, 'hourly_rate'>>();
      return data?.hourly_rate ?? 0;
    }

    if (input.worker_id) {
      targets.push({ workerId: input.worker_id, rate: await rateFor(input.worker_id) });
    } else {
      const { data: members } = await supabase
        .from('org_members')
        .select('user_id')
        .eq('org_id', input.org_id);
      for (const m of (members ?? []) as Pick<OrgMember, 'user_id'>[]) {
        targets.push({ workerId: m.user_id, rate: await rateFor(m.user_id) });
      }
    }

    if (targets.length === 0) return fail(400, 'Tidak ada pekerja untuk dihitung');

    const results = [];
    for (const t of targets) {
      const rec = await calculatePayroll(
        supabase,
        input.org_id,
        t.workerId,
        input.pay_period_start,
        input.pay_period_end,
        t.rate
      );
      results.push(rec);
    }

    return ok(results);
  } catch (err) {
    return toErrorResponse(err);
  }
}
