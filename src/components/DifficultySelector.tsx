import { DIFFICULTY_CONFIGS } from '../games/space-shooter/config/gameConfig';
import type { Difficulty } from '../types/game';

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

export function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-slate-300">Difficulty</span>
        <span className="text-xs text-slate-400">{DIFFICULTY_CONFIGS[value].description}</span>
      </div>
      <div
        role="radiogroup"
        aria-label="Select difficulty"
        className="grid grid-cols-4 gap-1.5 p-1 bg-[#0b101b] border border-slate-800 rounded-lg"
      >
        {DIFFICULTIES.map((diff) => {
          const active = value === diff;
          return (
            <button
              key={diff}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(diff)}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              {DIFFICULTY_CONFIGS[diff].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
