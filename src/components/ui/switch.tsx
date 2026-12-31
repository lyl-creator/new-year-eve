import * as React from 'react';
import * as RadixSwitch from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export function ToggleSwitch({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-[#CBBBA0] bg-[#E3D8C4] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6933E]/50 data-[state=checked]:border-[#B8352D] data-[state=checked]:bg-[#D4433A]',
        className
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="pointer-events-none block h-3.5 w-3.5 translate-x-0.5 rounded-full bg-[#FFFDF8] shadow-sm transition-transform data-[state=checked]:translate-x-[18px]" />
    </RadixSwitch.Root>
  );
}
