import { HWCODE_MAP } from './hwcodes';
import type { KeyGeometry } from './types';

function rowKeys(
  row: number,
  y: number,
  items: Array<{ id: number; label: string; hw: number; w?: number; gapBefore?: number; sub?: string }>,
): KeyGeometry[] {
  const result: KeyGeometry[] = [];
  let cursor = 0;
  for (const item of items) {
    if (item.gapBefore) cursor += item.gapBefore;
    const w = item.w ?? 1;
    result.push({
      keyId: item.id,
      row,
      x: cursor,
      y,
      w,
      h: 1,
      defaultLabel: item.label,
      subLabel: item.sub,
      defaultHwcode: item.hw,
    });
    cursor += w;
  }
  return result;
}

/**
 * Physical 87-key TKL geometry and NiZ keyId (1..87) mapping.
 * Total width = 18.25u (15u main + 0.25u gap + 3u nav/arrows), height = 6.35u.
 */
export const KEY_LAYOUT: readonly KeyGeometry[] = [
  // Row 0: Function row (y = 0, slight 0.35u gap below it)
  ...rowKeys(0, 0, [
    { id: 1, label: 'Esc', hw: 0x01, sub: '锁键盘' },
    { id: 2, label: 'F1', hw: 0x02, gapBefore: 1 },
    { id: 3, label: 'F2', hw: 0x03 },
    { id: 4, label: 'F3', hw: 0x04 },
    { id: 5, label: 'F4', hw: 0x05 },
    { id: 6, label: 'F5', hw: 0x06, gapBefore: 0.5 },
    { id: 7, label: 'F6', hw: 0x07 },
    { id: 8, label: 'F7', hw: 0x08 },
    { id: 9, label: 'F8', hw: 0x09 },
    { id: 10, label: 'F9', hw: 0x0a, gapBefore: 0.5, sub: '键程' },
    { id: 11, label: 'F10', hw: 0x0b },
    { id: 12, label: 'F11', hw: 0x0c },
    { id: 13, label: 'F12', hw: 0x0d },
    { id: 75, label: 'PrtSc', hw: 0x4e, gapBefore: 0.25 },
    { id: 76, label: 'ScrLk', hw: 0x4f },
    { id: 77, label: 'Pause', hw: 0x50, sub: 'M模式' },
  ]),

  // Row 1: Number row (y = 1.35)
  ...rowKeys(1, 1.35, [
    { id: 14, label: '` ~', hw: 0x0e },
    { id: 15, label: '1', hw: 0x0f },
    { id: 16, label: '2', hw: 0x10 },
    { id: 17, label: '3', hw: 0x11 },
    { id: 18, label: '4', hw: 0x12 },
    { id: 19, label: '5', hw: 0x13 },
    { id: 20, label: '6', hw: 0x14 },
    { id: 21, label: '7', hw: 0x15 },
    { id: 22, label: '8', hw: 0x16 },
    { id: 23, label: '9', hw: 0x17 },
    { id: 24, label: '0', hw: 0x18 },
    { id: 25, label: '- _', hw: 0x19 },
    { id: 26, label: '= +', hw: 0x1a },
    { id: 27, label: 'BackSpace', hw: 0x1b, w: 2 },
    { id: 78, label: 'Ins', hw: 0x51, gapBefore: 0.25, sub: '有/无线' },
    { id: 79, label: 'Home', hw: 0x52 },
    { id: 80, label: 'PgUp', hw: 0x53 },
  ]),

  // Row 2: Top alpha row (y = 2.35)
  ...rowKeys(2, 2.35, [
    { id: 28, label: 'Tab', hw: 0x1c, w: 1.5 },
    { id: 29, label: 'Q', hw: 0x1d },
    { id: 30, label: 'W', hw: 0x1e },
    { id: 31, label: 'E', hw: 0x1f },
    { id: 32, label: 'R', hw: 0x20 },
    { id: 33, label: 'T', hw: 0x21, sub: '待机' },
    { id: 34, label: 'Y', hw: 0x22, sub: '电量' },
    { id: 35, label: 'U', hw: 0x23 },
    { id: 36, label: 'I', hw: 0x24 },
    { id: 37, label: 'O', hw: 0x25 },
    { id: 38, label: 'P', hw: 0x26 },
    { id: 39, label: '[ {', hw: 0x27 },
    { id: 40, label: '] }', hw: 0x28 },
    { id: 41, label: '\\ |', hw: 0x29, w: 1.5, sub: '\\↔Bksp' },
    { id: 81, label: 'Del', hw: 0x54, gapBefore: 0.25, sub: '蓝牙1' },
    { id: 82, label: 'End', hw: 0x55, sub: '蓝牙2' },
    { id: 83, label: 'PgDn', hw: 0x56, sub: '蓝牙3' },
  ]),

  // Row 3: Home row (y = 3.35)
  ...rowKeys(3, 3.35, [
    { id: 42, label: 'Caps Lock', hw: 0x2a, w: 1.75 },
    { id: 43, label: 'A', hw: 0x2b },
    { id: 44, label: 'S', hw: 0x2c },
    { id: 45, label: 'D', hw: 0x2d },
    { id: 46, label: 'F', hw: 0x2e },
    { id: 47, label: 'G', hw: 0x2f, sub: 'Game' },
    { id: 48, label: 'H', hw: 0x30 },
    { id: 49, label: 'J', hw: 0x31 },
    { id: 50, label: 'K', hw: 0x32 },
    { id: 51, label: 'L', hw: 0x33 },
    { id: 52, label: '; :', hw: 0x34 },
    { id: 53, label: '\' "', hw: 0x35 },
    { id: 54, label: 'Enter', hw: 0x36, w: 2.25 },
  ]),

  // Row 4: Bottom alpha row (y = 4.35)
  ...rowKeys(4, 4.35, [
    { id: 55, label: 'LShift', hw: 0x37, w: 2.25 },
    { id: 56, label: 'Z', hw: 0x38 },
    { id: 57, label: 'X', hw: 0x39 },
    { id: 58, label: 'C', hw: 0x3a },
    { id: 59, label: 'V', hw: 0x3b },
    { id: 60, label: 'B', hw: 0x3c, sub: 'ECO' },
    { id: 61, label: 'N', hw: 0x3d },
    { id: 62, label: 'M', hw: 0x3e },
    { id: 63, label: ', <', hw: 0x3f },
    { id: 64, label: '. >', hw: 0x40 },
    { id: 65, label: '/ ?', hw: 0x41 },
    { id: 66, label: 'RShift', hw: 0x42, w: 2.75 },
    { id: 84, label: '↑', hw: 0x57, gapBefore: 1.25, sub: '亮+' },
  ]),

  // Row 5: Bottom modifier & arrow row (y = 5.35)
  ...rowKeys(5, 5.35, [
    { id: 67, label: 'LCtrl', hw: 0x43, w: 1.25, sub: '↔Caps' },
    { id: 68, label: 'LWin', hw: 0x44, w: 1.25 },
    { id: 69, label: 'LAlt', hw: 0x45, w: 1.25, sub: 'Win/Mac' },
    { id: 70, label: 'Space', hw: 0x46, w: 6.25 },
    { id: 71, label: 'RAlt', hw: 0x47, w: 1.25 },
    { id: 72, label: 'Fn', hw: 0x9c, w: 1.25 },
    { id: 73, label: 'Menu', hw: 0x49, w: 1.25 },
    { id: 74, label: 'RCtrl', hw: 0x4a, w: 1.25 },
    { id: 85, label: '←', hw: 0x58, gapBefore: 0.25 },
    { id: 86, label: '↓', hw: 0x59, sub: '亮-' },
    { id: 87, label: '→', hw: 0x5a },
  ]),
];

export const KEY_BY_ID: ReadonlyMap<number, KeyGeometry> = new Map(KEY_LAYOUT.map((k) => [k.keyId, k]));

export const FN_KEY_ID = 72;

export const DOM_CODE_TO_KEY_ID: ReadonlyMap<string, number> = new Map(
  KEY_LAYOUT.flatMap((k) => {
    if (k.keyId === FN_KEY_ID) return [];
    const domCode = HWCODE_MAP.get(k.defaultHwcode)?.domCode;
    return domCode ? [[domCode, k.keyId] as const] : [];
  }),
);

export const TESTABLE_KEY_COUNT = DOM_CODE_TO_KEY_ID.size;

export const TOTAL_LAYOUT_UNITS_W = 18.25;
export const TOTAL_LAYOUT_UNITS_H = 6.35;
export const TOTAL_KEY_COUNT = 87;
