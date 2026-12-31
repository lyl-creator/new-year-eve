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
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-white/15 bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 data-[state=checked]:border-[#F5EFE2]/40 data-[state=checked]:bg-[#D9A756]',
        className
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="pointer-events-none block h-3.5 w-3.5 translate-x-0.5 rounded-full bg-zinc-200 shadow-sm transition-transform data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-zinc-950" />
    </RadixSwitch.Root>
  );
}
