import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Keyboard, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import { DOM_CODE_TO_HWCODE, getKeyShortLabel } from '../protocol/hwcodes';
import { DOM_CODE_TO_KEY_ID, KEY_BY_ID, TESTABLE_KEY_COUNT } from '../protocol/layout';
import { KeyboardView } from './KeyboardView';

interface TestedEvent {
  id: number;
  code: string;
  key: string;
  keyId: number | null;
  label: string;
  sinceLastReleaseMs: number | null;
  possibleChatter: boolean;
}

const CHATTER_THRESHOLD_MS = 45;
const MAX_RECENT_EVENTS = 24;

export const KeyTesterPanel: React.FC = () => {
  const [pressedKeyIds, setPressedKeyIds] = useState<Set<number>>(() => new Set());
  const [testedKeyCounts, setTestedKeyCounts] = useState<Map<number, number>>(() => new Map());
  const [peakSimultaneous, setPeakSimultaneous] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [chatterCount, setChatterCount] = useState(0);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [scrollLockOn, setScrollLockOn] = useState(false);
  const [interceptShortcuts, setInterceptShortcuts] = useState(true);
  const [recentEvents, setRecentEvents] = useState<TestedEvent[]>([]);

  const pressedRef = useRef<Set<number>>(new Set());
  const pressedCodesRef = useRef<Set<string>>(new Set());
  const lastUpAtRef = useRef<Map<string, number>>(new Map());
  const flashTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const nextEventIdRef = useRef(1);

  const resolveDisplayLabel = useCallback((code: string, keyId: number | undefined, keyVal: string): string => {
    if (keyId !== undefined) {
      return KEY_BY_ID.get(keyId)?.defaultLabel ?? code;
    }
    const hw = DOM_CODE_TO_HWCODE.get(code);
    if (hw !== undefined) {
      return getKeyShortLabel(hw);
    }
    return keyVal === ' ' ? 'Space' : keyVal || code;
  }, []);

  const clearFlashTimers = useCallback(() => {
    for (const t of flashTimersRef.current.values()) clearTimeout(t);
    flashTimersRef.current.clear();
  }, []);

  const handleReset = () => {
    clearFlashTimers();
    pressedRef.current = new Set();
    pressedCodesRef.current = new Set();
    lastUpAtRef.current.clear();
    setPressedKeyIds(new Set());
    setTestedKeyCounts(new Map());
    setPeakSimultaneous(0);
    setTotalKeystrokes(0);
    setChatterCount(0);
    setRecentEvents([]);
  };

  useEffect(() => {
    const syncLockIndicators = (e: KeyboardEvent) => {
      try {
        setCapsLockOn(e.getModifierState('CapsLock'));
        setScrollLockOn(e.getModifierState('ScrollLock'));
      } catch {
        // ignore if unsupported
      }
    };

    const recordKeyTrigger = (e: KeyboardEvent) => {
      const code = e.code || e.key;
      const keyId = DOM_CODE_TO_KEY_ID.get(code);
      const label = resolveDisplayLabel(code, keyId, e.key);
      const now = performance.now();
      const prevUp = lastUpAtRef.current.get(code);
      const deltaMs = prevUp !== undefined ? Math.round(now - prevUp) : null;
      const possibleChatter = deltaMs !== null && deltaMs >= 0 && deltaMs < CHATTER_THRESHOLD_MS;

      if (keyId !== undefined) {
        const nextPressed = new Set(pressedRef.current);
        nextPressed.add(keyId);
        pressedRef.current = nextPressed;
        setPressedKeyIds(nextPressed);
        setPeakSimultaneous((prev) => Math.max(prev, nextPressed.size));

        setTestedKeyCounts((prev) => {
          const next = new Map(prev);
          next.set(keyId, (next.get(keyId) ?? 0) + 1);
          return next;
        });
      }

      setTotalKeystrokes((n) => n + 1);
      if (possibleChatter) setChatterCount((c) => c + 1);

      const ev: TestedEvent = {
        id: nextEventIdRef.current++,
        code,
        key: e.key === ' ' ? 'Space' : e.key,
        keyId: keyId ?? null,
        label,
        sinceLastReleaseMs: deltaMs,
        possibleChatter,
      };
      setRecentEvents((prev) => [ev, ...prev.slice(0, MAX_RECENT_EVENTS - 1)]);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (interceptShortcuts) {
        e.preventDefault();
        e.stopPropagation();
      }
      syncLockIndicators(e);

      const code = e.code || e.key;
      if (e.repeat || pressedCodesRef.current.has(code)) {
        return;
      }
      pressedCodesRef.current.add(code);
      recordKeyTrigger(e);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (interceptShortcuts) {
        e.preventDefault();
        e.stopPropagation();
      }
      syncLockIndicators(e);

      const code = e.code || e.key;
      const keyId = DOM_CODE_TO_KEY_ID.get(code);
      const wasDown = pressedCodesRef.current.has(code);
      pressedCodesRef.current.delete(code);

      // Windows swallows PrintScreen keydown and only dispatches keyup
      if (!wasDown && code === 'PrintScreen' && keyId !== undefined) {
        recordKeyTrigger(e);
        const oldTimer = flashTimersRef.current.get(keyId);
        if (oldTimer) clearTimeout(oldTimer);
        flashTimersRef.current.set(
          keyId,
          setTimeout(() => {
            flashTimersRef.current.delete(keyId);
            const nextPressed = new Set(pressedRef.current);
            nextPressed.delete(keyId);
            pressedRef.current = nextPressed;
            setPressedKeyIds(nextPressed);
          }, 180),
        );
        lastUpAtRef.current.set(code, performance.now());
        return;
      }

      lastUpAtRef.current.set(code, performance.now());
      if (keyId !== undefined && pressedRef.current.has(keyId)) {
        const nextPressed = new Set(pressedRef.current);
        nextPressed.delete(keyId);
        pressedRef.current = nextPressed;
        setPressedKeyIds(nextPressed);
      }
    };

    const onBlur = () => {
      clearFlashTimers();
      pressedRef.current = new Set();
      pressedCodesRef.current = new Set();
      setPressedKeyIds(new Set());
    };

    const onContextMenu = (e: MouseEvent) => {
      if (interceptShortcuts) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('contextmenu', onContextMenu, true);

    return () => {
      clearFlashTimers();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [interceptShortcuts, clearFlashTimers, resolveDisplayLabel]);

  const testedCount = testedKeyCounts.size;
  const progressPct = Math.round((testedCount / TESTABLE_KEY_COUNT) * 100);
  const latestEvent = recentEvents[0] ?? null;

  return (
    <div className="space-y-4">
      {/* Top KPI & Control Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Progress */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> 检测覆盖进度
            </span>
            <span className="font-mono text-emerald-300">{progressPct}%</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-xl font-bold text-slate-100">
              {testedCount} / {TESTABLE_KEY_COUNT}
            </span>
            <span className="text-[11px] text-slate-500">键（总触发 {totalKeystrokes} 次）</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Rollover / NKRO */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Zap className="h-4 w-4 text-cyan-400" /> 多键无冲 (NKRO)
          </div>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="font-mono text-xl font-bold text-cyan-300">
              当前 {pressedKeyIds.size} 键
            </span>
            <span className="font-mono text-xs text-slate-400">峰值 {peakSimultaneous} 键同时</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[11px]">
            {chatterCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" /> 检测到 {chatterCount} 次连触 (&lt;{CHATTER_THRESHOLD_MS}ms)
              </span>
            ) : (
              <span className="text-slate-500">未发现极短连触双击抖动</span>
            )}
          </div>
        </div>

        {/* Latest Event */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Keyboard className="h-4 w-4 text-sky-400" /> 最近触发按键
          </div>
          {latestEvent ? (
            <>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-sm font-bold text-cyan-200">
                  {latestEvent.label}
                </span>
                <span className="truncate font-mono text-xs text-slate-300">{latestEvent.code}</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500">
                key: <code className="text-slate-300">{latestEvent.key}</code>
                {latestEvent.sinceLastReleaseMs !== null && (
                  <span className={latestEvent.possibleChatter ? 'ml-2 text-amber-300 font-semibold' : 'ml-2'}>
                    间隔 {latestEvent.sinceLastReleaseMs}ms
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="mt-2 text-xs text-slate-500">请直接敲击键盘上的任意按键...</div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-200">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> 拦截浏览器快捷键
            </span>
            <input
              type="checkbox"
              checked={interceptShortcuts}
              onChange={(e) => setInterceptShortcuts(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>
          <button
            type="button"
            onClick={handleReset}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-500/60 hover:text-cyan-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> 清空并重新检测
          </button>
        </div>
      </div>

      {/* Live Visual 87-Key Board */}
      <KeyboardView
        mode="tester"
        pressedKeyIds={pressedKeyIds}
        testedKeyCounts={testedKeyCounts}
        capsLockOn={capsLockOn}
        scrollLockOn={scrollLockOn}
      />

      {/* Recent Keystrokes History */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200">最近按键记录（最新在最前，最多保留 {MAX_RECENT_EVENTS} 条）</h3>
          {testedCount === TESTABLE_KEY_COUNT && (
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              全部 86 个系统按键均已点亮通过！
            </span>
          )}
        </div>

        {recentEvents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 py-5 text-center text-xs text-slate-500">
            等待输入中——无论当前处于有线模式还是蓝牙模式，直接敲击键盘即可实时点亮对应键位。
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {recentEvents.map((ev) => (
              <div
                key={ev.id}
                title={`${ev.code} (key: ${ev.key})${
                  ev.sinceLastReleaseMs !== null ? ` · 距上次松开 ${ev.sinceLastReleaseMs}ms` : ''
                }`}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                  ev.possibleChatter
                    ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                    : 'border-slate-700 bg-slate-950/80 text-slate-200'
                }`}
              >
                <span className="font-semibold">{ev.label}</span>
                <span className="font-mono text-[10px] text-slate-500">{ev.code}</span>
                {ev.possibleChatter && (
                  <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-300">
                    {ev.sinceLastReleaseMs}ms
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tips note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/40 px-4 py-3 text-xs text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <div className="space-y-1 leading-relaxed">
          <p>
            • <strong>关于 Fn 键与改键映射</strong>：<code>Fn</code> 键由键盘主控内部处理切换层，不会单独向操作系统发送键值，因此按 <code>Fn</code> 不会直接点亮；若键盘当前处于自定义模式（M 灯亮），按任意键会点亮该键<strong>实际输出的系统键值</strong>。
          </p>
          <p>
            • <strong>系统保留快捷键说明</strong>：<code>Win + L</code>（锁屏）或部分操作系统底层热键会由 Windows 直接接管，可能无法被网页捕获。
          </p>
        </div>
      </div>
    </div>
  );
};
