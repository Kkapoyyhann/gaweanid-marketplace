import * as React from 'react';
import { Star, StarHalf } from 'lucide-react';

import { cn } from '../lib/utils';

export interface RatingStarsProps {
  /** Rating value 0-5, supports halves (e.g. 4.5). */
  rating: number;
  /** Pixel size of each star. */
  size?: number;
  className?: string;
}

/** Read-only star display with half-star support. Accent orange fill. */
export function RatingStars({ rating, size = 16, className }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const full = Math.floor(clamped);
  const hasHalf = clamped - full >= 0.5;

  return (
    <div
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`${clamped} dari 5 bintang`}
      data-testid="rating-stars"
    >
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) {
          return (
            <Star key={i} size={size} className="fill-accent text-accent" aria-hidden="true" />
          );
        }
        if (i === full && hasHalf) {
          return (
            <StarHalf key={i} size={size} className="fill-accent text-accent" aria-hidden="true" />
          );
        }
        return <Star key={i} size={size} className="text-muted-foreground" aria-hidden="true" />;
      })}
    </div>
  );
}
