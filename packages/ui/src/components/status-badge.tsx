import * as React from 'react';
import { Badge, type BadgeProps } from './badge';

const STATUS_LABEL: Record<string, string> = {
  open: 'Dibuka',
  matching: 'Mencocokkan',
  assigned: 'Ditugaskan',
  in_progress: 'Berlangsung',
  completed: 'Selesai',
  reviewed: 'Diulas',
  cancelled: 'Dibatalkan',
};

const STATUS_VARIANT: Record<string, BadgeProps['variant']> = {
  open: 'primary',
  matching: 'accent',
  assigned: 'primary',
  in_progress: 'accent',
  completed: 'success',
  reviewed: 'success',
  cancelled: 'destructive',
};

export interface StatusBadgeProps {
  status: string;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps): React.ReactElement {
  const variant = STATUS_VARIANT[status] ?? 'default';
  const text = label ?? STATUS_LABEL[status] ?? status;
  return <Badge variant={variant}>{text}</Badge>;
}
