import { PayrollFilterSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/payroll — List payroll records for an organization.
 * Supports filtering by status and worker_id. Requires viewer membership.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const f = PayrollFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, f.org_id, user.id, 'viewer');

    let q = supabase
      .from('payroll_records')
      .select('*')
      .eq('org_id', f.org_id)
      .order('pay_period_start', { ascending: false })
      .range(f.offset, f.offset + f.limit - 1);

    if (f.status) q = q.eq('status', f.status);
    if (f.worker_id) q = q.eq('worker_id', f.worker_id);

    const { data, error } = await q;
    if (error) return fail(400, 'Gagal memuat data penggajian', error.message);

    return ok({ data: data ?? [], limit: f.limit, offset: f.offset });
  } catch (err) {
    return toErrorResponse(err);
  }
}
