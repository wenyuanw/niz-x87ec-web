import React, { useEffect, useState } from 'react';
import {
  Check,
  Eraser,
  Keyboard,
  Layers,
  Mouse,
  Music,
  Play,
  Plus,
  Power,
  RotateCcw,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  DOM_CODE_TO_HWCODE,
  getBindingShortLabel,
  getHWCodesByCategory,
  getKeyDisplayName,
  getKeyShortLabel,
} from '../protocol/hwcodes';
import { KEY_BY_ID } from '../protocol/layout';
import type { HwCodeDef, KeyBinding, KeyCategory, LayerNumber, SavedMacro } from '../protocol/types';

type InspectorTab =
  | 'single'
  | 'combo'
  | 'continuous'
  | 'macro'
  | 'multimedia'
  | 'mouse'
  | 'function'
  | 'power';

interface KeyInspectorProps {
  selectedKeyId: number | null;
  activeLayer: LayerNumber;
  currentBinding: KeyBinding;
  defaultBinding: KeyBinding;
  savedMacros: SavedMacro[];
  onChangeBinding: (binding: KeyBinding) => void;
  onImportMacroToLibrary: (macro: Extract<KeyBinding, { type: 'macro' }>) => void;
  onOpenMacroStudio: (macroId?: string) => void;
}

const SINGLE_GROUPS: Array<{ title: string; cats: KeyCategory[] }> = [
  { title: '修饰与控制键', cats: ['modifier'] },
  { title: '功能 / 导航 / 方向', cats: ['navigation'] },
  { title: '常用字母 / 数字 / 符号', cats: ['standard'] },
  { title: '数字小键盘区', cats: ['numpad'] },
];

export const KeyInspector: React.FC<KeyInspectorProps> = ({
  selectedKeyId,
  activeLayer,
  currentBinding,
  defaultBinding,
  savedMacros,
  onChangeBinding,
  onImportMacroToLibrary,
  onOpenMacroStudio,
}) => {
  const [tab, setTab] = useState<InspectorTab>('single');
  const [captureSingle, setCaptureSingle] = useState(false);
  const [captureCombo, setCaptureCombo] = useState(false);
  const [comboDraft, setComboDraft] = useState<number[]>([]);
  const [contKeysDraft, setContKeysDraft] = useState<number[]>([]);
  const [contIntervalDraft, setContIntervalDraft] = useState<number>(30);
  const [searchQuery, setSearchQuery] = useState('');

  // Sync draft state when key or binding changes
  useEffect(() => {
    setCaptureSingle(false);
    setCaptureCombo(false);
    if (currentBinding.type === 'combo') {
      setTab('combo');
      setComboDraft(currentBinding.hwcodes);
    } else if (currentBinding.type === 'continuous') {
      setTab('continuous');
      setContKeysDraft(currentBinding.hwcodes);
      setContIntervalDraft(currentBinding.intervalMs);
    } else if (currentBinding.type === 'macro') {
      setTab('macro');
    } else if (currentBinding.type === 'single') {
      const cat =
        getHWCodesByCategory('multimedia').some((d) => d.hwcode === currentBinding.hwcode)
          ? 'multimedia'
          : getHWCodesByCategory('mouse').some((d) => d.hwcode === currentBinding.hwcode)
            ? 'mouse'
            : getHWCodesByCategory('function').some((d) => d.hwcode === currentBinding.hwcode)
              ? 'function'
              : getHWCodesByCategory('power').some((d) => d.hwcode === currentBinding.hwcode)
                ? 'power'
                : 'single';
      setTab(cat);
    } else {
      setComboDraft([]);
      setContKeysDraft([]);
      setContIntervalDraft(30);
    }
  }, [selectedKeyId, activeLayer]);

  // Global keyboard listener for single / combo capture
  useEffect(() => {
    if (!captureSingle && !captureCombo) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const hw = DOM_CODE_TO_HWCODE.get(e.code);
      if (!hw) return;

      if (captureSingle) {
        onChangeBinding({ type: 'single', hwcode: hw });
        setCaptureSingle(false);
      } else if (captureCombo) {
        setComboDraft((prev) => {
          if (prev.includes(hw) || prev.length >= 6) return prev;
          return [...prev, hw];
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [captureSingle, captureCombo, onChangeBinding]);

  if (selectedKeyId === null) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
        <Keyboard className="mb-3 h-10 w-10 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">请在上方键盘图中点击任意按键进行设置</p>
        <p className="mt-1 text-xs text-slate-500">支持修改顶层 (Layer 1) 与 FN 组合层 (Layer 2) 的全部 87 个键位</p>
      </div>
    );
  }

  const keyGeo = KEY_BY_ID.get(selectedKeyId);
  const currentSummary = getBindingShortLabel(currentBinding) || '未设置（空白）';

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode }> = [
    { id: 'single', label: '单键', icon: <Keyboard className="h-3.5 w-3.5" /> },
    { id: 'combo', label: '组合键', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'continuous', label: '模拟连击', icon: <Zap className="h-3.5 w-3.5" /> },
    { id: 'macro', label: '宏绑定', icon: <Play className="h-3.5 w-3.5" /> },
    { id: 'multimedia', label: '多媒体', icon: <Music className="h-3.5 w-3.5" /> },
    { id: 'mouse', label: '鼠标模拟', icon: <Mouse className="h-3.5 w-3.5" /> },
    { id: 'function', label: '操控键', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'power', label: '电源键', icon: <Power className="h-3.5 w-3.5" /> },
  ];

  const addComboKey = (hw: number) => {
    setComboDraft((prev) => (prev.includes(hw) || prev.length >= 6 ? prev : [...prev, hw]));
  };

  const toggleContKey = (hw: number) => {
    setContKeysDraft((prev) =>
      prev.includes(hw) ? prev.filter((x) => x !== hw) : prev.length < 6 ? [...prev, hw] : prev,
    );
  };

  const renderCategoryGrid = (items: HwCodeDef[], onPick: (hw: number) => void, activeList?: number[]) => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (i) =>
            i.shortLabel.toLowerCase().includes(q) ||
            i.zhLabel.toLowerCase().includes(q) ||
            i.label.toLowerCase().includes(q) ||
            i.code.toLowerCase().includes(q),
        )
      : items;

    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {filtered.map((item) => {
          const isActive = activeList
            ? activeList.includes(item.hwcode)
            : currentBinding.type === 'single' && currentBinding.hwcode === item.hwcode;
          return (
            <button
              key={item.hwcode}
              type="button"
              onClick={() => onPick(item.hwcode)}
              title={`${item.zhLabel} (HW: 0x${item.hwcode.toString(16).toUpperCase()})`}
              className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition ${
                isActive
                  ? 'border-cyan-400 bg-cyan-950/60 text-cyan-100'
                  : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
              }`}
            >
              <span className="w-full truncate text-xs font-semibold">{item.shortLabel}</span>
              <span className="mt-0.5 w-full truncate text-[10px] text-slate-400">{item.zhLabel}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-xl">
      {/* Header row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300 border border-cyan-500/30">
            #{selectedKeyId} · {keyGeo?.defaultLabel}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300">
            {activeLayer === 1 ? 'Layer 1 (顶层)' : 'Layer 2 (FN 层)'}
          </span>
          <span className="text-xs text-slate-400">
            当前绑定：<strong className="text-slate-100">{currentSummary}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeBinding({ type: 'none' })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-rose-500/60 hover:text-rose-200"
          >
            <Eraser className="h-3.5 w-3.5" /> 清空 (未设置)
          </button>
          <button
            type="button"
            onClick={() => onChangeBinding(defaultBinding)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-500/60 hover:text-cyan-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> 恢复出厂默认
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setCaptureSingle(false);
                setCaptureCombo(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                tab === t.id
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {(tab === 'single' || tab === 'multimedia' || tab === 'mouse' || tab === 'function') && (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索键名..."
            className="w-40 rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        )}
      </div>

      {/* Tab Body */}
      {tab === 'single' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <button
              type="button"
              onClick={() => setCaptureSingle((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                captureSingle
                  ? 'animate-pulse bg-cyan-500 text-slate-950'
                  : 'border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
              }`}
            >
              <Keyboard className="h-4 w-4" />
              {captureSingle ? '请按下目标按键 (ESC/任意键)...' : '按键捕获 (直接按键盘输入)'}
            </button>
            <span className="text-xs text-slate-400">
              或在下方列表中点击选择需要映射的键值（部分特殊键如 Fn/Win 建议从下方直接点选）。
            </span>
          </div>

          {SINGLE_GROUPS.map((grp) => {
            const list = grp.cats.flatMap((c) => getHWCodesByCategory(c));
            return (
              <div key={grp.title}>
                <h4 className="mb-2 text-xs font-semibold tracking-wide text-slate-400">{grp.title}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {list
                    .filter((item) => {
                      const q = searchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        item.shortLabel.toLowerCase().includes(q) ||
                        item.zhLabel.toLowerCase().includes(q) ||
                        item.code.toLowerCase().includes(q)
                      );
                    })
                    .map((item) => {
                      const isActive =
                        currentBinding.type === 'single' && currentBinding.hwcode === item.hwcode;
                      return (
                        <button
                          key={item.hwcode}
                          type="button"
                          onClick={() => onChangeBinding({ type: 'single', hwcode: item.hwcode })}
                          title={item.zhLabel}
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                            isActive
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
                          }`}
                        >
                          {item.shortLabel}
                        </button>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'combo' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                当前组合键序列 ({comboDraft.length}/6)：
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCaptureCombo((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    captureCombo
                      ? 'animate-pulse bg-amber-500 text-slate-950'
                      : 'border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  {captureCombo ? '录制中... 按下要加入的键 (点击停止)' : '键盘录制组合键'}
                </button>
                <button
                  type="button"
                  onClick={() => setComboDraft([])}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> 清空
                </button>
              </div>
            </div>

            <div className="flex min-h-[44px] flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2">
              {comboDraft.length === 0 ? (
                <span className="text-xs text-slate-500">尚未添加按键，最多可组合 6 个键（如 LCtrl + LShift + V）</span>
              ) : (
                comboDraft.map((hw, i) => (
                  <span
                    key={`${hw}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-200"
                  >
                    {getKeyShortLabel(hw)}
                    <button
                      type="button"
                      onClick={() => setComboDraft((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-amber-400/70 hover:text-rose-300"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[0x43, 0x37, 0x45, 0x44, 0x4a, 0x42, 0x47, 0x48].map((modHw) => (
                  <button
                    key={modHw}
                    type="button"
                    onClick={() => addComboKey(modHw)}
                    className="rounded border border-indigo-700/60 bg-indigo-950/50 px-2 py-1 text-xs text-indigo-200 hover:border-indigo-400"
                  >
                    + {getKeyShortLabel(modHw)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={comboDraft.length === 0}
                onClick={() =>
                  onChangeBinding(
                    comboDraft.length === 1
                      ? { type: 'single', hwcode: comboDraft[0] }
                      : { type: 'combo', hwcodes: comboDraft },
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" /> 应用组合键到 #{selectedKeyId}
              </button>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs text-slate-400">快速追加主键区按键：</p>
            <div className="flex flex-wrap gap-1.5">
              {[...getHWCodesByCategory('standard'), ...getHWCodesByCategory('navigation')].map((item) => (
                <button
                  key={item.hwcode}
                  type="button"
                  onClick={() => addComboKey(item.hwcode)}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-amber-500/60"
                >
                  {item.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'continuous' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p className="mb-3 text-xs text-slate-400">
              模拟击键（连击）：按住该键时，键盘将按设定间隔自动反复触发选中的 1~6 个按键。
            </p>

            <div className="mb-3 flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-slate-300">
                触发间隔 (ms)：
                <input
                  type="number"
                  min={1}
                  max={60000}
                  value={contIntervalDraft}
                  onChange={(e) => setContIntervalDraft(Math.max(1, Math.min(60000, Number(e.target.value) || 30)))}
                  className="ml-2 w-24 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-100 focus:border-rose-500 focus:outline-none"
                />
              </label>
              <div className="flex gap-1.5">
                {[10, 30, 50, 100, 200].map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => setContIntervalDraft(ms)}
                    className={`rounded px-2 py-1 text-xs ${
                      contIntervalDraft === ms
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {ms}ms
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3 flex min-h-[40px] flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2">
              {contKeysDraft.length === 0 ? (
                <span className="text-xs text-slate-500">请从下方点选 1~6 个需要连发的按键</span>
              ) : (
                contKeysDraft.map((hw) => (
                  <span
                    key={hw}
                    className="inline-flex items-center gap-1 rounded bg-rose-950/70 border border-rose-500/40 px-2.5 py-1 text-xs text-rose-200"
                  >
                    {getKeyDisplayName(hw)}
                    <button
                      type="button"
                      onClick={() => toggleContKey(hw)}
                      className="ml-1 text-rose-400 hover:text-white"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            <button
              type="button"
              disabled={contKeysDraft.length === 0}
              onClick={() =>
                onChangeBinding({
                  type: 'continuous',
                  intervalMs: contIntervalDraft,
                  hwcodes: contKeysDraft,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" /> 应用模拟连击到 #{selectedKeyId}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              ...getHWCodesByCategory('standard'),
              ...getHWCodesByCategory('mouse'),
              ...getHWCodesByCategory('navigation'),
            ].map((item) => {
              const selected = contKeysDraft.includes(item.hwcode);
              return (
                <button
                  key={item.hwcode}
                  type="button"
                  onClick={() => toggleContKey(item.hwcode)}
                  className={`rounded border px-2 py-1 text-xs transition ${
                    selected
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'macro' && (
        <div className="space-y-3">
          {currentBinding.type === 'macro' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-500/40 bg-violet-950/30 p-3">
              <div className="text-xs text-violet-200">
                当前键已绑定宏{currentBinding.name ? `「${currentBinding.name}」` : ''}（共 {currentBinding.events.length}{' '}
                个事件，模式：
                {currentBinding.mode === 'times'
                  ? `播放 ${currentBinding.repeatCount} 次`
                  : currentBinding.mode === 'hold'
                    ? '按下播放/释放停止'
                    : '按键开关'}
                ）
              </div>
              <button
                type="button"
                onClick={() => onImportMacroToLibrary(currentBinding)}
                className="inline-flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-500/20 px-2.5 py-1 text-xs font-medium text-violet-100 hover:bg-violet-500/30"
              >
                <Plus className="h-3.5 w-3.5" /> 导入到宏库并编辑
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">从本地宏库中选择并绑定到 #{selectedKeyId}：</span>
            <button
              type="button"
              onClick={() => onOpenMacroStudio()}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
            >
              <Plus className="h-3.5 w-3.5" /> 前往宏编辑器新建 / 修改
            </button>
          </div>

          {savedMacros.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              宏库暂无已保存的宏，请点击右上角「前往宏编辑器新建」。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {savedMacros.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChangeBinding({
                      type: 'macro',
                      mode: m.mode,
                      repeatCount: m.repeatCount,
                      delayMode: m.delayMode,
                      defaultDelayMs: m.defaultDelayMs,
                      events: m.events.map((e) => ({ ...e })),
                      name: m.name,
                    })
                  }
                  className="flex flex-col items-start rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-left transition hover:border-violet-400 hover:bg-violet-950/30"
                >
                  <span className="text-xs font-semibold text-violet-200">{m.name}</span>
                  <span className="mt-1 text-[11px] text-slate-400">
                    {m.events.length} 步 ·{' '}
                    {m.mode === 'times'
                      ? `${m.repeatCount}次`
                      : m.mode === 'hold'
                        ? '按住循环'
                        : '开关播放'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'multimedia' &&
        renderCategoryGrid(getHWCodesByCategory('multimedia'), (hw) =>
          onChangeBinding({ type: 'single', hwcode: hw }),
        )}

      {tab === 'mouse' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            提示：选择「左双击 (DBL1)」时将自动按固件协议写入双左键点击序列，无需手动配置。
          </p>
          {renderCategoryGrid(getHWCodesByCategory('mouse'), (hw) =>
            onChangeBinding({ type: 'single', hwcode: hw }),
          )}
        </div>
      )}

      {tab === 'function' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            包含 NiZ X87EC(S)BLe 专属控制功能（触发键程 2/2.5/3mm、蓝牙通道 1~5、有线/无线切换、Win/Mac 等）。已过滤 RGB 灯光键。
          </p>
          {renderCategoryGrid(getHWCodesByCategory('function'), (hw) =>
            onChangeBinding({ type: 'single', hwcode: hw }),
          )}
        </div>
      )}

      {tab === 'power' &&
        renderCategoryGrid(getHWCodesByCategory('power'), (hw) =>
          onChangeBinding({ type: 'single', hwcode: hw }),
        )}
    </div>
  );
};
