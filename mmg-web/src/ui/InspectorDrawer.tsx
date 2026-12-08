import { X } from 'lucide-react';
import {
  negotiateRepublic,
  seekRecognition,
  toggleEnergyDeal,
  toggleSanctions,
  toggleTradePact,
} from '../sim/actions';
import type { ActionResult, GameState } from '../sim/types';
import type { EntityRecord } from '../map/geoData';

interface Props {
  entity: EntityRecord | null;
  gameState: GameState;
  onClose: () => void;
  onApply: (next: GameState, result: ActionResult) => void;
}

export function InspectorDrawer({ entity, gameState, onClose, onApply }: Props) {
  if (!entity) return null;

  const simCountry = gameState.countries[entity.id];
  const simRepublic = gameState.republics[entity.id];
  const rel = gameState.relations[entity.id];
  const isPlayer = entity.id === gameState.playerId;
  const displayName = simCountry?.name ?? simRepublic?.name ?? entity.common_name;
  const isLithuaniaIndependent =
    gameState.playerId === 'lithuania_1990' &&
    gameState.republics['lithuania_1990']?.status === 'independent';

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-900/95 text-xs text-slate-200 shadow-2xl">
      <div className="flex items-start justify-between border-b border-slate-800 px-3.5 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-100">{displayName}</h2>
            {isPlayer && (
              <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                PLAYER
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">{entity.official_name}</div>
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          aria-label="Close dossier"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          <span className="rounded bg-slate-800 px-2 py-0.5 capitalize text-slate-300">
            {entity.sovereignty.replace(/_/g, ' ')}
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 capitalize text-slate-300">
            {entity.administration.replace(/_/g, ' ')}
          </span>
          {entity.disputed && (
            <span className="rounded bg-amber-600/30 px-2 py-0.5 text-amber-200">Contested</span>
          )}
        </div>

        <p className="leading-relaxed text-slate-300">{entity.briefing}</p>

        {simRepublic && (
          <div className="space-y-2 rounded border border-slate-700/80 bg-slate-950/60 p-2.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Republic Status</span>
              <span className="font-semibold capitalize text-amber-300">
                {simRepublic.status.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] text-slate-400">Pop</div>
                <div className="font-semibold">{simRepublic.populationM}M</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Unrest</div>
                <div className="font-semibold text-rose-300">{Math.round(simRepublic.unrest)}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Separatism</div>
                <div className="font-semibold text-amber-300">{Math.round(simRepublic.proIndependence)}%</div>
              </div>
            </div>
            {gameState.playerId === 'ussr_1990' && (
              <div className="grid grid-cols-2 gap-1 pt-1 text-[10px]">
                <button
                  onClick={() => {
                    const { state, result } = negotiateRepublic(gameState, simRepublic.id, 'confederation');
                    onApply(state, result);
                  }}
                  className="rounded bg-teal-700/70 px-2 py-1 hover:bg-teal-600"
                >
                  Confederate (8 PC)
                </button>
                <button
                  onClick={() => {
                    const { state, result } = negotiateRepublic(
                      gameState,
                      simRepublic.id,
                      simRepublic.blockadedByMoscow ? 'lift_blockade' : 'blockade'
                    );
                    onApply(state, result);
                  }}
                  className="rounded bg-amber-800/70 px-2 py-1 hover:bg-amber-700"
                >
                  {simRepublic.blockadedByMoscow ? 'Lift Blockade' : 'Blockade'}
                </button>
                <button
                  onClick={() => {
                    const { state, result } = negotiateRepublic(
                      gameState,
                      simRepublic.id,
                      'recognize_independence'
                    );
                    onApply(state, result);
                  }}
                  className="col-span-2 rounded bg-emerald-800/70 px-2 py-1 hover:bg-emerald-700"
                >
                  Recognize Independence
                </button>
              </div>
            )}
          </div>
        )}

        {simCountry && (
          <div className="space-y-2 rounded border border-slate-700/80 bg-slate-950/60 p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              National Snapshot
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="text-[10px] text-slate-400">GDP (Est.)</div>
                <div className="font-semibold">${simCountry.economy.gdpBn.toFixed(1)}B</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Population</div>
                <div className="font-semibold">{simCountry.economy.populationM.toFixed(1)}M</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Stability</div>
                <div className="font-semibold">{Math.round(simCountry.politics.stability)}/100</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Civil Liberties</div>
                <div className="font-semibold">{Math.round(simCountry.politics.axes.civilLiberties)}/100</div>
              </div>
            </div>
            {simCountry.blocs.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {simCountry.blocs.map((b) => (
                  <span key={b} className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] uppercase text-sky-200">
                    {b.replace('_', ' ')}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {rel && !isPlayer && (
          <div className="space-y-2 rounded border border-slate-700/80 bg-slate-950/60 p-2.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Bilateral Stance</span>
              <span className="font-mono font-bold text-slate-100">
                {rel.stance > 0 ? `+${Math.round(rel.stance)}` : Math.round(rel.stance)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              {gameState.playerId === 'lithuania_1990' && !isLithuaniaIndependent && !rel.recognizedPlayer && (
                <button
                  onClick={() => {
                    const { state, result } = seekRecognition(gameState, rel.targetId);
                    onApply(state, result);
                  }}
                  className="col-span-2 rounded bg-amber-600 px-2 py-1 font-medium text-slate-950 hover:bg-amber-500"
                >
                  Seek Recognition (5 PC)
                </button>
              )}
              <button
                onClick={() => {
                  const { state, result } = toggleTradePact(gameState, rel.targetId);
                  onApply(state, result);
                }}
                className="rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
              >
                {rel.tradePact ? 'End Trade' : 'Trade Pact'}
              </button>
              <button
                onClick={() => {
                  const { state, result } = toggleEnergyDeal(gameState, rel.targetId);
                  onApply(state, result);
                }}
                className="rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
              >
                {rel.energyDeal ? 'End Energy' : 'Energy Deal'}
              </button>
              <button
                onClick={() => {
                  const { state, result } = toggleSanctions(gameState, rel.targetId, !rel.sanctionsOnTarget);
                  onApply(state, result);
                }}
                className="col-span-2 rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
              >
                {rel.sanctionsOnTarget ? 'Lift Sanctions' : 'Impose Sanctions'}
              </button>
            </div>
          </div>
        )}

        {!simCountry && !simRepublic && (
          <div className="rounded border border-slate-800 bg-slate-950/50 p-2.5 text-[11px] text-slate-400">
            Tier-2 background state: represented on the 1990 political map without active bilateral gameplay levers in v1.
          </div>
        )}

        {entity.confidence_notes.length > 0 && (
          <div className="space-y-1 border-t border-slate-800 pt-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Data &amp; Geometry Notes
            </div>
            {entity.confidence_notes.map((note, idx) => (
              <p key={idx} className="text-[10px] leading-snug text-slate-400">
                • {note}
              </p>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
