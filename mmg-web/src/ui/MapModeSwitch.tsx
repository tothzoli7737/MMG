import { Flag, Handshake } from 'lucide-react';
import type { MapMode } from '../map/AtlasMap';

interface Props {
  mapMode: MapMode;
  onChange: (mode: MapMode) => void;
}

export function MapModeSwitch({ mapMode, onChange }: Props) {
  return (
    <div
      className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-slate-700/85 bg-slate-900/90 p-1 shadow-xl backdrop-blur-xs"
      role="group"
      aria-label="Map Mode"
    >
      <button
        onClick={() => onChange('political')}
        title="Political Map Mode"
        aria-label="Political Map Mode"
        className={`rounded-md p-2 transition ${
          mapMode === 'political'
            ? 'bg-amber-500 text-slate-950 shadow-sm'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`}
      >
        <Flag className="h-4 w-4" />
      </button>
      <button
        onClick={() => onChange('diplomatic')}
        title="Diplomatic Map Mode"
        aria-label="Diplomatic Map Mode"
        className={`rounded-md p-2 transition ${
          mapMode === 'diplomatic'
            ? 'bg-sky-500 text-slate-950 shadow-sm'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`}
      >
        <Handshake className="h-4 w-4" />
      </button>
    </div>
  );
}
