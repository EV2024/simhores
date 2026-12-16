import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { MockInputChannel } from '../../hardware/MockRiderInputDevice';
import { RiderAidState, RiderInputState } from '../../rider/RiderInputState';

interface HardwarePanelProps {
  runtime: SimulatorRuntime;
  rawInput: RiderInputState;
  aids: RiderAidState;
  isOpen: boolean;
  onToggleOpen: () => void;
  deviceType: string;
}

interface SliderSpec {
  channel: MockInputChannel;
  label: string;
  value: number;
}

export function HardwarePanel({
  runtime,
  rawInput,
  aids,
  isOpen,
  onToggleOpen,
  deviceType,
}: HardwarePanelProps) {
  const sliders: SliderSpec[] = [
    { channel: 'leftRein', label: '左缰绳拉力 (Left Rein)', value: rawInput.leftRein },
    { channel: 'rightRein', label: '右缰绳拉力 (Right Rein)', value: rawInput.rightRein },
    { channel: 'leftStirrup', label: '左马镫压力 (Left Stirrup)', value: rawInput.leftStirrup },
    { channel: 'rightStirrup', label: '右马镫压力 (Right Stirrup)', value: rawInput.rightStirrup },
    { channel: 'leftLeg', label: '左腿压力 (Left Leg)', value: rawInput.leftLeg },
    { channel: 'rightLeg', label: '右腿压力 (Right Leg)', value: rawInput.rightLeg },
    { channel: 'forwardLean', label: '骑手重心前倾 (Forward Lean)', value: rawInput.forwardLean },
  ];

  const isMock = deviceType === 'mock';

  return (
    <div className="pointer-events-auto flex flex-col items-end">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        className="flex items-center gap-2 rounded-t-lg border border-b-0 border-slate-500/35 bg-[#0d131b]/46 px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-[#141d28]/65 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] whitespace-nowrap shrink-0"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#f0b469]" />
        <span>硬件仿真控制台</span>
        {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </button>

      {isOpen && (
        <div className="max-h-[calc(100dvh-10.5rem)] w-[min(340px,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-b-lg rounded-tl-lg border border-slate-500/35 bg-[#0d131b]/50 p-3 text-xs text-slate-100 shadow-lg [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-3.5 xl:max-h-none xl:overflow-visible">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-600/35 pb-2">
            <span className="text-[11px] font-medium text-slate-300">
              {isMock ? '模拟传感器通道 (0.00 – 1.00)' : '实时硬件监测（只读）'}
            </span>
            {isMock && (
              <button
                type="button"
                onClick={() => runtime.resetMockNeutral()}
                className="flex items-center gap-1 rounded border border-slate-500/40 bg-slate-900/35 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-800/55 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                <span>归位中立</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {sliders.slice(0, 6).map((s) => (
              <div key={s.channel}>
                <div className="mb-0.5 flex items-center justify-between text-[11px]">
                  <label htmlFor={`hw-${s.channel}`} className="truncate text-slate-300">
                    {s.label.split(' (')[0]}
                  </label>
                  <span className="font-mono-tabular text-slate-100">{s.value.toFixed(2)}</span>
                </div>
                <input
                  id={`hw-${s.channel}`}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!isMock}
                  value={s.value}
                  onChange={(e) => runtime.setMockChannel(s.channel, Number(e.target.value))}
                  className="equi-slider w-full disabled:opacity-60"
                />
              </div>
            ))}
            {sliders.slice(6).map((s) => (
              <div key={s.channel} className="col-span-2 pt-0.5">
                <div className="mb-0.5 flex items-center justify-between text-[11px]">
                  <label htmlFor={`hw-${s.channel}`} className="text-slate-300">
                    {s.label}
                  </label>
                  <span className="font-mono-tabular text-slate-100">{s.value.toFixed(2)}</span>
                </div>
                <input
                  id={`hw-${s.channel}`}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!isMock}
                  value={s.value}
                  onChange={(e) => runtime.setMockChannel(s.channel, Number(e.target.value))}
                  className="equi-slider w-full disabled:opacity-60"
                />
              </div>
            ))}
          </div>

          {/* Equestrian Aid Quick Actions (still pass through MockDevice -> SensorProcessor -> RiderAidsEngine) */}
          {isMock && (
            <div className="mt-3 border-t border-slate-600/35 pt-2.5">
              <div className="mb-1.5 text-[11px] text-slate-300">骑手辅助快捷预设</div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.12,
                      rightRein: 0.12,
                      leftLeg: 0.35,
                      rightLeg: 0.35,
                      forwardLean: 0.36,
                    })
                  }
                  className="rounded border border-slate-500/40 bg-slate-900/40 px-2 py-1.5 text-[11px] text-slate-100 hover:bg-slate-700/55 whitespace-nowrap sm:py-1"
                >
                  慢步推进
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.12,
                      rightRein: 0.12,
                      leftLeg: 0.62,
                      rightLeg: 0.62,
                      forwardLean: 0.44,
                    })
                  }
                  className="rounded border border-slate-500/40 bg-slate-900/40 px-2 py-1.5 text-[11px] text-slate-100 hover:bg-slate-700/55 whitespace-nowrap sm:py-1"
                >
                  快步推进
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.1,
                      rightRein: 0.1,
                      leftLeg: 0.86,
                      rightLeg: 0.86,
                      forwardLean: 0.48,
                    })
                  }
                  className="rounded border border-slate-500/40 bg-slate-900/40 px-2 py-1.5 text-[11px] text-slate-100 hover:bg-slate-700/55 whitespace-nowrap sm:py-1"
                >
                  跑步发进
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.54,
                      rightRein: 0.12,
                      leftLeg: 0.25,
                      rightLeg: 0.45,
                    })
                  }
                  className="rounded border border-slate-500/40 bg-slate-900/40 px-2 py-1.5 text-[11px] text-slate-100 hover:bg-slate-700/55 whitespace-nowrap sm:py-1"
                >
                  左缰转向
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.12,
                      rightRein: 0.54,
                      leftLeg: 0.45,
                      rightLeg: 0.25,
                    })
                  }
                  className="rounded border border-slate-500/40 bg-slate-900/40 px-2 py-1.5 text-[11px] text-slate-100 hover:bg-slate-700/55 whitespace-nowrap sm:py-1"
                >
                  右缰转向
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runtime.setMockPreset({
                      leftRein: 0.78,
                      rightRein: 0.78,
                      leftLeg: 0,
                      rightLeg: 0,
                      forwardLean: 0.28,
                    })
                  }
                  className="rounded border border-amber-500/45 bg-amber-950/35 px-2 py-1.5 text-[11px] text-amber-100 hover:bg-amber-900/50 whitespace-nowrap sm:py-1"
                >
                  双缰立定
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  runtime.setMockPreset({
                    leftRein: 0.08,
                    rightRein: 0.08,
                    leftStirrup: 0.8,
                    rightStirrup: 0.8,
                    leftLeg: 0.88,
                    rightLeg: 0.88,
                    forwardLean: 0.78,
                  })
                }
                className="mt-1.5 w-full rounded border border-[#d99b52]/50 bg-[#d99b52]/18 px-2 py-1.5 text-[11px] font-medium text-[#f5ca92] hover:bg-[#d99b52]/30 sm:py-1"
              >
                两步轻骑坐 · 起跳准备姿势
              </button>
            </div>
          )}

          {/* Computed Rider Aid Signals */}
          <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-slate-600/35 pt-2 text-[10px] text-slate-300">
            <div>
              <div>推进 Fwd</div>
              <div className="font-mono-tabular text-slate-100">{aids.forwardAid.toFixed(2)}</div>
            </div>
            <div>
              <div>减速 Slow</div>
              <div className="font-mono-tabular text-slate-100">{aids.slowAid.toFixed(2)}</div>
            </div>
            <div>
              <div>平衡 Bal</div>
              <div className="font-mono-tabular text-slate-100">
                {aids.lateralBalance >= 0 ? '+' : ''}
                {aids.lateralBalance.toFixed(2)}
              </div>
            </div>
            <div>
              <div>起跳 Jump</div>
              <div className="font-mono-tabular text-[#f0b469]">
                {aids.jumpPreparationAid.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
