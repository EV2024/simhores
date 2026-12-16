import { BookOpen, Cpu, Play, Sliders } from 'lucide-react';
import { AppPage, DeviceStatus, DeviceType, TrainingLessonId } from '../../core/Types';
import { getLessonDefinition } from '../../training/Lessons';
import { EquiBrandMark } from '../components/EquiBrandMark';

interface MainMenuPageProps {
  activeLessonId: TrainingLessonId;
  deviceType: DeviceType;
  deviceStatus: DeviceStatus;
  onStartTraining: () => void;
  onNavigate: (page: AppPage) => void;
}

export function MainMenuPage({
  activeLessonId,
  deviceType,
  deviceStatus,
  onStartTraining,
  onNavigate,
}: MainMenuPageProps) {
  const activeLesson = getLessonDefinition(activeLessonId);
  const deviceLabel =
    deviceType === 'mock'
      ? '仿真传感器'
      : deviceType === 'webserial'
      ? 'Web Serial 串口'
      : 'WebSocket 桥接';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 md:p-10">
      {/* Top quiet header bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <EquiBrandMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
          <div>
            <div className="font-display text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
              EquiSim Pro
            </div>
            <div className="text-[11px] text-slate-400 sm:text-xs">
              室内第一人称马术模拟训练系统
            </div>
          </div>
        </div>

        <div className="rounded-md border border-slate-600/35 bg-[#0d131b]/40 px-2.5 py-1 text-[11px] text-slate-200 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:border-0 sm:bg-transparent sm:p-0 sm:text-xs">
          <span>{deviceLabel}</span>
          <span className="mx-1.5 text-slate-400 sm:mx-2" aria-hidden="true">·</span>
          <span className={deviceStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300'}>
            {deviceStatus === 'connected' ? '已就绪' : deviceStatus}
          </span>
        </div>
      </div>

      {/* Hero lockup anchored cleanly at bottom-left on mobile and mid-left on desktop */}
      <div className="pointer-events-auto my-auto mt-auto w-full max-w-md rounded-xl border border-slate-500/35 bg-[#0d131b]/52 p-4 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:my-0 sm:p-6">
        <div className="mb-1.5 text-[11px] font-medium text-[#f0b469] sm:mb-2 sm:text-xs">
          当前选定课程 · {activeLesson.number}
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 [text-wrap:balance] sm:text-3xl">
          {activeLesson.title}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:mt-2.5 sm:text-sm">
          {activeLesson.goal}
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:mt-6 sm:gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onStartTraining}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#d99b52]/92 px-5 py-3 text-sm font-semibold text-[#0d1218] transition-colors hover:bg-[#e5aa62] [text-shadow:none] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>进入第一人称训练</span>
          </button>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="flex items-center justify-center gap-1 rounded-lg border border-slate-500/40 bg-slate-900/42 px-2 py-2.5 text-[11px] font-medium text-slate-100 hover:bg-slate-800/60 whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#f0b469]" />
              <span>训练课程</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="flex items-center justify-center gap-1 rounded-lg border border-slate-500/40 bg-slate-900/42 px-2 py-2.5 text-[11px] font-medium text-slate-100 hover:bg-slate-800/60 whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <Cpu className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span>设备连接</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calibration')}
              className="flex items-center justify-center gap-1 rounded-lg border border-slate-500/40 bg-slate-900/42 px-2 py-2.5 text-[11px] font-medium text-slate-100 hover:bg-slate-800/60 whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <Sliders className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>传感器校准</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom high-contrast hint */}
      <div className="mt-3 inline-block w-fit max-w-full rounded-md border border-slate-600/35 bg-[#0d131b]/42 px-3 py-1.5 text-[11px] text-slate-100 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:mt-0 sm:text-xs">
        支持硬件仿真滑块、Web Serial 串口与 WebSocket 遥测
        <span className="hidden sm:inline"> · 按 Enter 直接开始训练</span>
      </div>
    </div>
  );
}
