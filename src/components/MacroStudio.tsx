import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDot,
  Keyboard,
  Mouse,
  Plus,
  Square,
  Trash2,
  Wand2,
} from 'lucide-react';
import { analyzeMacroSequence, MACRO_CHUNK_PAYLOAD_SIZE } from '../protocol/codec';
import {
  DOM_CODE_TO_HWCODE,
  getHWCodesByCategory,
  getKeyDisplayName,
  getKeyShortLabel,
  HWCODE_LIST,
} from '../protocol/hwcodes';
import { KEY_BY_ID } from '../protocol/layout';
import type { KeyBinding, LayerNumber, MacroDelayMode, MacroEvent, MacroMode, SavedMacro } from '../protocol/types';

interface MacroStudioProps {
  macros: SavedMacro[];
  activeMacroId: string | null;
  selectedKeyId: number | null;
  activeLayer: LayerNumber;
  onSelectMacroId: (id: string | null) => void;
  onSaveMacro: (macro: SavedMacro) => void;
  onDeleteMacro: (id: string) => void;
  onApplyToSelectedKey: (binding: KeyBinding) => void;
}

export const MacroStudio: React.FC<MacroStudioProps> = ({
  macros,
  activeMacroId,
  selectedKeyId,
  activeLayer,
  onSelectMacroId,
  onSaveMacro,
  onDeleteMacro,
  onApplyToSelectedKey,
}) => {
  const current = useMemo(
    () => macros.find((m) => m.id === activeMacroId) ?? macros[0] ?? null,
    [macros, activeMacroId],
  );

  const [name, setName] = useState('');
  const [mode, setMode] = useState<MacroMode>('times');
  const [repeatCount, setRepeatCount] = useState(1);
  const [delayMode, setDelayMode] = useState<MacroDelayMode>('recorded');
  const [defaultDelayMs, setDefaultDelayMs] = useState(30);
  const [events, setEvents] = useState<MacroEvent[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const lastRecordTimeRef = useRef<number | null>(null);

  const [insertHw, setInsertHw] = useState<number>(0x2b); // 'A'
  const [insertMode, setInsertMode] = useState<'pair' | 'single'>('pair');

  useEffect(() => {
    setIsRecording(false);
    lastRecordTimeRef.current = null;
    if (current) {
      setName(current.name);
      setMode(current.mode);
      setRepeatCount(current.repeatCount || 1);
      setDelayMode(current.delayMode);
      setDefaultDelayMs(current.defaultDelayMs);
      setEvents(current.events.map((e) => ({ ...e })));
    } else {
      setName('新宏命令');
      setMode('times');
      setRepeatCount(1);
      setDelayMode('recorded');
      setDefaultDelayMs(30);
      setEvents([]);
    }
  }, [current?.id]);

  // Keyboard macro live recording
  useEffect(() => {
    if (!isRecording) return;

    const pushRecordedEvent = (code: string, isDown: boolean) => {
      const hw = DOM_CODE_TO_HWCODE.get(code);
      if (!hw) return;

      const now = performance.now();
      const prevTime = lastRecordTimeRef.current;
      const delta = prevTime === null ? 0 : Math.min(60000, Math.max(0, Math.round(now - prevTime)));
      lastRecordTimeRef.current = now;

      setEvents((prev) => {
        const next = prev.map((e) => ({ ...e }));
        // Firmware uses toggle order (Down then Up); ignore stray keyup if not currently held
        const analysis = analyzeMacroSequence(next);
        const isHeld = next.filter((e) => e.hwcode === hw).length % 2 === 1;
        if (isDown && isHeld) return prev;
        if (!isDown && !isHeld && analysis.steps.length >= 0) return prev;

        if (next.length > 0) {
          next[next.length - 1].delayMs = delta;
        }
        next.push({ hwcode: hw, delayMs: 0 });
        return next;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      pushRecordedEvent(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      pushRecordedEvent(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [isRecording]);

  const analysis = useMemo(() => analyzeMacroSequence(events), [events]);

  const payloadBytes = delayMode === 'recorded' ? events.length * 4 : events.length;
  const chunkCount = payloadBytes === 0 ? 0 : Math.ceil(payloadBytes / MACRO_CHUNK_PAYLOAD_SIZE);

  const handleCreateNew = () => {
    const id = `macro_${Date.now()}`;
    const fresh: SavedMacro = {
      id,
      name: `宏命令 ${macros.length + 1}`,
      mode: 'times',
      repeatCount: 1,
      delayMode: 'recorded',
      defaultDelayMs: 30,
      events: [],
      updatedAt: Date.now(),
    };
    onSaveMacro(fresh);
    onSelectMacroId(id);
  };

  const buildCurrentMacroObject = (): SavedMacro => ({
    id: current?.id ?? `macro_${Date.now()}`,
    name: name.trim() || '未命名宏',
    mode,
    repeatCount: mode === 'times' ? Math.max(1, Math.min(255, repeatCount)) : 0,
    delayMode,
    defaultDelayMs: Math.max(0, Math.min(60000, defaultDelayMs)),
    events: events.map((e, i) => ({
      hwcode: e.hwcode,
      delayMs: i < events.length - 1 ? Math.max(0, Math.min(60000, e.delayMs)) : 0,
    })),
    updatedAt: Date.now(),
  });

  const handleSave = () => {
    const saved = buildCurrentMacroObject();
    onSaveMacro(saved);
    onSelectMacroId(saved.id);
  };

  const handleApply = () => {
    const saved = buildCurrentMacroObject();
    onSaveMacro(saved);
    onSelectMacroId(saved.id);
    onApplyToSelectedKey({
      type: 'macro',
      mode: saved.mode,
      repeatCount: saved.repeatCount,
      delayMode: saved.delayMode,
      defaultDelayMs: saved.defaultDelayMs,
      events: saved.events,
      name: saved.name,
    });
  };

  const handleInsertStep = () => {
    const isWheel = insertHw === 0x85 || insertHw === 0x86;
    setEvents((prev) => {
      const next = prev.map((e) => ({ ...e }));
      if (next.length > 0 && next[next.length - 1].delayMs === 0) {
        next[next.length - 1].delayMs = 20;
      }
      if (insertMode === 'pair' && !isWheel) {
        next.push({ hwcode: insertHw, delayMs: 20 });
        next.push({ hwcode: insertHw, delayMs: 0 });
      } else {
        next.push({ hwcode: insertHw, delayMs: 0 });
      }
      return next;
    });
  };

  const handleAutoCloseUnreleased = () => {
    if (analysis.unreleasedHwcodes.length === 0) return;
    setEvents((prev) => {
      const next = prev.map((e) => ({ ...e }));
      for (const hw of [...analysis.unreleasedHwcodes].reverse()) {
        if (next.length > 0 && next[next.length - 1].delayMs === 0) {
          next[next.length - 1].delayMs = 15;
        }
        next.push({ hwcode: hw, delayMs: 0 });
      }
      return next;
    });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= events.length) return;
    setEvents((prev) => {
      const next = prev.map((e) => ({ ...e }));
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      next[next.length - 1].delayMs = 0;
      return next;
    });
  };

  const insertableKeys = useMemo(
    () => HWCODE_LIST.filter((d) => !d.hiddenInPicker && d.hwcode !== 0xc7),
    [],
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Saved Macro Library */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">宏定义库 ({macros.length})</h3>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1 rounded-lg bg-violet-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-400"
          >
            <Plus className="h-3.5 w-3.5" /> 新建宏
          </button>
        </div>

        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {macros.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              暂无已保存的宏，点击「新建宏」开始录制或手动编排动作。
            </div>
          ) : (
            macros.map((m) => {
              const active = current?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => onSelectMacroId(m.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 transition ${
                    active
                      ? 'border-violet-400 bg-violet-950/40'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">{m.name}</div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {m.events.length} 个动作 ·{' '}
                      {m.mode === 'times' ? `次数 ${m.repeatCount}` : m.mode === 'hold' ? '按住触发' : '开关切换'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteMacro(m.id);
                    }}
                    title="删除此宏"
                    className="ml-2 rounded p-1.5 text-slate-500 hover:bg-rose-950/60 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Macro Editor */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-8">
        <div className="mb-4 grid grid-cols-1 gap-3 border-b border-slate-800 pb-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">宏名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs text-slate-400">播放方式</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as MacroMode)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="times">次数播放 (Times Play)</option>
                <option value="hold">按下播放，释放停止</option>
                <option value="toggle">按键开/关播放 (再按停止)</option>
              </select>
            </div>
            {mode === 'times' && (
              <div className="w-24">
                <label className="mb-1 block text-xs text-slate-400">重复次数</label>
                <input
                  type="number"
                  min={1}
                  max={255}
                  value={repeatCount}
                  onChange={(e) => setRepeatCount(Math.max(1, Math.min(255, Number(e.target.value) || 1)))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <input
                type="radio"
                name="delayMode"
                checked={delayMode === 'recorded'}
                onChange={() => setDelayMode('recorded')}
                className="accent-violet-500"
              />
              记录每步延时
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <input
                type="radio"
                name="delayMode"
                checked={delayMode === 'auto'}
                onChange={() => setDelayMode('auto')}
                className="accent-violet-500"
              />
              固定自动延时 (ms):
            </label>
            {delayMode === 'auto' && (
              <input
                type="number"
                min={0}
                max={60000}
                value={defaultDelayMs}
                onChange={(e) => setDefaultDelayMs(Math.max(0, Math.min(60000, Number(e.target.value) || 0)))}
                className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                lastRecordTimeRef.current = null;
                setIsRecording((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                isRecording
                  ? 'animate-pulse bg-rose-500 text-white'
                  : 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
              }`}
            >
              {isRecording ? <Square className="h-3.5 w-3.5" /> : <CircleDot className="h-3.5 w-3.5" />}
              {isRecording ? '停止录制' : '开始录制键盘'}
            </button>
            <button
              type="button"
              onClick={() => setEvents([])}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-300 hover:text-rose-300"
            >
              清空序列
            </button>
          </div>
        </div>

        {/* Manual insertion toolbar */}
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Keyboard className="h-3.5 w-3.5" /> 插入按键 / <Mouse className="h-3.5 w-3.5" /> 鼠标动作：
          </span>
          <select
            value={insertHw}
            onChange={(e) => setInsertHw(Number(e.target.value))}
            className="max-w-[200px] rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            {insertableKeys.map((k) => (
              <option key={k.hwcode} value={k.hwcode}>
                {k.shortLabel} ({k.zhLabel})
              </option>
            ))}
          </select>
          <select
            value={insertMode}
            onChange={(e) => setInsertMode(e.target.value as 'pair' | 'single')}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            <option value="pair">完整点击 (按下+释放)</option>
            <option value="single">单步触发 (自动切换按/放)</option>
          </select>
          <button
            type="button"
            onClick={handleInsertStep}
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-xs font-medium text-cyan-300 hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" /> 插入
          </button>

          <div className="ml-auto flex gap-1.5">
            {getHWCodesByCategory('mouse')
              .filter((m) => [0x82, 0x83, 0x85, 0x86].includes(m.hwcode))
              .map((m) => (
                <button
                  key={m.hwcode}
                  type="button"
                  onClick={() => {
                    setEvents((prev) => {
                      const next = prev.map((e) => ({ ...e }));
                      if (next.length > 0 && next[next.length - 1].delayMs === 0) {
                        next[next.length - 1].delayMs = 20;
                      }
                      if (m.hwcode === 0x85 || m.hwcode === 0x86) {
                        next.push({ hwcode: m.hwcode, delayMs: 0 });
                      } else {
                        next.push({ hwcode: m.hwcode, delayMs: 20 });
                        next.push({ hwcode: m.hwcode, delayMs: 0 });
                      }
                      return next;
                    });
                  }}
                  className="rounded border border-teal-800/70 bg-teal-950/50 px-2 py-1 text-[11px] text-teal-200 hover:border-teal-500"
                >
                  +{m.shortLabel}
                </button>
              ))}
          </div>
        </div>

        {/* Balance check */}
        {!analysis.isBalanced && events.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              注意：以下按键处于“按下未释放”状态，可能导致卡键：
              <strong>{analysis.unreleasedHwcodes.map(getKeyShortLabel).join(', ')}</strong>
            </span>
            <button
              type="button"
              onClick={handleAutoCloseUnreleased}
              className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              <Wand2 className="h-3.5 w-3.5" /> 一键补全释放
            </button>
          </div>
        )}

        {/* Steps Timeline */}
        <div className="mb-4 max-h-[300px] overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/50 p-2">
          {events.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              {isRecording
                ? '正在监听您的键盘输入... 每次按下和松开都会被精确记录下来'
                : '宏序列为空。点击右上角「开始录制键盘」或使用上方插入栏添加动作。'}
            </div>
          ) : (
            <div className="space-y-1.5">
              {analysis.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 font-mono text-[11px] text-slate-500">#{idx + 1}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        step.action === 'down'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : step.action === 'up'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-teal-500/20 text-teal-300'
                      }`}
                    >
                      {step.action === 'down' ? '按下 ↓' : step.action === 'up' ? '释放 ↑' : '脉冲 •'}
                    </span>
                    <span className="font-medium text-slate-100">{getKeyDisplayName(step.hwcode)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {delayMode === 'recorded' && idx < events.length - 1 && (
                      <label className="flex items-center gap-1 text-[11px] text-slate-400">
                        延时
                        <input
                          type="number"
                          min={0}
                          max={60000}
                          value={step.delayMs}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(60000, Number(e.target.value) || 0));
                            setEvents((prev) =>
                              prev.map((ev, i) => (i === idx ? { ...ev, delayMs: val } : ev)),
                            );
                          }}
                          className="w-16 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-right text-xs text-amber-200"
                        />
                        ms
                      </label>
                    )}

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                      title="上移"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === events.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                      title="下移"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEvents((prev) => {
                          const next = prev.filter((_, i) => i !== idx);
                          if (next.length > 0) next[next.length - 1].delayMs = 0;
                          return next;
                        })
                      }
                      className="rounded p-1 text-slate-400 hover:bg-rose-950/60 hover:text-rose-300"
                      title="删除此步"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>共 {events.length} 步</span>
            <span>协议负载 {payloadBytes} 字节</span>
            <span>占用 {chunkCount} 个 HID 分包</span>
            {analysis.isBalanced && events.length > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> 按键配对完整
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              保存到宏库
            </button>
            <button
              type="button"
              disabled={selectedKeyId === null || events.length === 0}
              onClick={handleApply}
              className="rounded-lg bg-violet-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {selectedKeyId
                ? `应用到按键 #${selectedKeyId} (${KEY_BY_ID.get(selectedKeyId)?.defaultLabel}) · Layer ${activeLayer}`
                : '请先在按键映射页选择一个键位'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
