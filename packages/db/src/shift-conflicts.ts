import type { SupabaseClient } from '@supabase/supabase-js';

export type ShiftConflictResult = { hasConflict: boolean; conflictingShiftId?: string };

/**
 * Detect overlapping shifts for a worker.
 * Returns hasConflict=true if an existing non-cancelled shift overlaps
 * the proposed [startTime, endTime) window.
 */
export async function detectShiftConflict(
  supabase: SupabaseClient,
  workerId: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): Promise<ShiftConflictResult> {
  let q = supabase
    .from('shifts')
    .select('id')
    .eq('worker_id', workerId)
    .neq('status', 'cancelled')
    .lt('start_time', endTime)
    .gt('end_time', startTime);

  if (excludeId) {
    q = q.neq('id', excludeId);
  }

  const { data } = await q.limit(1);
  return { hasConflict: !!data?.[0], conflictingShiftId: data?.[0]?.id };
}
