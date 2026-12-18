import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985] cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--brand)] text-[var(--brand-ink)] hover:bg-[var(--brand-dark)] shadow-xs',
        secondary:
          'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)] hover:bg-[var(--surface-soft)] hover:border-[var(--brand)]/40',
        honey: 'bg-[var(--honey)] text-[var(--honey-ink)] hover:brightness-95 shadow-xs',
        accent: 'bg-[var(--terra)] text-white hover:brightness-95',
        ghost: 'text-[var(--ink)] hover:bg-[var(--surface-soft)]',
        danger: 'bg-[#B42318] text-white hover:bg-[#912018]',
        dangerOutline:
          'bg-[var(--surface)] text-[#D92D20] border border-[#F0C4BF] dark:border-[#6B2620] hover:bg-[#FEF3F2] dark:hover:bg-[#3A1714]',
      },
      size: {
        sm: 'h-9 px-3.5 text-[13px]',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-[14.5px]',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
);
Button.displayName = 'Button';

export { buttonVariants };
