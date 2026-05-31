'use client';

import { useEffect, useState } from 'react';

import { cn } from '@gaweanid/ui';
import type { JobStatus, StatusLogEntry } from '@gaweanid/types';

/** Canonical lifecycle order rendered by the stepper (excludes `cancelled`). */
const LIFECYCLE: JobStatus[] = [
  'open',
  'matching',
  'assigned',
  'in_progress',
  'completed',
  'reviewed',
];

const STATUS_META: Record<JobStatus, { label: string; icon: string }> = {
  open: { label: 'Terbuka', icon: '📝' },
  matching: { label: 'Mencocokkan', icon: '🔍' },
  assigned: { label: 'Ditugaskan', icon: '✅' },
  in_progress: { label: 'Dikerjakan', icon: '🔨' },
  completed: { label: 'Selesai', icon: '✔️' },
  reviewed: { label: 'Diulas', icon: '⭐' },
  cancelled: { label: 'Dibatalkan', icon: '🚫' },
};

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return TIMESTAMP_FORMATTER.format(parsed);
}

type StepState = 'past' | 'current' | 'future';

export interface StatusTimelineProps {
  jobId: string;
  /** The job's current status — drives which step is highlighted. */
  currentStatus: JobStatus;
}

/**
 * Vertical stepper over the job lifecycle. Reads the real status log from
 * `GET /api/jobs/[id]/status-log` so each reached step shows its true timestamp
 * and the actor who triggered it. The current step is highlighted with the
 * GaweanID accent (#F97316); future steps are greyed out.
 */
export function StatusTimeline({ jobId, currentStatus }: StatusTimelineProps) {
  const [entries, setEntries] = useState<StatusLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`/api/jobs/${jobId}/status-log`);
        if (!res.ok) throw new Error('Gagal memuat riwayat status');
        const json = (await res.json()) as { data: StatusLogEntry[] };
        if (!cancelled) setEntries(json.data ?? []);
      } catch {
        if (!cancelled) setEntries([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const isCancelled = currentStatus === 'cancelled';
  // For a cancelled job, treat progress up to the last non-cancelled status.
  const currentIndex = isCancelled ? -1 : LIFECYCLE.indexOf(currentStatus);

  // Map each reached status to its log entry (last occurrence wins).
  const logByStatus = new Map<JobStatus, StatusLogEntry>();
  for (const entry of entries) {
    logByStatus.set(entry.to_status, entry);
  }

  return (
    <ol className="space-y-0" data-testid="status-timeline">
      {LIFECYCLE.map((status, index) => {
        const meta = STATUS_META[status];
        const log = logByStatus.get(status);

        let state: StepState;
        if (currentIndex === -1) {
          state = log ? 'past' : 'future';
        } else if (index < currentIndex) {
          state = 'past';
        } else if (index === currentIndex) {
          state = 'current';
        } else {
          state = 'future';
        }

        const isLast = index === LIFECYCLE.length - 1;

        return (
          <li
            key={status}
            data-testid="timeline-step"
            data-status={status}
            data-state={state}
            className="relative flex gap-3 pb-6 last:pb-0"
          >
            {/* Connector line */}
            {!isLast ? (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5',
                  state === 'past' ? 'bg-accent' : 'bg-border'
                )}
              />
            ) : null}

            {/* Icon node */}
            <span
              aria-hidden="true"
              className={cn(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm',
                state === 'current' &&
                  'border-accent bg-accent/15 ring-2 ring-accent ring-offset-1',
                state === 'past' && 'border-accent bg-accent/10',
                state === 'future' && 'border-border bg-muted opacity-60'
              )}
            >
              {meta.icon}
            </span>

            <div className={cn('flex-1 pt-1', state === 'future' && 'opacity-50')}>
              <p
                className={cn(
                  'text-sm font-medium',
                  state === 'current' ? 'text-accent' : 'text-foreground'
                )}
                style={state === 'current' ? { color: '#F97316' } : undefined}
              >
                {meta.label}
              </p>
              {log ? (
                <div className="mt-0.5 space-y-0.5">
                  <p className="text-xs text-muted-foreground">
                    {formatTimestamp(log.created_at)}
                  </p>
                  {log.changed_by_name ? (
                    <p className="text-xs text-muted-foreground">
                      oleh {log.changed_by_name}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {loading ? 'Memuat…' : 'Belum tercapai'}
                </p>
              )}
            </div>
          </li>
        );
      })}

      {isCancelled ? (
        <li
          data-testid="timeline-step"
          data-status="cancelled"
          data-state="current"
          className="relative flex gap-3"
        >
          <span
            aria-hidden="true"
            className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-destructive bg-destructive/10 text-sm"
          >
            {STATUS_META.cancelled.icon}
          </span>
          <div className="flex-1 pt-1">
            <p className="text-sm font-medium text-destructive">
              {STATUS_META.cancelled.label}
            </p>
            {logByStatus.get('cancelled') ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatTimestamp(logByStatus.get('cancelled')!.created_at)}
              </p>
            ) : null}
          </div>
        </li>
      ) : null}
    </ol>
  );
}

export default StatusTimeline;
