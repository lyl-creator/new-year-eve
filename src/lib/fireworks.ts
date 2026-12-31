// 60fps Canvas 2D night sky with true destination-out crescent moon, pixel-harmonized skyline,
// lake reflections, floating lanterns, 7 firework styles (incl. 2027 matrix), and draggable 32x40 chibi promenade.

import {
  getAvatarById,
  renderAvatarPortraitCanvas,
  renderChibiSpriteCanvas,
  type SpritePose,
} from './avatars';
import type { SoundEngine } from './audio';
import type { PeerState } from './realtime';

export const FIREWORK_STYLES = [
  { id: 'chrysanthemum', label: '菊花冠' },
  { id: 'willow', label: '锦柳垂丝' },
  { id: 'saturn', label: '星穹双环' },
  { id: 'peony', label: '璃月繁花' },
  { id: 'heart', label: '星心愿景' },
  { id: 'crossette', label: '千星裂空' },
  { id: 'finale', label: '2027礼赞' },
] as const;

export const COLOR_THEMES = [
  { id: 'signature', label: '角色本命', colors: ['#F4CE85', '#FAF3E3', '#63CBB8'] },
  { id: 'imperial', label: '炽金绯红', colors: ['#F4CE85', '#E24E42', '#FFA45B'] },
  { id: 'jade', label: '琉璃青碧', colors: ['#63CBB8', '#A9F2E4', '#F4CE85'] },
  { id: 'golden', label: '黄金时刻', colors: ['#FFE69C', '#F4B956', '#FAF3E3'] },
  { id: 'sakura', label: '樱霞暖粉', colors: ['#FFAAC6', '#FFD8E6', '#F4CE85'] },
  { id: 'astral', label: '极夜星海', colors: ['#7AC2FF', '#D0EAFF', '#F4CE85'] },
] as const;

const THEME_MAP = new Map<string, readonly string[]>(COLOR_THEMES.map((t) => [t.id, t.colors]));

export function resolveFireworkColors(themeId: string, avatarId: string): string[] {
  if (themeId === 'signature') return [...getAvatarById(avatarId).signatureColors];
  return [...(THEME_MAP.get(themeId) || COLOR_THEMES[0].colors)];
}

const GLYPHS_2027: Record<string, string[]> = {
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
};

const POINTS_2027 = (() => {
  const chars = ['2', '0', '2', '7'];
  const pts: { nx: number; ny: number }[] = [];
  const totalCols = 4 * 5 + 3 * 2;
  chars.forEach((ch, ci) => {
    const glyph = GLYPHS_2027[ch];
    const xOffset = ci * 7;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          pts.push({
            nx: (xOffset + c - (totalCols - 1) / 2) / (totalCols / 2),
            ny: (r - 3) / 3.5,
          });
        }
      }
    }
  });
  return pts;
})();

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  tint: string;
}
interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}
interface Building {
  x: number;
  w: number;
  h: number;
  roof: 'flat' | 'pagoda' | 'spire' | 'step';
  windows: { ox: number; oy: number; color: string; flicker: number }[];
}
interface Rocket {
  sx: number;
  sy: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  elapsed: number;
  duration: number;
  style: string;
  colors: string[];
  nickname: string;
  quiet: boolean;
  trail: { x: number; y: number }[];
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  willow?: boolean;
  twinkle?: boolean;
  split?: boolean;
  splitColors?: string[];
  trail: { x: number; y: number }[];
}
interface SkyFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}
interface Lantern {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  isWish: boolean;
  text: string;
  nickname: string;
  avatarId: string;
  alpha: number;
}
interface StageCharacter extends PeerState {
  displayX: number;
  jumpVel: number;
  jumpOffset: number;
  phase: number;
}
interface HitBox {
  x: number;
  y: number;
  w: number;
  h: number;
  character: StageCharacter;
}

const MAX_ROCKETS = 38;
const MAX_PARTICLES = 2400;

export class FestivalStage {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine | null;

  private width = window.innerWidth;
  private height = window.innerHeight;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);
  private horizonY = Math.round(window.innerHeight * 0.72);
  private dockSafeHeight = 92;

  private moonCanvas: HTMLCanvasElement;
  private stars: Star[] = [];
  private shootingStars: ShootingStar[] = [];
  private skyline: Building[] = [];
  private rockets: Rocket[] = [];
  private particles: Particle[] = [];
  private flashes: SkyFlash[] = [];
  private lanterns: Lantern[] = [];
  private characters: StageCharacter[] = [];
  private bubbles = new Map<string, { text: string; until: number }>();
  private hitBoxes: HitBox[] = [];
  private chibiCache = new Map<string, HTMLCanvasElement>();
  private miniAvatarCache = new Map<string, HTMLCanvasElement>();
  private ambientCounter = 0;
  private draggingId: string | null = null;
  private dragLift = 0;

  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private finaleTimers: ReturnType<typeof setTimeout>[] = [];
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement, sound?: SoundEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.sound = sound || null;
    this.moonCanvas = this._createCrescentMoonCanvas();

    this._resize();
    this._seedStars();
    this._seedAmbientLanterns();
    this._buildSkyline();

    this.onResizeBound = () => {
      this._resize();
      this._seedStars();
      this._buildSkyline();
    };
    window.addEventListener('resize', this.onResizeBound);
  }

  // Render crescent moon cleanly using destination-out so there is ZERO opaque dark cutout circle
  private _createCrescentMoonCanvas(): HTMLCanvasElement {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const m = c.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    m.fillStyle = '#F9EBC8';
    m.beginPath();
    m.arc(cx, cy, 22, 0, Math.PI * 2);
    m.fill();

    m.globalCompositeOperation = 'destination-out';
    m.beginPath();
    m.arc(cx + 8, cy - 6, 19, 0, Math.PI * 2);
    m.fill();
    m.globalCompositeOperation = 'source-over';
    return c;
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResizeBound);
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    for (const id of this.finaleTimers) clearTimeout(id);
    this.finaleTimers = [];
  }

  setDockSafeHeight(px: number): void {
    this.dockSafeHeight = Math.max(20, Math.min(200, Math.round(px)));
  }

  private _resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.horizonY = Math.round(this.height * 0.72);
  }

  private _seedStars(): void {
    const count = Math.min(180, Math.max(90, Math.round(this.width / 8)));
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.horizonY * 0.88),
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.75 + Math.random() * 1.6,
        tint: Math.random() > 0.72 ? '#FFE7B5' : Math.random() > 0.5 ? '#CFE5FF' : '#FAF5E8',
      });
    }
  }

  private _seedAmbientLanterns(): void {
    this.lanterns = [];
    const count = Math.min(14, Math.max(7, Math.round(this.width / 130)));
    for (let i = 0; i < count; i++) {
      this.lanterns.push({
        x: Math.random() * this.width,
        y: 80 + Math.random() * (this.horizonY - 110),
        vx: -3.5 + Math.random() * 7,
        vy: -6 - Math.random() * 8,
        size: 5 + Math.random() * 5.5,
        phase: Math.random() * Math.PI * 2,
        isWish: false,
        text: '',
        nickname: '',
        avatarId: '',
        alpha: 0.45 + Math.random() * 0.35,
      });
    }
  }

  private _buildSkyline(): void {
    const w = this.width;
    const buildings: Building[] = [];
    let x = -8;
    while (x < w + 24) {
      const bw = Math.round((28 + Math.random() * 48) / 4) * 4;
      const ratio = x / Math.max(1, w);
      let bh = 24 + Math.random() * 48;
      let roof: Building['roof'] = 'flat';

      if (ratio < 0.28) {
        bh = 36 + Math.random() * 58;
        if (Math.random() > 0.32) roof = 'pagoda';
      } else if (ratio > 0.28 && ratio < 0.46) {
        bh = 18 + Math.random() * 24;
        if (Math.abs(ratio - 0.36) < 0.032) {
          bh = 104;
          roof = 'spire';
        }
      } else if (ratio > 0.68) {
        bh = 38 + Math.random() * 84;
        roof = Math.random() > 0.62 ? 'step' : 'flat';
      }
      bh = Math.round(bh / 4) * 4;

      const windows: Building['windows'] = [];
      const cols = Math.max(2, Math.floor((bw - 10) / 10));
      const rows = Math.max(1, Math.floor((bh - 14) / 12));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.6) {
            windows.push({
              ox: 6 + c * 10,
              oy: 10 + r * 12,
              color: Math.random() > 0.25 ? 'rgba(255, 224, 152, 0.66)' : 'rgba(232, 152, 74, 0.5)',
              flicker: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      buildings.push({ x, w: bw, h: bh, roof, windows });
      x += bw - 2 + Math.floor(Math.random() * 6);
    }
    this.skyline = buildings;
  }

  private _getChibi(avatarId: string, pose: SpritePose = 'idle'): HTMLCanvasElement {
    const key = `${avatarId}:${pose}`;
    let cached = this.chibiCache.get(key);
    if (!cached) {
      cached = renderChibiSpriteCanvas(avatarId, 2, pose); // 64x80 crisp outline-free pixel doll
      this.chibiCache.set(key, cached);
    }
    return cached;
  }

  private _getMiniAvatar(avatarId: string): HTMLCanvasElement {
    let cached = this.miniAvatarCache.get(avatarId);
    if (!cached) {
      cached = renderAvatarPortraitCanvas(avatarId, 1);
      this.miniAvatarCache.set(avatarId, cached);
    }
    return cached;
  }

  setCharacters(list: PeerState[]): void {
    const existingMap = new Map(this.characters.map((c) => [c.id, c]));
    this.characters = list.map((item) => {
      const prev = existingMap.get(item.id);
      return {
        ...item,
        displayX: prev ? prev.displayX : item.x,
        jumpVel: prev ? prev.jumpVel : 0,
        jumpOffset: prev ? prev.jumpOffset : 0,
        phase: prev ? prev.phase : Math.random() * Math.PI * 2,
      };
    });
  }

  setDraggingCharacter(id: string | null, normX?: number, liftPx = 16): void {
    if (id === null) {
      if (this.draggingId) {
        const dropped = this.characters.find((c) => c.id === this.draggingId);
        if (dropped) {
          dropped.jumpOffset = -Math.max(4, Math.min(18, this.dragLift));
          dropped.jumpVel = -50;
        }
      }
      this.draggingId = null;
      this.dragLift = 0;
      return;
    }
    this.draggingId = id;
    this.dragLift = liftPx;
    if (typeof normX === 'number') {
      const clamped = Math.max(0.06, Math.min(0.94, normX));
      const target = this.characters.find((c) => c.id === id);
      if (target) {
        target.x = clamped;
        target.displayX = clamped;
      }
    }
  }

  getCharacterScreenX(id: string): number | null {
    const target = this.characters.find((c) => c.id === id);
    if (!target) return null;
    return Math.max(26, Math.min(this.width - 26, target.displayX * this.width));
  }

  showBubble(characterId: string, text: string, durationMs = 5200): void {
    if (!text) return;
    this.bubbles.set(characterId, {
      text: String(text).slice(0, 40),
      until: performance.now() + durationMs,
    });
    const target = this.characters.find((c) => c.id === characterId);
    if (target) target.jumpVel = -125;
  }

  bounceCharacter(characterId: string): void {
    const target = this.characters.find((c) => c.id === characterId);
    if (target) target.jumpVel = -140;
  }

  getHorizonY(): number {
    return this.horizonY;
  }

  getCharacterAt(px: number, py: number): PeerState | null {
    for (let i = this.hitBoxes.length - 1; i >= 0; i--) {
      const box = this.hitBoxes[i];
      if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
        return box.character;
      }
    }
    return null;
  }

  spawnShootingStar(): void {
    this.shootingStars.push({
      x: Math.random() * this.width * 0.65,
      y: 28 + Math.random() * (this.horizonY * 0.34),
      vx: 360 + Math.random() * 180,
      vy: 140 + Math.random() * 90,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.4,
    });
  }

  launchWishLantern(opts: { avatarId: string; nickname: string; text: string }): void {
    this.lanterns.push({
      x: this.width * (0.18 + Math.random() * 0.64),
      y: this.horizonY + 10,
      vx: -5 + Math.random() * 10,
      vy: -22 - Math.random() * 7,
      size: 15,
      phase: Math.random() * Math.PI * 2,
      isWish: true,
      text: String(opts.text || '').slice(0, 26),
      nickname: String(opts.nickname || '').slice(0, 12),
      avatarId: opts.avatarId || 'paimon',
      alpha: 1,
    });
    if (this.lanterns.length > 32) {
      const ambIdx = this.lanterns.findIndex((l) => !l.isWish);
      if (ambIdx >= 0) this.lanterns.splice(ambIdx, 1);
      else this.lanterns.shift();
    }
    this.spawnShootingStar();
    this.sound?.playLanternChime();
  }

  launchFirework(opts: {
    targetXNorm: number;
    targetYNorm: number;
    style?: string;
    colors?: string[];
    nickname?: string;
    avatarId?: string;
    characterId?: string;
    playAudio?: boolean;
    quiet?: boolean;
  }): void {
    if (this.rockets.length >= MAX_ROCKETS) return;
    const tx = Math.max(48, Math.min(this.width - 48, opts.targetXNorm * this.width));
    const ty = Math.max(66, Math.min(this.horizonY - 56, opts.targetYNorm * this.height));

    const actor = opts.characterId ? this.characters.find((c) => c.id === opts.characterId) : null;
    const sx = actor ? actor.displayX * this.width : tx + (Math.random() - 0.5) * 90;
    const sy = this.horizonY + 6;
    const colors = opts.colors && opts.colors.length ? opts.colors : [...getAvatarById(opts.avatarId).signatureColors];
    const flightDuration = 0.6 + (1 - ty / this.height) * 0.28 + Math.random() * 0.1;
    const style = opts.style || 'chrysanthemum';

    this.rockets.push({
      sx,
      sy,
      x: sx,
      y: sy,
      tx,
      ty,
      elapsed: 0,
      duration: flightDuration,
      style,
      colors,
      nickname: opts.nickname || '',
      quiet: Boolean(opts.quiet),
      trail: [],
    });

    if (actor) actor.jumpVel = -115;
    if (opts.playAudio !== false && !opts.quiet) {
      const pan = (sx / Math.max(1, this.width)) * 1.6 - 0.8;
      this.sound?.playLaunch(pan, style);
    }
  }

  triggerMidnightFinale(): void {
    for (const id of this.finaleTimers) clearTimeout(id);
    this.finaleTimers = [];

    const waves = [
      { delay: 0, x: 0.22, y: 0.26, style: 'peony', colors: ['#F4CE85', '#E24E42', '#FFF0C2'] },
      { delay: 180, x: 0.78, y: 0.25, style: 'peony', colors: ['#63CBB8', '#A9F2E4', '#F4CE85'] },
      { delay: 420, x: 0.5, y: 0.23, style: 'finale', colors: ['#FFE69C', '#F4B956', '#FAF3E3'] },
      { delay: 1050, x: 0.34, y: 0.3, style: 'willow', colors: ['#FFE69C', '#EF9645', '#FAF3E3'] },
      { delay: 1220, x: 0.66, y: 0.3, style: 'willow', colors: ['#FFAAC6', '#F4CE85', '#FAF3E3'] },
      { delay: 1750, x: 0.16, y: 0.22, style: 'saturn', colors: ['#7AC2FF', '#F4CE85', '#FAF3E3'] },
      { delay: 1920, x: 0.84, y: 0.22, style: 'saturn', colors: ['#F4CE85', '#E24E42', '#FFF0C2'] },
      { delay: 2500, x: 0.5, y: 0.25, style: 'crossette', colors: ['#FFE69C', '#63CBB8', '#E24E42'] },
      { delay: 3200, x: 0.26, y: 0.2, style: 'heart', colors: ['#FFAAC6', '#FFE69C', '#FFFFFF'] },
      { delay: 3450, x: 0.74, y: 0.2, style: 'heart', colors: ['#FF9C8A', '#FFE69C', '#FFFFFF'] },
      { delay: 4300, x: 0.5, y: 0.24, style: 'finale', colors: ['#FFE69C', '#F4CE85', '#FFFFFF'] },
      { delay: 4950, x: 0.18, y: 0.28, style: 'chrysanthemum', colors: ['#F4CE85', '#E24E42', '#FAF3E3'] },
      { delay: 5150, x: 0.82, y: 0.28, style: 'chrysanthemum', colors: ['#63CBB8', '#F4CE85', '#FAF3E3'] },
      { delay: 5600, x: 0.4, y: 0.22, style: 'willow', colors: ['#FFE69C', '#F4B956', '#FFFFFF'] },
      { delay: 5850, x: 0.6, y: 0.22, style: 'willow', colors: ['#FFE69C', '#F4B956', '#FFFFFF'] },
    ];

    waves.forEach((w) => {
      const tid = setTimeout(() => {
        this.launchFirework({
          targetXNorm: w.x,
          targetYNorm: w.y,
          style: w.style,
          colors: w.colors,
          nickname: w.style === 'finale' ? '2027 跨年礼赞' : '',
          playAudio: true,
        });
      }, w.delay);
      this.finaleTimers.push(tid);
    });

    for (let i = 0; i < 4; i++) {
      this.finaleTimers.push(setTimeout(() => this.spawnShootingStar(), i * 950));
    }
  }

  private _addParticle(p: Particle): void {
    if (this.particles.length < MAX_PARTICLES) this.particles.push(p);
  }

  private _explodeRocket(rocket: Rocket): void {
    const { tx: x, ty: y, style, colors, quiet } = rocket;
    const primary = colors[0] || '#F4CE85';
    const secondary = colors[1] || '#FAF3E3';
    const accent = colors[2] || primary;

    this.flashes.push({
      x,
      y,
      radius: style === 'finale' ? 210 : 155,
      color: primary,
      alpha: quiet ? 0.14 : 0.28,
    });
    if (!quiet) {
      const pan = (x / Math.max(1, this.width)) * 1.6 - 0.8;
      this.sound?.playBurst(style, style === 'finale' ? 1 : 0.85, pan);
    }

    if (style === 'finale') {
      const spanX = Math.min(200, this.width * 0.22);
      const spanY = Math.min(54, this.height * 0.085);
      POINTS_2027.forEach((pt) => {
        this._addParticle({
          x,
          y,
          vx: pt.nx * spanX * 1.45 + (Math.random() - 0.5) * 6,
          vy: pt.ny * spanY * 1.45 + (Math.random() - 0.5) * 6,
          drag: 0.96,
          gravity: 12,
          color: Math.random() > 0.25 ? primary : '#FFFFFF',
          size: 2.6 + Math.random() * 1.1,
          life: 0,
          maxLife: 2.25 + Math.random() * 0.45,
          twinkle: true,
          trail: [],
        });
      });
      for (let i = 0; i < 64; i++) {
        const ang = (Math.PI * 2 * i) / 64 + Math.random() * 0.05;
        const spd = 135 + Math.random() * 55;
        this._addParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.965,
          gravity: 48,
          color: i % 2 === 0 ? secondary : accent,
          size: 2.1,
          life: 0,
          maxLife: 1.45 + Math.random() * 0.35,
          twinkle: true,
          trail: [],
        });
      }
      return;
    }

    if (style === 'willow') {
      for (let i = 0; i < 95; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 150;
        this._addParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 15,
          drag: 0.952,
          gravity: 88,
          color: i % 3 === 0 ? secondary : primary,
          size: 2.0 + Math.random() * 0.8,
          life: 0,
          maxLife: 1.85 + Math.random() * 0.7,
          willow: true,
          trail: [],
        });
      }
      return;
    }

    if (style === 'saturn') {
      for (let i = 0; i < 52; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 75;
        this._addParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.965,
          gravity: 44,
          color: primary,
          size: 2.2,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.35,
          trail: [],
        });
      }
      const tilt = -0.36;
      for (let i = 0; i < 60; i++) {
        const t = (Math.PI * 2 * i) / 60;
        const rx = Math.cos(t) * 168;
        const ry = Math.sin(t) * 44;
        this._addParticle({
          x,
          y,
          vx: rx * Math.cos(tilt) - ry * Math.sin(tilt),
          vy: rx * Math.sin(tilt) + ry * Math.cos(tilt),
          drag: 0.965,
          gravity: 34,
          color: i % 2 === 0 ? secondary : accent,
          size: 2.3,
          life: 0,
          maxLife: 1.55 + Math.random() * 0.3,
          twinkle: true,
          trail: [],
        });
      }
      return;
    }

    if (style === 'heart') {
      for (let i = 0; i < 88; i++) {
        const t = (Math.PI * 2 * i) / 88;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const sc = 8.4 + Math.random() * 1.4;
        this._addParticle({
          x,
          y,
          vx: hx * sc,
          vy: hy * sc,
          drag: 0.958,
          gravity: 32,
          color: i % 3 === 0 ? secondary : primary,
          size: 2.35,
          life: 0,
          maxLife: 1.55 + Math.random() * 0.3,
          twinkle: true,
          trail: [],
        });
      }
      return;
    }

    if (style === 'crossette') {
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.14;
        const spd = 120 + Math.random() * 48;
        this._addParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.97,
          gravity: 56,
          color: i % 2 === 0 ? primary : secondary,
          size: 3.1,
          life: 0,
          maxLife: 0.58 + Math.random() * 0.15,
          split: true,
          splitColors: colors,
          trail: [],
        });
      }
      return;
    }

    if (style === 'peony') {
      for (let i = 0; i < 110; i++) {
        const ang = Math.random() * Math.PI * 2;
        const layer = i % 3 === 0 ? 0.52 : 1;
        const spd = (80 + Math.random() * 115) * layer;
        this._addParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.96,
          gravity: 52,
          color: i % 3 === 0 ? accent : i % 2 === 0 ? primary : secondary,
          size: 2.2 + Math.random() * 1.1,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.45,
          twinkle: i % 4 === 0,
          trail: [],
        });
      }
      return;
    }

    // Chrysanthemum
    for (let i = 0; i < 92; i++) {
      const ang = (Math.PI * 2 * i) / 92 + (Math.random() - 0.5) * 0.08;
      const spd = 118 + Math.random() * 68;
      this._addParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: 0.963,
        gravity: 56,
        color: i % 2 === 0 ? primary : secondary,
        size: 2.2,
        life: 0,
        maxLife: 1.38 + Math.random() * 0.35,
        trail: [],
      });
    }
    for (let i = 0; i < 34; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 52;
      this._addParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: 0.96,
        gravity: 48,
        color: accent,
        size: 2.0,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.25,
        twinkle: true,
        trail: [],
      });
    }
  }

  start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;
      this._update(dt, now);
      this._render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private _update(dt: number, now: number): void {
    if (Math.random() < dt * 0.14) this.spawnShootingStar();
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) this.shootingStars.splice(i, 1);
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].alpha -= dt * 0.72;
      if (this.flashes[i].alpha <= 0) this.flashes.splice(i, 1);
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.elapsed += dt;
      const p = Math.min(1, r.elapsed / r.duration);
      const ease = 1 - Math.pow(1 - p, 2.3);
      r.x = r.sx + (r.tx - r.sx) * ease + Math.sin(p * Math.PI * 3) * 4 * (1 - p);
      r.y = r.sy + (r.ty - r.sy) * ease;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.shift();
      if (p >= 1) {
        this._explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        if (p.split) {
          const cols = p.splitColors || [p.color];
          for (let k = 0; k < 4; k++) {
            const ang = (Math.PI * 2 * k) / 4 + Math.random() * 0.5;
            const spd = 65 + Math.random() * 35;
            this._addParticle({
              x: p.x,
              y: p.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.94,
              gravity: 68,
              color: cols[k % cols.length],
              size: 2.0,
              life: 0,
              maxLife: 0.72 + Math.random() * 0.2,
              twinkle: true,
              trail: [],
            });
          }
        }
        this.particles.splice(i, 1);
        continue;
      }
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > (p.willow ? 7 : 4)) p.trail.shift();
      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.phase += dt * 1.4;
      l.x += (l.vx + Math.sin(l.phase) * 5) * dt;
      l.y += l.vy * dt;
      if (l.y < -60) {
        if (l.isWish) this.lanterns.splice(i, 1);
        else {
          l.y = this.horizonY - 4;
          l.x = 30 + Math.random() * (this.width - 60);
        }
      }
      if (l.x < -30) l.x = this.width + 20;
      if (l.x > this.width + 30) l.x = -20;
    }

    for (const c of this.characters) {
      if (c.id === this.draggingId) {
        c.displayX = c.x;
        continue;
      }
      c.displayX += (c.x - c.displayX) * Math.min(1, dt * 6.5);
      if (c.jumpOffset < 0 || c.jumpVel !== 0) {
        c.jumpOffset += c.jumpVel * dt;
        c.jumpVel += 420 * dt;
        if (c.jumpOffset >= 0) {
          c.jumpOffset = 0;
          c.jumpVel = 0;
        }
      }
    }

    for (const [id, b] of this.bubbles.entries()) {
      if (now >= b.until) this.bubbles.delete(id);
    }

    this.ambientCounter += dt;
    if (this.ambientCounter > 3.8 && this.rockets.length < 3 && this.particles.length < 480) {
      this.ambientCounter = 0;
      const styles = ['chrysanthemum', 'willow', 'peony', 'saturn'];
      const palettes = [
        ['#F4CE85', '#FAF3E3', '#EF9645'],
        ['#63CBB8', '#A9F2E4', '#F4CE85'],
        ['#E24E42', '#F4CE85', '#FFCCA8'],
        ['#7AC2FF', '#F4CE85', '#FAF3E3'],
      ];
      this.launchFirework({
        targetXNorm: 0.14 + Math.random() * 0.72,
        targetYNorm: 0.16 + Math.random() * 0.3,
        style: styles[Math.floor(Math.random() * styles.length)],
        colors: palettes[Math.floor(Math.random() * palettes.length)],
        playAudio: false,
        quiet: true,
      });
    }
  }

  private _render(now: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const hy = this.horizonY;

    // 1. Nocturnal slate-indigo sky gradient (cleaner, less murky than before)
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#050811');
    sky.addColorStop(0.56, '#0B1324');
    sky.addColorStop(0.86, '#142038');
    sky.addColorStop(1, '#232B42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy + 2);

    // Subtle warm horizon haze
    const haze = ctx.createRadialGradient(w * 0.5, hy, 20, w * 0.5, hy, Math.max(w * 0.55, 360));
    haze.addColorStop(0, 'rgba(217, 152, 82, 0.14)');
    haze.addColorStop(0.5, 'rgba(216, 73, 61, 0.045)');
    haze.addColorStop(1, 'rgba(20, 32, 56, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, hy * 0.4, w, hy * 0.65);

    // Dynamic sky flashes from bursts
    for (const f of this.flashes) {
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius);
      grad.addColorStop(0, this._hexAlpha(f.color, f.alpha));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
    }

    // 2. Twinkling stars
    for (const s of this.stars) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.sin(this.elapsed * s.speed + s.phase);
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // True transparent crescent moon (zero dark cutout artifact!)
    const mx = w < 680 ? w * 0.85 : w * 0.84;
    const my = w < 680 ? Math.max(182, hy * 0.34) : Math.max(92, hy * 0.22);
    const moonGlow = ctx.createRadialGradient(mx, my, 6, mx, my, 88);
    moonGlow.addColorStop(0, 'rgba(249, 235, 200, 0.2)');
    moonGlow.addColorStop(1, 'rgba(249, 235, 200, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(this.moonCanvas, mx - 64, my - 64);

    // Shooting stars
    ctx.save();
    for (const s of this.shootingStars) {
      const t = 1 - s.life / s.maxLife;
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.22, s.y - s.vy * 0.22);
      g.addColorStop(0, `rgba(255, 244, 212, ${t * 0.9})`);
      g.addColorStop(1, 'rgba(255, 244, 212, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.22, s.y - s.vy * 0.22);
      ctx.stroke();
    }
    ctx.restore();

    this._renderLanterns(ctx);
    this._renderSkyline(ctx, hy);
    this._renderWaterAndReflections(ctx, w, h, hy);
    this._renderRockets(ctx, 1);
    this._renderParticles(ctx, 1);
    this._renderPromenadeAndCharacters(ctx, w, h, now);
  }

  private _renderLanterns(ctx: CanvasRenderingContext2D): void {
    for (const l of this.lanterns) {
      const glowR = l.isWish ? l.size * 3.4 : l.size * 2.4;
      const grad = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
      grad.addColorStop(0, `rgba(255, 215, 130, ${l.isWish ? 0.48 : 0.22 * l.alpha})`);
      grad.addColorStop(1, 'rgba(217, 152, 82, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      const lw = l.size * 0.85;
      const lh = l.size * 1.15;
      ctx.save();
      ctx.globalAlpha = l.alpha;
      ctx.fillStyle = l.isWish ? '#DC6636' : '#C9783B';
      ctx.beginPath();
      ctx.roundRect(l.x - lw / 2, l.y - lh / 2, lw, lh, l.isWish ? 3 : 2);
      ctx.fill();
      ctx.fillStyle = '#FFE4A3';
      ctx.fillRect(l.x - lw * 0.28, l.y - lh * 0.15, lw * 0.56, lh * 0.42);
      ctx.fillStyle = '#7C321C';
      ctx.fillRect(l.x - lw * 0.35, l.y - lh / 2, lw * 0.7, 2);
      ctx.fillRect(l.x - lw * 0.28, l.y + lh / 2 - 2, lw * 0.56, 2);
      ctx.restore();

      if (l.isWish && l.text) {
        ctx.save();
        ctx.font = '500 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        const label = `${l.nickname ? `${l.nickname}: ` : ''}${l.text}`;
        const tw = ctx.measureText(label).width;
        const bx = Math.max(12, Math.min(this.width - tw - 36, l.x + lw / 2 + 10));
        const by = l.y - 11;

        ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 26, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this._getMiniAvatar(l.avatarId), bx + 4, by + 3, 16, 16);

        ctx.fillStyle = '#F5EFE2';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 23, by + 11.5);
        ctx.restore();
      }
    }
  }

  private _renderSkyline(ctx: CanvasRenderingContext2D, hy: number): void {
    ctx.save();
    // Soft distant mountain ridge layer behind buildings for depth
    ctx.fillStyle = '#0D1629';
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.quadraticCurveTo(this.width * 0.18, hy - 78, this.width * 0.36, hy - 28);
    ctx.quadraticCurveTo(this.width * 0.55, hy - 64, this.width * 0.76, hy - 32);
    ctx.quadraticCurveTo(this.width * 0.9, hy - 72, this.width, hy - 44);
    ctx.lineTo(this.width, hy);
    ctx.closePath();
    ctx.fill();

    for (const b of this.skyline) {
      const top = hy - b.h;
      ctx.fillStyle = '#090F1C';
      ctx.fillRect(b.x, top, b.w, b.h + 2);

      if (b.roof === 'pagoda') {
        // Stepped pixel-inspired Liyue pavilion roof eaves
        ctx.fillStyle = '#070C17';
        ctx.fillRect(b.x - 6, top + 2, b.w + 12, 4);
        ctx.fillRect(b.x + 2, top - 4, b.w - 4, 6);
        ctx.fillRect(b.x + 8, top - 8, Math.max(8, b.w - 16), 4);
        ctx.fillStyle = 'rgba(244, 184, 92, 0.85)';
        ctx.fillRect(b.x - 4, top + 6, 3, 4);
        ctx.fillRect(b.x + b.w + 1, top + 6, 3, 4);
      } else if (b.roof === 'spire') {
        ctx.fillStyle = '#070C17';
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.25, top);
        ctx.lineTo(b.x + b.w * 0.5, top - 38);
        ctx.lineTo(b.x + b.w * 0.75, top);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 206, 133, 0.88)';
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, top + 18, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.roof === 'step') {
        ctx.fillStyle = '#090F1C';
        ctx.fillRect(b.x + b.w * 0.2, top - 12, b.w * 0.6, 12);
      }

      for (const win of b.windows) {
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(this.elapsed * 0.8 + win.flicker);
        ctx.fillStyle = win.color;
        ctx.fillRect(b.x + win.ox, top + win.oy, 4, 4);
      }
      ctx.globalAlpha = 1;
    }

    const shore = ctx.createLinearGradient(0, hy - 2, 0, hy + 4);
    shore.addColorStop(0, 'rgba(244, 206, 133, 0)');
    shore.addColorStop(0.5, 'rgba(244, 206, 133, 0.3)');
    shore.addColorStop(1, 'rgba(244, 206, 133, 0)');
    ctx.fillStyle = shore;
    ctx.fillRect(0, hy - 2, this.width, 6);
    ctx.restore();
  }

  private _renderWaterAndReflections(ctx: CanvasRenderingContext2D, w: number, h: number, hy: number): void {
    const lake = ctx.createLinearGradient(0, hy, 0, h);
    lake.addColorStop(0, '#0B1529');
    lake.addColorStop(0.45, '#080F1E');
    lake.addColorStop(1, '#050811');
    ctx.fillStyle = lake;
    ctx.fillRect(0, hy, w, h - hy);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hy, w, h - hy);
    ctx.clip();

    const mx = w < 680 ? w * 0.85 : w * 0.84;
    for (let i = 0; i < 12; i++) {
      const ry = hy + 8 + i * 11;
      if (ry > h) break;
      const rw = 18 + i * 5 + Math.sin(this.elapsed * 2 + i) * 9;
      ctx.fillStyle = `rgba(249, 235, 200, ${0.12 - i * 0.008})`;
      ctx.fillRect(mx - rw / 2, ry, rw, 2);
    }

    ctx.translate(0, hy * 1.48);
    ctx.scale(1, -0.48);
    ctx.globalAlpha = 0.36;
    this._renderParticles(ctx, 1);
    this._renderRockets(ctx, 1);
    ctx.restore();

    ctx.save();
    for (let i = 0; i < 14; i++) {
      const ry = hy + 6 + (i / 14) * (h - hy) * 0.72;
      const shift = Math.sin(this.elapsed * 1.1 + i * 1.7) * 24;
      ctx.fillStyle = 'rgba(245, 239, 226, 0.035)';
      ctx.fillRect((i * 113 + shift) % w, ry, 42 + (i % 4) * 18, 1.5);
    }
    ctx.restore();
  }

  private _renderRockets(ctx: CanvasRenderingContext2D, alphaScale = 1): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rockets) {
      const headColor = r.colors[0] || '#FFE69C';
      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let i = 1; i < r.trail.length; i++) ctx.lineTo(r.trail[i].x, r.trail[i].y);
        ctx.strokeStyle = this._hexAlpha(headColor, 0.55 * alphaScale);
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255, 248, 224, ${0.95 * alphaScale})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (alphaScale === 1) {
      ctx.save();
      ctx.font = '500 10px "PingFang SC", "Microsoft YaHei", sans-serif';
      for (const r of this.rockets) {
        if (!r.nickname) continue;
        const p = r.elapsed / r.duration;
        const a = p < 0.8 ? 0.78 : (1 - p) * 3.9;
        if (a <= 0.05) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#F5EFE2';
        ctx.fillText(r.nickname, r.x + 8, r.y + 3);
      }
      ctx.restore();
    }
  }

  private _renderParticles(ctx: CanvasRenderingContext2D, alphaScale = 1): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const lifeRatio = 1 - p.life / p.maxLife;
      let alpha = lifeRatio * alphaScale;
      if (p.twinkle && Math.random() > 0.72) alpha *= 0.45;
      if (alpha <= 0.02) continue;

      if (p.trail.length > 1) {
        ctx.strokeStyle = this._hexAlpha(p.color, alpha * (p.willow ? 0.52 : 0.36));
        ctx.lineWidth = p.willow ? p.size * 0.7 : p.size * 0.58;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.fillStyle = this._hexAlpha(p.color, Math.min(1, alpha));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.55 + 0.45 * lifeRatio), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private _renderPromenadeAndCharacters(ctx: CanvasRenderingContext2D, w: number, h: number, now: number): void {
    const promenadeY = Math.max(this.horizonY + 42, h - this.dockSafeHeight - 16);

    // Subtle dark wooden/stone waterfront deck floor
    ctx.save();
    ctx.fillStyle = 'rgba(9, 10, 14, 0.9)';
    ctx.fillRect(0, promenadeY - 2, w, h - promenadeY + 4);
    ctx.strokeStyle = 'rgba(245, 239, 226, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, promenadeY - 1);
    ctx.lineTo(w, promenadeY - 1);
    ctx.stroke();

    // Minimalist harbor bollard lights along deck edge
    const postCount = Math.max(3, Math.floor(w / 260));
    for (let i = 0; i <= postCount; i++) {
      const lx = 40 + (i / postCount) * (w - 80);
      const glow = ctx.createRadialGradient(lx, promenadeY - 24, 1, lx, promenadeY - 24, 34);
      glow.addColorStop(0, 'rgba(244, 198, 112, 0.2)');
      glow.addColorStop(1, 'rgba(244, 198, 112, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, promenadeY - 24, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1B202C';
      ctx.fillRect(lx - 1, promenadeY - 24, 2, 24);
      ctx.fillStyle = '#FFE4A3';
      ctx.fillRect(lx - 2, promenadeY - 26, 4, 4);
    }
    ctx.restore();

    // 28x32 reference-matched big-head fluffy chibi dolls along waterfront deck
    this.hitBoxes = [];
    const sorted = [...this.characters].sort((a, b) => {
      if (a.id === this.draggingId) return 1;
      if (b.id === this.draggingId) return -1;
      if (a.isSelf) return 1;
      if (b.isSelf) return -1;
      return (a.isNpc ? 0 : 1) - (b.isNpc ? 0 : 1);
    });

    const isNarrow = w < 520;
    const drawW = isNarrow ? 44 : 56; // 28x32 ratio preserved cleanly
    const drawH = isNarrow ? 50 : 64;
    const placedBubbles: { x: number; y: number; w: number; h: number }[] = [];
    const placedTags: { x1: number; x2: number; row: number }[] = [];

    for (const c of sorted) {
      const isDragging = c.id === this.draggingId;
      let pose: SpritePose = 'idle';
      if (isDragging) {
        // Playful dangling foot-kick while lifted
        pose = Math.floor(this.elapsed * 9 + c.phase) % 2 === 0 ? 'walkL' : 'walkR';
      } else if (c.jumpOffset < -4) {
        pose = 'cheer';
      } else if (Math.abs(c.x - c.displayX) > 0.0025) {
        pose = Math.floor(this.elapsed * 6.5 + c.phase) % 2 === 0 ? 'walkL' : 'walkR';
      } else {
        const blinkCycle = (this.elapsed + c.phase * 1.9) % 4.6;
        pose = blinkCycle > 4.44 ? 'blink' : 'idle';
      }

      const sprite = this._getChibi(c.avatarId, pose);
      const cx = Math.max(26, Math.min(w - 26, c.displayX * w));
      const bob = isDragging ? 0 : Math.sin(this.elapsed * 2.5 + c.phase) * 1.3;
      const lift = isDragging ? this.dragLift : 0;
      const drawX = Math.round(cx - drawW / 2);
      const drawY = Math.round(promenadeY - drawH + 8 + c.jumpOffset + bob - lift);

      // Soft ambient ground shadow underneath boots (+ golden drop-target ring when dragging)
      const shadowScale = isDragging ? 0.68 : Math.max(0.55, 1 + c.jumpOffset / 120);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, promenadeY + 5, (isNarrow ? 13 : 17) * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isDragging) {
        ctx.strokeStyle = 'rgba(242, 206, 132, 0.78)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.ellipse(cx, promenadeY + 5, isNarrow ? 18 : 23, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (c.isSelf) {
        const selfRing = ctx.createRadialGradient(cx, promenadeY + 4, 2, cx, promenadeY + 4, isNarrow ? 20 : 26);
        selfRing.addColorStop(0, 'rgba(217, 167, 86, 0.34)');
        selfRing.addColorStop(1, 'rgba(217, 167, 86, 0)');
        ctx.fillStyle = selfRing;
        ctx.beginPath();
        ctx.ellipse(cx, promenadeY + 4, isNarrow ? 20 : 26, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
      ctx.restore();

      this.hitBoxes.push({ x: drawX - 4, y: drawY - 4, w: drawW + 8, h: drawH + 22, character: c });

      // Clean architectural name tag with 2-row anti-collision stagger for narrow phones
      ctx.save();
      ctx.font = c.isSelf
        ? '600 10px "PingFang SC", "Microsoft YaHei", sans-serif'
        : '500 9.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      const label = c.nickname;
      const tw = ctx.measureText(label).width;
      const padX = isNarrow ? 4 : 6;
      const boxW = tw + padX * 2;
      const tx = Math.max(boxW / 2 + 4, Math.min(w - boxW / 2 - 4, cx));
      const x1 = tx - boxW / 2;
      const x2 = tx + boxW / 2;
      let row = 0;
      if (placedTags.some((t) => t.row === 0 && x1 < t.x2 + 3 && x2 > t.x1 - 3)) {
        row = 1;
      }
      placedTags.push({ x1, x2, row });
      const ty = promenadeY + 14 + row * 17;

      ctx.fillStyle = c.isSelf ? 'rgba(212, 67, 58, 0.85)' : 'rgba(15, 23, 43, 0.78)';
      ctx.strokeStyle = c.isSelf ? 'rgba(255, 238, 198, 0.72)' : 'rgba(234, 219, 191, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x1, ty - 7.5, boxW, 15, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.isSelf ? '#FFFDF8' : c.isNpc ? 'rgba(245, 239, 226, 0.78)' : '#FAF3E3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx, ty + 0.5);
      ctx.restore();

      // Anti-overlap warm paper speech bubble above doll
      const bubble = this.bubbles.get(c.id);
      if (bubble && now < bubble.until) {
        const rem = (bubble.until - now) / 1000;
        const alpha = rem < 0.55 ? Math.max(0, rem / 0.55) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '500 12px "PingFang SC", "Microsoft YaHei", sans-serif';
        const bw = Math.min(228, ctx.measureText(bubble.text).width + 20);
        const bh = 28;
        const bx = Math.max(10, Math.min(w - bw - 10, cx - bw / 2));
        let by = drawY - bh - 10;

        for (let tries = 0; tries < 4; tries++) {
          const hit = placedBubbles.some(
            (pb) => bx < pb.x + pb.w + 6 && bx + bw + 6 > pb.x && by < pb.y + pb.h + 6 && by + bh + 6 > pb.y
          );
          if (!hit) break;
          by -= bh + 8;
        }
        placedBubbles.push({ x: bx, y: by, w: bw, h: bh });

        ctx.fillStyle = 'rgba(250, 245, 235, 0.96)';
        ctx.strokeStyle = 'rgba(216, 203, 179, 0.95)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();
        ctx.stroke();

        if (Math.abs(by - (drawY - bh - 10)) < 2) {
          ctx.beginPath();
          ctx.moveTo(cx - 5, by + bh);
          ctx.lineTo(cx, by + bh + 5);
          ctx.lineTo(cx + 5, by + bh);
          ctx.fillStyle = 'rgba(250, 245, 235, 0.96)';
          ctx.fill();
        }

        ctx.fillStyle = '#231E26';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bubble.text, bx + bw / 2, by + bh / 2 + 0.5, bw - 14);
        ctx.restore();
      }
    }
  }

  private _hexAlpha(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(244, 206, 133, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
