// Reference-matched 28x32 big-head fluffy chibi pixel sprite composer
// with character-specific head shapes, elf ears, barefoot sandals, dual-tone eyes,
// and handcrafted per-character signature details for all 36 characters.
// ZERO harsh #000000 or #1D1829 outlines.

export const SPRITE_W = 28;
export const SPRITE_H = 32;

export type SpritePose = 'idle' | 'blink' | 'walkL' | 'walkR' | 'cheer';

export type HeadShape = 'fluffy' | 'sleek' | 'twinBuns' | 'petite' | 'spiky';

export type BackHairStyle =
  | 'short'
  | 'bob'
  | 'longStraight'
  | 'twintails'
  | 'sideTail'
  | 'highPony'
  | 'spikyFlame'
  | 'lionMane'
  | 'ringlets';

export type BangsStyle = 'himeBlunt' | 'partedSoft' | 'spikyBoy' | 'sideSweep' | 'fluffyBob';
export type EyeStyle = 'dot' | 'sleek' | 'bright' | 'hetero' | 'serene' | 'dual';
export type MouthStyle = 'smile' | 'neutral' | 'cat';
export type OutfitStyle =
  | 'coatTails'
  | 'kimonoHaori'
  | 'pleatedDress'
  | 'schoolIdol'
  | 'streetTech'
  | 'capelet';

export type HeadwearStyle =
  | 'none'
  | 'hutaoHat'
  | 'furinaTopHat'
  | 'foxEars'
  | 'kokoshnik'
  | 'paimonCrown'
  | 'sandroneBonnet'
  | 'columbinaWings'
  | 'mavuikaShades'
  | 'raidenPin'
  | 'nahidaLeaf'
  | 'robinWings'
  | 'aventurineHat'
  | 'silverwolfVisor'
  | 'jingyuanRibbon'
  | 'hornsLong'
  | 'hornsSmall'
  | 'angelHaloMint'
  | 'angelHaloPink'
  | 'angelHaloTeal'
  | 'lumineFlowers'
  | 'ahoge'
  | 'zhuyuanTie'
  | 'astrayaoCrescent'
  | 'belleClips'
  | 'fireflyRibbon'
  | 'kafkaShades';

export type CustomSpecies = 'human' | 'zhimasu' | 'eous';

export interface SpriteColors {
  hair: string;
  hairShade: string;
  hairLight: string;
  hairEdge?: string;
  hairTip?: string;
  skin?: string;
  skinShade?: string;
  blush?: string;
  neckShade?: string;
  eyeDark?: string;
  eye: string;
  eyeGlow?: string;
  eyeRightDark?: string;
  eyeRight?: string;
  eyeRightGlow?: string;
  eyeSparkle?: string;
  top: string;
  topShade: string;
  bottom: string;
  bottomShade: string;
  trim: string;
  accent: string;
  socks?: string;
  shoe: string;
  shoeShade: string;
  hatMain?: string;
  hatShade?: string;
  hatAccent?: string;
}

export interface SpriteSpec {
  species?: CustomSpecies;
  portraitCropY?: number;
  headShape?: HeadShape;
  elfEars?: boolean;
  barefoot?: boolean;
  backHair: BackHairStyle;
  bangs: BangsStyle;
  eyeStyle: EyeStyle;
  mouthStyle?: MouthStyle;
  outfit: OutfitStyle;
  headwear: HeadwearStyle;
  colors: SpriteColors;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [80, 80, 100];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(26, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function shadeColor(hex: string, factor: number, blueLift = 10): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r * factor, g * factor, b * factor + blueLift);
}

function tintColor(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}

class PixelBuf {
  grid: (string | null)[][];

  constructor(readonly w = SPRITE_W, readonly h = SPRITE_H) {
    this.grid = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }

  px(x: number, y: number, color: string | undefined | null): void {
    if (!color) return;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.grid[iy][ix] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string | undefined | null): void {
    if (!color) return;
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) this.px(x + dx, y + dy, color);
    }
  }

  span(y: number, x1: number, x2: number, color: string | undefined | null): void {
    if (!color) return;
    const a = Math.min(x1, x2);
    const b = Math.max(x1, x2);
    for (let x = a; x <= b; x++) this.px(x, y, color);
  }

  clearRect(x: number, y: number, w: number, h: number): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const ix = Math.round(x + dx);
        const iy = Math.round(y + dy);
        if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) this.grid[iy][ix] = null;
      }
    }
  }
}

function getPalette(c: SpriteColors) {
  const hairEdge = c.hairEdge || shadeColor(c.hairShade, 0.78, 12);
  const topEdge = shadeColor(c.topShade, 0.78, 10);
  const bottomEdge = shadeColor(c.bottomShade, 0.78, 10);
  const eyeDark = c.eyeDark || shadeColor(c.eye, 0.62, 14);
  const eyeGlow = c.eyeGlow || tintColor(c.eye, 0.42);
  const eyeRight = c.eyeRight || c.eye;
  const eyeRightDark = c.eyeRightDark || shadeColor(eyeRight, 0.62, 14);
  const eyeRightGlow = c.eyeRightGlow || tintColor(eyeRight, 0.42);
  return {
    hairEdge,
    topEdge,
    bottomEdge,
    eyeDark,
    eyeGlow,
    eyeRight,
    eyeRightDark,
    eyeRightGlow,
    skin: c.skin || '#FFE5D2',
    skinShade: c.skinShade || '#EBBFA8',
    neckShade: c.neckShade || '#9E6858',
    blush: c.blush || '#F49D9F',
    lipDot: '#F5C4B8',
    eyeSparkle: c.eyeSparkle || '#FFF9F2',
  };
}

// ---------- Bespoke 28x32 Non-Humanoid Sprites ----------

function drawZhimasu(buf: PixelBuf, c: SpriteColors, pose: SpritePose): void {
  const p = getPalette(c);
  const sy = pose === 'cheer' ? -1 : 0;
  const wx = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;
  const fur = c.hair;
  const furLight = c.hairLight;
  const furShade = c.hairShade;
  const furEdge = p.hairEdge;
  const earRed = c.accent;
  const bandage = c.trim;
  const gold = c.bottom;

  // Pointy cat ears
  buf.px(6 + wx, 5 + sy, furEdge);
  buf.span(6 + sy, 5 + wx, 7 + wx, furEdge);
  buf.span(7 + sy, 5 + wx, 8 + wx, fur);
  buf.span(8 + sy, 5 + wx, 9 + wx, fur);
  buf.span(9 + sy, 5 + wx, 10 + wx, fur);
  buf.px(5 + wx, 7 + sy, furEdge);
  buf.px(5 + wx, 8 + sy, furEdge);
  buf.px(5 + wx, 9 + sy, furEdge);
  buf.px(7 + wx, 7 + sy, earRed);
  buf.span(8 + sy, 7 + wx, 8 + wx, earRed);
  buf.span(9 + sy, 7 + wx, 8 + wx, '#EE7278');

  buf.px(21 + wx, 5 + sy, furEdge);
  buf.span(6 + sy, 20 + wx, 22 + wx, furEdge);
  buf.span(7 + sy, 19 + wx, 22 + wx, fur);
  buf.span(8 + sy, 18 + wx, 22 + wx, fur);
  buf.span(9 + sy, 17 + wx, 22 + wx, fur);
  buf.px(22 + wx, 7 + sy, furEdge);
  buf.px(22 + wx, 8 + sy, furEdge);
  buf.px(22 + wx, 9 + sy, furEdge);
  buf.px(20 + wx, 7 + sy, earRed);
  buf.span(8 + sy, 19 + wx, 20 + wx, earRed);
  buf.span(9 + sy, 19 + wx, 20 + wx, '#EE7278');

  // Plump mochi body
  buf.span(8 + sy, 10 + wx, 17 + wx, furEdge);
  buf.span(9 + sy, 8 + wx, 19 + wx, fur);
  buf.span(9 + sy, 10 + wx, 16 + wx, furLight);
  for (let y = 10; y <= 19; y++) {
    const x1 = y >= 17 ? 5 : 6;
    const x2 = y >= 17 ? 22 : 21;
    buf.span(y + sy, x1 + wx, x2 + wx, fur);
    buf.px(x1 + wx, y + sy, furEdge);
    buf.px(x2 + wx, y + sy, furEdge);
  }
  buf.span(10 + sy, 10 + wx, 14 + wx, furLight);
  buf.span(19 + sy, 6 + wx, 21 + wx, furShade);
  buf.span(20 + sy, 6 + wx, 21 + wx, furEdge);

  // Crimson forehead tuft + crisp X-bandage
  buf.span(10 + sy, 13 + wx, 14 + wx, '#803542');
  buf.px(16 + wx, 9 + sy, bandage);
  buf.px(19 + wx, 9 + sy, bandage);
  buf.span(10 + sy, 17 + wx, 18 + wx, bandage);
  buf.px(16 + wx, 11 + sy, '#DCE1EC');
  buf.px(19 + wx, 11 + sy, '#DCE1EC');
  buf.span(12 + sy, 17 + wx, 19 + wx, bandage);

  if (pose === 'cheer') {
    buf.rect(3 + wx, 17 + sy, 3, 3, furLight);
    buf.rect(22 + wx, 17 + sy, 3, 3, furLight);
  }

  // Glowing crimson vertical-slit eyes
  if (pose === 'blink') {
    buf.span(15 + sy, 9 + wx, 11 + wx, p.eyeDark);
    buf.span(15 + sy, 16 + wx, 18 + wx, p.eyeDark);
  } else if (pose === 'cheer') {
    buf.px(9 + wx, 15 + sy, '#FF8088');
    buf.px(10 + wx, 14 + sy, '#FF8088');
    buf.px(11 + wx, 15 + sy, '#FF8088');
    buf.px(16 + wx, 15 + sy, '#FF8088');
    buf.px(17 + wx, 14 + sy, '#FF8088');
    buf.px(18 + wx, 15 + sy, '#FF8088');
  } else {
    buf.span(13 + sy, 9 + wx, 10 + wx, '#9E2A38');
    buf.px(9 + wx, 14 + sy, c.eye);
    buf.px(10 + wx, 14 + sy, '#2F212B');
    buf.px(9 + wx, 15 + sy, '#FF9DA2');
    buf.px(10 + wx, 15 + sy, '#FFE0E2');

    buf.span(13 + sy, 17 + wx, 18 + wx, '#9E2A38');
    buf.px(17 + wx, 14 + sy, '#2F212B');
    buf.px(18 + wx, 14 + sy, c.eye);
    buf.px(17 + wx, 15 + sy, '#FFE0E2');
    buf.px(18 + wx, 15 + sy, '#FF9DA2');
  }

  buf.span(16 + sy, 7 + wx, 8 + wx, p.blush);
  buf.span(16 + sy, 19 + wx, 20 + wx, p.blush);
  buf.px(12 + wx, 17 + sy, '#F5D2D6');
  buf.px(15 + wx, 17 + sy, '#F5D2D6');
  buf.span(17 + sy, 13 + wx, 14 + wx, '#D87E86');

  // Crimson & gold pleated cupcake wrapper
  const ws = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;
  for (let x = 5; x <= 22; x++) buf.px(x + ws, 20, x % 3 === 0 ? gold : '#F5D88A');
  buf.rect(13 + ws, 20, 2, 2, gold);
  buf.px(11 + ws, 20, '#E34E5E');
  buf.px(16 + ws, 20, '#E34E5E');

  for (let y = 21; y <= 29; y++) {
    const inset = Math.floor((y - 21) / 3);
    const x1 = 5 + inset;
    const x2 = 22 - inset;
    for (let x = x1; x <= x2; x++) {
      const col = x === x1 || x === x2 ? '#6E1E2B' : y >= 28 ? c.topShade : (x + inset) % 3 === 0 ? '#C2394A' : c.top;
      buf.px(x + ws, y, col);
    }
    if (y === 25) for (let x = x1 + 1; x < x2; x += 3) buf.px(x + ws, y, gold);
  }
  buf.span(30, 8 + ws, 19 + ws, '#6B1C28');
  buf.rect(22 + wx, 15 + sy, 2, 2, fur);
  buf.px(23 + wx, 14 + sy, earRed);
}

function drawEous(buf: PixelBuf, c: SpriteColors, pose: SpritePose): void {
  const p = getPalette(c);
  const body = c.top;
  const bodyLight = c.hairLight;
  const bodyEdge = p.topEdge;
  const scarf = c.accent;
  const scarfShade = c.hatShade || '#B8323B';
  const belly = c.trim;
  const b = pose === 'cheer' ? -1 : 0;

  // Tall rounded Bangboo ears
  buf.span(2 + b, 9, 11, bodyEdge);
  for (let y = 3; y <= 10; y++) {
    buf.span(y + b, 8, 12, body);
    buf.px(8, y + b, bodyEdge);
    buf.px(12, y + b, bodyEdge);
    buf.span(y + b, 9, 11, c.hair);
  }
  buf.px(10, 4 + b, '#8F99B0');

  buf.span(2 + b, 16, 18, bodyEdge);
  for (let y = 3; y <= 10; y++) {
    buf.span(y + b, 15, 19, body);
    buf.px(15, y + b, bodyEdge);
    buf.px(19, y + b, bodyEdge);
    buf.span(y + b, 16, 18, c.hair);
  }
  buf.px(17, 4 + b, '#8F99B0');

  // Plump head & visor
  buf.span(9 + b, 9, 18, bodyEdge);
  buf.span(10 + b, 7, 20, bodyLight);
  for (let y = 11; y <= 18; y++) {
    buf.span(y + b, 6, 21, body);
    buf.px(6, y + b, bodyEdge);
    buf.px(21, y + b, bodyEdge);
    buf.px(7, y + b, bodyLight);
  }
  buf.span(19 + b, 7, 20, c.topShade);

  buf.span(12 + b, 9, 18, '#364059');
  for (let y = 13; y <= 17; y++) buf.span(y + b, 8, 19, '#272E42');
  buf.span(12 + b, 10, 12, '#4C597A');

  if (pose === 'blink') {
    buf.span(15 + b, 10, 12, c.eye);
    buf.span(15 + b, 15, 17, c.eye);
  } else if (pose === 'cheer') {
    buf.px(9, 16 + b, '#FFF0A8');
    buf.span(15 + b, 10, 11, c.eye);
    buf.px(12, 16 + b, '#FFF0A8');
    buf.px(15, 16 + b, '#FFF0A8');
    buf.span(15 + b, 16, 17, c.eye);
    buf.px(18, 16 + b, '#FFF0A8');
  } else {
    buf.rect(10, 14 + b, 2, 3, c.eye);
    buf.px(10, 14 + b, '#FFF5BD');
    buf.px(11, 16 + b, '#DE9F2F');
    buf.rect(16, 14 + b, 2, 3, c.eye);
    buf.px(16, 14 + b, '#FFF5BD');
    buf.px(17, 16 + b, '#DE9F2F');
  }

  // Scarlet scarf + fluttering tail
  buf.span(19 + b, 7, 20, scarf);
  buf.span(20 + b, 7, 20, scarfShade);
  buf.span(19 + b, 11, 16, '#FF7A73');
  const tailX = pose === 'walkL' ? 1 : 0;
  buf.rect(18 + tailX, 20 + b, 3, 4, scarf);
  buf.span(24 + b, 18 + tailX, 20 + tailX, scarfShade);

  // Belly with "01" badge
  for (let y = 21; y <= 26; y++) {
    buf.span(y, 8, 19, body);
    buf.px(8, y, bodyEdge);
    buf.px(19, y, bodyEdge);
  }
  buf.rect(10, 22, 8, 4, belly);
  buf.span(26, 11, 16, '#DCE2EC');
  buf.rect(11, 23, 2, 3, '#3D4761');
  buf.px(12, 24, belly);
  buf.rect(15, 23, 1, 3, '#F27D3B');

  if (pose === 'cheer') {
    buf.rect(5, 17, 3, 4, bodyLight);
    buf.rect(20, 17, 3, 4, bodyLight);
  } else {
    const lo = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;
    buf.rect(5, 21 + lo, 3, 4, body);
    buf.px(5, 21 + lo, bodyEdge);
    buf.rect(20, 21 - lo, 3, 4, body);
    buf.px(22, 21 - lo, bodyEdge);
  }

  const ll = pose === 'walkL' ? -2 : 0;
  const rl = pose === 'walkR' ? -2 : 0;
  buf.rect(10, 27 + ll, 3, 3, body);
  buf.span(30 + ll, 10, 12, bodyEdge);
  buf.span(28 + ll, 10, 12, '#57617A');
  buf.rect(15, 27 + rl, 3, 3, body);
  buf.span(30 + rl, 15, 17, bodyEdge);
  buf.span(28 + rl, 15, 17, '#57617A');
}

// ---------- Standard 28x32 Chibi Layers ----------

function drawBackHair(buf: PixelBuf, spec: SpriteSpec, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const h = c.hair;
  const hs = c.hairShade;
  const hl = c.hairLight;
  const he = p.hairEdge;
  const ht = c.hairTip || c.hairShade;

  switch (spec.backHair) {
    case 'short':
      for (let y = 7; y <= 18; y++) {
        buf.span(y, 5, 22, y >= 15 ? hs : h);
        buf.px(5, y, he);
        buf.px(22, y, he);
      }
      if (spec.headShape === 'spiky') {
        buf.px(4, 12, he);
        buf.px(23, 11, he);
      }
      break;

    case 'bob':
      for (let y = 8; y <= 20; y++) {
        const w = y >= 14 && y <= 18 ? 1 : 0;
        const x1 = 4 - w;
        const x2 = 23 + w;
        buf.span(y, x1, x2, y >= 18 ? ht : h);
        buf.px(x1, y, he);
        buf.px(x2, y, he);
      }
      buf.span(21, 5, 9, ht);
      buf.span(21, 18, 22, ht);
      buf.px(6, 22, he);
      buf.px(21, 22, he);
      break;

    case 'longStraight':
      for (let y = 8; y <= 28; y++) {
        const flare = y >= 19 ? 1 : 0;
        const x1 = 4 - flare;
        const x2 = 23 + flare;
        buf.span(y, x1, x2, y >= 24 ? ht : h);
        buf.px(x1, y, he);
        buf.px(x2, y, he);
        if (y >= 20 && y <= 25 && y % 3 === 0) {
          buf.px(x1 + 1, y, hl);
          buf.px(x2 - 1, y, hl);
        }
      }
      buf.span(29, 3, 7, ht);
      buf.span(29, 20, 24, ht);
      buf.px(3, 29, he);
      buf.px(24, 29, he);
      buf.px(5, 30, he);
      buf.px(22, 30, he);
      break;

    case 'twintails':
      for (let y = 8; y <= 19; y++) {
        buf.span(y, 5, 22, hs);
        buf.px(5, y, he);
        buf.px(22, y, he);
      }
      for (let y = 11; y <= 28; y++) {
        const sway = y < 16 ? 0 : y < 23 ? -1 : 0;
        const lx = 2 + sway;
        const rx = 22 - sway;
        const col = y >= 24 ? ht : h;
        buf.rect(lx, y, 4, 1, col);
        buf.px(lx, y, he);
        buf.px(lx + 2, y, y >= 24 ? ht : hl);
        buf.rect(rx, y, 4, 1, col);
        buf.px(rx + 3, y, he);
        buf.px(rx + 1, y, y >= 24 ? ht : hl);
      }
      buf.rect(5, 13, 2, 2, c.accent);
      buf.rect(21, 13, 2, 2, c.accent);
      break;

    case 'sideTail':
      for (let y = 8; y <= 18; y++) {
        buf.span(y, 5, 22, h);
        buf.px(5, y, he);
        buf.px(22, y, he);
      }
      for (let y = 11; y <= 27; y++) {
        const sway = y < 17 ? 0 : 1;
        const rx = 20 + sway;
        buf.rect(rx, y, 5, 1, y >= 23 ? ht : h);
        buf.px(rx + 4, y, he);
        buf.px(rx + 1, y, y >= 23 ? ht : hl);
      }
      buf.px(23, 28, he);
      buf.rect(19, 13, 2, 2, c.accent);
      break;

    case 'highPony':
      for (let y = 8; y <= 18; y++) {
        buf.span(y, 5, 22, h);
        buf.px(5, y, he);
        buf.px(22, y, he);
      }
      buf.span(3, 18, 22, he);
      buf.span(4, 18, 23, hl);
      for (let y = 5; y <= 24; y++) {
        const rx = y < 12 ? 20 : 21;
        const w = y < 18 ? 4 : 3;
        buf.rect(rx, y, w, 1, y >= 20 ? ht : h);
        buf.px(rx + w - 1, y, he);
        buf.px(rx + 1, y, y >= 20 ? ht : hl);
      }
      buf.rect(18, 5, 2, 2, c.accent);
      break;

    case 'spikyFlame':
      for (let y = 8; y <= 28; y++) {
        const spike = y % 3 === 0 ? 1 : 0;
        const x1 = (y >= 19 ? 2 : 4) - spike;
        const x2 = (y >= 19 ? 25 : 23) + spike;
        buf.span(y, x1, x2, y >= 24 ? '#FFD052' : y >= 19 ? '#F57A32' : h);
        buf.px(x1, y, y >= 21 ? '#FF8F38' : he);
        buf.px(x2, y, y >= 21 ? '#FF8F38' : he);
      }
      buf.span(29, 2, 8, '#FFD052');
      buf.span(29, 19, 25, '#FFD052');
      buf.px(4, 30, '#FFD052');
      buf.px(23, 30, '#FFD052');
      break;

    case 'lionMane':
      for (let y = 7; y <= 28; y++) {
        const wave = y >= 13 && y <= 24 ? 1 : 0;
        const x1 = 3 - wave;
        const x2 = 24 + wave;
        buf.span(y, x1, x2, y >= 26 ? hs : h);
        buf.px(x1, y, he);
        buf.px(x2, y, he);
        if (y % 4 === 0 && y < 25) {
          buf.px(x1 + 2, y, hl);
          buf.px(x2 - 2, y, hl);
        }
      }
      buf.span(29, 4, 9, he);
      buf.span(29, 18, 23, he);
      break;

    case 'ringlets':
      for (let y = 8; y <= 19; y++) {
        buf.span(y, 5, 22, hs);
        buf.px(5, y, he);
        buf.px(22, y, he);
      }
      for (let y = 12; y <= 27; y++) {
        const band = (y - 12) % 3 === 0;
        const w = y >= 24 ? 3 : 4;
        const col = band ? hl : hs;
        buf.rect(2, y, w, 1, col);
        buf.px(2, y, he);
        buf.rect(26 - w, y, w, 1, col);
        buf.px(25, y, he);
      }
      break;
  }
}

function drawBoots(buf: PixelBuf, spec: SpriteSpec, pose: SpritePose, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const ll = pose === 'walkL' ? -2 : 0;
  const rl = pose === 'walkR' ? -2 : 0;

  if (spec.barefoot) {
    // Delicate barefoot feet with ribbon/gold anklet (Nahida / Columbina)
    buf.rect(10, 27 + ll, 3, 2, p.skin);
    buf.span(27 + ll, 10, 12, c.trim);
    buf.span(29 + ll, 10, 12, p.skinShade);

    buf.rect(15, 27 + rl, 3, 2, p.skin);
    buf.span(27 + rl, 15, 17, c.trim);
    buf.span(29 + rl, 15, 17, p.skinShade);
    return;
  }

  const shoeEdge = shadeColor(c.shoeShade, 0.72, 10);
  buf.rect(10, 27 + ll, 3, 3, c.shoe);
  buf.span(27 + ll, 10, 12, c.trim);
  buf.span(30 + ll, 10, 12, shoeEdge);
  buf.px(10, 28 + ll, c.shoeShade);

  buf.rect(15, 27 + rl, 3, 3, c.shoe);
  buf.span(27 + rl, 15, 17, c.trim);
  buf.span(30 + rl, 15, 17, shoeEdge);
  buf.px(17, 28 + rl, c.shoeShade);
}

function drawTorsoAndCape(buf: PixelBuf, spec: SpriteSpec, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const te = p.topEdge;
  const be = p.bottomEdge;

  switch (spec.outfit) {
    case 'coatTails':
      for (let y = 21; y <= 27; y++) {
        const f = y >= 24 ? 1 : 0;
        buf.span(y, 6 - f, 8, c.topShade);
        buf.px(6 - f, y, te);
        buf.span(y, 19, 21 + f, c.topShade);
        buf.px(21 + f, y, te);
      }
      buf.span(28, 5, 7, te);
      buf.span(28, 20, 22, te);
      buf.rect(9, 20, 10, 4, c.top);
      buf.span(20, 10, 17, c.trim);
      buf.rect(13, 21, 2, 4, c.accent);
      buf.span(24, 9, 18, be);
      buf.span(24, 12, 15, c.trim);
      buf.rect(9, 25, 10, 2, c.bottom);
      buf.px(13, 26, c.bottomShade);
      buf.px(14, 26, c.bottomShade);
      buf.px(9, 26, c.accent);
      buf.px(18, 26, c.accent);
      break;

    case 'kimonoHaori':
      for (let y = 21; y <= 27; y++) {
        const f = y >= 24 ? 1 : 0;
        buf.span(y, 6 - f, 8, c.top);
        buf.px(6 - f, y, te);
        buf.span(y, 19, 21 + f, c.top);
        buf.px(21 + f, y, te);
      }
      buf.rect(9, 20, 10, 4, c.top);
      buf.span(20, 11, 16, c.trim);
      buf.px(12, 21, c.trim);
      buf.px(15, 21, c.trim);
      buf.span(22, 13, 14, c.trim);
      buf.span(23, 8, 19, c.accent);
      buf.span(24, 8, 19, be);
      buf.rect(12, 23, 4, 2, c.trim);
      buf.rect(8, 25, 12, 2, c.bottom);
      buf.px(11, 25, c.bottomShade);
      buf.px(16, 25, c.bottomShade);
      buf.span(26, 8, 19, be);
      break;

    case 'pleatedDress':
      buf.rect(9, 20, 10, 3, c.top);
      buf.span(20, 10, 17, c.trim);
      buf.rect(12, 21, 4, 2, c.accent);
      buf.span(23, 9, 18, c.trim);
      for (let y = 24; y <= 27; y++) {
        const f = y >= 26 ? 2 : 1;
        buf.span(y, 8 - f, 19 + f, c.bottom);
        buf.px(8 - f, y, be);
        buf.px(19 + f, y, be);
        buf.px(11, y, c.bottomShade);
        buf.px(16, y, c.bottomShade);
      }
      buf.span(27, 6, 21, c.trim);
      buf.px(10, 26, c.accent);
      buf.px(17, 26, c.accent);
      break;

    case 'schoolIdol':
      buf.rect(9, 20, 10, 4, c.top);
      buf.span(20, 9, 18, c.trim);
      buf.span(21, 10, 17, c.accent);
      buf.rect(13, 22, 2, 2, c.trim);
      buf.span(24, 8, 19, be);
      for (let y = 25; y <= 27; y++) {
        const f = y >= 26 ? 1 : 0;
        buf.span(y, 8 - f, 19 + f, c.bottom);
        buf.px(8 - f, y, be);
        buf.px(19 + f, y, be);
        buf.px(11, y, c.bottomShade);
        buf.px(16, y, c.bottomShade);
      }
      buf.span(27, 7, 20, c.trim);
      break;

    case 'streetTech':
      buf.rect(9, 20, 10, 4, c.top);
      buf.px(9, 21, te);
      buf.px(18, 21, te);
      buf.span(20, 11, 16, c.trim);
      buf.rect(13, 21, 2, 4, c.accent);
      buf.span(24, 9, 18, be);
      buf.rect(13, 24, 2, 1, c.trim);
      buf.rect(9, 25, 10, 2, c.bottom);
      buf.px(13, 26, c.bottomShade);
      buf.px(14, 26, c.bottomShade);
      buf.px(10, 25, c.accent);
      buf.px(17, 25, c.accent);
      break;

    case 'capelet':
      for (let y = 20; y <= 24; y++) {
        const f = Math.floor((y - 20) / 2);
        buf.span(y, 9 - f, 18 + f, y === 20 ? c.trim : c.top);
        buf.px(9 - f, y, te);
        buf.px(18 + f, y, te);
      }
      buf.rect(12, 21, 4, 2, c.accent);
      buf.span(24, 7, 20, c.trim);
      buf.rect(9, 25, 10, 2, c.bottom);
      buf.span(27, 9, 18, c.trim);
      break;
  }
}

function drawArms(buf: PixelBuf, spec: SpriteSpec, pose: SpritePose, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  if (pose === 'cheer') {
    buf.rect(6, 19, 2, 4, c.top);
    buf.rect(6, 17, 2, 2, p.skin);
    buf.rect(20, 19, 2, 4, c.top);
    buf.rect(20, 17, 2, 2, p.skin);
    return;
  }
  const lo = pose === 'walkL' ? 1 : pose === 'walkR' ? -1 : 0;
  buf.rect(7, 21 + lo, 2, 3, c.top);
  buf.px(7, 21 + lo, p.topEdge);
  buf.span(24 + lo, 7, 8, p.skin);
  buf.rect(19, 21 - lo, 2, 3, c.top);
  buf.px(20, 21 - lo, p.topEdge);
  buf.span(24 - lo, 19, 20, p.skin);
}

function drawHeadAndFace(buf: PixelBuf, spec: SpriteSpec, pose: SpritePose, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const h = c.hair;
  const hs = c.hairShade;
  const hl = c.hairLight;
  const he = p.hairEdge;
  const shape = spec.headShape || 'fluffy';

  // Terracotta neck shadow directly under chin
  buf.span(20, 12, 15, p.neckShade);

  // Twin buns drawn right behind crown (Nangong Yu!)
  if (shape === 'twinBuns') {
    buf.rect(5, 3, 4, 4, h);
    buf.span(2, 6, 7, he);
    buf.px(5, 3, he);
    buf.px(5, 4, he);
    buf.px(6, 4, hl);
    buf.span(6, 5, 8, '#FF6E91'); // pink ribbon hairband

    buf.rect(19, 3, 4, 4, h);
    buf.span(2, 20, 21, he);
    buf.px(22, 3, he);
    buf.px(22, 4, he);
    buf.px(21, 4, hl);
    buf.span(6, 19, 22, '#FF6E91');
  }

  // Crown dome (adjusted slightly for petite vs full)
  const topY = shape === 'petite' ? 5 : 4;
  buf.span(topY, 10, 17, he);
  buf.span(topY + 1, 8, 19, h);
  buf.px(7, topY + 1, he);
  buf.px(20, topY + 1, he);
  buf.span(6, 6, 21, h);
  buf.px(5, 6, he);
  buf.px(22, 6, he);
  buf.span(7, 5, 22, h);
  buf.px(4, 7, he);
  buf.px(23, 7, he);

  for (let y = 8; y <= 16; y++) {
    buf.span(y, 4, 23, h);
    buf.px(4, y, he);
    buf.px(23, y, he);
  }
  buf.span(17, 5, 22, h);
  buf.px(5, 17, he);
  buf.px(22, 17, he);
  buf.span(18, 6, 21, hs);

  // Character-appropriate crown/side tufts instead of generic spikes on everyone
  if (shape === 'spiky') {
    buf.px(13, 3, he);
    buf.px(14, 3, h);
    buf.px(12, 4, hl);
    buf.px(3, 10, he);
    buf.px(3, 11, h);
    buf.px(2, 12, he);
    buf.px(24, 9, he);
    buf.px(24, 10, h);
    buf.px(24, 13, he);
    buf.px(25, 13, h);
    buf.px(3, 15, he);
  } else if (shape === 'fluffy') {
    buf.px(3, 11, he);
    buf.px(24, 11, he);
    buf.px(3, 14, he);
    buf.px(24, 14, he);
  }

  // Glossy hair highlight arc
  buf.span(6, 9, 12, hl);
  buf.span(7, 8, 10, hl);
  buf.span(6, 16, 18, hl);
  buf.px(14, 8, hl);
  buf.px(13, 9, hl);
  buf.px(18, 7, hl);

  // Face skin
  buf.span(11, 8, 19, p.skinShade);
  for (let y = 12; y <= 17; y++) buf.span(y, 8, 19, p.skin);
  buf.span(18, 9, 18, p.skin);
  buf.span(19, 11, 16, p.skin);

  if (spec.elfEars) {
    // Pointed Fae / Elf ears (Nahida & Anastasya!)
    buf.span(14, 4, 6, p.skin);
    buf.span(15, 5, 7, p.skin);
    buf.px(4, 14, p.skinShade);
    buf.px(5, 16, '#C48A78');

    buf.span(14, 21, 23, p.skin);
    buf.span(15, 20, 22, p.skin);
    buf.px(23, 14, p.skinShade);
    buf.px(22, 16, '#C48A78');
  } else {
    buf.px(7, 15, p.skin);
    buf.px(20, 15, p.skin);
    buf.px(7, 16, '#C48A78');
    buf.px(20, 16, '#C48A78');
  }

  // Side cheek framing locks
  for (let y = 11; y <= 17; y++) {
    if (spec.elfEars && (y === 14 || y === 15)) continue;
    buf.px(6, y, y >= 15 ? hs : h);
    buf.px(7, y, y >= 16 ? hs : h);
    buf.px(20, y, y >= 16 ? hs : h);
    buf.px(21, y, y >= 15 ? hs : h);
  }
  buf.px(7, 18, he);
  buf.px(20, 18, he);
  buf.px(8, 19, he);
  buf.px(19, 19, he);

  // Layered bangs
  switch (spec.bangs) {
    case 'himeBlunt':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 21, h);
      buf.span(12, 7, 20, h);
      buf.span(13, 8, 10, h);
      buf.span(13, 12, 15, h);
      buf.span(13, 17, 19, h);
      buf.span(14, 13, 14, hs);
      buf.px(14, 15, he);
      break;
    case 'partedSoft':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 13, h);
      buf.span(11, 15, 21, h);
      buf.span(12, 7, 11, h);
      buf.span(12, 16, 20, h);
      buf.px(13, 12, h);
      buf.px(13, 13, hs);
      buf.px(14, 13, h);
      buf.px(13, 14, he);
      buf.px(9, 13, hs);
      buf.px(18, 13, hs);
      break;
    case 'spikyBoy':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 21, h);
      buf.span(12, 8, 10, h);
      buf.span(12, 12, 16, h);
      buf.span(12, 18, 20, h);
      buf.span(13, 12, 15, h);
      buf.px(14, 14, hs);
      buf.px(13, 15, he);
      buf.px(9, 13, hs);
      buf.px(19, 13, hs);
      break;
    case 'sideSweep':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 17, h);
      buf.span(12, 7, 15, h);
      buf.span(13, 11, 14, h);
      buf.px(13, 14, hs);
      buf.px(12, 15, he);
      buf.span(11, 19, 21, h);
      buf.px(20, 12, hs);
      break;
    case 'fluffyBob':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 12, h);
      buf.span(11, 14, 21, h);
      buf.px(8, 12, h);
      buf.px(10, 12, h);
      buf.span(12, 13, 14, h);
      buf.px(13, 13, hl);
      buf.px(14, 14, he);
      buf.px(17, 12, h);
      buf.px(19, 12, h);
      break;
  }

  // Blush
  buf.px(8, 17, p.blush);
  buf.px(9, 17, p.blush);
  buf.px(18, 17, p.blush);
  buf.px(19, 17, p.blush);

  // Iconic 2x3 vertical gradient glowing eyes (supports dual-tone & hetero!)
  if (pose === 'blink' || (spec.eyeStyle === 'serene' && pose !== 'cheer')) {
    buf.span(16, 10, 11, p.eyeDark);
    buf.span(16, 16, 17, p.eyeDark);
    if (spec.eyeStyle === 'serene') {
      buf.px(9, 15, p.eyeDark);
      buf.px(18, 15, p.eyeDark);
    }
  } else if (pose === 'cheer') {
    buf.px(9, 16, p.eyeDark);
    buf.px(10, 15, p.eyeDark);
    buf.px(11, 16, p.eyeDark);
    buf.px(16, 16, p.eyeDark);
    buf.px(17, 15, p.eyeDark);
    buf.px(18, 16, p.eyeDark);
  } else if (spec.eyeStyle === 'dual') {
    // 2-color vertical gradient eyes (March 7th, Firefly, Aventurine!)
    buf.span(14, 10, 11, p.eyeDark);
    buf.px(10, 15, p.eyeDark);
    buf.px(11, 15, c.eye);
    buf.px(10, 16, p.eyeGlow);
    buf.px(11, 16, p.eyeSparkle);

    buf.span(14, 16, 17, p.eyeDark);
    buf.px(16, 15, c.eye);
    buf.px(17, 15, p.eyeDark);
    buf.px(16, 16, p.eyeSparkle);
    buf.px(17, 16, p.eyeGlow);
  } else {
    buf.span(14, 10, 11, p.eyeDark);
    buf.px(10, 15, p.eyeDark);
    buf.px(11, 15, c.eye);
    buf.px(10, 16, p.eyeGlow);
    buf.px(11, 16, p.eyeSparkle);

    buf.span(14, 16, 17, p.eyeRightDark);
    buf.px(16, 15, p.eyeRight);
    buf.px(17, 15, p.eyeRightDark);
    buf.px(16, 16, p.eyeSparkle);
    buf.px(17, 16, p.eyeRightGlow);
  }

  if (pose === 'cheer') {
    buf.span(18, 13, 14, '#E87E84');
  } else if (spec.mouthStyle === 'cat') {
    buf.px(12, 18, '#D98E88');
    buf.span(18, 13, 14, '#F5C4B8');
    buf.px(15, 18, '#D98E88');
  } else {
    buf.span(18, 13, 14, p.lipDot);
  }
}

function drawHeadwear(buf: PixelBuf, spec: SpriteSpec): void {
  const c = spec.colors;
  const hm = c.hatMain || c.accent;
  const hs = c.hatShade || c.bottomShade;
  const he = shadeColor(hs, 0.78, 10);
  const ha = c.hatAccent || c.trim;

  switch (spec.headwear) {
    case 'none':
      break;
    case 'hutaoHat':
      buf.span(1, 10, 17, he);
      buf.span(2, 8, 19, hm);
      buf.span(3, 7, 20, hm);
      buf.span(4, 6, 21, hs);
      buf.span(5, 5, 22, hm);
      buf.span(6, 4, 23, he);
      buf.rect(13, 3, 2, 2, '#EBC46A');
      // Vivid plum blossom + green leaf + beige talisman strip
      buf.rect(19, 4, 3, 2, '#EB4A4B');
      buf.px(20, 3, '#FF807A');
      buf.px(20, 5, '#FFE48E');
      buf.px(18, 5, '#59B873');
      buf.rect(11, 4, 1, 3, '#EFE2C2');
      break;
    case 'furinaTopHat':
      // Tilted chic Fontaine mini top hat perched jauntily on LEFT
      buf.span(0, 6, 11, he);
      buf.span(1, 5, 12, hm);
      buf.span(2, 5, 12, hm);
      buf.span(3, 5, 12, '#62B0FF');
      buf.span(4, 4, 13, hs);
      buf.rect(10, 2, 2, 2, '#BCEBFF');
      // Curving tall white ahoge on RIGHT
      buf.px(16, 2, '#FFFFFF');
      buf.px(17, 1, '#FFFFFF');
      buf.px(18, 2, '#B6CBEB');
      buf.px(15, 3, '#EEF2FA');
      break;
    case 'foxEars':
      buf.px(8, 0, he);
      buf.span(1, 7, 9, hm);
      buf.span(2, 7, 10, hm);
      buf.span(3, 6, 10, hm);
      buf.span(4, 6, 11, hm);
      buf.span(5, 6, 11, hm);
      buf.px(8, 2, ha);
      buf.span(3, 7, 9, ha);
      buf.span(4, 7, 9, ha);

      buf.px(19, 0, he);
      buf.span(1, 18, 20, hm);
      buf.span(2, 17, 20, hm);
      buf.span(3, 17, 21, hm);
      buf.span(4, 16, 21, hm);
      buf.span(5, 16, 21, hm);
      buf.px(19, 2, ha);
      buf.span(3, 18, 20, ha);
      buf.span(4, 18, 20, ha);
      break;
    case 'kokoshnik':
      buf.span(0, 13, 14, '#FFFFFF');
      buf.span(1, 10, 17, '#A6E0FF');
      buf.span(2, 7, 20, hm);
      buf.span(2, 13, 14, '#FFFFFF');
      buf.span(3, 5, 22, hm);
      buf.px(8, 3, '#D8F3FF');
      buf.px(19, 3, '#D8F3FF');
      buf.span(4, 5, 22, hs);
      buf.span(4, 11, 16, '#E8F7FF');
      buf.span(5, 6, 21, '#C7EAFF');
      break;
    case 'paimonCrown':
      // Hollow floating rose-gold crown-halo
      buf.span(0, 11, 16, '#F5C469');
      buf.px(10, 1, '#E0A442');
      buf.px(17, 1, '#E0A442');
      buf.span(2, 11, 16, '#F7D06B');
      buf.px(13, 0, '#FFF1B8');
      break;
    case 'sandroneBonnet':
      // White-lace & gold Victorian doll bonnet with crimson lacing + black side bows
      buf.span(1, 9, 18, '#FAF6F0');
      buf.span(2, 7, 20, '#F0EAE0');
      buf.span(3, 5, 22, '#FAF6F0');
      buf.span(4, 5, 22, '#C83A44');
      buf.span(5, 6, 21, '#3B3642');
      buf.rect(4, 4, 2, 3, '#3B3642');
      buf.rect(22, 4, 2, 3, '#3B3642');
      buf.px(5, 5, '#E4B85A');
      buf.px(22, 5, '#E4B85A');
      break;
    case 'columbinaWings':
      // White six-wing dove-feather ribbons fanning behind head
      buf.span(3, 3, 6, '#FFFFFF');
      buf.span(4, 2, 7, '#F4F1FA');
      buf.span(5, 1, 7, '#DCD6EA');
      buf.span(6, 2, 7, '#FFFFFF');
      buf.span(3, 21, 24, '#FFFFFF');
      buf.span(4, 20, 25, '#F4F1FA');
      buf.span(5, 20, 26, '#DCD6EA');
      buf.span(6, 20, 25, '#FFFFFF');
      buf.span(6, 10, 17, '#EDEAF4');
      break;
    case 'mavuikaShades':
      buf.span(5, 8, 19, '#F5B841');
      buf.rect(8, 6, 5, 2, '#5C2228');
      buf.rect(15, 6, 5, 2, '#5C2228');
      buf.px(9, 6, '#FF683B');
      buf.px(16, 6, '#FF683B');
      buf.span(6, 13, 14, '#F5B841');
      break;
    case 'raidenPin':
      buf.rect(19, 4, 5, 4, '#A985F5');
      buf.px(20, 3, '#DFCCFF');
      buf.px(21, 5, '#FFE18E');
      buf.rect(22, 8, 1, 4, '#7E5BC9');
      break;
    case 'nahidaLeaf':
      buf.px(13, 0, '#59C77F');
      buf.span(1, 12, 15, '#82E6A0');
      buf.px(12, 2, '#59C77F');
      buf.px(13, 3, '#46A665');
      buf.rect(8, 4, 3, 2, '#82E6A0');
      break;
    case 'robinWings':
      // Vivid golden double-ring halo + prominent white ear wings
      buf.span(0, 10, 17, '#D9A02E');
      buf.span(1, 9, 18, '#FCE18A');
      buf.span(2, 10, 17, '#D9A02E');
      buf.span(10, 2, 5, '#FFFFFF');
      buf.span(11, 2, 6, '#DFD8F2');
      buf.span(12, 3, 6, '#F5F2FC');
      buf.span(10, 22, 25, '#FFFFFF');
      buf.span(11, 21, 25, '#DFD8F2');
      buf.span(12, 21, 24, '#F5F2FC');
      break;
    case 'aventurineHat':
      buf.span(1, 8, 19, he);
      buf.span(2, 7, 20, hm);
      buf.span(3, 7, 20, ha);
      buf.span(4, 4, 23, hs);
      buf.span(5, 4, 23, hm);
      // Flamboyant gold & cyan feather on right
      buf.px(20, 1, '#5EE2DE');
      buf.px(21, 2, '#F4C96B');
      buf.px(20, 2, '#FFE8A3');
      break;
    case 'silverwolfVisor':
      // Neon-cyan & hot-pink retro gamer goggles
      buf.span(5, 7, 20, '#3D4866');
      buf.rect(8, 6, 5, 2, '#5EE7FF');
      buf.rect(15, 6, 5, 2, '#FF75C3');
      buf.span(6, 13, 14, '#7E8AA8');
      break;
    case 'jingyuanRibbon':
      buf.span(3, 10, 17, '#D9433D');
      buf.span(4, 8, 19, '#C43630');
      buf.span(4, 13, 14, '#F4CE78');
      buf.rect(6, 5, 2, 5, '#D9433D');
      break;
    case 'hornsLong':
      buf.px(4, 0, he);
      buf.span(1, 4, 5, hm);
      buf.span(2, 5, 6, hm);
      buf.span(3, 5, 7, hs);
      buf.span(4, 6, 8, hm);
      buf.px(5, 2, ha);

      buf.px(23, 0, he);
      buf.span(1, 22, 23, hm);
      buf.span(2, 21, 22, hm);
      buf.span(3, 20, 22, hs);
      buf.span(4, 19, 21, hm);
      buf.px(22, 2, ha);
      break;
    case 'hornsSmall':
      buf.px(7, 2, he);
      buf.span(3, 7, 8, hm);
      buf.span(4, 7, 9, hs);
      buf.px(20, 2, he);
      buf.span(3, 19, 20, hm);
      buf.span(4, 18, 20, hs);
      break;
    case 'angelHaloMint':
      buf.span(0, 9, 18, '#FF8CC2');
      buf.span(1, 8, 9, '#5CE5C0');
      buf.span(1, 18, 19, '#5CE5C0');
      buf.span(2, 9, 18, '#5CE5C0');
      buf.rect(17, 4, 3, 2, '#FF8CC2');
      break;
    case 'angelHaloPink':
      buf.span(0, 11, 16, '#FFE07A');
      buf.span(1, 9, 18, '#5EE0DC');
      buf.span(2, 9, 18, '#FF82C4');
      break;
    case 'angelHaloTeal':
      buf.span(0, 10, 17, '#5ADBD6');
      buf.px(8, 1, '#5ADBD6');
      buf.px(19, 1, '#5ADBD6');
      buf.span(1, 13, 14, '#FF6E96');
      buf.span(2, 9, 18, '#5ADBD6');
      break;
    case 'lumineFlowers':
      // Two bright Inteyvat flowers with sky-blue ribbons on RIGHT temple
      buf.rect(18, 5, 3, 3, '#FFFFFF');
      buf.px(19, 6, '#F7D06B');
      buf.rect(20, 7, 3, 2, '#EBF7FF');
      buf.rect(21, 9, 2, 2, '#70D2F2');
      break;
    case 'ahoge':
      buf.px(13, 1, c.hairLight);
      buf.px(14, 1, c.hairLight);
      buf.px(12, 2, c.hair);
      buf.px(13, 2, c.hair);
      buf.px(13, 3, c.hair);
      break;
    case 'zhuyuanTie':
      buf.rect(17, 4, 3, 2, '#E04B4B');
      buf.span(7, 8, 10, '#F57A32');
      buf.span(12, 8, 9, '#F57A32');
      break;
    case 'astrayaoCrescent':
      buf.px(13, 1, '#F5CE75');
      buf.span(2, 12, 15, '#F5CE75');
      buf.px(11, 3, '#E0A842');
      buf.px(16, 3, '#E0A842');
      buf.rect(18, 5, 3, 3, '#D9433D');
      buf.px(19, 6, '#FFE39E');
      break;
    case 'belleClips':
      // Bright red & yellow crossing hairpins
      buf.rect(7, 6, 3, 2, '#EB4A42');
      buf.rect(18, 6, 3, 2, '#F7CA4D');
      buf.px(8, 7, '#F7CA4D');
      break;
    case 'fireflyRibbon':
      buf.span(3, 9, 18, '#3B4256');
      buf.rect(16, 2, 5, 3, '#67DFBE');
      buf.px(18, 3, '#D9FFF2');
      buf.px(15, 3, '#3B4256');
      break;
    case 'kafkaShades':
      buf.rect(8, 4, 5, 2, '#5C223B');
      buf.rect(15, 4, 5, 2, '#5C223B');
      buf.span(4, 13, 14, '#E8A8BF');
      buf.px(9, 4, '#C45B8E');
      buf.px(16, 4, '#C45B8E');
      break;
  }
}

// Handcrafted per-character signature details making all 36 characters instantly recognizable
function drawCharacterSignature(
  buf: PixelBuf,
  id: string,
  pose: SpritePose,
  p: ReturnType<typeof getPalette>
): void {
  switch (id) {
    // ---- 原神 (12) ----
    case 'aether':
      // Exposed midriff bare skin + flowing white shoulder scarf + gold diamond clasp
      buf.span(24, 11, 16, p.skin);
      buf.span(20, 9, 18, '#F5F2EC');
      buf.rect(13, 21, 2, 2, '#F0C458');
      buf.px(13, 22, '#6CE0D2'); // teal Anemo accent
      buf.rect(20, 12, 2, 13, '#E8BC52'); // thick golden side braid
      buf.px(20, 25, '#6CE0D2');
      break;

    case 'lumine':
      // Asymmetric left cheek lock + gold criss-cross dress straps + sky-blue tips
      buf.rect(6, 17, 2, 4, '#F5E096');
      buf.px(12, 21, '#E4BC5D');
      buf.px(15, 21, '#E4BC5D');
      buf.span(22, 13, 14, '#76D4EA');
      buf.px(6, 25, '#76D4EA');
      buf.px(21, 25, '#76D4EA');
      break;

    case 'paimon':
      // Starry midnight-blue cape dotted with glowing stars + dark-blue bang clip
      buf.rect(4, 21, 4, 6, '#2F4478');
      buf.rect(20, 21, 4, 6, '#2F4478');
      buf.px(5, 23, '#FFE88A');
      buf.px(6, 25, '#8CC4FF');
      buf.px(22, 22, '#FFE88A');
      buf.px(21, 25, '#FFFFFF');
      buf.rect(9, 10, 2, 2, '#3D5696');
      break;

    case 'hutao':
      // Red mandarin collar + gold chest badge + red coat tails
      buf.span(20, 11, 16, '#DC4642');
      buf.span(22, 13, 14, '#F5C96B');
      buf.px(7, 26, '#DE4B46');
      buf.px(20, 26, '#DE4B46');
      break;

    case 'zhongli':
      // Amber silk necktie + warm gold coat lapels + slim back rattail + tassel earring
      buf.rect(13, 21, 2, 4, '#E8AA38');
      buf.px(13, 24, '#FFE39E');
      buf.px(10, 21, '#E5BC5E');
      buf.px(17, 21, '#E5BC5E');
      buf.px(7, 17, '#E8AA38');
      buf.rect(22, 18, 2, 9, '#5A4138');
      buf.span(26, 22, 23, '#E89B38');
      break;

    case 'furina':
      // Strong cobalt inner hair streaks + royal-blue chest bow
      buf.rect(6, 13, 1, 6, '#4F8EF5');
      buf.rect(21, 13, 1, 6, '#4F8EF5');
      buf.rect(12, 21, 4, 2, '#5BA8FF');
      buf.px(13, 21, '#DDF4FF');
      break;

    case 'raiden':
      // Vermilion braided cord (组纽) + Electro gold crest + thick purple side braid
      buf.span(23, 11, 16, '#E04D48');
      buf.px(13, 21, '#F2C96B');
      buf.rect(20, 16, 2, 11, '#5A468A');
      buf.px(21, 24, '#A985F5');
      break;

    case 'nahida':
      // Left side ponytail + green teardrop gem
      buf.rect(2, 14, 3, 10, '#E8F2E6');
      buf.span(23, 2, 4, '#64D48E');
      buf.rect(3, 14, 2, 2, '#3D9C5F');
      buf.rect(13, 21, 2, 2, '#59C77F');
      break;

    case 'columbina':
      // Iconic white X-shaped lace eye mask over closed eyes + rose-magenta hair highlights + blue crescent gem
      if (pose !== 'cheer') {
        buf.span(14, 8, 19, '#F7F5FC');
        buf.span(16, 8, 19, '#EDEAF4');
        buf.px(9, 15, '#FFFFFF');
        buf.px(13, 15, '#FFFFFF');
        buf.px(14, 15, '#FFFFFF');
        buf.px(18, 15, '#FFFFFF');
        buf.px(10, 14, '#CFC7E0');
        buf.px(12, 14, '#CFC7E0');
        buf.px(15, 14, '#CFC7E0');
        buf.px(17, 14, '#CFC7E0');
        buf.px(11, 15, '#CFC7E0');
        buf.px(16, 15, '#CFC7E0');
        buf.px(10, 16, '#CFC7E0');
        buf.px(12, 16, '#CFC7E0');
        buf.px(15, 16, '#CFC7E0');
        buf.px(17, 16, '#CFC7E0');
      }
      buf.rect(6, 15, 2, 8, '#D85F94');
      buf.rect(20, 15, 2, 8, '#D85F94');
      buf.span(21, 13, 14, '#70B8F5'); // blue crescent chest gem
      buf.rect(5, 20, 2, 8, '#FFFFFF');
      buf.rect(21, 20, 2, 8, '#FFFFFF');
      break;

    case 'sandrone':
      // Crimson-ruffle dress + black corset with ruby gem + golden clockwork wind-up key!
      buf.span(26, 7, 20, '#D4424A');
      buf.rect(11, 21, 6, 3, '#3B3642');
      buf.px(13, 22, '#E84250');
      buf.px(14, 22, '#E8B85A');
      // Wind-up key peeking right behind shoulder
      buf.rect(22, 20, 3, 1, '#E8C068');
      buf.rect(24, 18, 2, 5, '#E8C068');
      buf.px(25, 19, '#B88924');
      buf.px(25, 21, '#B88924');
      break;

    case 'mavuika':
      // Jet-black biker bodysuit with bold vertical gold sun-zipper & fiery shoulders
      buf.rect(13, 20, 2, 7, '#F5B841');
      buf.span(20, 9, 11, '#FF6A38');
      buf.span(20, 16, 18, '#FF6A38');
      break;

    case 'anastasya':
      // Royal-blue fur-trimmed mini shoulder cape + single glowing golden-amber chest gem
      buf.span(20, 7, 20, '#3862AE');
      buf.span(21, 6, 8, '#FFFFFF');
      buf.span(21, 19, 21, '#FFFFFF');
      buf.span(20, 11, 16, '#FFFFFF');
      buf.rect(13, 21, 2, 2, '#F7B44A');
      buf.px(13, 21, '#FFF3BE');
      break;

    // ---- 崩坏：星穹铁道 (12) ----
    case 'caelus':
      // Red-gold Express ticket pass & crisp gold cuffs
      buf.rect(15, 21, 2, 3, '#E8C46B');
      buf.px(15, 21, '#DE4B46');
      buf.span(23, 7, 8, '#E8C46B');
      buf.span(23, 19, 20, '#E8C46B');
      break;

    case 'stelle':
      // Black tie & white shirt inside dark Express blazer
      buf.rect(12, 20, 4, 3, '#F2F4F8');
      buf.rect(13, 21, 2, 3, '#323642');
      buf.span(24, 9, 18, '#E8C46B');
      break;

    case 'march7th':
      // Dark-blue hair clip + hanging camera on chest
      buf.rect(18, 9, 3, 2, '#3B4F82');
      buf.rect(11, 22, 6, 3, '#363E52');
      buf.rect(13, 22, 2, 2, '#78D4FA');
      buf.px(16, 22, '#F79AC2');
      break;

    case 'danheng':
      // Tiny red eyeliner corner dots + crimson maple tassel earring + jade cloud shoulder guard
      if (pose !== 'blink' && pose !== 'cheer') {
        buf.px(9, 15, '#D9433D');
        buf.px(18, 15, '#D9433D');
      }
      buf.rect(6, 17, 1, 3, '#D9433D');
      buf.span(20, 15, 18, '#5BC8B7');
      buf.px(16, 21, '#A9F2E4');
      break;

    case 'firefly':
      // Cream bolero + bold mint-teal & gold scarf ribbon
      buf.span(20, 10, 17, '#FAF6F0');
      buf.rect(12, 21, 4, 3, '#5CCBB8');
      buf.px(13, 22, '#F5C469');
      break;

    case 'kafka':
      // Pure white crisp inner shirt + draped dark burgundy harness & gold brooch
      buf.rect(11, 20, 6, 4, '#F5F2F2');
      buf.px(11, 22, '#4A2C3B');
      buf.px(16, 22, '#4A2C3B');
      buf.span(21, 13, 14, '#E8B85A');
      break;

    case 'robin':
      // Small gold hair music clip + starry chest crest
      buf.rect(7, 9, 2, 2, '#F2C96B');
      buf.rect(13, 22, 2, 2, '#F2C96B');
      buf.px(13, 21, '#82C2F0');
      break;

    case 'aventurine':
      // Golden fur collar & dark spade cutout shirt
      buf.span(20, 9, 18, '#F4CE78');
      buf.rect(13, 22, 2, 2, '#2B303E');
      buf.px(13, 21, '#F4CE78');
      break;

    case 'silverwolf':
      // High neon-blue tied drill ponytail & hot-pink/cyan hacker jacket trim
      buf.rect(20, 7, 5, 16, '#C7C6DC');
      buf.rect(21, 7, 2, 16, '#ECEBF7');
      buf.span(11, 19, 24, '#5ECDF5');
      buf.px(9, 23, '#F07CB4');
      buf.px(18, 23, '#5EE7FF');
      break;

    case 'blade':
      // Vivid crimson streaks + blood-red coat lining + prominent white wrist/hand bandages
      buf.rect(5, 20, 2, 8, '#D93B42');
      buf.rect(21, 20, 2, 8, '#D93B42');
      buf.px(10, 21, '#EDEFF5');
      buf.px(11, 22, '#EDEFF5');
      buf.px(13, 22, '#E6B85A'); // gold spider-lily clasp
      buf.rect(7, 23, 2, 2, '#F0F2F7');
      buf.rect(19, 23, 2, 2, '#F0F2F7');
      break;

    case 'jingyuan':
      // Signature mole under left eye + gleaming golden lion pauldrons + scarlet sash lining
      if (pose !== 'blink' && pose !== 'cheer') buf.px(10, 17, '#826A62');
      buf.rect(7, 20, 3, 2, '#E8BD5A');
      buf.rect(18, 20, 3, 2, '#E8BD5A');
      buf.rect(5, 22, 2, 6, '#D9433D');
      buf.rect(21, 22, 2, 6, '#D9433D');
      buf.span(22, 12, 15, '#D9433D');
      break;

    // ---- 绝区零 (12) ----
    case 'wise':
      buf.span(20, 10, 17, '#FF903B');
      buf.rect(13, 21, 2, 4, '#FF903B');
      buf.px(12, 22, '#F5F2EC');
      buf.px(15, 22, '#F5F2EC');
      break;

    case 'belle':
      // Striped black-white inner shirt inside tangerine jacket + dangling blue strap
      buf.rect(12, 21, 4, 3, '#FAF5EB');
      buf.span(22, 12, 15, '#343A4A');
      buf.rect(16, 23, 1, 3, '#4C79C7');
      break;

    case 'miyabi':
      // Crimson ear bead tie + red-gold chest cord
      buf.px(9, 5, '#E04B4B');
      buf.px(18, 5, '#E04B4B');
      buf.span(22, 12, 15, '#DE4E48');
      buf.px(13, 22, '#F4CE85');
      break;

    case 'zhuyuan':
      buf.px(10, 22, '#F57A32');
      buf.px(17, 22, '#F57A32');
      buf.rect(13, 21, 2, 2, '#6AD6DE');
      break;

    case 'astrayao':
      // Gold necklace + glittering gold diva gown hem
      buf.span(21, 11, 16, '#F7D27C');
      buf.span(26, 7, 20, '#F7D27C');
      buf.px(13, 22, '#FFFFFF');
      break;

    case 'eldreda':
      // Dramatic royal-blue & obsidian battle cloak + four-pointed silver star clasp
      buf.rect(4, 20, 4, 9, '#2A4E94');
      buf.rect(20, 20, 4, 9, '#2A4E94');
      buf.span(28, 4, 7, '#5E9EF0');
      buf.span(28, 20, 23, '#5E9EF0');
      buf.rect(13, 21, 2, 2, '#FFFFFF');
      buf.px(12, 21, '#70B8FF');
      buf.px(15, 21, '#70B8FF');
      break;

    case 'lindverne':
      // Asymmetric orange-streaked horns + blazing amber chest emblem & diagonal sash
      buf.px(5, 1, '#F5822E');
      buf.px(22, 1, '#F5822E');
      buf.rect(13, 21, 2, 3, '#FF8A38');
      buf.px(13, 21, '#FFE07A');
      buf.px(10, 22, '#F5822E');
      buf.px(11, 23, '#F5822E');
      buf.px(16, 24, '#F5822E');
      buf.px(17, 25, '#F5822E');
      break;

    case 'dracaene':
      // Sky-blue & mint botanical floral ornament + crisp white-blue ribbon
      buf.rect(18, 6, 3, 2, '#70E6B4');
      buf.px(19, 6, '#FFFFFF');
      buf.rect(12, 21, 4, 2, '#70C4FF');
      buf.px(13, 22, '#8CF0CA');
      break;

    case 'chinatsu':
      // Small pink wings + pink necktie + asymmetrical white leg-warmer
      buf.rect(5, 20, 2, 3, '#FFAAC9');
      buf.rect(21, 20, 2, 3, '#FFAAC9');
      buf.rect(13, 21, 2, 3, '#FF82B8');
      buf.rect(10, 26, 3, 2, '#FFFFFF');
      break;

    case 'aria':
      // Bold aqua-teal hair streak + yellow/green idol bows
      buf.rect(6, 12, 2, 8, '#5CE1DE');
      buf.rect(20, 12, 2, 7, '#5CE1DE');
      buf.rect(12, 21, 4, 2, '#FFE066');
      buf.px(13, 22, '#5CE5C0');
      break;

    case 'nangongyu':
      // White angel wings peeking behind shoulders + watermelon-pink twin tips + pink necktie
      buf.rect(2, 24, 3, 5, '#FF6E91');
      buf.rect(23, 24, 3, 5, '#FF6E91');
      buf.rect(5, 19, 2, 4, '#FFFFFF');
      buf.rect(21, 19, 2, 4, '#FFFFFF');
      buf.rect(13, 21, 2, 3, '#FF6B96');
      buf.span(26, 8, 19, '#FF6B96');
      break;
  }
}

export function composeSpritePixels(
  spec: SpriteSpec,
  pose: SpritePose = 'idle',
  avatarId = ''
): (string | null)[][] {
  const buf = new PixelBuf(SPRITE_W, SPRITE_H);
  const p = getPalette(spec.colors);

  if (spec.species === 'zhimasu') {
    drawZhimasu(buf, spec.colors, pose);
    return buf.grid;
  }
  if (spec.species === 'eous') {
    drawEous(buf, spec.colors, pose);
    return buf.grid;
  }

  drawBackHair(buf, spec, p);
  drawBoots(buf, spec, pose, p);
  drawTorsoAndCape(buf, spec, p);
  drawArms(buf, spec, pose, p);
  drawHeadAndFace(buf, spec, pose, p);
  drawHeadwear(buf, spec);
  drawCharacterSignature(buf, avatarId, pose, p);

  return buf.grid;
}
