import { useMemo, useState } from 'react';
import { ArrowUpDown, X } from 'lucide-react';
import type { GameState } from '../sim/types';

interface Props {
  gameState: GameState;
  onFocusEntity: (entityId: string) => void;
  onClose: () => void;
}

type SortKey = 'name' | 'gdpBn' | 'populationM' | 'stability' | 'liberties' | 'stance';

export function WorldLedgerModal({ gameState, onFocusEntity, onClose }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('gdpBn');
  const [sortDesc, setSortDesc] = useState(true);
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = Object.values(gameState.countries)
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({
        id: c.id,
        name: c.name,
        isPlayer: c.id === gameState.playerId,
        gdpBn: c.economy.gdpBn,
        populationM: c.economy.populationM,
        stability: c.politics.stability,
        liberties: c.politics.axes.civilLiberties,
        blocs: c.blocs,
        stance: c.id === gameState.playerId ? 100 : (gameState.relations[c.id]?.stance ?? 0),
      }));

    list.sort((a, b) => {
      const dir = sortDesc ? -1 : 1;
      if (sortKey === 'name') return a.name.localeCompare(b.name) * (sortDesc ? 1 : -1);
      return (a[sortKey] - b[sortKey]) * dir;
    });
    return list;
  }, [gameState.countries, gameState.relations, gameState.playerId, sortKey, sortDesc, query]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDesc((d) => !d);
    } else {
      setSortKey(key);
      setSortDesc(key !== 'name');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-xs">
      <div className="flex h-[80vh] w-full max-w-4xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-100">World Ledger ({rows.length} Countries)</h2>
            <p className="text-[11px] text-slate-400">
              Live simulation data across all active states. Click any country to inspect on the map.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter country..."
              className="w-48 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs placeholder:text-slate-500"
            />
            <button
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close World Ledger"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-slate-950 text-[11px] text-slate-400">
              <tr>
                {(
                  [
                    ['name', 'Country'],
                    ['gdpBn', 'GDP ($B)'],
                    ['populationM', 'Pop (M)'],
                    ['stability', 'Stability'],
                    ['liberties', 'Liberties'],
                    ['stance', 'Stance'],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <th key={key} className="border-b border-slate-800 px-4 py-2 font-semibold">
                    <button
                      onClick={() => toggleSort(key)}
                      className="inline-flex items-center gap-1 hover:text-amber-300"
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                ))}
                <th className="border-b border-slate-800 px-4 py-2 font-semibold">Blocs</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => {
                    onFocusEntity(r.id);
                    onClose();
                  }}
                  className={`cursor-pointer border-b border-slate-800/60 transition hover:bg-slate-800/70 ${
                    r.isPlayer ? 'bg-amber-500/10' : ''
                  }`}
                >
                  <td className="px-4 py-2 font-semibold text-slate-100">
                    {r.name}
                    {r.isPlayer && (
                      <span className="ml-2 rounded bg-amber-500/25 px-1.5 py-0.5 text-[9px] text-amber-200">
                        YOU
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 font-mono">${r.gdpBn.toFixed(1)}B</td>
                  <td className="px-4 py-2 font-mono">{r.populationM.toFixed(1)}M</td>
                  <td className="px-4 py-2 font-mono">{Math.round(r.stability)}</td>
                  <td className="px-4 py-2 font-mono">{Math.round(r.liberties)}</td>
                  <td className="px-4 py-2 font-mono">
                    {r.isPlayer ? '—' : r.stance > 0 ? `+${Math.round(r.stance)}` : Math.round(r.stance)}
                  </td>
                  <td className="px-4 py-2 text-[10px] uppercase text-sky-300">
                    {r.blocs.length > 0 ? r.blocs.join(', ').replace(/_/g, ' ') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
