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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10">
      {/* Top quiet header bar */}
      <div className="pointer-events-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <EquiBrandMark className="h-10 w-10" />
          <div>
            <div className="font-display text-lg font-semibold tracking-tight text-slate-100">
              EquiSim Pro
            </div>
            <div className="text-xs text-slate-400">
              室内第一人称马术模拟训练系统
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-300">
          <span>{deviceLabel}</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          <span className={deviceStatus === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>
            {deviceStatus === 'connected' ? '已就绪' : deviceStatus}
          </span>
        </div>
      </div>

      {/* Left-third negative-space hero lockup over live 3D arena tour */}
      <div className="pointer-events-auto max-w-md rounded-xl border border-slate-700/60 bg-[#0d131b]/88 p-6 shadow-2xl">
        <div className="mb-2 text-xs font-medium text-[#d99b52]">
          当前选定课程 · {activeLesson.number}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
          {activeLesson.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          {activeLesson.goal}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onStartTraining}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#d99b52] px-5 py-3 text-sm font-semibold text-[#0d1218] transition-colors hover:bg-[#e5aa62] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>进入第一人称训练</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700/80 whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#d99b52]" />
              <span>训练课程</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700/80 whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              <span>设备连接</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calibration')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700/80 whitespace-nowrap"
            >
              <Sliders className="h-3.5 w-3.5 text-emerald-400" />
              <span>传感器校准</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom high-contrast hint */}
      <div className="inline-block w-fit rounded-md border border-slate-800/80 bg-[#0d131b]/85 px-3 py-1.5 text-xs text-slate-200">
        支持硬件仿真滑块、Web Serial 串口传感器与 WebSocket 遥测 · 按 Enter 直接开始训练
      </div>
    </div>
  );
}
