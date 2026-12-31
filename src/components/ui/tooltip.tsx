import * as React from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';

export const TipProvider = RadixTooltip.Provider;

export function Tip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <RadixTooltip.Root delayDuration={220}>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          sideOffset={6}
          className="z-50 rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-100 shadow-lg"
        >
          {label}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
