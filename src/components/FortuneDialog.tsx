import { Flame, RefreshCw } from 'lucide-react';
import { getAvatarById, getChibiDataUrl } from '@/lib/avatars';
import type { FortuneSlip } from '@/lib/features';
import { Tag } from './ui/badge';
import { Button } from './ui/button';
import { ModalHead, ModalPanel, ModalRoot } from './ui/dialog';

interface FortuneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fortune: FortuneSlip | null;
  shakeKey: number;
  onRedraw: () => void;
  onFireLucky: () => void;
}

export function FortuneDialog({
  open,
  onOpenChange,
  fortune,
  shakeKey,
  onRedraw,
  onFireLucky,
}: FortuneDialogProps) {
  const companion = fortune ? getAvatarById(fortune.companionId) : null;

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalPanel className="max-w-sm">
        <ModalHead title="2027 新年开运签" description="测测你的开年欧气与幸运星火。" />

        {fortune && companion && (
          <div
            key={shakeKey}
            className="animate-slip-shake mb-4 flex flex-col items-center rounded-xl border border-[#D9A756]/28 bg-zinc-900/75 px-5 py-6 text-center"
          >
            <Tag tone="vermilion" className="mb-3 px-3 py-1 text-xs font-semibold tracking-[0.22em]">
              {fortune.rank}
            </Tag>
            <h3 className="mb-3 font-serif text-2xl font-semibold tracking-[0.14em] text-[#F5EFE2]">
              {fortune.title}
            </h3>
            <p className="mb-5 whitespace-pre-line font-serif text-sm leading-8 tracking-[0.08em] text-zinc-200">
              {fortune.verse.join('\n')}
            </p>

            <div className="flex w-full items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-left">
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <div className="text-zinc-400">
                  运势：<span className="font-medium text-[#E8C483]">{fortune.luck}</span>
                </div>
                <div className="text-zinc-400">
                  烟花：<span className="font-medium text-zinc-200">{fortune.luckyStyleLabel}</span>
                </div>
                <div className="text-zinc-400">
                  同伴：<span className="font-medium text-zinc-200">{companion.name}</span>
                </div>
              </div>
              <img
                src={getChibiDataUrl(companion.id, 3)}
                alt={companion.name}
                className="pixelated h-14 w-auto shrink-0 object-contain"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button id="redraw-fortune-btn" type="button" variant="secondary" onClick={onRedraw} className="flex-1">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>再抽一签</span>
          </Button>
          <Button id="fire-fortune-btn" type="button" variant="primary" onClick={onFireLucky} className="flex-1 font-semibold">
            <Flame className="h-3.5 w-3.5" />
            <span>燃放开运烟花</span>
          </Button>
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
