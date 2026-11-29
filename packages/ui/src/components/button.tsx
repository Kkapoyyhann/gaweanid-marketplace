import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-none text-xs font-bold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:pointer-events-none disabled:opacity-50 border-2 border-ink',
  {
    variants: {
      variant: {
        default: 'bg-terracotta text-cream shadow-mid hover:shadow-none hover:translate-y-1 hover:translate-x-1 active:shadow-none active:translate-y-1 active:translate-x-1',
        accent: 'bg-saffron text-ink shadow-mid hover:shadow-none hover:translate-y-1 hover:translate-x-1 active:shadow-none active:translate-y-1 active:translate-x-1',
        outline: 'bg-paper text-ink shadow-mid hover:bg-paper-2 hover:shadow-none hover:translate-y-1 hover:translate-x-1 active:shadow-none active:translate-y-1 active:translate-x-1',
        ghost: 'border-transparent bg-transparent hover:bg-paper-2 shadow-none',
        destructive: 'bg-rose text-ink shadow-mid hover:shadow-none hover:translate-y-1 hover:translate-x-1 active:shadow-none active:translate-y-1 active:translate-x-1',
        link: 'border-transparent text-terracotta underline-offset-4 hover:underline shadow-none bg-transparent',
      },
      size: {
        default: 'h-11 px-6 py-2',
        sm: 'h-9 px-4',
        lg: 'h-14 px-10 text-sm',
        icon: 'h-11 w-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';

export { buttonVariants };
