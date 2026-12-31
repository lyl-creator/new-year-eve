// Reference-matched 28x32 big-head fluffy chibi pixel sprite composer.
// Inspired by the user's 5 reference sprites:
// - Huge fluffy organic head (~60% height, y=4..20) with color-matched sel-out contours (hairEdge)
// - Asymmetric spiky hair tufts, crown cowlicks, diagonal highlight streaks, bangs dipping between eyes
// - Iconic 2x3 three-tone vertical gradient glowing eyes (x=10..11 & 16..17, y=14..16)
// - Soft 2x1 peach center dot, blush corners, warm terracotta neck shadow (#9E6858)
// - Ultra-compact squishy torso (y=20..26), stubby side arms, 3px flat boots (y=27..30)
// ZERO harsh #000000 or #1D1829 outlines.

export const SPRITE_W = 28;
export const SPRITE_H = 32;

export type SpritePose = 'idle' | 'blink' | 'walkL' | 'walkR' | 'cheer';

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
export type EyeStyle = 'dot' | 'sleek' | 'bright' | 'hetero' | 'serene';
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

export type ExtraAccent =
  | 'hutaoTails'
  | 'zhongliTie'
  | 'anastasyaGem'
  | 'bladeBandage'
  | 'marchCamera'
  | 'danhengCloud'
  | 'caelusTicket'
  | 'sandroneGear'
  | 'furinaBow'
  | 'columbinaVeil'
  | 'lindverneFlame'
  | 'jingyuanPauldrons'
  | 'wiseZip'
  | 'zhuyuanTabs'
  | 'ariaStreak'
  | 'nangongyuTips';

export type CustomSpecies = 'human' | 'zhimasu' | 'eous';

export interface SpriteColors {
  hair: string;
  hairShade: string;
  hairLight: string;
  hairEdge?: string; // color-matched sel-out contour (never pure black)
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
  backHair: BackHairStyle;
  bangs: BangsStyle;
  eyeStyle: EyeStyle;
  mouthStyle?: MouthStyle;
  outfit: OutfitStyle;
  headwear: HeadwearStyle;
  extraAccent?: ExtraAccent;
  colors: SpriteColors;
}

// Color helpers to derive sel-out contour & 3-tone eye shades safely without pure black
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
  const clamp = (v: number) => Math.max(24, Math.min(255, Math.round(v)));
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
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color);
      }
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
        if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
          this.grid[iy][ix] = null;
        }
      }
    }
  }

  has(x: number, y: number): boolean {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
    return this.grid[y][x] !== null;
  }
}

// Compute sel-out edge & 3-tone eye palette for any SpriteColors
function getPalette(c: SpriteColors) {
  const hairEdge = c.hairEdge || shadeColor(c.hairShade, 0.78, 12);
  const topEdge = shadeColor(c.topShade, 0.78, 10);
  const bottomEdge = shadeColor(c.bottomShade, 0.78, 10);
  const eyeDark = c.eyeDark || shadeColor(c.eye, 0.62, 14);
  const eyeGlow = c.eyeGlow || tintColor(c.eye, 0.42);
  const eyeRight = c.eyeRight || c.eye;
  const eyeRightDark = c.eyeRightDark || shadeColor(eyeRight, 0.62, 14);
  const eyeRightGlow = c.eyeRightGlow || tintColor(eyeRight, 0.42);
  const skin = c.skin || '#FFE5D2';
  const skinShade = c.skinShade || '#EBBFA8';
  const neckShade = c.neckShade || '#9E6858';
  const blush = c.blush || '#F49D9F';
  const lipDot = '#F5C4B8';
  const eyeSparkle = c.eyeSparkle || '#FFF9F2';

  return {
    hairEdge,
    topEdge,
    bottomEdge,
    eyeDark,
    eyeGlow,
    eyeRight,
    eyeRightDark,
    eyeRightGlow,
    skin,
    skinShade,
    neckShade,
    blush,
    lipDot,
    eyeSparkle,
  };
}

// ---------- Bespoke 28x32 Non-Humanoid Sprites ----------

function drawZhimasu(buf: PixelBuf, c: SpriteColors, pose: SpritePose): void {
  const p = getPalette(c);
  const shiftY = pose === 'cheer' ? -1 : 0;
  const wx = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;

  const fur = c.hair;
  const furLight = c.hairLight;
  const furShade = c.hairShade;
  const furEdge = p.hairEdge;
  const earRed = c.accent;
  const bandage = c.trim;
  const wrapA = c.top;
  const wrapB = c.topShade;
  const gold = c.bottom;

  // Cat ears (y=5..12) with sel-out edge
  buf.px(6 + wx, 5 + shiftY, furEdge);
  buf.span(6 + shiftY, 5 + wx, 7 + wx, furEdge);
  buf.span(7 + shiftY, 5 + wx, 8 + wx, fur);
  buf.px(5 + wx, 7 + shiftY, furEdge);
  buf.span(8 + shiftY, 5 + wx, 9 + wx, fur);
  buf.px(5 + wx, 8 + shiftY, furEdge);
  buf.span(9 + shiftY, 5 + wx, 10 + wx, fur);
  buf.px(5 + wx, 9 + shiftY, furEdge);
  // Left red inner ear
  buf.px(7 + wx, 7 + shiftY, earRed);
  buf.span(8 + shiftY, 7 + wx, 8 + wx, earRed);
  buf.span(9 + shiftY, 7 + wx, 8 + wx, '#E86E74');

  buf.px(21 + wx, 5 + shiftY, furEdge);
  buf.span(6 + shiftY, 20 + wx, 22 + wx, furEdge);
  buf.span(7 + shiftY, 19 + wx, 22 + wx, fur);
  buf.px(22 + wx, 7 + shiftY, furEdge);
  buf.span(8 + shiftY, 18 + wx, 22 + wx, fur);
  buf.px(22 + wx, 8 + shiftY, furEdge);
  buf.span(9 + shiftY, 17 + wx, 22 + wx, fur);
  buf.px(22 + wx, 9 + shiftY, furEdge);
  // Right red inner ear
  buf.px(20 + wx, 7 + shiftY, earRed);
  buf.span(8 + shiftY, 19 + wx, 20 + wx, earRed);
  buf.span(9 + shiftY, 19 + wx, 20 + wx, '#E86E74');

  // Plump rounded mochi cat head & body (y=8..21)
  buf.span(8 + shiftY, 10 + wx, 17 + wx, furEdge);
  buf.span(9 + shiftY, 8 + wx, 19 + wx, fur);
  buf.span(9 + shiftY, 10 + wx, 16 + wx, furLight);
  buf.px(7 + wx, 9 + shiftY, furEdge);
  buf.px(20 + wx, 9 + shiftY, furEdge);
  for (let y = 10; y <= 19; y++) {
    const x1 = y >= 17 ? 5 : 6;
    const x2 = y >= 17 ? 22 : 21;
    buf.span(y + shiftY, x1 + wx, x2 + wx, fur);
    buf.px(x1 + wx, y + shiftY, furEdge);
    buf.px(x2 + wx, y + shiftY, furEdge);
  }
  buf.span(10 + shiftY, 10 + wx, 14 + wx, furLight);
  buf.span(19 + shiftY, 6 + wx, 21 + wx, furShade);
  buf.span(20 + shiftY, 6 + wx, 21 + wx, furEdge);

  // Subtle crimson forehead mark
  buf.span(10 + shiftY, 13 + wx, 14 + wx, '#6D3540');

  // Signature white crisscross bandage on right temple
  buf.span(9 + shiftY, 16 + wx, 18 + wx, bandage);
  buf.span(10 + shiftY, 15 + wx, 19 + wx, bandage);
  buf.span(11 + shiftY, 16 + wx, 19 + wx, '#DCE1EC');
  buf.span(12 + shiftY, 17 + wx, 19 + wx, bandage);
  buf.px(16 + wx, 11 + shiftY, bandage);

  // Raised paws on cheer
  if (pose === 'cheer') {
    buf.rect(3 + wx, 17 + shiftY, 3, 3, furLight);
    buf.px(3 + wx, 17 + shiftY, furEdge);
    buf.rect(22 + wx, 17 + shiftY, 3, 3, furLight);
    buf.px(24 + wx, 17 + shiftY, furEdge);
  }

  // 2x3 three-tone glowing crimson eyes (x=9..10 & 17..18, y=13..15)
  if (pose === 'blink') {
    buf.span(15 + shiftY, 9 + wx, 11 + wx, p.eyeDark);
    buf.span(15 + shiftY, 16 + wx, 18 + wx, p.eyeDark);
  } else if (pose === 'cheer') {
    buf.px(9 + wx, 15 + shiftY, '#FF7D85');
    buf.px(10 + wx, 14 + shiftY, '#FF7D85');
    buf.px(11 + wx, 15 + shiftY, '#FF7D85');
    buf.px(16 + wx, 15 + shiftY, '#FF7D85');
    buf.px(17 + wx, 14 + shiftY, '#FF7D85');
    buf.px(18 + wx, 15 + shiftY, '#FF7D85');
  } else {
    // Left 2x3 gradient eye
    buf.span(13 + shiftY, 9 + wx, 10 + wx, p.eyeDark);
    buf.px(9 + wx, 14 + shiftY, c.eye);
    buf.px(10 + wx, 14 + shiftY, '#2F212B');
    buf.px(9 + wx, 15 + shiftY, p.eyeGlow);
    buf.px(10 + wx, 15 + shiftY, '#FFCFD2');
    // Right 2x3 gradient eye
    buf.span(13 + shiftY, 17 + wx, 18 + wx, p.eyeDark);
    buf.px(17 + wx, 14 + shiftY, '#2F212B');
    buf.px(18 + wx, 14 + shiftY, c.eye);
    buf.px(17 + wx, 15 + shiftY, '#FFCFD2');
    buf.px(18 + wx, 15 + shiftY, p.eyeGlow);
  }

  // Soft blush & :3 cat mouth
  buf.span(16 + shiftY, 7 + wx, 8 + wx, p.blush);
  buf.span(16 + shiftY, 19 + wx, 20 + wx, p.blush);
  buf.px(12 + wx, 17 + shiftY, '#F5D2D6');
  buf.px(15 + wx, 17 + shiftY, '#F5D2D6');
  buf.span(17 + shiftY, 13 + wx, 14 + wx, '#D87E86');

  // Tiny crimson-gold bow + scalloped pleated wrapper (y=20..30)
  const wShift = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;
  for (let x = 5; x <= 22; x++) {
    buf.px(x + wShift, 20, x % 3 === 0 ? gold : '#F5D88A');
  }
  buf.rect(13 + wShift, 20, 2, 2, gold);
  buf.px(11 + wShift, 20, '#E34E5E');
  buf.px(16 + wShift, 20, '#E34E5E');

  for (let y = 21; y <= 29; y++) {
    const inset = Math.floor((y - 21) / 3);
    const x1 = 5 + inset;
    const x2 = 22 - inset;
    for (let x = x1; x <= x2; x++) {
      const pleat = (x + inset) % 3 === 0;
      const col = x === x1 || x === x2 ? '#6E1E2B' : y >= 28 ? wrapB : pleat ? '#C2394A' : wrapA;
      buf.px(x + wShift, y, col);
    }
    if (y === 25) {
      for (let x = x1 + 1; x < x2; x += 3) buf.px(x + wShift, y, gold);
    }
  }
  buf.span(30, 8 + wShift, 19 + wShift, '#6B1C28');
  // Curled cat tail peeking on right
  buf.rect(22 + wx, 15 + shiftY, 2, 2, fur);
  buf.px(23 + wx, 14 + shiftY, earRed);
}

function drawEous(buf: PixelBuf, c: SpriteColors, pose: SpritePose): void {
  const p = getPalette(c);
  const body = c.top;
  const bodyLight = c.hairLight;
  const bodyShade = c.topShade;
  const bodyEdge = p.topEdge;
  const earInner = c.hair;
  const scarf = c.accent;
  const scarfShade = c.hatShade || '#B8323B';
  const belly = c.trim;
  const visor = '#272E42';
  const b = pose === 'cheer' ? -1 : 0;

  // Tall rounded Bangboo ears (y=2..11)
  buf.span(2 + b, 9, 11, bodyEdge);
  for (let y = 3; y <= 10; y++) {
    buf.span(y + b, 8, 12, body);
    buf.px(8, y + b, bodyEdge);
    buf.px(12, y + b, bodyEdge);
    buf.span(y + b, 9, 11, earInner);
  }
  buf.px(10, 4 + b, '#858FA6');

  buf.span(2 + b, 16, 18, bodyEdge);
  for (let y = 3; y <= 10; y++) {
    buf.span(y + b, 15, 19, body);
    buf.px(15, y + b, bodyEdge);
    buf.px(19, y + b, bodyEdge);
    buf.span(y + b, 16, 18, earInner);
  }
  buf.px(17, 4 + b, '#858FA6');

  // Plump capsule head (y=9..19)
  buf.span(9 + b, 9, 18, bodyEdge);
  buf.span(10 + b, 7, 20, bodyLight);
  buf.px(7, 10 + b, bodyEdge);
  buf.px(20, 10 + b, bodyEdge);
  for (let y = 11; y <= 18; y++) {
    buf.span(y + b, 6, 21, body);
    buf.px(6, y + b, bodyEdge);
    buf.px(21, y + b, bodyEdge);
    buf.px(7, y + b, bodyLight);
  }
  buf.span(19 + b, 7, 20, bodyShade);

  // Dark glossy visor (y=12..17)
  buf.span(12 + b, 9, 18, '#364059');
  for (let y = 13; y <= 17; y++) buf.span(y + b, 8, 19, visor);
  buf.span(12 + b, 10, 12, '#4C597A');

  // Glowing 2x3 amber-gold LED eyes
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

  // Scarlet knotted scarf + fluttering right tail (y=19..24)
  buf.span(19 + b, 7, 20, scarf);
  buf.span(20 + b, 7, 20, scarfShade);
  buf.span(19 + b, 11, 16, '#FF756E');
  const tailX = pose === 'walkL' ? 1 : 0;
  buf.rect(18 + tailX, 20 + b, 3, 4, scarf);
  buf.span(24 + b, 18 + tailX, 20 + tailX, scarfShade);

  // Plump Bangboo torso with white belly badge (y=21..27)
  for (let y = 21; y <= 26; y++) {
    buf.span(y, 8, 19, body);
    buf.px(8, y, bodyEdge);
    buf.px(19, y, bodyEdge);
  }
  buf.rect(10, 22, 8, 4, belly);
  buf.span(26, 11, 16, '#DCE2EC');
  // Micro "01" stripe
  buf.rect(12, 23, 1, 2, '#3D4761');
  buf.rect(15, 23, 1, 2, '#F27D3B');

  // Stubby side arms
  if (pose === 'cheer') {
    buf.rect(5, 17, 3, 4, bodyLight);
    buf.rect(20, 17, 3, 4, bodyLight);
  } else {
    const lOff = pose === 'walkL' ? -1 : pose === 'walkR' ? 1 : 0;
    const rOff = -lOff;
    buf.rect(5, 21 + lOff, 3, 4, body);
    buf.px(5, 21 + lOff, bodyEdge);
    buf.rect(20, 21 + rOff, 3, 4, body);
    buf.px(22, 21 + rOff, bodyEdge);
  }

  // Tiny 3px boots (y=27..30)
  const lLift = pose === 'walkL' ? -2 : 0;
  const rLift = pose === 'walkR' ? -2 : 0;
  buf.rect(10, 27 + lLift, 3, 3, body);
  buf.span(30 + lLift, 10, 12, bodyEdge);
  buf.span(28 + lLift, 10, 12, '#57617A');

  buf.rect(15, 27 + rLift, 3, 3, body);
  buf.span(30 + rLift, 15, 17, bodyEdge);
  buf.span(28 + rLift, 15, 17, '#57617A');
}

// ---------- Standard 28x32 Big-Head Fluffy Chibi ----------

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
      // Subtle asymmetric back tufts like Wriothesley / Kinich
      buf.px(4, 12, he);
      buf.px(4, 13, h);
      buf.px(23, 11, he);
      buf.px(23, 13, he);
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
      buf.px(4, 19, he);
      buf.px(23, 19, he);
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
      // Soft wispy flowing bottom tips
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
      // Tail ties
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
        const x1 = (y >= 19 ? 3 : 4) - spike;
        const x2 = (y >= 19 ? 24 : 23) + spike;
        buf.span(y, x1, x2, y >= 23 ? ht : h);
        buf.px(x1, y, y >= 23 ? ht : he);
        buf.px(x2, y, y >= 23 ? ht : he);
      }
      buf.span(29, 3, 8, ht);
      buf.span(29, 19, 24, ht);
      buf.px(4, 30, ht);
      buf.px(23, 30, ht);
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

function drawBoots(buf: PixelBuf, c: SpriteColors, pose: SpritePose): void {
  const lLift = pose === 'walkL' ? -2 : 0;
  const rLift = pose === 'walkR' ? -2 : 0;
  const shoeEdge = shadeColor(c.shoeShade, 0.72, 10);

  // Compact 3px boots with 2px center gap (matches Wriothesley / Arlecchino / Kinich / Ororon!)
  buf.rect(10, 27 + lLift, 3, 3, c.shoe);
  buf.span(27 + lLift, 10, 12, c.trim); // bright cuff/strap accent
  buf.span(30 + lLift, 10, 12, shoeEdge);
  buf.px(10, 28 + lLift, c.shoeShade);

  buf.rect(15, 27 + rLift, 3, 3, c.shoe);
  buf.span(27 + rLift, 15, 17, c.trim);
  buf.span(30 + rLift, 15, 17, shoeEdge);
  buf.px(17, 28 + rLift, c.shoeShade);
}

function drawTorsoAndCape(buf: PixelBuf, spec: SpriteSpec, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const te = p.topEdge;
  const be = p.bottomEdge;

  switch (spec.outfit) {
    case 'coatTails':
      // Dramatic flared coat edges (matching Wriothesley / Arlecchino / Ororon capes!)
      for (let y = 21; y <= 27; y++) {
        const f = y >= 24 ? 1 : 0;
        buf.span(y, 6 - f, 8, c.topShade);
        buf.px(6 - f, y, te);
        buf.span(y, 19, 21 + f, c.topShade);
        buf.px(21 + f, y, te);
      }
      buf.span(28, 5, 7, te);
      buf.span(28, 20, 22, te);
      // Crisp tailored core
      buf.rect(9, 20, 10, 4, c.top);
      buf.span(20, 10, 17, c.trim);
      buf.rect(13, 21, 2, 4, c.accent); // scarf / tie / cravat
      buf.span(24, 9, 18, be);
      buf.span(24, 12, 15, c.trim); // belt buckle
      buf.rect(9, 25, 10, 2, c.bottom);
      buf.px(13, 26, c.bottomShade);
      buf.px(14, 26, c.bottomShade);
      buf.px(9, 26, c.accent);
      buf.px(18, 26, c.accent);
      break;

    case 'kimonoHaori':
      // Draped wide kimono / haori + obi sash + pleated hakama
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
      buf.span(23, 8, 19, c.accent); // obi sash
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
  const lOff = pose === 'walkL' ? 1 : pose === 'walkR' ? -1 : 0;
  const rOff = -lOff;
  // Stubby cute arms hugging torso sides with 2x1 skin hands
  buf.rect(7, 21 + lOff, 2, 3, c.top);
  buf.px(7, 21 + lOff, p.topEdge);
  buf.span(24 + lOff, 7, 8, p.skin);

  buf.rect(19, 21 + rOff, 2, 3, c.top);
  buf.px(20, 21 + rOff, p.topEdge);
  buf.span(24 + rOff, 19, 20, p.skin);
}

function drawExtraAccents(buf: PixelBuf, spec: SpriteSpec): void {
  switch (spec.extraAccent) {
    case 'hutaoTails':
      buf.span(22, 13, 14, '#F5C96B');
      buf.px(7, 26, '#E04D48');
      buf.px(20, 26, '#E04D48');
      break;
    case 'zhongliTie':
      buf.rect(13, 21, 2, 4, '#E0A83C');
      buf.px(13, 23, '#FFE39E');
      break;
    case 'anastasyaGem':
      buf.rect(13, 21, 2, 2, '#F7B44A');
      buf.px(13, 21, '#FFF0B8');
      break;
    case 'bladeBandage':
      buf.px(10, 21, '#EDEFF5');
      buf.px(11, 22, '#EDEFF5');
      buf.px(12, 23, '#EDEFF5');
      buf.px(16, 22, '#DE454F');
      break;
    case 'marchCamera':
      buf.rect(11, 22, 6, 3, '#394154');
      buf.rect(13, 22, 2, 2, '#7ED4F5');
      buf.px(16, 22, '#F7B5CD');
      break;
    case 'danhengCloud':
      buf.span(21, 14, 17, '#5BC8B7');
      buf.px(15, 22, '#A7F0E3');
      break;
    case 'caelusTicket':
      buf.rect(15, 21, 2, 2, '#E8C46B');
      break;
    case 'sandroneGear':
      buf.rect(12, 22, 4, 2, '#E4B85A');
      buf.px(13, 23, '#7C5A26');
      break;
    case 'furinaBow':
      buf.rect(12, 21, 4, 2, '#4A8CF5');
      buf.px(13, 21, '#A8D8FF');
      break;
    case 'columbinaVeil':
      buf.rect(5, 20, 2, 8, '#EDEAF4');
      buf.rect(21, 20, 2, 8, '#EDEAF4');
      break;
    case 'lindverneFlame':
      buf.rect(13, 21, 2, 3, '#FF8A38');
      buf.px(13, 21, '#FFD26A');
      break;
    case 'jingyuanPauldrons':
      buf.rect(7, 20, 3, 2, '#E8BD5A');
      buf.rect(18, 20, 3, 2, '#E8BD5A');
      buf.span(21, 13, 14, '#E24E42');
      break;
    case 'wiseZip':
      buf.rect(13, 21, 2, 4, '#FF903B');
      break;
    case 'zhuyuanTabs':
      buf.px(10, 22, '#F58A42');
      buf.px(17, 22, '#F58A42');
      buf.px(10, 25, '#6AD6DE');
      buf.px(17, 25, '#6AD6DE');
      break;
    case 'ariaStreak':
      buf.rect(6, 11, 2, 7, '#5CE1DE');
      buf.rect(20, 12, 1, 6, '#5CE1DE');
      break;
    case 'nangongyuTips':
      buf.rect(2, 24, 3, 5, '#FF6E91');
      buf.span(28, 3, 4, '#FF8FAD');
      buf.rect(23, 24, 3, 5, '#FF6E91');
      buf.span(28, 23, 24, '#FF8FAD');
      break;
  }
}

function drawHeadAndFace(buf: PixelBuf, spec: SpriteSpec, pose: SpritePose, p: ReturnType<typeof getPalette>): void {
  const c = spec.colors;
  const h = c.hair;
  const hs = c.hairShade;
  const hl = c.hairLight;
  const he = p.hairEdge;

  // Warm terracotta neck shadow right under chin (signature detail from user's reference sprites!)
  buf.span(20, 12, 15, p.neckShade);

  // Big fluffy rounded crown dome (y=4..18, x=4..23) with sel-out hairEdge contour
  buf.span(4, 10, 17, he);
  buf.span(5, 8, 19, h);
  buf.px(7, 5, he);
  buf.px(20, 5, he);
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

  // Organic asymmetric stray spiky tufts & cowlicks (breaks boxy symmetry like Images 1-4!)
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

  // Asymmetric glossy diagonal hair highlight streaks
  buf.span(6, 9, 12, hl);
  buf.span(7, 8, 10, hl);
  buf.span(6, 16, 18, hl);
  buf.px(14, 8, hl);
  buf.px(13, 9, hl);
  buf.px(18, 7, hl);
  buf.px(19, 8, hl);
  buf.px(6, 11, hl);

  // Soft big round chibi face skin (y=11..19, x=8..19)
  buf.span(11, 8, 19, p.skinShade);
  for (let y = 12; y <= 17; y++) {
    buf.span(y, 8, 19, p.skin);
  }
  buf.span(18, 9, 18, p.skin);
  buf.span(19, 11, 16, p.skin);
  // Subtle ear peeks framed softly by brown/shaded hair edge
  buf.px(7, 15, p.skin);
  buf.px(20, 15, p.skin);
  buf.px(7, 16, '#C48A78');
  buf.px(20, 16, '#C48A78');

  // Soft side-framing hair locks along cheeks (y=11..18)
  for (let y = 11; y <= 17; y++) {
    buf.px(6, y, y >= 15 ? hs : h);
    buf.px(7, y, y >= 16 ? hs : h);
    buf.px(20, y, y >= 16 ? hs : h);
    buf.px(21, y, y >= 15 ? hs : h);
  }
  buf.px(7, 18, he);
  buf.px(20, 18, he);
  buf.px(8, 19, he);
  buf.px(19, 19, he);

  // Layered asymmetric bangs dipping DOWN between the eyes (key detail in Images 1-4!)
  switch (spec.bangs) {
    case 'himeBlunt':
      buf.span(9, 6, 21, h);
      buf.span(10, 6, 21, h);
      buf.span(11, 6, 21, h);
      buf.span(12, 7, 20, h);
      // Crisp layered tips over outer brow & center bridge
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
      buf.px(13, 14, he); // dainty center lock dipping between eyes
      buf.px(9, 13, hs);
      buf.px(18, 13, hs);
      break;

    case 'spikyBoy':
      // Messy spiky locks dipping asymmetrically like Wriothesley / Kinich / Ororon!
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

  // Soft outer cheek blush pixels
  buf.px(8, 17, p.blush);
  buf.px(9, 17, p.blush);
  buf.px(18, 17, p.blush);
  buf.px(19, 17, p.blush);

  // Iconic 2x3 three-tone vertical gradient glowing eyes (x=10..11 & 16..17, y=14..16)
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
  } else {
    // Left eye (x=10..11, y=14..16)
    buf.span(14, 10, 11, p.eyeDark);
    buf.px(10, 15, p.eyeDark);
    buf.px(11, 15, c.eye);
    buf.px(10, 16, p.eyeGlow);
    buf.px(11, 16, p.eyeSparkle);

    // Right eye (x=16..17, y=14..16) — heterochromia supported natively!
    buf.span(14, 16, 17, p.eyeRightDark);
    buf.px(16, 15, p.eyeRight);
    buf.px(17, 15, p.eyeRightDark);
    buf.px(16, 16, p.eyeSparkle);
    buf.px(17, 16, p.eyeRightGlow);
  }

  // Signature subtle 2x1 warm peach center dot (no harsh dark mouth line!)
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
      buf.rect(19, 4, 3, 2, '#EA4B4B');
      buf.px(20, 3, '#FF807A');
      buf.px(20, 5, '#FFE48E');
      break;

    case 'furinaTopHat':
      buf.span(0, 11, 16, he);
      buf.span(1, 10, 17, hm);
      buf.span(2, 10, 17, hm);
      buf.span(3, 10, 17, '#5BA8FF');
      buf.span(4, 8, 19, hs);
      buf.rect(16, 3, 2, 2, '#B0E6FF');
      break;

    case 'foxEars':
      // Tall pointed fluffy ears (like Wriothesley / Miyabi!)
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
      buf.span(1, 10, 17, ha);
      buf.span(2, 8, 19, hm);
      buf.span(2, 13, 14, '#FFFFFF');
      buf.span(3, 6, 21, hm);
      buf.px(9, 3, '#A8E5FF');
      buf.px(18, 3, '#A8E5FF');
      buf.span(4, 5, 22, hs);
      buf.span(4, 11, 16, ha);
      buf.span(5, 6, 21, '#C7EAFF');
      break;

    case 'paimonCrown':
      buf.span(1, 10, 17, '#F7D06B');
      buf.span(2, 9, 18, '#E3B245');
      buf.px(13, 0, '#FFF1AE');
      buf.px(14, 0, '#FFF1AE');
      buf.span(3, 11, 16, '#B88924');
      break;

    case 'sandroneBonnet':
      buf.span(1, 9, 18, hm);
      buf.span(2, 7, 20, hm);
      buf.span(3, 6, 21, ha);
      buf.span(4, 5, 22, hm);
      buf.rect(6, 4, 2, 2, '#E8B85A');
      buf.rect(20, 4, 2, 2, '#E8B85A');
      break;

    case 'columbinaWings':
      buf.span(4, 3, 7, '#F4F1FA');
      buf.span(5, 2, 8, '#FFFFFF');
      buf.span(6, 3, 8, '#DCD6EA');
      buf.span(4, 20, 24, '#F4F1FA');
      buf.span(5, 19, 25, '#FFFFFF');
      buf.span(6, 19, 24, '#DCD6EA');
      buf.span(6, 10, 17, '#EDEAF4');
      buf.span(7, 11, 16, '#CFC8DF');
      break;

    case 'mavuikaShades':
      buf.span(5, 8, 19, '#F5B841');
      buf.rect(8, 6, 5, 2, '#3D2F3B');
      buf.rect(15, 6, 5, 2, '#3D2F3B');
      buf.span(6, 13, 14, '#F5B841');
      break;

    case 'raidenPin':
      buf.rect(19, 5, 4, 3, '#A985F5');
      buf.px(20, 4, '#DFCCFF');
      buf.px(20, 6, '#FFE18E');
      buf.rect(21, 8, 1, 3, '#6F54B8');
      break;

    case 'nahidaLeaf':
      buf.px(13, 1, '#6BD68C');
      buf.span(2, 12, 15, '#82E6A0');
      buf.px(13, 3, '#46A665');
      buf.rect(9, 4, 3, 2, '#82E6A0');
      break;

    case 'robinWings':
      buf.span(1, 10, 17, '#F7DC8C');
      buf.px(9, 2, '#E0B956');
      buf.px(18, 2, '#E0B956');
      buf.span(10, 3, 5, '#F5F2FC');
      buf.span(11, 3, 6, '#DFD8F2');
      buf.span(10, 22, 24, '#F5F2FC');
      buf.span(11, 21, 24, '#DFD8F2');
      break;

    case 'aventurineHat':
      buf.span(1, 9, 18, hm);
      buf.span(2, 8, 19, hm);
      buf.span(3, 8, 19, ha);
      buf.span(4, 5, 22, hs);
      buf.span(5, 5, 22, hm);
      buf.px(19, 2, '#F4C96B');
      break;

    case 'silverwolfVisor':
      buf.span(5, 7, 20, '#5ECDF5');
      buf.rect(8, 6, 12, 2, '#3D4866');
      buf.span(6, 9, 12, '#7EE7FF');
      buf.span(6, 16, 18, '#F57FB8');
      break;

    case 'jingyuanRibbon':
      buf.span(3, 12, 15, '#D9433D');
      buf.span(4, 9, 18, '#D9433D');
      buf.span(4, 13, 14, '#F4CE78');
      buf.rect(7, 5, 2, 4, '#C43630');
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
      buf.span(0, 9, 18, '#FF9EC2');
      buf.span(1, 8, 9, '#7AF0CE');
      buf.span(1, 18, 19, '#7AF0CE');
      buf.span(2, 9, 18, '#7AF0CE');
      buf.rect(17, 4, 3, 2, '#FF9EC2');
      break;

    case 'angelHaloPink':
      buf.span(0, 11, 16, '#FFE38C');
      buf.span(1, 9, 18, '#78F0ED');
      buf.span(2, 9, 18, '#FF8CC6');
      break;

    case 'angelHaloTeal':
      buf.span(0, 10, 17, '#5EE2DE');
      buf.px(8, 1, '#5EE2DE');
      buf.px(19, 1, '#5EE2DE');
      buf.span(1, 13, 14, '#FF7DA0');
      buf.span(2, 9, 18, '#5EE2DE');
      break;

    case 'lumineFlowers':
      buf.rect(5, 6, 3, 2, '#F7F8FA');
      buf.rect(4, 7, 2, 2, '#86E0F5');
      buf.px(6, 7, '#F7D06B');
      buf.rect(7, 8, 2, 2, '#FFFFFF');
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
      buf.span(7, 8, 9, '#F58A42');
      break;

    case 'astrayaoCrescent':
      buf.px(13, 1, '#F5CE75');
      buf.span(2, 12, 15, '#F5CE75');
      buf.px(11, 3, '#E0A842');
      buf.px(16, 3, '#E0A842');
      buf.rect(19, 6, 2, 3, '#E04A52');
      break;

    case 'belleClips':
      buf.rect(7, 6, 2, 2, '#FF8F3D');
      buf.rect(19, 6, 2, 2, '#62D6F5');
      break;

    case 'fireflyRibbon':
      buf.span(3, 9, 18, '#3B4256');
      buf.rect(17, 2, 4, 3, '#67DFBE');
      buf.px(18, 3, '#C4FCEB');
      break;

    case 'kafkaShades':
      buf.rect(8, 4, 5, 2, '#5C2E45');
      buf.rect(15, 4, 5, 2, '#5C2E45');
      buf.span(4, 13, 14, '#E2A3B8');
      break;
  }
}

export function composeSpritePixels(spec: SpriteSpec, pose: SpritePose = 'idle'): (string | null)[][] {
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
  drawBoots(buf, spec.colors, pose);
  drawTorsoAndCape(buf, spec, p);
  drawArms(buf, spec, pose, p);
  drawHeadAndFace(buf, spec, pose, p);
  drawExtraAccents(buf, spec);
  drawHeadwear(buf, spec);

  return buf.grid;
}
