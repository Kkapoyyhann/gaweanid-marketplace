import { AttendanceSummarySchema, type AttendanceSummaryRow } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/attendance/summary?org_id=X&month=YYYY-MM — Monthly per-worker
 * summary (T36). Org manager/admin only (enforced in attendance_summary()).
 */
export async function GET(req: Request) {
  try {
    await requireAuth();
    const url = new URL(req.url);
    const q = AttendanceSummarySchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('attendance_summary', {
      p_org_id: q.org_id,
      p_month: q.month,
    });

    if (error) return fail(400, 'Gagal memuat ringkasan absensi', error.message);

    return ok({ data: (data ?? []) as unknown as AttendanceSummaryRow[] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
