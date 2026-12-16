import React from 'react';
import { getBindingBadgeType, getBindingShortLabel } from '../protocol/hwcodes';
import { FN_KEY_ID, KEY_LAYOUT, TOTAL_LAYOUT_UNITS_H, TOTAL_LAYOUT_UNITS_W } from '../protocol/layout';
import type { KeyBinding, LayerNumber } from '../protocol/types';

interface KeyboardViewProps {
  mode: 'keymap' | 'heatmap' | 'tester';
  activeLayer?: LayerNumber;
  layerBindings?: Record<number, KeyBinding>;
  counters?: number[];
  pressedKeyIds?: ReadonlySet<number>;
  testedKeyCounts?: ReadonlyMap<number, number>;
  capsLockOn?: boolean;
  scrollLockOn?: boolean;
  selectedKeyId?: number | null;
  dirtyKeyIds?: Set<number>;
  onSelectKey?: (keyId: number) => void;
}

const BADGE_STYLE_MAP: Record<string, string> = {
  none: 'bg-slate-900/60 border-slate-800/80 text-slate-500 hover:border-slate-600',
  standard: 'bg-slate-800/90 border-slate-700 text-slate-100 hover:border-cyan-500/60',
  modifier: 'bg-indigo-950/70 border-indigo-800/80 text-indigo-200 hover:border-indigo-400/80',
  navigation: 'bg-slate-800/90 border-slate-600/80 text-slate-200 hover:border-cyan-500/60',
  numpad: 'bg-slate-800/90 border-slate-600/80 text-slate-200 hover:border-cyan-500/60',
  multimedia: 'bg-sky-950/75 border-sky-700/70 text-sky-200 hover:border-sky-400',
  mouse: 'bg-teal-950/75 border-teal-700/70 text-teal-200 hover:border-teal-400',
  function: 'bg-cyan-950/80 border-cyan-700/80 text-cyan-200 hover:border-cyan-400',
  power: 'bg-orange-950/75 border-orange-700/70 text-orange-200 hover:border-orange-400',
  combo: 'bg-amber-950/75 border-amber-700/80 text-amber-200 hover:border-amber-400',
  continuous: 'bg-rose-950/75 border-rose-700/80 text-rose-200 hover:border-rose-400',
  macro: 'bg-violet-950/75 border-violet-700/80 text-violet-200 hover:border-violet-400',
};

function formatCompactCount(n: number): string {
  if (n >= 100000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function getHeatStyle(count: number, maxCount: number): React.CSSProperties {
  if (maxCount <= 0 || count <= 0) {
    return {
      backgroundColor: 'rgba(30, 41, 59, 0.7)',
      borderColor: 'rgba(51, 65, 85, 0.8)',
      color: 'rgb(148, 163, 184)',
    };
  }
  const ratio = Math.pow(count / maxCount, 0.55);
  // 0..1 gradient: slate/cyan -> amber -> rose
  if (ratio < 0.45) {
    const t = ratio / 0.45;
    return {
      backgroundColor: `rgba(8, ${Math.round(90 + t * 55)}, ${Math.round(130 + t * 60)}, ${0.45 + t * 0.35})`,
      borderColor: `rgba(34, 211, 238, ${0.35 + t * 0.45})`,
      color: '#ecfeff',
    };
  }
  if (ratio < 0.78) {
    const t = (ratio - 0.45) / 0.33;
    return {
      backgroundColor: `rgba(${Math.round(180 + t * 55)}, ${Math.round(130 - t * 40)}, 24, ${0.72 + t * 0.18})`,
      borderColor: 'rgba(251, 191, 36, 0.8)',
      color: '#fffbeb',
    };
  }
  const t = (ratio - 0.78) / 0.22;
  return {
    backgroundColor: `rgba(${Math.round(215 + t * 30)}, ${Math.round(65 - t * 30)}, ${Math.round(70 + t * 25)}, 0.9)`,
    borderColor: 'rgba(251, 113, 133, 0.95)',
    color: '#fff1f2',
  };
}

export const KeyboardView: React.FC<KeyboardViewProps> = ({
  mode,
  activeLayer = 1,
  layerBindings,
  counters,
  pressedKeyIds,
  testedKeyCounts,
  capsLockOn = false,
  scrollLockOn = false,
  selectedKeyId = null,
  dirtyKeyIds,
  onSelectKey,
}) => {
  const maxCount = counters ? Math.max(0, ...counters) : 0;

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="min-w-[780px] rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-4 shadow-2xl">
        {/* Top bezel indicators like physical X87 */}
        <div className="mb-3 flex items-center justify-between px-1 text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-wider text-slate-300">NiZ X87EC(S)BLe</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
              {mode === 'heatmap'
                ? '按键触发热力图'
                : mode === 'tester'
                  ? '实时按键检测模式'
                  : activeLayer === 1
                    ? 'Layer 1 · 顶层 (Program)'
                    : 'Layer 2 · FN 组合层'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-[10px] text-slate-500">
            <span className={`flex items-center gap-1.5 ${capsLockOn ? 'text-cyan-300 font-semibold' : ''}`}>
              <span
                className={`h-1.5 w-1.5 rounded-full transition ${
                  capsLockOn ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.95)]' : 'bg-slate-600'
                }`}
              />{' '}
              Caps
            </span>
            <span className={`flex items-center gap-1.5 ${scrollLockOn ? 'text-cyan-300 font-semibold' : ''}`}>
              <span
                className={`h-1.5 w-1.5 rounded-full transition ${
                  scrollLockOn ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.95)]' : 'bg-slate-600'
                }`}
              />{' '}
              ScrLk
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500/70" /> M 自定义模式灯
            </span>
          </div>
        </div>

        {/* Keyboard grid */}
        <div
          className="relative w-full select-none"
          style={{ aspectRatio: `${TOTAL_LAYOUT_UNITS_W} / ${TOTAL_LAYOUT_UNITS_H}` }}
        >
          {KEY_LAYOUT.map((keyGeo) => {
            const isSelected = selectedKeyId === keyGeo.keyId;
            const isDirty = dirtyKeyIds?.has(keyGeo.keyId) ?? false;
            const binding = layerBindings?.[keyGeo.keyId];
            const count = counters?.[keyGeo.keyId - 1] ?? 0;

            const isTester = mode === 'tester';
            const isFnKey = keyGeo.keyId === FN_KEY_ID;
            const isPressed = isTester && (pressedKeyIds?.has(keyGeo.keyId) ?? false);
            const testedCount = isTester ? (testedKeyCounts?.get(keyGeo.keyId) ?? 0) : 0;
            const isTested = isTester && testedCount > 0;

            const leftPct = (keyGeo.x / TOTAL_LAYOUT_UNITS_W) * 100;
            const topPct = (keyGeo.y / TOTAL_LAYOUT_UNITS_H) * 100;
            const widthPct = (keyGeo.w / TOTAL_LAYOUT_UNITS_W) * 100;
            const heightPct = (keyGeo.h / TOTAL_LAYOUT_UNITS_H) * 100;

            const badgeType = getBindingBadgeType(binding);
            const mainLabel =
              mode === 'heatmap' || isTester
                ? keyGeo.defaultLabel
                : binding && binding.type !== 'none'
                  ? getBindingShortLabel(binding)
                  : '—';

            const showSub =
              mode === 'heatmap'
                ? formatCompactCount(count)
                : isTester
                  ? isFnKey
                    ? '硬件键'
                    : testedCount > 0
                      ? `×${testedCount}`
                      : undefined
                  : activeLayer === 2
                    ? keyGeo.defaultLabel
                    : binding?.type === 'single' && binding.hwcode === keyGeo.defaultHwcode
                      ? keyGeo.subLabel
                      : `原:${keyGeo.defaultLabel}`;

            const styleObj: React.CSSProperties = {
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
            };

            const heatInline = mode === 'heatmap' ? getHeatStyle(count, maxCount) : undefined;

            const testerClass = isFnKey
              ? 'border-dashed border-slate-700 bg-slate-900/40 text-slate-500'
              : isPressed
                ? 'border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.85)] scale-[0.95] z-10'
                : isTested
                  ? 'border-emerald-500/75 bg-emerald-950/80 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.25)]'
                  : 'border-slate-800 bg-slate-900/75 text-slate-500';

            const visualClass = isTester
              ? testerClass
              : mode === 'keymap'
                ? BADGE_STYLE_MAP[badgeType] ?? BADGE_STYLE_MAP.standard
                : '';

            return (
              <div key={keyGeo.keyId} className="absolute p-[2.5px]" style={styleObj}>
                <button
                  type="button"
                  onClick={() => onSelectKey?.(keyGeo.keyId)}
                  style={heatInline}
                  title={`#${keyGeo.keyId} ${keyGeo.defaultLabel}${
                    mode === 'heatmap'
                      ? ` · 敲击 ${count.toLocaleString()} 次`
                      : isTester
                        ? isFnKey
                          ? ' · 键盘固件内部键'
                          : testedCount > 0
                            ? ` · 已触发 ${testedCount} 次`
                            : ' · 等待按下测试'
                        : ''
                  }`}
                  className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border px-1.5 py-1 text-left transition-all duration-75 shadow-[inset_0_-2px_0_rgba(0,0,0,0.35)] ${visualClass} ${
                    !isTester && isSelected
                      ? 'ring-2 ring-cyan-400 border-cyan-300 brightness-110 z-10 scale-[1.02]'
                      : !isTester
                        ? 'hover:brightness-110'
                        : 'cursor-default'
                  }`}
                >
                  <span
                    className={`block truncate font-semibold leading-tight ${
                      mainLabel.length > 6 ? 'text-[9px]' : mainLabel.length > 4 ? 'text-[10px]' : 'text-[11px]'
                    }`}
                  >
                    {mainLabel}
                  </span>

                  {showSub && (
                    <span
                      className={`block truncate text-[9px] leading-none ${
                        mode === 'heatmap' || isTester ? 'font-mono font-semibold opacity-95' : 'opacity-60'
                      }`}
                    >
                      {showSub}
                    </span>
                  )}

                  {isDirty && mode === 'keymap' && (
                    <span
                      className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
                      title="已修改（尚未写入键盘）"
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Legend bar */}
        {mode === 'keymap' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-slate-700" /> 普通键
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-amber-600/80" /> 组合键
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-rose-600/80" /> 模拟连击
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-violet-600/80" /> 宏命令
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-sky-600/80" /> 多媒体
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-teal-600/80" /> 鼠标模拟
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-cyan-600/80" /> NiZ 操控键
            </span>
            <span className="ml-auto flex items-center gap-1.5 text-amber-300/90">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> 未保存更改
            </span>
          </div>
        )}

        {mode === 'tester' && (
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded border border-slate-700 bg-slate-900" /> 未测试
            </span>
            <span className="flex items-center gap-1.5 text-cyan-300">
              <span className="h-2.5 w-2.5 rounded bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]" /> 当前按下（点亮）
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded border border-emerald-500/80 bg-emerald-950" /> 已通过检测
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2.5 w-2.5 rounded border border-dashed border-slate-600 bg-slate-900/40" /> Fn 内部键（不向系统发码）
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
