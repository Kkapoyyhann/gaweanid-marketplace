import { ClockOutSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/attendance/clock-out — Record a GPS clock-out for the current worker.
 * Finds the most recent active (unclosed) session across all orgs.
 * Returns 404 if no active clock-in session exists.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = ClockOutSchema.parse(body);

    const supabase = await getServerSupabase();

    // Find the most recent active clock-in session for this worker
    const { data: active } = await supabase
      .from('attendance_logs')
      .select('id, org_id')
      .eq('worker_id', user.id)
      .is('clock_out', null)
      .order('clock_in', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!active) {
      return fail(404, 'Tidak ada sesi clock-in aktif');
    }

    // Store location as WKT POINT(lng lat) — PostGIS convention (X=lng, Y=lat)
    const locationWkt = `POINT(${input.location.lng} ${input.location.lat})`;

    const { data, error } = await supabase
      .from('attendance_logs')
      .update({
        clock_out: new Date().toISOString(),
        clock_out_location: locationWkt,
        notes: input.notes ?? null,
      })
      .eq('id', active.id)
      .select()
      .single();

    if (error) return fail(400, 'Gagal melakukan clock-out', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
