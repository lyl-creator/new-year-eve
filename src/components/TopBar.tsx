import {
  Camera,
  ChevronDown,
  Eye,
  Music2,
  Play,
  Radio,
  ScrollText,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BGM_TRACKS, type BgmTrackId } from '@/lib/audio';
import { getAvatarById, getAvatarDataUrl } from '@/lib/avatars';
import { TIMEZONES } from '@/lib/features';
import type { SyncStatus, UserProfile } from '@/lib/realtime';
import { PopPanel, PopRoot, PopTrigger } from './ui/popover';
import { ToggleSwitch } from './ui/switch';
import { Tip } from './ui/tooltip';

interface TopBarProps {
  profile: UserProfile;
  syncStatus: SyncStatus;
  onlineCount: number;
  countdownLabel: string;
  countdownText: string;
  tzId: string;
  launchedCount: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  bgmTrack: BgmTrackId;
  onChangeTz: (tz: string) => void;
  onRehearsal: () => void;
  onOpenProfile: () => void;
  onOpenRoom: () => void;
  onToggleSfx: (enabled: boolean) => void;
  onChangeSfxVolume: (vol: number) => void;
  onToggleBgm: (enabled: boolean) => void;
  onChangeBgmVolume: (vol: number) => void;
  onChangeBgmTrack: (track: BgmTrackId) => void;
  onOpenWishes: () => void;
  onOpenFortune: () => void;
  onOpenPostcard: () => void;
  onToggleZen: () => void;
}

export function TopBar({
  profile,
  syncStatus,
  onlineCount,
  countdownLabel,
  countdownText,
  tzId,
  launchedCount,
  sfxEnabled,
  sfxVolume,
  bgmEnabled,
  bgmVolume,
  bgmTrack,
  onChangeTz,
  onRehearsal,
  onOpenProfile,
  onOpenRoom,
  onToggleSfx,
  onChangeSfxVolume,
  onToggleBgm,
  onChangeBgmVolume,
  onChangeBgmTrack,
  onOpenWishes,
  onOpenFortune,
  onOpenPostcard,
  onToggleZen,
}: TopBarProps) {
  const avatar = getAvatarById(profile.avatarId);
  const currentTz = TIMEZONES.find((t) => t.id === tzId) || TIMEZONES[0];
  const anyAudioOn = sfxEnabled || bgmEnabled;

  return (
    <header className="pointer-events-none fixed inset-x-2.5 top-0 z-20 grid grid-cols-[1fr_auto] items-start gap-y-2 pt-[max(10px,env(safe-area-inset-top))] md:inset-x-4 md:grid-cols-[1fr_auto_1fr] md:pt-3.5">
      {/* Left: Profile & Live Room */}
      <div className="pointer-events-auto flex items-center gap-1.5 justify-self-start">
        <button
          id="open-profile-btn"
          type="button"
          onClick={onOpenProfile}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-950/75 pl-1.5 pr-2.5 text-left backdrop-blur-md transition hover:border-white/22 hover:bg-zinc-900/85 sm:gap-2 sm:pr-3"
        >
          <img
            src={getAvatarDataUrl(avatar.id, 3)}
            alt={avatar.name}
            className="pixelated h-6 w-6 rounded-md border border-white/10"
          />
          <span className="max-w-[68px] truncate text-xs font-medium text-zinc-100 sm:max-w-[104px]">
            {profile.nickname || avatar.name}
          </span>
          <span className="hidden text-[11px] text-zinc-400 lg:inline">
            {avatar.name}
          </span>
        </button>

        <button
          id="open-room-btn"
          type="button"
          onClick={onOpenRoom}
          className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-zinc-950/75 px-2 text-xs text-zinc-300 backdrop-blur-md transition hover:border-white/22 hover:bg-zinc-900/85 hover:text-zinc-100 sm:gap-1.5 sm:px-2.5"
        >
          <Radio
            className={
              syncStatus === 'live'
                ? 'h-3.5 w-3.5 text-emerald-400'
                : syncStatus === 'connecting'
                  ? 'h-3.5 w-3.5 text-amber-400'
                  : 'h-3.5 w-3.5 text-zinc-500'
            }
          />
          <span className="tabular-nums">{onlineCount}人</span>
        </button>
      </div>

      {/* Center: Bare typographic countdown floating directly over the night sky */}
      <div className="pointer-events-auto col-span-2 flex flex-col items-center justify-self-center md:col-span-1 md:col-start-2 md:row-start-1">
        <PopRoot>
          <PopTrigger asChild>
            <button
              type="button"
              className="group flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tracking-[0.1em] text-[#E6D4B0]/90 transition hover:bg-white/6 hover:text-[#F5EFE2] sm:gap-1.5"
            >
              <span>{countdownLabel}</span>
              <span className="text-zinc-500">·</span>
              <span className="text-zinc-300">{currentTz.short}</span>
              <ChevronDown className="h-3 w-3 text-zinc-400 transition group-hover:text-zinc-200" />
            </button>
          </PopTrigger>
          <PopPanel className="w-56 p-2">
            <div className="mb-1.5 px-2 pt-1 text-[11px] font-medium text-zinc-400">
              倒计时时区
            </div>
            <div className="flex flex-col gap-0.5">
              {TIMEZONES.map((tz) => (
                <button
                  key={tz.id}
                  type="button"
                  onClick={() => onChangeTz(tz.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition ${
                    tz.id === tzId
                      ? 'bg-zinc-800 text-[#F5EFE2]'
                      : 'text-zinc-300 hover:bg-white/6 hover:text-zinc-100'
                  }`}
                >
                  <span>{tz.label}</span>
                  {tz.id === tzId && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D9A756]" />
                  )}
                </button>
              ))}
            </div>
            <div className="mt-2 border-t border-white/8 pt-2">
              <button
                id="rehearsal-btn"
                type="button"
                onClick={onRehearsal}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white/6 px-2.5 py-1.5 text-xs font-medium text-[#F5EFE2] transition hover:bg-white/12"
              >
                <Play className="h-3 w-3" />
                <span>10 秒跨年预演</span>
              </button>
            </div>
          </PopPanel>
        </PopRoot>

        <div
          id="countdown-digits"
          className="text-[26px] font-semibold leading-none tracking-[0.06em] text-[#F5EFE2] tabular-nums drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)] sm:text-[38px]"
        >
          {countdownText}
        </div>

        <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          <span className="tabular-nums">已绽放 {launchedCount} 朵</span>
          <span className="text-zinc-600">·</span>
          <button
            type="button"
            onClick={onRehearsal}
            className="cursor-pointer text-zinc-300 underline decoration-white/25 underline-offset-4 transition hover:text-[#F5EFE2] hover:decoration-[#F5EFE2]/60"
          >
            预演倒计时
          </button>
        </div>
      </div>

      {/* Right: Unified monochrome Lucide toolbar with Audio Mixer Popover */}
      <div className="pointer-events-auto col-start-2 row-start-1 flex items-center gap-0.5 justify-self-end rounded-lg border border-white/10 bg-zinc-950/75 p-0.5 backdrop-blur-md md:col-start-3">
        <PopRoot>
          <PopTrigger asChild>
            <button
              id="audio-menu-btn"
              type="button"
              aria-label="音乐与音效"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/8 hover:text-zinc-50"
            >
              {anyAudioOn ? (
                bgmEnabled ? (
                  <Music2 className="h-4 w-4 text-[#E8C483]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )
              ) : (
                <VolumeX className="h-4 w-4 text-zinc-500" />
              )}
            </button>
          </PopTrigger>
          <PopPanel align="end" className="w-[min(264px,calc(100vw-24px))] space-y-3 p-3.5">
            {/* BGM section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-100">节日背景音乐</span>
                <ToggleSwitch checked={bgmEnabled} onCheckedChange={onToggleBgm} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BGM_TRACKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeBgmTrack(t.id)}
                    className={`cursor-pointer rounded-md border px-2 py-1.5 text-left transition ${
                      bgmTrack === t.id
                        ? 'border-[#D9A756]/50 bg-zinc-800 text-[#F5EFE2]'
                        : 'border-white/8 bg-zinc-900/60 text-zinc-400 hover:border-white/18 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-[11px] font-medium">{t.label}</div>
                    <div className="mt-0.5 truncate text-[10px] text-zinc-500">{t.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[10px] text-zinc-400">音量</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(bgmVolume * 100)}
                  onChange={(e) => onChangeBgmVolume(Number(e.target.value) / 100)}
                  className="h-1 flex-1 cursor-pointer accent-[#D9A756]"
                />
                <span className="w-7 text-right text-[10px] tabular-nums text-zinc-400">
                  {Math.round(bgmVolume * 100)}
                </span>
              </div>
            </div>

            <div className="h-px bg-white/8" />

            {/* SFX section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-100">烟花与钟声音效</span>
                <ToggleSwitch checked={sfxEnabled} onCheckedChange={onToggleSfx} />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[10px] text-zinc-400">音量</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(sfxVolume * 100)}
                  onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                  className="h-1 flex-1 cursor-pointer accent-[#F5EFE2]"
                />
                <span className="w-7 text-right text-[10px] tabular-nums text-zinc-400">
                  {Math.round(sfxVolume * 100)}
                </span>
              </div>
            </div>
          </PopPanel>
        </PopRoot>

        <Tip label="祝福墙">
          <button
            id="open-wish-btn"
            type="button"
            onClick={onOpenWishes}
            aria-label="祝福墙"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/8 hover:text-zinc-50"
          >
            <ScrollText className="h-4 w-4" />
          </button>
        </Tip>

        <Tip label="2027 开运签">
          <button
            id="open-fortune-btn"
            type="button"
            onClick={onOpenFortune}
            aria-label="开运签"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/8 hover:text-zinc-50"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </Tip>

        <Tip label="纪念明信片">
          <button
            id="open-postcard-btn"
            type="button"
            onClick={onOpenPostcard}
            aria-label="纪念明信片"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/8 hover:text-zinc-50"
          >
            <Camera className="h-4 w-4" />
          </button>
        </Tip>

        <div className="mx-0.5 hidden h-4 w-px bg-white/10 sm:block" />

        <Tip label="纯净赏景 (H)">
          <button
            id="toggle-zen-btn"
            type="button"
            onClick={onToggleZen}
            aria-label="纯净赏景模式"
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/8 hover:text-zinc-50 sm:flex"
          >
            <Eye className="h-4 w-4" />
          </button>
        </Tip>
      </div>
    </header>
  );
}
