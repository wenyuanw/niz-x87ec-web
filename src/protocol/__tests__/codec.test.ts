import { describe, expect, it } from 'vitest';
import {
  analyzeMacroSequence,
  buildCommandReport,
  buildWriteEndReport,
  decodeKeymapPackets,
  decodePressCounters,
  encodeFullKeymapPackets,
  encodeKeySlotPackets,
  isCounterEofPacket,
  isKeymapEofPacket,
  OPCODE,
  PACKET_SIZE,
  parseVersionReport,
} from '../codec';
import {
  areBindingsEqual,
  createDefaultX87Keymap,
  DOM_CODE_TO_HWCODE,
  getHwCodeDef,
} from '../hwcodes';
import {
  DOM_CODE_TO_KEY_ID,
  FN_KEY_ID,
  KEY_LAYOUT,
  TESTABLE_KEY_COUNT,
  TOTAL_KEY_COUNT,
} from '../layout';
import type { KeyBinding, KeymapData } from '../types';

function makePkt(bytes: number[]): Uint8Array {
  const pkt = new Uint8Array(PACKET_SIZE);
  pkt.set(bytes, 0);
  return pkt;
}

describe('HWCODE & 87-key Layout definitions', () => {
  it('contains all 87 unique physical keys', () => {
    expect(KEY_LAYOUT).toHaveLength(TOTAL_KEY_COUNT);
    const ids = new Set(KEY_LAYOUT.map((k) => k.keyId));
    expect(ids.size).toBe(TOTAL_KEY_COUNT);
    for (let id = 1; id <= TOTAL_KEY_COUNT; id++) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it('maps 86 OS-visible DOM KeyboardEvent.code values to physical keyIds (excluding internal Fn)', () => {
    expect(DOM_CODE_TO_KEY_ID.size).toBe(TESTABLE_KEY_COUNT);
    expect(TESTABLE_KEY_COUNT).toBe(86);
    expect(DOM_CODE_TO_KEY_ID.get('Escape')).toBe(1);
    expect(DOM_CODE_TO_KEY_ID.get('Digit7')).toBe(21);
    expect(DOM_CODE_TO_KEY_ID.get('Space')).toBe(70);
    expect(DOM_CODE_TO_KEY_ID.get('PrintScreen')).toBe(75);
    expect(DOM_CODE_TO_KEY_ID.get('ArrowRight')).toBe(87);
    expect(Array.from(DOM_CODE_TO_KEY_ID.values())).not.toContain(FN_KEY_ID);
  });

  it('includes critical verified HWCODEs including 0x15=7, 0xCC, 0xC7 and V1.1.6 0xB0..0xB2', () => {
    expect(getHwCodeDef(0x15)?.shortLabel).toBe('7');
    expect(DOM_CODE_TO_HWCODE.get('Digit7')).toBe(0x15);
    expect(DOM_CODE_TO_HWCODE.get('IntlBackslash')).toBe(0xcc);
    expect(getHwCodeDef(0xc7)?.category).toBe('mouse');
    expect(getHwCodeDef(0xb0)?.code).toBe('BATT');
    expect(getHwCodeDef(0xb1)?.code).toBe('BSSWAP');
    expect(getHwCodeDef(0xb2)?.code).toBe('BT_SLP');
  });

  it('matches all 17 non-empty Layer 2 defaults captured from live V1.1.6 device', () => {
    const def = createDefaultX87Keymap();
    const expectedL2: Record<number, number> = {
      1: 0x96,
      10: 0x97,
      33: 0xb2,
      34: 0xb0,
      41: 0xb1,
      47: 0xab,
      60: 0xac,
      67: 0x98,
      69: 0x9b,
      72: 0x9c,
      77: 0x9f,
      78: 0xa7,
      81: 0xa8,
      82: 0xa9,
      83: 0xaa,
      84: 0x91,
      86: 0x90,
    };

    const nonEmpty: Record<number, number> = {};
    for (let id = 1; id <= 87; id++) {
      const b = def.layer2[id];
      if (b.type === 'single') nonEmpty[id] = b.hwcode;
    }
    expect(nonEmpty).toEqual(expectedL2);
  });
});

describe('Command & Live Packet Verification', () => {
  it('parses the exact live 0xF9 version packet from user X87EC(S)BLe keyboard', () => {
    // Raw captured: 00 f9 58 38 37 45 43 28 53 29 42 4c 65 3b 56 31 2e 31 2e 36 3b 56 31 2e 30 3b
    const liveVersion = makePkt([
      0x00, 0xf9, 0x58, 0x38, 0x37, 0x45, 0x43, 0x28, 0x53, 0x29, 0x42, 0x4c, 0x65, 0x3b, 0x56,
      0x31, 0x2e, 0x31, 0x2e, 0x36, 0x3b, 0x56, 0x31, 0x2e, 0x30, 0x3b,
    ]);
    expect(parseVersionReport(liveVersion)).toEqual({
      raw: 'X87EC(S)BLe;V1.1.6;V1.0;',
      model: 'X87EC(S)BLe',
      firmwareVersion: 'V1.1.6',
      hardwareVersion: 'V1.0',
    });
  });

  it('builds command & EOF reports matching X87ECHWI.dll expectations', () => {
    const cmdF2 = buildCommandReport(OPCODE.READ_KEYMAP);
    expect(cmdF2.length).toBe(64);
    expect(cmdF2[0]).toBe(0x00);
    expect(cmdF2[1]).toBe(0xf2);

    const lockOn = buildCommandReport(OPCODE.KEYLOCK, 1);
    expect(lockOn[0]).toBe(0x00);
    expect(lockOn[1]).toBe(0xd9);
    expect(lockOn[2]).toBe(0x01);

    const writeEnd = buildWriteEndReport();
    expect(writeEnd[0]).toBe(0x00);
    expect(writeEnd[1]).toBe(0xf6);
    expect(writeEnd[63]).toBe(0xf6);
    expect(isKeymapEofPacket(writeEnd)).toBe(true);

    const liveReadEof = new Uint8Array(64).fill(0xf6);
    expect(isKeymapEofPacket(liveReadEof)).toBe(true);
    expect(isCounterEofPacket(new Uint8Array(64).fill(0xe6))).toBe(true);
  });

  it('decodes live 0xF2 keymap packets and 0xF6 EOF accurately', () => {
    const livePackets = [
      makePkt([0x00, 0xf0, 0x01, 0x01, 0x00, 0x01, 0x01]), // L1 K1 = Esc
      makePkt([0x00, 0xf0, 0x01, 0x48, 0x00, 0x01, 0x9c]), // L1 K72 = FN
      makePkt([0x00, 0xf0, 0x02, 0x01, 0x00, 0x01, 0x96]), // L2 K1 = KBLOCK
      makePkt([0x00, 0xf0, 0x02, 0x02, 0x00, 0x00]),       // L2 K2 = None
      makePkt([0x00, 0xf0, 0x02, 0x22, 0x00, 0x01, 0xb0]), // L2 K34 = Battery
      new Uint8Array(64).fill(0xf6),
    ];

    const decoded = decodeKeymapPackets(livePackets);
    expect(decoded.layer1[1]).toEqual({ type: 'single', hwcode: 0x01 });
    expect(decoded.layer1[72]).toEqual({ type: 'single', hwcode: 0x9c });
    expect(decoded.layer2[1]).toEqual({ type: 'single', hwcode: 0x96 });
    expect(decoded.layer2[2]).toEqual({ type: 'none' });
    expect(decoded.layer2[34]).toEqual({ type: 'single', hwcode: 0xb0 });
  });

  it('decodes live 0xE3 counter packets into 87 LE uint32 counts', () => {
    // Prepare 6 packets matching real firmware layout: 5 x 60 bytes + 1 x 48 bytes = 348 bytes (87 * 4)
    const allBytes = new Uint8Array(348);
    const dv = new DataView(allBytes.buffer);
    dv.setUint32(0, 0x000016ce, true); // keyId 1 = 5838
    dv.setUint32((70 - 1) * 4, 816429, true); // Space
    dv.setUint32((27 - 1) * 4, 791932, true); // BackSpace

    const pkts: Uint8Array[] = [];
    for (let off = 0; off < 348; off += 60) {
      const len = Math.min(60, 348 - off);
      const p = new Uint8Array(PACKET_SIZE);
      p[0] = 0x00;
      p[1] = 0xe3;
      p[2] = len;
      p.set(allBytes.subarray(off, off + len), 3);
      pkts.push(p);
    }
    pkts.push(new Uint8Array(64).fill(0xe6));

    const counters = decodePressCounters(pkts);
    expect(counters).toHaveLength(87);
    expect(counters[0]).toBe(5838);
    expect(counters[26]).toBe(791932);
    expect(counters[69]).toBe(816429);
  });
});

describe('Key Binding Round-Trip Encoding/Decoding', () => {
  it('encodes & decodes single, none, and Left Double Click (0xC7 <-> [0x82, 0x82])', () => {
    const doubleClick: KeyBinding = { type: 'single', hwcode: 0xc7 };
    const pkts = encodeKeySlotPackets(1, 5, doubleClick);
    expect(pkts).toHaveLength(1);
    expect(pkts[0][4]).toBe(0);
    expect(pkts[0][5]).toBe(2);
    expect(pkts[0][6]).toBe(0x82);
    expect(pkts[0][7]).toBe(0x82);

    const decoded = decodeKeymapPackets(pkts);
    expect(decoded.layer1[5]).toEqual(doubleClick);
  });

  it('encodes & decodes combo keys (up to 6 keys)', () => {
    const combo: KeyBinding = { type: 'combo', hwcodes: [0x43, 0x37, 0x3a] }; // LCtrl + LShift + C
    const pkts = encodeKeySlotPackets(2, 15, combo);
    expect(pkts).toHaveLength(1);
    expect(pkts[0][4]).toBe(0);
    expect(pkts[0][5]).toBe(3);
    expect(Array.from(pkts[0].slice(6, 9))).toEqual([0x43, 0x37, 0x3a]);

    const decoded = decodeKeymapPackets(pkts);
    expect(decoded.layer2[15]).toEqual(combo);
  });

  it('encodes & decodes continuous/emulate keys with big-endian uint16 interval', () => {
    const emu: KeyBinding = { type: 'continuous', intervalMs: 350, hwcodes: [0x2b, 0x2c] };
    const pkts = encodeKeySlotPackets(1, 20, emu);
    expect(pkts).toHaveLength(1);
    expect(pkts[0][4]).toBe(1);
    expect(pkts[0][5]).toBe(0x01); // 350 >> 8
    expect(pkts[0][6]).toBe(0x5e); // 350 & 0xff
    expect(pkts[0][7]).toBe(2);
    expect(Array.from(pkts[0].slice(8, 10))).toEqual([0x2b, 0x2c]);

    const decoded = decodeKeymapPackets(pkts);
    expect(decoded.layer1[20]).toEqual(emu);
  });

  it('encodes & decodes multi-packet macros (both auto delay and recorded per-step delay > 53 bytes)', () => {
    // 20 events * 4 bytes = 80 bytes -> ceil(80 / 53) = 2 packets!
    const eventsRecorded = Array.from({ length: 20 }, (_, i) => ({
      hwcode: 0x2b + (i % 6),
      delayMs: i === 19 ? 0 : 120 + i * 15,
    }));
    const macroRecorded: KeyBinding = {
      type: 'macro',
      mode: 'times',
      repeatCount: 3,
      delayMode: 'recorded',
      defaultDelayMs: 0,
      events: eventsRecorded,
    };

    const recPkts = encodeKeySlotPackets(1, 44, macroRecorded);
    expect(recPkts).toHaveLength(2);
    // Verify repeated 11-byte header on both chunks
    for (const p of recPkts) {
      expect(p[1]).toBe(0xf0);
      expect(p[2]).toBe(1);
      expect(p[3]).toBe(44);
      expect(p[4]).toBe(2); // times mode
      expect(p[5]).toBe(3); // repeatCount
      expect(p[6]).toBe(1); // hasDelay
      expect((p[9] << 8) | p[10]).toBe(80); // payloadByteLen BE
    }
    // Verify 0xC8 separator in first event
    expect(recPkts[0][11]).toBe(0x2b);
    expect(recPkts[0][12]).toBe(0xc8);
    expect((recPkts[0][13] << 8) | recPkts[0][14]).toBe(120);

    // 70 events in auto delay -> 70 bytes -> 2 chunks
    const eventsAuto = Array.from({ length: 70 }, (_, i) => ({
      hwcode: 0x0f + (i % 10),
      delayMs: 0,
    }));
    const macroAuto: KeyBinding = {
      type: 'macro',
      mode: 'toggle',
      repeatCount: 0,
      delayMode: 'auto',
      defaultDelayMs: 45,
      events: eventsAuto,
    };
    const autoPkts = encodeKeySlotPackets(2, 45, macroAuto);
    expect(autoPkts).toHaveLength(2);
    expect(autoPkts[0][4]).toBe(4); // toggle mode
    expect(autoPkts[0][6]).toBe(0); // hasDelay=0
    expect((autoPkts[0][7] << 8) | autoPkts[0][8]).toBe(45);

    const holdMacro: KeyBinding = {
      type: 'macro',
      mode: 'hold',
      repeatCount: 0,
      delayMode: 'auto',
      defaultDelayMs: 30,
      events: [
        { hwcode: 0x43, delayMs: 0 },
        { hwcode: 0x3a, delayMs: 0 },
        { hwcode: 0x3a, delayMs: 0 },
        { hwcode: 0x43, delayMs: 0 },
      ],
    };
    const holdPkts = encodeKeySlotPackets(2, 46, holdMacro);
    expect(holdPkts[0][4]).toBe(3);

    const decoded = decodeKeymapPackets([...recPkts, ...autoPkts, ...holdPkts]);
    expect(decoded.layer1[44]).toEqual(macroRecorded);
    expect(decoded.layer2[45]).toEqual(macroAuto);
    expect(decoded.layer2[46]).toEqual(holdMacro);
  });

  it('round-trips a full 174-slot keymap with 0xF1 start and 0xF6 end framing', () => {
    const keymap: KeymapData = createDefaultX87Keymap();
    keymap.layer1[42] = { type: 'single', hwcode: 0x43 }; // Caps -> LCtrl
    keymap.layer1[75] = { type: 'combo', hwcodes: [0x43, 0x37, 0x38] };
    keymap.layer2[30] = { type: 'continuous', intervalMs: 50, hwcodes: [0x1e] };
    keymap.layer2[31] = {
      type: 'macro',
      mode: 'times',
      repeatCount: 2,
      delayMode: 'recorded',
      defaultDelayMs: 0,
      events: [
        { hwcode: 0x2b, delayMs: 25 },
        { hwcode: 0x2b, delayMs: 0 },
      ],
    };

    const full = encodeFullKeymapPackets(keymap);
    expect(full[0][1]).toBe(OPCODE.WRITE_KEYMAP_START);
    expect(full[full.length - 1][1]).toBe(OPCODE.KEYMAP_EOF);
    expect(full).toHaveLength(1 + 174 + 1);

    const restored = decodeKeymapPackets(full.slice(1));
    for (let id = 1; id <= 87; id++) {
      expect(areBindingsEqual(restored.layer1[id], keymap.layer1[id])).toBe(true);
      expect(areBindingsEqual(restored.layer2[id], keymap.layer2[id])).toBe(true);
    }
  });
});

describe('Macro balance analyzer', () => {
  it('tracks down/up toggles and flags unreleased keys cleanly', () => {
    const unbalanced = analyzeMacroSequence([
      { hwcode: 0x37, delayMs: 10 }, // LShift Down
      { hwcode: 0x2b, delayMs: 20 }, // A Down
      { hwcode: 0x2b, delayMs: 10 }, // A Up
      { hwcode: 0x85, delayMs: 0 },  // Wheel Up (pulse, never stuck)
    ]);
    expect(unbalanced.isBalanced).toBe(false);
    expect(unbalanced.unreleasedHwcodes).toEqual([0x37]);
    expect(unbalanced.steps.map((s) => s.action)).toEqual(['down', 'down', 'up', 'pulse']);
  });
});
