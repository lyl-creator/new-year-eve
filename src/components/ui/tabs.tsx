import * as React from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export const TabRoot = RadixTabs.Root;
export const TabPanel = RadixTabs.Content;

export function TabTrack({ className, ...props }: React.ComponentPropsWithoutRef<typeof RadixTabs.List>) {
  return (
    <RadixTabs.List
      className={cn(
        'inline-flex items-center gap-1 border-b border-[#E2D6C0]',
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
        'relative -mb-px inline-flex h-9 cursor-pointer items-center justify-center border-b-2 border-transparent px-3 text-xs font-medium text-[#7A6F68] transition-colors hover:text-[#231E26] focus-visible:outline-none data-[state=active]:border-[#D4433A] data-[state=active]:font-semibold data-[state=active]:text-[#231E26]',
        className
      )}
      {...props}
    />
  );
}
