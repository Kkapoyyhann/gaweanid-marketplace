import {
  CreateShiftSchema,
  ShiftFilterSchema,
  type ShiftOccurrence,
  type ShiftResponse,
} from '@gaweanid/types';
import type { Shift } from '@gaweanid/db';
import { detectShiftConflict, expandRecurrence } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Monday 00:00 UTC of the week containing `date` (or now). */
function weekStart(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diff = (day + 6) % 7; // days since Monday
  d.setUTCDate(d.getUTCDate() - diff);
  return d;
}

function toShiftResponse(s: Shift, workerName: string | null): ShiftResponse {
  return {
    id: s.id,
    org_id: s.org_id,
    worker_id: s.worker_id,
    worker_name: workerName,
    title: s.title,
    start_time: s.start_time,
    end_time: s.end_time,
    location_name: s.location_name,
    is_recurring: s.is_recurring,
    recurrence_rule: s.recurrence_rule,
    status: s.status as ShiftResponse['status'],
    created_by: s.created_by,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

/**
 * POST /api/shifts — create a shift. Org admin/manager only.
 *
 * Validates no overlapping (non-cancelled) shift for the same worker, then
 * inserts. Recurrence rule (if any) is stored as-is; expansion is done on read.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CreateShiftSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, input.org_id, user.id, 'manager');

    const conflict = await detectShiftConflict(
      supabase,
      input.worker_id,
      input.start_time,
      input.end_time,
    );
    if (conflict.hasConflict) {
      return fail(409, 'Pekerja sudah memiliki shift yang tumpang tindih pada waktu tersebut', {
        code: 'SHIFT_CONFLICT',
        conflicting_shift_id: conflict.conflictingShift?.id,
      });
    }

    const insertPayload = {
      org_id: input.org_id,
      worker_id: input.worker_id,
      title: input.title,
      start_time: input.start_time,
      end_time: input.end_time,
      location_name: input.location_name ?? null,
      is_recurring: input.is_recurring,
      recurrence_rule: input.recurrence_rule ?? null,
      created_by: user.id,
    };

    const { data, error } = await supabase
      .from('shifts')
      .insert(insertPayload as never)
      .select('*')
      .single<Shift>();

    if (error) return fail(400, 'Gagal membuat shift', error.message);
    if (!data) return fail(500, 'Shift tidak terbaca setelah dibuat');

    // Set the PostGIS location separately when coordinates were provided.
    if (input.location) {
      await supabase.rpc('update_shift_location', {
        p_shift_id: data.id,
        p_lng: input.location.lng,
        p_lat: input.location.lat,
      });
    }

    return ok(toShiftResponse(data, null), 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/shifts?org_id=X&week=YYYY-MM-DD[&worker_id=Y]
 *
 * Returns shifts for the org within the queried week (Mon..Sun), grouped by
 * day. Recurring shifts are expanded into concrete occurrences within the week.
 * Org members (any role) may read.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const filter = ShiftFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, filter.org_id, user.id, 'viewer');

    const rangeStart = weekStart(filter.week ? new Date(filter.week) : new Date());
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 7);
    rangeEnd.setUTCMilliseconds(-1); // end of Sunday

    // Pull org shifts that could appear in the window: either their start is
    // within the window, OR they recur (recurring rows can project into it).
    let query = supabase
      .from('shifts')
      .select('*')
      .eq('org_id', filter.org_id)
      .neq('status', 'cancelled');
    if (filter.worker_id) query = query.eq('worker_id', filter.worker_id);

    const { data: shiftRows, error } = await query.returns<Shift[]>();
    if (error) return fail(400, 'Gagal memuat shift', error.message);

    const shifts = shiftRows ?? [];

    // Resolve worker names.
    const workerIds = Array.from(new Set(shifts.map((s) => s.worker_id)));
    const nameMap = new Map<string, string>();
    if (workerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', workerIds)
        .returns<{ id: string; full_name: string }[]>();
      for (const p of profiles ?? []) nameMap.set(p.id, p.full_name);
    }

    // Build occurrences (expanding recurrence) within the week.
    const occurrences: ShiftOccurrence[] = [];
    for (const s of shifts) {
      const base = toShiftResponse(s, nameMap.get(s.worker_id) ?? null);
      const expanded = expandRecurrence(
        s.is_recurring ? s.recurrence_rule : null,
        new Date(s.start_time),
        new Date(s.end_time),
        rangeStart,
        rangeEnd,
      );
      for (const occ of expanded) {
        occurrences.push({
          ...base,
          is_occurrence: s.is_recurring,
          occurrence_start: occ.start.toISOString(),
          occurrence_end: occ.end.toISOString(),
        });
      }
    }

    // Group by ISO date (YYYY-MM-DD) of the occurrence start.
    const byDay: Record<string, ShiftOccurrence[]> = {};
    for (const occ of occurrences) {
      const day = occ.occurrence_start.slice(0, 10);
      (byDay[day] ??= []).push(occ);
    }
    for (const day of Object.keys(byDay)) {
      byDay[day]!.sort((a, b) => a.occurrence_start.localeCompare(b.occurrence_start));
    }

    return ok({
      week_start: rangeStart.toISOString(),
      week_end: rangeEnd.toISOString(),
      days: byDay,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
