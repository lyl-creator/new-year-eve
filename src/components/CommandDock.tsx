import { useState, type FormEvent } from 'react';
import { ChevronUp, Flame, Send } from 'lucide-react';
import {
  COLOR_THEMES,
  FIREWORK_STYLES,
  resolveFireworkColors,
} from '@/lib/fireworks';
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
      className="pointer-events-none fixed bottom-[max(10px,env(safe-area-inset-bottom))] left-1/2 z-20 flex w-[calc(100vw-20px)] max-w-3xl -translate-x-1/2 flex-col gap-2 sm:bottom-4 sm:flex-row sm:items-center sm:justify-between"
    >
      {/* Left: Lightweight translucent wish-lantern strip (no bulky chat prompt shell) */}
      <form
        onSubmit={handleSubmit}
        className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1 rounded-md border border-[#EADBBF]/18 bg-[#0F172B]/72 p-1 backdrop-blur-sm transition focus-within:border-[#E8C483]/50"
      >
        <input
          id="quick-wish-input"
          type="text"
          maxLength={40}
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          placeholder="写下心愿，回车放飞霄灯…"
          className="h-8 min-w-0 flex-1 bg-transparent px-2.5 text-[13px] text-[#FAF3E3] placeholder:text-[#B8B0A6]/65 outline-none select-text"
        />
        <button
          id="send-lantern-btn"
          type="submit"
          className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded px-2.5 text-xs font-medium text-[#F2CE84] transition hover:bg-white/10 hover:text-[#FFE7B0]"
        >
          <Send className="h-3.5 w-3.5" />
          <span>放霄灯</span>
        </button>
      </form>

      {/* Right: Distinct open game-HUD firework triggers */}
      <div className="pointer-events-auto flex items-center justify-between gap-1.5 sm:justify-end">
        <PopRoot>
          <PopTrigger asChild>
            <button
              id="firework-config-btn"
              type="button"
              className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#EADBBF]/20 bg-[#0F172B]/76 px-3 text-xs font-medium text-[#F5EFE2] backdrop-blur-sm transition hover:border-[#EADBBF]/38 hover:bg-[#17223D]/85"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/30"
                style={{
                  background: `linear-gradient(135deg, ${currentColors[0]}, ${currentColors[1] || currentColors[0]})`,
                }}
              />
              <span>{currentStyle.label}</span>
              <ChevronUp className="h-3.5 w-3.5 text-[#D5C9B4]" />
            </button>
          </PopTrigger>
          <PopPanel side="top" align="end" className="w-[min(300px,calc(100vw-24px))] p-3">
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#6F655E]">
              烟花款式
            </div>
            <div className="mb-3 grid grid-cols-2 gap-1.5">
              {FIREWORK_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectStyle(s.id)}
                  className={`cursor-pointer rounded-sm border px-2.5 py-1.5 text-left text-xs transition ${
                    s.id === selectedStyle
                      ? 'border-[#D4433A] bg-[#F5EBDC] font-semibold text-[#B8322A]'
                      : 'border-[#E0D4BF] bg-[#FFFDF8] text-[#4A413E] hover:border-[#C6933E] hover:text-[#231E26]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#6F655E]">
              烟花配色
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {COLOR_THEMES.map((t) => {
                const cols = resolveFireworkColors(t.id, avatarId);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-sm border px-2 py-1.5 text-[11px] transition ${
                      t.id === selectedTheme
                        ? 'border-[#D4433A] bg-[#F5EBDC] font-semibold text-[#B8322A]'
                        : 'border-[#E0D4BF] bg-[#FFFDF8] text-[#4A413E] hover:border-[#C6933E] hover:text-[#231E26]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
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
          <button
            id="fire-salvo-btn"
            type="button"
            onClick={onFireSalvo}
            className="flex h-10 cursor-pointer items-center justify-center rounded-md border border-[#EADBBF]/20 bg-[#0F172B]/76 px-3 text-xs font-medium tabular-nums text-[#F5EFE2] backdrop-blur-sm transition hover:border-[#EADBBF]/38 hover:bg-[#17223D]/85"
          >
            ×5
          </button>
          <button
            id="fire-one-btn"
            type="button"
            onClick={onFireOne}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-md bg-[#D4433A] px-4 text-xs font-semibold text-[#FFFDF8] shadow-[0_4px_16px_rgba(212,67,58,0.38)] transition hover:bg-[#C13930] active:bg-[#AA2E27]"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>放烟花</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
