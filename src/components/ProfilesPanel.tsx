import React, { useMemo, useRef, useState } from 'react';
import { Download, FileJson, FolderPlus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { getBindingShortLabel } from '../protocol/hwcodes';
import { diffKeymaps, parseProfileFile, serializeProfileFile } from '../protocol/profiles';
import type { KeymapData, ProfileFile, SavedMacro, StoredProfile } from '../protocol/types';

interface ProfilesPanelProps {
  currentKeymap: KeymapData;
  deviceBaselineKeymap: KeymapData | null;
  deviceModel: string;
  firmwareVersion?: string;
  profiles: StoredProfile[];
  macros: SavedMacro[];
  onSaveProfile: (name: string) => void;
  onLoadProfile: (keymap: KeymapData, macros?: SavedMacro[]) => void;
  onDeleteProfile: (id: string) => void;
  onResetFactory: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ProfilesPanel: React.FC<ProfilesPanelProps> = ({
  currentKeymap,
  deviceBaselineKeymap,
  deviceModel,
  firmwareVersion,
  profiles,
  macros,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onResetFactory,
  onNotify,
}) => {
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const diffs = useMemo(() => {
    if (!deviceBaselineKeymap) return [];
    return diffKeymaps(deviceBaselineKeymap, currentKeymap);
  }, [deviceBaselineKeymap, currentKeymap]);

  const handleExport = (nameOverride?: string, kmOverride?: KeymapData) => {
    const profileName = nameOverride || `NiZ-${deviceModel}-${new Date().toISOString().slice(0, 10)}`;
    const content = serializeProfileFile({
      name: profileName,
      deviceModel,
      firmwareVersion,
      keymap: kmOverride ?? currentKeymap,
      macros,
    });
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profileName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5._-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`已导出配置文件：${a.download}`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: ProfileFile = parseProfileFile(text);
      onLoadProfile(parsed.keymap, parsed.macros);
      onNotify(
        `已导入配置「${parsed.name}」到编辑器（${parsed.macros ? `含 ${parsed.macros.length} 个宏，` : ''}点击顶部“写入键盘”即可刷入）`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入失败', true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Saved Browser Presets */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-100">本地配置方案（浏览器存储）</h3>

          <div className="mb-4 flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="输入方案名称，例如：日常办公 / Mac 开发..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = newName.trim();
                if (!trimmed) {
                  onNotify('请输入配置方案名称', true);
                  return;
                }
                onSaveProfile(trimmed);
                setNewName('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <FolderPlus className="h-3.5 w-3.5" /> 保存当前配置
            </button>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {profiles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                暂无保存的配置方案。点击上方保存按钮可随时切换多套按键布局。
              </div>
            ) : (
              profiles.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">{p.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      保存时间：{new Date(p.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProfile(p.keymap);
                        onNotify(`已加载方案「${p.name}」到编辑器`);
                      }}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
                    >
                      加载
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport(p.name, p.keymap)}
                      className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:text-white"
                      title="导出 JSON"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(p.id)}
                      className="rounded border border-slate-800 bg-slate-900 p-1 text-slate-500 hover:text-rose-300"
                      title="删除方案"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* JSON Import / Export & Factory Reset */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-6">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-100">文件备份与恢复 (JSON)</h3>
            <p className="mb-4 text-xs text-slate-400">
              将完整的 87 键顶层/FN层映射与宏定义导出为标准 `.json` 文件，方便长期备份、版本管理或在其他电脑的 Chrome/Edge 中直接恢复。
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleExport()}
                className="flex items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                <Download className="h-4 w-4" /> 导出当前编辑器配置 (.json)
              </button>

              {deviceBaselineKeymap && (
                <button
                  type="button"
                  onClick={() => handleExport(`${deviceModel}-硬件原配置备份`, deviceBaselineKeymap)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <FileJson className="h-4 w-4" /> 备份刚从键盘读取的原配置
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-3 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 sm:col-span-2"
              >
                <Upload className="h-4 w-4" /> 从 JSON 文件导入配置与宏...
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/60 p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">将编辑器重置为 X87EC(S)BLe 出厂默认键位（不直接写入键盘）：</span>
            <button
              type="button"
              onClick={onResetFactory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 恢复出厂键位到编辑器
            </button>
          </div>
        </div>
      </div>

      {/* Diff Table vs Keyboard Baseline */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            待写入更改预览 ({diffs.length} 处变更)
          </h3>
          {!deviceBaselineKeymap && (
            <span className="text-xs text-slate-500">提示：连接键盘并读取配置后，此处将显示精确的键位变更对比</span>
          )}
        </div>

        {deviceBaselineKeymap && diffs.length === 0 ? (
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 py-6 text-center text-xs text-slate-400">
            当前编辑器配置与键盘中读取的基准配置完全一致，无需写入。
          </div>
        ) : diffs.length > 0 ? (
          <div className="max-h-[260px] overflow-y-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-950 text-slate-400">
                <tr>
                  <th className="px-3 py-2">层</th>
                  <th className="px-3 py-2">物理键位</th>
                  <th className="px-3 py-2">键盘当前配置</th>
                  <th className="px-3 py-2">即将写入配置</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-900/40">
                {diffs.map((d) => (
                  <tr key={`${d.layer}-${d.keyId}`}>
                    <td className="px-3 py-2 text-slate-300">
                      {d.layer === 1 ? 'Layer 1 (顶层)' : 'Layer 2 (FN)'}
                    </td>
                    <td className="px-3 py-2 font-mono text-cyan-300">
                      #{d.keyId} {d.physicalLabel}
                    </td>
                    <td className="px-3 py-2 text-slate-400">
                      {getBindingShortLabel(d.before) || '未设置'}
                    </td>
                    <td className="px-3 py-2 font-semibold text-amber-300">
                      {getBindingShortLabel(d.after) || '未设置'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
};
