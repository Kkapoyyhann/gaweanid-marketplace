import { ClockInSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/attendance/clock-in — Worker clocks in with GPS (T36).
 * Body: { org_id, shift_id?, location: { lat, lng }, notes? }.
 * Validation (org membership, open-session, shift ownership, 500m geofence,
 * lateness) is enforced in the attendance_clock_in() SQL function.
 */
export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await readJson(req);
    const input = ClockInSchema.parse(body);

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('attendance_clock_in', {
      p_org_id: input.org_id,
      p_lng: input.location.lng,
      p_lat: input.location.lat,
      p_shift_id: input.shift_id ?? null,
      p_notes: input.notes ?? null,
    });

    if (error) {
      if (error.message.includes('bukan anggota')) return fail(403, error.message);
      if (error.message.includes('bukan milik Anda')) return fail(403, error.message);
      if (error.message.includes('tidak ditemukan')) return fail(404, error.message);
      if (
        error.message.includes('sesi absensi yang aktif') ||
        error.message.includes('luar radius')
      ) {
        return fail(400, error.message);
      }
      return fail(400, 'Gagal melakukan clock-in', error.message);
    }

    return ok(data, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
