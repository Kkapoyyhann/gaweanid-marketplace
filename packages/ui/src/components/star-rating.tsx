'use client';

import * as React from 'react';
import { Star, StarHalf } from 'lucide-react';

import { cn } from '../lib/utils';

export interface StarRatingProps {
  /** Current rating value 0-5. In readonly mode supports halves (e.g. 4.5). */
  value: number;
  /** Called with the new integer rating (1-5) when the user picks one. */
  onChange?: (value: number) => void;
  /** Pixel size of each star. */
  size?: number;
  /** Read-only display (no interaction, supports half stars). */
  readonly?: boolean;
  className?: string;
  /** Accessible label for the rating control. */
  'aria-label'?: string;
}

const STAR_POSITIONS = [1, 2, 3, 4, 5] as const;

/**
 * Star rating component (T22).
 *  - readonly: filled/empty stars with half-star support (display only).
 *  - interactive: hover to preview, click to set, ArrowLeft/Right + Home/End
 *    keyboard navigation. Exposes `aria-valuenow` for assistive tech + QA.
 *
 * Accent orange (#F97316 via `text-accent`) for filled stars.
 */
export function StarRating({
  value,
  onChange,
  size = 24,
  readonly = false,
  className,
  ...props
}: StarRatingProps) {
  const [hover, setHover] = React.useState<number | null>(null);

  // ── Read-only display (supports half stars) ──────────────────
  if (readonly || !onChange) {
    const clamped = Math.max(0, Math.min(5, value));
    const full = Math.floor(clamped);
    const hasHalf = clamped - full >= 0.5;

    return (
      <div
        className={cn('inline-flex items-center gap-0.5', className)}
        role="img"
        aria-label={props['aria-label'] ?? `${clamped} dari 5 bintang`}
        data-testid="star-rating"
      >
        {STAR_POSITIONS.map((pos) => {
          if (pos <= full) {
            return (
              <Star
                key={pos}
                size={size}
                className="fill-accent text-accent"
                aria-hidden="true"
              />
            );
          }
          if (pos === full + 1 && hasHalf) {
            return (
              <StarHalf
                key={pos}
                size={size}
                className="fill-accent text-accent"
                aria-hidden="true"
              />
            );
          }
          return (
            <Star key={pos} size={size} className="text-muted-foreground" aria-hidden="true" />
          );
        })}
      </div>
    );
  }

  // ── Interactive input ────────────────────────────────────────
  const display = hover ?? value;

  const setValue = (next: number) => {
    const clamped = Math.max(1, Math.min(5, next));
    onChange(clamped);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        setValue((value || 0) + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        setValue((value || 0) - 1);
        break;
      case 'Home':
        e.preventDefault();
        setValue(1);
        break;
      case 'End':
        e.preventDefault();
        setValue(5);
        break;
      default:
        break;
    }
  };

  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
      role="slider"
      tabIndex={0}
      aria-label={props['aria-label'] ?? 'Beri rating bintang'}
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={value}
      data-testid="star-rating-input"
      onKeyDown={handleKeyDown}
      onMouseLeave={() => setHover(null)}
    >
      {STAR_POSITIONS.map((pos) => (
        <button
          key={pos}
          type="button"
          tabIndex={-1}
          aria-label={`${pos} bintang`}
          data-testid={`star-${pos}`}
          className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none"
          onMouseEnter={() => setHover(pos)}
          onClick={() => setValue(pos)}
        >
          <Star
            size={size}
            className={cn(
              pos <= display ? 'fill-accent text-accent' : 'text-muted-foreground'
            )}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
