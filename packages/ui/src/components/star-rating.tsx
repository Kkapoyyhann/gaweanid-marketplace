'use client';

import * as React from 'react';
import { Star, StarHalf } from 'lucide-react';

import { cn } from '../lib/utils';

export interface StarRatingProps {
  /** Current rating value 0-5 (supports halves in readonly mode). */
  value: number;
  /** Called with the new rating when interactive. */
  onChange?: (value: number) => void;
  /** Pixel size of each star. */
  size?: number;
  /** Read-only display (no interaction). */
  readonly?: boolean;
  className?: string;
}

/**
 * Star rating input (T22). Interactive: hover to preview, click to set,
 * arrow keys to change. Read-only: filled/empty stars with half-star support.
 * Filled stars use the GaweanID accent (#F97316).
 */
export function StarRating({
  value,
  onChange,
  size = 24,
  readonly = false,
  className,
}: StarRatingProps) {
  const [hover, setHover] = React.useState<number | null>(null);
  const display = hover ?? value;

  function set(next: number) {
    if (!readonly && onChange) onChange(next);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (readonly || !onChange) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(5, Math.floor(value) + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(0, Math.floor(value) - 1));
    }
  }

  return (
    <div
      className={cn('inline-flex items-center gap-0.5', className)}
      role={readonly ? 'img' : 'slider'}
      aria-label={`${value} dari 5 bintang`}
      aria-valuenow={readonly ? undefined : Math.floor(value)}
      aria-valuemin={readonly ? undefined : 0}
      aria-valuemax={readonly ? undefined : 5}
      tabIndex={readonly ? -1 : 0}
      onKeyDown={onKeyDown}
      data-testid="star-rating-input"
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const index = i + 1;
        const filled = index <= Math.floor(display);
        const half = !filled && readonly && display - i >= 0.5;

        const StarIcon = half ? StarHalf : Star;
        return (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            disabled={readonly}
            aria-label={`${index} bintang`}
            className={cn('p-0.5', !readonly && 'cursor-pointer')}
            onMouseEnter={() => !readonly && setHover(index)}
            onMouseLeave={() => !readonly && setHover(null)}
            onClick={() => set(index)}
          >
            <StarIcon
              size={size}
              className={filled || half ? 'fill-accent text-accent' : 'text-muted-foreground'}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
