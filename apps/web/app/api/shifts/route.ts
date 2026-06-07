import { CreateShiftSchema } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';
import { detectShiftConflict } from '@gaweanid/db/shift-conflicts';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/shifts — List shifts for an organization.
 * Optional filters: worker_id, week (ISO date string — returns 7 days from that date).
 * Requires viewer membership.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const org_id = url.searchParams.get('org_id');
    if (!org_id) return fail(400, 'Parameter org_id wajib diisi');

    const week = url.searchParams.get('week');
    const worker_id = url.searchParams.get('worker_id');

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, org_id, user.id, 'viewer');

    let query = supabase
      .from('shifts')
      .select('*')
      .eq('org_id', org_id)
      .neq('status', 'cancelled')
      .order('start_time', { ascending: true });

    if (worker_id) {
      query = query.eq('worker_id', worker_id);
    }
    if (week) {
      const startDate = new Date(week);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 7);
      query = query
        .gte('start_time', startDate.toISOString())
        .lt('start_time', endDate.toISOString());
    }

    const { data, error } = await query;
    if (error) return fail(400, 'Gagal memuat jadwal', error.message);

    return ok({ data: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/shifts — Create a new shift.
 * Requires admin membership. Checks for conflicting shifts before insert.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CreateShiftSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, input.org_id, user.id, 'admin');

    // Detect overlapping shifts for the worker
    const { hasConflict } = await detectShiftConflict(
      supabase,
      input.worker_id,
      input.start_time,
      input.end_time,
    );

    if (hasConflict) {
      return fail(409, 'Pekerja sudah memiliki jadwal yang bertabrakan di waktu tersebut');
    }

    // Convert location to WKT if provided
    const loc = input.location
      ? `POINT(${input.location.lng} ${input.location.lat})`
      : null;

    const { data, error } = await supabase
      .from('shifts')
      .insert({
        ...input,
        location: loc,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) return fail(400, 'Gagal membuat jadwal', error.message);

    return ok(data, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
