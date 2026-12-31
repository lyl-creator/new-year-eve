import { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { CommandDock } from './components/CommandDock';
import { FortuneDialog } from './components/FortuneDialog';
import { PeerPopover } from './components/PeerPopover';
import { PostcardDialog } from './components/PostcardDialog';
import { ProfileDialog } from './components/ProfileDialog';
import { RoomDialog } from './components/RoomDialog';
import { TopBar } from './components/TopBar';
import { WishSheet } from './components/WishSheet';
import { TipProvider } from './components/ui/tooltip';
import {
  BGM_TRACKS,
  SoundEngine,
  type BgmTrackId,
  type BuiltInBgmTrackId,
} from './lib/audio';
import { getAvatarById, getAvatarDataUrl } from './lib/avatars';
import {
  FORTUNE_SLIPS,
  STARTER_WISHES,
  computeCountdown,
  generatePostcardDataUrl,
  pad2,
  type FortuneSlip,
  type WishItem,
} from './lib/features';
import { FestivalStage, resolveFireworkColors } from './lib/fireworks';
import {
  FESTIVAL_COMPANIONS,
  RealtimePlaza,
  sanitizeRoomId,
  sanitizeText,
  type PeerState,
  type SyncStatus,
  type UserProfile,
} from './lib/realtime';

const KEYS = {
  profile: 'nye2027_profile_v2',
  wishes: 'nye2027_wishes_v1',
  liked: 'nye2027_liked_v1',
  fortune: 'nye2027_fortune_v1',
  launched: 'nye2027_launched_v1',
  tz: 'nye2027_tz_v1',
  peerId: 'nye2027_peer_id_v1',
  danmaku: 'nye2027_danmaku_v1',
  companions: 'nye2027_companions_v1',
  audio: 'nye2027_audio_v2',
};

interface AudioPrefs {
  sfxEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  bgmTrack: BgmTrackId;
}

const VALID_BUILTIN_TRACKS = new Set<string>(BGM_TRACKS.map((t) => t.id));

const DEFAULT_AUDIO: AudioPrefs = {
  sfxEnabled: true,
  sfxVolume: 0.85,
  bgmEnabled: false,
  bgmVolume: 0.34,
  bgmTrack: 'liyue',
};

function normalizeBuiltInTrack(raw: unknown): BuiltInBgmTrackId {
  if (typeof raw === 'string' && VALID_BUILTIN_TRACKS.has(raw)) {
    return raw as BuiltInBgmTrackId;
  }
  return 'liyue';
}

function isAllowedBgmUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('./')
  );
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

function getOrCreatePeerId(): string {
  const existing = localStorage.getItem(KEYS.peerId);
  if (existing && existing.length >= 6) return existing;
  const fresh = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
  try {
    localStorage.setItem(KEYS.peerId, fresh);
  } catch {
    // ignore
  }
  return fresh;
}

interface DanmakuMsg {
  uid: string;
  avatarId: string;
  nickname: string;
  text: string;
  top: number;
  duration: number;
}

interface RehearsalView {
  value: number | string;
  sub: string;
  tickKey: number;
}

const IDLE_TIMEOUT_MS = 10 * 60 * 1000;

const DEFAULT_PROFILE: UserProfile = {
  avatarId: 'aether',
  nickname: '星辉旅人',
  wish: getAvatarById('aether').greeting,
  x: 0.415,
};

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<FestivalStage | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const plazaRef = useRef<RealtimePlaza | null>(null);
  const peerIdRef = useRef<string>(getOrCreatePeerId());
  const walkSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rehearsalTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const midnightCelebratedRef = useRef<Set<string>>(new Set());
  const lastTickSecRef = useRef<number>(-1);
  const lastActivityAtRef = useRef<number>(Date.now());
  const leftByUnloadRef = useRef<boolean>(false);

  const savedInit = loadJson<UserProfile | null>(KEYS.profile, null);
  // Migrate any legacy removed avatar ID safely on load
  const initialProfile: UserProfile = savedInit
    ? { ...savedInit, avatarId: getAvatarById(savedInit.avatarId).id }
    : DEFAULT_PROFILE;

  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [hasSavedProfile, setHasSavedProfile] = useState(Boolean(savedInit));
  const [roomId, setRoomId] = useState(() =>
    sanitizeRoomId(new URLSearchParams(window.location.search).get('room') || 'global-2027')
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [leaveReason, setLeaveReason] = useState<null | 'idle' | 'manual'>(null);
  const syncStatusRef = useRef<SyncStatus>(syncStatus);
  syncStatusRef.current = syncStatus;
  const [brokerName, setBrokerName] = useState('EMQX 公共节点');
  const [onlinePeers, setOnlinePeers] = useState<PeerState[]>([]);

  const [selectedStyle, setSelectedStyle] = useState('chrysanthemum');
  const [selectedTheme, setSelectedTheme] = useState('signature');
  const [tzId, setTzId] = useState(() => localStorage.getItem(KEYS.tz) || 'UTC+8');
  const [launchedCount, setLaunchedCount] = useState(() => Number(localStorage.getItem(KEYS.launched)) || 0);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => {
    const saved = loadJson<Partial<AudioPrefs>>(KEYS.audio, {});
    return {
      ...DEFAULT_AUDIO,
      ...saved,
      bgmTrack: normalizeBuiltInTrack(saved.bgmTrack),
    };
  });
  const [customTrackName, setCustomTrackName] = useState('');
  const [canvasCursor, setCanvasCursor] = useState<'crosshair' | 'grab' | 'grabbing' | 'pointer'>('crosshair');
  const [zenMode, setZenMode] = useState(false);
  const [showHint, setShowHint] = useState(true);

  const npcPositionsRef = useRef<Record<string, number>>({});
  const dragRef = useRef<{
    pointerId: number;
    character: PeerState;
    startX: number;
    startY: number;
    grabOffsetX: number;
    moved: boolean;
  } | null>(null);
  const lastBuiltInTrackRef = useRef<BuiltInBgmTrackId>(normalizeBuiltInTrack(audioPrefs.bgmTrack));

  const [wishes, setWishes] = useState<WishItem[]>(() => loadJson(KEYS.wishes, STARTER_WISHES));
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set(loadJson<string[]>(KEYS.liked, [])));
  const [danmakuEnabled, setDanmakuEnabled] = useState(() => localStorage.getItem(KEYS.danmaku) !== 'false');
  const [danmakuList, setDanmakuList] = useState<DanmakuMsg[]>([]);
  const [companionsEnabled, setCompanionsEnabled] = useState(
    () => localStorage.getItem(KEYS.companions) !== 'false'
  );

  const [fortune, setFortune] = useState<FortuneSlip | null>(() => loadJson(KEYS.fortune, null));
  const [fortuneShakeKey, setFortuneShakeKey] = useState(0);
  const [postcardUrl, setPostcardUrl] = useState('');

  const [countdownLabel, setCountdownLabel] = useState('距离 2027 年');
  const [countdownText, setCountdownText] = useState('00:00:00');
  const [rehearsal, setRehearsal] = useState<RehearsalView | null>(null);
  const rehearsalActiveRef = useRef(false);

  const [profileOpen, setProfileOpen] = useState(!savedInit);
  const [wishOpen, setWishOpen] = useState(false);
  const [fortuneOpen, setFortuneOpen] = useState(false);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [popover, setPopover] = useState<{ character: PeerState; x: number; y: number } | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const styleRef = useRef(selectedStyle);
  styleRef.current = selectedStyle;
  const themeRef = useRef(selectedTheme);
  themeRef.current = selectedTheme;
  const danmakuRef = useRef(danmakuEnabled);
  danmakuRef.current = danmakuEnabled;
  const companionsRef = useRef(companionsEnabled);
  companionsRef.current = companionsEnabled;
  const onlinePeersRef = useRef(onlinePeers);
  onlinePeersRef.current = onlinePeers;

  const updateAudioPrefs = useCallback((patch: Partial<AudioPrefs>) => {
    soundRef.current?.unlock();
    setAudioPrefs((prev) => {
      const next = { ...prev, ...patch };
      if (next.bgmTrack !== 'custom') {
        lastBuiltInTrackRef.current = normalizeBuiltInTrack(next.bgmTrack);
      }
      saveJson(KEYS.audio, {
        ...next,
        bgmTrack: next.bgmTrack === 'custom' ? lastBuiltInTrackRef.current : next.bgmTrack,
      });
      const s = soundRef.current;
      if (s) {
        s.setSfxEnabled(next.sfxEnabled);
        s.setSfxVolume(next.sfxVolume);
        s.setBgmEnabled(next.bgmEnabled);
        s.setBgmVolume(next.bgmVolume);
        s.setBgmTrack(next.bgmTrack);
      }
      return next;
    });
  }, []);

  const handleUploadCustomBgm = useCallback((file: File) => {
    const extOk = /\.(mp3|m4a|wav|ogg|flac|aac|webm)$/i.test(file.name);
    if (!file.type.startsWith('audio/') && !extOk) {
      toast.error('请选择 MP3 / M4A / WAV / OGG 等音频文件');
      return;
    }
    const s = soundRef.current;
    if (!s) return;
    s.unlock();
    const label = s.loadCustomTrack(file);
    setCustomTrackName(label);
    setAudioPrefs((prev) => {
      const next: AudioPrefs = { ...prev, bgmEnabled: true, bgmTrack: 'custom' };
      s.setBgmEnabled(true);
      s.setBgmVolume(next.bgmVolume);
      saveJson(KEYS.audio, { ...next, bgmTrack: lastBuiltInTrackRef.current });
      return next;
    });
    toast.success(`已载入本地音乐「${label}」`);
  }, []);

  const handleClearCustomBgm = useCallback(() => {
    const s = soundRef.current;
    s?.clearCustomTrack();
    setCustomTrackName('');
    setAudioPrefs((prev) => {
      const fallback = lastBuiltInTrackRef.current || 'liyue';
      const next: AudioPrefs =
        prev.bgmTrack === 'custom' ? { ...prev, bgmTrack: fallback } : prev;
      saveJson(KEYS.audio, {
        ...next,
        bgmTrack: next.bgmTrack === 'custom' ? fallback : next.bgmTrack,
      });
      s?.setBgmTrack(next.bgmTrack);
      return next;
    });
    toast('已切回内置音乐');
  }, []);

  const pushDanmaku = useCallback((w: { avatarId: string; nickname: string; text: string }) => {
    if (!danmakuRef.current) return;
    const uid = `dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setDanmakuList((prev) => [
      ...prev.slice(-9),
      {
        uid,
        avatarId: w.avatarId,
        nickname: w.nickname,
        text: w.text,
        top: Math.floor(Math.random() * 96),
        duration: 11 + Math.random() * 5,
      },
    ]);
  }, []);

  const addWish = useCallback((wishObj: WishItem, persist = true) => {
    setWishes((prev) => {
      if (prev.some((x) => x.id === wishObj.id)) return prev;
      const next = [wishObj, ...prev].slice(0, 80);
      if (persist) saveJson(KEYS.wishes, next);
      return next;
    });
  }, []);

  const bumpLaunched = useCallback((count = 1) => {
    setLaunchedCount((prev) => {
      const next = prev + count;
      try {
        localStorage.setItem(KEYS.launched, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const syncStageCharacters = useCallback(
    (nextProfile?: UserProfile, nextPeers?: PeerState[], nextCompanions?: boolean) => {
      const p = nextProfile || profileRef.current;
      const peers = nextPeers || onlinePeersRef.current;
      const comp = nextCompanions ?? companionsRef.current;
      const selfChar: PeerState = {
        id: peerIdRef.current,
        avatarId: p.avatarId,
        nickname: p.nickname,
        x: p.x,
        wish: p.wish,
        isSelf: true,
        isNpc: false,
      };
      const npcs =
        comp && peers.length < 4
          ? FESTIVAL_COMPANIONS.map((npc) => ({
              ...npc,
              x: npcPositionsRef.current[npc.id] ?? npc.x,
            }))
          : [];
      stageRef.current?.setCharacters([...npcs, ...peers, selfChar]);
    },
    []
  );

  // Boot SoundEngine, FestivalStage, and RealtimePlaza once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine();
    sound.setSfxEnabled(audioPrefs.sfxEnabled);
    sound.setSfxVolume(audioPrefs.sfxVolume);
    sound.setBgmEnabled(audioPrefs.bgmEnabled);
    sound.setBgmVolume(audioPrefs.bgmVolume);
    sound.setBgmTrack(audioPrefs.bgmTrack);
    soundRef.current = sound;

    // Optional ?bgm=<url> param for temporary user-hosted Lantern Rite audio (graceful fallback to built-in liyue)
    const rawBgmParam = new URLSearchParams(window.location.search).get('bgm') || '';
    if (rawBgmParam && isAllowedBgmUrl(rawBgmParam)) {
      const labelFromUrl =
        decodeURIComponent(rawBgmParam.split('/').pop() || '自定义 BGM').replace(/\.[^.]+$/, '').slice(0, 28) ||
        '自定义 BGM';
      setCustomTrackName(labelFromUrl);
      setAudioPrefs((prev) => ({ ...prev, bgmTrack: 'custom', bgmEnabled: true }));
      sound.loadCustomUrl(rawBgmParam, labelFromUrl, () => {
        setCustomTrackName('');
        setAudioPrefs((prev) => ({ ...prev, bgmTrack: 'liyue' }));
        toast('外部 BGM 加载失败，已切回「霄灯映璃月」');
      });
    }

    const stage = new FestivalStage(canvas, sound);
    stageRef.current = stage;
    syncStageCharacters();
    stage.start();

    const welcomeTimer = setTimeout(() => {
      stage.launchFirework({
        targetXNorm: 0.28,
        targetYNorm: 0.24,
        style: 'peony',
        colors: ['#F4CE85', '#E24E42', '#FFF0C2'],
        playAudio: false,
        quiet: true,
      });
      stage.launchFirework({
        targetXNorm: 0.74,
        targetYNorm: 0.22,
        style: 'saturn',
        colors: ['#63CBB8', '#A9F2E4', '#F4CE85'],
        playAudio: false,
        quiet: true,
      });
    }, 350);

    const plaza = new RealtimePlaza({
      peerId: peerIdRef.current,
      roomId,
      profile: profileRef.current,
      onStatusChange: (status, name) => {
        setSyncStatus(status);
        setBrokerName(name);
      },
      onPeersChange: (peers) => {
        setOnlinePeers(peers);
        syncStageCharacters(undefined, peers);
      },
      onEvent: (ev) => {
        if (ev.kind === 'firework') {
          for (let i = 0; i < ev.count; i++) {
            setTimeout(() => {
              const jx = ev.count > 1 ? (Math.random() - 0.5) * 0.24 : 0;
              const jy = ev.count > 1 ? (Math.random() - 0.5) * 0.14 : 0;
              stage.launchFirework({
                targetXNorm: ev.targetX + jx,
                targetYNorm: ev.targetY + jy,
                style: ev.style,
                colors: ev.colors,
                nickname: i === 0 ? ev.nickname : '',
                avatarId: ev.avatarId,
                characterId: ev.peerId,
                playAudio: true,
              });
            }, i * 160);
          }
        } else if (ev.kind === 'wish') {
          const item: WishItem = {
            id: ev.wishId || `w_${Date.now()}`,
            avatarId: ev.avatarId,
            nickname: ev.nickname,
            text: ev.text,
            likes: 0,
            ts: ev.ts,
          };
          addWish(item, false);
          stage.showBubble(ev.peerId, ev.text, 5600);
          if (ev.asLantern) stage.launchWishLantern(item);
          pushDanmaku(item);
        } else if (ev.kind === 'bubble') {
          stage.showBubble(ev.peerId, ev.text, 5200);
        } else if (ev.kind === 'cheer') {
          stage.bounceCharacter(ev.peerId);
        }
      },
    });
    plazaRef.current = plaza;
    plaza.start();

    const hintTimer = setTimeout(() => setShowHint(false), 9000);

    const npcTimer = setInterval(() => {
      if (!companionsRef.current || onlinePeersRef.current.length >= 4) return;
      const npc = FESTIVAL_COMPANIONS[Math.floor(Math.random() * FESTIVAL_COMPANIONS.length)];
      if (Math.random() < 0.52) {
        stage.showBubble(npc.id, npc.wish, 4800);
      } else {
        const av = getAvatarById(npc.avatarId);
        stage.launchFirework({
          targetXNorm: 0.16 + Math.random() * 0.68,
          targetYNorm: 0.18 + Math.random() * 0.24,
          style: ['chrysanthemum', 'willow', 'peony', 'saturn'][Math.floor(Math.random() * 4)],
          colors: [...av.signatureColors],
          nickname: npc.nickname,
          avatarId: npc.avatarId,
          characterId: npc.id,
          playAudio: false,
          quiet: true,
        });
      }
    }, 9500);

    return () => {
      clearTimeout(welcomeTimer);
      clearTimeout(hintTimer);
      clearInterval(npcTimer);
      rehearsalTimersRef.current.forEach((t) => clearTimeout(t));
      plaza.destroy();
      stage.destroy();
      sound.destroy();
    };
  }, [addWish, pushDanmaku, syncStageCharacters]);

  // Auto-leave room on tab close/unload or after 10 minutes of user inactivity
  useEffect(() => {
    let lastMoveStamp = 0;
    const markActivity = () => {
      if (syncStatusRef.current !== 'left') {
        lastActivityAtRef.current = Date.now();
      }
    };
    const onPointerMove = () => {
      const now = Date.now();
      if (now - lastMoveStamp < 4000) return;
      lastMoveStamp = now;
      markActivity();
    };
    const checkIdle = () => {
      if (syncStatusRef.current === 'left') return;
      if (Date.now() - lastActivityAtRef.current >= IDLE_TIMEOUT_MS) {
        plazaRef.current?.leaveRoom('idle');
        setLeaveReason('idle');
        toast('超过 10 分钟未操作，已自动退出房间');
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkIdle();
      }
    };
    const onUnload = () => {
      if (syncStatusRef.current !== 'left') {
        leftByUnloadRef.current = true;
        plazaRef.current?.sendLeaveBeacon('close');
      }
    };
    const onPageShow = (ev: PageTransitionEvent) => {
      if (ev.persisted && leftByUnloadRef.current) {
        leftByUnloadRef.current = false;
        lastActivityAtRef.current = Date.now();
        setLeaveReason(null);
        plazaRef.current?.rejoin();
      }
    };

    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity, { passive: true });
    window.addEventListener('touchstart', markActivity, { passive: true });
    window.addEventListener('wheel', markActivity, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pageshow', onPageShow);

    const idleTimer = setInterval(checkIdle, 5000);

    return () => {
      clearInterval(idleTimer);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      window.removeEventListener('touchstart', markActivity);
      window.removeEventListener('wheel', markActivity);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  // Measure dock height dynamically so pixel dolls always stand clearly above it
  useEffect(() => {
    const updateSafeHeight = () => {
      if (zenMode) {
        stageRef.current?.setDockSafeHeight(42);
        return;
      }
      const dock = document.getElementById('command-dock');
      if (!dock) return;
      const rect = dock.getBoundingClientRect();
      const extraPad = window.innerWidth < 640 ? 32 : 22;
      stageRef.current?.setDockSafeHeight(Math.max(88, window.innerHeight - rect.top + extraPad));
    };
    updateSafeHeight();
    const dock = document.getElementById('command-dock');
    const ro = typeof ResizeObserver !== 'undefined' && dock ? new ResizeObserver(updateSafeHeight) : null;
    if (ro && dock) ro.observe(dock);
    window.addEventListener('resize', updateSafeHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSafeHeight);
    };
  }, [zenMode]);

  // Countdown loop
  useEffect(() => {
    const tick = () => {
      const c = computeCountdown(Date.now(), tzId);
      if (!c.reached) {
        setCountdownLabel('距离 2027 年');
        setCountdownText(`${c.days > 0 ? `${c.days}天 ` : ''}${pad2(c.hours)}:${pad2(c.minutes)}:${pad2(c.seconds)}`);
        if (c.inFinalTen && !rehearsalActiveRef.current) {
          setRehearsal({ value: c.finalSecondsLeft, sub: '迎接 2027 年', tickKey: c.finalSecondsLeft });
          if (lastTickSecRef.current !== c.finalSecondsLeft) {
            lastTickSecRef.current = c.finalSecondsLeft;
            soundRef.current?.playCountdownTick(false);
          }
        }
      } else {
        setCountdownLabel('2027 新年快乐');
        setCountdownText(`已开启 ${c.days > 0 ? `${c.days}天 ` : ''}${pad2(c.hours)}:${pad2(c.minutes)}:${pad2(c.seconds)}`);
        if (!midnightCelebratedRef.current.has(tzId) && Math.abs(c.diffMs) < 12000) {
          midnightCelebratedRef.current.add(tzId);
          setRehearsal({ value: '2027 新年快乐', sub: '星光同行 · 岁岁平安喜乐', tickKey: 999 });
          soundRef.current?.playCountdownTick(true);
          stageRef.current?.triggerMidnightFinale();
          setTimeout(() => {
            if (!rehearsalActiveRef.current) setRehearsal(null);
          }, 6200);
        }
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [tzId]);

  const moveSelfTo = useCallback(
    (targetNormX: number) => {
      const clamped = Math.max(0.06, Math.min(0.94, targetNormX));
      setProfile((prev) => {
        const next = { ...prev, x: clamped };
        syncStageCharacters(next);
        if (walkSyncTimerRef.current) clearTimeout(walkSyncTimerRef.current);
        walkSyncTimerRef.current = setTimeout(() => {
          saveJson(KEYS.profile, next);
          plazaRef.current?.updateProfile(next);
        }, 260);
        return next;
      });
    },
    [syncStageCharacters]
  );

  const fireAt = useCallback(
    (targetXNorm: number, targetYNorm: number, count = 1, customStyle?: string) => {
      soundRef.current?.unlock();
      setShowHint(false);
      const p = profileRef.current;
      const style = customStyle || styleRef.current;
      const colors = resolveFireworkColors(themeRef.current, p.avatarId);

      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const jx = count > 1 ? (Math.random() - 0.5) * 0.28 : 0;
          const jy = count > 1 ? (Math.random() - 0.5) * 0.14 : 0;
          stageRef.current?.launchFirework({
            targetXNorm: Math.max(0.08, Math.min(0.92, targetXNorm + jx)),
            targetYNorm: Math.max(0.12, Math.min(0.56, targetYNorm + jy)),
            style,
            colors,
            nickname: i === 0 ? p.nickname : '',
            avatarId: p.avatarId,
            characterId: peerIdRef.current,
            playAudio: true,
          });
        }, i * 165);
      }
      plazaRef.current?.broadcastFirework({
        targetX: targetXNorm,
        targetY: targetYNorm,
        style,
        themeId: themeRef.current,
        colors,
        count,
      });
      bumpLaunched(count);
    },
    [bumpLaunched]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        setPopover(null);
        return;
      }
      if (typing) return;

      if (e.code === 'Space') {
        e.preventDefault();
        fireAt(0.18 + Math.random() * 0.64, 0.16 + Math.random() * 0.26, 1);
      } else if (e.key === 'h' || e.key === 'H') {
        setZenMode((v) => !v);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        moveSelfTo(profileRef.current.x - 0.035);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        moveSelfTo(profileRef.current.x + 0.035);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fireAt, moveSelfTo]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    soundRef.current?.unlock();
    const hit = stageRef.current?.getCharacterAt(e.clientX, e.clientY);
    if (hit) {
      // Allow dragging self or local companion NPCs; remote peers can still be clicked to view wishes
      if (hit.isSelf || hit.isNpc) {
        const screenX = stageRef.current?.getCharacterScreenX(hit.id) ?? e.clientX;
        dragRef.current = {
          pointerId: e.pointerId,
          character: hit,
          startX: e.clientX,
          startY: e.clientY,
          grabOffsetX: e.clientX - screenX,
          moved: false,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unsupported
        }
        setCanvasCursor('grabbing');
        return;
      }
      setPopover({ character: hit, x: e.clientX, y: e.clientY });
      stageRef.current?.bounceCharacter(hit.id);
      return;
    }
    setPopover(null);

    // Tapping near the bottom waterfront deck walks your doll smoothly
    const hy = stageRef.current?.getHorizonY() || window.innerHeight * 0.72;
    if (e.clientY > hy + 18) {
      moveSelfTo(e.clientX / window.innerWidth);
      return;
    }

    fireAt(
      e.clientX / window.innerWidth,
      Math.min(0.56, Math.max(0.12, e.clientY / window.innerHeight)),
      1
    );
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (!drag.moved && dist > 6) {
        drag.moved = true;
        setPopover(null);
      }
      if (drag.moved) {
        const targetNormX = Math.max(
          0.06,
          Math.min(0.94, (e.clientX - drag.grabOffsetX) / Math.max(1, window.innerWidth))
        );
        stageRef.current?.setDraggingCharacter(drag.character.id, targetNormX, 18);
        if (drag.character.isSelf) {
          profileRef.current = { ...profileRef.current, x: targetNormX };
          if (walkSyncTimerRef.current) clearTimeout(walkSyncTimerRef.current);
          walkSyncTimerRef.current = setTimeout(() => {
            const p = { ...profileRef.current, x: targetNormX };
            setProfile(p);
            saveJson(KEYS.profile, p);
            plazaRef.current?.updateProfile(p);
          }, 220);
        } else if (drag.character.isNpc) {
          npcPositionsRef.current[drag.character.id] = targetNormX;
        }
      }
      return;
    }

    // Hover cursor feedback over draggable dolls vs remote peers vs sky
    const hovered = stageRef.current?.getCharacterAt(e.clientX, e.clientY);
    if (hovered) {
      setCanvasCursor(hovered.isSelf || hovered.isNpc ? 'grab' : 'pointer');
    } else {
      setCanvasCursor('crosshair');
    }
  };

  const finishCanvasDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (!drag.moved) {
      setPopover({ character: drag.character, x: e.clientX, y: e.clientY });
      stageRef.current?.bounceCharacter(drag.character.id);
    } else {
      const finalNormX = Math.max(
        0.06,
        Math.min(0.94, (e.clientX - drag.grabOffsetX) / Math.max(1, window.innerWidth))
      );
      stageRef.current?.setDraggingCharacter(null);
      if (drag.character.isSelf) {
        if (walkSyncTimerRef.current) clearTimeout(walkSyncTimerRef.current);
        setProfile((prev) => {
          const next = { ...prev, x: finalNormX };
          saveJson(KEYS.profile, next);
          plazaRef.current?.updateProfile(next);
          syncStageCharacters(next);
          return next;
        });
      } else if (drag.character.isNpc) {
        npcPositionsRef.current[drag.character.id] = finalNormX;
        syncStageCharacters();
      }
      setShowHint(false);
    }

    const hovered = stageRef.current?.getCharacterAt(e.clientX, e.clientY);
    setCanvasCursor(hovered ? (hovered.isSelf || hovered.isNpc ? 'grab' : 'pointer') : 'crosshair');
  };

  const handleSaveProfile = (draft: { avatarId: string; nickname: string; wish: string }) => {
    soundRef.current?.unlock();
    const av = getAvatarById(draft.avatarId);
    const next: UserProfile = {
      ...profile,
      avatarId: av.id,
      nickname: sanitizeText(draft.nickname, 14) || av.name,
      wish: sanitizeText(draft.wish, 60) || av.greeting,
    };
    setProfile(next);
    setHasSavedProfile(true);
    saveJson(KEYS.profile, next);
    setProfileOpen(false);
    syncStageCharacters(next);
    plazaRef.current?.updateProfile(next);

    const welcomeMsg = `大家好，我是 ${next.nickname}，2027 新年快乐！`;
    stageRef.current?.showBubble(peerIdRef.current, welcomeMsg, 4800);
    stageRef.current?.launchFirework({
      targetXNorm: Math.max(0.18, Math.min(0.82, next.x)),
      targetYNorm: 0.28,
      style: 'peony',
      colors: [...av.signatureColors],
      nickname: next.nickname,
      avatarId: av.id,
      characterId: peerIdRef.current,
    });
    plazaRef.current?.broadcastBubble(welcomeMsg);
    bumpLaunched(1);
    toast.success(`欢迎 ${next.nickname} 加入跨年广场`);
  };

  const handleSubmitWish = (raw: string) => {
    const text = sanitizeText(raw, 60);
    if (!text) return;
    soundRef.current?.unlock();
    const item: WishItem = {
      id: `w_${peerIdRef.current.slice(0, 5)}_${Date.now().toString(36)}`,
      avatarId: profile.avatarId,
      nickname: profile.nickname,
      text,
      likes: 1,
      ts: Date.now(),
    };
    addWish(item, true);
    stageRef.current?.showBubble(peerIdRef.current, text, 5600);
    stageRef.current?.launchWishLantern(item);
    pushDanmaku(item);
    plazaRef.current?.broadcastWish({ wishId: item.id, text, asLantern: true });
    const nextProf = { ...profile, wish: text };
    setProfile(nextProf);
    saveJson(KEYS.profile, nextProf);
    toast.success('心愿已化作霄灯飞向夜空');
  };

  const handleToggleLike = (id: string) => {
    const nextLiked = new Set(likedIds);
    const adding = !nextLiked.has(id);
    if (adding) nextLiked.add(id);
    else nextLiked.delete(id);
    setLikedIds(nextLiked);
    saveJson(KEYS.liked, Array.from(nextLiked));

    setWishes((prev) => {
      const next = prev.map((w) =>
        w.id === id ? { ...w, likes: Math.max(0, (w.likes || 0) + (adding ? 1 : -1)) } : w
      );
      saveJson(KEYS.wishes, next);
      return next;
    });
  };

  const drawFortune = (playAudio = true) => {
    const slip = FORTUNE_SLIPS[Math.floor(Math.random() * FORTUNE_SLIPS.length)];
    setFortune(slip);
    setFortuneShakeKey((k) => k + 1);
    saveJson(KEYS.fortune, slip);
    if (playAudio) soundRef.current?.playFortuneShake();
  };

  const capturePostcard = () => {
    setPostcardUrl(
      generatePostcardDataUrl({
        skyCanvas: canvasRef.current,
        profile,
        fortune,
        launchedCount,
        roomId,
      })
    );
  };

  const handleLeaveRoom = useCallback(() => {
    leftByUnloadRef.current = false;
    plazaRef.current?.leaveRoom('manual');
    setLeaveReason('manual');
    toast(`已退出房间「${roomId}」`);
  }, [roomId]);

  const handleRejoinRoom = useCallback(() => {
    leftByUnloadRef.current = false;
    lastActivityAtRef.current = Date.now();
    setLeaveReason(null);
    plazaRef.current?.rejoin();
    toast.success(`已重新加入房间「${roomId}」`);
  }, [roomId]);

  const startRehearsal = () => {
    soundRef.current?.unlock();
    if (rehearsalActiveRef.current) return;
    setProfileOpen(false);
    setWishOpen(false);
    setFortuneOpen(false);
    setPostcardOpen(false);
    setRoomOpen(false);
    setPopover(null);
    rehearsalActiveRef.current = true;
    rehearsalTimersRef.current.forEach((t) => clearTimeout(t));
    rehearsalTimersRef.current = [];

    for (let sec = 10; sec >= 1; sec--) {
      rehearsalTimersRef.current.push(
        setTimeout(() => {
          setRehearsal({ value: sec, sub: '2027 跨年倒计时预演', tickKey: sec });
          soundRef.current?.playCountdownTick(false);
        }, (10 - sec) * 1000)
      );
    }

    rehearsalTimersRef.current.push(
      setTimeout(() => {
        setRehearsal({ value: '2027 新年快乐', sub: '星光同行 · 愿所有心愿如期绽放', tickKey: 0 });
        soundRef.current?.playCountdownTick(true);
        stageRef.current?.triggerMidnightFinale();
        plazaRef.current?.broadcastCheer('finale');
        rehearsalTimersRef.current.push(
          setTimeout(() => {
            setRehearsal(null);
            rehearsalActiveRef.current = false;
          }, 5200)
        );
      }, 10000)
    );
  };

  return (
    <TipProvider>
      <div className="relative h-dvh w-full overflow-hidden bg-[#070B14]">
        <h1 className="sr-only">2026 至 2027 跨年星火广场</h1>

        <canvas
          ref={canvasRef}
          id="festival-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finishCanvasDrag}
          onPointerCancel={finishCanvasDrag}
          style={{ cursor: canvasCursor }}
          aria-label="2026至2027跨年互动烟花夜空"
          className="fixed inset-0 z-0 block h-full w-full touch-none"
        />

        {/* Upper-sky wish danmaku */}
        <div className="pointer-events-none fixed inset-x-0 top-28 z-10 h-32 overflow-hidden md:top-24 md:h-36">
          {danmakuList.map((dm) => (
            <div
              key={dm.uid}
              onAnimationEnd={() => setDanmakuList((prev) => prev.filter((x) => x.uid !== dm.uid))}
              style={{ top: dm.top, animationDuration: `${dm.duration}s` }}
              className="danmaku-pill absolute left-full inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#EADBBF]/25 bg-[#0F172B]/72 py-1 pl-1.5 pr-3 text-xs text-[#FAF3E3] backdrop-blur-sm"
            >
              <img
                src={getAvatarDataUrl(dm.avatarId, 2)}
                alt=""
                className="pixelated h-4 w-4 rounded-sm"
              />
              <span>
                {dm.nickname}：{dm.text}
              </span>
            </div>
          ))}
        </div>

        {/* Floating HUD */}
        {!zenMode && (
          <>
            <TopBar
              profile={profile}
              syncStatus={syncStatus}
              onlineCount={onlinePeers.length + 1}
              countdownLabel={countdownLabel}
              countdownText={countdownText}
              tzId={tzId}
              launchedCount={launchedCount}
              sfxEnabled={audioPrefs.sfxEnabled}
              sfxVolume={audioPrefs.sfxVolume}
              bgmEnabled={audioPrefs.bgmEnabled}
              bgmVolume={audioPrefs.bgmVolume}
              bgmTrack={audioPrefs.bgmTrack}
              customTrackName={customTrackName}
              onChangeTz={(tz) => {
                setTzId(tz);
                localStorage.setItem(KEYS.tz, tz);
                lastTickSecRef.current = -1;
              }}
              onRehearsal={startRehearsal}
              onOpenProfile={() => {
                setPopover(null);
                setProfileOpen(true);
              }}
              onOpenRoom={() => {
                setPopover(null);
                setRoomOpen(true);
              }}
              onToggleSfx={(enabled) => updateAudioPrefs({ sfxEnabled: enabled })}
              onChangeSfxVolume={(sfxVolume) => updateAudioPrefs({ sfxVolume })}
              onToggleBgm={(bgmEnabled) => updateAudioPrefs({ bgmEnabled })}
              onChangeBgmVolume={(bgmVolume) => updateAudioPrefs({ bgmVolume })}
              onChangeBgmTrack={(bgmTrack) => updateAudioPrefs({ bgmTrack, bgmEnabled: true })}
              onUploadCustomBgm={handleUploadCustomBgm}
              onClearCustomBgm={handleClearCustomBgm}
              onOpenWishes={() => {
                setPopover(null);
                setWishOpen(true);
              }}
              onOpenFortune={() => {
                setPopover(null);
                if (!fortune) drawFortune(true);
                setFortuneOpen(true);
              }}
              onOpenPostcard={() => {
                setPopover(null);
                capturePostcard();
                setPostcardOpen(true);
              }}
              onToggleZen={() => setZenMode(true)}
            />

            {syncStatus === 'left' && !profileOpen && (
              <div
                id="rejoin-banner"
                className="fixed left-1/2 top-[118px] z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-md border border-[#D8CBB3] bg-[#FAF5EB]/96 px-3.5 py-2 text-xs text-[#231E26] shadow-lg backdrop-blur-sm md:top-[108px]"
              >
                <span className="leading-snug">
                  {leaveReason === 'idle'
                    ? `超过 10 分钟未操作，已自动退出房间「${roomId}」`
                    : `已离开房间「${roomId}」`}
                </span>
                <button
                  type="button"
                  onClick={handleRejoinRoom}
                  className="cursor-pointer rounded-sm bg-[#D4433A] px-2.5 py-1 text-[11px] font-medium text-[#FFFDF8] transition hover:bg-[#BE362E]"
                >
                  重新加入房间
                </button>
              </div>
            )}

            {showHint && !profileOpen && syncStatus !== 'left' && (
              <div className="pointer-events-none fixed left-1/2 top-[112px] z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-[#EADBBF]/18 bg-[#0F172B]/65 px-3 py-1 text-[11px] text-[#E8DFCE] backdrop-blur-sm md:block">
                点击夜空放烟花 · 拖动小人换位置 · ← → 漫步 · Space 齐鸣
              </div>
            )}

            <CommandDock
              selectedStyle={selectedStyle}
              selectedTheme={selectedTheme}
              avatarId={profile.avatarId}
              onSelectStyle={(s) => {
                soundRef.current?.unlock();
                setSelectedStyle(s);
              }}
              onSelectTheme={(t) => {
                soundRef.current?.unlock();
                setSelectedTheme(t);
              }}
              onFireOne={() => fireAt(0.18 + Math.random() * 0.64, 0.16 + Math.random() * 0.28, 1)}
              onFireSalvo={() => fireAt(0.5, 0.26, 5)}
              onSubmitWish={handleSubmitWish}
            />
          </>
        )}

        {zenMode && (
          <button
            type="button"
            onClick={() => setZenMode(false)}
            className="fixed right-4 top-[max(16px,env(safe-area-inset-top))] z-30 flex cursor-pointer items-center gap-1.5 rounded-md border border-[#EADBBF]/25 bg-[#0F172B]/78 px-3 py-1.5 text-xs text-[#FAF3E3] backdrop-blur-sm transition hover:border-[#EADBBF]/45 hover:bg-[#17223D]/90"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>退出纯净模式</span>
          </button>
        )}

        {/* Rehearsal / Midnight Countdown Overlay */}
        {rehearsal && (
          <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center">
            <div
              key={rehearsal.tickKey}
              className={
                typeof rehearsal.value === 'number'
                  ? 'animate-count-pop text-[clamp(88px,18vw,176px)] font-bold leading-none tabular-nums text-[#F5EFE2] drop-shadow-[0_6px_40px_rgba(217,167,86,0.45)]'
                  : 'animate-count-pop font-serif text-[clamp(32px,6vw,58px)] font-semibold tracking-[0.16em] text-[#F5EFE2] drop-shadow-[0_4px_32px_rgba(217,167,86,0.5)]'
              }
            >
              {rehearsal.value}
            </div>
            <div className="mt-3 text-sm tracking-[0.16em] text-[#D9A756] drop-shadow">
              {rehearsal.sub}
            </div>
          </div>
        )}

        {/* Character Popover on Promenade Click */}
        {popover && !zenMode && (
          <PeerPopover character={popover.character} x={popover.x} y={popover.y} />
        )}

        {/* Modals & Drawers */}
        <ProfileDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          profile={profile}
          hasSavedProfile={hasSavedProfile}
          onSave={handleSaveProfile}
        />

        <WishSheet
          open={wishOpen}
          onOpenChange={setWishOpen}
          wishes={wishes}
          likedIds={likedIds}
          danmakuEnabled={danmakuEnabled}
          onToggleDanmaku={(v) => {
            setDanmakuEnabled(v);
            localStorage.setItem(KEYS.danmaku, String(v));
            if (!v) setDanmakuList([]);
          }}
          onSubmitWish={handleSubmitWish}
          onToggleLike={handleToggleLike}
        />

        <FortuneDialog
          open={fortuneOpen}
          onOpenChange={setFortuneOpen}
          fortune={fortune}
          shakeKey={fortuneShakeKey}
          onRedraw={() => drawFortune(true)}
          onFireLucky={() => {
            if (!fortune) return;
            setFortuneOpen(false);
            setSelectedStyle(fortune.luckyStyle);
            fireAt(0.5, 0.24, 3, fortune.luckyStyle);
            toast.success(`已燃放开运烟花「${fortune.luckyStyleLabel}」`);
          }}
        />

        <PostcardDialog
          open={postcardOpen}
          onOpenChange={setPostcardOpen}
          previewUrl={postcardUrl}
          nickname={profile.nickname}
          onRefresh={capturePostcard}
        />

        <RoomDialog
          open={roomOpen}
          onOpenChange={setRoomOpen}
          roomId={roomId}
          syncStatus={syncStatus}
          brokerName={brokerName}
          onlineCount={onlinePeers.length + 1}
          companionsEnabled={companionsEnabled}
          onSwitchRoom={(raw) => {
            lastActivityAtRef.current = Date.now();
            setLeaveReason(null);
            leftByUnloadRef.current = false;
            const clean = plazaRef.current?.switchRoom(raw) || sanitizeRoomId(raw);
            setRoomId(clean);
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set('room', clean);
            window.history.replaceState({}, '', nextUrl.toString());
            toast.success(`已切换至房间「${clean}」`);
          }}
          onCopyInvite={async () => {
            const shareUrl = new URL(window.location.href);
            shareUrl.searchParams.set('room', roomId);
            try {
              await navigator.clipboard.writeText(shareUrl.toString());
              toast.success('已复制好友邀请链接');
            } catch {
              toast(`房间暗号：${roomId}`);
            }
          }}
          onReconnect={() => {
            lastActivityAtRef.current = Date.now();
            setLeaveReason(null);
            leftByUnloadRef.current = false;
            plazaRef.current?.reconnectNow();
            toast('正在重新连接公共节点…');
          }}
          onLeaveRoom={handleLeaveRoom}
          onRejoinRoom={handleRejoinRoom}
          onToggleCompanions={(v) => {
            setCompanionsEnabled(v);
            localStorage.setItem(KEYS.companions, String(v));
            syncStageCharacters(undefined, undefined, v);
          }}
        />

        <Toaster
          position="bottom-center"
          theme="light"
          offset={{ bottom: 88 }}
          mobileOffset={{ bottom: 132 }}
          toastOptions={{
            style: {
              background: '#FAF5EB',
              border: '1px solid #D8CBB3',
              color: '#231E26',
              fontSize: '12px',
              boxShadow: '0 12px 32px rgba(4, 8, 20, 0.35)',
            },
          }}
        />
      </div>
    </TipProvider>
  );
}
export default App;
