import { ShieldAlert, X } from 'lucide-react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { HorseMotionCommand, SimulatorStatus } from '../../simulator/IHorseSimulatorDevice';

interface SimulatorMonitorModalProps {
  runtime: SimulatorRuntime;
  status: SimulatorStatus;
  command: HorseMotionCommand | null;
  onClose: () => void;
}

export function SimulatorMonitorModal({
  runtime,
  status,
  command,
  onClose,
}: SimulatorMonitorModalProps) {
  const isSafeStopped = status === 'safe_stopped';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="机械模拟马运动指令监控"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-slate-700/80 bg-[#101620] p-4 text-slate-100 shadow-2xl sm:p-5">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold">机械模拟马接口监控</h2>
            <p className="text-xs text-slate-400">
              IHorseSimulatorDevice · 由 HorseMotionState 实时映射的执行器安全指令
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭监控面板"
            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-lg border border-slate-800 bg-[#0b1017] px-3.5 py-2.5 text-xs">
          <div>
            <span className="text-slate-400">执行器控制器状态：</span>
            <span className="font-mono-tabular font-medium text-slate-100">{status}</span>
          </div>
          <div className="font-mono-tabular text-slate-400">
            指令计数：{runtime.horseController.simulatorDevice.getCommandCount()}
          </div>
        </div>

        {command ? (
          <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">垂向起伏 Heave</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-[#d99b52]">
                {command.heaveMm.toFixed(1)} mm
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">俯仰角 Pitch</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-slate-100">
                {command.pitchDeg.toFixed(2)}°
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">侧倾角 Roll</div>
              <div className="mt-1 font-mono-tabular text-base font-semibold text-slate-100">
                {command.rollDeg.toFixed(2)}°
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">纵向加速度 Surge</div>
              <div className="mt-1 font-mono-tabular text-sm font-medium text-slate-200">
                {command.surgeAccelMps2.toFixed(2)} m/s²
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">偏航角速度 Yaw</div>
              <div className="mt-1 font-mono-tabular text-sm font-medium text-slate-200">
                {command.yawRateDegPerSec.toFixed(1)}°/s
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-3">
              <div className="text-slate-400">步频 Gait Freq</div>
              <div className="mt-1 font-mono-tabular text-sm font-medium text-slate-200">
                {command.gaitFrequencyHz.toFixed(2)} Hz
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-4 text-center text-xs text-slate-400">
            进入训练状态后将实时输出机械平台运动指令。
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-3">
          {isSafeStopped ? (
            <button
              type="button"
              onClick={() => runtime.horseController.simulatorDevice.resumeFromSafeStop()}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 whitespace-nowrap"
            >
              解除安全急停
            </button>
          ) : (
            <button
              type="button"
              onClick={() => runtime.horseController.simulatorDevice.requestSafeStop()}
              className="flex items-center gap-1.5 rounded-lg border border-rose-700/70 bg-rose-950/60 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-900/70 whitespace-nowrap"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>触发机械安全急停 (Safe Stop)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
