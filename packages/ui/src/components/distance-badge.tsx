import * as React from 'react';
import { MapPin } from 'lucide-react';

import { Badge } from './badge';

export interface DistanceBadgeProps {
  /** Distance in kilometers. */
  km: number;
  className?: string;
}

/** "2,3 km dari Anda" badge. */
export function DistanceBadge({ km, className }: DistanceBadgeProps) {
  const formatted = km.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  return (
    <Badge variant="outline" className={className} data-testid="distance-badge">
      <MapPin className="mr-1 h-3 w-3" aria-hidden="true" />
      {formatted} km dari Anda
    </Badge>
  );
}
