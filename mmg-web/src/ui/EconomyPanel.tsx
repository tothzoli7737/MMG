import { borrowOrRepayDebt, restructureDebt, setBudgetAllocation, setTaxRate } from '../sim/actions';
import { getEconomyBreakdown, getMonthlyPressures } from '../sim/engine';
import type { ActionResult, GameState } from '../sim/types';
import { TrendCharts } from './TrendCharts';

interface Props {
  gameState: GameState;
  onApply: (next: GameState, result: ActionResult) => void;
}

export function EconomyPanel({ gameState, onApply }: Props) {
  const player = gameState.countries[gameState.playerId];
  const eco = player.economy;
  const breakdown = getEconomyBreakdown(gameState, gameState.playerId);
  const pressures = getMonthlyPressures(gameState);

  const totalBudgetPct =
    eco.budgets.servicesPct +
    eco.budgets.infraPct +
    eco.budgets.militaryPct +
    eco.budgets.subsidiesPct;
  const debtRatio = (eco.debtBn / Math.max(1, eco.gdpBn)) * 100;

  return (
    <div className="space-y-3 text-xs text-slate-200">
      <div className="grid grid-cols-3 gap-2 rounded border border-slate-700/80 bg-slate-900/70 p-2.5">
        <div>
          <div className="text-[10px] text-slate-400">GDP (Est.)</div>
          <div className="font-semibold text-slate-100">${eco.gdpBn.toFixed(1)}B</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Growth</div>
          <div className={`font-semibold ${eco.annualGrowthPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {eco.annualGrowthPct >= 0 ? '+' : ''}{eco.annualGrowthPct.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Inflation</div>
          <div className={`font-semibold ${eco.inflationPct > 20 ? 'text-rose-300' : 'text-slate-100'}`}>
            {eco.inflationPct.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Treasury</div>
          <div className="font-semibold text-emerald-300">${eco.treasuryBn.toFixed(2)}B</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Debt ({debtRatio.toFixed(0)}% GDP)</div>
          <div className={`font-semibold ${eco.inDefault ? 'text-rose-400' : 'text-slate-100'}`}>
            ${eco.debtBn.toFixed(1)}B {eco.inDefault ? '(DEFAULT)' : ''}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Unemployment</div>
          <div className="font-semibold text-slate-100">{eco.unemploymentPct.toFixed(1)}%</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded border border-slate-700/80 bg-slate-900/60 p-2.5">
        <div>
          <div className="text-[10px] text-slate-400">Energy Supply</div>
          <div className={`font-semibold ${eco.energySupply < 50 ? 'text-rose-300' : 'text-sky-300'}`}>
            {Math.round(eco.energySupply)}/100
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Goods Supply</div>
          <div className={`font-semibold ${eco.goodsSupply < 50 ? 'text-rose-300' : 'text-teal-300'}`}>
            {Math.round(eco.goodsSupply)}/100
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Infra Grade</div>
          <div className="font-semibold text-amber-300">
            {eco.infraGrade} ({Math.round(eco.infraScore)})
          </div>
        </div>
      </div>

      {/* Tax & Budget Levers */}
      <section className="space-y-2.5 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Fiscal &amp; Budget Levers
          </h3>
          <span className={`text-[10px] ${totalBudgetPct > eco.taxRatePct ? 'text-rose-300' : 'text-emerald-300'}`}>
            Spend {totalBudgetPct}% vs Tax {eco.taxRatePct}%
          </span>
        </div>

        <div>
          <div className="mb-1 flex justify-between">
            <span>Effective Tax Rate</span>
            <span className="font-mono text-amber-300">{eco.taxRatePct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={65}
            value={eco.taxRatePct}
            onChange={(e) => {
              const { state, result } = setTaxRate(gameState, Number(e.target.value));
              onApply(state, result);
            }}
            className="w-full accent-amber-400"
          />
        </div>

        {(
          [
            ['servicesPct', 'Public Services & Welfare', 5, 45],
            ['infraPct', 'Infrastructure & Living Standards', 2, 35],
            ['militaryPct', 'Military & Security', 1, 35],
            ['subsidiesPct', 'Transition & Price Subsidies', 0, 35],
          ] as const
        ).map(([key, label, min, max]) => (
          <div key={key}>
            <div className="mb-1 flex justify-between">
              <span>{label}</span>
              <span className="font-mono text-slate-200">{eco.budgets[key]}%</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={eco.budgets[key]}
              onChange={(e) => {
                const nextBudgets = { ...eco.budgets, [key]: Number(e.target.value) };
                const { state, result } = setBudgetAllocation(gameState, nextBudgets);
                onApply(state, result);
              }}
              className="w-full accent-teal-400"
            />
          </div>
        ))}
      </section>

      {/* Debt Management */}
      <section className="space-y-2 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Treasury &amp; Sovereign Debt
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => {
              const amt = gameState.playerId === 'lithuania_1990' ? 0.5 : 10;
              const { state, result } = borrowOrRepayDebt(gameState, amt);
              onApply(state, result);
            }}
            className="flex-1 rounded bg-slate-800 px-2 py-1.5 hover:bg-slate-700"
          >
            Issue Bonds (+${gameState.playerId === 'lithuania_1990' ? '0.5B' : '10B'})
          </button>
          <button
            onClick={() => {
              const amt = gameState.playerId === 'lithuania_1990' ? -0.5 : -10;
              const { state, result } = borrowOrRepayDebt(gameState, amt);
              onApply(state, result);
            }}
            className="flex-1 rounded bg-slate-800 px-2 py-1.5 hover:bg-slate-700"
          >
            Repay Debt (-${gameState.playerId === 'lithuania_1990' ? '0.5B' : '10B'})
          </button>
        </div>
        {(eco.inDefault || debtRatio >= 90) && (
          <button
            onClick={() => {
              const { state, result } = restructureDebt(gameState);
              onApply(state, result);
            }}
            className="w-full rounded bg-rose-700 px-2 py-1.5 font-medium text-white hover:bg-rose-600"
          >
            Restructure Sovereign Debt (15 PC)
          </button>
        )}
      </section>

      {/* Monthly Fiscal Breakdown */}
      <section className="space-y-1.5 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Monthly Cash Flow
          </h3>
          <span className={`font-mono font-semibold ${breakdown.netBalanceBn >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {breakdown.netBalanceBn >= 0 ? '+' : ''}${breakdown.netBalanceBn.toFixed(2)}B / mo
          </span>
        </div>
        {breakdown.withheldRevenuePct > 0 && (
          <div className="rounded bg-rose-500/15 px-2 py-1 text-[10px] text-rose-300">
            Rebellious republics are withholding {breakdown.withheldRevenuePct}% of Union tax revenue!
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 text-[10px]">
          <div>
            <span className="text-slate-400">Revenue</span>
            <div className="font-mono text-emerald-300">+${breakdown.revenueBn.toFixed(2)}B</div>
          </div>
          <div>
            <span className="text-slate-400">Programs</span>
            <div className="font-mono text-slate-200">-${breakdown.programSpendBn.toFixed(2)}B</div>
          </div>
          <div>
            <span className="text-slate-400">Interest</span>
            <div className="font-mono text-amber-300">-${breakdown.interestBn.toFixed(2)}B</div>
          </div>
        </div>
      </section>

      {/* Active Monthly Pressures */}
      <section className="space-y-1.5 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Active Monthly Pressures
        </h3>
        <div className="space-y-1">
          {pressures.map((p, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-between rounded px-2 py-1 text-[10px] ${
                p.severity === 'bad'
                  ? 'bg-rose-500/15 text-rose-200'
                  : p.severity === 'warn'
                    ? 'bg-amber-500/15 text-amber-200'
                    : 'bg-emerald-500/15 text-emerald-200'
              }`}
            >
              <span className="font-semibold">{p.label}</span>
              <span>{p.impact}</span>
            </div>
          ))}
        </div>
      </section>

      <TrendCharts snapshots={gameState.historySnapshots ?? []} />

      <p className="text-[10px] leading-relaxed text-slate-400">{eco.dataNote}</p>
    </div>
  );
}
