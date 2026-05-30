import * as React from 'react';
import { Star, StarHalf } from 'lucide-react';
import { cn } from '../lib/cn';

export interface RatingStarsProps {
  /** Rating value between 0 and 5. Half-stars supported. */
  rating: number;
  /** Visual size in pixels. Defaults to 16. */
  size?: number;
  /** Optional ARIA label override. */
  ariaLabel?: string;
  className?: string;
}

/**
 * Read-only star display. Interactive variant lives in apps/web (T22) — keeping
 * this component dumb and SSR-friendly.
 */
export function RatingStars({
  rating,
  size = 16,
  ariaLabel,
  className,
}: RatingStarsProps): React.ReactElement {
  const safe = Math.max(0, Math.min(5, rating));
  const full = Math.floor(safe);
  const hasHalf = safe - full >= 0.5;
  const empty = 5 - full - (hasHalf ? 1 : 0);

  return (
    <span
      className={cn('inline-flex items-center', className)}
      role="img"
      aria-label={ariaLabel ?? `Rating ${safe.toFixed(1)} dari 5`}
    >
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f-${i}`} size={size} className="fill-accent text-accent" aria-hidden />
      ))}
      {hasHalf ? (
        <StarHalf size={size} className="fill-accent text-accent" aria-hidden />
      ) : null}
      {Array.from({ length: empty }).map((_, i) => (
        <Star key={`e-${i}`} size={size} className="text-muted-foreground/40" aria-hidden />
      ))}
    </span>
  );
}
