import * as React from 'react';

import { cn } from '../lib/utils';

export interface AvatarProps {
  src?: string | null;
  /** Full name — used for alt text and initials fallback. */
  name: string;
  size?: number;
  className?: string;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({ src, name, size = 40, className }: AvatarProps) {
  const [errored, setErrored] = React.useState(false);
  const dimension = { width: size, height: size };

  if (src && !errored) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`avatar ${name}`}
        style={dimension}
        onError={() => setErrored(true)}
        className={cn('rounded-full object-cover', className)}
      />
    );
  }

  return (
    <div
      style={dimension}
      aria-label={`avatar ${name}`}
      className={cn(
        'flex items-center justify-center rounded-full bg-primary-100 text-sm font-medium text-primary-800',
        className
      )}
    >
      {initials(name) || '?'}
    </div>
  );
}
