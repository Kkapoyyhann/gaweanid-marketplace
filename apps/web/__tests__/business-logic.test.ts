import { describe, it, expect } from 'vitest';

// ─── Payroll Calculator Logic ────────────────────────────────────────────────
// Extracted from packages/db/src/payroll-calculator.ts for unit testing
function computePayroll(
  logs: Array<{ clock_in: string; clock_out: string | null }>,
  hourlyRate: number,
): { totalHours: number; overtimeHours: number; normalHours: number; totalAmount: number } {
  let totalHours = 0;
  let overtimeHours = 0;

  for (const log of logs) {
    if (!log.clock_out) continue;
    const h = (new Date(log.clock_out).getTime() - new Date(log.clock_in).getTime()) / 3600000;
    totalHours += h;
    if (h > 8) overtimeHours += h - 8;
  }

  const normalHours = totalHours - overtimeHours;
  const overtimeRate = hourlyRate * 1.5;
  const totalAmount = Math.round(normalHours * hourlyRate + overtimeHours * overtimeRate);

  return {
    totalHours: Math.round(totalHours * 100) / 100,
    overtimeHours: Math.round(overtimeHours * 100) / 100,
    normalHours: Math.round(normalHours * 100) / 100,
    totalAmount,
  };
}

describe('T40 — Payroll Calculator Engine', () => {
  it('calculates normal 8-hour day correctly', () => {
    const logs = [
      { clock_in: '2026-06-01T08:00:00Z', clock_out: '2026-06-01T16:00:00Z' },
    ];
    const result = computePayroll(logs, 50000);
    expect(result.totalHours).toBe(8);
    expect(result.overtimeHours).toBe(0);
    expect(result.totalAmount).toBe(400000); // 8h × Rp50,000
  });

  it('calculates overtime correctly (>8h triggers 1.5x)', () => {
    const logs = [
      { clock_in: '2026-06-01T08:00:00Z', clock_out: '2026-06-01T20:00:00Z' }, // 12h
    ];
    const result = computePayroll(logs, 50000);
    expect(result.totalHours).toBe(12);
    expect(result.overtimeHours).toBe(4);
    expect(result.normalHours).toBe(8);
    // 8h × 50,000 + 4h × 75,000 = 400,000 + 300,000 = 700,000
    expect(result.totalAmount).toBe(700000);
  });

  it('skips sessions with no clock_out', () => {
    const logs = [
      { clock_in: '2026-06-01T08:00:00Z', clock_out: null },
      { clock_in: '2026-06-02T08:00:00Z', clock_out: '2026-06-02T16:00:00Z' },
    ];
    const result = computePayroll(logs, 50000);
    expect(result.totalHours).toBe(8);
    expect(result.totalAmount).toBe(400000);
  });

  it('returns zero for empty attendance', () => {
    const result = computePayroll([], 50000);
    expect(result.totalHours).toBe(0);
    expect(result.overtimeHours).toBe(0);
    expect(result.totalAmount).toBe(0);
  });

  it('aggregates multiple days correctly', () => {
    const logs = [
      { clock_in: '2026-06-01T08:00:00Z', clock_out: '2026-06-01T16:00:00Z' }, // 8h
      { clock_in: '2026-06-02T08:00:00Z', clock_out: '2026-06-02T16:00:00Z' }, // 8h
      { clock_in: '2026-06-03T08:00:00Z', clock_out: '2026-06-03T16:00:00Z' }, // 8h
    ];
    const result = computePayroll(logs, 50000);
    expect(result.totalHours).toBe(24);
    expect(result.overtimeHours).toBe(0);
    expect(result.totalAmount).toBe(1200000); // 24h × Rp50,000
  });
});

// ─── Shift Conflict Detection Logic ─────────────────────────────────────────
function hasTimeOverlap(
  startA: string, endA: string,
  startB: string, endB: string,
): boolean {
  const sA = new Date(startA).getTime();
  const eA = new Date(endA).getTime();
  const sB = new Date(startB).getTime();
  const eB = new Date(endB).getTime();
  return sA < eB && eA > sB;
}

describe('T37 — Shift Conflict Detection Logic', () => {
  it('detects overlapping shifts', () => {
    expect(hasTimeOverlap(
      '2026-06-10T07:00:00Z', '2026-06-10T15:00:00Z',
      '2026-06-10T12:00:00Z', '2026-06-10T20:00:00Z',
    )).toBe(true);
  });

  it('detects non-overlapping shifts', () => {
    expect(hasTimeOverlap(
      '2026-06-10T07:00:00Z', '2026-06-10T15:00:00Z',
      '2026-06-10T15:00:00Z', '2026-06-10T23:00:00Z',
    )).toBe(false); // adjacent = no overlap
  });

  it('detects contained shift as overlap', () => {
    expect(hasTimeOverlap(
      '2026-06-10T07:00:00Z', '2026-06-10T20:00:00Z',
      '2026-06-10T10:00:00Z', '2026-06-10T14:00:00Z',
    )).toBe(true);
  });

  it('no conflict for same-day different shifts', () => {
    expect(hasTimeOverlap(
      '2026-06-10T07:00:00Z', '2026-06-10T11:00:00Z',
      '2026-06-10T12:00:00Z', '2026-06-10T16:00:00Z',
    )).toBe(false);
  });
});
