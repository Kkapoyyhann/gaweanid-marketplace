import * as React from 'react';

import { RatingStars } from './rating-stars';
import { cn } from '../lib/utils';

export interface RatingSummaryProps {
  /** Average rating (e.g. 4.5). Can be number or string to handle DB numeric types safely. */
  ratingAvg: number | string | null;
  /** Total number of reviews. */
  ratingCount: number | null;
  /** Total jobs completed by this worker (optional). */
  jobsCompleted?: number | null;
  className?: string;
}

/**
 * Renders a complete rating summary.
 * If 0 reviews, shows a clear text fallback ("Belum ada ulasan") instead of confusing empty stars.
 * If reviews exist, shows: "4.8 [STARS] (12 ulasan) • 5 pekerjaan selesai".
 */
export function RatingSummary({
  ratingAvg,
  ratingCount,
  jobsCompleted,
  className,
}: RatingSummaryProps) {
  const count = Number(ratingCount || 0);
  const avg = Number(ratingAvg || 0);

  if (count === 0) {
    return (
      <div className={cn('flex items-center text-sm text-muted-foreground', className)}>
        <span className="italic">Belum ada ulasan</span>
      </div>
    );
  }

  // Format to 1 decimal place (e.g., 4.5, 5.0)
  const formattedRating = avg.toFixed(1);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 text-sm text-muted-foreground',
        className,
      )}
    >
      <span className="font-bold text-foreground">{formattedRating}</span>
      <RatingStars rating={avg} />
      <span data-testid="review-count">({count} ulasan)</span>
      {jobsCompleted !== undefined && jobsCompleted !== null && jobsCompleted > 0 ? (
        <>
          <span aria-hidden="true">&bull;</span>
          <span>{jobsCompleted} pekerjaan selesai</span>
        </>
      ) : null}
    </div>
  );
}
