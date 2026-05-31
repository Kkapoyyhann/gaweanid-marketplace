import * as React from 'react';
import { Star } from 'lucide-react';

import { cn } from '../lib/utils';

export interface ReviewBadgeProps {
  /** Average rating 0-5. */
  rating: number;
  /** Number of reviews. */
  count: number;
  className?: string;
}

/**
 * Compact rating badge: ⭐ 4.5 (23). Shows "Baru" when count < 3.
 * For use in job cards, applicant cards, profiles.
 */
export function ReviewBadge({ rating, count, className }: ReviewBadgeProps) {
  if (count < 3) {
    return (
      <span
        className={cn('inline-flex items-center gap-1 text-xs text-muted-foreground', className)}
        data-testid="review-badge"
      >
        <Star className="h-3 w-3" aria-hidden="true" />
        Baru
      </span>
    );
  }

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-xs font-medium', className)}
      data-testid="review-badge"
    >
      <Star className="h-3 w-3 fill-accent text-accent" aria-hidden="true" />
      {rating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
      <span className="text-muted-foreground">({count})</span>
    </span>
  );
}
