/**
 * Payroll calculation engine (T40). The per-worker math runs in the
 * calculate_payroll() SQL function (so it respects RLS/org-role and reads
 * attendance atomically); this module wraps it and adds bulk generation.
 *
 * computeHours() is the pure, unit-testable core of the overtime split.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, PayrollRecord } from './index';

type Supa = SupabaseClient<Database>;

export interface PayrollConfig {
  overtimeThresholdHoursPerDay: number; // default 8
  overtimeMultiplier: number; // default 1.5
}

export const DEFAULT_CONFIG: PayrollConfig = {
  overtimeThresholdHoursPerDay: 8,
  overtimeMultiplier: 1.5,
};

export interface AttendanceInterval {
  clock_in: string;
  clock_out: string | null;
}

export interface HoursBreakdown {
  normalHours: number;
  overtimeHours: number;
  totalHours: number;
}

/**
 * Pure overtime split over a set of attendance intervals.
 * - Incomplete intervals (no clock_out) are skipped.
 * - Each day's hours beyond the threshold count as overtime.
 */
export function computeHours(
  intervals: AttendanceInterval[],
  config: PayrollConfig = DEFAULT_CONFIG
): HoursBreakdown {
  let normal = 0;
  let overtime = 0;

  for (const it of intervals) {
    if (!it.clock_out) continue; // incomplete → skip
    const ms = new Date(it.clock_out).getTime() - new Date(it.clock_in).getTime();
    if (ms <= 0) continue;
    const hours = Math.round((ms / 3_600_000) * 100) / 100;
    if (hours > config.overtimeThresholdHoursPerDay) {
      normal += config.overtimeThresholdHoursPerDay;
      overtime += hours - config.overtimeThresholdHoursPerDay;
    } else {
      normal += hours;
    }
  }

  return {
    normalHours: Math.round(normal * 100) / 100,
    overtimeHours: Math.round(overtime * 100) / 100,
    totalHours: Math.round((normal + overtime) * 100) / 100,
  };
}

/** Calculate + upsert a 'calculated' payroll record for one worker. */
export async function calculatePayroll(
  supabase: Supa,
  orgId: string,
  workerId: string,
  periodStart: string,
  periodEnd: string,
  hourlyRate: number,
  config: Partial<PayrollConfig> = {}
): Promise<PayrollRecord> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const { data, error } = await supabase.rpc('calculate_payroll', {
    p_org_id: orgId,
    p_worker_id: workerId,
    p_period_start: periodStart,
    p_period_end: periodEnd,
    p_hourly_rate: hourlyRate,
    p_ot_threshold: cfg.overtimeThresholdHoursPerDay,
    p_ot_multiplier: cfg.overtimeMultiplier,
  });

  if (error || !data) throw new Error(error?.message ?? 'Gagal menghitung gaji');
  return data;
}

/** Calculate payroll for every provided worker in the org for the period. */
export async function generateBulkPayroll(
  supabase: Supa,
  orgId: string,
  periodStart: string,
  periodEnd: string,
  workerRates: Map<string, number>,
  config: Partial<PayrollConfig> = {}
): Promise<PayrollRecord[]> {
  const results: PayrollRecord[] = [];
  for (const [workerId, rate] of workerRates) {
    const rec = await calculatePayroll(supabase, orgId, workerId, periodStart, periodEnd, rate, config);
    results.push(rec);
  }
  return results;
}
