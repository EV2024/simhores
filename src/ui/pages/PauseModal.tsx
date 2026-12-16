import { Play, RotateCcw, Home } from 'lucide-react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { RiderSettings } from '../../core/Types';

interface PauseModalProps {
  runtime: SimulatorRuntime;
  settings: RiderSettings;
  onResume: () => void;
  onRestart: () => void;
  onExitMenu: () => void;
}

export function PauseModal({
  runtime,
  settings,
  onResume,
  onRestart,
  onExitMenu,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="训练已暂停与参数设置"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-3 sm:p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-slate-500/40 bg-[#101722]/70 p-4 text-slate-100 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-6">
        <h2 className="font-display text-xl font-bold">训练已暂停</h2>
        <p className="mt-1 text-xs text-slate-400">
          可调整第一人称视角稳定度、缰绳灵敏度或查看调试视角。
        </p>

        <div className="mt-5 space-y-4 border-y border-slate-800 py-4 text-xs">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="setting-shake" className="text-slate-300">
                镜头随动晃动强度 (Camera Motion)
              </label>
              <span className="font-mono-tabular text-slate-100">
                {Math.round(settings.cameraShakeIntensity * 100)}%
              </span>
            </div>
            <input
              id="setting-shake"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.cameraShakeIntensity}
              onChange={(e) =>
                runtime.applySettings({ cameraShakeIntensity: Number(e.target.value) })
              }
              className="equi-slider w-full"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="setting-rein" className="text-slate-300">
                缰绳辅助灵敏度 (Rein Sensitivity)
              </label>
              <span className="font-mono-tabular text-slate-100">
                {settings.reinSensitivity.toFixed(2)}x
              </span>
            </div>
            <input
              id="setting-rein"
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={settings.reinSensitivity}
              onChange={(e) =>
                runtime.applySettings({ reinSensitivity: Number(e.target.value) })
              }
              className="equi-slider w-full"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between pt-1">
            <span className="text-slate-300">开发调试外景相机 (OrbitControls)</span>
            <input
              type="checkbox"
              checked={settings.debugOrbitCamera}
              onChange={(e) =>
                runtime.applySettings({ debugOrbitCamera: e.target.checked })
              }
              className="h-4 w-4 accent-[#d99b52]"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#d99b52] px-4 py-2.5 text-sm font-semibold text-[#0d1218] hover:bg-[#e5aa62] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>继续第一人称训练</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重新开始本课</span>
            </button>
            <button
              type="button"
              onClick={onExitMenu}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" />
              <span>返回主菜单</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
