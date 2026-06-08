import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-none text-xs font-bold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:pointer-events-none disabled:opacity-50 border-2 border-ink',
  {
    variants: {
      variant: {
        default: 'bg-terracotta text-cream shadow-mid hover:shadow-thin hover:translate-y-[2px] hover:translate-x-[2px]',
        accent: 'bg-saffron text-ink shadow-mid hover:shadow-thin hover:translate-y-[2px] hover:translate-x-[2px]',
        outline: 'bg-transparent text-ink shadow-thin hover:bg-paper-2 hover:shadow-mid hover:-translate-y-[2px]',
        ghost: 'border-transparent bg-transparent hover:bg-paper-2 shadow-none',
        destructive: 'bg-rose text-ink shadow-mid hover:shadow-thin hover:translate-y-[2px] hover:translate-x-[2px]',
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
