'use client';

import { useEffect, useState } from 'react';

import type { JobStatus, JobStatusLogEntry } from '@gaweanid/types';

const STATUS_META: Record<JobStatus, { label: string; icon: string }> = {
  open: { label: 'Dibuka', icon: '📝' },
  matching: { label: 'Mencocokkan', icon: '🔍' },
  assigned: { label: 'Ditugaskan', icon: '✅' },
  in_progress: { label: 'Dikerjakan', icon: '🔨' },
  completed: { label: 'Selesai', icon: '✔️' },
  reviewed: { label: 'Diulas', icon: '⭐' },
  cancelled: { label: 'Dibatalkan', icon: '🚫' },
};

// Canonical happy-path order for the vertical stepper.
const FLOW: JobStatus[] = ['open', 'matching', 'assigned', 'in_progress', 'completed', 'reviewed'];

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function StatusTimeline({
  jobId,
  currentStatus,
}: {
  jobId: string;
  currentStatus: JobStatus;
}) {
  const [log, setLog] = useState<JobStatusLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/jobs/${jobId}/status-log`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => {
        if (active) setLog(json.data ?? []);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [jobId]);

  // Map the latest timestamp per status from the log.
  const timeByStatus = new Map<JobStatus, string>();
  for (const entry of log) {
    timeByStatus.set(entry.to_status, entry.created_at);
  }

  const currentIndex = FLOW.indexOf(currentStatus);
  const isCancelled = currentStatus === 'cancelled';

  const steps: JobStatus[] = isCancelled
    ? [...FLOW.slice(0, Math.max(1, currentIndex)), 'cancelled']
    : FLOW;

  return (
    <div data-testid="status-timeline" className="space-y-0">
      <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Riwayat Status</h3>
      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat riwayat...</p>
      ) : (
        <ol className="relative border-l border-border pl-6">
          {steps.map((status, i) => {
            const meta = STATUS_META[status];
            const reached = isCancelled
              ? status === 'cancelled' || FLOW.indexOf(status) < currentIndex
              : i <= currentIndex;
            const isCurrent = status === currentStatus;
            const ts = timeByStatus.get(status);

            return (
              <li
                key={status}
                data-testid="timeline-step"
                data-current={isCurrent ? 'true' : 'false'}
                className="mb-5 ml-2"
              >
                <span
                  className={
                    'absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-background ' +
                    (isCurrent ? 'bg-accent' : reached ? 'bg-primary' : 'bg-muted')
                  }
                />
                <div
                  className={
                    'flex items-baseline gap-2 ' +
                    (isCurrent
                      ? 'font-semibold text-accent'
                      : reached
                        ? 'text-foreground'
                        : 'text-muted-foreground/50')
                  }
                >
                  <span aria-hidden="true">{meta.icon}</span>
                  <span>{meta.label}</span>
                </div>
                {ts ? <p className="text-xs text-muted-foreground">{formatTime(ts)}</p> : null}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
