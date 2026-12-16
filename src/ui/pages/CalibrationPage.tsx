import { ArrowLeft, Crosshair, RotateCcw } from 'lucide-react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { CalibrationProfile } from '../../core/Types';
import { RiderInputState } from '../../rider/RiderInputState';
import { CalibrationChannel } from '../../sensors/CalibrationManager';

interface CalibrationPageProps {
  runtime: SimulatorRuntime;
  calibration: CalibrationProfile;
  rawInput: RiderInputState;
  processedInput: RiderInputState;
  onBack: () => void;
}

const CHANNELS: Array<{ key: CalibrationChannel; label: string }> = [
  { key: 'leftRein', label: '左缰绳拉力' },
  { key: 'rightRein', label: '右缰绳拉力' },
  { key: 'leftStirrup', label: '左马镫压力' },
  { key: 'rightStirrup', label: '右马镫压力' },
  { key: 'leftLeg', label: '左腿部压力' },
  { key: 'rightLeg', label: '右腿部压力' },
  { key: 'forwardLean', label: '骑手重心前倾' },
];

export function CalibrationPage({
  runtime,
  calibration,
  rawInput,
  processedInput,
  onBack,
}: CalibrationPageProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-[#0a0f16]/45">
      <div className="flex min-h-full items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="w-full max-w-4xl rounded-xl border border-slate-500/40 bg-[#101722]/72 p-4 text-slate-100 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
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
              <h1 className="font-display text-lg font-bold sm:text-xl">传感器校准与滤波</h1>
              <p className="text-xs text-slate-400">
                CalibrationManager · 标定零点偏移、满量程阈值与死区，结果自动保存
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runtime.captureCalibrationZero()}
              className="flex items-center gap-1.5 rounded-lg bg-[#d99b52] px-3 py-2 text-xs font-semibold text-[#0d1218] hover:bg-[#e5aa62] whitespace-nowrap sm:px-3.5"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>一键标定当前为零点</span>
            </button>
            <button
              type="button"
              onClick={() => runtime.resetCalibration()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>恢复默认标定</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {CHANNELS.map(({ key, label }) => {
            const ch = calibration[key];
            const rawVal = rawInput[key];
            const procVal = processedInput[key];

            return (
              <div
                key={key}
                className="grid grid-cols-1 items-center gap-3 rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3 md:grid-cols-12"
              >
                <div className="md:col-span-3">
                  <div className="text-xs font-semibold text-slate-100">{label}</div>
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-400">
                    零点 {ch.zeroOffset.toFixed(2)} · 上限 {ch.maxValue.toFixed(2)} · 死区{' '}
                    {ch.deadzone.toFixed(2)}
                  </div>
                </div>

                <div className="md:col-span-6 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-14 text-slate-400">原始值</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className="h-full bg-slate-400"
                        style={{ width: `${Math.round(rawVal * 100)}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono-tabular text-slate-300">
                      {rawVal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-14 text-[#d99b52]">滤波输出</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className="h-full bg-[#d99b52]"
                        style={{ width: `${Math.round(procVal * 100)}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono-tabular text-slate-100">
                      {procVal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 md:col-span-3">
                  <button
                    type="button"
                    onClick={() => runtime.captureCalibrationMax(key)}
                    className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                  >
                    设为最大量程
                  </button>
                  <button
                    type="button"
                    onClick={() => runtime.toggleCalibrationInvert(key)}
                    aria-pressed={ch.inverted}
                    className={`rounded border px-2.5 py-1 text-[11px] whitespace-nowrap ${
                      ch.inverted
                        ? 'border-[#d99b52] bg-[#d99b52]/20 text-[#f0be7d]'
                        : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {ch.inverted ? '已反向' : '正向'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
