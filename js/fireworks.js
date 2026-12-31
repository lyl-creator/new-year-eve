// 60fps Canvas 2D night sky, Liyue x Lumina Square skyline, shimmering lake reflections,
// floating sky lanterns, multi-style fireworks, 2027 dot-matrix finale, and pixel character promenade.

import { getAvatarById, renderAvatarCanvas, renderChibiSpriteCanvas } from './avatars.js';

export const FIREWORK_STYLES = [
  { id: 'chrysanthemum', label: '菊花冠' },
  { id: 'willow', label: '锦柳垂丝' },
  { id: 'saturn', label: '星穹双环' },
  { id: 'peony', label: '璃月繁花' },
  { id: 'heart', label: '星心愿景' },
  { id: 'crossette', label: '千星裂空' },
  { id: 'finale', label: '2027礼赞' },
];

export const COLOR_THEMES = [
  { id: 'signature', label: '角色本命', colors: ['#F4CE85', '#FAF3E3', '#63CBB8'] },
  { id: 'imperial', label: '炽金绯红', colors: ['#F4CE85', '#E24E42', '#FFA45B'] },
  { id: 'jade', label: '琉璃青碧', colors: ['#63CBB8', '#A9F2E4', '#F4CE85'] },
  { id: 'golden', label: '黄金时刻', colors: ['#FFE69C', '#F4B956', '#FAF3E3'] },
  { id: 'sakura', label: '樱霞暖粉', colors: ['#FFAAC6', '#FFD8E6', '#F4CE85'] },
  { id: 'astral', label: '极夜星海', colors: ['#7AC2FF', '#D0EAFF', '#F4CE85'] },
];

const THEME_MAP = new Map(COLOR_THEMES.map((t) => [t.id, t]));

export function resolveFireworkColors(themeId, avatarId) {
  if (themeId === 'signature') {
    return getAvatarById(avatarId).signatureColors;
  }
  return (THEME_MAP.get(themeId) || COLOR_THEMES[0]).colors;
}

// Crisp 5x7 dot-matrix glyphs for "2027" sky firework formation
const GLYPHS_2027 = {
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '0': [
    '01110',
    '10001',
    '10011',
    '10101',
    '11001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '01000',
    '01000',
    '01000',
  ],
};

function get2027Points() {
  const chars = ['2', '0', '2', '7'];
  const pts = [];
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
}

const POINTS_2027 = get2027Points();

const MAX_ROCKETS = 38;
const MAX_PARTICLES = 2400;

export class FestivalStage {
  constructor(canvas, { sound, onCharacterClick } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sound = sound || null;
    this.onCharacterClick = onCharacterClick || (() => {});

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.horizonY = Math.round(this.height * 0.72);
    this.dockSafeHeight = 104;

    this.stars = [];
    this.shootingStars = [];
    this.skyline = null;
    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.lanterns = [];
    this.characters = [];
    this.bubbles = new Map();
    this.hitBoxes = [];
    this.chibiCache = new Map();
    this.miniAvatarCache = new Map();
    this.ambientCounter = 0;

    this.rafId = null;
    this.lastTime = performance.now();
    this.elapsed = 0;
    this.finaleTimers = [];

    this._resize();
    this._seedStars();
    this._seedAmbientLanterns();
    this._buildSkyline();
    this._bindEvents();
  }

  _bindEvents() {
    this._onResize = () => {
      this._resize();
      this._seedStars();
      this._buildSkyline();
    };
    window.addEventListener('resize', this._onResize);
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    for (const id of this.finaleTimers) clearTimeout(id);
    this.finaleTimers = [];
  }

  setDockSafeHeight(px) {
    this.dockSafeHeight = Math.max(20, Math.min(200, Math.round(px)));
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.horizonY = Math.round(this.height * 0.71);
  }

  _seedStars() {
    const count = Math.min(180, Math.max(90, Math.round(this.width / 8)));
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.horizonY * 0.88),
        r: 0.6 + Math.random() * 1.45,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.8,
        tint: Math.random() > 0.72 ? '#FFE7B5' : Math.random() > 0.5 ? '#CFE5FF' : '#FAF5E8',
      });
    }
  }

  _seedAmbientLanterns() {
    this.lanterns = [];
    const count = Math.min(16, Math.max(8, Math.round(this.width / 115)));
    for (let i = 0; i < count; i++) {
      this.lanterns.push({
        x: Math.random() * this.width,
        y: 60 + Math.random() * (this.horizonY - 90),
        vx: -4 + Math.random() * 8,
        vy: -7 - Math.random() * 9,
        size: 6 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        isWish: false,
        text: '',
        nickname: '',
        avatarId: '',
        alpha: 0.55 + Math.random() * 0.35,
      });
    }
  }

  _buildSkyline() {
    const w = this.width;
    const buildings = [];
    let x = -10;
    while (x < w + 20) {
      const bw = 28 + Math.random() * 54;
      const ratio = x / Math.max(1, w);
      let bh = 24 + Math.random() * 52;
      let roof = 'flat';

      // Left side: graceful Liyue-inspired pavilion silhouettes
      if (ratio < 0.28) {
        bh = 34 + Math.random() * 64;
        if (Math.random() > 0.35) roof = 'pagoda';
      } else if (ratio > 0.28 && ratio < 0.44) {
        // Gentle central hillside bridge dip + distant clocktower spire
        bh = 18 + Math.random() * 28;
        if (Math.abs(ratio - 0.36) < 0.03) {
          bh = 112;
          roof = 'spire';
        }
      } else if (ratio > 0.68) {
        // Right side: modern Lumina Square skyline
        bh = 40 + Math.random() * 92;
        roof = Math.random() > 0.65 ? 'step' : 'flat';
      }

      const windows = [];
      const cols = Math.max(2, Math.floor((bw - 10) / 9));
      const rows = Math.max(1, Math.floor((bh - 14) / 11));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.56) {
            windows.push({
              ox: 6 + c * 9,
              oy: 10 + r * 11,
              color: Math.random() > 0.28 ? 'rgba(255, 224, 152, 0.72)' : 'rgba(239, 150, 69, 0.58)',
              flicker: Math.random() * Math.PI * 2,
            });
          }
        }
      }

      buildings.push({ x, w: bw, h: bh, roof, windows });
      x += bw - 2 + Math.random() * 6;
    }
    this.skyline = buildings;
  }

  _getChibi(avatarId) {
    if (!this.chibiCache.has(avatarId)) {
      this.chibiCache.set(avatarId, renderChibiSpriteCanvas(avatarId, 3));
    }
    return this.chibiCache.get(avatarId);
  }

  _getMiniAvatar(avatarId) {
    if (!this.miniAvatarCache.has(avatarId)) {
      this.miniAvatarCache.set(avatarId, renderAvatarCanvas(avatarId, 1));
    }
    return this.miniAvatarCache.get(avatarId);
  }

  setCharacters(list) {
    // Smoothly preserve jump animation & displayX for existing characters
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

  showBubble(characterId, text, durationMs = 5200) {
    if (!text) return;
    this.bubbles.set(characterId, {
      text: String(text).slice(0, 40),
      until: performance.now() + durationMs,
    });
    const target = this.characters.find((c) => c.id === characterId);
    if (target) target.jumpVel = -125;
  }

  bounceCharacter(characterId) {
    const target = this.characters.find((c) => c.id === characterId);
    if (target) target.jumpVel = -140;
  }

  getCharacterAt(px, py) {
    for (let i = this.hitBoxes.length - 1; i >= 0; i--) {
      const box = this.hitBoxes[i];
      if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
        return box.character;
      }
    }
    return null;
  }

  spawnShootingStar() {
    const startX = Math.random() * this.width * 0.65;
    const startY = 20 + Math.random() * (this.horizonY * 0.35);
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: 360 + Math.random() * 180,
      vy: 140 + Math.random() * 90,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.4,
    });
  }

  launchWishLantern({ avatarId, nickname, text }) {
    const startX = this.width * (0.18 + Math.random() * 0.64);
    this.lanterns.push({
      x: startX,
      y: this.horizonY + 12,
      vx: -6 + Math.random() * 12,
      vy: -22 - Math.random() * 8,
      size: 16,
      phase: Math.random() * Math.PI * 2,
      isWish: true,
      text: String(text || '').slice(0, 26),
      nickname: String(nickname || '').slice(0, 12),
      avatarId: avatarId || 'paimon',
      alpha: 1,
    });
    if (this.lanterns.length > 34) {
      const ambIdx = this.lanterns.findIndex((l) => !l.isWish);
      if (ambIdx >= 0) this.lanterns.splice(ambIdx, 1);
      else this.lanterns.shift();
    }
    this.spawnShootingStar();
    if (this.sound) this.sound.playLanternChime();
  }

  launchFirework({
    targetXNorm,
    targetYNorm,
    style = 'chrysanthemum',
    colors,
    nickname = '',
    avatarId = 'aether',
    characterId = '',
    playAudio = true,
    quiet = false,
  }) {
    if (this.rockets.length >= MAX_ROCKETS) return;
    const tx = Math.max(48, Math.min(this.width - 48, targetXNorm * this.width));
    const ty = Math.max(58, Math.min(this.horizonY - 56, targetYNorm * this.height));

    // Launch from the character's position if present, otherwise nearby waterfront
    const actor = characterId ? this.characters.find((c) => c.id === characterId) : null;
    const sx = actor ? actor.displayX * this.width : tx + (Math.random() - 0.5) * 90;
    const sy = this.horizonY + 6;

    const palette = Array.isArray(colors) && colors.length ? colors : getAvatarById(avatarId).signatureColors;
    const flightDuration = 0.62 + (1 - ty / this.height) * 0.28 + Math.random() * 0.1;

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
      colors: palette,
      nickname,
      avatarId,
      quiet,
      trail: [],
    });

    if (actor) actor.jumpVel = -115;
    if (playAudio && !quiet && this.sound) this.sound.playLaunch();
  }

  triggerMidnightFinale() {
    for (const id of this.finaleTimers) clearTimeout(id);
    this.finaleTimers = [];

    const waves = [
      { delay: 0, x: 0.22, y: 0.26, style: 'peony', colors: ['#F4CE85', '#E24E42', '#FFF0C2'] },
      { delay: 180, x: 0.78, y: 0.25, style: 'peony', colors: ['#63CBB8', '#A9F2E4', '#F4CE85'] },
      { delay: 420, x: 0.5, y: 0.22, style: 'finale', colors: ['#FFE69C', '#F4B956', '#FAF3E3'] },
      { delay: 1050, x: 0.34, y: 0.3, style: 'willow', colors: ['#FFE69C', '#EF9645', '#FAF3E3'] },
      { delay: 1220, x: 0.66, y: 0.3, style: 'willow', colors: ['#FFAAC6', '#F4CE85', '#FAF3E3'] },
      { delay: 1750, x: 0.16, y: 0.22, style: 'saturn', colors: ['#7AC2FF', '#F4CE85', '#FAF3E3'] },
      { delay: 1920, x: 0.84, y: 0.22, style: 'saturn', colors: ['#F4CE85', '#E24E42', '#FFF0C2'] },
      { delay: 2500, x: 0.5, y: 0.24, style: 'crossette', colors: ['#FFE69C', '#63CBB8', '#E24E42'] },
      { delay: 3200, x: 0.26, y: 0.19, style: 'heart', colors: ['#FFAAC6', '#FFE69C', '#FFFFFF'] },
      { delay: 3450, x: 0.74, y: 0.19, style: 'heart', colors: ['#FF9C8A', '#FFE69C', '#FFFFFF'] },
      { delay: 4300, x: 0.5, y: 0.23, style: 'finale', colors: ['#FFE69C', '#F4CE85', '#FFFFFF'] },
      { delay: 4950, x: 0.18, y: 0.28, style: 'chrysanthemum', colors: ['#F4CE85', '#E24E42', '#FAF3E3'] },
      { delay: 5150, x: 0.82, y: 0.28, style: 'chrysanthemum', colors: ['#63CBB8', '#F4CE85', '#FAF3E3'] },
      { delay: 5600, x: 0.4, y: 0.21, style: 'willow', colors: ['#FFE69C', '#F4B956', '#FFFFFF'] },
      { delay: 5850, x: 0.6, y: 0.21, style: 'willow', colors: ['#FFE69C', '#F4B956', '#FFFFFF'] },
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
      const tid = setTimeout(() => this.spawnShootingStar(), i * 950);
      this.finaleTimers.push(tid);
    }
  }

  _addParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) return;
    this.particles.push(p);
  }

  _explodeRocket(rocket) {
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

    if (!quiet && this.sound) {
      this.sound.playBurst(style, style === 'finale' ? 1 : 0.85);
    }

    if (style === 'finale') {
      // Dot-matrix glowing 2027 formation + golden ring halo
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
      // Outer golden crown burst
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
      const count = 95;
      for (let i = 0; i < count; i++) {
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
      // Inner spherical core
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
      // Tilted ring 1
      const tilt = -0.36;
      for (let i = 0; i < 60; i++) {
        const t = (Math.PI * 2 * i) / 60;
        const rx = Math.cos(t) * 168;
        const ry = Math.sin(t) * 44;
        const vx = rx * Math.cos(tilt) - ry * Math.sin(tilt);
        const vy = rx * Math.sin(tilt) + ry * Math.cos(tilt);
        this._addParticle({
          x,
          y,
          vx,
          vy,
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
      const count = 88;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const scale = 8.4 + Math.random() * 1.4;
        this._addParticle({
          x,
          y,
          vx: hx * scale,
          vy: hy * scale,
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
      const count = 20;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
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
      const count = 110;
      for (let i = 0; i < count; i++) {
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

    // Default: crisp chrysanthemum crown with inner pistil
    const outer = 92;
    for (let i = 0; i < outer; i++) {
      const ang = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.08;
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

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.elapsed += dt;

      this._update(dt, now);
      this._render(now);

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _update(dt, now) {
    // Occasional diagonal shooting star
    if (Math.random() < dt * 0.14) {
      this.spawnShootingStar();
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) this.shootingStars.splice(i, 1);
    }

    // Update sky flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].alpha -= dt * 0.72;
      if (this.flashes[i].alpha <= 0) this.flashes.splice(i, 1);
    }

    // Update rockets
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

    // Update particles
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
      const maxTrail = p.willow ? 7 : 4;
      if (p.trail.length > maxTrail) p.trail.shift();

      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update sky lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.phase += dt * 1.4;
      l.x += (l.vx + Math.sin(l.phase) * 5) * dt;
      l.y += l.vy * dt;
      if (l.y < -60) {
        if (l.isWish) {
          this.lanterns.splice(i, 1);
        } else {
          l.y = this.horizonY - 4;
          l.x = 30 + Math.random() * (this.width - 60);
        }
      }
      if (l.x < -30) l.x = this.width + 20;
      if (l.x > this.width + 30) l.x = -20;
    }

    // Update characters smooth walk & joyful bounce
    for (const c of this.characters) {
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

    // Expire speech bubbles
    for (const [id, b] of this.bubbles.entries()) {
      if (now >= b.until) this.bubbles.delete(id);
    }

    // Subtle ambient sky background firework every few seconds if sky feels quiet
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

  _render(now) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const hy = this.horizonY;

    // 1. Nocturnal ink-navy sky gradient with warm horizon glow
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#050912');
    sky.addColorStop(0.54, '#0C172B');
    sky.addColorStop(0.84, '#152542');
    sky.addColorStop(1, '#26304B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy + 2);

    // Subtle warm festival horizon haze
    const haze = ctx.createRadialGradient(w * 0.5, hy, 20, w * 0.5, hy, Math.max(w * 0.55, 360));
    haze.addColorStop(0, 'rgba(239, 150, 69, 0.16)');
    haze.addColorStop(0.45, 'rgba(226, 78, 66, 0.06)');
    haze.addColorStop(1, 'rgba(21, 37, 66, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, hy * 0.4, w, hy * 0.65);

    // Dynamic firework sky glow flashes
    for (const f of this.flashes) {
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius);
      grad.addColorStop(0, this._hexAlpha(f.color, f.alpha));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
    }

    // 2. Twinkling stars
    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(this.elapsed * s.speed + s.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Crescent warm moon (upper right calm area; lower on narrow viewports so it clears countdown HUD)
    const mx = w < 680 ? w * 0.87 : w * 0.84;
    const my = w < 680 ? Math.max(168, hy * 0.3) : Math.max(82, hy * 0.22);
    const moonGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
    moonGlow.addColorStop(0, 'rgba(250, 236, 198, 0.24)');
    moonGlow.addColorStop(1, 'rgba(250, 236, 198, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FBF0D1';
    ctx.beginPath();
    ctx.arc(mx, my, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#091224';
    ctx.beginPath();
    ctx.arc(mx + 8, my - 6, 19, 0, Math.PI * 2);
    ctx.fill();

    // Shooting stars
    ctx.save();
    for (const s of this.shootingStars) {
      const t = 1 - s.life / s.maxLife;
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.22, s.y - s.vy * 0.22);
      g.addColorStop(0, `rgba(255, 244, 212, ${t * 0.9})`);
      g.addColorStop(1, 'rgba(255, 244, 212, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.22, s.y - s.vy * 0.22);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Ambient & Wish Sky Lanterns (behind foreground fireworks for depth)
    this._renderLanterns(ctx);

    // 4. Distant Festive Skyline Silhouette
    this._renderSkyline(ctx, hy);

    // 5. Shimmering Lakeside Water + Mirrored Firework Reflections
    this._renderWaterAndReflections(ctx, w, h, hy);

    // 6. Active Rockets & Additive Firework Particles in Sky
    this._renderRockets(ctx, 1, 0, 1);
    this._renderParticles(ctx, 1, 0, 1);

    // 7. Waterfront Stone Promenade + Pixel-Art Characters + Speech Bubbles
    this._renderPromenadeAndCharacters(ctx, w, h, now);
  }

  _renderLanterns(ctx) {
    for (const l of this.lanterns) {
      const glowR = l.isWish ? l.size * 3.4 : l.size * 2.4;
      const grad = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
      grad.addColorStop(0, `rgba(255, 215, 130, ${l.isWish ? 0.5 : 0.25 * l.alpha})`);
      grad.addColorStop(1, 'rgba(239, 150, 69, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      const lw = l.size * 0.85;
      const lh = l.size * 1.15;
      ctx.save();
      ctx.globalAlpha = l.alpha;
      ctx.fillStyle = l.isWish ? '#E86A38' : '#D9803A';
      ctx.beginPath();
      ctx.roundRect(l.x - lw / 2, l.y - lh / 2, lw, lh, l.isWish ? 4 : 2);
      ctx.fill();
      ctx.fillStyle = '#FFE4A3';
      ctx.fillRect(l.x - lw * 0.28, l.y - lh * 0.15, lw * 0.56, lh * 0.42);
      ctx.fillStyle = '#8F3C22';
      ctx.fillRect(l.x - lw * 0.35, l.y - lh / 2, lw * 0.7, 2);
      ctx.fillRect(l.x - lw * 0.28, l.y + lh / 2 - 2, lw * 0.56, 2);
      ctx.restore();

      // Wish lantern pill tag
      if (l.isWish && l.text) {
        ctx.save();
        ctx.font = '500 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        const label = `${l.nickname ? `${l.nickname}: ` : ''}${l.text}`;
        const tw = ctx.measureText(label).width;
        const bx = Math.max(12, Math.min(this.width - tw - 36, l.x + lw / 2 + 10));
        const by = l.y - 12;

        ctx.fillStyle = 'rgba(10, 17, 32, 0.72)';
        ctx.strokeStyle = 'rgba(244, 206, 133, 0.34)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 26, 22, 11);
        ctx.fill();
        ctx.stroke();

        const mini = this._getMiniAvatar(l.avatarId);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(mini, bx + 4, by + 3, 16, 16);

        ctx.fillStyle = '#FAF3E3';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 23, by + 11.5);
        ctx.restore();
      }
    }
  }

  _renderSkyline(ctx, hy) {
    if (!this.skyline) return;
    ctx.save();
    for (const b of this.skyline) {
      const top = hy - b.h;
      ctx.fillStyle = '#0A1120';
      ctx.fillRect(b.x, top, b.w, b.h + 2);

      if (b.roof === 'pagoda') {
        // Upturned Liyue pavilion eaves
        ctx.fillStyle = '#080E1B';
        ctx.beginPath();
        ctx.moveTo(b.x - 10, top + 6);
        ctx.quadraticCurveTo(b.x + b.w * 0.5, top - 16, b.x + b.w + 10, top + 6);
        ctx.lineTo(b.x + b.w + 5, top + 10);
        ctx.lineTo(b.x - 5, top + 10);
        ctx.closePath();
        ctx.fill();
        // Tiny warm lantern dots on eaves
        ctx.fillStyle = 'rgba(244, 180, 88, 0.85)';
        ctx.fillRect(b.x - 6, top + 9, 3, 4);
        ctx.fillRect(b.x + b.w + 3, top + 9, 3, 4);
      } else if (b.roof === 'spire') {
        ctx.fillStyle = '#09101E';
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.25, top);
        ctx.lineTo(b.x + b.w * 0.5, top - 42);
        ctx.lineTo(b.x + b.w * 0.75, top);
        ctx.closePath();
        ctx.fill();
        // Illuminated observatory clockface
        ctx.fillStyle = 'rgba(244, 206, 133, 0.85)';
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, top + 18, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.roof === 'step') {
        ctx.fillStyle = '#0A1120';
        ctx.fillRect(b.x + b.w * 0.2, top - 14, b.w * 0.6, 14);
      }

      // Warm lit windows
      for (const win of b.windows) {
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(this.elapsed * 0.8 + win.flicker);
        ctx.fillStyle = win.color;
        ctx.fillRect(b.x + win.ox, top + win.oy, 4, 5);
      }
      ctx.globalAlpha = 1;
    }

    // Subtle warm shore ribbon along horizon line
    const shore = ctx.createLinearGradient(0, hy - 3, 0, hy + 4);
    shore.addColorStop(0, 'rgba(244, 206, 133, 0)');
    shore.addColorStop(0.5, 'rgba(244, 206, 133, 0.38)');
    shore.addColorStop(1, 'rgba(244, 206, 133, 0)');
    ctx.fillStyle = shore;
    ctx.fillRect(0, hy - 3, this.width, 7);
    ctx.restore();
  }

  _renderWaterAndReflections(ctx, w, h, hy) {
    const lake = ctx.createLinearGradient(0, hy, 0, h);
    lake.addColorStop(0, '#0C1830');
    lake.addColorStop(0.42, '#091224');
    lake.addColorStop(1, '#060A14');
    ctx.fillStyle = lake;
    ctx.fillRect(0, hy, w, h - hy);

    // Clip to water region and draw mirrored compressed firework reflections
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hy, w, h - hy);
    ctx.clip();

    // Moon shimmer track on water
    const mx = w * 0.84;
    for (let i = 0; i < 12; i++) {
      const ry = hy + 8 + i * 11;
      if (ry > h) break;
      const rw = 20 + i * 5 + Math.sin(this.elapsed * 2 + i) * 10;
      ctx.fillStyle = `rgba(250, 232, 186, ${0.14 - i * 0.01})`;
      ctx.fillRect(mx - rw / 2, ry, rw, 2);
    }

    // Mirror active firework bursts & flashes softly onto the lake surface
    ctx.translate(0, hy * 1.48);
    ctx.scale(1, -0.48);
    ctx.globalAlpha = 0.34;
    this._renderParticles(ctx, 1, 0, 0.45);
    this._renderRockets(ctx, 1, 0, 0.45);
    ctx.restore();

    // Subtle horizontal water ripple streaks across lake
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ry = hy + 6 + (i / 16) * (h - hy) * 0.72;
      const shift = Math.sin(this.elapsed * 1.15 + i * 1.7) * 28;
      ctx.fillStyle = 'rgba(250, 240, 210, 0.04)';
      ctx.fillRect((i * 113 + shift) % w, ry, 42 + (i % 4) * 18, 1.5);
    }
    ctx.restore();
  }

  _renderRockets(ctx, alphaScale = 1, _offset = 0, _scaleY = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rockets) {
      const headColor = r.colors[0] || '#FFE69C';
      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let i = 1; i < r.trail.length; i++) {
          ctx.lineTo(r.trail[i].x, r.trail[i].y);
        }
        ctx.strokeStyle = this._hexAlpha(headColor, 0.55 * alphaScale);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255, 248, 224, ${0.95 * alphaScale})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Render subtle launcher nickname badge beside rising rocket (sky pass only)
    if (alphaScale === 1) {
      ctx.save();
      ctx.font = '500 10px "PingFang SC", "Microsoft YaHei", sans-serif';
      for (const r of this.rockets) {
        if (!r.nickname) continue;
        const p = r.elapsed / r.duration;
        const a = p < 0.8 ? 0.82 : (1 - p) * 4;
        if (a <= 0.05) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#FAF3E3';
        ctx.fillText(r.nickname, r.x + 8, r.y + 3);
      }
      ctx.restore();
    }
  }

  _renderParticles(ctx, alphaScale = 1) {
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
        for (let i = 1; i < p.trail.length; i++) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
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

  _renderPromenadeAndCharacters(ctx, w, h, now) {
    const promenadeY = Math.max(this.horizonY + 36, h - this.dockSafeHeight - 10);

    // Scenic stone terrace railing & warm lantern posts along waterfront
    ctx.save();
    ctx.fillStyle = 'rgba(12, 18, 30, 0.92)';
    ctx.fillRect(0, promenadeY - 2, w, h - promenadeY + 4);
    ctx.strokeStyle = 'rgba(244, 206, 133, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, promenadeY - 1);
    ctx.lineTo(w, promenadeY - 1);
    ctx.stroke();

    // Small warm harbor lamp posts along the promenade
    const postCount = Math.max(3, Math.floor(w / 240));
    for (let i = 0; i <= postCount; i++) {
      const lx = 36 + (i / postCount) * (w - 72);
      const glow = ctx.createRadialGradient(lx, promenadeY - 28, 2, lx, promenadeY - 28, 42);
      glow.addColorStop(0, 'rgba(244, 198, 112, 0.24)');
      glow.addColorStop(1, 'rgba(244, 198, 112, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, promenadeY - 28, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1F293B';
      ctx.fillRect(lx - 1.5, promenadeY - 28, 3, 28);
      ctx.fillStyle = '#FFE4A3';
      ctx.beginPath();
      ctx.arc(lx, promenadeY - 29, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Draw pixel-art characters standing on the stone balustrade overlooking the sky & lake
    this.hitBoxes = [];
    const sorted = [...this.characters].sort((a, b) => {
      if (a.isSelf) return 1;
      if (b.isSelf) return -1;
      return (a.isNpc ? 0 : 1) - (b.isNpc ? 0 : 1);
    });

    const placedBubbles = [];
    for (const c of sorted) {
      const sprite = this._getChibi(c.avatarId);
      const drawW = 48; // 16 * 3
      const drawH = 66; // 22 * 3
      const cx = Math.max(28, Math.min(w - 28, c.displayX * w));
      const bob = Math.sin(this.elapsed * 2.4 + c.phase) * 1.4;
      const drawX = Math.round(cx - drawW / 2);
      const drawY = Math.round(promenadeY - drawH + 10 + c.jumpOffset + bob);

      // Subtle warm highlight aura under self
      if (c.isSelf) {
        const selfGlow = ctx.createRadialGradient(cx, promenadeY - 8, 2, cx, promenadeY - 8, 30);
        selfGlow.addColorStop(0, 'rgba(244, 206, 133, 0.28)');
        selfGlow.addColorStop(1, 'rgba(244, 206, 133, 0)');
        ctx.fillStyle = selfGlow;
        ctx.beginPath();
        ctx.arc(cx, promenadeY - 8, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
      ctx.restore();

      this.hitBoxes.push({ x: drawX - 4, y: drawY - 4, w: drawW + 8, h: drawH + 18, character: c });

      // Crisp name tag directly beneath feet on the promenade edge
      ctx.save();
      ctx.font = c.isSelf
        ? '600 11px "PingFang SC", "Microsoft YaHei", sans-serif'
        : '500 10px "PingFang SC", "Microsoft YaHei", sans-serif';
      const label = c.isSelf ? `★ ${c.nickname}` : c.nickname;
      const tw = ctx.measureText(label).width;
      const ty = promenadeY + 13;
      const tx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, cx));

      ctx.fillStyle = c.isSelf ? 'rgba(244, 206, 133, 0.2)' : 'rgba(6, 11, 22, 0.62)';
      ctx.beginPath();
      ctx.roundRect(tx - tw / 2 - 6, ty - 9, tw + 12, 16, 8);
      ctx.fill();

      ctx.fillStyle = c.isSelf ? '#F7DCA0' : c.isNpc ? 'rgba(250, 243, 227, 0.72)' : '#FAF3E3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx, ty - 1);
      ctx.restore();

      // Speech bubble above head (stagger vertically if another bubble overlaps horizontally)
      const bubble = this.bubbles.get(c.id);
      if (bubble && now < bubble.until) {
        const rem = (bubble.until - now) / 1000;
        const alpha = rem < 0.6 ? Math.max(0, rem / 0.6) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '500 12px "PingFang SC", "Microsoft YaHei", sans-serif';
        const bw = Math.min(220, ctx.measureText(bubble.text).width + 20);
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

        ctx.fillStyle = 'rgba(10, 17, 32, 0.86)';
        ctx.strokeStyle = 'rgba(244, 206, 133, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();

        // Tiny pointer tail only when resting directly above the speaker's head
        if (Math.abs(by - (drawY - bh - 10)) < 2) {
          ctx.beginPath();
          ctx.moveTo(cx - 5, by + bh);
          ctx.lineTo(cx, by + bh + 6);
          ctx.lineTo(cx + 5, by + bh);
          ctx.fillStyle = 'rgba(10, 17, 32, 0.86)';
          ctx.fill();
        }

        ctx.fillStyle = '#FAF3E3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bubble.text, bx + bw / 2, by + bh / 2 + 0.5, bw - 14);
        ctx.restore();
      }
    }
  }

  _hexAlpha(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(244, 206, 133, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
