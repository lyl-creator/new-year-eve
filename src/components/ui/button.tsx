import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6933E]/50 disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary: 'bg-[#D4433A] text-[#FFFDF8] hover:bg-[#BE362E] active:bg-[#AA2E27]',
        secondary: 'border border-[#D5C9B4] bg-[#F2EADB] text-[#231E26] hover:bg-[#E7DCC7]',
        festive: 'bg-[#C6933E] text-[#FFFDF8] hover:bg-[#B28132]',
        ghost: 'text-[#5A514D] hover:bg-[#EDE4D3] hover:text-[#231E26]',
        outline: 'border border-[#D5C9B4] bg-transparent text-[#231E26] hover:bg-[#F2EADB]',
        hud: 'border border-[#EADBBF]/20 bg-[#0F172B]/76 text-[#F5EFE2] backdrop-blur-sm hover:border-[#EADBBF]/38 hover:bg-[#17223D]/85',
      },
      size: {
        default: 'h-9 px-3.5',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-10 px-5',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
