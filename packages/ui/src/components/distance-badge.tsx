import * as React from 'react';
import { MapPin } from 'lucide-react';
import { Badge } from './badge';

export interface DistanceBadgeProps {
  /** Distance in kilometers. */
  km: number;
}

function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function DistanceBadge({ km }: DistanceBadgeProps): React.ReactElement {
  return (
    <Badge variant="outline" className="gap-1">
      <MapPin size={12} aria-hidden />
      {formatKm(km)} dari Anda
    </Badge>
  );
}
