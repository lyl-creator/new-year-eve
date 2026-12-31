import { useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { AVATARS, GAMES, getAvatarById, getChibiDataUrl, type GameId } from '@/lib/avatars';
import { RANDOM_NICKNAMES } from '@/lib/features';
import type { UserProfile } from '@/lib/realtime';
import { Tag } from './ui/badge';
import { Button } from './ui/button';
import { ModalHead, ModalPanel, ModalRoot } from './ui/dialog';
import { FieldInput, FieldTextarea } from './ui/input';
import { TabItem, TabPanel, TabRoot, TabTrack } from './ui/tabs';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  hasSavedProfile: boolean;
  onSave: (next: { avatarId: string; nickname: string; wish: string }) => void;
}

export function ProfileDialog({
  open,
  onOpenChange,
  profile,
  hasSavedProfile,
  onSave,
}: ProfileDialogProps) {
  const [gameTab, setGameTab] = useState<GameId>(getAvatarById(profile.avatarId).game);
  const [draftAvatarId, setDraftAvatarId] = useState(profile.avatarId);
  const [nickname, setNickname] = useState(profile.nickname);
  const [wish, setWish] = useState(profile.wish);

  useEffect(() => {
    if (open) {
      const av = getAvatarById(profile.avatarId);
      setGameTab(av.game);
      setDraftAvatarId(av.id);
      setNickname(profile.nickname);
      setWish(profile.wish);
    }
  }, [open, profile]);

  const active = getAvatarById(draftAvatarId);

  const handleSelectAvatar = (id: string) => {
    const nextAv = getAvatarById(id);
    setDraftAvatarId(id);
    if (!wish.trim() || AVATARS.some((a) => a.greeting === wish.trim())) {
      setWish(nextAv.greeting);
    }
  };

  const handleSave = () => {
    onSave({
      avatarId: active.id,
      nickname: nickname.trim() || active.name,
      wish: wish.trim() || active.greeting,
    });
  };

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalPanel className="max-h-[92dvh] max-w-4xl p-4 sm:p-6">
        <ModalHead
          title="选择你的跨年角色"
          description="共 36 款 20×24 拼像素小人（每款游戏 12 位），选定后出现在湖畔长廊同屏跨年。"
        />

        {/* Mobile-first compact preview strip (shown only below md) */}
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/8 bg-zinc-900/65 p-2.5 md:hidden">
          <div
            className="relative flex h-16 w-14 shrink-0 items-end justify-center rounded-lg border border-white/10 pb-1"
            style={{ backgroundColor: active.studioTint }}
          >
            <img
              src={getChibiDataUrl(active.id, 3)}
              alt={active.name}
              className="pixelated h-14 w-auto object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-zinc-50">{active.name}</span>
              <Tag tone="brass" className="px-1.5 py-0 text-[10px]">
                {active.title}
              </Tag>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-400">
              “{active.greeting}”
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.4fr_0.95fr] md:gap-5">
          {/* Left: Game tabs + 12-character 20x24 full-body chibi roster */}
          <TabRoot value={gameTab} onValueChange={(v) => setGameTab(v as GameId)}>
            <TabTrack className="mb-2.5 grid w-full grid-cols-3">
              {GAMES.map((g) => (
                <TabItem key={g.id} value={g.id} className="gap-1">
                  <span>{g.short}</span>
                  <span className="text-[10px] text-zinc-500">12</span>
                </TabItem>
              ))}
            </TabTrack>

            {GAMES.map((g) => (
              <TabPanel key={g.id} value={g.id} className="focus:outline-none">
                <div className="dark-scroll grid max-h-[34dvh] grid-cols-4 gap-1.5 overflow-y-auto pr-0.5 md:max-h-[420px] md:gap-2">
                  {AVATARS.filter((a) => a.game === g.id).map((a) => {
                    const selected = a.id === draftAvatarId;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => handleSelectAvatar(a.id)}
                        className={`group flex cursor-pointer flex-col items-center rounded-lg border px-1 pb-1.5 pt-2 transition sm:px-1.5 sm:pb-2 sm:pt-2.5 ${
                          selected
                            ? 'border-[#F5EFE2] bg-zinc-800/90'
                            : 'border-white/8 bg-zinc-900/55 hover:border-white/22 hover:bg-zinc-900/90'
                        }`}
                      >
                        <div className="relative flex h-12 w-full items-end justify-center sm:h-[66px]">
                          <div className="absolute bottom-0.5 h-1.5 w-7 rounded-full bg-black/45" />
                          <img
                            src={getChibiDataUrl(a.id, 3)}
                            alt={a.name}
                            className="pixelated relative h-12 w-auto object-contain transition-transform group-hover:-translate-y-0.5 sm:h-[62px]"
                          />
                        </div>
                        <span
                          className={`mt-1 w-full truncate text-center text-[11px] font-medium ${
                            selected ? 'text-[#F5EFE2]' : 'text-zinc-300'
                          }`}
                        >
                          {a.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </TabPanel>
            ))}
          </TabRoot>

          {/* Right: Desktop studio preview + shared Nickname & Wish form */}
          <div className="flex flex-col gap-3 rounded-xl border border-white/8 bg-zinc-900/55 p-3.5 sm:p-4">
            <div className="hidden items-center gap-3.5 md:flex">
              <div
                className="relative flex h-28 w-24 shrink-0 items-end justify-center rounded-lg border border-white/10 pb-2"
                style={{ backgroundColor: active.studioTint }}
              >
                <div className="absolute bottom-2 h-2 w-12 rounded-full bg-black/45" />
                <img
                  src={getChibiDataUrl(active.id, 4)}
                  alt={active.name}
                  className="pixelated animate-doll-bob relative h-[96px] w-auto object-contain"
                />
              </div>

              <div className="min-w-0">
                <Tag tone="brass" className="mb-1.5">
                  {active.gameLabel}
                </Tag>
                <h3 className="truncate text-xl font-semibold text-zinc-50">
                  {active.name}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">{active.title}</p>
              </div>
            </div>

            <p className="hidden rounded-lg bg-zinc-950/60 px-3 py-2 text-xs leading-relaxed text-zinc-300 md:block">
              “{active.greeting}”
            </p>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="nickname-input" className="text-xs font-medium text-zinc-300">
                  昵称
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setNickname(RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)])
                  }
                  className="flex cursor-pointer items-center gap-1 text-[11px] text-zinc-400 transition hover:text-[#F5EFE2]"
                >
                  <Shuffle className="h-3 w-3" />
                  <span>随机</span>
                </button>
              </div>
              <FieldInput
                id="nickname-input"
                maxLength={14}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="输入昵称（最多 14 字）"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="profile-wish-input" className="text-xs font-medium text-zinc-300">
                2027 心愿签名
              </label>
              <FieldTextarea
                id="profile-wish-input"
                maxLength={60}
                rows={2}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                placeholder="写下一句跨年寄语（点击你的小人时展示）"
                className="min-h-[52px] md:min-h-[68px]"
              />
            </div>

            <Button
              id="save-profile-btn"
              type="button"
              variant="primary"
              size="lg"
              onClick={handleSave}
              className="mt-0.5 w-full font-semibold"
            >
              {hasSavedProfile ? '保存并回到广场' : '进入跨年广场'}
            </Button>
          </div>
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
