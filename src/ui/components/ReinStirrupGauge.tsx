interface ReinStirrupGaugeProps {
  side: 'left' | 'right';
  reinValue: number; // 0..1
  stirrupValue: number; // 0..1
  legValue: number; // 0..1
  turnAid: number; // 0..1
}

export function ReinStirrupGauge({
  side,
  reinValue,
  stirrupValue,
  legValue,
  turnAid,
}: ReinStirrupGaugeProps) {
  const isLeft = side === 'left';
  const reinPct = Math.round(reinValue * 100);
  const stirrupPct = Math.round(stirrupValue * 100);
  const legPct = Math.round(legValue * 100);

  return (
    <div
      className="w-[88px] rounded-lg border border-slate-500/35 bg-[#0d131b]/42 p-1.5 text-slate-100 shadow-md [text-shadow:0_1px_2px_rgba(0,0,0,0.65)] sm:w-28 sm:p-2.5"
      aria-label={isLeft ? '左侧传感器仪表' : '右侧传感器仪表'}
    >
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-slate-300 sm:mb-2 sm:text-[11px]">
        <span>{isLeft ? '左侧' : '右侧'}<span className="hidden sm:inline">信号</span></span>
        {turnAid > 0.08 && (
          <span className="font-mono-tabular text-[#f0b469]">
            {isLeft ? '←' : '→'} {Math.round(turnAid * 100)}%
          </span>
        )}
      </div>

      {/* Rein Tension */}
      <div className="mb-1.5 sm:mb-2">
        <div className="mb-0.5 flex items-center justify-between text-[10px] sm:mb-1 sm:text-[11px]">
          <span className="text-slate-200">{isLeft ? '左缰' : '右缰'}<span className="hidden sm:inline">拉力</span></span>
          <span className="font-mono-tabular text-slate-50">{reinPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-900/50">
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${reinPct}%`,
              backgroundColor: reinValue > 0.62 ? '#e07a5f' : '#d99b52',
            }}
          />
        </div>
      </div>

      {/* Stirrup Pressure */}
      <div className="mb-1.5 sm:mb-2">
        <div className="mb-0.5 flex items-center justify-between text-[10px] sm:mb-1 sm:text-[11px]">
          <span className="text-slate-200">{isLeft ? '左镫' : '右镫'}<span className="hidden sm:inline">压力</span></span>
          <span className="font-mono-tabular text-slate-50">{stirrupPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-900/50">
          <div
            className="h-full bg-sky-400/90 transition-all duration-75"
            style={{ width: `${stirrupPct}%` }}
          />
        </div>
      </div>

      {/* Leg Aid */}
      <div>
        <div className="mb-0.5 flex items-center justify-between text-[10px] sm:mb-1 sm:text-[11px]">
          <span className="text-slate-200">{isLeft ? '左腿' : '右腿'}<span className="hidden sm:inline">辅助</span></span>
          <span className="font-mono-tabular text-slate-200">{legPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-900/50">
          <div
            className="h-full bg-emerald-400/85 transition-all duration-75"
            style={{ width: `${legPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
