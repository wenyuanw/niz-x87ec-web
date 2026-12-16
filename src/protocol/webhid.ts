import {
  buildCommandReport,
  decodeKeymapPackets,
  decodePressCounters,
  encodeFullKeymapPackets,
  isCounterEofPacket,
  isKeymapEofPacket,
  NIZ_PRODUCT_IDS,
  NIZ_USAGE,
  NIZ_USAGE_PAGE,
  NIZ_VENDOR_ID,
  OPCODE,
  PACKET_SIZE,
  parseVersionReport,
} from './codec';
import type { DeviceVersionInfo, KeymapData, ProgressCallback, TransportInterface } from './types';

const HANDSHAKE_SETTLE_MS = 250;
const COMMAND_COOLDOWN_MS = 100;
const WRITE_START_DELAY_MS = 20;
const WRITE_PACKET_DELAY_MS = 5;
const WRITE_END_SETTLE_MS = 150;

export const NIZ_HID_FILTERS: HIDDeviceFilter[] = NIZ_PRODUCT_IDS.map((productId) => ({
  vendorId: NIZ_VENDOR_ID,
  productId,
  usagePage: NIZ_USAGE_PAGE,
  usage: NIZ_USAGE,
}));

export function isWebHidSupported(): boolean {
  return typeof navigator !== 'undefined' && 'hid' in navigator && typeof navigator.hid?.requestDevice === 'function';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class WebHidTransport implements TransportInterface {
  readonly kind = 'webhid' as const;

  private device: HIDDevice | null = null;
  private _versionInfo: DeviceVersionInfo | null = null;
  private rxQueue: Uint8Array[] = [];
  private waiters: Array<{
    resolve: (pkt: Uint8Array) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];
  private disconnectCallbacks = new Set<() => void>();
  private lockChain: Promise<unknown> = Promise.resolve();
  private lastCommandAt = 0;

  get isConnected(): boolean {
    return Boolean(this.device && this.device.opened);
  }

  get deviceName(): string {
    if (!this.device) return '未连接';
    return this.device.productName || this._versionInfo?.model || 'NiZ X87EC(S)BLe';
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

  private handleInputReport = (event: HIDInputReportEvent): void => {
    const view = event.data;
    const bytes = new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength));
    const waiter = this.waiters.shift();
    if (waiter) {
      clearTimeout(waiter.timer);
      waiter.resolve(bytes);
    } else {
      this.rxQueue.push(bytes);
    }
  };

  private handleHidDisconnect = (event: HIDConnectionEvent): void => {
    if (this.device && event.device === this.device) {
      this.cleanupDeviceState();
      for (const cb of this.disconnectCallbacks) cb();
    }
  };

  private cleanupDeviceState(): void {
    if (this.device) {
      try {
        this.device.removeEventListener('inputreport', this.handleInputReport);
      } catch {
        // ignore
      }
    }
    if (typeof navigator !== 'undefined' && navigator.hid) {
      try {
        navigator.hid.removeEventListener('disconnect', this.handleHidDisconnect);
      } catch {
        // ignore
      }
    }
    for (const w of this.waiters) {
      clearTimeout(w.timer);
      w.reject(new Error('键盘连接已断开'));
    }
    this.waiters = [];
    this.rxQueue = [];
    this.device = null;
    this._versionInfo = null;
  }

  private clearRxQueue(): void {
    this.rxQueue = [];
  }

  private nextPacket(timeoutMs = 3000): Promise<Uint8Array> {
    const buffered = this.rxQueue.shift();
    if (buffered) {
      return Promise.resolve(buffered);
    }
    return new Promise<Uint8Array>((resolve, reject) => {
      const entry = {
        resolve,
        reject,
        timer: setTimeout(() => {
          const idx = this.waiters.indexOf(entry);
          if (idx !== -1) this.waiters.splice(idx, 1);
          reject(new Error('等待键盘响应超时，请确认键盘处于 USB 有线连接状态'));
        }, timeoutMs),
      };
      this.waiters.push(entry);
    });
  }

  private async sendRaw(report64: Uint8Array): Promise<void> {
    if (!this.device || !this.device.opened) {
      throw new Error('键盘未连接');
    }
    if (report64.length !== PACKET_SIZE) {
      throw new Error(`HID 数据包长度必须为 ${PACKET_SIZE} 字节`);
    }
    await this.device.sendReport(0, report64 as Uint8Array<ArrayBuffer>);
  }

  private withLock<T>(task: () => Promise<T>): Promise<T> {
    const run = this.lockChain.then(async () => {
      const elapsed = Date.now() - this.lastCommandAt;
      if (this.lastCommandAt > 0 && elapsed < COMMAND_COOLDOWN_MS) {
        await sleep(COMMAND_COOLDOWN_MS - elapsed);
      }
      try {
        return await task();
      } finally {
        this.lastCommandAt = Date.now();
      }
    });
    this.lockChain = run.catch(() => undefined);
    return run;
  }

  async connect(): Promise<DeviceVersionInfo> {
    if (!isWebHidSupported()) {
      throw new Error('当前浏览器不支持 WebHID，请使用最新版 Chrome 或 Edge 浏览器');
    }

    const devices = await navigator.hid.requestDevice({ filters: NIZ_HID_FILTERS });
    if (devices.length === 0) {
      throw new Error('未选择任何设备');
    }

    const preferred =
      devices.find((d) =>
        d.collections.some((c) => c.usagePage === NIZ_USAGE_PAGE && c.usage === NIZ_USAGE),
      ) ?? devices[0];

    if (this.device) {
      await this.disconnect();
    }

    try {
      if (!preferred.opened) {
        await preferred.open();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        `无法打开键盘 HID 通道（请确认已关闭官方 X87EC.exe 或按键校验工具，且键盘已通过 USB 有线连接）：${msg}`,
      );
    }

    this.device = preferred;
    this.rxQueue = [];
    this.waiters = [];
    preferred.addEventListener('inputreport', this.handleInputReport);
    navigator.hid.addEventListener('disconnect', this.handleHidDisconnect);

    try {
      const info = await this.readVersion();
      await sleep(HANDSHAKE_SETTLE_MS);
      this._versionInfo = info;
      return info;
    } catch (err) {
      await this.disconnect();
      throw err;
    }
  }

  async disconnect(): Promise<void> {
    const dev = this.device;
    this.cleanupDeviceState();
    if (dev && dev.opened) {
      try {
        await dev.close();
      } catch {
        // ignore close errors
      }
    }
  }

  async readVersion(): Promise<DeviceVersionInfo> {
    return this.withLock(async () => {
      this.clearRxQueue();
      await this.sendRaw(buildCommandReport(OPCODE.READ_VERSION));
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        const pkt = await this.nextPacket(Math.max(200, deadline - Date.now()));
        if (pkt[1] === OPCODE.READ_VERSION) {
          const info = parseVersionReport(pkt);
          this._versionInfo = info;
          return info;
        }
      }
      throw new Error('读取固件版本超时');
    });
  }

  async readKeymap(onProgress?: ProgressCallback): Promise<KeymapData> {
    return this.withLock(async () => {
      this.clearRxQueue();
      await this.sendRaw(buildCommandReport(OPCODE.READ_KEYMAP));

      const packets: Uint8Array[] = [];
      let completedSlots = 0;
      const estimatedTotal = 174;
      onProgress?.(0, estimatedTotal, '正在从键盘读取配置...');

      while (packets.length < 1500) {
        const pkt = await this.nextPacket(3000);
        if (isKeymapEofPacket(pkt)) {
          onProgress?.(estimatedTotal, estimatedTotal, '读取完成');
          break;
        }
        packets.push(pkt);
        if (pkt[1] === OPCODE.KEY_DATA) {
          completedSlots = Math.min(estimatedTotal, packets.length);
          if (completedSlots % 6 === 0 || completedSlots === estimatedTotal) {
            onProgress?.(completedSlots, estimatedTotal, `正在读取 (${completedSlots}/${estimatedTotal})`);
          }
        }
      }

      if (packets.length === 0) {
        throw new Error('读取键盘配置未收到数据包，请重试');
      }

      return decodeKeymapPackets(packets);
    });
  }

  async writeKeymap(keymap: KeymapData, onProgress?: ProgressCallback): Promise<void> {
    return this.withLock(async () => {
      const packets = encodeFullKeymapPackets(keymap);
      const totalData = packets.length - 2;
      onProgress?.(0, totalData, '准备写入配置...');

      // 0xF1 Start packet
      await this.sendRaw(packets[0]);
      await sleep(WRITE_START_DELAY_MS);

      for (let i = 1; i < packets.length - 1; i++) {
        await this.sendRaw(packets[i]);
        await sleep(WRITE_PACKET_DELAY_MS);
        if (i % 6 === 0 || i === totalData) {
          onProgress?.(i, totalData, `正在写入 (${i}/${totalData})`);
        }
      }

      // 0xF6 End packet
      await this.sendRaw(packets[packets.length - 1]);
      await sleep(WRITE_END_SETTLE_MS);
      onProgress?.(totalData, totalData, '写入完成');
    });
  }

  async readCounters(): Promise<number[]> {
    return this.withLock(async () => {
      this.clearRxQueue();
      await this.sendRaw(buildCommandReport(OPCODE.READ_COUNTERS));

      const packets: Uint8Array[] = [];
      while (packets.length < 50) {
        const pkt = await this.nextPacket(3000);
        if (isCounterEofPacket(pkt)) {
          break;
        }
        packets.push(pkt);
      }

      if (packets.length === 0) {
        throw new Error('读取按键次数未收到数据包');
      }
      return decodePressCounters(packets);
    });
  }

  async calibrationInit(): Promise<void> {
    return this.withLock(async () => {
      this.clearRxQueue();
      await this.sendRaw(buildCommandReport(OPCODE.CALIB_INIT_REQ));
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        const pkt = await this.nextPacket(Math.max(500, deadline - Date.now()));
        if (pkt[1] === OPCODE.CALIB_INIT_ACK) {
          return;
        }
      }
      throw new Error('等待释放校验完成信号超时');
    });
  }

  async calibrationPress(): Promise<void> {
    return this.withLock(async () => {
      this.clearRxQueue();
      await this.sendRaw(buildCommandReport(OPCODE.CALIB_PRESS_REQ));
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        const pkt = await this.nextPacket(Math.max(500, deadline - Date.now()));
        if (pkt[1] === OPCODE.CALIB_PRESS_ACK) {
          return;
        }
      }
      throw new Error('等待按下校验完成信号超时');
    });
  }

  async setKeylock(enabled: boolean): Promise<void> {
    return this.withLock(async () => {
      await this.sendRaw(buildCommandReport(OPCODE.KEYLOCK, enabled ? 1 : 0));
    });
  }
}
