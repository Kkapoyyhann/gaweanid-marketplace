import { ClockInSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/attendance/clock-in — Record a GPS clock-in for the current worker.
 * Returns 409 if the worker already has an active (unclosed) session for the org.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = ClockInSchema.parse(body);

    const supabase = await getServerSupabase();

    // Check for an already-active clock-in session for this org
    const { data: active } = await supabase
      .from('attendance_logs')
      .select('id')
      .eq('worker_id', user.id)
      .eq('org_id', input.org_id)
      .is('clock_out', null)
      .maybeSingle();

    if (active) {
      return fail(409, 'Anda sudah melakukan clock-in. Lakukan clock-out terlebih dahulu.');
    }

    // Store location as WKT POINT(lng lat) — PostGIS convention (X=lng, Y=lat)
    const locationWkt = `POINT(${input.location.lng} ${input.location.lat})`;

    const { data, error } = await supabase
      .from('attendance_logs')
      .insert({
        worker_id: user.id,
        org_id: input.org_id,
        shift_id: input.shift_id ?? null,
        clock_in: new Date().toISOString(),
        clock_in_location: locationWkt,
        status: 'on_time',
        notes: input.notes ?? null,
      })
      .select()
      .single();

    if (error) return fail(400, 'Gagal melakukan clock-in', error.message);

    return ok(data, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
