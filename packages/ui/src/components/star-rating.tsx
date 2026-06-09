'use client';

import * as React from 'react';

import { cn } from '../lib/utils';

export interface StarRatingProps {
  /** Current rating value 0–5 (supports halves in readonly mode). */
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
 * Star rating input (T22).
 * Interactive: hover to preview, click to set, arrow keys to adjust.
 * Read-only: filled/empty stars with half-star support.
 * Gold fill uses inline style as a guaranteed fallback.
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
  const interactive = !readonly && !!onChange;

  function handleClick(index: number) {
    if (interactive) onChange!(index);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!interactive) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange!(Math.min(5, Math.floor(value) + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange!(Math.max(0, Math.floor(value) - 1));
    }
  }

  const GOLD = '#F2A23C';
  const EMPTY_STROKE = '#C4A98A';

  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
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
        // half-star only for readonly display
        const half = !filled && readonly && display - i >= 0.5;
        
        const strokeColor = filled || half ? GOLD : EMPTY_STROKE;
        const fillColor = filled ? GOLD : 'transparent';

        return (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            disabled={readonly}
            aria-label={`${index} bintang`}
            style={{ background: 'none', border: 'none', padding: '2px', lineHeight: 0 }}
            className={cn('rounded focus:outline-none', interactive && 'cursor-pointer hover:scale-110 transition-transform')}
            onMouseEnter={() => interactive && setHover(index)}
            onMouseLeave={() => interactive && setHover(null)}
            onClick={() => handleClick(index)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width={size}
              height={size}
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ pointerEvents: 'none', display: 'block' }}
            >
              {half ? (
                // Half star: clip left half filled, right half empty outline
                <>
                  <defs>
                    <clipPath id={`half-${i}`}>
                      <rect x="0" y="0" width="12" height="24" />
                    </clipPath>
                  </defs>
                  {/* Background empty star */}
                  <polygon
                    points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
                    fill="transparent"
                    stroke={EMPTY_STROKE}
                  />
                  {/* Foreground half-filled star */}
                  <polygon
                    points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
                    fill={GOLD}
                    stroke={GOLD}
                    clipPath={`url(#half-${i})`}
                  />
                </>
              ) : (
                <polygon 
                  points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" 
                  fill={fillColor}
                  stroke={strokeColor}
                />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
