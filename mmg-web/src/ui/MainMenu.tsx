import { useRef, useState } from 'react';
import type { PlayableCountryId } from '../sim/types';
import type { SaveSlot } from '../persistence/saves';

interface Props {
  saves: SaveSlot[];
  onStartNew: (countryId: PlayableCountryId) => void;
  onLoadSave: (slot: SaveSlot) => void;
  onImportJson: (file: File) => void;
  onDeleteSave: (id: string) => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  saves,
  onStartNew,
  onLoadSave,
  onImportJson,
  onDeleteSave,
  onOpenSettings,
}: Props) {
  const [view, setView] = useState<'home' | 'new' | 'load' | 'credits'>('home');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestSave = saves[0] ?? null;

  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-950 bg-[radial-gradient(ellipse_at_top,_#1e293b_0%,_#020617_70%)] p-6 text-slate-100">
      <div className="w-full max-w-3xl rounded-xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
        <div className="border-b border-slate-800 pb-5">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            11 March 1990 · The Collapse
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-50">
            Modern Map Game
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            A political-diplomatic geopolitical simulation. Guide Lithuania or the Soviet Union from 1990 through 2005 and beyond.
          </p>
        </div>

        {view === 'home' && (
          <div className="mt-6 space-y-3">
            {latestSave && (
              <button
                onClick={() => onLoadSave(latestSave)}
                className="flex w-full items-center justify-between rounded-lg border border-amber-500/40 bg-amber-500/15 px-5 py-3.5 text-left transition hover:bg-amber-500/25"
              >
                <div>
                  <div className="text-sm font-semibold text-amber-200">Continue Latest Campaign</div>
                  <div className="text-xs text-slate-300">
                    {latestSave.playerId === 'lithuania_1990' ? 'Lithuania' : 'Soviet Union'} · {latestSave.dateIso} ({latestSave.label})
                  </div>
                </div>
                <span className="text-xs font-semibold text-amber-300">Resume →</span>
              </button>
            )}

            <button
              onClick={() => setView('new')}
              className="w-full rounded-lg bg-slate-800 px-5 py-3 text-left font-semibold transition hover:bg-slate-700"
            >
              New Campaign (11 March 1990)
            </button>
            <button
              onClick={() => setView('load')}
              className="w-full rounded-lg bg-slate-800 px-5 py-3 text-left font-semibold transition hover:bg-slate-700"
            >
              Load Saved Game / Import JSON ({saves.length})
            </button>
            <button
              onClick={onOpenSettings}
              className="w-full rounded-lg bg-slate-800 px-5 py-3 text-left font-semibold transition hover:bg-slate-700"
            >
              Settings
            </button>
            <button
              onClick={() => setView('credits')}
              className="w-full rounded-lg bg-slate-800 px-5 py-3 text-left font-semibold transition hover:bg-slate-700"
            >
              Credits &amp; Data Attribution
            </button>
          </div>
        )}

        {view === 'new' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Choose Your Country — 11 March 1990</h2>
              <button onClick={() => setView('home')} className="text-xs text-slate-400 hover:text-white">
                ← Back
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-lg border border-amber-500/30 bg-slate-950/70 p-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Asymmetric Breakaway
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-50">Lithuania</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    On this day, the Supreme Council declared independence from Moscow. Secure foreign recognition, survive Soviet energy blockades, reform the post-Soviet economy, and chart a path toward Europe.
                  </p>
                </div>
                <button
                  onClick={() => onStartNew('lithuania_1990')}
                  className="mt-4 w-full rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Play Lithuania
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-rose-500/30 bg-slate-950/70 p-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                    Superpower Crossroads
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-50">Soviet Union (USSR)</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Navigate severe consumer shortages, Baltic secession, restless union republics, and hardliner vs. reformer fractures. Negotiate a New Union Confederation, pivot to market reforms, or risk collapse.
                  </p>
                </div>
                <button
                  onClick={() => onStartNew('ussr_1990')}
                  className="mt-4 w-full rounded bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                >
                  Play Soviet Union
                </button>
              </div>
            </div>
          </div>
        )}

        {view === 'load' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Saved Campaigns (IndexedDB)</h2>
              <div className="flex gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportJson(f);
                  }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded bg-sky-700 px-3 py-1 text-xs font-medium hover:bg-sky-600"
                >
                  Import JSON Save
                </button>
                <button onClick={() => setView('home')} className="text-xs text-slate-400 hover:text-white">
                  ← Back
                </button>
              </div>
            </div>
            {saves.length === 0 ? (
              <p className="text-sm text-slate-400">No saved campaigns in browser storage yet.</p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {saves.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-3 py-2"
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        {s.label} · {s.playerId === 'lithuania_1990' ? 'Lithuania' : 'USSR'}
                      </div>
                      <div className="text-xs text-slate-400">
                        In-game date: {s.dateIso} · Saved: {new Date(s.savedAtIso).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onLoadSave(s)}
                        className="rounded bg-emerald-700 px-3 py-1 text-xs font-medium hover:bg-emerald-600"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => onDeleteSave(s.id)}
                        className="rounded bg-slate-800 px-2 py-1 text-xs text-rose-300 hover:bg-slate-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'credits' && (
          <div className="mt-6 space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-100">Credits &amp; Data Attribution</h2>
              <button onClick={() => setView('home')} className="text-xs text-slate-400 hover:text-white">
                ← Back
              </button>
            </div>
            <p>
              <strong>Game Concept &amp; Direction:</strong> Zoltán Tóth
            </p>
            <p>
              <strong>Non-Commercial Map Data Attribution:</strong>
            </p>
            <ul className="list-disc space-y-1 pl-5 text-slate-400">
              <li>
                <strong>CShapes 2.0 (CC BY-NC-SA 4.0):</strong> Schvitz, Guy, Seraina Rüegger, Luc Girardin, Lars-Erik Cederman, Nils B. Weidmann, and Kristian Skrede Gleditsch (2022), <em>Journal of Conflict Resolution</em>. Non-commercial ShareAlike terms apply.
              </li>
              <li>
                <strong>Natural Earth (Public Domain):</strong> 10m Physical Land, Lakes, and supplementary approximate Admin 0 boundaries.
              </li>
              <li>
                <strong>GeoNames via Mapof (CC BY 4.0):</strong> Supplementary capital reference coordinates.
              </li>
              <li>
                <strong>Audio:</strong> Sound effects created by Zoltán Tóth; background soundtrack generated with Suno AI.
              </li>
              <li>
                <strong>MapLibre GL JS, React, Vite, TopoJSON:</strong> Open-source web mapping and UI libraries.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
