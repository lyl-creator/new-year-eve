// Lightweight pure-JS MQTT 3.1.1 over WebSocket client (zero external dependencies).

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8');

export function encodeRemainingLength(length) {
  const bytes = [];
  let x = length;
  do {
    let encodedByte = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) encodedByte |= 0x80;
    bytes.push(encodedByte);
  } while (x > 0);
  return bytes;
}

export function decodeRemainingLength(bytes, offset) {
  let multiplier = 1;
  let value = 0;
  let idx = offset;
  let encodedByte = 0;
  do {
    if (idx >= bytes.length) return null;
    encodedByte = bytes[idx++];
    value += (encodedByte & 127) * multiplier;
    if (multiplier > 128 * 128 * 128) {
      throw new Error('Malformed MQTT remaining length');
    }
    multiplier *= 128;
  } while ((encodedByte & 128) !== 0);
  return { length: value, nextOffset: idx };
}

export function encodeMqttString(str) {
  const utf8 = encoder.encode(str);
  const out = new Uint8Array(2 + utf8.length);
  out[0] = (utf8.length >> 8) & 0xff;
  out[1] = utf8.length & 0xff;
  out.set(utf8, 2);
  return out;
}

export function buildPacket(fixedHeaderByte, payloadChunks) {
  let bodyLen = 0;
  for (const chunk of payloadChunks) bodyLen += chunk.length;
  const remLen = encodeRemainingLength(bodyLen);
  const packet = new Uint8Array(1 + remLen.length + bodyLen);
  packet[0] = fixedHeaderByte;
  packet.set(remLen, 1);
  let cursor = 1 + remLen.length;
  for (const chunk of payloadChunks) {
    packet.set(chunk, cursor);
    cursor += chunk.length;
  }
  return packet;
}

export function buildConnectPacket(clientId, keepAliveSec = 45) {
  const protoName = encodeMqttString('MQTT');
  const flagsAndKeepAlive = new Uint8Array([
    0x04, // Protocol level 4 (MQTT 3.1.1)
    0x02, // Clean Session
    (keepAliveSec >> 8) & 0xff,
    keepAliveSec & 0xff,
  ]);
  const clientBytes = encodeMqttString(clientId);
  return buildPacket(0x10, [protoName, flagsAndKeepAlive, clientBytes]);
}

export function buildSubscribePacket(topic, packetId = 1) {
  const idBytes = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeMqttString(topic);
  const qos = new Uint8Array([0x00]);
  return buildPacket(0x82, [idBytes, topicBytes, qos]);
}

export function buildPublishPacket(topic, payloadStr) {
  const topicBytes = encodeMqttString(topic);
  const payloadBytes = encoder.encode(payloadStr);
  return buildPacket(0x30, [topicBytes, payloadBytes]);
}

export function parseIncomingPackets(bytes) {
  const packets = [];
  let offset = 0;
  while (offset < bytes.length) {
    const header = bytes[offset];
    const type = (header >> 4) & 0x0f;
    const rem = decodeRemainingLength(bytes, offset + 1);
    if (!rem) break;
    const end = rem.nextOffset + rem.length;
    if (end > bytes.length) break;

    if (type === 2) {
      // CONNACK
      const returnCode = rem.length >= 2 ? bytes[rem.nextOffset + 1] : 0;
      packets.push({ type: 'CONNACK', returnCode });
    } else if (type === 3) {
      // PUBLISH
      const qos = (header >> 1) & 0x03;
      let p = rem.nextOffset;
      if (p + 2 <= end) {
        const topicLen = (bytes[p] << 8) | bytes[p + 1];
        p += 2;
        if (p + topicLen <= end) {
          const topic = decoder.decode(bytes.subarray(p, p + topicLen));
          p += topicLen;
          if (qos > 0) p += 2; // Skip 2-byte Packet Identifier for QoS 1/2
          const payload = p <= end ? decoder.decode(bytes.subarray(p, end)) : '';
          packets.push({ type: 'PUBLISH', topic, payload });
        }
      }
    } else if (type === 9) {
      packets.push({ type: 'SUBACK' });
    } else if (type === 13) {
      packets.push({ type: 'PINGRESP' });
    }

    offset = end;
  }
  return { packets, consumed: offset };
}

export class LiteMqttClient {
  constructor(url, { clientId, keepAliveSec = 45, onConnect, onMessage, onClose, onError } = {}) {
    this.url = url;
    this.clientId = clientId || `nye_${Math.random().toString(36).slice(2, 10)}`;
    this.keepAliveSec = keepAliveSec;
    this.onConnect = onConnect || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onClose = onClose || (() => {});
    this.onError = onError || (() => {});

    this.ws = null;
    this.connected = false;
    this.closedByUser = false;
    this.pingTimer = null;
    this.packetId = 1;
    this.pendingBuffer = new Uint8Array(0);
  }

  connect() {
    if (this.ws) this.disconnect();
    this.closedByUser = false;
    this.pendingBuffer = new Uint8Array(0);

    try {
      this.ws = new WebSocket(this.url, ['mqtt']);
      this.ws.binaryType = 'arraybuffer';
    } catch (err) {
      this.onError(err);
      this.onClose();
      return;
    }

    this.ws.onopen = () => {
      if (this.closedByUser || !this.ws) return;
      this.ws.send(buildConnectPacket(this.clientId, this.keepAliveSec));
    };

    this.ws.onmessage = (event) => {
      if (!(event.data instanceof ArrayBuffer)) return;
      const incoming = new Uint8Array(event.data);
      const merged = new Uint8Array(this.pendingBuffer.length + incoming.length);
      merged.set(this.pendingBuffer, 0);
      merged.set(incoming, this.pendingBuffer.length);

      let parsed;
      try {
        parsed = parseIncomingPackets(merged);
      } catch (err) {
        this.onError(err);
        this.disconnect();
        return;
      }

      this.pendingBuffer = merged.slice(parsed.consumed);
      for (const pkt of parsed.packets) {
        if (pkt.type === 'CONNACK') {
          if (pkt.returnCode === 0) {
            this.connected = true;
            this._startPing();
            this.onConnect();
          } else {
            this.onError(new Error(`MQTT CONNACK refused: ${pkt.returnCode}`));
            this.disconnect();
          }
        } else if (pkt.type === 'PUBLISH') {
          this.onMessage(pkt.topic, pkt.payload);
        }
      }
    };

    this.ws.onerror = (err) => {
      this.onError(err);
    };

    this.ws.onclose = () => {
      this._stopPing();
      const wasConnected = this.connected;
      this.connected = false;
      this.ws = null;
      this.onClose(wasConnected);
    };
  }

  subscribe(topic) {
    if (!this.ws || !this.connected || this.ws.readyState !== WebSocket.OPEN) return false;
    const id = this.packetId;
    this.packetId = this.packetId >= 65530 ? 1 : this.packetId + 1;
    this.ws.send(buildSubscribePacket(topic, id));
    return true;
  }

  publish(topic, payloadStr) {
    if (!this.ws || !this.connected || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(buildPublishPacket(topic, payloadStr));
    return true;
  }

  _startPing() {
    this._stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(new Uint8Array([0xc0, 0x00]));
      }
    }, 25000);
  }

  _stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  disconnect() {
    this.closedByUser = true;
    this._stopPing();
    this.connected = false;
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      try {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(new Uint8Array([0xe0, 0x00])); // DISCONNECT
        }
        socket.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}
