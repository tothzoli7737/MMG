import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Coins,
  Download,
  Globe2,
  Landmark,
  Menu,
  Music,
  Pause,
  Play,
  Save,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from './audio/audioManager';
import { AtlasMap, type MapMode } from './map/AtlasMap';
import { loadGeographyBundle, type LoadedGeographyBundle } from './map/geoData';
import { deleteSave, listSaves, saveGame, validateImportedSave, type SaveSlot } from './persistence/saves';
import { formatSimDate } from './sim/calendar';
import { advanceDays, resolveEventChoice } from './sim/engine';
import { createInitialGameState, ensureRegistryCountries } from './sim/initialData';
import type { ActionResult, GameSettings, GameState, NotificationCategory, PlayableCountryId, SpeedSetting } from './sim/types';
import { CampaignSummaryModal } from './ui/CampaignSummaryModal';
import { DiplomacyPanel } from './ui/DiplomacyPanel';
import { EconomyPanel } from './ui/EconomyPanel';
import { InspectorDrawer } from './ui/InspectorDrawer';
import { MainMenu } from './ui/MainMenu';
import { MapModeSwitch } from './ui/MapModeSwitch';
import { PoliticsPanel } from './ui/PoliticsPanel';
import { loadGameSettings, saveGameSettings, SettingsModal } from './ui/SettingsModal';
import { WorldLedgerModal } from './ui/WorldLedgerModal';

type ActiveTab = 'politics' | 'diplomacy' | 'economy' | 'events' | null;

export function App() {
  const [geo, setGeo] = useState<LoadedGeographyBundle | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [saves, setSaves] = useState<SaveSlot[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('politics');
  const [mapMode, setMapMode] = useState<MapMode>('political');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [flyToTarget, setFlyToTarget] = useState<{
    lng: number;
    lat: number;
    zoom?: number;
    nonce: number;
  } | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [audioState, setAudioState] = useState(() => audioManager.getState());
  const [audioOpen, setAudioOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [eventFilter, setEventFilter] = useState<'all' | NotificationCategory>('all');
  const lastNotifIdRef = useRef<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);
  const workerBusyRef = useRef(false);
  const latestStateRef = useRef<GameState | null>(null);
  latestStateRef.current = gameState;

  useEffect(() => {
    return audioManager.subscribe(() => setAudioState(audioManager.getState()));
  }, []);

  // Global button press SFX
  useEffect(() => {
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, [role="button"]')) {
        audioManager.playButton();
      }
    };
    document.addEventListener('click', onGlobalClick, true);
    return () => document.removeEventListener('click', onGlobalClick, true);
  }, []);

  useEffect(() => {
    loadGeographyBundle().then(setGeo).catch((err) => setGeoError(String(err)));
    listSaves().then(setSaves).catch(() => setSaves([]));
  }, []);

  const showToast = useCallback((result: ActionResult) => {
    setToast({ ok: result.ok, text: result.message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Initialize simulation Web Worker
  useEffect(() => {
    if (typeof Worker === 'undefined') return;
    const worker = new Worker(new URL('./sim/simWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; state: GameState }>) => {
      workerBusyRef.current = false;
      setGameState((prev) => {
        if (!prev) return prev;
        return e.data.state;
      });
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Fixed-step clock loop (1x..10x game days per second, offloaded to Web Worker when available)
  useEffect(() => {
    if (!gameState || gameState.speed === 0) return;
    const speed = gameState.speed;
    const tickMs = speed >= 5 ? 200 : 250;
    const daysPerTick = Math.max(1, Math.round((speed * tickMs) / 1000));

    const timer = window.setInterval(() => {
      const current = latestStateRef.current;
      if (!current || current.speed === 0) return;
      if (workerRef.current) {
        if (workerBusyRef.current) return;
        workerBusyRef.current = true;
        workerReqIdRef.current += 1;
        workerRef.current.postMessage({ id: workerReqIdRef.current, state: current, days: daysPerTick });
      } else {
        setGameState((prev) => (prev && prev.speed !== 0 ? advanceDays(prev, daysPerTick) : prev));
      }
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [gameState?.speed]);

  // Rolling autosave (respecting Settings cadence)
  useEffect(() => {
    if (!gameState || gameState.dayCount === 0 || gameState.date.day !== 1) return;
    if (settings.autosaveIntervalMonths === 0) return;
    if (settings.autosaveIntervalMonths === 3 && (gameState.date.month - 1) % 3 !== 0) return;
    saveGame('autosave_latest', 'Autosave', gameState, true)
      .then(() => listSaves().then(setSaves))
      .catch(() => {});
  }, [gameState?.dayCount, settings.autosaveIntervalMonths]);

  // Keyboard shortcuts (Space = pause/resume, 1-4 = speeds, Esc = close modals/inspector)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!gameState) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setGameState((prev) => (prev ? { ...prev, speed: prev.speed === 0 ? 1 : 0 } : prev));
      } else if (e.key === '1') {
        setGameState((prev) => (prev ? { ...prev, speed: 1 } : prev));
      } else if (e.key === '2') {
        setGameState((prev) => (prev ? { ...prev, speed: 2 } : prev));
      } else if (e.key === '3') {
        setGameState((prev) => (prev ? { ...prev, speed: 5 } : prev));
      } else if (e.key === '4') {
        setGameState((prev) => (prev ? { ...prev, speed: 10 } : prev));
      } else if (e.key === 'Escape') {
        setSettingsOpen(false);
        setLedgerOpen(false);
        setAudioOpen(false);
        setSelectedEntityId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [Boolean(gameState)]);

  const handleApplyAction = useCallback(
    (next: GameState, result: ActionResult) => {
      setGameState(next);
      showToast(result);
    },
    [showToast]
  );

  const focusEntity = useCallback(
    (entityId: string) => {
      setSelectedEntityId(entityId);
      if (!geo) return;
      const lbl = geo.labels.find((l) => l.properties.entity_id === entityId);
      if (lbl) {
        setFlyToTarget({
          lng: lbl.geometry.coordinates[0],
          lat: lbl.geometry.coordinates[1],
          zoom: entityId === 'ussr_1990' || entityId === 'russia_1991' ? 2.6 : 4.8,
          nonce: Date.now(),
        });
      }
    },
    [geo]
  );

  const searchResults = useMemo(() => {
    if (!geo || !searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return geo.searchableEntities
      .filter(
        (e) =>
          e.common_name.toLowerCase().includes(q) ||
          e.official_name.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [geo, searchQuery]);

  const handleStartNew = (playerId: PlayableCountryId) => {
    const initial = createInitialGameState(playerId, 19900311, geo?.searchableEntities ?? []);
    setGameState(initial);
    setSelectedEntityId(playerId);
    setActiveTab('politics');
    void audioManager.playIfUnmuted();
  };

  const handleManualSave = async () => {
    if (!gameState) return;
    const id = `manual_${Date.now()}`;
    await saveGame(id, `Manual (${formatSimDate(gameState.date)})`, gameState, false);
    const updated = await listSaves();
    setSaves(updated);
    setToast({ ok: true, text: 'Campaign saved to local browser storage (IndexedDB).' });
  };

  const handleExportJson = () => {
    if (!gameState) return;
    const blob = new Blob([JSON.stringify(gameState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmg_${gameState.playerId}_${gameState.date.year}-${gameState.date.month}-${gameState.date.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const validated = ensureRegistryCountries(
        validateImportedSave(JSON.parse(text)),
        geo?.searchableEntities ?? []
      );
      setGameState(validated);
      setSelectedEntityId(validated.playerId);
      setToast({ ok: true, text: 'Imported campaign JSON (paused for safety).' });
    } catch (err) {
      setToast({ ok: false, text: String(err) });
    }
  };

  const latestNotif = gameState?.notifications[0];
  const pendingCrisis = gameState?.notifications.find((n) => n.requiresDecision && !n.resolved);

  useEffect(() => {
    if (!latestNotif) {
      lastNotifIdRef.current = null;
      return;
    }
    if (lastNotifIdRef.current && lastNotifIdRef.current !== latestNotif.id) {
      audioManager.playNotification();
      if (!settings.autoPauseOnCrisesOnly && latestNotif.severity !== 'info') {
        setGameState((prev) => (prev ? { ...prev, speed: 0 } : prev));
      }
    }
    lastNotifIdRef.current = latestNotif.id;
  }, [latestNotif?.id, settings.autoPauseOnCrisesOnly]);

  if (geoError) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 p-8 text-rose-300">
        Failed to load 1990 geography package: {geoError}
      </div>
    );
  }

  if (!geo) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading 11 March 1990 atlas geography &amp; entity registry...
      </div>
    );
  }

  if (!gameState) {
    return (
      <>
        <MainMenu
          saves={saves}
          onStartNew={handleStartNew}
          onLoadSave={(slot) => {
            const loaded = ensureRegistryCountries(
              { ...structuredClone(slot.state), speed: 0 },
              geo.searchableEntities
            );
            setGameState(loaded);
            setSelectedEntityId(loaded.playerId);
            void audioManager.playIfUnmuted();
          }}
          onImportJson={handleImportJson}
          onDeleteSave={async (id) => {
            await deleteSave(id);
            setSaves(await listSaves());
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      {settingsOpen && (
          <SettingsModal
            settings={settings}
            onChange={(next) => {
              setSettings(next);
              saveGameSettings(next);
            }}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </>
    );
  }

  const player = gameState.countries[gameState.playerId];
  const selectedEntity = selectedEntityId ? geo.entitiesById[selectedEntityId] ?? null : null;

  return (
    <div className="flex h-full w-full flex-col bg-slate-950 text-slate-100">
      {/* Top Permanent Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-3 text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setGameState(null)}
            className="flex items-center gap-1.5 rounded bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
            title="Main Menu"
          >
            <Menu className="h-3.5 w-3.5" />
            <span>Menu</span>
          </button>
          <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
            <span className="font-bold text-amber-300">{player.name}</span>
            <span className="text-[11px] text-slate-400">
              Stab {Math.round(player.politics.stability)} · PC {Math.round(player.politics.politicalCapital)} · GDP ${player.economy.gdpBn.toFixed(1)}B · Energy {Math.round(player.economy.energySupply)}
            </span>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-56">
          <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search country / republic..."
            className="w-full rounded border border-slate-700 bg-slate-800 py-1 pr-2 pl-8 text-xs placeholder:text-slate-500"
          />
          {searchResults.length > 0 && (
            <div className="absolute top-8 right-0 left-0 z-30 rounded border border-slate-700 bg-slate-900 shadow-xl">
              {searchResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    focusEntity(r.id);
                    setSearchQuery('');
                  }}
                  className="block w-full px-3 py-1.5 text-left text-xs hover:bg-slate-800"
                >
                  {r.common_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Clock & Saves */}
        <div className="flex items-center gap-2">
          <div className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono font-semibold text-slate-100">
            {formatSimDate(gameState.date)}
          </div>
          <div className="flex items-center rounded border border-slate-700 bg-slate-950 p-0.5">
            <button
              onClick={() =>
                setGameState((prev) => (prev ? { ...prev, speed: prev.speed === 0 ? 1 : 0 } : prev))
              }
              className={`rounded px-2 py-1 ${gameState.speed === 0 ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
              title="Pause / Resume (Space)"
            >
              {gameState.speed === 0 ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            {([1, 2, 5, 10] as SpeedSetting[]).map((sp) => (
              <button
                key={sp}
                onClick={() => setGameState((prev) => (prev ? { ...prev, speed: sp } : prev))}
                className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                  gameState.speed === sp ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            onClick={handleManualSave}
            className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
            title="Save to IndexedDB"
          >
            <Save className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleExportJson}
            className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
            title="Export JSON Save"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setLedgerOpen(true)}
            className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
            title="World Ledger"
            aria-label="World Ledger"
          >
            <BarChart3 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>

          {/* Audio / Music Controls */}
          <div className="relative">
            <button
              onClick={() => setAudioOpen((o) => !o)}
              className={`flex items-center gap-1 rounded px-2 py-1.5 ${
                audioState.playing && !audioState.muted
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Music & Audio Controls"
            >
              {audioState.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Music className="h-3.5 w-3.5" />}
            </button>
            {audioOpen && (
              <div className="absolute top-9 right-0 z-40 w-60 space-y-2.5 rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-200">Sound Controls</div>
                    <div className="text-[9px] text-slate-400">Track {audioState.trackIndex + 1}/{audioState.trackCount}: Main Theme</div>
                  </div>
                  <button
                    onClick={() => audioManager.setMuted(!audioState.muted)}
                    className={`rounded p-1 ${
                      audioState.muted
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                    title={audioState.muted ? 'Unmute All' : 'Mute All'}
                    aria-label={audioState.muted ? 'Unmute All' : 'Mute All'}
                  >
                    {audioState.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {/* Music Transport: Previous / Play-Pause / Next */}
                <div className="flex items-center justify-center gap-2 rounded bg-slate-950/70 py-1.5">
                  <button
                    onClick={() => audioManager.prevTrack()}
                    className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                    title="Previous Track"
                    aria-label="Previous Track"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => audioManager.togglePlay()}
                    className="rounded-full bg-amber-500 p-1.5 text-slate-950 hover:bg-amber-400"
                    title={audioState.playing ? 'Pause Music' : 'Play Music'}
                    aria-label={audioState.playing ? 'Pause Music' : 'Play Music'}
                  >
                    {audioState.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => audioManager.nextTrack()}
                    className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                    title="Next Track"
                    aria-label="Next Track"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Sliders: Master, Music, SFX */}
                <div className="space-y-2 text-[10px] text-slate-300">
                  <label className="block">
                    <div className="mb-0.5 flex justify-between">
                      <span>Master</span>
                      <span className="font-mono text-slate-400">{Math.round(audioState.masterVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioState.masterVolume * 100)}
                      onChange={(e) => audioManager.setMasterVolume(Number(e.target.value) / 100)}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="block">
                    <div className="mb-0.5 flex justify-between">
                      <span>Music</span>
                      <span className="font-mono text-slate-400">{Math.round(audioState.musicVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioState.musicVolume * 100)}
                      onChange={(e) => audioManager.setMusicVolume(Number(e.target.value) / 100)}
                      className="w-full accent-sky-400"
                    />
                  </label>
                  <label className="block">
                    <div className="mb-0.5 flex justify-between">
                      <span>SFX (Buttons &amp; Alerts)</span>
                      <span className="font-mono text-slate-400">{Math.round(audioState.sfxVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioState.sfxVolume * 100)}
                      onChange={(e) => audioManager.setSfxVolume(Number(e.target.value) / 100)}
                      className="w-full accent-teal-400"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative flex min-h-0 flex-1">
        {/* Left Compact Nav Rail */}
        <nav className="flex w-14 shrink-0 flex-col items-center gap-2 border-r border-slate-800 bg-slate-900 py-3">
          {(
            [
              ['politics', Landmark, 'Politics'],
              ['diplomacy', Globe2, 'Diplomacy'],
              ['economy', Coins, 'Economy'],
              ['events', Bell, 'Events'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setActiveTab((prev) => (prev === id ? null : id))}
              className={`flex w-11 flex-col items-center gap-0.5 rounded py-2 text-[10px] transition ${
                activeTab === id
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/50'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
              title={label}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}

        </nav>

        {/* Left Management Panel (when open) */}
        {activeTab && (
          <aside className="flex h-full w-96 shrink-0 flex-col border-r border-slate-800 bg-slate-900/95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {activeTab}
              </h2>
              <button
                onClick={() => setActiveTab(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Hide
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3.5">
              {activeTab === 'politics' && (
                <PoliticsPanel gameState={gameState} onApply={handleApplyAction} />
              )}
              {activeTab === 'diplomacy' && (
                <DiplomacyPanel
                  gameState={gameState}
                  onApply={handleApplyAction}
                  onFocusEntity={focusEntity}
                />
              )}
              {activeTab === 'economy' && (
                <EconomyPanel gameState={gameState} onApply={handleApplyAction} />
              )}
              {activeTab === 'events' && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'crisis', 'political', 'diplomatic', 'economic'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setEventFilter(cat)}
                        className={`rounded px-2 py-0.5 text-[10px] capitalize ${
                          eventFilter === cat
                            ? 'bg-amber-500 font-semibold text-slate-950'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  {gameState.notifications
                    .filter((n) => eventFilter === 'all' || n.category === eventFilter)
                    .map((n) => (
                      <div key={n.id} className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span className="uppercase">{n.category}</span>
                          <span>{formatSimDate(n.date)}</span>
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-100">{n.title}</div>
                        <p className="mt-1 text-slate-300">{n.body}</p>
                        {n.affectedIds.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {n.affectedIds.map((eid) => (
                              <button
                                key={eid}
                                onClick={() => focusEntity(eid)}
                                className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-slate-700"
                              >
                                {geo.entitiesById[eid]?.common_name ?? eid}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Map Canvas */}
        <main className="relative min-w-0 flex-1">
          <AtlasMap
            geo={geo}
            gameState={gameState}
            mapMode={mapMode}
            selectedEntityId={selectedEntityId}
            flyToTarget={flyToTarget}
            onSelectEntity={setSelectedEntityId}
          />

          {/* Icon-only Map Mode Switch */}
          <MapModeSwitch mapMode={mapMode} onChange={setMapMode} />

          {toast && (
            <div
              className={`absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-lg border px-4 py-2 text-xs font-medium shadow-xl ${
                toast.ok
                  ? 'border-emerald-500/40 bg-slate-900/95 text-emerald-200'
                  : 'border-rose-500/50 bg-slate-900/95 text-rose-200'
              }`}
            >
              {toast.text}
            </div>
          )}
        </main>

        {/* Right Contextual Inspector */}
        <InspectorDrawer
          entity={selectedEntity}
          gameState={gameState}
          onClose={() => setSelectedEntityId(null)}
          onApply={handleApplyAction}
        />
      </div>

      {ledgerOpen && (
        <WorldLedgerModal
          gameState={gameState}
          onFocusEntity={focusEntity}
          onClose={() => setLedgerOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={(next) => {
            setSettings(next);
            saveGameSettings(next);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {gameState.arcCompleted && !gameState.endlessMode && !pendingCrisis && (
        <CampaignSummaryModal
          gameState={gameState}
          onContinueEndless={() =>
            setGameState((prev) => (prev ? { ...prev, endlessMode: true } : prev))
          }
          onExportJson={handleExportJson}
          onMainMenu={() => setGameState(null)}
        />
      )}

      {/* Interactive Crisis Modal (forces decision when critical event triggers) */}
      {pendingCrisis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-amber-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              {formatSimDate(pendingCrisis.date)} · Crisis Decision
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-50">{pendingCrisis.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{pendingCrisis.body}</p>
            <div className="mt-4 space-y-2.5">
              {pendingCrisis.choices?.map((c) => (
                <button
                  key={c.id}
                  onClick={() =>
                    setGameState((prev) =>
                      prev ? resolveEventChoice(prev, pendingCrisis.id, c.id) : prev
                    )
                  }
                  className="block w-full rounded-lg border border-slate-700 bg-slate-800/80 p-3 text-left transition hover:border-amber-400/60 hover:bg-slate-800"
                >
                  <div className="text-xs font-semibold text-slate-100">{c.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-300">{c.description}</div>
                  <div className="mt-1 text-[10px] font-medium text-amber-300">{c.effectsSummary}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
