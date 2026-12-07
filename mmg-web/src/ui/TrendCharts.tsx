import type { MonthlySnapshot } from '../sim/types';

interface Props {
  snapshots: MonthlySnapshot[];
}

function Sparkline({
  values,
  color,
  label,
  valueText,
}: {
  values: number[];
  color: string;
  label: string;
  valueText: string;
}) {
  const width = 148;
  const height = 40;
  const pad = 3;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values
    .map((v, idx) => {
      const x = values.length === 1 ? width / 2 : pad + (idx / (values.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono font-semibold text-slate-100">{valueText}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-1 h-10 w-full overflow-visible">
        {values.length > 1 ? (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={points}
          />
        ) : (
          <line x1={pad} y1={height / 2} x2={width - pad} y2={height / 2} stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
        )}
      </svg>
    </div>
  );
}

export function TrendCharts({ snapshots }: Props) {
  if (!snapshots || snapshots.length === 0) return null;
  const latest = snapshots[snapshots.length - 1];

  return (
    <section className="space-y-2 rounded border border-slate-700/80 bg-slate-900/60 p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Historical Trends ({snapshots.length} mo)
        </h3>
        <span className="text-[10px] text-slate-400">Since Mar 1990</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Sparkline
          label="GDP ($B)"
          valueText={`$${latest.gdpBn.toFixed(1)}B`}
          values={snapshots.map((s) => s.gdpBn)}
          color="#34d399"
        />
        <Sparkline
          label="Inflation"
          valueText={`${latest.inflationPct.toFixed(1)}%`}
          values={snapshots.map((s) => s.inflationPct)}
          color="#fb7185"
        />
        <Sparkline
          label="Stability"
          valueText={`${Math.round(latest.stability)}/100`}
          values={snapshots.map((s) => s.stability)}
          color="#38bdf8"
        />
        <Sparkline
          label="Goods Supply"
          valueText={`${Math.round(latest.goodsSupply)}/100`}
          values={snapshots.map((s) => s.goodsSupply)}
          color="#fbbf24"
        />
      </div>
    </section>
  );
}
