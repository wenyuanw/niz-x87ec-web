import { describe, expect, it } from 'vitest';
import { createDefaultX87Keymap } from '../hwcodes';
import { diffKeymaps, hasFnKeyOnBaseLayer, parseProfileFile, serializeProfileFile } from '../profiles';
import { MockHidTransport } from '../mockTransport';

describe('Profiles & Validation', () => {
  it('serializes, parses, and detects diffs accurately', () => {
    const base = createDefaultX87Keymap();
    const edited = createDefaultX87Keymap();
    edited.layer1[42] = { type: 'single', hwcode: 0x43 };
    edited.layer2[30] = { type: 'combo', hwcodes: [0x43, 0x3a] };

    const json = serializeProfileFile({
      name: 'Mac 编程配置',
      deviceModel: 'X87EC(S)BLe',
      firmwareVersion: 'V1.1.6',
      keymap: edited,
      macros: [
        {
          id: 'm1',
          name: '复制文本',
          mode: 'times',
          repeatCount: 1,
          delayMode: 'auto',
          defaultDelayMs: 20,
          events: [
            { hwcode: 0x43, delayMs: 0 },
            { hwcode: 0x3a, delayMs: 0 },
            { hwcode: 0x3a, delayMs: 0 },
            { hwcode: 0x43, delayMs: 0 },
          ],
          updatedAt: 1700000000000,
        },
      ],
    });

    const parsed = parseProfileFile(json);
    expect(parsed.name).toBe('Mac 编程配置');
    expect(parsed.macros).toHaveLength(1);
    const diffs = diffKeymaps(base, parsed.keymap);
    expect(diffs).toHaveLength(2);
    expect(diffs[0]).toMatchObject({ layer: 1, keyId: 42 });
    expect(diffs[1]).toMatchObject({ layer: 2, keyId: 30 });
  });

  it('rejects corrupt JSON and invalid formats', () => {
    expect(() => parseProfileFile('{not json')).toThrow();
    expect(() => parseProfileFile(JSON.stringify({ format: 'other', version: 1 }))).toThrow();
    expect(() =>
      parseProfileFile(
        JSON.stringify({
          format: 'niz-x87ec-profile',
          version: 1,
          keymap: { layer1: { 1: { type: 'single', hwcode: 999 } }, layer2: {} },
        }),
      ),
    ).toThrow();
  });

  it('checks whether Fn key still exists on Base layer', () => {
    const km = createDefaultX87Keymap();
    expect(hasFnKeyOnBaseLayer(km)).toBe(true);
    km.layer1[72] = { type: 'single', hwcode: 0x48 };
    expect(hasFnKeyOnBaseLayer(km)).toBe(false);
  });

  it('round-trips through MockHidTransport cleanly', async () => {
    const mock = new MockHidTransport();
    const ver = await mock.connect();
    expect(ver.model).toBe('X87EC(S)BLe');
    expect(ver.firmwareVersion).toBe('V1.1.6');

    const km = await mock.readKeymap();
    km.layer1[42] = { type: 'combo', hwcodes: [0x43, 0x37] };
    await mock.writeKeymap(km);

    const reread = await mock.readKeymap();
    expect(reread.layer1[42]).toEqual({ type: 'combo', hwcodes: [0x43, 0x37] });

    const counters = await mock.readCounters();
    expect(counters).toHaveLength(87);
    expect(counters[69]).toBeGreaterThan(0);
    await mock.disconnect();
  });
});
