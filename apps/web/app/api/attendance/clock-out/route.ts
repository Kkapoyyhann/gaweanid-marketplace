import { ClockOutSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/attendance/clock-out — Worker clocks out with GPS (T36).
 * Body: { org_id, location: { lat, lng } }.
 * Closes the worker's open session; flags early_leave vs the shift end in
 * attendance_clock_out().
 */
export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await readJson(req);
    const input = ClockOutSchema.parse(body);

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('attendance_clock_out', {
      p_org_id: input.org_id,
      p_lng: input.location.lng,
      p_lat: input.location.lat,
    });

    if (error) {
      if (error.message.includes('Tidak ada sesi')) return fail(404, error.message);
      return fail(400, 'Gagal melakukan clock-out', error.message);
    }

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
