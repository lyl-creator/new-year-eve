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
      className="fixed z-30 w-[252px] rounded-xl border border-white/12 bg-zinc-950/92 p-3 shadow-2xl backdrop-blur-md"
    >
      <div className="mb-2 flex items-center gap-2.5">
        <div
          className="flex h-12 w-11 shrink-0 items-end justify-center rounded-md border border-white/10 pb-0.5"
          style={{ backgroundColor: avatar.studioTint }}
        >
          <img
            src={getChibiDataUrl(avatar.id, 2)}
            alt={avatar.name}
            className="pixelated h-10 w-auto object-contain"
          />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-zinc-100">
            {character.isSelf ? `${character.nickname}（我）` : character.nickname}
          </div>
          <div className="truncate text-[11px] text-[#D9A756]">
            {avatar.gameLabel} · {avatar.name}
          </div>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-zinc-300">
        {character.wish || avatar.greeting}
      </p>
    </div>
  );
}
