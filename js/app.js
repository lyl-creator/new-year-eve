// Application controller connecting avatars, sound, realtime sync, fireworks stage, and all festive features.

import { AVATARS, GAMES, getAvatarById, getAvatarDataUrl } from './avatars.js';
import { SoundEngine } from './audio.js';
import {
  COLOR_THEMES,
  FIREWORK_STYLES,
  FestivalStage,
  resolveFireworkColors,
} from './fireworks.js';
import { FESTIVAL_COMPANIONS, RealtimePlaza, sanitizeRoomId, sanitizeText } from './realtime.js';
import {
  FORTUNE_SLIPS,
  PRESET_WISHES,
  RANDOM_NICKNAMES,
  STARTER_WISHES,
  TIMEZONES,
  computeCountdown,
  generatePostcardDataUrl,
  pad2,
} from './features.js';

const STORAGE_KEYS = {
  profile: 'nye2027_profile_v1',
  wishes: 'nye2027_wishes_v1',
  liked: 'nye2027_liked_v1',
  fortune: 'nye2027_fortune_v1',
  launched: 'nye2027_launched_v1',
  tz: 'nye2027_tz_v1',
  peerId: 'nye2027_peer_id_v1',
  danmaku: 'nye2027_danmaku_v1',
  companions: 'nye2027_companions_v1',
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore quota errors
  }
}

function getOrCreatePeerId() {
  const existing = localStorage.getItem(STORAGE_KEYS.peerId);
  if (existing && existing.length >= 6) return existing;
  const fresh = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
  try {
    localStorage.setItem(STORAGE_KEYS.peerId, fresh);
  } catch {
    // ignore
  }
  return fresh;
}

// ---------- State ----------
const peerId = getOrCreatePeerId();
const urlParams = new URLSearchParams(window.location.search);
const initialRoom = sanitizeRoomId(urlParams.get('room') || 'global-2027');

const savedProfile = loadJson(STORAGE_KEYS.profile, null);
const state = {
  profile: savedProfile || {
    avatarId: 'aether',
    nickname: '星辉旅人',
    wish: getAvatarById('aether').greeting,
    x: 0.42,
  },
  hasSavedProfile: Boolean(savedProfile),
  selectedGameTab: getAvatarById((savedProfile && savedProfile.avatarId) || 'aether').game,
  draftAvatarId: (savedProfile && savedProfile.avatarId) || 'aether',
  selectedStyle: 'chrysanthemum',
  selectedTheme: 'signature',
  tzId: localStorage.getItem(STORAGE_KEYS.tz) || 'UTC+8',
  launchedCount: Number(localStorage.getItem(STORAGE_KEYS.launched)) || 0,
  wishes: loadJson(STORAGE_KEYS.wishes, STARTER_WISHES),
  likedIds: new Set(loadJson(STORAGE_KEYS.liked, [])),
  fortune: loadJson(STORAGE_KEYS.fortune, null),
  danmakuEnabled: localStorage.getItem(STORAGE_KEYS.danmaku) !== 'false',
  companionsEnabled: localStorage.getItem(STORAGE_KEYS.companions) !== 'false',
  onlinePeers: [],
  syncStatus: 'connecting',
  brokerName: 'EMQX 公共节点',
  rehearsalActive: false,
  rehearsalTimers: [],
  midnightCelebratedTz: new Set(),
  lastCountdownTickSec: -1,
  popoverPeerId: null,
  currentPostcardUrl: '',
};

// ---------- DOM Elements ----------
const el = {
  canvas: document.getElementById('festival-canvas'),
  danmakuLayer: document.getElementById('danmaku-layer'),
  dock: document.getElementById('control-dock'),
  skyHint: document.getElementById('sky-hint'),
  toast: document.getElementById('toast'),

  openProfileBtn: document.getElementById('open-profile-btn'),
  hudAvatarImg: document.getElementById('hud-avatar-img'),
  hudNickname: document.getElementById('hud-nickname'),
  hudCharTitle: document.getElementById('hud-char-title'),

  openRoomBtn: document.getElementById('open-room-btn'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),

  countdownLabel: document.getElementById('countdown-label'),
  tzSelect: document.getElementById('tz-select'),
  countdownDigits: document.getElementById('countdown-digits'),
  launchedStat: document.getElementById('launched-stat'),
  rehearsalBtn: document.getElementById('rehearsal-btn'),

  toggleSoundBtn: document.getElementById('toggle-sound-btn'),
  soundIcon: document.getElementById('sound-icon'),
  openWishBtn: document.getElementById('open-wish-btn'),
  openFortuneBtn: document.getElementById('open-fortune-btn'),
  openPostcardBtn: document.getElementById('open-postcard-btn'),
  toggleZenBtn: document.getElementById('toggle-zen-btn'),
  exitZenBtn: document.getElementById('exit-zen-btn'),

  rehearsalOverlay: document.getElementById('rehearsal-overlay'),
  rehearsalContent: document.getElementById('rehearsal-content'),

  styleChips: document.getElementById('style-chips'),
  colorSwatches: document.getElementById('color-swatches'),
  quickWishForm: document.getElementById('quick-wish-form'),
  quickWishInput: document.getElementById('quick-wish-input'),
  fireSalvoBtn: document.getElementById('fire-salvo-btn'),
  fireOneBtn: document.getElementById('fire-one-btn'),

  peerPopover: document.getElementById('peer-popover'),
  peerPopImg: document.getElementById('peer-pop-img'),
  peerPopName: document.getElementById('peer-pop-name'),
  peerPopRole: document.getElementById('peer-pop-role'),
  peerPopWish: document.getElementById('peer-pop-wish'),

  profileModal: document.getElementById('profile-modal'),
  closeProfileBtn: document.getElementById('close-profile-btn'),
  gameTabs: document.getElementById('game-tabs'),
  avatarGrid: document.getElementById('avatar-grid'),
  previewAvatarImg: document.getElementById('preview-avatar-img'),
  previewCharName: document.getElementById('preview-char-name'),
  previewCharMeta: document.getElementById('preview-char-meta'),
  previewCharQuote: document.getElementById('preview-char-quote'),
  nicknameInput: document.getElementById('nickname-input'),
  randomNameBtn: document.getElementById('random-name-btn'),
  profileWishInput: document.getElementById('profile-wish-input'),
  saveProfileBtn: document.getElementById('save-profile-btn'),

  drawerBackdrop: document.getElementById('drawer-backdrop'),
  wishDrawer: document.getElementById('wish-drawer'),
  closeWishBtn: document.getElementById('close-wish-btn'),
  danmakuToggle: document.getElementById('danmaku-toggle'),
  wishCountLabel: document.getElementById('wish-count-label'),
  drawerWishForm: document.getElementById('drawer-wish-form'),
  drawerWishInput: document.getElementById('drawer-wish-input'),
  presetWishRow: document.getElementById('preset-wish-row'),
  wishList: document.getElementById('wish-list'),

  fortuneModal: document.getElementById('fortune-modal'),
  closeFortuneBtn: document.getElementById('close-fortune-btn'),
  fortuneCard: document.getElementById('fortune-card'),
  fortuneSeal: document.getElementById('fortune-seal'),
  fortuneTitle: document.getElementById('fortune-title'),
  fortuneVerse: document.getElementById('fortune-verse'),
  fortuneLuck: document.getElementById('fortune-luck'),
  fortuneStyle: document.getElementById('fortune-style'),
  fortuneCompanion: document.getElementById('fortune-companion'),
  redrawFortuneBtn: document.getElementById('redraw-fortune-btn'),
  fireFortuneBtn: document.getElementById('fire-fortune-btn'),

  postcardModal: document.getElementById('postcard-modal'),
  closePostcardBtn: document.getElementById('close-postcard-btn'),
  postcardPreviewImg: document.getElementById('postcard-preview-img'),
  refreshPostcardBtn: document.getElementById('refresh-postcard-btn'),
  downloadPostcardBtn: document.getElementById('download-postcard-btn'),

  roomModal: document.getElementById('room-modal'),
  closeRoomBtn: document.getElementById('close-room-btn'),
  roomModalDot: document.getElementById('room-modal-dot'),
  roomModalStatus: document.getElementById('room-modal-status'),
  roomModalDesc: document.getElementById('room-modal-desc'),
  roomIdInput: document.getElementById('room-id-input'),
  switchRoomBtn: document.getElementById('switch-room-btn'),
  copyRoomLinkBtn: document.getElementById('copy-room-link-btn'),
  reconnectBtn: document.getElementById('reconnect-btn'),
  companionToggle: document.getElementById('companion-toggle'),
};

// ---------- Core Subsystems ----------
const sound = new SoundEngine();
const stage = new FestivalStage(el.canvas, { sound });

const plaza = new RealtimePlaza({
  peerId,
  roomId: initialRoom,
  profile: state.profile,
  onStatusChange: (status, brokerName) => {
    state.syncStatus = status;
    state.brokerName = brokerName;
    renderStatusUI();
  },
  onPeersChange: (peers) => {
    state.onlinePeers = peers;
    syncStageCharacters();
    renderStatusUI();
  },
  onEvent: (kind, payload) => {
    if (kind === 'firework') {
      const count = payload.count || 1;
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const jx = count > 1 ? (Math.random() - 0.5) * 0.24 : 0;
          const jy = count > 1 ? (Math.random() - 0.5) * 0.14 : 0;
          stage.launchFirework({
            targetXNorm: payload.targetX + jx,
            targetYNorm: payload.targetY + jy,
            style: payload.style,
            colors: payload.colors,
            nickname: payload.nickname,
            avatarId: payload.avatarId,
            characterId: payload.peerId,
            playAudio: true,
          });
        }, i * 160);
      }
    } else if (kind === 'wish') {
      const wishObj = {
        id: payload.wishId || `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        avatarId: payload.avatarId,
        nickname: payload.nickname,
        text: payload.text,
        likes: 0,
        ts: payload.ts || Date.now(),
      };
      addWishToList(wishObj, false);
      stage.showBubble(payload.peerId, payload.text, 5600);
      if (payload.asLantern) {
        stage.launchWishLantern(wishObj);
      }
      spawnDanmaku(wishObj);
    } else if (kind === 'bubble') {
      stage.showBubble(payload.peerId, payload.text, 5200);
    } else if (kind === 'cheer') {
      stage.bounceCharacter(payload.peerId);
    }
  },
});

// ---------- Toast Helper ----------
let toastTimer = null;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove('is-visible');
  }, 2400);
}

// ---------- Promenade Sync ----------
function syncStageCharacters() {
  const selfChar = {
    id: peerId,
    avatarId: state.profile.avatarId,
    nickname: state.profile.nickname,
    x: state.profile.x,
    wish: state.profile.wish,
    isSelf: true,
    isNpc: false,
  };
  const showCompanions = state.companionsEnabled && state.onlinePeers.length < 4;
  const npcList = showCompanions ? FESTIVAL_COMPANIONS : [];
  stage.setCharacters([...npcList, ...state.onlinePeers, selfChar]);
}

// ---------- UI Rendering ----------
function renderHudProfile() {
  const avatar = getAvatarById(state.profile.avatarId);
  el.hudAvatarImg.src = getAvatarDataUrl(avatar.id, 3);
  el.hudNickname.textContent = state.profile.nickname || avatar.name;
  el.hudCharTitle.textContent = `${avatar.gameLabel} · ${avatar.name}`;
  el.launchedStat.textContent = `今夜已绽放 ${state.launchedCount} 朵`;
}

function renderStatusUI() {
  const realCount = state.onlinePeers.length + 1;
  const dotClass =
    state.syncStatus === 'live'
      ? 'status-dot is-live'
      : state.syncStatus === 'connecting'
        ? 'status-dot is-connecting'
        : 'status-dot is-local';

  el.statusDot.className = dotClass;
  el.roomModalDot.className = dotClass;

  if (state.syncStatus === 'live') {
    el.statusText.textContent = `实时同屏 · ${realCount}人`;
    el.roomModalStatus.textContent = `已连接 ${state.brokerName}（全服实时）`;
    el.roomModalDesc.textContent = `当前房间「${plaza.roomId}」在线 ${realCount} 人。你放出的烟花、霄灯和心愿会实时出现在同一房间所有人的夜空中。`;
  } else if (state.syncStatus === 'connecting') {
    el.statusText.textContent = `连线中 · ${realCount}人`;
    el.roomModalStatus.textContent = `正在连接 ${state.brokerName}……`;
    el.roomModalDesc.textContent = '连接期间仍可与本机多标签页即时同步，或与节日同伴先放烟花。';
  } else {
    el.statusText.textContent = `本地模式 · ${realCount}人`;
    el.roomModalStatus.textContent = '公共实时节点暂不可达，已切换本地模式';
    el.roomModalDesc.textContent = '你依然可以自由放烟花、放飞霄灯、抽开运签、生成明信片，同时支持同一浏览器多标签页同步。点击“重连节点”可再次尝试联机。';
  }
}

function renderFireworkControls() {
  el.styleChips.textContent = '';
  FIREWORK_STYLES.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `style-chip${s.id === state.selectedStyle ? ' is-active' : ''}`;
    btn.textContent = s.label;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(s.id === state.selectedStyle));
    btn.addEventListener('click', () => {
      sound.unlock();
      state.selectedStyle = s.id;
      renderFireworkControls();
    });
    el.styleChips.appendChild(btn);
  });

  el.colorSwatches.textContent = '';
  COLOR_THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${t.id === state.selectedTheme ? ' is-active' : ''}`;
    btn.title = t.label;
    btn.setAttribute('aria-label', t.label);
    const cols = resolveFireworkColors(t.id, state.profile.avatarId);
    btn.style.background = `linear-gradient(135deg, ${cols[0]} 0%, ${cols[1] || cols[0]} 100%)`;
    btn.addEventListener('click', () => {
      sound.unlock();
      state.selectedTheme = t.id;
      renderFireworkControls();
    });
    el.colorSwatches.appendChild(btn);
  });
}

function renderTimezones() {
  el.tzSelect.textContent = '';
  TIMEZONES.forEach((tz) => {
    const opt = document.createElement('option');
    opt.value = tz.id;
    opt.textContent = tz.label;
    if (tz.id === state.tzId) opt.selected = true;
    el.tzSelect.appendChild(opt);
  });
}

// ---------- Profile Modal ----------
function renderProfileModalContent() {
  el.gameTabs.textContent = '';
  GAMES.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `game-tab${g.id === state.selectedGameTab ? ' is-active' : ''}`;
    btn.textContent = g.label;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(g.id === state.selectedGameTab));
    btn.addEventListener('click', () => {
      state.selectedGameTab = g.id;
      renderProfileModalContent();
    });
    el.gameTabs.appendChild(btn);
  });

  el.avatarGrid.textContent = '';
  const list = AVATARS.filter((a) => a.game === state.selectedGameTab);
  list.forEach((a) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `avatar-tile${a.id === state.draftAvatarId ? ' is-selected' : ''}`;
    tile.setAttribute('role', 'option');
    tile.setAttribute('aria-selected', String(a.id === state.draftAvatarId));

    const img = document.createElement('img');
    img.src = getAvatarDataUrl(a.id, 4);
    img.alt = a.name;

    const label = document.createElement('span');
    label.className = 'avatar-tile-name';
    label.textContent = a.name;

    tile.appendChild(img);
    tile.appendChild(label);
    tile.addEventListener('click', () => {
      state.draftAvatarId = a.id;
      if (!el.profileWishInput.value.trim() || AVATARS.some((x) => x.greeting === el.profileWishInput.value.trim())) {
        el.profileWishInput.value = a.greeting;
      }
      renderProfileModalContent();
    });
    el.avatarGrid.appendChild(tile);
  });

  const active = getAvatarById(state.draftAvatarId);
  el.previewAvatarImg.src = getAvatarDataUrl(active.id, 5);
  el.previewCharName.textContent = active.name;
  el.previewCharMeta.textContent = `${active.gameLabel} · ${active.title}`;
  el.previewCharQuote.textContent = `“${active.greeting}”`;
}

function openProfileModal() {
  closeAllOverlays();
  state.draftAvatarId = state.profile.avatarId;
  state.selectedGameTab = getAvatarById(state.profile.avatarId).game;
  el.nicknameInput.value = state.profile.nickname;
  el.profileWishInput.value = state.profile.wish;
  el.saveProfileBtn.textContent = state.hasSavedProfile ? '保存并回到广场' : '步入跨年广场';
  renderProfileModalContent();
  el.profileModal.classList.add('is-open');
}

function saveProfileAndEnter() {
  sound.unlock();
  const avatar = getAvatarById(state.draftAvatarId);
  const nickname = sanitizeText(el.nicknameInput.value, 14) || avatar.name;
  const wish = sanitizeText(el.profileWishInput.value, 60) || avatar.greeting;

  state.profile = {
    ...state.profile,
    avatarId: avatar.id,
    nickname,
    wish,
  };
  state.hasSavedProfile = true;
  saveJson(STORAGE_KEYS.profile, state.profile);

  el.profileModal.classList.remove('is-open');
  renderHudProfile();
  renderFireworkControls();
  syncStageCharacters();
  plaza.updateProfile(state.profile);

  // Welcome salute!
  stage.showBubble(peerId, `大家好，我是 ${nickname}，2027 新年快乐！`, 4800);
  stage.launchFirework({
    targetXNorm: Math.max(0.18, Math.min(0.82, state.profile.x)),
    targetYNorm: 0.28,
    style: 'peony',
    colors: avatar.signatureColors,
    nickname,
    avatarId: avatar.id,
    characterId: peerId,
  });
  plaza.broadcastBubble(`大家好，我是 ${nickname}，2027 新年快乐！`);
  incrementLaunched(1);
}

// ---------- Wish Wall & Danmaku ----------
function formatRelativeTime(ts) {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}小时前`;
  return '更早';
}

function renderWishList() {
  el.wishCountLabel.textContent = `共 ${state.wishes.length} 条心愿`;
  el.wishList.textContent = '';

  state.wishes.forEach((w) => {
    const card = document.createElement('div');
    card.className = 'wish-card';

    const img = document.createElement('img');
    img.src = getAvatarDataUrl(w.avatarId, 3);
    img.alt = w.nickname;

    const body = document.createElement('div');
    body.className = 'wish-card-body';

    const head = document.createElement('div');
    head.className = 'wish-card-head';

    const author = document.createElement('span');
    author.className = 'wish-author';
    author.textContent = w.nickname;

    const time = document.createElement('span');
    time.className = 'wish-time';
    time.textContent = formatRelativeTime(w.ts || Date.now());

    head.appendChild(author);
    head.appendChild(time);

    const text = document.createElement('p');
    text.className = 'wish-text';
    text.textContent = w.text;

    const likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    const isLiked = state.likedIds.has(w.id);
    likeBtn.className = `wish-like-btn${isLiked ? ' is-liked' : ''}`;
    likeBtn.textContent = `✨ 点亮 ${w.likes || 0}`;
    likeBtn.addEventListener('click', () => {
      if (state.likedIds.has(w.id)) {
        state.likedIds.delete(w.id);
        w.likes = Math.max(0, (w.likes || 1) - 1);
      } else {
        state.likedIds.add(w.id);
        w.likes = (w.likes || 0) + 1;
      }
      saveJson(STORAGE_KEYS.liked, Array.from(state.likedIds));
      saveJson(STORAGE_KEYS.wishes, state.wishes);
      renderWishList();
    });

    body.appendChild(head);
    body.appendChild(text);
    body.appendChild(likeBtn);
    card.appendChild(img);
    card.appendChild(body);
    el.wishList.appendChild(card);
  });
}

function renderPresetWishes() {
  el.presetWishRow.textContent = '';
  PRESET_WISHES.forEach((txt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip';
    btn.textContent = txt.length > 14 ? `${txt.slice(0, 14)}…` : txt;
    btn.addEventListener('click', () => {
      el.drawerWishInput.value = txt;
      el.drawerWishInput.focus();
    });
    el.presetWishRow.appendChild(btn);
  });
}

function addWishToList(wishObj, persist = true) {
  if (state.wishes.some((w) => w.id === wishObj.id)) return;
  state.wishes.unshift(wishObj);
  if (state.wishes.length > 80) state.wishes.length = 80;
  if (persist) saveJson(STORAGE_KEYS.wishes, state.wishes);
  renderWishList();
}

function spawnDanmaku(wishObj) {
  if (!state.danmakuEnabled) return;
  if (el.danmakuLayer.childElementCount > 10) return;

  const item = document.createElement('div');
  item.className = 'danmaku-item';
  item.style.top = `${Math.floor(Math.random() * 112)}px`;
  item.style.animationDuration = `${11 + Math.random() * 6}s`;

  const img = document.createElement('img');
  img.src = getAvatarDataUrl(wishObj.avatarId, 2);
  img.alt = '';

  const span = document.createElement('span');
  span.textContent = `${wishObj.nickname}：${wishObj.text}`;

  item.appendChild(img);
  item.appendChild(span);
  el.danmakuLayer.appendChild(item);

  item.addEventListener('animationend', () => {
    item.remove();
  });
}

function submitWish(rawText, asLantern = true) {
  const text = sanitizeText(rawText, 60);
  if (!text) {
    showToast('先写一句 2027 新年愿望吧');
    return;
  }
  sound.unlock();
  const wishObj = {
    id: `w_${peerId.slice(0, 5)}_${Date.now().toString(36)}`,
    avatarId: state.profile.avatarId,
    nickname: state.profile.nickname,
    text,
    likes: 1,
    ts: Date.now(),
  };

  addWishToList(wishObj, true);
  stage.showBubble(peerId, text, 5600);
  if (asLantern) stage.launchWishLantern(wishObj);
  spawnDanmaku(wishObj);
  plaza.broadcastWish({ wishId: wishObj.id, text, asLantern });
  state.profile.wish = text;
  saveJson(STORAGE_KEYS.profile, state.profile);
  showToast('心愿已化作霄灯飞向夜空');
}

// ---------- Fortune Slip ----------
function drawFortune(animate = true) {
  const slip = FORTUNE_SLIPS[Math.floor(Math.random() * FORTUNE_SLIPS.length)];
  state.fortune = slip;
  saveJson(STORAGE_KEYS.fortune, slip);
  renderFortune(slip, animate);
  if (animate) sound.playFortuneShake();
}

function renderFortune(slip, animate = false) {
  if (!slip) return;
  const companion = getAvatarById(slip.companionId);
  el.fortuneSeal.textContent = slip.rank;
  el.fortuneTitle.textContent = slip.title;
  el.fortuneVerse.textContent = slip.verse.join('\n');
  el.fortuneVerse.style.whiteSpace = 'pre-line';
  el.fortuneLuck.textContent = slip.luck;
  el.fortuneStyle.textContent = slip.luckyStyleLabel;
  el.fortuneCompanion.textContent = `${companion.gameLabel} · ${companion.name}`;

  if (animate) {
    el.fortuneCard.classList.remove('is-shaking');
    void el.fortuneCard.offsetWidth;
    el.fortuneCard.classList.add('is-shaking');
  }
}

// ---------- Postcard ----------
function refreshPostcard() {
  const url = generatePostcardDataUrl({
    skyCanvas: el.canvas,
    profile: state.profile,
    fortune: state.fortune,
    launchedCount: state.launchedCount,
    roomId: plaza.roomId,
  });
  state.currentPostcardUrl = url;
  el.postcardPreviewImg.src = url;
}

// ---------- Fireworks Launching ----------
function incrementLaunched(amount = 1) {
  state.launchedCount += amount;
  try {
    localStorage.setItem(STORAGE_KEYS.launched, String(state.launchedCount));
  } catch {
    // ignore
  }
  el.launchedStat.textContent = `今夜已绽放 ${state.launchedCount} 朵`;
}

function fireAt(targetXNorm, targetYNorm, count = 1, customStyle = null) {
  sound.unlock();
  el.skyHint.classList.add('is-hidden');

  const style = customStyle || state.selectedStyle;
  const colors = resolveFireworkColors(state.selectedTheme, state.profile.avatarId);

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const jx = count > 1 ? (Math.random() - 0.5) * 0.28 : 0;
      const jy = count > 1 ? (Math.random() - 0.5) * 0.14 : 0;
      const fx = Math.max(0.08, Math.min(0.92, targetXNorm + jx));
      const fy = Math.max(0.12, Math.min(0.56, targetYNorm + jy));
      stage.launchFirework({
        targetXNorm: fx,
        targetYNorm: fy,
        style,
        colors,
        nickname: i === 0 ? state.profile.nickname : '',
        avatarId: state.profile.avatarId,
        characterId: peerId,
        playAudio: true,
      });
    }, i * 165);
  }

  plaza.broadcastFirework({
    targetX: targetXNorm,
    targetY: targetYNorm,
    style,
    themeId: state.selectedTheme,
    colors,
    count,
  });
  incrementLaunched(count);
}

// ---------- Countdown & Rehearsal ----------
function showRehearsalFrame(numOrText, subtitle = '') {
  el.rehearsalContent.textContent = '';
  if (typeof numOrText === 'number') {
    const numEl = document.createElement('div');
    numEl.className = 'rehearsal-number';
    numEl.textContent = String(numOrText);
    el.rehearsalContent.appendChild(numEl);
    if (subtitle) {
      const sub = document.createElement('div');
      sub.className = 'rehearsal-sub';
      sub.textContent = subtitle;
      el.rehearsalContent.appendChild(sub);
    }
  } else {
    const title = document.createElement('div');
    title.className = 'rehearsal-title';
    title.textContent = numOrText;
    el.rehearsalContent.appendChild(title);
    if (subtitle) {
      const sub = document.createElement('div');
      sub.className = 'rehearsal-sub';
      sub.textContent = subtitle;
      el.rehearsalContent.appendChild(sub);
    }
  }
  el.rehearsalOverlay.classList.add('is-visible');
}

function hideRehearsalOverlay() {
  el.rehearsalOverlay.classList.remove('is-visible');
}

function startRehearsal() {
  sound.unlock();
  if (state.rehearsalActive) return;
  closeAllOverlays();
  state.rehearsalActive = true;
  state.rehearsalTimers.forEach((t) => clearTimeout(t));
  state.rehearsalTimers = [];

  for (let sec = 10; sec >= 1; sec--) {
    const delay = (10 - sec) * 1000;
    const tid = setTimeout(() => {
      showRehearsalFrame(sec, '2027 跨年倒计时预演');
      sound.playCountdownTick(false);
    }, delay);
    state.rehearsalTimers.push(tid);
  }

  const finaleTid = setTimeout(() => {
    showRehearsalFrame('2027 新年快乐', '星光同行 · 愿所有心愿如期绽放');
    sound.playCountdownTick(true);
    stage.triggerMidnightFinale();
    plaza.broadcastCheer('finale');
    const clearTid = setTimeout(() => {
      hideRehearsalOverlay();
      state.rehearsalActive = false;
    }, 5400);
    state.rehearsalTimers.push(clearTid);
  }, 10000);
  state.rehearsalTimers.push(finaleTid);
}

function updateCountdownLoop() {
  const c = computeCountdown(Date.now(), state.tzId);
  if (!c.reached) {
    el.countdownLabel.textContent = '距离 2027 年';
    const dayPrefix = c.days > 0 ? `${c.days}天 ` : '';
    el.countdownDigits.textContent = `${dayPrefix}${pad2(c.hours)}:${pad2(c.minutes)}:${pad2(c.seconds)}`;

    if (c.inFinalTen && !state.rehearsalActive) {
      showRehearsalFrame(c.finalSecondsLeft, '迎接 2027 年');
      if (state.lastCountdownTickSec !== c.finalSecondsLeft) {
        state.lastCountdownTickSec = c.finalSecondsLeft;
        sound.playCountdownTick(false);
      }
    }
  } else {
    el.countdownLabel.textContent = '2027 新年快乐';
    el.countdownDigits.textContent = `已开启 ${c.days > 0 ? `${c.days}天 ` : ''}${pad2(c.hours)}:${pad2(c.minutes)}:${pad2(c.seconds)}`;
    if (!state.midnightCelebratedTz.has(state.tzId) && Math.abs(c.diffMs) < 12000) {
      state.midnightCelebratedTz.add(state.tzId);
      showRehearsalFrame('2027 新年快乐', '愿此行终抵群星，岁岁平安喜乐');
      sound.playCountdownTick(true);
      stage.triggerMidnightFinale();
      setTimeout(() => {
        if (!state.rehearsalActive) hideRehearsalOverlay();
      }, 6500);
    }
  }
}

// ---------- Overlays & Popovers ----------
function closeAllOverlays() {
  el.profileModal.classList.remove('is-open');
  el.fortuneModal.classList.remove('is-open');
  el.postcardModal.classList.remove('is-open');
  el.roomModal.classList.remove('is-open');
  el.wishDrawer.classList.remove('is-open');
  el.drawerBackdrop.classList.remove('is-open');
  el.peerPopover.classList.remove('is-open');
  state.popoverPeerId = null;
}

function openPeerPopover(character, clientX, clientY) {
  const avatar = getAvatarById(character.avatarId);
  el.peerPopImg.src = getAvatarDataUrl(avatar.id, 4);
  el.peerPopName.textContent = character.isSelf ? `${character.nickname}（我）` : character.nickname;
  el.peerPopRole.textContent = `${avatar.gameLabel} · ${avatar.name}${character.isNpc ? ' · 节日同伴' : ''}`;
  el.peerPopWish.textContent = character.wish || avatar.greeting;

  const px = Math.max(12, Math.min(window.innerWidth - 262, clientX - 124));
  const py = Math.max(76, Math.min(window.innerHeight - 240, clientY - 128));
  el.peerPopover.style.left = `${px}px`;
  el.peerPopover.style.top = `${py}px`;
  el.peerPopover.classList.add('is-open');
  state.popoverPeerId = character.id;
}

// ---------- Dock Measurement (keeps pixel characters completely clear of bottom dock) ----------
function updateDockSafeHeight() {
  if (document.body.classList.contains('zen-mode')) {
    stage.setDockSafeHeight(38);
    return;
  }
  const rect = el.dock.getBoundingClientRect();
  stage.setDockSafeHeight(Math.max(88, window.innerHeight - rect.top + 18));
}

// ---------- Event Listeners ----------
el.openProfileBtn.addEventListener('click', openProfileModal);
el.closeProfileBtn.addEventListener('click', () => el.profileModal.classList.remove('is-open'));
el.saveProfileBtn.addEventListener('click', saveProfileAndEnter);
el.randomNameBtn.addEventListener('click', () => {
  el.nicknameInput.value = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
});

el.openWishBtn.addEventListener('click', () => {
  closeAllOverlays();
  renderWishList();
  el.drawerBackdrop.classList.add('is-open');
  el.wishDrawer.classList.add('is-open');
});
el.closeWishBtn.addEventListener('click', closeAllOverlays);
el.drawerBackdrop.addEventListener('click', closeAllOverlays);

el.danmakuToggle.checked = state.danmakuEnabled;
el.danmakuToggle.addEventListener('change', () => {
  state.danmakuEnabled = el.danmakuToggle.checked;
  localStorage.setItem(STORAGE_KEYS.danmaku, String(state.danmakuEnabled));
  if (!state.danmakuEnabled) el.danmakuLayer.textContent = '';
});

el.quickWishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = el.quickWishInput.value;
  if (!val.trim()) return;
  submitWish(val, true);
  el.quickWishInput.value = '';
});

el.drawerWishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = el.drawerWishInput.value;
  if (!val.trim()) return;
  submitWish(val, true);
  el.drawerWishInput.value = '';
});

el.openFortuneBtn.addEventListener('click', () => {
  closeAllOverlays();
  if (!state.fortune) drawFortune(true);
  else renderFortune(state.fortune, false);
  el.fortuneModal.classList.add('is-open');
});
el.closeFortuneBtn.addEventListener('click', () => el.fortuneModal.classList.remove('is-open'));
el.redrawFortuneBtn.addEventListener('click', () => drawFortune(true));
el.fireFortuneBtn.addEventListener('click', () => {
  if (!state.fortune) return;
  const lucky = state.fortune;
  el.fortuneModal.classList.remove('is-open');
  state.selectedStyle = lucky.luckyStyle || 'chrysanthemum';
  renderFireworkControls();
  fireAt(0.5, 0.24, 3, lucky.luckyStyle);
  showToast(`已为你燃放幸运烟花「${lucky.luckyStyleLabel}」`);
});

el.openPostcardBtn.addEventListener('click', () => {
  closeAllOverlays();
  refreshPostcard();
  el.postcardModal.classList.add('is-open');
});
el.closePostcardBtn.addEventListener('click', () => el.postcardModal.classList.remove('is-open'));
el.refreshPostcardBtn.addEventListener('click', refreshPostcard);
el.downloadPostcardBtn.addEventListener('click', () => {
  if (!state.currentPostcardUrl) return;
  const a = document.createElement('a');
  a.href = state.currentPostcardUrl;
  a.download = `2027-crossyear-postcard-${state.profile.nickname || 'traveler'}.png`;
  a.click();
  showToast('明信片已开始下载');
});

el.openRoomBtn.addEventListener('click', () => {
  closeAllOverlays();
  el.roomIdInput.value = plaza.roomId;
  el.companionToggle.checked = state.companionsEnabled;
  renderStatusUI();
  el.roomModal.classList.add('is-open');
});
el.closeRoomBtn.addEventListener('click', () => el.roomModal.classList.remove('is-open'));
el.switchRoomBtn.addEventListener('click', () => {
  const clean = plaza.switchRoom(el.roomIdInput.value);
  el.roomIdInput.value = clean;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('room', clean);
  window.history.replaceState({}, '', nextUrl.toString());
  renderStatusUI();
  showToast(`已切换至房间：${clean}`);
});
el.copyRoomLinkBtn.addEventListener('click', async () => {
  const shareUrl = new URL(window.location.href);
  shareUrl.searchParams.set('room', plaza.roomId);
  try {
    await navigator.clipboard.writeText(shareUrl.toString());
    showToast('已复制房间邀请链接，发给朋友一起放烟花吧');
  } catch {
    showToast(`房间暗号：${plaza.roomId}`);
  }
});
el.reconnectBtn.addEventListener('click', () => {
  plaza.reconnectNow();
  showToast('正在重新连接实时节点……');
});
el.companionToggle.addEventListener('change', () => {
  state.companionsEnabled = el.companionToggle.checked;
  localStorage.setItem(STORAGE_KEYS.companions, String(state.companionsEnabled));
  syncStageCharacters();
});

// Sound & Zen mode
el.toggleSoundBtn.addEventListener('click', () => {
  sound.unlock();
  sound.setEnabled(!sound.enabled);
  el.soundIcon.textContent = sound.enabled ? '🔊' : '🔇';
  el.toggleSoundBtn.classList.toggle('is-muted', !sound.enabled);
  showToast(sound.enabled ? '已开启烟花与铃音' : '已静音');
});

function toggleZenMode() {
  document.body.classList.toggle('zen-mode');
  updateDockSafeHeight();
}
el.toggleZenBtn.addEventListener('click', toggleZenMode);
el.exitZenBtn.addEventListener('click', toggleZenMode);

el.tzSelect.addEventListener('change', () => {
  state.tzId = el.tzSelect.value;
  localStorage.setItem(STORAGE_KEYS.tz, state.tzId);
  state.lastCountdownTickSec = -1;
  updateCountdownLoop();
});

el.rehearsalBtn.addEventListener('click', startRehearsal);

el.fireOneBtn.addEventListener('click', () => {
  fireAt(0.18 + Math.random() * 0.64, 0.16 + Math.random() * 0.28, 1);
});

el.fireSalvoBtn.addEventListener('click', () => {
  fireAt(0.5, 0.26, 5);
});

// Clicking sky launches firework; clicking character opens popover
el.canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const hit = stage.getCharacterAt(e.clientX, e.clientY);
  if (hit) {
    openPeerPopover(hit, e.clientX, e.clientY);
    stage.bounceCharacter(hit.id);
    return;
  }
  el.peerPopover.classList.remove('is-open');
  state.popoverPeerId = null;

  const nx = e.clientX / window.innerWidth;
  const ny = Math.min(0.56, Math.max(0.12, e.clientY / window.innerHeight));
  fireAt(nx, ny, 1);
});

// Close modals on backdrop click
[el.profileModal, el.fortuneModal, el.postcardModal, el.roomModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.remove('is-open');
  });
});

// Keyboard shortcuts
let walkSyncTimer = null;
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (e.key === 'Escape') {
    closeAllOverlays();
    return;
  }
  if (typing) return;

  if (e.code === 'Space') {
    e.preventDefault();
    fireAt(0.18 + Math.random() * 0.64, 0.15 + Math.random() * 0.28, 1);
  } else if (e.key === 'h' || e.key === 'H') {
    toggleZenMode();
  } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    state.profile.x = Math.max(0.06, state.profile.x - 0.035);
    syncStageCharacters();
    if (walkSyncTimer) clearTimeout(walkSyncTimer);
    walkSyncTimer = setTimeout(() => {
      saveJson(STORAGE_KEYS.profile, state.profile);
      plaza.broadcastPresence();
    }, 280);
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    state.profile.x = Math.min(0.94, state.profile.x + 0.035);
    syncStageCharacters();
    if (walkSyncTimer) clearTimeout(walkSyncTimer);
    walkSyncTimer = setTimeout(() => {
      saveJson(STORAGE_KEYS.profile, state.profile);
      plaza.broadcastPresence();
    }, 280);
  }
});

window.addEventListener('resize', updateDockSafeHeight);

// Occasional charming festival companion greeting & gentle ambient firework
setInterval(() => {
  if (!state.companionsEnabled || state.onlinePeers.length >= 4) return;
  const npc = FESTIVAL_COMPANIONS[Math.floor(Math.random() * FESTIVAL_COMPANIONS.length)];
  if (Math.random() < 0.55) {
    stage.showBubble(npc.id, npc.wish, 4800);
  } else {
    const avatar = getAvatarById(npc.avatarId);
    stage.launchFirework({
      targetXNorm: 0.15 + Math.random() * 0.7,
      targetYNorm: 0.18 + Math.random() * 0.25,
      style: ['chrysanthemum', 'willow', 'peony', 'saturn'][Math.floor(Math.random() * 4)],
      colors: avatar.signatureColors,
      nickname: npc.nickname,
      avatarId: npc.avatarId,
      characterId: npc.id,
      playAudio: false,
      quiet: true,
    });
  }
}, 9500);

// ---------- Boot ----------
renderTimezones();
renderHudProfile();
renderFireworkControls();
renderPresetWishes();
renderWishList();
renderStatusUI();
syncStageCharacters();
stage.start();
plaza.start();
updateDockSafeHeight();
updateCountdownLoop();
setInterval(updateCountdownLoop, 250);

// Gentle welcome firework bloom behind modal
setTimeout(() => {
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
}, 400);

// First visit: open profile picker modal automatically
if (!state.hasSavedProfile) {
  openProfileModal();
}

// Auto-fade sky hint after 10 seconds
setTimeout(() => {
  el.skyHint.classList.add('is-hidden');
}, 10000);
