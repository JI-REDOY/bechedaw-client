import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E5A46] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#0E5A46] text-white hover:bg-[#094032] shadow-xs',
        secondary:
          'bg-white text-[#141917] border border-[#E4DFD4] hover:bg-[#EFECE5] hover:border-[#D5CFC2]',
        accent: 'bg-[#C85A28] text-white hover:bg-[#AD4B1F]',
        ghost: 'text-[#141917] hover:bg-[#EFECE5]',
        danger: 'bg-[#B42318] text-white hover:bg-[#912018]',
        dangerOutline: 'bg-white text-[#B42318] border border-[#F0C4BF] hover:bg-[#FEF3F2]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-[15px]',
        icon: 'h-10 w-10',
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
