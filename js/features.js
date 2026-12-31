// Countdown timezone math, 2027 fortune slips, starter wishes, and PNG souvenir postcard generator.

import { getAvatarById, renderAvatarCanvas } from './avatars.js';

export const TIMEZONES = [
  { id: 'UTC+8', label: '北京时间 (UTC+8)', short: 'BJ' },
  { id: 'UTC+9', label: '东京时间 (UTC+9)', short: 'JP' },
  { id: 'local', label: '本地时间', short: '本地' },
  { id: 'UTC', label: '协调世界时 (UTC)', short: 'UTC' },
];

export function getTargetTimestampMs(tzId = 'UTC+8') {
  if (tzId === 'UTC+8') return Date.UTC(2026, 11, 31, 16, 0, 0); // 2027-01-01 00:00:00 +08:00
  if (tzId === 'UTC+9') return Date.UTC(2026, 11, 31, 15, 0, 0); // 2027-01-01 00:00:00 +09:00
  if (tzId === 'UTC') return Date.UTC(2027, 0, 1, 0, 0, 0);
  return new Date(2027, 0, 1, 0, 0, 0).getTime();
}

export function computeCountdown(nowMs, tzId = 'UTC+8') {
  const targetMs = getTargetTimestampMs(tzId);
  const diff = targetMs - nowMs;
  const reached = diff <= 0;
  const absSec = Math.floor(Math.abs(diff) / 1000);
  const days = Math.floor(absSec / 86400);
  const hours = Math.floor((absSec % 86400) / 3600);
  const minutes = Math.floor((absSec % 3600) / 60);
  const seconds = absSec % 60;
  return {
    reached,
    diffMs: diff,
    days,
    hours,
    minutes,
    seconds,
    inFinalTen: !reached && diff <= 10000 && diff > 0,
    finalSecondsLeft: !reached && diff <= 10000 ? Math.max(1, Math.ceil(diff / 1000)) : 0,
  };
}

export function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export const FORTUNE_SLIPS = [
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
    companionId: 'bangboo',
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
    companionId: 'ellen',
  },
];

export const PRESET_WISHES = [
  '愿此行，终抵群星！2027新年快乐！',
  '2027年十连双金、小保底不歪！',
  '家人朋友平安喜乐，岁岁常安康。',
  '嗯呢嗯呢！新的一年也要吃好睡好！',
  '把所有遗憾留在2026，满载期待出发！',
  '学业顺利、工作顺心，钱包鼓鼓！',
];

export const STARTER_WISHES = [
  {
    id: 'seed_1',
    avatarId: 'aether',
    nickname: '旅行者空',
    text: '愿所有异乡旅人，都能在2027找到自己的灯火。',
    likes: 27,
    ts: Date.now() - 1000 * 60 * 14,
  },
  {
    id: 'seed_2',
    avatarId: 'firefly',
    nickname: '流萤',
    text: '想和重要的人，再看一场盛大的跨年烟花。',
    likes: 34,
    ts: Date.now() - 1000 * 60 * 11,
  },
  {
    id: 'seed_3',
    avatarId: 'belle',
    nickname: '铃',
    text: '六分街全员祝大家2027年委托顺利、不吃保底！',
    likes: 19,
    ts: Date.now() - 1000 * 60 * 8,
  },
  {
    id: 'seed_4',
    avatarId: 'hutao',
    nickname: '堂主胡桃',
    text: '大吉大利！今年往生堂不推销，只派发新年好运！',
    likes: 41,
    ts: Date.now() - 1000 * 60 * 6,
  },
  {
    id: 'seed_5',
    avatarId: 'robin',
    nickname: '知更鸟',
    text: '愿这首新年的旋律，陪伴你奔赴每一段闪耀的旅程。',
    likes: 23,
    ts: Date.now() - 1000 * 60 * 4,
  },
  {
    id: 'seed_6',
    avatarId: 'bangboo',
    nickname: '伊埃斯01',
    text: '嗯呢嗯呢！（祝大家2027年平安顺遂、发大财！）',
    likes: 30,
    ts: Date.now() - 1000 * 60 * 2,
  },
];

export const RANDOM_NICKNAMES = [
  '星辉旅人',
  '璃月放灯客',
  '无名开拓者',
  '六分街常客',
  '追星小能手',
  '望舒楼赏月人',
  '白日梦访客',
  '星海祈愿者',
  '新艾利都夜游',
  '金秋十连欧皇',
];

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let current = '';
  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) {
        // Fit remaining chars with ellipsis if needed
        break;
      }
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

export function generatePostcardDataUrl({ skyCanvas, profile, fortune, launchedCount, roomId }) {
  const W = 1080;
  const H = 640;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');

  // Backdrop base
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070D1B');
  bg.addColorStop(0.65, '#0F1C36');
  bg.addColorStop(1, '#1A2742');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Draw live firework sky snapshot cropped cleanly to cover 1080x640
  if (skyCanvas && skyCanvas.width > 0 && skyCanvas.height > 0) {
    const srcRatio = skyCanvas.width / skyCanvas.height;
    const dstRatio = W / H;
    let sw = skyCanvas.width;
    let sh = skyCanvas.height;
    let sx = 0;
    let sy = 0;
    if (srcRatio > dstRatio) {
      sw = sh * dstRatio;
      sx = (skyCanvas.width - sw) / 2;
    } else {
      sh = sw / dstRatio;
      sy = Math.max(0, (skyCanvas.height - sh) * 0.25);
    }
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(skyCanvas, sx, sy, sw, sh, 0, 0, W, H);
    ctx.restore();
  }

  // Warm dark editorial scrim for crisp readability
  const scrim = ctx.createLinearGradient(0, 0, W * 0.82, H);
  scrim.addColorStop(0, 'rgba(6, 11, 22, 0.82)');
  scrim.addColorStop(0.58, 'rgba(6, 11, 22, 0.56)');
  scrim.addColorStop(1, 'rgba(6, 11, 22, 0.34)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // Double hairline champagne-gold frame
  ctx.strokeStyle = 'rgba(244, 206, 133, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(244, 206, 133, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  // Top date badge
  ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F4CE85';
  ctx.textBaseline = 'top';
  ctx.fillText('2026.12.31  →  2027.01.01', 68, 62);

  ctx.font = '500 16px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(250, 243, 227, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText(`房间 · ${roomId || 'global-2027'}`, W - 68, 64);
  ctx.textAlign = 'left';

  // Hero Title
  ctx.font = '700 62px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#FAF3E3';
  ctx.fillText('跨年星火纪念明信片', 68, 108);

  // Subtle decorative divider rule
  ctx.fillStyle = 'rgba(244, 206, 133, 0.55)';
  ctx.fillRect(68, 192, 128, 3);

  // Character Pixel Portrait Frame
  const avatar = getAvatarById(profile.avatarId);
  const avatarCanvas = renderAvatarCanvas(avatar.id, 10); // 160x160 crisp pixel art
  const fx = 68;
  const fy = 228;
  const fSize = 184;

  ctx.fillStyle = 'rgba(14, 24, 44, 0.85)';
  ctx.strokeStyle = 'rgba(244, 206, 133, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fSize, fSize, 16);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(avatarCanvas, fx + 12, fy + 12, 160, 160);
  ctx.restore();

  // User Info beside avatar
  const ix = fx + fSize + 36;
  ctx.font = '700 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#FAF3E3';
  ctx.fillText(profile.nickname || avatar.name, ix, fy + 10);

  ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F4CE85';
  ctx.fillText(`${avatar.gameLabel} · ${avatar.name}（${avatar.title}）`, ix, fy + 66);

  ctx.font = '400 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(250, 243, 227, 0.92)';
  const wishLines = wrapText(ctx, `“${profile.wish || avatar.greeting}”`, W - ix - 80, 2);
  wishLines.forEach((line, idx) => {
    ctx.fillText(line, ix, fy + 114 + idx * 36);
  });

  // Bottom Stats Strip with dark footer scrim for crisp legibility over captured promenade sprites
  const footY = 478;
  const footScrim = ctx.createLinearGradient(0, footY - 26, 0, H);
  footScrim.addColorStop(0, 'rgba(6, 11, 22, 0)');
  footScrim.addColorStop(0.28, 'rgba(6, 11, 22, 0.72)');
  footScrim.addColorStop(1, 'rgba(6, 11, 22, 0.92)');
  ctx.fillStyle = footScrim;
  ctx.fillRect(24, footY - 26, W - 48, H - (footY - 26) - 24);

  ctx.strokeStyle = 'rgba(244, 206, 133, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, footY);
  ctx.lineTo(W - 68, footY);
  ctx.stroke();

  ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(250, 243, 227, 0.68)';
  ctx.fillText('今夜亲手绽放', 68, footY + 24);
  ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F4CE85';
  ctx.fillText(`${launchedCount || 0} 朵烟花`, 68, footY + 52);

  if (fortune) {
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(250, 243, 227, 0.68)';
    ctx.fillText('2027 开运签', 310, footY + 24);
    ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#F4CE85';
    ctx.fillText(`${fortune.rank} · ${fortune.title}`, 310, footY + 52);
  } else {
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(250, 243, 227, 0.68)';
    ctx.fillText('祈愿主题', 310, footY + 24);
    ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#FAF3E3';
    ctx.fillText('星光同行 · 岁岁安康', 310, footY + 55);
  }

  // Seal Stamp
  const sx = W - 156;
  const sy = footY + 22;
  ctx.strokeStyle = '#E24E42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(sx, sy, 88, 66, 8);
  ctx.stroke();
  ctx.fillStyle = '#E24E42';
  ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('二〇二七', sx + 44, sy + 12);
  ctx.fillText('新年大吉', sx + 44, sy + 38);
  ctx.textAlign = 'left';

  return out.toDataURL('image/png');
}
