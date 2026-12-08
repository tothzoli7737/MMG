import { buildCampaignSummary } from '../sim/engine';
import type { GameState } from '../sim/types';

interface Props {
  gameState: GameState;
  onContinueEndless: () => void;
  onExportJson: () => void;
  onMainMenu: () => void;
}

export function CampaignSummaryModal({
  gameState,
  onContinueEndless,
  onExportJson,
  onMainMenu,
}: Props) {
  const summary = buildCampaignSummary(gameState);
  const gdpDeltaPct = ((summary.endGdpBn - summary.startGdpBn) / Math.max(0.1, summary.startGdpBn)) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
          11 March 1990 — 31 December 2005
        </div>
        <h2 className="mt-1 text-2xl font-bold text-slate-50">
          {summary.playerName}: Core Era Complete
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          No predetermined victory screen—here is how your political and diplomatic choices shaped the post-1990 era.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs">
          <div>
            <div className="text-[10px] text-slate-400">GDP (1990 → 2005)</div>
            <div className="font-semibold text-slate-100">
              ${summary.startGdpBn.toFixed(1)}B → ${summary.endGdpBn.toFixed(1)}B
            </div>
            <div className={`text-[10px] ${gdpDeltaPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {gdpDeltaPct >= 0 ? '+' : ''}{gdpDeltaPct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Stability / Legitimacy</div>
            <div className="font-semibold text-sky-300">
              {Math.round(summary.stability)} / {Math.round(summary.legitimacy)}
            </div>
            <div className="text-[10px] text-slate-400">
              Peak Inflation {summary.peakInflationPct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">
              {gameState.playerId === 'lithuania_1990' ? 'Recognitions' : 'Indep. Republics'}
            </div>
            <div className="font-semibold text-amber-300">
              {gameState.playerId === 'lithuania_1990'
                ? `${summary.recognitionsCount} Tier-1`
                : `${summary.independentRepublicsCount} / 15`}
            </div>
            <div className="text-[10px] uppercase text-slate-400">
              {summary.blocsJoined.length > 0 ? summary.blocsJoined.join(', ') : 'Non-Aligned'}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Recent Historical Highlights
          </div>
          <div className="max-h-36 space-y-1 overflow-y-auto rounded border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] text-slate-300">
            {summary.highlights.map((h, i) => (
              <div key={i} className="flex justify-between gap-2">
                <span>• {h.summary}</span>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {h.date.year}-{String(h.date.month).padStart(2, '0')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={onContinueEndless}
            className="flex-1 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Continue in Endless Sandbox
          </button>
          <button
            onClick={onExportJson}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium hover:bg-slate-700"
          >
            Export JSON
          </button>
          <button
            onClick={onMainMenu}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
