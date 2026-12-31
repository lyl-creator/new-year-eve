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
      <DrawerPanel className="gap-4">
        <ModalHead
          title="2027 祝福墙"
          description="每条心愿都会化作宵灯升向夜空，并实时分享给同房间同伴。"
        />

        <div className="flex items-center justify-between rounded-lg border border-white/8 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <ToggleSwitch checked={danmakuEnabled} onCheckedChange={onToggleDanmaku} />
            <span>夜空弹幕漂流</span>
          </div>
          <span className="tabular-nums text-zinc-400">共 {wishes.length} 条</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <FieldTextarea
            id="drawer-wish-input"
            maxLength={60}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="写下你的 2027 新年愿望…"
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESET_WISHES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setText(p)}
                className="cursor-pointer rounded-md border border-white/8 bg-zinc-900/70 px-2 py-1 text-[11px] text-zinc-400 transition hover:border-white/20 hover:text-zinc-200"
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

        <div id="wish-list" className="dark-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {wishes.map((w) => {
            const liked = likedIds.has(w.id);
            return (
              <div
                key={w.id}
                className="flex gap-3 rounded-lg border border-white/8 bg-zinc-900/50 p-3"
              >
                <img
                  src={getAvatarDataUrl(w.avatarId, 3)}
                  alt={w.nickname}
                  className="pixelated h-9 w-9 shrink-0 rounded-md border border-white/10"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-[#E8C483]">
                      {w.nickname}
                    </span>
                    <span className="shrink-0 text-[10px] text-zinc-500">
                      {formatTimeAgo(w.ts || Date.now())}
                    </span>
                  </div>
                  <p className="break-words text-xs leading-relaxed text-zinc-200">
                    {w.text}
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleLike(w.id)}
                    className={`mt-2 inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] transition tabular-nums ${
                      liked
                        ? 'border-[#D9A756]/40 bg-[#D9A756]/12 text-[#E8C483]'
                        : 'border-white/8 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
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
