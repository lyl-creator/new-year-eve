import { useState, type FormEvent } from 'react';
import { ChevronUp, Flame, Send } from 'lucide-react';
import {
  COLOR_THEMES,
  FIREWORK_STYLES,
  resolveFireworkColors,
} from '@/lib/fireworks';
import { Button } from './ui/button';
import { PopPanel, PopRoot, PopTrigger } from './ui/popover';

interface CommandDockProps {
  selectedStyle: string;
  selectedTheme: string;
  avatarId: string;
  onSelectStyle: (style: string) => void;
  onSelectTheme: (theme: string) => void;
  onFireOne: () => void;
  onFireSalvo: () => void;
  onSubmitWish: (text: string) => void;
}

export function CommandDock({
  selectedStyle,
  selectedTheme,
  avatarId,
  onSelectStyle,
  onSelectTheme,
  onFireOne,
  onFireSalvo,
  onSubmitWish,
}: CommandDockProps) {
  const [wishText, setWishText] = useState('');
  const currentStyle = FIREWORK_STYLES.find((s) => s.id === selectedStyle) || FIREWORK_STYLES[0];
  const currentColors = resolveFireworkColors(selectedTheme, avatarId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!wishText.trim()) return;
    onSubmitWish(wishText);
    setWishText('');
  };

  return (
    <footer
      id="command-dock"
      className="fixed bottom-[max(10px,env(safe-area-inset-bottom))] left-1/2 z-20 w-[calc(100vw-20px)] max-w-3xl -translate-x-1/2 rounded-xl border border-white/10 bg-zinc-950/84 p-1.5 shadow-2xl backdrop-blur-md sm:bottom-4"
    >
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
        {/* Wish input row */}
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-1.5">
          <input
            id="quick-wish-input"
            type="text"
            maxLength={40}
            value={wishText}
            onChange={(e) => setWishText(e.target.value)}
            placeholder="写下 2027 新年心愿，回车放飞霄灯…"
            className="h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-zinc-900/80 px-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-white/20 focus:bg-zinc-900 select-text"
          />
          <Button
            id="send-lantern-btn"
            type="submit"
            variant="ghost"
            size="sm"
            className="h-9 shrink-0 px-2.5 text-xs text-zinc-300 hover:text-[#F5EFE2]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>放灯</span>
          </Button>
        </form>

        <div className="hidden h-5 w-px bg-white/10 sm:block" />

        {/* Firework controls row */}
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <PopRoot>
            <PopTrigger asChild>
              <button
                id="firework-config-btn"
                type="button"
                className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/80 px-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/22 hover:bg-zinc-800/80"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                  style={{
                    background: `linear-gradient(135deg, ${currentColors[0]}, ${currentColors[1] || currentColors[0]})`,
                  }}
                />
                <span>{currentStyle.label}</span>
                <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
              </button>
            </PopTrigger>
            <PopPanel side="top" align="end" className="w-[min(300px,calc(100vw-24px))] p-3">
              <div className="mb-2 text-[11px] font-medium text-zinc-400">烟花款式</div>
              <div className="mb-3 grid grid-cols-2 gap-1.5">
                {FIREWORK_STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectStyle(s.id)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-left text-xs transition ${
                      s.id === selectedStyle
                        ? 'border-[#F5EFE2]/45 bg-zinc-800 font-medium text-[#F5EFE2]'
                        : 'border-white/8 bg-zinc-900/60 text-zinc-400 hover:border-white/18 hover:text-zinc-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="mb-2 text-[11px] font-medium text-zinc-400">烟花配色</div>
              <div className="grid grid-cols-3 gap-1.5">
                {COLOR_THEMES.map((t) => {
                  const cols = resolveFireworkColors(t.id, avatarId);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTheme(t.id)}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] transition ${
                        t.id === selectedTheme
                          ? 'border-[#F5EFE2]/45 bg-zinc-800 text-[#F5EFE2]'
                          : 'border-white/8 bg-zinc-900/60 text-zinc-400 hover:border-white/18 hover:text-zinc-200'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
                        style={{
                          background: `linear-gradient(135deg, ${cols[0]}, ${cols[1] || cols[0]})`,
                        }}
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </PopPanel>
          </PopRoot>

          <div className="flex items-center gap-1.5">
            <Button
              id="fire-salvo-btn"
              type="button"
              variant="secondary"
              size="default"
              onClick={onFireSalvo}
              className="h-9 px-2.5 text-xs tabular-nums"
            >
              ×5
            </Button>
            <Button
              id="fire-one-btn"
              type="button"
              variant="primary"
              size="default"
              onClick={onFireOne}
              className="h-9 px-4 text-xs font-semibold"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>燃放</span>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
