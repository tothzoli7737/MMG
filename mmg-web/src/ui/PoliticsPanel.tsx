import { useState } from 'react';
import {
  callReferendum,
  callSnapElection,
  createCustomFaction,
  enactConstitution,
  orderSecurityCrackdown,
  setPolicyAxis,
  shiftFactionPlatform,
  toggleFactionInGovernment,
  type ReferendumTopic,
} from '../sim/actions';
import type {
  ActionResult,
  CentralizationModel,
  ConstitutionType,
  ElectoralSystem,
  GameState,
  MilitaryPosture,
  OwnershipModel,
} from '../sim/types';

interface Props {
  gameState: GameState;
  onApply: (next: GameState, result: ActionResult) => void;
}

export function PoliticsPanel({ gameState, onApply }: Props) {
  const player = gameState.countries[gameState.playerId];
  const pol = player.politics;

  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyTag, setNewPartyTag] = useState('');
  const [newPartyOwner, setNewPartyOwner] = useState<OwnershipModel>('mixed');
  const [newPartyLib, setNewPartyLib] = useState(75);

  const handleAxis = (
    axis: Parameters<typeof setPolicyAxis>[1],
    val: Parameters<typeof setPolicyAxis>[2]
  ) => {
    const { state, result } = setPolicyAxis(gameState, axis, val);
    onApply(state, result);
  };

  const constitutions: { id: ConstitutionType; label: string }[] = [
    { id: 'parliamentary_democracy', label: 'Parliamentary Democracy' },
    { id: 'presidential_republic', label: 'Presidential Republic' },
    { id: 'confederation', label: 'Sovereign Confederation' },
    { id: 'soviet_one_party', label: 'Soviet System' },
    { id: 'authoritarian_emergency', label: 'Emergency Decree Rule' },
  ];

  return (
    <div className="space-y-4 text-xs text-slate-200">
      <div className="grid grid-cols-4 gap-2 rounded border border-slate-700/80 bg-slate-900/70 p-2.5">
        <div>
          <div className="text-[10px] text-slate-400">Stability</div>
          <div className="font-semibold text-slate-100">{Math.round(pol.stability)}/100</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Legitimacy</div>
          <div className="font-semibold text-slate-100">{Math.round(pol.legitimacy)}/100</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Army Loyalty</div>
          <div className="font-semibold text-slate-100">{Math.round(pol.armyLoyalty)}/100</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Pol. Capital</div>
          <div className="font-semibold text-amber-300">{Math.round(pol.politicalCapital)}</div>
        </div>
      </div>

      {/* Policy Axes */}
      <section className="space-y-2 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          State &amp; Policy Axes (10 PC per structural shift)
        </h3>

        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Economic Ownership</span>
            <span className="font-medium capitalize text-amber-300">{pol.axes.ownership}</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['state', 'mixed', 'private'] as OwnershipModel[]).map((m) => (
              <button
                key={m}
                onClick={() => handleAxis('ownership', m)}
                className={`rounded px-2 py-1 capitalize transition ${
                  pol.axes.ownership === m
                    ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/60'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Centralization</span>
            <span className="font-medium capitalize text-amber-300">{pol.axes.centralization}</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(['unitary', 'federal', 'confederal', 'decentralized'] as CentralizationModel[]).map((m) => (
              <button
                key={m}
                onClick={() => handleAxis('centralization', m)}
                className={`rounded px-2 py-1 capitalize transition ${
                  pol.axes.centralization === m
                    ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/60'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Civil Liberties (5 PC)</span>
            <span className="font-medium text-amber-300">{Math.round(pol.axes.civilLiberties)}/100</span>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => handleAxis('civilLiberties', pol.axes.civilLiberties - 15)}
              className="flex-1 rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
            >
              Restrict (-15)
            </button>
            <button
              onClick={() => handleAxis('civilLiberties', pol.axes.civilLiberties + 15)}
              className="flex-1 rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
            >
              Expand (+15)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[11px] text-slate-400">Electoral Rules</div>
            <select
              value={pol.axes.electoralSystem}
              onChange={(e) => handleAxis('electoralSystem', e.target.value as ElectoralSystem)}
              className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
            >
              <option value="one_party">One-Party</option>
              <option value="managed">Managed</option>
              <option value="multiparty">Multiparty</option>
              <option value="direct_assembly">Direct Assembly</option>
            </select>
          </div>
          <div>
            <div className="mb-1 text-[11px] text-slate-400">Military Posture</div>
            <select
              value={pol.axes.militaryPosture}
              onChange={(e) => handleAxis('militaryPosture', e.target.value as MilitaryPosture)}
              className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
            >
              <option value="pacifist">Pacifist</option>
              <option value="defensive">Defensive</option>
              <option value="interventionist">Interventionist</option>
            </select>
          </div>
        </div>
      </section>

      {/* Constitution & State Actions */}
      <section className="space-y-2 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Constitution &amp; Executive Actions
          </h3>
          <span className="text-[10px] text-amber-300">20 PC to rewrite</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {constitutions.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                const { state, result } = enactConstitution(gameState, c.id);
                onApply(state, result);
              }}
              className={`rounded px-2 py-1 text-[11px] transition ${
                pol.constitution === c.id
                  ? 'bg-teal-500/25 text-teal-200 ring-1 ring-teal-400/60'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => {
              const { state, result } = callSnapElection(gameState);
              onApply(state, result);
            }}
            title="Reallocates seats by popularity, +8 Legitimacy, -6 Unrest (10 PC)"
            className="flex-1 rounded bg-sky-700/80 px-2 py-1.5 font-medium text-white hover:bg-sky-600"
          >
            Snap Election (10 PC · +8 Legit)
          </button>
          <button
            onClick={() => {
              const { state, result } = orderSecurityCrackdown(gameState);
              onApply(state, result);
            }}
            title="Suppresses -16 Unrest, cuts -14 Liberties & -10 Legitimacy; fails if Army Loyalty < 42"
            className="flex-1 rounded bg-rose-800/80 px-2 py-1.5 font-medium text-white hover:bg-rose-700"
          >
            Crackdown (10 PC · -16 Unrest)
          </button>
        </div>
        <div className="space-y-1 border-t border-slate-800 pt-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            National Referendum (12 PC)
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px]">
            {(
              [
                ['sovereignty_mandate', 'Sovereignty Mandate'],
                ['confederal_union', 'Union / Confederal'],
                ['market_transition', 'Market Reform'],
                ['eu_nato_mandate', 'EU / NATO Mandate'],
              ] as [ReferendumTopic, string][]
            ).map(([topic, label]) => (
              <button
                key={topic}
                onClick={() => {
                  const { state, result } = callReferendum(gameState, topic);
                  onApply(state, result);
                }}
                className="rounded bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-[10px] text-slate-400">
          State axes directly govern goods supply, republic unrest, bloc eligibility (EU/NATO require Multiparty &amp; Lib ≥ 68), and election mechanics.
        </div>
      </section>

      {/* Editable Parties & Factions */}
      <section className="space-y-2 rounded border border-slate-700/80 bg-slate-900/60 p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Parties &amp; Factions (Editable Platforms)
          </h3>
          {(() => {
            const govSeats = pol.factions.filter((f) => f.inGovernment).reduce((a, f) => a + f.seatShare, 0);
            return (
              <span className={`text-[10px] font-semibold ${govSeats >= 50 ? 'text-emerald-300' : 'text-rose-300'}`}>
                Gov: {govSeats}% {govSeats >= 50 ? '(Majority)' : '(Minority)'}
              </span>
            );
          })()}
        </div>

        {/* Visual Coalition Seat Bar */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          {pol.factions.map((f) => (
            <div
              key={f.id}
              title={`${f.shortName}: ${f.seatShare}% (${f.inGovernment ? 'Gov' : 'Opp'})`}
              style={{ width: `${Math.max(2, f.seatShare)}%` }}
              className={f.inGovernment ? 'border-r border-slate-950 bg-emerald-500/80' : 'border-r border-slate-950 bg-slate-600/70'}
            />
          ))}
        </div>
        <div className="space-y-2">
          {pol.factions.map((f) => (
            <div key={f.id} className="rounded border border-slate-800 bg-slate-950/60 p-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-100">{f.name}</span>
                  <span className="ml-2 text-[10px] text-slate-400">
                    Seats {f.seatShare}% · Pop {f.popularity.toFixed(0)}%
                  </span>
                </div>
                <button
                  onClick={() => {
                    const { state, result } = toggleFactionInGovernment(gameState, f.id);
                    onApply(state, result);
                  }}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                    f.inGovernment
                      ? 'bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f.inGovernment ? 'In Coalition' : 'Add to Gov (6 PC)'}
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                <span className="text-slate-400">Pivot platform (8 PC):</span>
                {(['state', 'mixed', 'private'] as OwnershipModel[]).map((own) => (
                  <button
                    key={own}
                    onClick={() => {
                      const { state, result } = shiftFactionPlatform(gameState, f.id, { ownership: own });
                      onApply(state, result);
                    }}
                    className={`rounded px-1.5 py-0.5 capitalize ${
                      f.stances.ownership === own
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {own}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const nextLib = f.stances.libertiesTarget >= 60 ? 25 : 82;
                    const { state, result } = shiftFactionPlatform(gameState, f.id, {
                      libertiesTarget: nextLib,
                    });
                    onApply(state, result);
                  }}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 hover:bg-slate-700"
                >
                  Lib:{f.stances.libertiesTarget}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Create new custom faction */}
        <div className="space-y-1.5 border-t border-slate-800 pt-2">
          <div className="text-[11px] font-medium text-slate-300">Found New Political Movement (12 PC)</div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newPartyName}
              onChange={(e) => setNewPartyName(e.target.value)}
              placeholder="Movement name"
              className="flex-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={newPartyTag}
              onChange={(e) => setNewPartyTag(e.target.value)}
              placeholder="Tag"
              className="w-16 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={newPartyOwner}
              onChange={(e) => setNewPartyOwner(e.target.value as OwnershipModel)}
              className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
            >
              <option value="state">State Eco</option>
              <option value="mixed">Mixed Eco</option>
              <option value="private">Private Eco</option>
            </select>
            <label className="flex items-center gap-1 text-[10px] text-slate-400">
              Lib {newPartyLib}
              <input
                type="range"
                min={10}
                max={95}
                value={newPartyLib}
                onChange={(e) => setNewPartyLib(Number(e.target.value))}
                className="w-16"
              />
            </label>
            <button
              onClick={() => {
                const { state, result } = createCustomFaction(gameState, newPartyName, newPartyTag, {
                  ownership: newPartyOwner,
                  libertiesTarget: newPartyLib,
                  centralization: pol.axes.centralization,
                  militaryPosture: 'defensive',
                });
                if (result.ok) {
                  setNewPartyName('');
                  setNewPartyTag('');
                }
                onApply(state, result);
              }}
              className="ml-auto rounded bg-amber-600 px-2.5 py-1 font-medium text-slate-950 hover:bg-amber-500"
            >
              Found
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
