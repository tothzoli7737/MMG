import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { audioManager } from '../audio/audioManager';
import type { GameSettings } from '../sim/types';

export const SETTINGS_STORAGE_KEY = 'mmg_game_settings_v1';

export function loadGameSettings(): GameSettings {
  if (typeof localStorage === 'undefined') {
    return { autoPauseOnCrisesOnly: true, autosaveIntervalMonths: 1 };
  }
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { autoPauseOnCrisesOnly: true, autosaveIntervalMonths: 1 };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      autoPauseOnCrisesOnly: parsed.autoPauseOnCrisesOnly ?? true,
      autosaveIntervalMonths:
        parsed.autosaveIntervalMonths === 0 || parsed.autosaveIntervalMonths === 3
          ? parsed.autosaveIntervalMonths
          : 1,
    };
  } catch {
    return { autoPauseOnCrisesOnly: true, autosaveIntervalMonths: 1 };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

interface Props {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onClose }: Props) {
  const [audioState, setAudioState] = useState(() => audioManager.getState());

  useEffect(() => {
    return audioManager.subscribe(() => setAudioState(audioManager.getState()));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-slate-100">Settings</h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Simulation &amp; Saves
            </h3>
            <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span>Auto-pause on Crises Only (vs. all major events)</span>
              <input
                type="checkbox"
                checked={settings.autoPauseOnCrisesOnly}
                onChange={(e) => onChange({ ...settings, autoPauseOnCrisesOnly: e.target.checked })}
                className="accent-amber-400"
              />
            </label>
            <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-3 py-2">
              <span>Autosave Frequency</span>
              <select
                value={settings.autosaveIntervalMonths}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    autosaveIntervalMonths: Number(e.target.value) as 0 | 1 | 3,
                  })
                }
                className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
              >
                <option value={1}>Monthly</option>
                <option value={3}>Quarterly</option>
                <option value={0}>Off</option>
              </select>
            </div>
          </section>

          <section className="space-y-2 border-t border-slate-800 pt-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Audio Levels
              </h3>
              <button
                onClick={() => audioManager.setMuted(!audioState.muted)}
                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] hover:bg-slate-700"
              >
                {audioState.muted ? 'Unmute All' : 'Mute All'}
              </button>
            </div>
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
          </section>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-4 py-1.5 font-semibold text-slate-950 hover:bg-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
