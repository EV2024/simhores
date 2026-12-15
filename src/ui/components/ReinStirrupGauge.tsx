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
      className="w-28 rounded-lg border border-slate-700/60 bg-[#0d131b]/88 p-2.5 text-slate-200 shadow-lg"
      aria-label={isLeft ? '左侧传感器仪表' : '右侧传感器仪表'}
    >
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>{isLeft ? '左侧信号' : '右侧信号'}</span>
        {turnAid > 0.08 && (
          <span className="font-mono-tabular text-[#d99b52]">
            {isLeft ? '←' : '→'} {Math.round(turnAid * 100)}%
          </span>
        )}
      </div>

      {/* Rein Tension */}
      <div className="mb-2">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-slate-300">{isLeft ? '左缰拉力' : '右缰拉力'}</span>
          <span className="font-mono-tabular text-slate-100">{reinPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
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
      <div className="mb-2">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-slate-300">{isLeft ? '左镫压力' : '右镫压力'}</span>
          <span className="font-mono-tabular text-slate-100">{stirrupPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
          <div
            className="h-full bg-sky-400/90 transition-all duration-75"
            style={{ width: `${stirrupPct}%` }}
          />
        </div>
      </div>

      {/* Leg Aid */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-slate-300">{isLeft ? '左腿辅助' : '右腿辅助'}</span>
          <span className="font-mono-tabular text-slate-400">{legPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
          <div
            className="h-full bg-emerald-400/85 transition-all duration-75"
            style={{ width: `${legPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
