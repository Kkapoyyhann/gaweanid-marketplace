import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Calculate payroll totals for a worker over a pay period.
 * Fetches completed attendance_logs and computes:
 *   - total hours worked
 *   - overtime hours (hours > 8 per session)
 *   - normal vs overtime pay at 1.5x multiplier
 */
export async function calculatePayroll(
  supabase: SupabaseClient,
  orgId: string,
  workerId: string,
  periodStart: string,
  periodEnd: string,
  hourlyRate: number,
): Promise<{
  totalHours: number;
  overtimeHours: number;
  normalHours: number;
  overtimeRate: number;
  totalAmount: number;
}> {
  const { data: logs } = await supabase
    .from('attendance_logs')
    .select('clock_in,clock_out')
    .eq('worker_id', workerId)
    .eq('org_id', orgId)
    .gte('clock_in', `${periodStart}T00:00:00`)
    .lte('clock_in', `${periodEnd}T23:59:59`)
    .not('clock_out', 'is', null);

  let totalHours = 0;
  let overtimeHours = 0;

  for (const log of logs ?? []) {
    if (!log.clock_out) continue;
    const hours =
      (new Date(log.clock_out).getTime() - new Date(log.clock_in).getTime()) / 3_600_000;
    totalHours += hours;
    // Each session: overtime kicks in after 8h
    if (hours > 8) overtimeHours += hours - 8;
  }

  const normalHours = totalHours - overtimeHours;
  const overtimeRate = hourlyRate * 1.5;
  const totalAmount = Math.round(normalHours * hourlyRate + overtimeHours * overtimeRate);

  return {
    totalHours: Math.round(totalHours * 100) / 100,
    overtimeHours: Math.round(overtimeHours * 100) / 100,
    normalHours: Math.round(normalHours * 100) / 100,
    overtimeRate,
    totalAmount,
  };
}
