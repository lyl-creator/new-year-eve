import { useState, type FormEvent } from 'react';
import { Heart, Send } from 'lucide-react';
import { getAvatarDataUrl } from '@/lib/avatars';
import { PRESET_WISHES, type WishItem } from '@/lib/features';
import { Button } from './ui/button';
import { DrawerPanel, ModalHead, ModalRoot } from './ui/dialog';
import { FieldTextarea } from './ui/input';
import { ToggleSwitch } from './ui/switch';

interface WishSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wishes: WishItem[];
  likedIds: Set<string>;
  danmakuEnabled: boolean;
  onToggleDanmaku: (enabled: boolean) => void;
  onSubmitWish: (text: string) => void;
  onToggleLike: (id: string) => void;
}

function formatTimeAgo(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  const h = Math.floor(diffMin / 60);
  return h < 24 ? `${h}小时前` : '更早';
}

export function WishSheet({
  open,
  onOpenChange,
  wishes,
  likedIds,
  danmakuEnabled,
  onToggleDanmaku,
  onSubmitWish,
  onToggleLike,
}: WishSheetProps) {
  const [text, setText] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmitWish(text);
    setText('');
  };

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <DrawerPanel className="gap-3.5">
        <ModalHead title="2027 祝福墙" />

        <div className="flex items-center justify-between border-b border-[#E4D9C5] pb-3 text-xs text-[#5A514D]">
          <div className="flex items-center gap-2.5">
            <ToggleSwitch checked={danmakuEnabled} onCheckedChange={onToggleDanmaku} />
            <span>夜空弹幕漂流</span>
          </div>
          <span className="tabular-nums text-[#8C8077]">共 {wishes.length} 条</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-b border-[#E4D9C5] pb-3.5">
          <FieldTextarea
            id="drawer-wish-input"
            maxLength={60}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="写下你的 2027 新年愿望，化作霄灯飞向夜空…"
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESET_WISHES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setText(p)}
                className="cursor-pointer rounded-sm border border-[#DDD0B8] bg-[#F2EADB] px-2 py-1 text-[11px] text-[#5A514D] transition hover:border-[#C6933E] hover:text-[#231E26]"
              >
                {p.length > 12 ? `${p.slice(0, 12)}…` : p}
              </button>
            ))}
          </div>
          <Button type="submit" variant="primary" className="mt-1 w-full font-medium">
            <Send className="h-3.5 w-3.5" />
            <span>寄出心愿并放飞霄灯</span>
          </Button>
        </form>

        <div id="wish-list" className="paper-scroll flex min-h-0 flex-1 flex-col divide-y divide-[#E6DCC8] overflow-y-auto pr-1">
          {wishes.map((w) => {
            const liked = likedIds.has(w.id);
            return (
              <div key={w.id} className="flex gap-3 py-3 first:pt-1">
                <div className="parchment-swatch flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#D9BE91]">
                  <img
                    src={getAvatarDataUrl(w.avatarId, 2)}
                    alt={w.nickname}
                    className="pixelated h-9 w-9 object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-[#8F6520]">
                      {w.nickname}
                    </span>
                    <span className="shrink-0 text-[10px] text-[#9E938B]">
                      {formatTimeAgo(w.ts || Date.now())}
                    </span>
                  </div>
                  <p className="break-words text-xs leading-relaxed text-[#2D262B]">
                    {w.text}
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleLike(w.id)}
                    className={`mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] transition tabular-nums ${
                      liked
                        ? 'bg-[#D4433A]/10 text-[#D4433A]'
                        : 'text-[#8C8077] hover:bg-[#EDE4D3] hover:text-[#231E26]'
                    }`}
                  >
                    <Heart className={`h-3 w-3 ${liked ? 'fill-current' : ''}`} />
                    <span>{w.likes || 0}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </DrawerPanel>
    </ModalRoot>
  );
}
