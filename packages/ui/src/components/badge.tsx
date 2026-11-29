import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-none border-2 border-ink px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-widest transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-saffron text-ink',
        accent: 'bg-indigo text-cream',
        secondary: 'bg-jade text-cream',
        outline: 'border-2 border-ink text-ink bg-transparent',
        success: 'bg-paper-2 text-ink',
        warning: 'bg-jade text-cream',
        destructive: 'bg-rose text-ink',
        category: 'bg-paper-2 text-ink border border-ink/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
