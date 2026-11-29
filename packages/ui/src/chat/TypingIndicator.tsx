import * as React from 'react';

import { cn } from '../lib/utils';

export interface TypingIndicatorProps {
  /** Name of the person typing; when provided show "{name} sedang mengetik…", else "Sedang mengetik…". */
  name?: string;
}

/**
 * Presentational typing indicator. Shows a subtle muted label plus three
 * staggered bouncing dots. All text in Bahasa Indonesia.
 */
export function TypingIndicator({ name }: TypingIndicatorProps) {
  const label = name ? `${name} sedang mengetik…` : 'Sedang mengetik…';

  return (
    <div
      className="flex items-center gap-2 px-1 py-1 text-xs text-muted-foreground"
      data-testid="typing-indicator"
    >
      <span>{label}</span>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        <span
          className={cn('h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce')}
          style={{ animationDelay: '0ms' }}
        />
        <span
          className={cn('h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce')}
          style={{ animationDelay: '150ms' }}
        />
        <span
          className={cn('h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce')}
          style={{ animationDelay: '300ms' }}
        />
      </span>
    </div>
  );
}
