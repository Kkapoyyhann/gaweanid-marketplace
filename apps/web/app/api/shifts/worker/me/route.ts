import { WorkerShiftFilterSchema, type ShiftOccurrence, type ShiftResponse } from '@gaweanid/types';
import type { Shift } from '@gaweanid/db';
import { expandRecurrence } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Monday 00:00 UTC of the week containing `date`. */
function weekStart(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}

/**
 * GET /api/shifts/worker/me?week=YYYY-MM-DD — the caller's own shifts for a
 * week, with recurrence expanded. RLS already restricts shifts to the worker.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const { week } = WorkerShiftFilterSchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();

    const rangeStart = weekStart(week ? new Date(week) : new Date());
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 7);
    rangeEnd.setUTCMilliseconds(-1);

    const { data: rows, error } = await supabase
      .from('shifts')
      .select('*')
      .eq('worker_id', user.id)
      .neq('status', 'cancelled')
      .returns<Shift[]>();

    if (error) return fail(400, 'Gagal memuat shift', error.message);

    const shifts = rows ?? [];
    const base = (s: Shift): ShiftResponse => ({
      id: s.id,
      org_id: s.org_id,
      worker_id: s.worker_id,
      worker_name: user.full_name ?? '',
      title: s.title,
      start_time: s.start_time,
      end_time: s.end_time,
      location_lat: null,
      location_lng: null,
      location_name: s.location_name,
      is_recurring: s.is_recurring,
      recurrence_rule: s.recurrence_rule,
      status: s.status as ShiftResponse['status'],
      created_by: s.created_by ?? '',
      created_at: s.created_at,
      updated_at: s.updated_at,
    });

    const occurrences: ShiftOccurrence[] = [];
    for (const s of shifts) {
      const expanded = expandRecurrence(
        s.is_recurring ? s.recurrence_rule : null,
        new Date(s.start_time),
        new Date(s.end_time),
        rangeStart,
        rangeEnd,
      );
      for (const occ of expanded) {
        occurrences.push({
          ...base(s),
          is_occurrence: s.is_recurring,
          occurrence_start: occ.start.toISOString(),
          occurrence_end: occ.end.toISOString(),
        });
      }
    }

    occurrences.sort((a, b) => a.occurrence_start.localeCompare(b.occurrence_start));

    return ok({
      week_start: rangeStart.toISOString(),
      week_end: rangeEnd.toISOString(),
      data: occurrences,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
