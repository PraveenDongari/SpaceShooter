import type { GameDefinition } from '../types/game';

interface GameCardProps {
  game: GameDefinition;
  bestScore?: number;
  onPlay?: () => void;
}

export function GameCard({ game, bestScore, onPlay }: GameCardProps) {
  const playable = game.status === 'playable';

  return (
    <article className="flex flex-col justify-between p-5 bg-[#111827] border border-slate-800/90 rounded-lg">
      <div>
        <div className="flex items-center justify-between gap-3 text-xs text-slate-400 mb-2">
          <span>{game.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{playable ? 'Available Now' : 'In Development'}</span>
        </div>
        <h3 className="font-display text-xl font-bold text-slate-100 tracking-tight">
          {game.title}
        </h3>
        <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{game.subtitle}</p>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-800/70 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 truncate">
          {playable && bestScore !== undefined
            ? `Personal Best: ${bestScore.toLocaleString()}`
            : game.controlsSummary}
        </span>

        {playable && onPlay ? (
          <button
            type="button"
            onClick={onPlay}
            className="px-4 py-1.5 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Play
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Coming Soon
          </span>
        )}
      </div>
    </article>
  );
}
