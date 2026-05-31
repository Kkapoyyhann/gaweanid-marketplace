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
 * Compact reputation badge — "⭐ 4.5 (23)" — for job cards, applicant cards,
 * etc. Shows a "Baru" (new) label when there are fewer than 3 reviews so a
 * single 5-star review doesn't read as an established reputation.
 */
export function ReviewBadge({ rating, count, className }: ReviewBadgeProps) {
  const isNew = count < 3;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium text-foreground',
        className
      )}
      data-testid="review-badge"
    >
      <Star size={14} className="fill-accent text-accent" aria-hidden="true" />
      {isNew ? (
        <span className="text-muted-foreground">Baru</span>
      ) : (
        <>
          <span>{rating.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
          <span className="text-muted-foreground">({count})</span>
        </>
      )}
    </span>
  );
}
