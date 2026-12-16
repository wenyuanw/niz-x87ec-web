import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Sliders, Unlock } from 'lucide-react';
import type { TransportInterface } from '../protocol/types';

interface CalibrationPanelProps {
  transport: TransportInterface | null;
  isConnected: boolean;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface LogEntry {
  time: string;
  text: string;
  status: 'info' | 'success' | 'error';
}

export const CalibrationPanel: React.FC<CalibrationPanelProps> = ({
  transport,
  isConnected,
  onNotify,
}) => {
  const [busy, setBusy] = useState<'none' | 'init' | 'press' | 'lock'>('none');
  const [keylockOn, setKeylockOn] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const appendLog = (text: string, status: LogEntry['status'] = 'info') => {
    setLogs((prev) => [
      { time: new Date().toLocaleTimeString(), text, status },
      ...prev.slice(0, 19),
    ]);
  };

  const handleToggleLock = async () => {
    if (!transport || !isConnected) return;
    setBusy('lock');
    try {
      const next = !keylockOn;
      await transport.setKeylock(next);
      setKeylockOn(next);
      const msg = next ? '已发送键盘锁定指令 (0xD9 0x01)，校准期间按下按键不会误输入字符' : '已解除键盘锁定 (0xD9 0x00)';
      appendLog(msg, 'success');
      onNotify(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      appendLog(msg, 'error');
      onNotify(msg, true);
    } finally {
      setBusy('none');
    }
  };

  const handleReleaseCalib = async () => {
    if (!transport || !isConnected) return;
    setBusy('init');
    appendLog('开始执行「释放校验 (0xDB)」：请保持所有按键处于完全松开状态...');
    try {
      await transport.calibrationInit();
      appendLog('释放校验成功完成 (收到 0xDA 确认)！全键盘基准电容已采集。', 'success');
      onNotify('释放校验完成！');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '释放校验失败';
      appendLog(msg, 'error');
      onNotify(msg, true);
    } finally {
      setBusy('none');
    }
  };

  const handlePressCalib = async () => {
    if (!transport || !isConnected) return;
    setBusy('press');
    appendLog('开始执行「按下校验 (0xDD)」：请按住目标按键不要松开，等待完成提示...');
    try {
      await transport.calibrationPress();
      appendLog('按下校验成功完成 (收到 0xDE 确认)！现在可以松开按键。', 'success');
      onNotify('按下校验完成！可以松开按键');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '按下校验失败';
      appendLog(msg, 'error');
      onNotify(msg, true);
    } finally {
      setBusy('none');
    }
  };

  return (
    <div className="space-y-4">
      {/* Safety Guidelines */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-100">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="space-y-1.5 leading-relaxed">
            <h3 className="text-sm font-semibold text-amber-200">静电容按键校验操作说明（对应官方校验工具 V1.0）</h3>
            <p>1. 仅在清理键盘、更换弹簧/胶碗，或发现个别按键不触发 / 自动连发时才需要执行校验；必须使用 <strong>有线 USB 模式</strong> 连接。</p>
            <p>2. <strong>步骤一（释放校验）</strong>：完全松开键盘，确保没有任何异物或手指压住键帽，点击「释放校验」，全键盘只需做一次即可。</p>
            <p>3. <strong>步骤二（按下校验）</strong>：用手按住需要校准的一个或多个按键到底不要松手，再点击「按下校验」，待提示完成后再松开。</p>
            <p>4. 建议在执行按下校验前先点击右侧开启「校准锁定」，防止按住按键时在电脑中乱输入字符或触发快捷键，完成后记得解锁。</p>
          </div>
        </div>
      </div>

      {/* Lock Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center gap-3">
          {keylockOn ? <Lock className="h-5 w-5 text-amber-400" /> : <Unlock className="h-5 w-5 text-slate-400" />}
          <div>
            <div className="text-sm font-semibold text-slate-100">校准防误触按键锁 (0xD9)</div>
            <div className="text-xs text-slate-400">
              开启后在系统侧屏蔽普通打字输入，方便安心按住按键执行按下校验
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={!isConnected || busy !== 'none'}
          onClick={handleToggleLock}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-40 ${
            keylockOn
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {keylockOn ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          {keylockOn ? '解除键盘锁定' : '开启按键锁定'}
        </button>
      </div>

      {/* Two calibration action cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div>
            <div className="mb-2 flex items-center gap-2 text-cyan-300">
              <Sliders className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Step 1 · Release Calibration</span>
            </div>
            <h4 className="text-base font-bold text-slate-100">释放校验（采集空载电容）</h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              请确保双手完全离开键盘，不要触碰任何按键。点击下方按钮后，固件将一次性采集全部 87 个按键的未按基准电容值。
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected || busy !== 'none'}
            onClick={handleReleaseCalib}
            className="mt-5 w-full rounded-lg bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'init' ? '正在采集释放基准电容...' : '执行释放校验 (0xDB)'}
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div>
            <div className="mb-2 flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Step 2 · Press Calibration</span>
            </div>
            <h4 className="text-base font-bold text-slate-100">按下校验（采集触底电容）</h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              请按住需要校准的按键并压到底不要松手，然后点击下方按钮（可用鼠标点击），待提示完成后即可松开按键；可分批对各按键依次校准。
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected || busy !== 'none'}
            onClick={handlePressCalib}
            className="mt-5 w-full rounded-lg bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'press' ? '正在采集按下触底电容...' : '执行按下校验 (0xDD)'}
          </button>
        </div>
      </div>

      {/* Log */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="mb-2 text-xs font-semibold text-slate-300">校准日志</h3>
        {logs.length === 0 ? (
          <div className="py-4 text-xs text-slate-500">尚未执行校准操作。</div>
        ) : (
          <div className="space-y-1.5 font-mono text-xs">
            {logs.map((l, i) => (
              <div
                key={i}
                className={
                  l.status === 'success'
                    ? 'text-emerald-300'
                    : l.status === 'error'
                      ? 'text-rose-300'
                      : 'text-slate-300'
                }
              >
                <span className="mr-2 text-slate-500">[{l.time}]</span>
                {l.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
