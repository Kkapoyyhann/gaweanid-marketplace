import * as React from 'react';

import { Badge, type BadgeProps } from './badge';

export type JobStatusValue =
  | 'open'
  | 'matching'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'reviewed'
  | 'cancelled';

/** Indonesian labels + color variant per job status. */
const STATUS_CONFIG: Record<JobStatusValue, { label: string; variant: BadgeProps['variant'] }> = {
  open: { label: 'Dibuka', variant: 'default' },
  matching: { label: 'Mencocokkan', variant: 'accent' },
  assigned: { label: 'Ditugaskan', variant: 'secondary' },
  in_progress: { label: 'Berlangsung', variant: 'warning' },
  completed: { label: 'Selesai', variant: 'success' },
  reviewed: { label: 'Diulas', variant: 'default' },
  cancelled: { label: 'Dibatalkan', variant: 'destructive' },
};

export interface StatusBadgeProps {
  status: JobStatusValue;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} className={className} data-testid="status-badge">
      {config.label}
    </Badge>
  );
}
