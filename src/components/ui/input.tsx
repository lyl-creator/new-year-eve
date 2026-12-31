import * as React from 'react';
import { cn } from '@/lib/utils';

export const FieldInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-md border border-[#D8CBB3] bg-[#FFFDF8] px-3 text-sm text-[#231E26] placeholder:text-[#9E938B] outline-none transition-colors focus:border-[#C6933E] selection:bg-[#E7CFA3] selection:text-[#231E26] select-text',
        className
      )}
      {...props}
    />
  )
);
FieldInput.displayName = 'FieldInput';

export const FieldTextarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[68px] w-full resize-none rounded-md border border-[#D8CBB3] bg-[#FFFDF8] px-3 py-2 text-sm leading-relaxed text-[#231E26] placeholder:text-[#9E938B] outline-none transition-colors focus:border-[#C6933E] selection:bg-[#E7CFA3] selection:text-[#231E26] select-text',
        className
      )}
      {...props}
    />
  )
);
FieldTextarea.displayName = 'FieldTextarea';
