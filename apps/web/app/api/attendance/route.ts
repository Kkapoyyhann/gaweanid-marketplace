import { AttendanceFilterSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/attendance — List attendance logs for an organization.
 * Requires viewer membership. Supports filtering by worker, status, and date range.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const filters = AttendanceFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, filters.org_id, user.id, 'viewer');

    let query = supabase
      .from('attendance_logs')
      .select('*')
      .eq('org_id', filters.org_id)
      .order('clock_in', { ascending: false })
      .range(filters.offset, filters.offset + filters.limit - 1);

    if (filters.worker_id) {
      query = query.eq('worker_id', filters.worker_id);
    }
    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.date_from) {
      query = query.gte('clock_in', `${filters.date_from}T00:00:00`);
    }
    if (filters.date_to) {
      query = query.lte('clock_in', `${filters.date_to}T23:59:59`);
    }

    const { data, error } = await query;
    if (error) return fail(400, 'Gagal memuat data kehadiran', error.message);

    return ok({ data: data ?? [], limit: filters.limit, offset: filters.offset });
  } catch (err) {
    return toErrorResponse(err);
  }
}
