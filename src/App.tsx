import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  DownloadCloud,
  FolderCog,
  Keyboard,
  Layers,
  Play,
  Plug,
  Sliders,
  Unplug,
  UploadCloud,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { CalibrationPanel } from './components/CalibrationPanel';
import { KeyboardView } from './components/KeyboardView';
import { KeyInspector } from './components/KeyInspector';
import { KeyTesterPanel } from './components/KeyTesterPanel';
import { MacroStudio } from './components/MacroStudio';
import { ProfilesPanel } from './components/ProfilesPanel';
import { StatsPanel } from './components/StatsPanel';
import {
  cloneBinding,
  cloneKeymap,
  createDefaultX87Keymap,
  getBindingShortLabel,
} from './protocol/hwcodes';
import { MockHidTransport } from './protocol/mockTransport';
import { diffKeymaps, hasFnKeyOnBaseLayer } from './protocol/profiles';
import type {
  DeviceVersionInfo,
  KeyBinding,
  KeymapData,
  LayerNumber,
  SavedMacro,
  StoredProfile,
  TransportInterface,
} from './protocol/types';
import { isWebHidSupported, WebHidTransport } from './protocol/webhid';

type AppTab = 'keymap' | 'macros' | 'profiles' | 'calibration' | 'tester' | 'stats';

const PROFILES_STORAGE_KEY = 'niz_x87ec_profiles_v1';
const MACROS_STORAGE_KEY = 'niz_x87ec_macros_v1';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const webHidSupported = useMemo(() => isWebHidSupported(), []);
  const factoryKeymap = useMemo(() => createDefaultX87Keymap(), []);

  const transportRef = useRef<TransportInterface | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionKind, setConnectionKind] = useState<'none' | 'webhid' | 'mock'>('none');
  const [versionInfo, setVersionInfo] = useState<DeviceVersionInfo | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('keymap');
  const [activeLayer, setActiveLayer] = useState<LayerNumber>(1);
  const [selectedKeyId, setSelectedKeyId] = useState<number | null>(1);

  const [editorKeymap, setEditorKeymap] = useState<KeymapData>(() => createDefaultX87Keymap());
  const [deviceBaseline, setDeviceBaseline] = useState<KeymapData | null>(null);
  const [counters, setCounters] = useState<number[] | null>(null);
  const [loadingCounters, setLoadingCounters] = useState(false);

  const [profiles, setProfiles] = useState<StoredProfile[]>(() => loadJsonStorage(PROFILES_STORAGE_KEY, []));
  const [macros, setMacros] = useState<SavedMacro[]>(() => loadJsonStorage(MACROS_STORAGE_KEY, []));
  const [activeMacroId, setActiveMacroId] = useState<string | null>(null);

  const [busyProgress, setBusyProgress] = useState<{ label: string; completed: number; total: number } | null>(null);
  const [confirmWriteOpen, setConfirmWriteOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (text: string, isError = false) => {
    setToast({ text, isError });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), isError ? 6000 : 3800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(macros));
    } catch {
      // ignore storage quota errors
    }
  }, [macros]);

  useEffect(() => {
    return () => {
      transportRef.current?.disconnect().catch(() => undefined);
    };
  }, []);

  const diffs = useMemo(() => {
    if (!deviceBaseline) return [];
    return diffKeymaps(deviceBaseline, editorKeymap);
  }, [deviceBaseline, editorKeymap]);

  const dirtyKeyIdsOnActiveLayer = useMemo(() => {
    const s = new Set<number>();
    for (const d of diffs) {
      if (d.layer === activeLayer) s.add(d.keyId);
    }
    return s;
  }, [diffs, activeLayer]);

  const connectWithTransport = async (transport: TransportInterface) => {
    if (transportRef.current) {
      await transportRef.current.disconnect().catch(() => undefined);
    }

    transportRef.current = transport;
    transport.onDisconnect(() => {
      setIsConnected(false);
      setConnectionKind('none');
      setVersionInfo(null);
      setBusyProgress(null);
      notify('键盘连接已断开', true);
    });

    try {
      setBusyProgress({ label: '正在握手并读取固件信息...', completed: 0, total: 1 });
      const ver = await transport.connect();
      setIsConnected(true);
      setConnectionKind(transport.kind);
      setVersionInfo(ver);

      const km = await transport.readKeymap((completed, total, label) => {
        setBusyProgress({ label: label || '正在读取按键配置...', completed, total });
      });
      setEditorKeymap(cloneKeymap(km));
      setDeviceBaseline(cloneKeymap(km));

      setBusyProgress({ label: '正在读取按键使用统计...', completed: 1, total: 1 });
      try {
        const cnts = await transport.readCounters();
        setCounters(cnts);
      } catch {
        // Non-fatal if counter read fails during initial connect
      }

      notify(`已连接 ${ver.model} (${ver.firmwareVersion}) 并同步当前按键配置`);
    } catch (err) {
      await transport.disconnect().catch(() => undefined);
      transportRef.current = null;
      setIsConnected(false);
      setConnectionKind('none');
      notify(err instanceof Error ? err.message : '连接失败', true);
    } finally {
      setBusyProgress(null);
    }
  };

  const handleDisconnect = async () => {
    if (transportRef.current) {
      await transportRef.current.disconnect().catch(() => undefined);
      transportRef.current = null;
    }
    setIsConnected(false);
    setConnectionKind('none');
    setVersionInfo(null);
    notify('已断开设备连接');
  };

  const handleReadFromDevice = async () => {
    const t = transportRef.current;
    if (!t || !t.isConnected) return;
    try {
      const km = await t.readKeymap((completed, total, label) => {
        setBusyProgress({ label: label || '正在读取配置...', completed, total });
      });
      setEditorKeymap(cloneKeymap(km));
      setDeviceBaseline(cloneKeymap(km));
      notify('已从键盘重新读取全部 87 键（顶层 + FN层）配置');
    } catch (err) {
      notify(err instanceof Error ? err.message : '读取失败', true);
    } finally {
      setBusyProgress(null);
    }
  };

  const executeWriteToDevice = async () => {
    setConfirmWriteOpen(false);
    const t = transportRef.current;
    if (!t || !t.isConnected) return;
    try {
      await t.writeKeymap(editorKeymap, (completed, total, label) => {
        setBusyProgress({ label: label || '正在写入键盘...', completed, total });
      });
      setDeviceBaseline(cloneKeymap(editorKeymap));
      notify('写入成功！自定义配置已保存到键盘板载存储（提示：按 Fn+Pause 亮起 M 灯即可启用自定义层）');
    } catch (err) {
      notify(err instanceof Error ? err.message : '写入失败', true);
    } finally {
      setBusyProgress(null);
    }
  };

  const handleRefreshCounters = async () => {
    const t = transportRef.current;
    if (!t || !t.isConnected) return;
    setLoadingCounters(true);
    try {
      const cnts = await t.readCounters();
      setCounters(cnts);
      notify('按键统计数据已更新');
    } catch (err) {
      notify(err instanceof Error ? err.message : '读取统计失败', true);
    } finally {
      setLoadingCounters(false);
    }
  };

  const updateSelectedKeyBinding = (binding: KeyBinding) => {
    if (selectedKeyId === null) return;
    setEditorKeymap((prev) => {
      const next = cloneKeymap(prev);
      if (activeLayer === 1) {
        next.layer1[selectedKeyId] = cloneBinding(binding);
      } else {
        next.layer2[selectedKeyId] = cloneBinding(binding);
      }
      return next;
    });
  };

  const handleSaveMacro = (saved: SavedMacro) => {
    setMacros((prev) => {
      const exists = prev.some((m) => m.id === saved.id);
      if (exists) return prev.map((m) => (m.id === saved.id ? saved : m));
      return [saved, ...prev];
    });
    notify(`宏「${saved.name}」已保存`);
  };

  const handleImportMacroFromKey = (macroBinding: Extract<KeyBinding, { type: 'macro' }>) => {
    const id = `macro_${Date.now()}`;
    const item: SavedMacro = {
      id,
      name: macroBinding.name || `按键#${selectedKeyId ?? ''} 宏`,
      mode: macroBinding.mode,
      repeatCount: macroBinding.repeatCount,
      delayMode: macroBinding.delayMode,
      defaultDelayMs: macroBinding.defaultDelayMs,
      events: macroBinding.events.map((e) => ({ ...e })),
      updatedAt: Date.now(),
    };
    setMacros((prev) => [item, ...prev]);
    setActiveMacroId(id);
    setActiveTab('macros');
    notify(`已导入「${item.name}」到宏编辑器`);
  };

  const activeLayerBindings = activeLayer === 1 ? editorKeymap.layer1 : editorKeymap.layer2;
  const currentSelectedBinding: KeyBinding =
    selectedKeyId !== null ? activeLayerBindings[selectedKeyId] ?? { type: 'none' } : { type: 'none' };
  const defaultSelectedBinding: KeyBinding =
    selectedKeyId !== null
      ? (activeLayer === 1 ? factoryKeymap.layer1[selectedKeyId] : factoryKeymap.layer2[selectedKeyId]) ?? {
          type: 'none',
        }
      : { type: 'none' };

  const writeDiffPreview = useMemo(
    () => diffKeymaps(deviceBaseline ?? factoryKeymap, editorKeymap),
    [deviceBaseline, factoryKeymap, editorKeymap],
  );
  const fnPresent = useMemo(() => hasFnKeyOnBaseLayer(editorKeymap), [editorKeymap]);

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'keymap', label: '按键映射', icon: <Keyboard className="h-4 w-4" /> },
    { id: 'macros', label: '宏编辑器', icon: <Play className="h-4 w-4" /> },
    { id: 'profiles', label: '配置与备份', icon: <FolderCog className="h-4 w-4" /> },
    { id: 'calibration', label: '电容校准', icon: <Wrench className="h-4 w-4" /> },
    { id: 'tester', label: '按键检测', icon: <Zap className="h-4 w-4" /> },
    { id: 'stats', label: '按键统计', icon: <BarChart3 className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Brand + Device Pill */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                  NiZ X87EC(S)Ble 驱动控制台
                </h1>
                <p className="text-[11px] text-slate-400">WebHID 跨平台免驱配置 · 纯净无光版</p>
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
                isConnected
                  ? connectionKind === 'mock'
                    ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected
                    ? connectionKind === 'mock'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400 animate-pulse'
                    : 'bg-slate-600'
                }`}
              />
              {isConnected && versionInfo
                ? `${versionInfo.model} · ${versionInfo.firmwareVersion}${
                    connectionKind === 'mock' ? ' (演示模式)' : ''
                  }`
                : '未连接键盘'}
            </div>
          </div>

          {/* Connection & Sync Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {!isConnected ? (
              <>
                <button
                  type="button"
                  disabled={!webHidSupported || Boolean(busyProgress)}
                  onClick={() => connectWithTransport(new WebHidTransport())}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plug className="h-3.5 w-3.5" /> 连接键盘 (USB WebHID)
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyProgress)}
                  onClick={() => connectWithTransport(new MockHidTransport())}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Activity className="h-3.5 w-3.5 text-amber-400" /> 演示模式试用
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={Boolean(busyProgress)}
                  onClick={handleReadFromDevice}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                >
                  <DownloadCloud className="h-3.5 w-3.5 text-cyan-400" /> 重新读取
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyProgress)}
                  onClick={() => setConfirmWriteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-40"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  写入键盘
                  {diffs.length > 0 && (
                    <span className="ml-0.5 rounded-full bg-slate-950/25 px-1.5 py-0.5 text-[10px]">
                      {diffs.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyProgress)}
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                  title="断开连接"
                >
                  <Unplug className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation + Layer Strip */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 px-4 py-2">
          <nav className="flex flex-wrap gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === item.id
                    ? 'bg-slate-800 text-cyan-300 shadow-inner border border-slate-700'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {(activeTab === 'keymap' || activeTab === 'macros') && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 p-1">
              <Layers className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => setActiveLayer(1)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  activeLayer === 1 ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Layer 1 · 顶层
              </button>
              <button
                type="button"
                onClick={() => setActiveLayer(2)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  activeLayer === 2 ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Layer 2 · FN 组合层
              </button>
            </div>
          )}
        </div>

        {/* Progress strip */}
        {busyProgress && (
          <div className="border-t border-cyan-500/30 bg-cyan-950/40 px-4 py-2">
            <div className="mx-auto flex max-w-7xl items-center gap-3 text-xs text-cyan-200">
              <span className="shrink-0 font-medium">{busyProgress.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{
                    width: `${
                      busyProgress.total > 0
                        ? Math.round((busyProgress.completed / busyProgress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span className="font-mono">
                {busyProgress.completed}/{busyProgress.total}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 space-y-5">
        {!webHidSupported && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
            检测到当前浏览器环境不支持 WebHID API。请使用桌面版 <strong>Chrome</strong> 或 <strong>Edge</strong> 打开本页面（本地 <code>localhost</code> 或 HTTPS 环境下可用），也可点击右上角「演示模式试用」预览界面功能。
          </div>
        )}

        {!isConnected && activeTab === 'keymap' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5 text-xs text-slate-400">
            <span>
              使用说明：请用 USB 数据线直连键盘（按 <strong className="text-slate-200">Fn + Ins</strong> 切到有线模式），关闭官方 <code className="text-slate-300">X87EC.exe</code> 后点击右上角「连接键盘」。
            </span>
            <span className="text-cyan-400/90">连接后读取的是当前键盘实时键位（按 Fn + Pause 可切换自定义模式 M 灯）</span>
          </div>
        )}

        {activeTab === 'keymap' && (
          <div className="space-y-4">
            <KeyboardView
              mode="keymap"
              activeLayer={activeLayer}
              layerBindings={activeLayerBindings}
              selectedKeyId={selectedKeyId}
              dirtyKeyIds={dirtyKeyIdsOnActiveLayer}
              onSelectKey={setSelectedKeyId}
            />
            <KeyInspector
              selectedKeyId={selectedKeyId}
              activeLayer={activeLayer}
              currentBinding={currentSelectedBinding}
              defaultBinding={defaultSelectedBinding}
              savedMacros={macros}
              onChangeBinding={updateSelectedKeyBinding}
              onImportMacroToLibrary={handleImportMacroFromKey}
              onOpenMacroStudio={(id) => {
                if (id) setActiveMacroId(id);
                setActiveTab('macros');
              }}
            />
          </div>
        )}

        {activeTab === 'macros' && (
          <MacroStudio
            macros={macros}
            activeMacroId={activeMacroId}
            selectedKeyId={selectedKeyId}
            activeLayer={activeLayer}
            onSelectMacroId={setActiveMacroId}
            onSaveMacro={handleSaveMacro}
            onDeleteMacro={(id) => {
              setMacros((prev) => prev.filter((m) => m.id !== id));
              if (activeMacroId === id) setActiveMacroId(null);
            }}
            onApplyToSelectedKey={(binding) => {
              updateSelectedKeyBinding(binding);
              setActiveTab('keymap');
              notify(`已将宏绑定到 #${selectedKeyId} (Layer ${activeLayer})，记得点击顶部“写入键盘”`);
            }}
          />
        )}

        {activeTab === 'profiles' && (
          <ProfilesPanel
            currentKeymap={editorKeymap}
            deviceBaselineKeymap={deviceBaseline}
            deviceModel={versionInfo?.model ?? 'X87EC(S)BLe'}
            firmwareVersion={versionInfo?.firmwareVersion}
            profiles={profiles}
            macros={macros}
            onSaveProfile={(name) => {
              const p: StoredProfile = {
                id: `prof_${Date.now()}`,
                name,
                updatedAt: Date.now(),
                keymap: cloneKeymap(editorKeymap),
              };
              setProfiles((prev) => [p, ...prev]);
              notify(`已保存配置方案「${name}」`);
            }}
            onLoadProfile={(km, importedMacros) => {
              setEditorKeymap(cloneKeymap(km));
              if (importedMacros && importedMacros.length > 0) {
                setMacros((prev) => {
                  const map = new Map(prev.map((m) => [m.id, m]));
                  for (const m of importedMacros) map.set(m.id, m);
                  return Array.from(map.values());
                });
              }
            }}
            onDeleteProfile={(id) => setProfiles((prev) => prev.filter((p) => p.id !== id))}
            onResetFactory={() => {
              setEditorKeymap(createDefaultX87Keymap());
              notify('已将编辑器恢复为 X87EC(S)BLe 出厂默认键位（点击“写入键盘”后才会覆盖硬件）');
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'calibration' && (
          <CalibrationPanel
            transport={transportRef.current}
            isConnected={isConnected}
            onNotify={notify}
          />
        )}

        {activeTab === 'tester' && <KeyTesterPanel />}

        {activeTab === 'stats' && (
          <StatsPanel
            counters={counters}
            versionInfo={versionInfo}
            isConnected={isConnected}
            loading={loadingCounters}
            onRefreshCounters={handleRefreshCounters}
          />
        )}
      </main>

      {/* Write Confirmation Modal */}
      {confirmWriteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100">确认将按键配置写入键盘板载存储？</h3>
              <button
                type="button"
                onClick={() => setConfirmWriteOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!fnPresent && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-rose-500/50 bg-rose-950/50 p-3 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <strong>高风险警告：</strong> 您的 Layer 1 顶层中当前不包含 <strong>FN</strong> 功能键！
                  写入后在自定义模式下可能无法使用 FN 组合功能（若需恢复，可长按四角键 <code>Esc + LCtrl + RCtrl + F12</code> 5 秒恢复出厂）。
                </div>
              </div>
            )}

            <p className="mb-3 text-xs text-slate-300">
              本次将把 Layer 1 与 Layer 2 共 174 个键槽完整写入键盘 Flash（预计耗时约 1.5 秒，写入期间请勿拔掉 USB 线）。
              当前共有 <strong>{writeDiffPreview.length}</strong> 处键位修改：
            </p>

            {writeDiffPreview.length > 0 && (
              <div className="mb-4 max-h-48 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-xs space-y-1">
                {writeDiffPreview.map((d) => (
                  <div key={`${d.layer}-${d.keyId}`} className="flex items-center justify-between px-1">
                    <span className="text-slate-400">
                      L{d.layer} #{d.keyId} ({d.physicalLabel})
                    </span>
                    <span>
                      <span className="text-slate-500">{getBindingShortLabel(d.before) || '空'}</span>
                      <span className="mx-1.5 text-slate-600">→</span>
                      <span className="font-semibold text-emerald-300">
                        {getBindingShortLabel(d.after) || '空'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmWriteOpen(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
              >
                取消
              </button>
              <button
                type="button"
                onClick={executeWriteToDevice}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                确认写入键盘
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs shadow-2xl ${
              toast.isError
                ? 'border-rose-500/50 bg-rose-950/95 text-rose-100'
                : 'border-emerald-500/50 bg-slate-900/95 text-emerald-100'
            }`}
          >
            {toast.isError ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span className="leading-relaxed">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
