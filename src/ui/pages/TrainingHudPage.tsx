import {
  Activity,
  CheckCircle2,
  Circle,
  Flag,
  LogOut,
  Pause,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { SimulatorRuntime } from '../../core/SimulatorRuntime';
import { DeviceStatus, DeviceType, RiderSettings, TrainingLessonId } from '../../core/Types';
import { getGaitLabel } from '../../horse/HorseConfig';
import { HorseMotionState } from '../../horse/HorseMotionState';
import { RiderAidState, RiderInputState } from '../../rider/RiderInputState';
import { getLessonDefinition, LessonObjective } from '../../training/Lessons';
import { HardwarePanel } from '../components/HardwarePanel';
import { ReinStirrupGauge } from '../components/ReinStirrupGauge';

interface TrainingHudPageProps {
  runtime: SimulatorRuntime;
  lessonId: TrainingLessonId;
  deviceType: DeviceType;
  deviceStatus: DeviceStatus;
  elapsedSec: number;
  rawInput: RiderInputState;
  processedInput: RiderInputState;
  riderAids: RiderAidState;
  motionState: HorseMotionState;
  objectives: LessonObjective[];
  coachingHint: string;
  settings: RiderSettings;
  hardwarePanelOpen: boolean;
  onToggleHardwarePanel: () => void;
  onOpenMonitor: () => void;
  onPause: () => void;
  onFinishEarly: () => void;
  onExit: () => void;
}

function formatTimer(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TrainingHudPage({
  runtime,
  lessonId,
  deviceType,
  deviceStatus,
  elapsedSec,
  rawInput,
  processedInput,
  riderAids,
  motionState,
  objectives,
  coachingHint,
  settings,
  hardwarePanelOpen,
  onToggleHardwarePanel,
  onOpenMonitor,
  onPause,
  onFinishEarly,
  onExit,
}: TrainingHudPageProps) {
  const [objectivesOpen, setObjectivesOpen] = useState(
    () =>
      typeof window === 'undefined' ||
      (window.innerWidth >= 768 && window.innerHeight >= 560)
  );
  const lesson = getLessonDefinition(lessonId);
  const completedCount = objectives.filter((o) => o.completed).length;

  const deviceText =
    deviceType === 'mock'
      ? '仿真输入'
      : deviceType === 'webserial'
      ? 'Web Serial'
      : 'WebSocket';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-4">
      {/* TOP BAR: Lesson, Device Status, Timer & Objective Tracker */}
      <div className="relative flex items-start justify-between gap-2 md:gap-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-lg border border-slate-500/35 bg-[#0d131b]/42 px-2.5 py-1.5 text-xs shadow-md [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:gap-3 sm:px-3.5 sm:py-2">
          <div className="min-w-0">
            <div className="truncate font-display text-xs font-semibold text-slate-50 sm:text-sm">
              {lesson.number} · {lesson.title}
            </div>
            <div className="mt-0.5 truncate text-[10px] text-slate-300 sm:text-[11px]">
              <span>{deviceText}</span>
              <span className="mx-1 text-slate-500 sm:mx-1.5" aria-hidden="true">·</span>
              <span className={deviceStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300'}>
                {deviceStatus === 'connected' ? '在线' : deviceStatus}
              </span>
            </div>
          </div>

          <div className="h-6 w-px shrink-0 bg-slate-500/35" aria-hidden="true" />

          <div className="shrink-0 text-right">
            <div className="text-[9px] text-slate-300 sm:text-[10px]">计时</div>
            <div className="font-mono-tabular text-xs font-semibold text-slate-50 sm:text-sm">
              {formatTimer(elapsedSec)}
            </div>
          </div>
        </div>

        {/* Compact Objectives Panel (Top-Right) */}
        <div className="pointer-events-auto relative flex shrink-0 flex-col items-end">
          <button
            type="button"
            onClick={() => setObjectivesOpen((v) => !v)}
            className="rounded-lg border border-slate-500/35 bg-[#0d131b]/42 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 hover:bg-[#141d28]/60 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] whitespace-nowrap sm:px-3 sm:text-xs"
          >
            <span className="hidden sm:inline">课程</span>目标 ({completedCount}/{objectives.length})
          </button>

          {objectivesOpen && objectives.length > 0 && (
            <div className="absolute top-full right-0 z-30 mt-1.5 w-[min(16rem,calc(100vw-1.5rem))] rounded-lg border border-slate-500/35 bg-[#0d131b]/52 p-2.5 text-[11px] shadow-lg [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
              <ul className="space-y-1.5">
                {objectives.map((obj) => (
                  <li
                    key={obj.id}
                    className={`flex items-start gap-1.5 ${
                      obj.completed ? 'text-emerald-300' : 'text-slate-100'
                    }`}
                  >
                    {obj.completed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span>{obj.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE FLANKS: Left & Right Rein/Stirrup/Aid Telemetry (auto-yields on mobile/landscape when hardware drawer is open) */}
      <div
        className={`items-center justify-between ${
          hardwarePanelOpen ? 'hidden [@media(min-width:768px)_and_(min-height:560px)]:flex' : 'flex'
        }`}
      >
        <ReinStirrupGauge
          side="left"
          reinValue={processedInput.leftRein}
          stirrupValue={processedInput.leftStirrup}
          legValue={processedInput.leftLeg}
          turnAid={riderAids.leftTurnAid}
        />
        <ReinStirrupGauge
          side="right"
          reinValue={processedInput.rightRein}
          stirrupValue={processedInput.rightStirrup}
          legValue={processedInput.rightLeg}
          turnAid={riderAids.rightTurnAid}
        />
      </div>

      {/* BOTTOM REGION: Gait/Speed/Prompt + Controls & Hardware Drawer */}
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-3">
        {/* Bottom Gait & Speed Telemetry + Live Coaching Prompt */}
        <div
          className={`pointer-events-auto w-full rounded-lg border border-slate-500/35 bg-[#0d131b]/44 px-3 py-2 shadow-md [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:px-4 sm:py-2.5 md:w-auto md:max-w-xl ${
            hardwarePanelOpen ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div>
              <div className="text-[10px] text-slate-300">当前步态 Gait</div>
              <div className="font-display text-sm font-bold text-[#f0b469] sm:text-base">
                {getGaitLabel(motionState.gait)}
              </div>
            </div>

            <div className="h-6 w-px bg-slate-500/35 sm:h-7" aria-hidden="true" />

            <div>
              <div className="text-[10px] text-slate-300">速度 Speed</div>
              <div className="font-mono-tabular text-sm font-semibold text-slate-50 sm:text-base">
                {motionState.speed.toFixed(1)} <span className="text-[11px] text-slate-300 sm:text-xs">m/s</span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-500/35 sm:h-7" aria-hidden="true" />

            <div>
              <div className="text-[10px] text-slate-300">节律 Freq</div>
              <div className="font-mono-tabular text-xs font-medium text-slate-100 sm:text-sm">
                {motionState.gaitFrequency.toFixed(2)} Hz
              </div>
            </div>

            {motionState.jumpPhase !== 'NONE' && (
              <>
                <div className="h-6 w-px bg-slate-500/35 sm:h-7" aria-hidden="true" />
                <div>
                  <div className="text-[10px] text-amber-300">跳跃 Jump</div>
                  <div className="font-mono-tabular text-xs font-semibold text-amber-200 sm:text-sm">
                    {motionState.jumpPhase}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-1.5 border-t border-slate-500/30 pt-1.5 text-[11px] leading-snug text-slate-100 sm:mt-2 sm:text-xs">
            教练提示：{coachingHint}
          </div>
        </div>

        {/* Bottom-Right Expandable Hardware Panel + Action Buttons */}
        <div className="flex w-full flex-col items-end gap-1.5 md:w-auto md:gap-2">
          <HardwarePanel
            runtime={runtime}
            rawInput={rawInput}
            aids={riderAids}
            isOpen={hardwarePanelOpen}
            onToggleOpen={onToggleHardwarePanel}
            deviceType={deviceType}
          />

          <div className="pointer-events-auto flex w-full items-center justify-between gap-1 rounded-lg border border-slate-500/35 bg-[#0d131b]/48 p-1 shadow-md [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:w-auto sm:justify-end sm:gap-1.5 sm:p-1.5">
            <button
              type="button"
              onClick={() => runtime.applySettings({ audioMuted: !settings.audioMuted })}
              aria-label={settings.audioMuted ? '取消静音' : '静音'}
              className="rounded-md p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {settings.audioMuted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-slate-200" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenMonitor}
              className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap sm:px-2.5 sm:text-xs"
            >
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              <span><span className="hidden sm:inline">机械马</span>监控</span>
            </button>

            <button
              type="button"
              onClick={onPause}
              className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap sm:px-2.5 sm:text-xs"
            >
              <Pause className="h-3.5 w-3.5" />
              <span><span className="hidden sm:inline">暂停 / </span>设置</span>
            </button>

            <button
              type="button"
              onClick={onFinishEarly}
              className="flex items-center gap-1 rounded-md bg-emerald-700/80 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-600 whitespace-nowrap sm:px-2.5 sm:text-xs"
            >
              <Flag className="h-3.5 w-3.5" />
              <span><span className="hidden sm:inline">结算</span>报告</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              aria-label="退出训练"
              className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-950/60 whitespace-nowrap sm:px-2.5 sm:text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>退出</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
