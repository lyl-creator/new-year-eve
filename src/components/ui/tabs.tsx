import * as React from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export const TabRoot = RadixTabs.Root;
export const TabPanel = RadixTabs.Content;

export function TabTrack({ className, ...props }: React.ComponentPropsWithoutRef<typeof RadixTabs.List>) {
  return (
    <RadixTabs.List
      className={cn(
        'inline-flex h-9 items-center gap-1 rounded-lg border border-white/8 bg-zinc-900/90 p-1 text-zinc-400',
        className
      )}
      {...props}
    />
  );
}

export function TabItem({ className, ...props }: React.ComponentPropsWithoutRef<typeof RadixTabs.Trigger>) {
  return (
    <RadixTabs.Trigger
      className={cn(
        'inline-flex h-7 cursor-pointer items-center justify-center rounded-md px-3.5 text-xs font-medium transition-colors hover:text-zinc-200 focus-visible:outline-none data-[state=active]:bg-zinc-800 data-[state=active]:text-[#F5EFE2] data-[state=active]:shadow-sm',
        className
      )}
      {...props}
    />
  );
}
