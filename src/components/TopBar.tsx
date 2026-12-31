import { useRef } from 'react';
import {
  Camera,
  ChevronDown,
  Eye,
  Music2,
  Play,
  Radio,
  ScrollText,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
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
  customTrackName: string;
  onChangeTz: (tz: string) => void;
  onRehearsal: () => void;
  onOpenProfile: () => void;
  onOpenRoom: () => void;
  onToggleSfx: (enabled: boolean) => void;
  onChangeSfxVolume: (vol: number) => void;
  onToggleBgm: (enabled: boolean) => void;
  onChangeBgmVolume: (vol: number) => void;
  onChangeBgmTrack: (track: BgmTrackId) => void;
  onUploadCustomBgm: (file: File) => void;
  onClearCustomBgm: () => void;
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
  customTrackName,
  onChangeTz,
  onRehearsal,
  onOpenProfile,
  onOpenRoom,
  onToggleSfx,
  onChangeSfxVolume,
  onToggleBgm,
  onChangeBgmVolume,
  onChangeBgmTrack,
  onUploadCustomBgm,
  onClearCustomBgm,
  onOpenWishes,
  onOpenFortune,
  onOpenPostcard,
  onToggleZen,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatar = getAvatarById(profile.avatarId);
  const currentTz = TIMEZONES.find((t) => t.id === tzId) || TIMEZONES[0];
  const anyAudioOn = sfxEnabled || bgmEnabled;
  const featuredTrack = BGM_TRACKS[0];
  const otherTracks = BGM_TRACKS.slice(1);

  const hudChipClass =
    'flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#EADBBF]/18 bg-[#0F172B]/72 px-2.5 text-xs font-medium text-[#F5EFE2] backdrop-blur-sm transition hover:border-[#EADBBF]/38 hover:bg-[#17223D]/84';

  return (
    <header className="pointer-events-none fixed inset-x-2.5 top-0 z-20 grid grid-cols-[1fr_auto] items-start gap-y-2 pt-[max(10px,env(safe-area-inset-top))] md:inset-x-4 md:grid-cols-[1fr_auto_1fr] md:pt-3.5">
      {/* Left: Profile & Live Room HUD chips */}
      <div className="pointer-events-auto flex items-center gap-1.5 justify-self-start">
        <button
          id="open-profile-btn"
          type="button"
          onClick={onOpenProfile}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#EADBBF]/20 bg-[#0F172B]/74 pl-1 pr-2.5 text-left backdrop-blur-sm transition hover:border-[#EADBBF]/40 hover:bg-[#17223D]/86 sm:gap-2 sm:pr-3"
        >
          <img
            src={getAvatarDataUrl(avatar.id, 2)}
            alt={avatar.name}
            className="pixelated h-7 w-7 rounded-sm border border-[#E8C483]/35 bg-[#121A2F]"
          />
          <span className="max-w-[68px] truncate text-xs font-medium text-[#FAF3E3] sm:max-w-[104px]">
            {profile.nickname || avatar.name}
          </span>
          <span className="hidden text-[11px] text-[#CBBBA0] lg:inline">
            {avatar.name}
          </span>
        </button>

        <button
          id="open-room-btn"
          type="button"
          onClick={onOpenRoom}
          className="flex h-9 cursor-pointer items-center gap-1 rounded-md border border-[#EADBBF]/18 bg-[#0F172B]/72 px-2 text-xs text-[#E8DFCE] backdrop-blur-sm transition hover:border-[#EADBBF]/38 hover:bg-[#17223D]/84 sm:gap-1.5 sm:px-2.5"
        >
          <Radio
            className={
              syncStatus === 'live'
                ? 'h-3.5 w-3.5 text-emerald-400'
                : syncStatus === 'connecting'
                  ? 'h-3.5 w-3.5 text-amber-300'
                  : 'h-3.5 w-3.5 text-zinc-400'
            }
          />
          <span className={syncStatus === 'left' ? 'text-[#B9AFA2]' : 'tabular-nums'}>
            {syncStatus === 'left' ? '已退出' : `${onlineCount}人`}
          </span>
        </button>
      </div>

      {/* Center: Bare editorial countdown floating directly over the night sky */}
      <div className="pointer-events-auto col-span-2 flex flex-col items-center justify-self-center md:col-span-1 md:col-start-2 md:row-start-1">
        <PopRoot>
          <PopTrigger asChild>
            <button
              type="button"
              className="group flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium tracking-[0.12em] text-[#EBD9B7]/90 transition hover:bg-white/8 hover:text-[#FFF8EC] sm:gap-1.5"
            >
              <span>{countdownLabel}</span>
              <span className="text-[#EBD9B7]/45">·</span>
              <span className="text-[#F5EFE2]">{currentTz.short}</span>
              <ChevronDown className="h-3 w-3 text-[#EBD9B7]/75 transition group-hover:text-[#FFF8EC]" />
            </button>
          </PopTrigger>
          <PopPanel className="w-56 p-2">
            <div className="mb-1.5 px-2 pt-1 text-[11px] font-semibold text-[#6F655E]">
              倒计时时区
            </div>
            <div className="flex flex-col gap-0.5">
              {TIMEZONES.map((tz) => (
                <button
                  key={tz.id}
                  type="button"
                  onClick={() => onChangeTz(tz.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs transition ${
                    tz.id === tzId
                      ? 'bg-[#F2E5CF] font-semibold text-[#B8322A]'
                      : 'text-[#3A3230] hover:bg-[#F2EADB]'
                  }`}
                >
                  <span>{tz.label}</span>
                  {tz.id === tzId && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4433A]" />
                  )}
                </button>
              ))}
            </div>
            <div className="mt-2 border-t border-[#E4D9C5] pt-2">
              <button
                id="rehearsal-btn"
                type="button"
                onClick={onRehearsal}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm bg-[#D4433A] px-2.5 py-1.5 text-xs font-medium text-[#FFFDF8] transition hover:bg-[#BE362E]"
              >
                <Play className="h-3 w-3" />
                <span>10 秒跨年预演</span>
              </button>
            </div>
          </PopPanel>
        </PopRoot>

        <div
          id="countdown-digits"
          className="font-serif text-[28px] font-semibold leading-none tracking-[0.06em] text-[#FAF3E3] tabular-nums drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)] sm:text-[40px]"
        >
          {countdownText}
        </div>

        <div className="mt-1 flex items-center gap-2 text-[11px] text-[#DED5C5]/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          <span className="tabular-nums">已绽放 {launchedCount} 朵</span>
          <span className="text-[#DED5C5]/40">·</span>
          <button
            type="button"
            onClick={onRehearsal}
            className="cursor-pointer text-[#F2CE84] underline decoration-[#F2CE84]/40 underline-offset-4 transition hover:text-[#FFE7B0] hover:decoration-[#FFE7B0]/80"
          >
            预演倒计时
          </button>
        </div>
      </div>

      {/* Right: Distinct airy game HUD buttons (Audio popover anchored near far right so it clears countdown) */}
      <div className="pointer-events-auto col-start-2 row-start-1 flex items-center gap-1.5 justify-self-end md:col-start-3">
        <Tip label="祝福墙">
          <button
            id="open-wish-btn"
            type="button"
            onClick={onOpenWishes}
            aria-label="祝福墙"
            className={`${hudChipClass} px-2 lg:px-2.5`}
          >
            <ScrollText className="h-4 w-4" />
            <span className="hidden lg:inline">祝福</span>
          </button>
        </Tip>

        <Tip label="2027 开运签">
          <button
            id="open-fortune-btn"
            type="button"
            onClick={onOpenFortune}
            aria-label="开运签"
            className={`${hudChipClass} px-2 lg:px-2.5`}
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden lg:inline">抽签</span>
          </button>
        </Tip>

        <Tip label="纪念明信片">
          <button
            id="open-postcard-btn"
            type="button"
            onClick={onOpenPostcard}
            aria-label="纪念明信片"
            className={`${hudChipClass} px-2 lg:px-2.5`}
          >
            <Camera className="h-4 w-4" />
            <span className="hidden lg:inline">留念</span>
          </button>
        </Tip>

        <PopRoot>
          <PopTrigger asChild>
            <button
              id="audio-menu-btn"
              type="button"
              aria-label="声音与音效"
              className={`${hudChipClass} px-2 lg:px-2.5`}
            >
              {anyAudioOn ? (
                bgmEnabled ? (
                  <Music2 className="h-4 w-4 text-[#F2CE84]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )
              ) : (
                <VolumeX className="h-4 w-4 text-zinc-400" />
              )}
              <span className="hidden lg:inline">声音</span>
            </button>
          </PopTrigger>
          <PopPanel
            align="end"
            collisionPadding={12}
            className="w-[min(276px,calc(100vw-24px))] space-y-3 p-3.5"
          >
            {/* BGM section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#231E26]">节日背景音乐</span>
                <ToggleSwitch checked={bgmEnabled} onCheckedChange={onToggleBgm} />
              </div>

              {/* Featured full-width Liyue Lantern Rite track */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeBgmTrack(featuredTrack.id)}
                  className={`col-span-2 cursor-pointer rounded-sm border px-2.5 py-2 text-left transition ${
                    bgmTrack === featuredTrack.id
                      ? 'border-[#D4433A] bg-[#F5EBDC] text-[#231E26]'
                      : 'border-[#E0D4BF] bg-[#FFFDF8] text-[#4A413E] hover:border-[#C6933E]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-xs font-semibold text-[#231E26]">
                      {featuredTrack.label}
                    </span>
                    <span className="rounded-sm bg-[#D4433A]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#B8322A]">
                      海灯节推荐
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#7A6F68]">{featuredTrack.desc}</div>
                </button>

                {otherTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeBgmTrack(t.id)}
                    className={`cursor-pointer rounded-sm border px-2 py-1.5 text-left transition ${
                      bgmTrack === t.id
                        ? 'border-[#D4433A] bg-[#F5EBDC] text-[#231E26]'
                        : 'border-[#E0D4BF] bg-[#FFFDF8] text-[#4A413E] hover:border-[#C6933E]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{t.label}</div>
                    <div className="mt-0.5 text-[10px] text-[#7A6F68]">{t.desc}</div>
                  </button>
                ))}
              </div>

              {/* Local audio import (MP3 / M4A / WAV / OGG) */}
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCustomBgm(file);
                  e.target.value = '';
                }}
              />

              {customTrackName && (
                <div
                  className={`flex items-center gap-1.5 rounded-sm border px-2 py-1.5 transition ${
                    bgmTrack === 'custom'
                      ? 'border-[#D4433A] bg-[#F5EBDC]'
                      : 'border-[#E0D4BF] bg-[#FFFDF8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onChangeBgmTrack('custom')}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-[11px] font-semibold text-[#231E26]">
                      {customTrackName}
                    </div>
                    <div className="text-[10px] text-[#7A6F68]">已载入本地音频 · 循环播放</div>
                  </button>
                  <button
                    type="button"
                    onClick={onClearCustomBgm}
                    aria-label="移除本地音频"
                    className="cursor-pointer rounded p-1 text-[#7A6F68] transition hover:bg-[#E7DCC7] hover:text-[#B8322A]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                id="upload-custom-bgm-btn"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-dashed border-[#CBBBA0] bg-[#F7F1E4] px-2.5 py-1.5 text-[11px] font-medium text-[#5A514D] transition hover:border-[#C6933E] hover:bg-[#EFE5D1] hover:text-[#231E26]"
              >
                <Upload className="h-3 w-3" />
                <span>导入本地音频（MP3 / M4A / WAV）</span>
              </button>
              <div className="text-[10px] leading-snug text-[#8C8077]">
                纯本地播放不上传，可自行载入官方原声；也支持链接参数 <code className="text-[#6F655E]">?bgm=音频地址</code>。
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <span className="w-8 text-[10px] text-[#6F655E]">音量</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(bgmVolume * 100)}
                  onChange={(e) => onChangeBgmVolume(Number(e.target.value) / 100)}
                  className="h-1 flex-1 cursor-pointer accent-[#D4433A]"
                />
                <span className="w-7 text-right text-[10px] tabular-nums text-[#6F655E]">
                  {Math.round(bgmVolume * 100)}
                </span>
              </div>
            </div>

            <div className="h-px bg-[#E4D9C5]" />

            {/* SFX section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#231E26]">烟花与钟声音效</span>
                <ToggleSwitch checked={sfxEnabled} onCheckedChange={onToggleSfx} />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[10px] text-[#6F655E]">音量</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(sfxVolume * 100)}
                  onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                  className="h-1 flex-1 cursor-pointer accent-[#C6933E]"
                />
                <span className="w-7 text-right text-[10px] tabular-nums text-[#6F655E]">
                  {Math.round(sfxVolume * 100)}
                </span>
              </div>
            </div>
          </PopPanel>
        </PopRoot>

        <Tip label="纯净赏景 (H)">
          <button
            id="toggle-zen-btn"
            type="button"
            onClick={onToggleZen}
            aria-label="纯净赏景模式"
            className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#EADBBF]/18 bg-[#0F172B]/72 text-[#F5EFE2] backdrop-blur-sm transition hover:border-[#EADBBF]/38 hover:bg-[#17223D]/84 sm:flex"
          >
            <Eye className="h-4 w-4" />
          </button>
        </Tip>
      </div>
    </header>
  );
}
