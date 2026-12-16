import { areBindingsEqual, cloneKeymap } from './hwcodes';
import { KEY_BY_ID, TOTAL_KEY_COUNT } from './layout';
import type {
  KeyBinding,
  KeymapData,
  LayerNumber,
  MacroEvent,
  ProfileFile,
  SavedMacro,
} from './types';

export interface KeyDiffEntry {
  layer: LayerNumber;
  keyId: number;
  physicalLabel: string;
  before: KeyBinding;
  after: KeyBinding;
}

function isValidKeyBinding(raw: unknown): raw is KeyBinding {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  switch (obj.type) {
    case 'none':
      return true;
    case 'single':
      return typeof obj.hwcode === 'number' && obj.hwcode >= 1 && obj.hwcode <= 0xff;
    case 'combo':
      return (
        Array.isArray(obj.hwcodes) &&
        obj.hwcodes.length >= 1 &&
        obj.hwcodes.length <= 6 &&
        obj.hwcodes.every((x) => typeof x === 'number' && x >= 1 && x <= 0xff)
      );
    case 'continuous':
      return (
        typeof obj.intervalMs === 'number' &&
        obj.intervalMs >= 0 &&
        obj.intervalMs <= 60000 &&
        Array.isArray(obj.hwcodes) &&
        obj.hwcodes.length >= 1 &&
        obj.hwcodes.length <= 6 &&
        obj.hwcodes.every((x) => typeof x === 'number' && x >= 1 && x <= 0xff)
      );
    case 'macro': {
      const modeOk = obj.mode === 'times' || obj.mode === 'hold' || obj.mode === 'toggle';
      const delayOk = obj.delayMode === 'auto' || obj.delayMode === 'recorded';
      if (
        !modeOk ||
        !delayOk ||
        typeof obj.repeatCount !== 'number' ||
        typeof obj.defaultDelayMs !== 'number' ||
        !Array.isArray(obj.events)
      ) {
        return false;
      }
      return obj.events.every((e: unknown) => {
        if (!e || typeof e !== 'object') return false;
        const ev = e as Partial<MacroEvent>;
        return (
          typeof ev.hwcode === 'number' &&
          ev.hwcode >= 1 &&
          ev.hwcode <= 0xff &&
          typeof ev.delayMs === 'number' &&
          ev.delayMs >= 0 &&
          ev.delayMs <= 60000
        );
      });
    }
    default:
      return false;
  }
}

export function serializeProfileFile(params: {
  name: string;
  deviceModel: string;
  firmwareVersion?: string;
  keymap: KeymapData;
  macros?: SavedMacro[];
}): string {
  const payload: ProfileFile = {
    format: 'niz-x87ec-profile',
    version: 1,
    exportedAt: new Date().toISOString(),
    name: params.name,
    deviceModel: params.deviceModel,
    ...(params.firmwareVersion ? { firmwareVersion: params.firmwareVersion } : {}),
    keymap: cloneKeymap(params.keymap),
    ...(params.macros && params.macros.length > 0 ? { macros: params.macros } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseProfileFile(jsonText: string): ProfileFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('配置文件不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('配置文件根节点格式无效');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.format !== 'niz-x87ec-profile' || obj.version !== 1) {
    throw new Error('不支持的配置文件格式或版本号');
  }

  if (!obj.keymap || typeof obj.keymap !== 'object') {
    throw new Error('配置文件缺少 keymap 字段');
  }

  const km = obj.keymap as Record<string, unknown>;
  if (!km.layer1 || typeof km.layer1 !== 'object' || !km.layer2 || typeof km.layer2 !== 'object') {
    throw new Error('配置文件缺少 layer1 或 layer2 数据');
  }

  const rawL1 = km.layer1 as Record<string, unknown>;
  const rawL2 = km.layer2 as Record<string, unknown>;
  const layer1: Record<number, KeyBinding> = {};
  const layer2: Record<number, KeyBinding> = {};

  for (let keyId = 1; keyId <= TOTAL_KEY_COUNT; keyId++) {
    const b1 = rawL1[String(keyId)];
    const b2 = rawL2[String(keyId)];
    if (b1 !== undefined && !isValidKeyBinding(b1)) {
      throw new Error(`Layer 1 按键 #${keyId} 的配置无效`);
    }
    if (b2 !== undefined && !isValidKeyBinding(b2)) {
      throw new Error(`Layer 2 按键 #${keyId} 的配置无效`);
    }
    layer1[keyId] = b1 ?? { type: 'none' };
    layer2[keyId] = b2 ?? { type: 'none' };
  }

  const macros: SavedMacro[] = [];
  if (obj.macros !== undefined) {
    if (!Array.isArray(obj.macros)) {
      throw new Error('配置文件中的 macros 字段格式无效');
    }
    for (const item of obj.macros) {
      if (!item || typeof item !== 'object') throw new Error('配置文件中存在无效的宏定义');
      const m = item as Record<string, unknown>;
      if (typeof m.id !== 'string' || typeof m.name !== 'string') {
        throw new Error('宏定义缺少 id 或 name');
      }
      const asBinding: unknown = {
        type: 'macro',
        mode: m.mode,
        repeatCount: m.repeatCount,
        delayMode: m.delayMode,
        defaultDelayMs: m.defaultDelayMs,
        events: m.events,
      };
      if (!isValidKeyBinding(asBinding) || asBinding.type !== 'macro') {
        throw new Error(`宏 "${m.name}" 数据校验失败`);
      }
      macros.push({
        id: m.id,
        name: m.name,
        mode: asBinding.mode,
        repeatCount: asBinding.repeatCount,
        delayMode: asBinding.delayMode,
        defaultDelayMs: asBinding.defaultDelayMs,
        events: asBinding.events,
        updatedAt: typeof m.updatedAt === 'number' ? m.updatedAt : Date.now(),
      });
    }
  }

  return {
    format: 'niz-x87ec-profile',
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : '导入的配置方案',
    deviceModel: typeof obj.deviceModel === 'string' ? obj.deviceModel : 'X87EC(S)BLe',
    ...(typeof obj.firmwareVersion === 'string' ? { firmwareVersion: obj.firmwareVersion } : {}),
    keymap: { layer1, layer2 },
    ...(macros.length > 0 ? { macros } : {}),
  };
}

export function diffKeymaps(base: KeymapData, current: KeymapData): KeyDiffEntry[] {
  const diffs: KeyDiffEntry[] = [];
  for (const layer of [1, 2] as const) {
    const bLayer = layer === 1 ? base.layer1 : base.layer2;
    const cLayer = layer === 1 ? current.layer1 : current.layer2;
    for (let keyId = 1; keyId <= TOTAL_KEY_COUNT; keyId++) {
      const before = bLayer[keyId] ?? { type: 'none' };
      const after = cLayer[keyId] ?? { type: 'none' };
      if (!areBindingsEqual(before, after)) {
        diffs.push({
          layer,
          keyId,
          physicalLabel: KEY_BY_ID.get(keyId)?.defaultLabel ?? `#${keyId}`,
          before,
          after,
        });
      }
    }
  }
  return diffs;
}

export function hasFnKeyOnBaseLayer(keymap: KeymapData): boolean {
  for (let keyId = 1; keyId <= TOTAL_KEY_COUNT; keyId++) {
    const b = keymap.layer1[keyId];
    if (b?.type === 'single' && b.hwcode === 0x9c) return true;
  }
  return false;
}
