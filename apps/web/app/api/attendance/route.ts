import { AttendanceFilterSchema, type PaginatedResponse } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/attendance — List attendance records with filters (T36).
 * Query: org_id (required), worker_id?, status?, date_from?, date_to?, page, limit.
 * RLS limits visibility: workers see own; org managers/admins see all org rows.
 */
export async function GET(req: Request) {
  try {
    await requireAuth();
    const url = new URL(req.url);
    const q = AttendanceFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    let query = supabase
      .from('attendance_logs')
      .select('id, worker_id, org_id, shift_id, clock_in, clock_out, status, notes', {
        count: 'exact',
      })
      .eq('org_id', q.org_id);

    if (q.worker_id) query = query.eq('worker_id', q.worker_id);
    if (q.status) query = query.eq('status', q.status);
    if (q.date_from) query = query.gte('clock_in', q.date_from);
    if (q.date_to) query = query.lte('clock_in', q.date_to);

    query = query.order('clock_in', { ascending: false });
    const from = (q.page - 1) * q.limit;
    query = query.range(from, from + q.limit - 1);

    const { data, count, error } = await query;
    if (error) return toErrorResponse(error);

    const rows = data ?? [];

    // Attach worker names (separate lookup; avoids embedded-join typing issues).
    const workerIds = [...new Set(rows.map((r) => r.worker_id))];
    const nameById = new Map<string, string>();
    if (workerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', workerIds);
      for (const p of profiles ?? []) nameById.set(p.id, p.full_name);
    }
    const enriched = rows.map((r) => ({ ...r, worker_name: nameById.get(r.worker_id) ?? '' }));

    const total = count ?? 0;
    const body: PaginatedResponse<(typeof enriched)[number]> = {
      data: enriched,
      meta: {
        total,
        page: q.page,
        limit: q.limit,
        totalPages: Math.max(1, Math.ceil(total / q.limit)),
      },
    };
    return ok(body);
  } catch (err) {
    return toErrorResponse(err);
  }
}
