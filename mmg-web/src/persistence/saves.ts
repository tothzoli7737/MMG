import type { GameState } from '../sim/types';

export interface SaveSlot {
  id: string;
  label: string;
  savedAtIso: string;
  playerId: GameState['playerId'];
  dateIso: string;
  isAutosave: boolean;
  state: GameState;
}

const DB_NAME = 'modern_map_game_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function listSaves(): Promise<SaveSlot[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const slots = (req.result as SaveSlot[]).sort((a, b) =>
        b.savedAtIso.localeCompare(a.savedAtIso)
      );
      resolve(slots);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to list saves'));
  });
}

export async function saveGame(
  id: string,
  label: string,
  state: GameState,
  isAutosave = false
): Promise<SaveSlot> {
  const db = await openDb();
  const pausedState: GameState = { ...structuredClone(state), speed: 0 };
  const slot: SaveSlot = {
    id,
    label,
    savedAtIso: new Date().toISOString(),
    playerId: state.playerId,
    dateIso: `${state.date.year}-${String(state.date.month).padStart(2, '0')}-${String(state.date.day).padStart(2, '0')}`,
    isAutosave,
    state: pausedState,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(slot);
    tx.oncomplete = () => resolve(slot);
    tx.onerror = () => reject(tx.error ?? new Error('Failed to write save'));
  });
}

export async function deleteSave(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete save'));
  });
}

export function validateImportedSave(raw: unknown): GameState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid JSON save structure.');
  }
  const candidate = raw as Partial<GameState>;
  if (
    candidate.version !== 1 ||
    (candidate.playerId !== 'lithuania_1990' && candidate.playerId !== 'ussr_1990') ||
    !candidate.date ||
    typeof candidate.dayCount !== 'number' ||
    !candidate.countries ||
    !candidate.republics ||
    !candidate.relations
  ) {
    throw new Error('Save file is missing required Modern Map Game v1 fields.');
  }
  return {
    ...(structuredClone(candidate) as GameState),
    speed: 0, // Always pause on load for safety
  };
}
