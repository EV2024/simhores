import { ArrowRight, Home, RotateCcw, Trophy } from 'lucide-react';
import { TrainingLessonId, TrainingRecord } from '../../core/Types';
import { TRAINING_LESSONS } from '../../training/Lessons';

interface TrainingReportPageProps {
  report: TrainingRecord;
  history: TrainingRecord[];
  onRetry: (lessonId: TrainingLessonId) => void;
  onNextLesson: (lessonId: TrainingLessonId) => void;
  onMenu: () => void;
}

export function TrainingReportPage({
  report,
  history,
  onRetry,
  onNextLesson,
  onMenu,
}: TrainingReportPageProps) {
  const currentIdx = TRAINING_LESSONS.findIndex((l) => l.id === report.lessonId);
  const nextLesson =
    currentIdx >= 0 && currentIdx < TRAINING_LESSONS.length - 1
      ? TRAINING_LESSONS[currentIdx + 1]
      : null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-[#0a0f16]/48">
      <div className="flex min-h-full items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="w-full max-w-3xl rounded-xl border border-slate-500/40 bg-[#101722]/72 p-4 text-slate-100 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-medium text-[#d99b52]">训练结束评估报告</div>
            <h1 className="mt-1 font-display text-xl font-bold sm:text-2xl">{report.lessonTitle}</h1>
            <p className="mt-1 text-xs text-slate-300">{report.summary}</p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-600/40 bg-[#0b1017]/52 px-4 py-2.5">
            <Trophy
              className={`h-6 w-6 ${report.passed ? 'text-[#f0b469]' : 'text-slate-400'}`}
            />
            <div>
              <div className="text-[11px] text-slate-300">综合评分</div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-50">
                {report.overallScore}
                <span className="ml-1 text-xs font-normal text-slate-300">/ 100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3">
            <div className="text-[11px] text-slate-300">训练用时</div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold">
              {report.durationSec}s
            </div>
          </div>
          <div className="rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3">
            <div className="text-[11px] text-slate-300">步态稳定性</div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold">
              {report.gaitStabilityScore}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3">
            <div className="text-[11px] text-slate-300">缰绳柔顺度</div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold">
              {report.reinSymmetryScore}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3">
            <div className="text-[11px] text-slate-300">马镫平衡</div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold">
              {report.balanceScore}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-600/40 bg-[#0b1017]/52 p-3">
            <div className="text-[11px] text-slate-300">目标完成度</div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold text-emerald-300">
              {report.objectiveScore}%
            </div>
          </div>
        </div>

        {/* Recent Saved Training Records */}
        <div className="mt-5 rounded-xl border border-slate-600/40 bg-[#0b1017]/52 p-4">
          <div className="mb-2.5 text-xs font-medium text-slate-300">
            最近训练存档记录（已自动保存至本地）
          </div>
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-xs">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between border-b border-slate-800/70 pb-1.5 last:border-b-0 last:pb-0"
              >
                <span className="text-slate-200">{item.lessonTitle}</span>
                <div className="flex items-center gap-3 font-mono-tabular text-slate-400">
                  <span>{item.durationSec}s</span>
                  <span className={item.passed ? 'text-emerald-400' : 'text-amber-300'}>
                    {item.overallScore} 分
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onRetry(report.lessonId)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>再练一次</span>
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" />
              <span>返回主菜单</span>
            </button>
          </div>

          {nextLesson && (
            <button
              type="button"
              data-start="true"
              onClick={() => onNextLesson(nextLesson.id)}
              className="flex items-center gap-1.5 rounded-lg bg-[#d99b52] px-5 py-2.5 text-xs font-semibold text-[#0d1218] hover:bg-[#e5aa62] whitespace-nowrap"
            >
              <span>下一课：{nextLesson.title}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
