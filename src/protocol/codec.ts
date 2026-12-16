import type {
  DeviceVersionInfo,
  KeyBinding,
  KeymapData,
  LayerNumber,
  MacroEvent,
  MacroMode,
} from './types';
import { TOTAL_KEY_COUNT } from './layout';

export const NIZ_VENDOR_ID = 0x0483;
export const NIZ_PRODUCT_IDS = [0x5131, 0x5031, 0x5231, 0x5331] as const;
export const NIZ_USAGE_PAGE = 0x008c;
export const NIZ_USAGE = 0x0001;
export const PACKET_SIZE = 64;
export const MACRO_HEADER_SIZE = 11;
export const MACRO_CHUNK_PAYLOAD_SIZE = PACKET_SIZE - MACRO_HEADER_SIZE; // 53

export const OPCODE = {
  KEY_DATA: 0xf0,
  WRITE_KEYMAP_START: 0xf1,
  READ_KEYMAP: 0xf2,
  KEYMAP_EOF: 0xf6,
  READ_VERSION: 0xf9,
  READ_COUNTERS: 0xe3,
  COUNTERS_EOF: 0xe6,
  KEYLOCK: 0xd9,
  CALIB_INIT_REQ: 0xdb,
  CALIB_INIT_ACK: 0xda,
  CALIB_PRESS_REQ: 0xdd,
  CALIB_PRESS_ACK: 0xde,
} as const;

const MOUSE_DOUBLE_CLICK_HW = 0xc7;
const MOUSE_LEFT_HW = 0x82;
const WHEEL_HW_CODES = new Set([0x85, 0x86]);

export function buildCommandReport(opcode: number, argByte = 0): Uint8Array {
  const pkt = new Uint8Array(PACKET_SIZE);
  pkt[0] = 0x00;
  pkt[1] = opcode & 0xff;
  pkt[2] = argByte & 0xff;
  return pkt;
}

export function buildWriteEndReport(): Uint8Array {
  const pkt = new Uint8Array(PACKET_SIZE);
  pkt[0] = 0x00;
  pkt.fill(OPCODE.KEYMAP_EOF, 1);
  return pkt;
}

export function parseVersionReport(packet: Uint8Array): DeviceVersionInfo {
  if (packet.length < 3 || packet[1] !== OPCODE.READ_VERSION) {
    throw new Error(`无效的版本响应包: opcode=0x${(packet[1] ?? 0).toString(16)}`);
  }
  const body = packet.subarray(2);
  const zeroIdx = body.indexOf(0);
  const slice = zeroIdx === -1 ? body : body.subarray(0, zeroIdx);
  const raw = new TextDecoder('ascii').decode(slice).trim();
  const parts = raw.split(';').filter((s) => s.length > 0);
  return {
    raw,
    model: parts[0] || 'X87EC(S)BLe',
    firmwareVersion: parts[1] || 'Unknown',
    hardwareVersion: parts[2] || 'V1.0',
  };
}

function macroModeToWire(mode: MacroMode): number {
  switch (mode) {
    case 'times':
      return 2;
    case 'hold':
      return 3;
    case 'toggle':
      return 4;
  }
}

function wireToMacroMode(byte: number): MacroMode {
  if (byte === 2) return 'times';
  if (byte === 3) return 'hold';
  return 'toggle';
}

export function clampUint16(n: number): number {
  return Math.max(0, Math.min(0xffff, Math.round(n)));
}

export function encodeKeySlotPackets(layer: LayerNumber, keyId: number, binding: KeyBinding): Uint8Array[] {
  if (keyId < 1 || keyId > TOTAL_KEY_COUNT) {
    throw new RangeError(`keyId out of range: ${keyId}`);
  }

  if (binding.type === 'none') {
    const pkt = new Uint8Array(PACKET_SIZE);
    pkt[1] = OPCODE.KEY_DATA;
    pkt[2] = layer;
    pkt[3] = keyId;
    pkt[4] = 0x00;
    pkt[5] = 0x00;
    return [pkt];
  }

  if (binding.type === 'single') {
    const pkt = new Uint8Array(PACKET_SIZE);
    pkt[1] = OPCODE.KEY_DATA;
    pkt[2] = layer;
    pkt[3] = keyId;
    pkt[4] = 0x00;
    if (binding.hwcode === MOUSE_DOUBLE_CLICK_HW) {
      pkt[5] = 2;
      pkt[6] = MOUSE_LEFT_HW;
      pkt[7] = MOUSE_LEFT_HW;
    } else {
      pkt[5] = 1;
      pkt[6] = binding.hwcode & 0xff;
    }
    return [pkt];
  }

  if (binding.type === 'combo') {
    const keys = binding.hwcodes.slice(0, 6);
    const pkt = new Uint8Array(PACKET_SIZE);
    pkt[1] = OPCODE.KEY_DATA;
    pkt[2] = layer;
    pkt[3] = keyId;
    pkt[4] = 0x00;
    pkt[5] = keys.length;
    keys.forEach((hw, i) => {
      pkt[6 + i] = hw & 0xff;
    });
    return [pkt];
  }

  if (binding.type === 'continuous') {
    const keys = binding.hwcodes.slice(0, 6);
    const interval = clampUint16(binding.intervalMs);
    const pkt = new Uint8Array(PACKET_SIZE);
    pkt[1] = OPCODE.KEY_DATA;
    pkt[2] = layer;
    pkt[3] = keyId;
    pkt[4] = 0x01;
    pkt[5] = (interval >> 8) & 0xff;
    pkt[6] = interval & 0xff;
    pkt[7] = keys.length;
    keys.forEach((hw, i) => {
      pkt[8 + i] = hw & 0xff;
    });
    return [pkt];
  }

  // Macro (type 2 | 3 | 4)
  const events = binding.events;
  if (events.length === 0) {
    // Empty macro collapses to unset slot
    return encodeKeySlotPackets(layer, keyId, { type: 'none' });
  }

  const wireMode = macroModeToWire(binding.mode);
  const repeatCount = binding.mode === 'times' ? Math.max(1, Math.min(255, Math.round(binding.repeatCount))) : 0;
  const hasDelay = binding.delayMode === 'recorded' ? 1 : 0;
  const defaultDelay = hasDelay === 0 ? clampUint16(binding.defaultDelayMs) : 0;

  let payload: Uint8Array;
  if (hasDelay === 0) {
    payload = new Uint8Array(events.length);
    for (let i = 0; i < events.length; i++) {
      payload[i] = events[i].hwcode & 0xff;
    }
  } else {
    payload = new Uint8Array(events.length * 4);
    for (let i = 0; i < events.length; i++) {
      const off = i * 4;
      const delay = i < events.length - 1 ? clampUint16(events[i].delayMs) : 0;
      payload[off] = events[i].hwcode & 0xff;
      payload[off + 1] = 0xc8;
      payload[off + 2] = (delay >> 8) & 0xff;
      payload[off + 3] = delay & 0xff;
    }
  }

  const totalLen = clampUint16(payload.length);
  const packets: Uint8Array[] = [];
  for (let offset = 0; offset < payload.length; offset += MACRO_CHUNK_PAYLOAD_SIZE) {
    const pkt = new Uint8Array(PACKET_SIZE);
    pkt[0] = 0x00;
    pkt[1] = OPCODE.KEY_DATA;
    pkt[2] = layer;
    pkt[3] = keyId;
    pkt[4] = wireMode;
    pkt[5] = repeatCount;
    pkt[6] = hasDelay;
    pkt[7] = (defaultDelay >> 8) & 0xff;
    pkt[8] = defaultDelay & 0xff;
    pkt[9] = (totalLen >> 8) & 0xff;
    pkt[10] = totalLen & 0xff;
    const chunk = payload.subarray(offset, offset + MACRO_CHUNK_PAYLOAD_SIZE);
    pkt.set(chunk, MACRO_HEADER_SIZE);
    packets.push(pkt);
  }
  return packets;
}

export function encodeFullKeymapPackets(keymap: KeymapData): Uint8Array[] {
  const packets: Uint8Array[] = [buildCommandReport(OPCODE.WRITE_KEYMAP_START)];
  for (const layer of [1, 2] as const) {
    const layerMap = layer === 1 ? keymap.layer1 : keymap.layer2;
    for (let keyId = 1; keyId <= TOTAL_KEY_COUNT; keyId++) {
      const binding = layerMap[keyId] ?? { type: 'none' };
      packets.push(...encodeKeySlotPackets(layer, keyId, binding));
    }
  }
  packets.push(buildWriteEndReport());
  return packets;
}

export function isKeymapEofPacket(pkt: Uint8Array): boolean {
  return pkt.length >= 2 && (pkt[0] === OPCODE.KEYMAP_EOF || pkt[1] === OPCODE.KEYMAP_EOF);
}

export function isCounterEofPacket(pkt: Uint8Array): boolean {
  return pkt.length >= 2 && (pkt[0] === OPCODE.COUNTERS_EOF || pkt[1] === OPCODE.COUNTERS_EOF);
}

export function decodeKeymapPackets(packets: readonly Uint8Array[]): KeymapData {
  const layer1: Record<number, KeyBinding> = {};
  const layer2: Record<number, KeyBinding> = {};
  for (let keyId = 1; keyId <= TOTAL_KEY_COUNT; keyId++) {
    layer1[keyId] = { type: 'none' };
    layer2[keyId] = { type: 'none' };
  }

  let idx = 0;
  while (idx < packets.length) {
    const pkt = packets[idx];
    if (isKeymapEofPacket(pkt)) break;
    if (pkt.length < 6 || pkt[1] !== OPCODE.KEY_DATA) {
      idx++;
      continue;
    }

    const layer = pkt[2];
    const keyId = pkt[3];
    const keyType = pkt[4];
    if ((layer !== 1 && layer !== 2) || keyId < 1 || keyId > TOTAL_KEY_COUNT) {
      idx++;
      continue;
    }

    const targetMap = layer === 1 ? layer1 : layer2;

    if (keyType === 0) {
      const count = pkt[5];
      if (count === 0) {
        targetMap[keyId] = { type: 'none' };
      } else if (count === 1) {
        targetMap[keyId] = { type: 'single', hwcode: pkt[6] };
      } else if (count === 2 && pkt[6] === MOUSE_LEFT_HW && pkt[7] === MOUSE_LEFT_HW) {
        targetMap[keyId] = { type: 'single', hwcode: MOUSE_DOUBLE_CLICK_HW };
      } else {
        const usable = Math.min(count, PACKET_SIZE - 6);
        const hwcodes: number[] = [];
        for (let i = 0; i < usable; i++) {
          hwcodes.push(pkt[6 + i]);
        }
        targetMap[keyId] = { type: 'combo', hwcodes };
      }
      idx++;
      continue;
    }

    if (keyType === 1) {
      const intervalMs = ((pkt[5] << 8) | pkt[6]) & 0xffff;
      const count = pkt[7];
      const usable = Math.min(count, PACKET_SIZE - 8);
      const hwcodes: number[] = [];
      for (let i = 0; i < usable; i++) {
        hwcodes.push(pkt[8 + i]);
      }
      targetMap[keyId] =
        hwcodes.length === 0 ? { type: 'none' } : { type: 'continuous', intervalMs, hwcodes };
      idx++;
      continue;
    }

    if (keyType >= 2 && keyType <= 4 && pkt.length >= MACRO_HEADER_SIZE) {
      const mode = wireToMacroMode(keyType);
      const repeatCount = pkt[5];
      const hasDelay = pkt[6] !== 0;
      const defaultDelayMs = (pkt[7] << 8) | pkt[8];
      const payloadByteLen = (pkt[9] << 8) | pkt[10];
      const expectedChunks = Math.max(1, Math.ceil(payloadByteLen / MACRO_CHUNK_PAYLOAD_SIZE));

      const rawPayload = new Uint8Array(expectedChunks * MACRO_CHUNK_PAYLOAD_SIZE);
      let collectedChunks = 0;
      while (collectedChunks < expectedChunks && idx + collectedChunks < packets.length) {
        const chunkPkt = packets[idx + collectedChunks];
        if (
          collectedChunks > 0 &&
          (isKeymapEofPacket(chunkPkt) ||
            chunkPkt[1] !== OPCODE.KEY_DATA ||
            chunkPkt[2] !== layer ||
            chunkPkt[3] !== keyId ||
            chunkPkt[4] !== keyType)
        ) {
          break;
        }
        const sliceLen = Math.min(MACRO_CHUNK_PAYLOAD_SIZE, Math.max(0, chunkPkt.length - MACRO_HEADER_SIZE));
        rawPayload.set(
          chunkPkt.subarray(MACRO_HEADER_SIZE, MACRO_HEADER_SIZE + sliceLen),
          collectedChunks * MACRO_CHUNK_PAYLOAD_SIZE,
        );
        collectedChunks++;
      }

      const payload = rawPayload.subarray(0, payloadByteLen);
      const events: MacroEvent[] = [];
      if (!hasDelay) {
        for (let i = 0; i < payload.length; i++) {
          events.push({ hwcode: payload[i], delayMs: 0 });
        }
      } else if (payload.length > 0) {
        const numEvents = Math.floor((payload.length - 1) / 4) + 1;
        for (let i = 0; i < numEvents; i++) {
          const off = i * 4;
          const hwcode = payload[off];
          let delayMs = 0;
          if (i < numEvents - 1 && off + 3 < payload.length) {
            delayMs = (payload[off + 2] << 8) | payload[off + 3];
          }
          events.push({ hwcode, delayMs });
        }
      }

      targetMap[keyId] =
        events.length === 0
          ? { type: 'none' }
          : {
              type: 'macro',
              mode,
              repeatCount: mode === 'times' ? Math.max(1, repeatCount) : 0,
              delayMode: hasDelay ? 'recorded' : 'auto',
              defaultDelayMs,
              events,
            };

      idx += Math.max(1, collectedChunks);
      continue;
    }

    idx++;
  }

  return { layer1, layer2 };
}

export function decodePressCounters(packets: readonly Uint8Array[]): number[] {
  const bytes: number[] = [];
  for (const pkt of packets) {
    if (isCounterEofPacket(pkt)) break;
    if (pkt.length >= 3 && pkt[1] === OPCODE.READ_COUNTERS) {
      const len = Math.min(pkt[2], pkt.length - 3);
      for (let i = 0; i < len; i++) {
        bytes.push(pkt[3 + i]);
      }
    }
  }

  const raw = new Uint8Array(bytes);
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const counters = new Array<number>(TOTAL_KEY_COUNT).fill(0);
  const countAvailable = Math.min(TOTAL_KEY_COUNT, Math.floor(raw.length / 4));
  for (let i = 0; i < countAvailable; i++) {
    counters[i] = view.getUint32(i * 4, true);
  }
  return counters;
}

export interface MacroStepAnalysis {
  index: number;
  hwcode: number;
  action: 'down' | 'up' | 'pulse';
  delayMs: number;
}

export interface MacroBalanceResult {
  steps: MacroStepAnalysis[];
  unreleasedHwcodes: number[];
  isBalanced: boolean;
}

/**
 * Computes per-step Down/Up/Pulse semantics (matching NiZ firmware toggle model)
 * and identifies any keys left held down at the end of the macro.
 */
export function analyzeMacroSequence(events: readonly MacroEvent[]): MacroBalanceResult {
  const held = new Set<number>();
  const steps: MacroStepAnalysis[] = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (WHEEL_HW_CODES.has(ev.hwcode)) {
      steps.push({ index: i, hwcode: ev.hwcode, action: 'pulse', delayMs: ev.delayMs });
      continue;
    }
    if (held.has(ev.hwcode)) {
      held.delete(ev.hwcode);
      steps.push({ index: i, hwcode: ev.hwcode, action: 'up', delayMs: ev.delayMs });
    } else {
      held.add(ev.hwcode);
      steps.push({ index: i, hwcode: ev.hwcode, action: 'down', delayMs: ev.delayMs });
    }
  }

  const unreleasedHwcodes = [...held];
  return {
    steps,
    unreleasedHwcodes,
    isBalanced: unreleasedHwcodes.length === 0,
  };
}
