import { Flame, RefreshCw } from 'lucide-react';
import { getAvatarById, getChibiDataUrl } from '@/lib/avatars';
import type { FortuneSlip } from '@/lib/features';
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
        <ModalHead title="2027 新年开运签" />

        {fortune && companion && (
          <div
            key={shakeKey}
            className="animate-slip-shake mb-4 rounded-sm border border-[#D4433A]/55 bg-[#FFFDF7] p-1.5"
          >
            <div className="flex flex-col items-center border border-[#D4433A]/30 px-5 py-6 text-center">
              {/* Vermilion chop seal stamp */}
              <div className="mb-3 rounded-sm border-2 border-[#D4433A] px-3 py-0.5 font-serif text-xs font-bold tracking-[0.26em] text-[#D4433A]">
                {fortune.rank}
              </div>

              <h3 className="mb-3 font-serif text-2xl font-semibold tracking-[0.16em] text-[#231E26]">
                {fortune.title}
              </h3>

              <p className="mb-5 whitespace-pre-line font-serif text-sm leading-8 tracking-[0.08em] text-[#3F3633]">
                {fortune.verse.join('\n')}
              </p>

              <div className="flex w-full items-center justify-between gap-3 border-t border-[#E6DAC4] pt-3.5 text-left">
                <div className="min-w-0 flex-1 space-y-1 text-xs">
                  <div className="text-[#6F655E]">
                    运势：<span className="font-medium text-[#8F6520]">{fortune.luck}</span>
                  </div>
                  <div className="text-[#6F655E]">
                    烟花：<span className="font-medium text-[#231E26]">{fortune.luckyStyleLabel}</span>
                  </div>
                  <div className="text-[#6F655E]">
                    同伴：<span className="font-medium text-[#231E26]">{companion.name}</span>
                  </div>
                </div>
                <div className="parchment-swatch flex h-16 w-14 shrink-0 items-end justify-center rounded-md border border-[#D9BE91] pb-0.5">
                  <img
                    src={getChibiDataUrl(companion.id, 2)}
                    alt={companion.name}
                    className="pixelated h-14 w-auto object-contain"
                  />
                </div>
              </div>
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
