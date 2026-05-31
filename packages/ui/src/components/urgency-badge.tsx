import * as React from 'react';

import { Badge, type BadgeProps } from './badge';

export type UrgencyValue = 'low' | 'normal' | 'urgent';

/**
 * Indonesian labels + variant per urgency level.
 * Matches the four-step UX copy from T17 (Segera, Hari Ini, Minggu Ini, Fleksibel)
 * but maps onto the canonical 3-value enum stored in the DB.
 */
const URGENCY_CONFIG: Record<UrgencyValue, { label: string; variant: BadgeProps['variant'] }> = {
  urgent: { label: 'Segera', variant: 'destructive' },
  normal: { label: 'Hari Ini', variant: 'warning' },
  low: { label: 'Fleksibel', variant: 'secondary' },
};

export interface UrgencyBadgeProps {
  urgency: UrgencyValue;
  className?: string;
}

export function UrgencyBadge({ urgency, className }: UrgencyBadgeProps) {
  const config = URGENCY_CONFIG[urgency];
  return (
    <Badge variant={config.variant} className={className} data-testid="urgency-badge">
      {config.label}
    </Badge>
  );
}
