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
  const [objectivesOpen, setObjectivesOpen] = useState(true);
  const lesson = getLessonDefinition(lessonId);
  const completedCount = objectives.filter((o) => o.completed).length;

  const deviceText =
    deviceType === 'mock'
      ? '仿真输入'
      : deviceType === 'webserial'
      ? 'Web Serial'
      : 'WebSocket';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3.5 md:p-4">
      {/* TOP BAR: Lesson, Device Status, Timer & Objective Tracker */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-slate-700/60 bg-[#0d131b]/88 px-3.5 py-2 text-xs shadow-lg">
          <div>
            <div className="font-display text-sm font-semibold text-slate-100">
              {lesson.number} · {lesson.title}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              <span>{deviceText}</span>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
              <span className={deviceStatus === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>
                {deviceStatus === 'connected' ? '在线' : deviceStatus}
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" aria-hidden="true" />

          <div className="text-right">
            <div className="text-[10px] text-slate-400">训练计时</div>
            <div className="font-mono-tabular text-sm font-semibold text-slate-100">
              {formatTimer(elapsedSec)}
            </div>
          </div>
        </div>

        {/* Compact Objectives Panel (Top-Right) */}
        <div className="pointer-events-auto flex flex-col items-end">
          <button
            type="button"
            onClick={() => setObjectivesOpen((v) => !v)}
            className="rounded-lg border border-slate-700/60 bg-[#0d131b]/88 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#141d28] whitespace-nowrap"
          >
            课程目标 ({completedCount}/{objectives.length})
          </button>

          {objectivesOpen && objectives.length > 0 && (
            <div className="mt-1.5 w-[min(16rem,calc(100vw-8rem))] rounded-lg border border-slate-700/60 bg-[#0d131b]/88 p-2.5 text-[11px] shadow-lg">
              <ul className="space-y-1.5">
                {objectives.map((obj) => (
                  <li
                    key={obj.id}
                    className={`flex items-start gap-1.5 ${
                      obj.completed ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {obj.completed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                    <span>{obj.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE FLANKS: Left & Right Rein/Stirrup/Aid Telemetry (keeps center 85%+ clear) */}
      <div className="flex items-center justify-between">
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

      {/* BOTTOM REGION: Gait/Speed/Prompt (Center-Left) + Controls & Hardware Drawer (Bottom-Right) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Bottom Gait & Speed Telemetry + Live Coaching Prompt */}
        <div className="pointer-events-auto max-w-xl rounded-lg border border-slate-700/60 bg-[#0d131b]/88 px-4 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="text-[10px] text-slate-400">当前步态 Gait</div>
              <div className="font-display text-base font-bold text-[#d99b52]">
                {getGaitLabel(motionState.gait)}
              </div>
            </div>

            <div className="h-7 w-px bg-slate-800" aria-hidden="true" />

            <div>
              <div className="text-[10px] text-slate-400">速度 Speed</div>
              <div className="font-mono-tabular text-base font-semibold text-slate-100">
                {motionState.speed.toFixed(1)} <span className="text-xs text-slate-400">m/s</span>
              </div>
            </div>

            <div className="h-7 w-px bg-slate-800" aria-hidden="true" />

            <div>
              <div className="text-[10px] text-slate-400">节律 Freq</div>
              <div className="font-mono-tabular text-sm font-medium text-slate-200">
                {motionState.gaitFrequency.toFixed(2)} Hz
              </div>
            </div>

            {motionState.jumpPhase !== 'NONE' && (
              <>
                <div className="h-7 w-px bg-slate-800" aria-hidden="true" />
                <div>
                  <div className="text-[10px] text-amber-300">跳跃阶段 Jump</div>
                  <div className="font-mono-tabular text-sm font-semibold text-amber-200">
                    {motionState.jumpPhase}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-2 border-t border-slate-800 pt-1.5 text-xs text-slate-300">
            教练提示：{coachingHint}
          </div>
        </div>

        {/* Bottom-Right Expandable Hardware Panel + Action Buttons */}
        <div className="flex max-w-full flex-col items-end gap-2">
          <HardwarePanel
            runtime={runtime}
            rawInput={rawInput}
            aids={riderAids}
            isOpen={hardwarePanelOpen}
            onToggleOpen={onToggleHardwarePanel}
            deviceType={deviceType}
          />

          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-end gap-1.5 rounded-lg border border-slate-700/60 bg-[#0d131b]/90 p-1.5 shadow-lg">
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
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              <span>机械马监控</span>
            </button>

            <button
              type="button"
              onClick={onPause}
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>暂停 / 设置</span>
            </button>

            <button
              type="button"
              onClick={onFinishEarly}
              className="flex items-center gap-1 rounded-md bg-emerald-700/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-600 whitespace-nowrap"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>结算报告</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              aria-label="退出训练"
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-950/60 whitespace-nowrap"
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
