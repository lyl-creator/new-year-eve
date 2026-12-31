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
          description="36 位像素角色 · 点击切换，在广场可自由拖动站位"
        />

        {/* Mobile compact preview strip (below md) */}
        <div className="mb-3 flex items-center gap-3 border-b border-[#E2D6C0] pb-3 md:hidden">
          <div className="parchment-swatch relative flex h-[72px] w-16 shrink-0 items-end justify-center rounded-md border border-[#D9BE91] pb-1">
            <img
              src={getChibiDataUrl(active.id, 2)}
              alt={active.name}
              className="pixelated relative h-16 w-auto object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-serif text-base font-semibold text-[#231E26]">
                {active.name}
              </span>
              <Tag tone="brass" className="px-1.5 py-0 text-[10px]">
                {active.title}
              </Tag>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#6F655E]">
              “{active.greeting}”
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.4fr_0.95fr] md:gap-6">
          {/* Left: Editorial underline tabs + 4-col parchment-framed roster */}
          <TabRoot value={gameTab} onValueChange={(v) => setGameTab(v as GameId)}>
            <TabTrack className="mb-3 flex w-full">
              {GAMES.map((g) => (
                <TabItem key={g.id} value={g.id} className="flex-1 gap-1.5">
                  <span>{g.short}</span>
                  <span className="text-[10px] text-[#9E938B]">12</span>
                </TabItem>
              ))}
            </TabTrack>

            {GAMES.map((g) => (
              <TabPanel key={g.id} value={g.id} className="focus:outline-none">
                <div className="paper-scroll grid max-h-[41dvh] grid-cols-4 gap-1.5 overflow-y-auto pr-1 md:max-h-[416px] md:gap-2">
                  {AVATARS.filter((a) => a.game === g.id).map((a) => {
                    const selected = a.id === draftAvatarId;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => handleSelectAvatar(a.id)}
                        className={`group flex cursor-pointer flex-col items-center rounded-md border p-1 transition sm:p-1.5 ${
                          selected
                            ? 'border-[#D4433A] bg-[#F5EBDC] ring-1 ring-[#D4433A]/35'
                            : 'border-[#E0D4BF] bg-[#FFFDF8] hover:border-[#C6933E] hover:bg-[#F7EFE2]'
                        }`}
                      >
                        <div className="parchment-swatch relative flex h-[56px] w-full items-end justify-center rounded border border-[#DEC79E] pb-0.5 sm:h-[76px] sm:pb-1">
                          <img
                            src={getChibiDataUrl(a.id, 2)}
                            alt={a.name}
                            className="pixelated relative h-12 w-auto object-contain transition-transform group-hover:-translate-y-0.5 sm:h-[68px]"
                          />
                        </div>
                        <span
                          className={`mt-1 w-full truncate text-center text-[11px] font-medium sm:mt-1.5 ${
                            selected ? 'text-[#B8322A]' : 'text-[#3A3230]'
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

          {/* Right: Open paper column with subtle vertical divider on desktop */}
          <div className="flex flex-col gap-3 border-t border-[#E2D6C0] pt-3.5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div className="hidden items-center gap-3.5 md:flex">
              <div className="parchment-swatch relative flex h-[118px] w-[104px] shrink-0 items-end justify-center rounded-md border border-[#D9BE91] pb-2">
                <img
                  src={getChibiDataUrl(active.id, 3)}
                  alt={active.name}
                  className="pixelated animate-doll-bob relative h-[98px] w-auto object-contain"
                />
              </div>

              <div className="min-w-0">
                <Tag tone="brass" className="mb-1.5">
                  {active.gameLabel}
                </Tag>
                <h3 className="truncate font-serif text-xl font-semibold text-[#231E26]">
                  {active.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#6F655E]">{active.title}</p>
              </div>
            </div>

            <p className="hidden border-l-2 border-[#D4433A]/55 pl-3 text-xs leading-relaxed text-[#5A514D] md:block">
              “{active.greeting}”
            </p>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="nickname-input" className="text-xs font-medium text-[#3A3230]">
                  昵称
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setNickname(RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)])
                  }
                  className="flex cursor-pointer items-center gap-1 text-[11px] text-[#7A6F68] transition hover:text-[#D4433A]"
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
              <label htmlFor="profile-wish-input" className="text-xs font-medium text-[#3A3230]">
                2027 心愿签名
              </label>
              <FieldTextarea
                id="profile-wish-input"
                maxLength={60}
                rows={2}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                placeholder="写下一句跨年寄语（点击小人时展示）"
                className="min-h-[54px] md:min-h-[72px]"
              />
            </div>

            <Button
              id="save-profile-btn"
              type="button"
              variant="primary"
              size="lg"
              onClick={handleSave}
              className="mt-1 w-full font-semibold"
            >
              {hasSavedProfile ? '保存并回到广场' : '进入跨年广场'}
            </Button>
          </div>
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
