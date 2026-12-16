import React, { useMemo, useState } from 'react';
import { BarChart3, Cpu, RefreshCw } from 'lucide-react';
import { KEY_BY_ID, KEY_LAYOUT } from '../protocol/layout';
import type { DeviceVersionInfo } from '../protocol/types';
import { KeyboardView } from './KeyboardView';

interface StatsPanelProps {
  counters: number[] | null;
  versionInfo: DeviceVersionInfo | null;
  isConnected: boolean;
  loading: boolean;
  onRefreshCounters: () => void;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
  counters,
  versionInfo,
  isConnected,
  loading,
  onRefreshCounters,
}) => {
  const [selectedKeyId, setSelectedKeyId] = useState<number | null>(70); // Space by default

  const stats = useMemo(() => {
    if (!counters || counters.length === 0) {
      return { total: 0, maxCount: 0, ranked: [] as Array<{ keyId: number; label: string; count: number }> };
    }
    const items = KEY_LAYOUT.map((k) => ({
      keyId: k.keyId,
      label: k.defaultLabel,
      count: counters[k.keyId - 1] ?? 0,
    }));
    const total = items.reduce((sum, it) => sum + it.count, 0);
    const ranked = [...items].sort((a, b) => b.count - a.count);
    return { total, maxCount: ranked[0]?.count ?? 0, ranked };
  }, [counters]);

  const selectedGeo = selectedKeyId ? KEY_BY_ID.get(selectedKeyId) : null;
  const selectedCount = selectedKeyId && counters ? counters[selectedKeyId - 1] ?? 0 : 0;

  return (
    <div className="space-y-4">
      {/* Device Info + KPI cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Cpu className="h-4 w-4 text-cyan-400" /> 键盘型号与固件
          </div>
          <div className="mt-1.5 text-sm font-bold text-slate-100">
            {versionInfo ? `${versionInfo.model} · ${versionInfo.firmwareVersion}` : '未连接设备'}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
            {versionInfo ? `硬件版本 ${versionInfo.hardwareVersion}` : '请通过 WebHID 或演示模式连接'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <BarChart3 className="h-4 w-4 text-amber-400" /> 全盘累计总敲击
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-amber-300">
            {stats.total.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">来自键盘主控板载 Flash 计数</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="text-xs text-slate-400">使用最多按键</div>
          <div className="mt-1.5 text-sm font-bold text-rose-300">
            {stats.ranked[0] ? `${stats.ranked[0].label} (#${stats.ranked[0].keyId})` : '—'}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-300">
            {stats.ranked[0] ? `${stats.ranked[0].count.toLocaleString()} 次` : '—'}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div>
            <div className="text-xs text-slate-400">当前选中按键统计</div>
            <div className="mt-1 text-sm font-bold text-cyan-200">
              {selectedGeo ? `${selectedGeo.defaultLabel} (#${selectedGeo.keyId}): ${selectedCount.toLocaleString()} 次` : '点击热力图按键'}
            </div>
          </div>
          <button
            type="button"
            disabled={!isConnected || loading}
            onClick={onRefreshCounters}
            className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? '正在读取...' : '刷新敲击计数 (0xE3)'}
          </button>
        </div>
      </div>

      {/* Heatmap */}
      <KeyboardView
        mode="heatmap"
        counters={counters ?? undefined}
        selectedKeyId={selectedKeyId}
        onSelectKey={setSelectedKeyId}
      />

      {/* Top 20 Ranking */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-100">按键使用频率排行榜 (Top 20)</h3>
        {!counters ? (
          <div className="py-6 text-center text-xs text-slate-500">暂无计数数据，连接键盘后将自动读取或点击上方「刷新敲击计数」。</div>
        ) : (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {stats.ranked.slice(0, 20).map((item, idx) => {
              const pct = stats.maxCount > 0 ? Math.max(2, Math.round((item.count / stats.maxCount) * 100)) : 0;
              return (
                <button
                  key={item.keyId}
                  type="button"
                  onClick={() => setSelectedKeyId(item.keyId)}
                  className={`flex items-center gap-3 rounded-lg border p-2 text-left transition ${
                    selectedKeyId === item.keyId
                      ? 'border-cyan-500/70 bg-cyan-950/30'
                      : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700'
                  }`}
                >
                  <span className="w-6 text-center font-mono text-xs text-slate-500">#{idx + 1}</span>
                  <span className="w-20 truncate text-xs font-semibold text-slate-200">{item.label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-amber-400 to-rose-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-20 text-right font-mono text-xs text-slate-300">
                    {item.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
