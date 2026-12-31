import * as React from 'react';
import * as RadixPopover from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';

export const PopRoot = RadixPopover.Root;
export const PopTrigger = RadixPopover.Trigger;

export function PopPanel({
  className,
  align = 'center',
  sideOffset = 8,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 rounded-md border border-[#D8CBB3] bg-[#FAF5EB] p-3 text-[#231E26] shadow-[0_16px_42px_rgba(4,8,20,0.48)] focus:outline-none',
          className
        )}
        {...props}
      />
    </RadixPopover.Portal>
  );
}
