import * as React from 'react';

import { cn } from '../lib/utils';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Multi-line text input styled to match the Input primitive. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[100px] w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-mid focus-visible:translate-x-1 focus-visible:translate-y-1 focus-visible:shadow-none',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';
