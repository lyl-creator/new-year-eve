// Countdown timezone math, 2027 fortune slips, wish presets, and collectible studio postcard generator.

import { getAvatarById, renderChibiSpriteCanvas } from './avatars';
import type { UserProfile } from './realtime';

export const TIMEZONES = [
  { id: 'UTC+8', label: '北京时间 (UTC+8)', short: '北京时间' },
  { id: 'UTC+9', label: '东京时间 (UTC+9)', short: '东京时间' },
  { id: 'local', label: '本地时间', short: '本地时间' },
  { id: 'UTC', label: '协调世界时 (UTC)', short: 'UTC' },
] as const;

export interface FortuneSlip {
  id: string;
  rank: string;
  title: string;
  verse: string[];
  luck: string;
  luckyStyle: string;
  luckyStyleLabel: string;
  companionId: string;
}

export interface WishItem {
  id: string;
  avatarId: string;
  nickname: string;
  text: string;
  likes: number;
  ts: number;
}

export function getTargetTimestampMs(tzId = 'UTC+8'): number {
  if (tzId === 'UTC+8') return Date.UTC(2026, 11, 31, 16, 0, 0);
  if (tzId === 'UTC+9') return Date.UTC(2026, 11, 31, 15, 0, 0);
  if (tzId === 'UTC') return Date.UTC(2027, 0, 1, 0, 0, 0);
  return new Date(2027, 0, 1, 0, 0, 0).getTime();
}

export function computeCountdown(nowMs: number, tzId = 'UTC+8') {
  const targetMs = getTargetTimestampMs(tzId);
  const diff = targetMs - nowMs;
  const reached = diff <= 0;
  const absSec = Math.floor(Math.abs(diff) / 1000);
  return {
    reached,
    diffMs: diff,
    days: Math.floor(absSec / 86400),
    hours: Math.floor((absSec % 86400) / 3600),
    minutes: Math.floor((absSec % 3600) / 60),
    seconds: absSec % 60,
    inFinalTen: !reached && diff <= 10000 && diff > 0,
    finalSecondsLeft: !reached && diff <= 10000 ? Math.max(1, Math.ceil(diff / 1000)) : 0,
  };
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export const FORTUNE_SLIPS: FortuneSlip[] = [
  {
    id: 'f01',
    rank: '大吉',
    title: '星辉启明',
    verse: ['宵汉星河垂玉带，', '烟火初开照旧城。', '莫愁前路无相识，', '风来千里尽故人。'],
    luck: '十连双金 · 不歪之护',
    luckyStyle: 'finale',
    luckyStyleLabel: '2027礼赞',
    companionId: 'firefly',
  },
  {
    id: 'f02',
    rank: '大吉',
    title: '千灯映愿',
    verse: ['琉璃灯暖千门雪，', '金瓯举处万象新。', '所求皆如愿以偿，', '所行化坦途向春。'],
    luck: '小保底必中 · 词条全暴击',
    luckyStyle: 'willow',
    luckyStyleLabel: '锦柳垂丝',
    companionId: 'zhongli',
  },
  {
    id: 'f03',
    rank: '大吉',
    title: '锦程满仓',
    verse: ['孤注掷向银河际，', '筹码落地皆生花。', '好运随风常入怀，', '岁岁欢歌映晚霞。'],
    luck: '财运亨通 · 抽卡欧气满格',
    luckyStyle: 'saturn',
    luckyStyleLabel: '星穹双环',
    companionId: 'aventurine',
  },
  {
    id: 'f04',
    rank: '上吉',
    title: '梅开锦堂',
    verse: ['朱帽斜簪寒梅影，', '笑语盈盈迎岁朝。', '旧年烦忧随灰尽，', '新春喜事敲门早。'],
    luck: '吉星高照 · 副本一次毕业',
    luckyStyle: 'peony',
    luckyStyleLabel: '璃月繁花',
    companionId: 'hutao',
  },
  {
    id: 'f05',
    rank: '上吉',
    title: '清歌入梦',
    verse: ['白羽轻衔星月曲，', '和声穿过霓虹湾。', '且把烦恼留昨日，', '今宵只管尽清欢。'],
    luck: '贵人相助 · 心想事成',
    luckyStyle: 'heart',
    luckyStyleLabel: '星心愿景',
    companionId: 'robin',
  },
  {
    id: 'f06',
    rank: '上吉',
    title: '新风盈庭',
    verse: ['碧叶生春芽初绽，', '清露滴处听新声。', '若问来年何处去，', '好梦早已种心中。'],
    luck: '学业工作顺遂 · 灵感泉涌',
    luckyStyle: 'chrysanthemum',
    luckyStyleLabel: '菊花冠',
    companionId: 'nahida',
  },
  {
    id: 'f07',
    rank: '上吉',
    title: '星轨长明',
    verse: ['列车鸣笛辞旧岁，', '站台之外是新天。', '纵使前路有风雪，', '灯火同行亦暖然。'],
    luck: '旅途平安 · 惊喜不断',
    luckyStyle: 'saturn',
    luckyStyleLabel: '星穹双环',
    companionId: 'danheng',
  },
  {
    id: 'f08',
    rank: '中吉',
    title: '定格晴空',
    verse: ['快门轻响收烟火，', '笑颜永驻旧胶片。', '岁岁年年常相见，', '每帧都是好晴天。'],
    luck: '人缘极佳 · 好友常伴',
    luckyStyle: 'crossette',
    luckyStyleLabel: '千星裂空',
    companionId: 'march7th',
  },
  {
    id: 'f09',
    rank: '中吉',
    title: '嗯呢丰年',
    verse: ['绳网信号满格亮，', '街头巷尾暖灯红。', '小布也把围巾系，', '祝你来年万事通。'],
    luck: '日常惬意 · 美食不断',
    luckyStyle: 'peony',
    luckyStyleLabel: '璃月繁花',
    companionId: 'eous',
  },
  {
    id: 'f10',
    rank: '中吉',
    title: '寒霜映刃',
    verse: ['静水深流藏剑意，', '雪后初晴见朝阳。', '自律自有清风至，', '心定则觉万物香。'],
    luck: '专注力爆发 · 目标达成',
    luckyStyle: 'crossette',
    luckyStyleLabel: '千星裂空',
    companionId: 'miyabi',
  },
  {
    id: 'f11',
    rank: '上吉',
    title: '绯夜余音',
    verse: ['礼花映透半边夜，', '歌声直上九重霄。', '但将热情寄明朝，', '今宵欢愉胜千朝。'],
    luck: '状态拉满 · 闪耀全场',
    luckyStyle: 'willow',
    luckyStyleLabel: '锦柳垂丝',
    companionId: 'astrayao',
  },
  {
    id: 'f12',
    rank: '小吉',
    title: '松风安眠',
    verse: ['偶有疲惫且小憩，', '茶暖灯昏宜听风。', '不必急着赶路程，', '星光也在陪你等。'],
    luck: '睡眠香甜 · 身心舒泰',
    luckyStyle: 'chrysanthemum',
    luckyStyleLabel: '菊花冠',
    companionId: 'chinatsu',
  },
];

export const PRESET_WISHES = [
  '愿此行，终抵群星！2027新年快乐！',
  '2027年十连双金、小保底不歪！',
  '家人朋友平安喜乐，岁岁常安康。',
  '嗯呢嗯呢！新的一年也要吃好睡好！',
  '把所有遗憾留在2026，满载期待出发！',
];

export const STARTER_WISHES: WishItem[] = [
  { id: 'seed_1', avatarId: 'aether', nickname: '旅行者空', text: '愿所有异乡旅人，都能在2027找到自己的灯火。', likes: 27, ts: Date.now() - 1000 * 60 * 14 },
  { id: 'seed_2', avatarId: 'firefly', nickname: '流萤', text: '想和重要的人，再看一场盛大的跨年烟花。', likes: 34, ts: Date.now() - 1000 * 60 * 11 },
  { id: 'seed_3', avatarId: 'belle', nickname: '铃', text: '六分街全员祝大家2027年委托顺利、不吃保底！', likes: 19, ts: Date.now() - 1000 * 60 * 8 },
  { id: 'seed_4', avatarId: 'hutao', nickname: '堂主胡桃', text: '大吉大利！今年往生堂不推销，只派发新年好运！', likes: 41, ts: Date.now() - 1000 * 60 * 6 },
  { id: 'seed_5', avatarId: 'robin', nickname: '知更鸟', text: '愿这首新年的旋律，陪伴你奔赴每一段闪耀的旅程。', likes: 23, ts: Date.now() - 1000 * 60 * 4 },
  { id: 'seed_6', avatarId: 'eous', nickname: '伊埃斯', text: '嗯呢嗯呢！（祝大家2027年平安顺遂、发大财！）', likes: 30, ts: Date.now() - 1000 * 60 * 2 },
];

export const RANDOM_NICKNAMES = [
  '星辉旅人',
  '璃月放灯客',
  '无名开拓者',
  '六分街常客',
  '望舒楼赏月人',
  '白日梦访客',
  '星海祈愿者',
  '新艾利都夜游',
];

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
  const chars = Array.from(String(text || ''));
  const lines: string[] = [];
  let current = '';
  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (lines.length < maxLines && current) {
    const used = lines.join('').length;
    let tail = chars.slice(used).join('');
    while (tail.length > 1 && ctx.measureText(tail).width > maxWidth) {
      tail = `${tail.slice(0, -2)}…`;
    }
    lines.push(tail);
  }
  return lines;
}

export function generatePostcardDataUrl(opts: {
  skyCanvas: HTMLCanvasElement | null;
  profile: UserProfile;
  fortune: FortuneSlip | null;
  launchedCount: number;
  roomId: string;
}): string {
  const W = 1080;
  const H = 640;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;

  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, W, H);

  if (opts.skyCanvas && opts.skyCanvas.width > 0 && opts.skyCanvas.height > 0) {
    const srcRatio = opts.skyCanvas.width / opts.skyCanvas.height;
    const dstRatio = W / H;
    let sw = opts.skyCanvas.width;
    let sh = opts.skyCanvas.height;
    let sx = 0;
    let sy = 0;
    if (srcRatio > dstRatio) {
      sw = sh * dstRatio;
      sx = (opts.skyCanvas.width - sw) / 2;
    } else {
      sh = sw / dstRatio;
      sy = Math.max(0, (opts.skyCanvas.height - sh) * 0.2);
    }
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(opts.skyCanvas, sx, sy, sw, sh, 0, 0, W, H);
    ctx.restore();
  }

  // Editorial matte vignette scrim
  const scrim = ctx.createLinearGradient(0, 0, W * 0.85, H);
  scrim.addColorStop(0, 'rgba(9, 9, 11, 0.88)');
  scrim.addColorStop(0.55, 'rgba(9, 9, 11, 0.62)');
  scrim.addColorStop(1, 'rgba(9, 9, 11, 0.36)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // Clean bottom scrim for metadata readability
  const footY = 478;
  const footScrim = ctx.createLinearGradient(0, footY - 30, 0, H);
  footScrim.addColorStop(0, 'rgba(9, 9, 11, 0)');
  footScrim.addColorStop(0.32, 'rgba(9, 9, 11, 0.84)');
  footScrim.addColorStop(1, 'rgba(9, 9, 11, 0.96)');
  ctx.fillStyle = footScrim;
  ctx.fillRect(0, footY - 30, W, H - (footY - 30));

  // Restraint hairline border frame
  ctx.strokeStyle = 'rgba(245, 239, 226, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Top metadata row
  ctx.font = '600 16px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#D9A756';
  ctx.textBaseline = 'top';
  ctx.fillText('2026.12.31  —  2027.01.01', 64, 58);

  ctx.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(245, 239, 226, 0.56)';
  ctx.textAlign = 'right';
  ctx.fillText(`ROOM / ${opts.roomId || 'global-2027'}`, W - 64, 59);
  ctx.textAlign = 'left';

  // Main headline
  ctx.font = '700 56px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F5EFE2';
  ctx.fillText('跨年星火纪念明信片', 64, 100);

  // Warm striped parchment card framing the full-body 28x32 pixel chibi doll
  const avatar = getAvatarById(opts.profile.avatarId);
  const dollCanvas = renderChibiSpriteCanvas(avatar.id, 5); // 140x160 crisp sprite
  const fx = 64;
  const fy = 204;
  const fw = 188;
  const fh = 224;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 10);
  ctx.clip();
  ctx.fillStyle = '#FBF0D9';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = '#F3E3C2';
  for (let sy = fy; sy < fy + fh; sy += 6) {
    ctx.fillRect(fx, sy + 3, fw, 3);
  }
  ctx.restore();

  ctx.strokeStyle = '#D9BE91';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 10);
  ctx.stroke();

  // Subtle golden corner ticks matching the reference cards
  ctx.fillStyle = '#DFB170';
  ctx.fillRect(fx + 6, fy + 6, 8, 3);
  ctx.fillRect(fx + 6, fy + 6, 3, 8);
  ctx.fillRect(fx + fw - 14, fy + 6, 8, 3);
  ctx.fillRect(fx + fw - 9, fy + 6, 3, 8);
  ctx.fillRect(fx + 6, fy + fh - 9, 8, 3);
  ctx.fillRect(fx + 6, fy + fh - 14, 3, 8);
  ctx.fillRect(fx + fw - 14, fy + fh - 9, 8, 3);
  ctx.fillRect(fx + fw - 9, fy + fh - 14, 3, 8);

  // Soft studio ground shadow under boots
  ctx.fillStyle = 'rgba(130, 96, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(fx + fw / 2, fy + fh - 30, 42, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(dollCanvas, fx + Math.round((fw - 140) / 2), fy + 32, 140, 160);
  ctx.restore();

  // Profile & Wish text beside studio card
  const ix = fx + fw + 40;
  ctx.font = '700 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F5EFE2';
  ctx.fillText(opts.profile.nickname || avatar.name, ix, fy + 16);

  ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#D9A756';
  ctx.fillText(`${avatar.gameLabel} · ${avatar.name}（${avatar.title}）`, ix, fy + 74);

  ctx.font = '400 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(245, 239, 226, 0.9)';
  const wishLines = wrapText(ctx, `“${opts.profile.wish || avatar.greeting}”`, W - ix - 80, 3);
  wishLines.forEach((line, idx) => {
    ctx.fillText(line, ix, fy + 122 + idx * 38);
  });

  // Footer rule & stats
  ctx.strokeStyle = 'rgba(245, 239, 226, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, footY);
  ctx.lineTo(W - 64, footY);
  ctx.stroke();

  ctx.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(245, 239, 226, 0.56)';
  ctx.fillText('今夜绽放', 64, footY + 26);
  ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F5EFE2';
  ctx.fillText(`${opts.launchedCount || 0} 朵烟花`, 64, footY + 54);

  ctx.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(245, 239, 226, 0.56)';
  ctx.fillText(opts.fortune ? '2027 开运签' : '祈愿主题', 300, footY + 26);
  ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = opts.fortune ? '#D9A756' : '#F5EFE2';
  ctx.fillText(opts.fortune ? `${opts.fortune.rank} · ${opts.fortune.title}` : '星光同行 · 岁岁安康', 300, footY + 54);

  // Restrained vermilion seal stamp
  const sx = W - 150;
  const sy = footY + 24;
  ctx.strokeStyle = '#D8493D';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(sx, sy, 86, 62, 6);
  ctx.stroke();
  ctx.fillStyle = '#D8493D';
  ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('二〇二七', sx + 43, sy + 12);
  ctx.fillText('新年大吉', sx + 43, sy + 35);
  ctx.textAlign = 'left';

  return out.toDataURL('image/png');
}
