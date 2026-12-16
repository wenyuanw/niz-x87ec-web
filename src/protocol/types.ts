export type LayerNumber = 1 | 2;

export type KeyCategory =
  | 'standard'
  | 'modifier'
  | 'navigation'
  | 'numpad'
  | 'multimedia'
  | 'mouse'
  | 'function'
  | 'power';

export interface HwCodeDef {
  hwcode: number;
  code: string;
  shortLabel: string;
  label: string;
  zhLabel: string;
  category: KeyCategory;
  domCode?: string;
  /** RGB-only codes decoded for compatibility but hidden in the non-RGB UI picker. */
  hiddenInPicker?: boolean;
}

export type MacroMode = 'times' | 'hold' | 'toggle';

export type MacroDelayMode = 'auto' | 'recorded';

export interface MacroEvent {
  hwcode: number;
  /** Delay in ms AFTER this event (0..60000). Last event's delay is ignored / 0. */
  delayMs: number;
}

export type KeyBinding =
  | { type: 'none' }
  | { type: 'single'; hwcode: number }
  | { type: 'combo'; hwcodes: number[] }
  | { type: 'continuous'; intervalMs: number; hwcodes: number[] }
  | {
      type: 'macro';
      mode: MacroMode;
      /** Valid 1..255 when mode === 'times'; 0 otherwise. */
      repeatCount: number;
      delayMode: MacroDelayMode;
      /** Uniform delay in ms when delayMode === 'auto' (0..60000). */
      defaultDelayMs: number;
      events: MacroEvent[];
      /** Optional UI label only; not stored in keyboard flash. */
      name?: string;
    };

export interface KeymapData {
  layer1: Record<number, KeyBinding>;
  layer2: Record<number, KeyBinding>;
}

export interface DeviceVersionInfo {
  raw: string;
  model: string;
  firmwareVersion: string;
  hardwareVersion: string;
}

export interface KeyGeometry {
  keyId: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  defaultLabel: string;
  subLabel?: string;
  defaultHwcode: number;
}

export interface SavedMacro {
  id: string;
  name: string;
  mode: MacroMode;
  repeatCount: number;
  delayMode: MacroDelayMode;
  defaultDelayMs: number;
  events: MacroEvent[];
  updatedAt: number;
}

export interface StoredProfile {
  id: string;
  name: string;
  updatedAt: number;
  keymap: KeymapData;
}

export interface ProfileFile {
  format: 'niz-x87ec-profile';
  version: 1;
  exportedAt: string;
  name: string;
  deviceModel: string;
  firmwareVersion?: string;
  keymap: KeymapData;
  macros?: SavedMacro[];
}

export type ProgressCallback = (completed: number, total: number, label?: string) => void;

export interface TransportInterface {
  readonly kind: 'webhid' | 'mock';
  readonly isConnected: boolean;
  readonly deviceName: string;
  readonly versionInfo: DeviceVersionInfo | null;
  onDisconnect(cb: () => void): () => void;
  connect(): Promise<DeviceVersionInfo>;
  disconnect(): Promise<void>;
  readVersion(): Promise<DeviceVersionInfo>;
  readKeymap(onProgress?: ProgressCallback): Promise<KeymapData>;
  writeKeymap(keymap: KeymapData, onProgress?: ProgressCallback): Promise<void>;
  readCounters(): Promise<number[]>;
  calibrationInit(): Promise<void>;
  calibrationPress(): Promise<void>;
  setKeylock(enabled: boolean): Promise<void>;
}
