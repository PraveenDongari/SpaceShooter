import { RotateCcw, Home, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { AchievementDefinition, RunSummary } from '../types/game';
import { DIFFICULTY_CONFIGS } from '../games/space-shooter/config/gameConfig';

interface GameOverModalProps {
  summary: RunSummary;
  personalBest: number;
  isNewBest: boolean;
  newlyUnlocked: AchievementDefinition[];
  canRespawnWithAd: boolean;
  respawnUsed: boolean;
  isLoadingAd: boolean;
  onWatchAdRespawn: () => void;
  onRestart: () => void;
  onReturnHome: () => void;
}

export function GameOverModal({
  summary,
  personalBest,
  isNewBest,
  newlyUnlocked,
  canRespawnWithAd,
  respawnUsed,
  isLoadingAd,
  onWatchAdRespawn,
  onRestart,
  onReturnHome,
}: GameOverModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md p-6 bg-[#111827] border border-slate-700 rounded-lg shadow-2xl">
        <div className="text-xs text-slate-400 mb-1">
          {DIFFICULTY_CONFIGS[summary.difficulty].label} ·{' '}
          {summary.mode === 'endless' ? 'Endless Survival' : 'Classic Waves'}
        </div>
        <h2 id="gameover-title" className="font-display text-3xl font-bold text-slate-100">
          {summary.isVictory ? 'Sector Cleared' : 'Game Over'}
        </h2>
        {isNewBest && (
          <p className="mt-1 text-sm font-medium text-amber-400">New Personal Best</p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-3 py-4 border-y border-slate-800">
          <div>
            <div className="text-xs text-slate-400">Final Score</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-amber-400 tabular-nums">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Personal Best</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-100 tabular-nums">
              {personalBest.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Waves Survived</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-100 tabular-nums">
              {summary.wave}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <span>Enemies Destroyed: {summary.enemiesDefeated}</span>
          <span>Bosses Defeated: {summary.bossesDefeated}</span>
        </div>

        {newlyUnlocked.length > 0 && (
          <div className="mt-4 p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-md space-y-1">
            <div className="text-xs font-semibold text-emerald-300">Achievements Unlocked</div>
            {newlyUnlocked.map((ach) => (
              <div key={ach.id} className="flex items-center gap-1.5 text-xs text-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{ach.title}</span>
              </div>
            ))}
          </div>
        )}

        {/* Rewarded Ad Respawn (only active when real Google H5 Games Ads SDK is loaded) */}
        {!summary.isVictory && !respawnUsed && (
          <div className="mt-5">
            {canRespawnWithAd ? (
              <button
                type="button"
                disabled={isLoadingAd}
                onClick={onWatchAdRespawn}
                className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-sky-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{isLoadingAd ? 'Loading Rewarded Ad...' : 'Watch Ad to Respawn'}</span>
              </button>
            ) : (
              <div className="py-2 px-3 text-center text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-md">
                Watch Ad to Respawn unavailable (Google H5 Ads not active on this domain)
              </div>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            className="py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
