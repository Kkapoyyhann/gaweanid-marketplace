/**
 * Shift overlap detection (T37).
 *
 * Two shifts for the same worker conflict when their time ranges overlap:
 *   existing.start_time < newEnd AND existing.end_time > newStart
 * Cancelled shifts never conflict. On update, pass `excludeShiftId` to ignore
 * the row being edited.
 *
 * Delegates the overlap query to the detect_shift_conflict() SQL function so
 * the rule is enforced consistently with the DB (and respects RLS via the
 * caller's client).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Shift } from './index';

type Supa = SupabaseClient<Database>;

export interface ShiftConflictResult {
  hasConflict: boolean;
  conflictingShift?: Shift;
}

export async function detectShiftConflict(
  supabase: Supa,
  workerId: string,
  startTime: string,
  endTime: string,
  excludeShiftId?: string,
): Promise<ShiftConflictResult> {
  const { data: conflictId, error } = await supabase.rpc('detect_shift_conflict', {
    p_worker_id: workerId,
    p_start: startTime,
    p_end: endTime,
    p_exclude_id: excludeShiftId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
  if (!conflictId) {
    return { hasConflict: false };
  }

  // Fetch the conflicting shift for a helpful error payload.
  const { data: shift } = await supabase
    .from('shifts')
    .select('*')
    .eq('id', conflictId)
    .maybeSingle<Shift>();

  return { hasConflict: true, conflictingShift: shift ?? undefined };
}
