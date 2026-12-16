import { decodeKeymapPackets, encodeFullKeymapPackets, parseVersionReport } from './codec';
import { createDefaultX87Keymap } from './hwcodes';
import { TOTAL_KEY_COUNT } from './layout';
import type { DeviceVersionInfo, KeymapData, ProgressCallback, TransportInterface } from './types';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildDemoCounters(): number[] {
  const counts = new Array<number>(TOTAL_KEY_COUNT).fill(1800);
  const hotKeys: Record<number, number> = {
    70: 816429, // Space
    27: 791932, // BackSpace
    36: 539861, // U
    67: 499748, // LCtrl
    43: 481634, // A
    69: 467149, // LAlt
    61: 395808, // N
    44: 389244, // S
    31: 388364, // E
    58: 386984, // C
    35: 298218, // T
    48: 289243, // H
    54: 265100, // Enter
    29: 192300, // Q
    30: 215400, // W
    45: 241000, // D
    55: 184200, // LShift
    1: 42150,   // Esc
    72: 19840,  // Fn
  };
  for (const [idStr, val] of Object.entries(hotKeys)) {
    counts[Number(idStr) - 1] = val;
  }
  return counts;
}

/**
 * In-memory simulated NiZ X87EC(S)BLe device for offline testing & UI preview.
 * Routes keymap writes/reads through the real binary codec to catch protocol issues.
 */
export class MockHidTransport implements TransportInterface {
  readonly kind = 'mock' as const;
  private connected = false;
  private _versionInfo: DeviceVersionInfo | null = null;
  private storedKeymap: KeymapData = createDefaultX87Keymap();
  private counters: number[] = buildDemoCounters();
  private disconnectCallbacks = new Set<() => void>();

  get isConnected(): boolean {
    return this.connected;
  }

  get deviceName(): string {
    return this.connected ? 'NiZ X87EC(S)BLe (演示模拟设备)' : '未连接';
  }

  get versionInfo(): DeviceVersionInfo | null {
    return this._versionInfo;
  }

  onDisconnect(cb: () => void): () => void {
    this.disconnectCallbacks.add(cb);
    return () => {
      this.disconnectCallbacks.delete(cb);
    };
  }

  async connect(): Promise<DeviceVersionInfo> {
    await sleep(120);
    this.connected = true;
    return this.readVersion();
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this._versionInfo = null;
    for (const cb of this.disconnectCallbacks) cb();
  }

  async readVersion(): Promise<DeviceVersionInfo> {
    if (!this.connected) throw new Error('模拟设备未连接');
    const pkt = new Uint8Array(64);
    pkt[0] = 0x00;
    pkt[1] = 0xf9;
    const text = 'X87EC(S)BLe;V1.1.6;V1.0;';
    for (let i = 0; i < text.length; i++) pkt[2 + i] = text.charCodeAt(i);
    this._versionInfo = parseVersionReport(pkt);
    return this._versionInfo;
  }

  async readKeymap(onProgress?: ProgressCallback): Promise<KeymapData> {
    if (!this.connected) throw new Error('模拟设备未连接');
    const packets = encodeFullKeymapPackets(this.storedKeymap).slice(1); // strip 0xF1 start
    onProgress?.(0, packets.length - 1, '正在从模拟键盘读取...');
    await sleep(150);
    onProgress?.(packets.length - 1, packets.length - 1, '读取完成');
    return decodeKeymapPackets(packets);
  }

  async writeKeymap(keymap: KeymapData, onProgress?: ProgressCallback): Promise<void> {
    if (!this.connected) throw new Error('模拟设备未连接');
    const packets = encodeFullKeymapPackets(keymap);
    const total = packets.length - 2;
    onProgress?.(0, total, '正在写入模拟键盘...');
    await sleep(200);
    onProgress?.(total, total, '写入完成');
    // Round-trip through decoder so storedKeymap reflects true flash serialization
    this.storedKeymap = decodeKeymapPackets(packets.slice(1));
  }

  async readCounters(): Promise<number[]> {
    if (!this.connected) throw new Error('模拟设备未连接');
    await sleep(100);
    return [...this.counters];
  }

  async calibrationInit(): Promise<void> {
    if (!this.connected) throw new Error('模拟设备未连接');
    await sleep(450);
  }

  async calibrationPress(): Promise<void> {
    if (!this.connected) throw new Error('模拟设备未连接');
    await sleep(450);
  }

  async setKeylock(_enabled: boolean): Promise<void> {
    if (!this.connected) throw new Error('模拟设备未连接');
    await sleep(50);
  }
}
