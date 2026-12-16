import { ArrowLeft, Cable, Cpu, Radio, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { DeviceStatus, DeviceType } from '../../core/Types';
import { RiderInputState } from '../../rider/RiderInputState';

interface DeviceConnectionPageProps {
  runtime: SimulatorRuntime;
  deviceType: DeviceType;
  deviceStatus: DeviceStatus;
  deviceError: string | null;
  serialSupported: boolean;
  wsUrl: string;
  rawInput: RiderInputState;
  onBack: () => void;
}

export function DeviceConnectionPage({
  runtime,
  deviceType,
  deviceStatus,
  deviceError,
  serialSupported,
  wsUrl,
  rawInput,
  onBack,
}: DeviceConnectionPageProps) {
  const [wsInputUrl, setWsInputUrl] = useState(wsUrl);

  const handleSelectDevice = async (type: DeviceType) => {
    await runtime.switchDevice(type, wsInputUrl);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-[#0a0f16]/45">
      <div className="flex min-h-full items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="w-full max-w-4xl rounded-xl border border-slate-500/40 bg-[#101722]/72 p-4 text-slate-100 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 sm:mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回主菜单</span>
            </button>
            <div>
              <h1 className="font-display text-lg font-bold sm:text-xl">硬件设备连接</h1>
              <p className="text-xs text-slate-400">
                所有输入源均通过统一 IRiderInputDevice 与 SensorProcessor 处理链路
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-300">
            状态：
            <span
              className={
                deviceStatus === 'connected'
                  ? 'font-medium text-emerald-400'
                  : deviceStatus === 'error'
                  ? 'font-medium text-rose-400'
                  : 'font-medium text-amber-300'
              }
            >
              {deviceStatus}
            </span>
          </div>
        </div>

        {deviceError && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-800/70 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{deviceError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 1. Mock Sensor Device */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-4 ${
              deviceType === 'mock'
                ? 'border-[#d99b52]/80 bg-[#161f2c]/65'
                : 'border-slate-600/40 bg-[#0c121a]/52'
            }`}
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <Cpu className="h-5 w-5 text-[#d99b52]" />
                {deviceType === 'mock' && deviceStatus === 'connected' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>
              <h2 className="font-display text-base font-semibold">Mock 仿真传感器</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                无实体机械马时使用滑块模拟左右缰绳拉力、马镫压力、腿部辅助与重心前倾，验证完整数据链路。
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleSelectDevice('mock')}
              className={`mt-5 w-full rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                deviceType === 'mock'
                  ? 'bg-[#d99b52]/92 text-[#0d1218] [text-shadow:none]'
                  : 'border border-slate-600/50 bg-slate-800/60 text-slate-100 hover:bg-slate-700/75'
              }`}
            >
              {deviceType === 'mock' ? '当前已启用' : '切换为仿真设备'}
            </button>
          </div>

          {/* 2. Web Serial Real Hardware */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-4 ${
              deviceType === 'webserial'
                ? 'border-[#d99b52]/80 bg-[#161f2c]/65'
                : 'border-slate-600/40 bg-[#0c121a]/52'
            }`}
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <Cable className="h-5 w-5 text-sky-400" />
                {deviceType === 'webserial' && deviceStatus === 'connected' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>
              <h2 className="font-display text-base font-semibold">Web Serial 实体传感器</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                通过 USB/串口直连实体机械马采集卡（115200 baud，JSON 或 CSV 行协议）。
              </p>
              <div className="mt-2.5 text-[11px] text-slate-300">
                浏览器支持：
                <span className={serialSupported ? 'text-emerald-300' : 'text-amber-300'}>
                  {serialSupported ? '支持 Web Serial' : '当前环境不支持'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSelectDevice('webserial')}
              className="mt-5 w-full rounded-lg border border-slate-600/50 bg-slate-800/60 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700/75 whitespace-nowrap"
            >
              请求串口授权连接
            </button>
          </div>

          {/* 3. WebSocket Bridge */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-4 ${
              deviceType === 'websocket'
                ? 'border-[#d99b52]/80 bg-[#161f2c]/65'
                : 'border-slate-600/40 bg-[#0c121a]/52'
            }`}
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <Radio className="h-5 w-5 text-emerald-400" />
                {deviceType === 'websocket' && deviceStatus === 'connected' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>
              <h2 className="font-display text-base font-semibold">WebSocket 远程桥接</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                连接本地 CAN/UDP 网关或机械马控制器推送的传感器 JSON 帧流。
              </p>
              <label htmlFor="ws-url-input" className="mt-3 block text-[11px] text-slate-400">
                服务地址
              </label>
              <input
                id="ws-url-input"
                type="text"
                value={wsInputUrl}
                onChange={(e) => setWsInputUrl(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#090d13] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-100 focus:border-[#d99b52] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleSelectDevice('websocket')}
              className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
            >
              连接 WebSocket
            </button>
          </div>
        </div>

        {/* Live Raw Sensor Stream Inspection */}
        <div className="mt-6 rounded-xl border border-slate-600/40 bg-[#0b1017]/52 p-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-slate-300">
            <span>当前设备原始传感器实时读数</span>
            <span className="font-mono-tabular">
              valid: {rawInput.isValid ? 'true' : 'false'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 md:grid-cols-7">
            {[
              ['左缰', rawInput.leftRein],
              ['右缰', rawInput.rightRein],
              ['左镫', rawInput.leftStirrup],
              ['右镫', rawInput.rightStirrup],
              ['左腿', rawInput.leftLeg],
              ['右腿', rawInput.rightLeg],
              ['前倾', rawInput.forwardLean],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-lg border border-slate-600/35 bg-[#111824]/55 p-2.5">
                <div className="text-[11px] text-slate-300">{label}</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-slate-100">
                  {Number(val).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
