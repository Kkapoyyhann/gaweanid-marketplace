/**
 * Minimal RFC 5545 RRULE expander for the shift scheduler (T37).
 *
 * Supported subset ONLY (no external library, per task constraint):
 *   FREQ=DAILY
 *   FREQ=WEEKLY;BYDAY=MO,WE,FR
 *   ...optionally ;UNTIL=YYYYMMDD
 *
 * Given a base shift (its start/end define the time-of-day + duration) and a
 * query window [rangeStart, rangeEnd], returns every concrete occurrence whose
 * START falls inside the window. The base occurrence itself is included when it
 * matches the rule and lands in the window.
 */

export interface Occurrence {
  start: Date;
  end: Date;
}

type Weekday = 'SU' | 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA';

const WEEKDAY_INDEX: Record<Weekday, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

interface ParsedRule {
  freq: 'DAILY' | 'WEEKLY';
  byDay: number[]; // 0..6 (Sun..Sat); empty = every day for the freq
  until: Date | null; // inclusive end date (end of that UTC day)
}

/**
 * Parse a supported RRULE string. Returns null if the rule is empty or uses an
 * unsupported FREQ — callers should then treat the shift as non-recurring.
 */
export function parseRecurrence(rule: string | null | undefined): ParsedRule | null {
  if (!rule) return null;

  const parts = rule.split(';').reduce<Record<string, string>>((acc, segment) => {
    const [key, value] = segment.split('=');
    if (key && value) acc[key.trim().toUpperCase()] = value.trim().toUpperCase();
    return acc;
  }, {});

  const freq = parts.FREQ;
  if (freq !== 'DAILY' && freq !== 'WEEKLY') return null;

  let byDay: number[] = [];
  if (parts.BYDAY) {
    byDay = parts.BYDAY.split(',')
      .map((d) => WEEKDAY_INDEX[d as Weekday])
      .filter((n): n is number => typeof n === 'number');
  }

  let until: Date | null = null;
  if (parts.UNTIL) {
    // UNTIL is YYYYMMDD (date form). Treat as inclusive end-of-day UTC.
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(parts.UNTIL);
    if (m) {
      until = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999));
    }
  }

  return { freq, byDay, until };
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function startOfUtcDay(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Expand a recurring shift into concrete occurrences within [rangeStart, rangeEnd].
 *
 * @param rule        RRULE string (FREQ=DAILY|WEEKLY[;BYDAY=..][;UNTIL=YYYYMMDD]).
 * @param baseStart   The first occurrence's start (defines time-of-day + anchor).
 * @param baseEnd     The first occurrence's end (defines duration).
 * @param rangeStart  Window start (inclusive).
 * @param rangeEnd    Window end (inclusive).
 *
 * If the rule is unsupported/empty, returns the base occurrence only when it
 * falls within the window (so non-recurring shifts pass through unchanged).
 */
export function expandRecurrence(
  rule: string | null | undefined,
  baseStart: Date,
  baseEnd: Date,
  rangeStart: Date,
  rangeEnd: Date,
): Occurrence[] {
  const durationMs = baseEnd.getTime() - baseStart.getTime();
  const parsed = parseRecurrence(rule);

  // Non-recurring (or unsupported): pass through the single base occurrence.
  if (!parsed) {
    if (baseStart >= rangeStart && baseStart <= rangeEnd) {
      return [{ start: new Date(baseStart), end: new Date(baseEnd) }];
    }
    return [];
  }

  const occurrences: Occurrence[] = [];

  // The hard upper bound is the earlier of rangeEnd and UNTIL (if any).
  const hardEnd =
    parsed.until && parsed.until < rangeEnd ? parsed.until : rangeEnd;

  // Iterate day by day from the base date (never before the base start).
  // Cap iterations defensively to avoid runaway loops on absurd windows.
  const MAX_DAYS = 366 * 2;
  const baseDay = startOfUtcDay(baseStart);
  let cursorDay = baseDay > startOfUtcDay(rangeStart) ? baseDay : startOfUtcDay(rangeStart);

  const hms = {
    h: baseStart.getUTCHours(),
    m: baseStart.getUTCMinutes(),
    s: baseStart.getUTCSeconds(),
    ms: baseStart.getUTCMilliseconds(),
  };

  for (let i = 0; i < MAX_DAYS; i++) {
    if (cursorDay > hardEnd) break;

    // Build the occurrence start at the base time-of-day on cursorDay.
    const occStart = new Date(cursorDay);
    occStart.setUTCHours(hms.h, hms.m, hms.s, hms.ms);

    const dow = occStart.getUTCDay();
    const dayMatches =
      parsed.freq === 'DAILY'
        ? parsed.byDay.length === 0 || parsed.byDay.includes(dow)
        : parsed.byDay.length === 0
          ? dow === baseStart.getUTCDay() // WEEKLY with no BYDAY → same weekday as base
          : parsed.byDay.includes(dow);

    const withinWindow =
      occStart >= rangeStart &&
      occStart <= rangeEnd &&
      occStart >= baseStart && // never emit before the first occurrence
      (!parsed.until || occStart <= parsed.until);

    if (dayMatches && withinWindow) {
      occurrences.push({ start: occStart, end: new Date(occStart.getTime() + durationMs) });
    }

    cursorDay = addDays(cursorDay, 1);
  }

  return occurrences;
}
