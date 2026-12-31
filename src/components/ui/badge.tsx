import * as React from 'react';
import { cn } from '@/lib/utils';

export function Tag({
  className,
  tone = 'neutral',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'brass' | 'vermilion' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide',
        tone === 'neutral' && 'border border-white/10 bg-zinc-900 text-zinc-300',
        tone === 'brass' && 'border border-[#D9A756]/30 bg-[#D9A756]/12 text-[#E8C483]',
        tone === 'vermilion' && 'bg-[#D8493D] text-[#FAF3E3]',
        className
      )}
      {...props}
    />
  );
}
