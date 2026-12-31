// Multi-user realtime synchronization via Mainland-China-friendly public WSS MQTT brokers
// paired with BroadcastChannel local-tab sync and graceful solo festival companions.

import { LiteMqttClient } from './mqtt-client.js';
import { getAvatarById } from './avatars.js';

const BROKERS = [
  { name: 'EMQX 公共节点', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'Mosquitto 备用节点', url: 'wss://test.mosquitto.org:8081/mqtt' },
];

const TOPIC_ROOT = 'lyl-creator/nye-2027/v1/room';
const PRESENCE_INTERVAL_MS = 14000;
const PEER_TTL_MS = 42000;
const MAX_SEEN_IDS = 400;

export const FESTIVAL_COMPANIONS = [
  {
    id: 'npc_hutao',
    avatarId: 'hutao',
    nickname: '堂主·胡桃',
    x: 0.14,
    wish: '大吉大利，愿大家2027十连双金！',
    isNpc: true,
  },
  {
    id: 'npc_paimon',
    avatarId: 'paimon',
    nickname: '向导派蒙',
    x: 0.28,
    wish: '新年的第一顿大餐，也要一起吃呀！',
    isNpc: true,
  },
  {
    id: 'npc_march7th',
    avatarId: 'march7th',
    nickname: '三月七',
    x: 0.56,
    wish: '茄子——把今晚的烟花全拍下来！',
    isNpc: true,
  },
  {
    id: 'npc_firefly',
    avatarId: 'firefly',
    nickname: '流萤',
    x: 0.72,
    wish: '能一起迎接2027年的星火，真好。',
    isNpc: true,
  },
  {
    id: 'npc_bangboo',
    avatarId: 'bangboo',
    nickname: '伊埃斯01',
    x: 0.87,
    wish: '嗯呢嗯呢！（祝你2027好运连连！）',
    isNpc: true,
  },
];

export function sanitizeRoomId(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  return cleaned || 'global-2027';
}

export function sanitizeText(raw, maxLen = 40) {
  return String(raw || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

function clamp(num, min, max, fallback = 0.5) {
  const n = Number(num);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function makeMsgId(peerId) {
  return `${peerId.slice(0, 6)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export class RealtimePlaza {
  constructor({ peerId, roomId, profile, onEvent, onStatusChange, onPeersChange }) {
    this.peerId = peerId;
    this.roomId = sanitizeRoomId(roomId);
    this.profile = profile;
    this.onEvent = onEvent || (() => {});
    this.onStatusChange = onStatusChange || (() => {});
    this.onPeersChange = onPeersChange || (() => {});

    this.status = 'connecting';
    this.brokerIndex = 0;
    this.activeBrokerName = BROKERS[0].name;
    this.retryDelayMs = 3000;
    this.reconnectTimer = null;
    this.presenceTimer = null;
    this.pruneTimer = null;
    this.mqtt = null;
    this.channel = null;
    this.seenIds = new Set();
    this.seenQueue = [];
    this.peers = new Map();
    this.destroyed = false;
  }

  start() {
    this.destroyed = false;
    this._openBroadcastChannel();
    this._connectMqtt();

    this.presenceTimer = setInterval(() => {
      this.broadcastPresence();
    }, PRESENCE_INTERVAL_MS);

    this.pruneTimer = setInterval(() => {
      this._pruneStalePeers();
    }, 6000);
  }

  updateProfile(profile) {
    this.profile = { ...profile };
    this.broadcastPresence();
  }

  switchRoom(newRoomId) {
    const clean = sanitizeRoomId(newRoomId);
    if (clean === this.roomId) return clean;
    this.roomId = clean;
    this.peers.clear();
    this.onPeersChange(this.getOnlinePeers());

    this._openBroadcastChannel();
    if (this.mqtt && this.mqtt.connected) {
      this.mqtt.subscribe(`${TOPIC_ROOT}/${this.roomId}/#`);
      this.broadcastPresence();
    } else {
      this.reconnectNow();
    }
    return this.roomId;
  }

  reconnectNow() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.retryDelayMs = 3000;
    this._connectMqtt();
  }

  getOnlinePeers() {
    return Array.from(this.peers.values());
  }

  getOnlineCount() {
    return this.peers.size + 1;
  }

  _setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.onStatusChange(status, this.activeBrokerName);
  }

  _openBroadcastChannel() {
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`nye-2027-plaza-${this.roomId}`);
        this.channel.onmessage = (event) => {
          const msg = event.data;
          if (!msg || typeof msg !== 'object') return;
          this._handleEnvelope(msg.subtopic, msg.payload);
        };
      } catch {
        this.channel = null;
      }
    }
  }

  _connectMqtt() {
    if (this.destroyed) return;
    if (this.mqtt) {
      this.mqtt.disconnect();
      this.mqtt = null;
    }

    const broker = BROKERS[this.brokerIndex % BROKERS.length];
    this.activeBrokerName = broker.name;
    this._setStatus('connecting');

    const clientId = `nye27_${this.peerId.slice(0, 8)}_${Math.random().toString(36).slice(2, 6)}`;
    this.mqtt = new LiteMqttClient(broker.url, {
      clientId,
      keepAliveSec: 45,
      onConnect: () => {
        if (this.destroyed) return;
        this.retryDelayMs = 3000;
        this._setStatus('live');
        this.mqtt.subscribe(`${TOPIC_ROOT}/${this.roomId}/#`);
        this.broadcastPresence();
      },
      onMessage: (topic, payloadStr) => {
        const prefix = `${TOPIC_ROOT}/${this.roomId}/`;
        if (!topic.startsWith(prefix)) return;
        const subtopic = topic.slice(prefix.length);
        let payload;
        try {
          payload = JSON.parse(payloadStr);
        } catch {
          return;
        }
        this._handleEnvelope(subtopic, payload);
      },
      onClose: () => {
        if (this.destroyed) return;
        this._setStatus('local');
        this._scheduleReconnect();
      },
      onError: () => {
        // onClose handles fallback & retry
      },
    });

    this.mqtt.connect();
  }

  _scheduleReconnect() {
    if (this.destroyed || this.reconnectTimer) return;
    const delay = this.retryDelayMs;
    this.retryDelayMs = Math.min(24000, this.retryDelayMs * 2);
    this.brokerIndex = (this.brokerIndex + 1) % BROKERS.length;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connectMqtt();
    }, delay);
  }

  _markSeen(id) {
    if (!id) return true;
    if (this.seenIds.has(id)) return false;
    this.seenIds.add(id);
    this.seenQueue.push(id);
    if (this.seenQueue.length > MAX_SEEN_IDS) {
      const oldest = this.seenQueue.shift();
      this.seenIds.delete(oldest);
    }
    return true;
  }

  _publish(subtopic, data) {
    const id = makeMsgId(this.peerId);
    const payload = {
      ...data,
      id,
      peerId: this.peerId,
      ts: Date.now(),
    };
    this._markSeen(id);

    if (this.channel) {
      try {
        this.channel.postMessage({ subtopic, payload });
      } catch {
        // ignore
      }
    }

    if (this.mqtt && this.mqtt.connected) {
      const topic = `${TOPIC_ROOT}/${this.roomId}/${subtopic}`;
      try {
        this.mqtt.publish(topic, JSON.stringify(payload));
      } catch {
        // ignore
      }
    }
    return payload;
  }

  broadcastPresence() {
    if (!this.profile) return;
    this._publish('presence', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      x: clamp(this.profile.x, 0.06, 0.94, 0.5),
      wish: sanitizeText(this.profile.wish, 60),
    });
  }

  broadcastFirework({ targetX, targetY, style, themeId, colors, count = 1 }) {
    this._publish('firework', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      targetX: clamp(targetX, 0.05, 0.95, 0.5),
      targetY: clamp(targetY, 0.08, 0.62, 0.28),
      style: sanitizeText(style, 20),
      themeId: sanitizeText(themeId, 20),
      colors: Array.isArray(colors) ? colors.slice(0, 4).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)) : undefined,
      count: Math.min(5, Math.max(1, Number(count) || 1)),
    });
  }

  broadcastWish(wishObj) {
    this._publish('wish', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      text: sanitizeText(wishObj.text, 60),
      wishId: sanitizeText(wishObj.wishId || '', 32),
      asLantern: Boolean(wishObj.asLantern),
    });
  }

  broadcastBubble(text) {
    this._publish('bubble', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      text: sanitizeText(text, 48),
    });
  }

  broadcastCheer(kind = 'finale') {
    this._publish('cheer', {
      avatarId: this.profile.avatarId,
      nickname: sanitizeText(this.profile.nickname, 14),
      kind: sanitizeText(kind, 20),
    });
  }

  _handleEnvelope(subtopic, raw) {
    if (!raw || typeof raw !== 'object') return;
    if (typeof raw.peerId !== 'string' || raw.peerId === this.peerId) return;
    if (typeof raw.id === 'string' && !this._markSeen(raw.id)) return;

    const peerId = sanitizeText(raw.peerId, 32);
    const avatar = getAvatarById(sanitizeText(raw.avatarId, 20));
    const nickname = sanitizeText(raw.nickname, 14) || avatar.name;

    if (subtopic === 'presence') {
      const existing = this.peers.get(peerId);
      const nextPeer = {
        id: peerId,
        avatarId: avatar.id,
        nickname,
        x: clamp(raw.x, 0.06, 0.94, existing ? existing.x : 0.2 + Math.random() * 0.6),
        wish: sanitizeText(raw.wish, 60) || avatar.greeting,
        lastSeen: Date.now(),
        isNpc: false,
      };
      this.peers.set(peerId, nextPeer);
      // Cap peer map to avoid unbounded growth in giant rooms
      if (this.peers.size > 40) {
        const oldestKey = this.peers.keys().next().value;
        this.peers.delete(oldestKey);
      }
      this.onPeersChange(this.getOnlinePeers());
      return;
    }

    // Touch presence for any active sender
    if (this.peers.has(peerId)) {
      const p = this.peers.get(peerId);
      p.lastSeen = Date.now();
      p.avatarId = avatar.id;
      p.nickname = nickname;
    } else {
      this.peers.set(peerId, {
        id: peerId,
        avatarId: avatar.id,
        nickname,
        x: clamp(raw.targetX, 0.08, 0.92, 0.15 + Math.random() * 0.7),
        wish: sanitizeText(raw.text || raw.wish, 60) || avatar.greeting,
        lastSeen: Date.now(),
        isNpc: false,
      });
      this.onPeersChange(this.getOnlinePeers());
    }

    if (subtopic === 'firework') {
      const validColors = Array.isArray(raw.colors)
        ? raw.colors.filter((c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 4)
        : avatar.signatureColors;
      this.onEvent('firework', {
        peerId,
        avatarId: avatar.id,
        nickname,
        targetX: clamp(raw.targetX, 0.05, 0.95, 0.5),
        targetY: clamp(raw.targetY, 0.08, 0.62, 0.28),
        style: sanitizeText(raw.style, 20) || 'chrysanthemum',
        colors: validColors.length ? validColors : avatar.signatureColors,
        count: Math.min(5, Math.max(1, Number(raw.count) || 1)),
      });
    } else if (subtopic === 'wish') {
      const text = sanitizeText(raw.text, 60);
      if (!text) return;
      const peer = this.peers.get(peerId);
      if (peer) peer.wish = text;
      this.onEvent('wish', {
        peerId,
        avatarId: avatar.id,
        nickname,
        text,
        wishId: sanitizeText(raw.wishId, 32) || raw.id,
        asLantern: Boolean(raw.asLantern),
        ts: Date.now(),
      });
    } else if (subtopic === 'bubble') {
      const text = sanitizeText(raw.text, 48);
      if (!text) return;
      this.onEvent('bubble', { peerId, avatarId: avatar.id, nickname, text });
    } else if (subtopic === 'cheer') {
      this.onEvent('cheer', { peerId, avatarId: avatar.id, nickname, kind: sanitizeText(raw.kind, 20) });
    }
  }

  _pruneStalePeers() {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > PEER_TTL_MS) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) {
      this.onPeersChange(this.getOnlinePeers());
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.presenceTimer) clearInterval(this.presenceTimer);
    if (this.pruneTimer) clearInterval(this.pruneTimer);
    if (this.mqtt) this.mqtt.disconnect();
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // ignore
      }
    }
  }
}
