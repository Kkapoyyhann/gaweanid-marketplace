import { PayrollListQuerySchema } from '@gaweanid/types';
import type { PayrollRecord, Profile } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/payroll?org_id=X&period_start=&period_end=&status=&worker_id= — list
 * payroll records (T40). Org members read org records; RLS additionally lets a
 * worker see their own. Joined with worker name.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const q = PayrollListQuerySchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    // Must at least be a member to list org payroll (RLS also enforces this).
    await requireOrgRole(supabase, q.org_id, user.id, 'viewer');

    let query = supabase
      .from('payroll_records')
      .select('*, worker:profiles!payroll_records_worker_id_fkey(id, full_name)')
      .eq('org_id', q.org_id);

    if (q.status) query = query.eq('status', q.status);
    if (q.worker_id) query = query.eq('worker_id', q.worker_id);
    if (q.period_start) query = query.gte('pay_period_start', q.period_start);
    if (q.period_end) query = query.lte('pay_period_end', q.period_end);

    query = query
      .order('pay_period_start', { ascending: false })
      .range(q.offset, q.offset + q.limit - 1);

    const { data, error } = await query;
    if (error) return fail(400, 'Gagal memuat data gaji', error.message);

    const rows = (data ?? []).map((r) => {
      const row = r as unknown as PayrollRecord & { worker: Pick<Profile, 'full_name'> | null };
      return { ...row, worker_name: row.worker?.full_name ?? '' };
    });

    return ok({ data: rows });
  } catch (err) {
    return toErrorResponse(err);
  }
}
