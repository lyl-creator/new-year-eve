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
        'inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide',
        tone === 'neutral' && 'border border-[#DDD0B8] bg-[#F2EADB] text-[#5B524C]',
        tone === 'brass' && 'border border-[#C6933E]/40 bg-[#C6933E]/12 text-[#8F6520]',
        tone === 'vermilion' && 'bg-[#D4433A] text-[#FFFDF8]',
        className
      )}
      {...props}
    />
  );
}
