import { getAvatarById, getChibiDataUrl } from '@/lib/avatars';
import type { PeerState } from '@/lib/realtime';

interface PeerPopoverProps {
  character: PeerState;
  x: number;
  y: number;
}

export function PeerPopover({ character, x, y }: PeerPopoverProps) {
  const avatar = getAvatarById(character.avatarId);
  const left = Math.max(12, Math.min(window.innerWidth - 264, x - 126));
  const top = Math.max(76, Math.min(window.innerHeight - 230, y - 134));

  return (
    <div
      style={{ left, top }}
      className="fixed z-30 w-[252px] rounded-md border border-[#D8CBB3] border-t-2 border-t-[#D4433A] bg-[#FAF5EB] p-3 text-[#231E26] shadow-[0_14px_34px_rgba(4,8,20,0.48)]"
    >
      <div className="mb-2 flex items-center gap-2.5">
        <div className="parchment-swatch flex h-12 w-11 shrink-0 items-end justify-center rounded border border-[#D9BE91] pb-0.5">
          <img
            src={getChibiDataUrl(avatar.id, 2)}
            alt={avatar.name}
            className="pixelated h-10 w-auto object-contain"
          />
        </div>
        <div className="min-w-0">
          <div className="truncate font-serif text-sm font-semibold text-[#231E26]">
            {character.isSelf ? `${character.nickname}（我）` : character.nickname}
          </div>
          <div className="truncate text-[11px] font-medium text-[#8F6520]">
            {avatar.gameLabel} · {avatar.name}
          </div>
        </div>
      </div>
      <p className="border-t border-[#E6DAC4] pt-2 text-xs leading-relaxed text-[#4A413E]">
        {character.wish || avatar.greeting}
      </p>
    </div>
  );
}
