import { ArrowLeft, Award, Play } from 'lucide-react';
import { TrainingLessonId, TrainingRecord } from '../../core/Types';
import { TRAINING_LESSONS } from '../../training/Lessons';

interface LessonSelectPageProps {
  activeLessonId: TrainingLessonId;
  records: TrainingRecord[];
  onSelectAndStart: (lessonId: TrainingLessonId) => void;
  onBack: () => void;
}

export function LessonSelectPage({
  activeLessonId,
  records,
  onSelectAndStart,
  onBack,
}: LessonSelectPageProps) {
  const getBestScore = (id: TrainingLessonId): number | null => {
    const matching = records.filter((r) => r.lessonId === id);
    if (matching.length === 0) return null;
    return Math.max(...matching.map((m) => m.overallScore));
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-[#0a0f16]/45">
      <div className="flex min-h-full items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="w-full max-w-5xl rounded-xl border border-slate-500/40 bg-[#101722]/70 p-4 text-slate-100 shadow-xl [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:p-6">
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
              <h1 className="font-display text-lg font-bold sm:text-xl">室内基础马术训练课程</h1>
              <p className="text-xs text-slate-400">
                共 6 节渐进式训练课程 · 从传感器校准、步态转换到障碍跨越
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            已完成记录：<span className="font-mono-tabular text-slate-200">{records.length}</span> 次
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {TRAINING_LESSONS.map((lesson) => {
            const best = getBestScore(lesson.id);
            const isSelected = lesson.id === activeLessonId;
            return (
              <div
                key={lesson.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-[#d99b52]/80 bg-[#161f2c]/65'
                    : 'border-slate-600/40 bg-[#0b1017]/52 hover:border-slate-500/60'
                }`}
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {lesson.number} · {lesson.difficulty}
                    </span>
                    {best !== null && (
                      <span className="flex items-center gap-1 font-mono-tabular text-emerald-400">
                        <Award className="h-3.5 w-3.5" />
                        {best} 分
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-100">
                    {lesson.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">{lesson.subtitle}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{lesson.goal}</p>

                  <ul className="mt-3 space-y-1 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
                    {lesson.objectives.map((o) => (
                      <li key={o.id}>• {o.label}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectAndStart(lesson.id)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#d99b52] px-4 py-2 text-xs font-semibold text-[#0d1218] hover:bg-[#e5aa62] whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>开始本课训练</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
