// Multi-user realtime synchronization via Mainland-China-friendly public WSS MQTT brokers
// paired with BroadcastChannel local-tab sync and graceful solo festival companions.

import { LiteMqttClient } from './mqtt-client';
import { getAvatarById } from './avatars';

export type SyncStatus = 'connecting' | 'live' | 'local' | 'left';

export interface UserProfile {
  avatarId: string;
  nickname: string;
  wish: string;
  x: number;
}

export interface PeerState {
  id: string;
  avatarId: string;
  nickname: string;
  x: number;
  wish: string;
  lastSeen?: number;
  isNpc: boolean;
  isSelf?: boolean;
}

const BROKERS = [
  { name: 'EMQX 公共节点', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'Mosquitto 备用节点', url: 'wss://test.mosquitto.org:8081/mqtt' },
];

const TOPIC_ROOT = 'lyl-creator/nye-2027/v1/room';
const PRESENCE_INTERVAL_MS = 12000;
const PEER_TTL_MS = 32000;
const MAX_SEEN_IDS = 400;

export const FESTIVAL_COMPANIONS: PeerState[] = [
  {
    id: 'npc_hutao',
    avatarId: 'hutao',
    nickname: '堂主胡桃',
    x: 0.13,
    wish: '大吉大利，愿大家2027十连双金！',
    isNpc: true,
  },
  {
    id: 'npc_columbina',
    avatarId: 'columbina',
    nickname: '哥伦比娅',
    x: 0.27,
    wish: '愿2027年的月色与烟花同样温柔。',
    isNpc: true,
  },
  {
    id: 'npc_zhimasu',
    avatarId: 'zhimasu',
    nickname: '芝麻酥',
    x: 0.56,
    wish: '喵呜……2027年平平安安、吃饱喝足。',
    isNpc: true,
  },
  {
    id: 'npc_aria',
    avatarId: 'aria',
    nickname: '爱芮',
    x: 0.72,
    wish: '把最高音献给2027的第一朵烟花！',
    isNpc: true,
  },
  {
    id: 'npc_eous',
    avatarId: 'eous',
    nickname: '伊埃斯',
    x: 0.87,
    wish: '嗯呢嗯呢！（祝你2027好运连连！）',
    isNpc: true,
  },
];

export function sanitizeRoomId(raw?: string | null): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  return cleaned || 'global-2027';
}

export function sanitizeText(raw?: string | null, maxLen = 40): string {
  return String(raw || '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

function clamp(num: unknown, min: number, max: number, fallback = 0.5): number {
  const n = Number(num);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function makeMsgId(peerId: string): string {
  return `${peerId.slice(0, 6)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type PlazaEventPayload =
  | {
      kind: 'firework';
      peerId: string;
      avatarId: string;
      nickname: string;
      targetX: number;
      targetY: number;
      style: string;
      colors: string[];
      count: number;
    }
  | {
      kind: 'wish';
      peerId: string;
      avatarId: string;
      nickname: string;
      text: string;
      wishId: string;
      asLantern: boolean;
      ts: number;
    }
  | { kind: 'bubble'; peerId: string; avatarId: string; nickname: string; text: string }
  | { kind: 'cheer'; peerId: string; avatarId: string; nickname: string; cheerKind: string };

export interface RealtimePlazaOptions {
  peerId: string;
  roomId: string;
  profile: UserProfile;
  onEvent: (event: PlazaEventPayload) => void;
  onStatusChange: (status: SyncStatus, brokerName: string) => void;
  onPeersChange: (peers: PeerState[]) => void;
}

export class RealtimePlaza {
  public peerId: string;
  public roomId: string;
  public status: SyncStatus = 'connecting';
  public activeBrokerName = BROKERS[0].name;

  private profile: UserProfile;
  private onEvent: (event: PlazaEventPayload) => void;
  private onStatusChange: (status: SyncStatus, brokerName: string) => void;
  private onPeersChange: (peers: PeerState[]) => void;

  private brokerIndex = 0;
  private retryDelayMs = 3000;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private presenceTimer: ReturnType<typeof setInterval> | null = null;
  private pruneTimer: ReturnType<typeof setInterval> | null = null;
  private mqtt: LiteMqttClient | null = null;
  private channel: BroadcastChannel | null = null;
  private seenIds = new Set<string>();
  private seenQueue: string[] = [];
  private peers = new Map<string, PeerState>();
  private destroyed = false;
  private hasLeft = false;

  constructor(opts: RealtimePlazaOptions) {
    this.peerId = opts.peerId;
    this.roomId = sanitizeRoomId(opts.roomId);
    this.profile = { ...opts.profile };
    this.onEvent = opts.onEvent;
    this.onStatusChange = opts.onStatusChange;
    this.onPeersChange = opts.onPeersChange;
  }

  start(): void {
    this.destroyed = false;
    this.hasLeft = false;
    this._startTimers();
    this._openBroadcastChannel();
    this._connectMqtt();
  }

  private _startTimers(): void {
    this._clearTimers();
    this.presenceTimer = setInterval(() => this.broadcastPresence(), PRESENCE_INTERVAL_MS);
    this.pruneTimer = setInterval(() => this._pruneStalePeers(), 6000);
  }

  private _clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.presenceTimer) {
      clearInterval(this.presenceTimer);
      this.presenceTimer = null;
    }
    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
  }

  private _closeBroadcastChannel(): void {
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
  }

  updateProfile(profile: UserProfile): void {
    this.profile = { ...profile };
    if (!this.hasLeft) {
      this.broadcastPresence();
    }
  }

  switchRoom(newRoomId: string): string {
    const clean = sanitizeRoomId(newRoomId);
    if (clean === this.roomId && !this.hasLeft) return clean;
    if (!this.hasLeft) {
      this.sendLeaveBeacon('switch');
    }
    this.roomId = clean;
    this.hasLeft = false;
    this.destroyed = false;
    this.peers.clear();
    this.onPeersChange(this.getOnlinePeers());

    this._startTimers();
    this._openBroadcastChannel();
    // Always reconnect MQTT so the broker LWT is bound to the new room topic
    this.reconnectNow();
    return this.roomId;
  }

  reconnectNow(): void {
    this.hasLeft = false;
    this.destroyed = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (!this.presenceTimer || !this.pruneTimer) {
      this._startTimers();
    }
    if (!this.channel) {
      this._openBroadcastChannel();
    }
    this.retryDelayMs = 3000;
    this._connectMqtt();
  }

  sendLeaveBeacon(reason: 'close' | 'switch' | 'idle' | 'manual' = 'close'): void {
    const id = makeMsgId(this.peerId);
    const payload = { id, peerId: this.peerId, reason, ts: Date.now() };
    this._markSeen(id);

    if (this.channel) {
      try {
        this.channel.postMessage({ subtopic: 'leave', payload });
      } catch {
        // ignore
      }
    }
    if (this.mqtt && this.mqtt.connected) {
      try {
        this.mqtt.publish(`${TOPIC_ROOT}/${this.roomId}/leave`, JSON.stringify(payload));
      } catch {
        // ignore
      }
    }

    if (reason === 'close') {
      this.hasLeft = true;
      this._clearTimers();
      this.mqtt?.disconnect(true);
      this.mqtt = null;
      this._closeBroadcastChannel();
    }
  }

  leaveRoom(reason: 'idle' | 'manual' | 'close' = 'manual'): void {
    if (this.hasLeft) return;
    this.sendLeaveBeacon(reason);
    this.hasLeft = true;
    this._clearTimers();
    this.mqtt?.disconnect(true);
    this.mqtt = null;
    this._closeBroadcastChannel();
    this.peers.clear();
    this.onPeersChange([]);
    this._setStatus('left');
  }

  rejoin(): void {
    this.hasLeft = false;
    this.destroyed = false;
    this._openBroadcastChannel();
    this._startTimers();
    this.reconnectNow();
  }

  getOnlinePeers(): PeerState[] {
    return Array.from(this.peers.values());
  }

  private _setStatus(status: SyncStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.onStatusChange(status, this.activeBrokerName);
  }

  private _openBroadcastChannel(): void {
    this._closeBroadcastChannel();
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`nye-2027-plaza-${this.roomId}`);
        this.channel.onmessage = (event) => {
          const msg = event.data as { subtopic?: string; payload?: Record<string, unknown> } | null;
          if (!msg || typeof msg !== 'object' || !msg.subtopic || !msg.payload) return;
          this._handleEnvelope(msg.subtopic, msg.payload);
        };
      } catch {
        this.channel = null;
      }
    }
  }

  private _connectMqtt(): void {
    if (this.destroyed || this.hasLeft) return;
    if (this.mqtt) {
      this.mqtt.disconnect(true);
      this.mqtt = null;
    }

    const broker = BROKERS[this.brokerIndex % BROKERS.length];
    this.activeBrokerName = broker.name;
    this._setStatus('connecting');

    const clientId = `nye27_${this.peerId.slice(0, 8)}_${Math.random().toString(36).slice(2, 6)}`;
    const willPayload = JSON.stringify({
      id: makeMsgId(this.peerId),
      peerId: this.peerId,
      reason: 'lwt',
    });

    this.mqtt = new LiteMqttClient(broker.url, {
      clientId,
      keepAliveSec: 30,
      will: {
        topic: `${TOPIC_ROOT}/${this.roomId}/leave`,
        payload: willPayload,
      },
      onConnect: () => {
        if (this.destroyed || this.hasLeft) return;
        this.retryDelayMs = 3000;
        this._setStatus('live');
        this.mqtt?.subscribe(`${TOPIC_ROOT}/${this.roomId}/#`);
        this.broadcastPresence();
      },
      onMessage: (topic, payloadStr) => {
        if (this.hasLeft) return;
        const prefix = `${TOPIC_ROOT}/${this.roomId}/`;
        if (!topic.startsWith(prefix)) return;
        const subtopic = topic.slice(prefix.length);
        try {
          const payload = JSON.parse(payloadStr) as Record<string, unknown>;
          this._handleEnvelope(subtopic, payload);
        } catch {
          // ignore malformed messages
        }
      },
      onClose: () => {
        if (this.destroyed || this.hasLeft) return;
        this._setStatus('local');
        this._scheduleReconnect();
      },
    });
    this.mqtt.connect();
  }

  private _scheduleReconnect(): void {
    if (this.destroyed || this.hasLeft || this.reconnectTimer) return;
    const delay = this.retryDelayMs;
    this.retryDelayMs = Math.min(24000, this.retryDelayMs * 2);
    this.brokerIndex = (this.brokerIndex + 1) % BROKERS.length;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connectMqtt();
    }, delay);
  }

  private _markSeen(id: string): boolean {
    if (!id) return true;
    if (this.seenIds.has(id)) return false;
    this.seenIds.add(id);
    this.seenQueue.push(id);
    if (this.seenQueue.length > MAX_SEEN_IDS) {
      const oldest = this.seenQueue.shift();
      if (oldest) this.seenIds.delete(oldest);
    }
    return true;
  }

  private _publish(subtopic: string, data: Record<string, unknown>): void {
    if (this.hasLeft) return;
    const id = makeMsgId(this.peerId);
    const payload = { ...data, id, peerId: this.peerId, ts: Date.now() };
    this._markSeen(id);

    if (this.channel) {
      try {
        this.channel.postMessage({ subtopic, payload });
      } catch {
        // ignore
      }
    }
    if (this.mqtt && this.mqtt.connected) {
      try {
        this.mqtt.publish(`${TOPIC_ROOT}/${this.roomId}/${subtopic}`, JSON.stringify(payload));
      } catch {
        // ignore
      }
    }
  }

  broadcastPresence(): void {
    if (this.hasLeft) return;
    this._publish('presence', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      x: clamp(this.profile.x, 0.06, 0.94, 0.5),
      wish: sanitizeText(this.profile.wish, 60),
    });
  }

  broadcastFirework(opts: {
    targetX: number;
    targetY: number;
    style: string;
    themeId: string;
    colors: string[];
    count: number;
  }): void {
    if (this.hasLeft) return;
    this._publish('firework', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      targetX: clamp(opts.targetX, 0.05, 0.95, 0.5),
      targetY: clamp(opts.targetY, 0.08, 0.62, 0.28),
      style: sanitizeText(opts.style, 20),
      themeId: sanitizeText(opts.themeId, 20),
      colors: opts.colors.slice(0, 4).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)),
      count: Math.min(5, Math.max(1, opts.count || 1)),
    });
  }

  broadcastWish(opts: { wishId: string; text: string; asLantern: boolean }): void {
    if (this.hasLeft) return;
    this._publish('wish', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      text: sanitizeText(opts.text, 60),
      wishId: sanitizeText(opts.wishId, 32),
      asLantern: Boolean(opts.asLantern),
    });
  }

  broadcastBubble(text: string): void {
    if (this.hasLeft) return;
    this._publish('bubble', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      text: sanitizeText(text, 48),
    });
  }

  broadcastCheer(kind = 'finale'): void {
    if (this.hasLeft) return;
    this._publish('cheer', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      kind: sanitizeText(kind, 20),
    });
  }

  private _handleEnvelope(subtopic: string, raw: Record<string, unknown>): void {
    if (typeof raw.peerId !== 'string' || raw.peerId === this.peerId) return;
    if (typeof raw.id === 'string' && !this._markSeen(raw.id)) return;

    const peerId = sanitizeText(raw.peerId, 32);

    if (subtopic === 'leave') {
      if (this.peers.delete(peerId)) {
        this.onPeersChange(this.getOnlinePeers());
      }
      return;
    }

    const avatar = getAvatarById(sanitizeText(String(raw.avatarId || ''), 20));
    const nickname = sanitizeText(String(raw.nickname || ''), 14) || avatar.name;

    if (subtopic === 'presence') {
      const existing = this.peers.get(peerId);
      this.peers.set(peerId, {
        id: peerId,
        avatarId: avatar.id,
        nickname,
        x: clamp(raw.x, 0.06, 0.94, existing ? existing.x : 0.2 + Math.random() * 0.6),
        wish: sanitizeText(String(raw.wish || ''), 60) || avatar.greeting,
        lastSeen: Date.now(),
        isNpc: false,
      });
      if (this.peers.size > 40) {
        const oldestKey = this.peers.keys().next().value;
        if (oldestKey) this.peers.delete(oldestKey);
      }
      this.onPeersChange(this.getOnlinePeers());
      return;
    }

    const existing = this.peers.get(peerId);
    if (existing) {
      existing.lastSeen = Date.now();
      existing.avatarId = avatar.id;
      existing.nickname = nickname;
    } else {
      this.peers.set(peerId, {
        id: peerId,
        avatarId: avatar.id,
        nickname,
        x: clamp(raw.targetX, 0.08, 0.92, 0.15 + Math.random() * 0.7),
        wish: sanitizeText(String(raw.text || raw.wish || ''), 60) || avatar.greeting,
        lastSeen: Date.now(),
        isNpc: false,
      });
      this.onPeersChange(this.getOnlinePeers());
    }

    if (subtopic === 'firework') {
      const colors = Array.isArray(raw.colors)
        ? raw.colors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 4)
        : avatar.signatureColors;
      this.onEvent({
        kind: 'firework',
        peerId,
        avatarId: avatar.id,
        nickname,
        targetX: clamp(raw.targetX, 0.05, 0.95, 0.5),
        targetY: clamp(raw.targetY, 0.08, 0.62, 0.28),
        style: sanitizeText(String(raw.style || ''), 20) || 'chrysanthemum',
        colors: colors.length ? colors : avatar.signatureColors,
        count: Math.min(5, Math.max(1, Number(raw.count) || 1)),
      });
    } else if (subtopic === 'wish') {
      const text = sanitizeText(String(raw.text || ''), 60);
      if (!text) return;
      const p = this.peers.get(peerId);
      if (p) p.wish = text;
      this.onEvent({
        kind: 'wish',
        peerId,
        avatarId: avatar.id,
        nickname,
        text,
        wishId: sanitizeText(String(raw.wishId || raw.id || ''), 32),
        asLantern: Boolean(raw.asLantern),
        ts: Date.now(),
      });
    } else if (subtopic === 'bubble') {
      const text = sanitizeText(String(raw.text || ''), 48);
      if (!text) return;
      this.onEvent({ kind: 'bubble', peerId, avatarId: avatar.id, nickname, text });
    } else if (subtopic === 'cheer') {
      this.onEvent({ kind: 'cheer', peerId, avatarId: avatar.id, nickname, cheerKind: sanitizeText(String(raw.kind || ''), 20) });
    }
  }

  private _pruneStalePeers(): void {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (peer.lastSeen && now - peer.lastSeen > PEER_TTL_MS) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) this.onPeersChange(this.getOnlinePeers());
  }

  destroy(): void {
    this.destroyed = true;
    if (!this.hasLeft) {
      this.sendLeaveBeacon('close');
    }
    this._clearTimers();
    this.mqtt?.disconnect(true);
    this.mqtt = null;
    this._closeBroadcastChannel();
  }
}
