import { useState } from 'react';
import {
  applyOrLeaveBloc,
  declareOrEndWar,
  negotiatePeaceTreaty,
  negotiateRepublic,
  previewBlocEligibility,
  previewRecognition,
  proposeSecurityGuarantee,
  requestFinancialAid,
  seekRecognition,
  toggleEnergyDeal,
  toggleSanctions,
  toggleTradePact,
  type PeaceTerm,
} from '../sim/actions';
import { computeSovereigntyProgress } from '../sim/engine';
import type { ActionResult, BlocId, GameState } from '../sim/types';

interface Props {
  gameState: GameState;
  onApply: (next: GameState, result: ActionResult) => void;
  onFocusEntity: (entityId: string) => void;
}

const BLOC_LABELS: { id: BlocId; name: string }[] = [
  { id: 'eu', name: 'European Communities (EC/EU)' },
  { id: 'nato', name: 'NATO' },
  { id: 'new_union', name: 'New Union Treaty' },
  { id: 'warsaw_pact', name: 'Warsaw Pact' },
  { id: 'comecon', name: 'Comecon' },
];

export function DiplomacyPanel({ gameState, onApply, onFocusEntity }: Props) {
  const [tab, setTab] = useState<'bilateral' | 'blocs' | 'republics'>('bilateral');
  const [filter, setFilter] = useState<'all' | 'partners' | 'hostile'>('all');
  const [countrySearch, setCountrySearch] = useState('');
  const player = gameState.countries[gameState.playerId];
  const isLithuaniaIndependent =
    gameState.playerId === 'lithuania_1990' &&
    gameState.republics['lithuania_1990']?.status === 'independent';

  const allRelations = Object.values(gameState.relations).sort((a, b) => {
    const ca = gameState.countries[a.targetId];
    const cb = gameState.countries[b.targetId];
    const tierDiff = (ca?.tier === 'tier1' ? 0 : 1) - (cb?.tier === 'tier1' ? 0 : 1);
    if (tierDiff !== 0) return tierDiff;
    return b.stance - a.stance;
  });
  const tradeCount = allRelations.filter((r) => r.tradePact).length;
  const energyCount = allRelations.filter((r) => r.energyDeal).length;
  const guaranteeCount = allRelations.filter((r) => r.securityGuarantee).length;
  const hostileCount = allRelations.filter(
    (r) => r.atWar || r.sanctionsOnTarget || r.sanctionsFromTarget || r.blockadeFromTarget || r.blockadeOnTarget
  ).length;

  const q = countrySearch.trim().toLowerCase();
  const relations = allRelations
    .filter((r) => {
      const target = gameState.countries[r.targetId];
      if (!target) return false;
      if (q && !target.name.toLowerCase().includes(q)) return false;
      if (filter === 'partners') return r.recognizedPlayer || r.tradePact || r.energyDeal || r.securityGuarantee;
      if (filter === 'hostile') return r.atWar || r.sanctionsOnTarget || r.sanctionsFromTarget || r.blockadeFromTarget || r.stance < -20;
      return true;
    })
    .slice(0, q ? 40 : 25);

  return (
    <div className="space-y-3 text-xs text-slate-200">
      <div className="flex gap-1 rounded border border-slate-700 bg-slate-900 p-1">
        <button
          onClick={() => setTab('bilateral')}
          className={`flex-1 rounded py-1 font-medium ${tab === 'bilateral' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          Foreign Powers ({relations.length})
        </button>
        <button
          onClick={() => setTab('republics')}
          className={`flex-1 rounded py-1 font-medium ${tab === 'republics' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          15 Republics
        </button>
        <button
          onClick={() => setTab('blocs')}
          className={`flex-1 rounded py-1 font-medium ${tab === 'blocs' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          Blocs ({player.blocs.length})
        </button>
      </div>

      {gameState.playerId === 'lithuania_1990' && (() => {
        const sov = computeSovereigntyProgress(gameState);
        return (
          <div className="space-y-2 rounded border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px]">
            <div className="flex items-center justify-between font-semibold text-amber-200">
              <span>Path to Full Sovereignty</span>
              <span className="font-mono text-amber-300">{sov.scorePct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${sov.scorePct}%` }}
              />
            </div>
            <div className="space-y-1 text-[10px]">
              {sov.milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <span className={m.done ? 'text-emerald-300' : 'text-slate-300'}>
                    {m.done ? '✓' : '○'} {m.label}
                  </span>
                  <span className="shrink-0 font-mono text-slate-400">{m.detail}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {isLithuaniaIndependent && (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
          <strong>Sovereign Independence Secured:</strong> Global recognition achieved. Focus on bilateral trade, energy security, and EU / NATO accession.
        </div>
      )}

      {tab === 'bilateral' && (
        <div className="space-y-2">
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder={`Search all ${allRelations.length} countries...`}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs placeholder:text-slate-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-1 rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[10px] text-slate-300">
            <span>
              Trade <strong className="text-teal-300">{tradeCount}</strong> · Energy{' '}
              <strong className="text-sky-300">{energyCount}</strong> · Guarantees{' '}
              <strong className="text-indigo-300">{guaranteeCount}</strong> · Hostile{' '}
              <strong className="text-rose-300">{hostileCount}</strong>
            </span>
            <div className="flex gap-1">
              {(['all', 'partners', 'hostile'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded px-1.5 py-0.5 capitalize ${
                    filter === f ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          {relations.map((rel) => {
            const target = gameState.countries[rel.targetId];
            if (!target) return null;
            return (
              <div key={rel.targetId} className="rounded border border-slate-700/80 bg-slate-900/70 p-2.5">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => onFocusEntity(rel.targetId)}
                    className="font-semibold text-slate-100 hover:text-amber-300"
                  >
                    {target.name}
                  </button>
                  <div className="flex items-center gap-1.5">
                    {rel.recognizedPlayer && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        Recognized
                      </span>
                    )}
                    {rel.atWar && (
                      <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] text-rose-300">
                        AT WAR ({Math.round(rel.warScore)})
                      </span>
                    )}
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        rel.stance >= 30 ? 'text-emerald-300' : rel.stance <= -25 ? 'text-rose-300' : 'text-slate-300'
                      }`}
                    >
                      {rel.stance > 0 ? `+${Math.round(rel.stance)}` : Math.round(rel.stance)}
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                  {gameState.playerId === 'lithuania_1990' && !isLithuaniaIndependent && !rel.recognizedPlayer && (() => {
                    const prev = previewRecognition(gameState, rel.targetId);
                    const badgeClass =
                      prev.likelihood === 'Likely'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : prev.likelihood === 'Uncertain'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-slate-800 text-slate-400';
                    return (
                      <div className="mb-1 flex w-full items-center justify-between gap-2 rounded bg-slate-950/70 px-2 py-1">
                        <span className={`rounded px-1.5 py-0.5 font-medium ${badgeClass}`}>
                          {prev.likelihood} ({prev.score}/{prev.threshold})
                        </span>
                        <button
                          onClick={() => {
                            const { state, result } = seekRecognition(gameState, rel.targetId);
                            onApply(state, result);
                          }}
                          className="rounded bg-amber-600/90 px-2 py-0.5 font-medium text-slate-950 hover:bg-amber-500"
                        >
                          Seek Recognition (5 PC)
                        </button>
                      </div>
                    );
                  })()}
                  <button
                    onClick={() => {
                      const { state, result } = toggleTradePact(gameState, rel.targetId);
                      onApply(state, result);
                    }}
                    className={`rounded px-2 py-1 ${
                      rel.tradePact ? 'bg-teal-600/35 text-teal-200 ring-1 ring-teal-500/50' : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    {rel.tradePact ? 'Trade Active' : 'Trade Pact'}
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = toggleEnergyDeal(gameState, rel.targetId);
                      onApply(state, result);
                    }}
                    className={`rounded px-2 py-1 ${
                      rel.energyDeal ? 'bg-sky-600/35 text-sky-200 ring-1 ring-sky-500/50' : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    {rel.energyDeal ? 'Energy Active' : 'Energy Deal'}
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = requestFinancialAid(gameState, rel.targetId);
                      onApply(state, result);
                    }}
                    className="rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
                  >
                    Credit Line
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = proposeSecurityGuarantee(gameState, rel.targetId);
                      onApply(state, result);
                    }}
                    className={`rounded px-2 py-1 ${
                      rel.securityGuarantee ? 'bg-indigo-500/30 text-indigo-200' : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    {rel.securityGuarantee ? 'Guaranteed' : 'Guarantee'}
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = toggleSanctions(gameState, rel.targetId, !rel.sanctionsOnTarget);
                      onApply(state, result);
                    }}
                    className={`rounded px-2 py-1 ${
                      rel.sanctionsOnTarget ? 'bg-rose-600/40 text-rose-200' : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    {rel.sanctionsOnTarget ? 'Lift Sanctions' : 'Sanction'}
                  </button>
                  {!rel.atWar ? (
                    <button
                      onClick={() => {
                        const { state, result } = declareOrEndWar(gameState, rel.targetId, true);
                        onApply(state, result);
                      }}
                      title={
                        target.blocs.some((b) => b === 'nato' || b === 'warsaw_pact' || b === 'eu')
                          ? 'Warning: Target has bloc allies who will impose sanctions!'
                          : 'Initiate armed conflict'
                      }
                      className="rounded bg-rose-900/60 px-2 py-1 text-rose-200 hover:bg-rose-800"
                    >
                      War
                    </button>
                  ) : (
                    <div className="mt-1 flex w-full flex-wrap gap-1 border-t border-rose-900/40 pt-1">
                      <span className="mr-1 text-[10px] text-rose-300">Peace Terms:</span>
                      {(
                        [
                          ['white_peace', 'White Peace'],
                          ['reparations', 'Reparations (+15 WS)'],
                          ['trade_access', 'Trade Access (+10 WS)'],
                          ['force_recognition', 'Force Recog (+25 WS)'],
                        ] as [PeaceTerm, string][]
                      ).map(([term, label]) => (
                        <button
                          key={term}
                          onClick={() => {
                            const { state, result } = negotiatePeaceTreaty(gameState, rel.targetId, term);
                            onApply(state, result);
                          }}
                          className="rounded bg-emerald-800/70 px-1.5 py-0.5 text-[10px] text-emerald-100 hover:bg-emerald-700"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'republics' && (
        <div className="space-y-2">
          {Object.values(gameState.republics).map((rep) => (
            <div key={rep.id} className="rounded border border-slate-700/80 bg-slate-900/70 p-2.5">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => onFocusEntity(rep.id)}
                  className="font-semibold text-slate-100 hover:text-amber-300"
                >
                  {rep.name}
                </button>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] capitalize text-amber-300">
                  {rep.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="mt-1 flex gap-3 text-[10px] text-slate-400">
                <span>Pop {rep.populationM}M</span>
                <span>Unrest {Math.round(rep.unrest)}%</span>
                <span>Separatism {Math.round(rep.proIndependence)}%</span>
                {rep.blockadedByMoscow && <span className="font-semibold text-rose-400">BLOCKADED</span>}
              </div>
              {gameState.playerId === 'ussr_1990' && (
                <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                  <button
                    onClick={() => {
                      const { state, result } = negotiateRepublic(gameState, rep.id, 'autonomy');
                      onApply(state, result);
                    }}
                    className="rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
                  >
                    Autonomy (8 PC)
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = negotiateRepublic(gameState, rep.id, 'confederation');
                      onApply(state, result);
                    }}
                    className="rounded bg-teal-700/60 px-2 py-1 hover:bg-teal-600"
                  >
                    Confederate (8 PC)
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = negotiateRepublic(
                        gameState,
                        rep.id,
                        rep.blockadedByMoscow ? 'lift_blockade' : 'blockade'
                      );
                      onApply(state, result);
                    }}
                    className="rounded bg-amber-800/70 px-2 py-1 hover:bg-amber-700"
                  >
                    {rep.blockadedByMoscow ? 'Lift Blockade' : 'Blockade'}
                  </button>
                  <button
                    onClick={() => {
                      const { state, result } = negotiateRepublic(gameState, rep.id, 'recognize_independence');
                      onApply(state, result);
                    }}
                    className="rounded bg-emerald-800/70 px-2 py-1 hover:bg-emerald-700"
                  >
                    Recognize Independence
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'blocs' && (
        <div className="space-y-2">
          {BLOC_LABELS.map((b) => {
            const isMember = player.blocs.includes(b.id);
            const memberCount = gameState.blocMembers[b.id]?.length ?? 0;
            const elig = previewBlocEligibility(gameState, b.id);
            return (
              <div key={b.id} className="rounded border border-slate-700/80 bg-slate-900/70 p-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-100">{b.name}</div>
                    <div className="text-[10px] text-slate-400">{memberCount} active members</div>
                  </div>
                  <button
                    onClick={() => {
                      const { state, result } = applyOrLeaveBloc(gameState, b.id, !isMember);
                      onApply(state, result);
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                      isMember
                        ? 'bg-rose-800/70 text-rose-100 hover:bg-rose-700'
                        : elig.eligible
                          ? 'bg-sky-700 text-white hover:bg-sky-600'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {isMember ? 'Withdraw' : 'Apply / Join'}
                  </button>
                </div>
                {!isMember && elig.reasons.length > 0 && (
                  <div className="mt-1.5 text-[10px] text-amber-300/90">
                    Requires: {elig.reasons.join(' · ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
