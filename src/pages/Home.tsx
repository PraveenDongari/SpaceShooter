import { Volume2, VolumeX, Play } from 'lucide-react';
import { DifficultySelector } from '../components/DifficultySelector';
import { GameCard } from '../components/GameCard';
import { ScoreBoard } from '../components/ScoreBoard';
import { GAME_CATALOG } from '../games/registry';
import { achievementService } from '../services/achievementService';
import { dailyChallengeService } from '../services/dailyChallengeService';
import { scoreService } from '../services/scoreService';
import type { Difficulty, GameMode } from '../types/game';

interface HomeProps {
  difficulty: Difficulty;
  mode: GameMode;
  muted: boolean;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  onChangeMode: (mode: GameMode) => void;
  onToggleMute: () => void;
  onStartGame: (modeOverride?: GameMode) => void;
}

export function Home({
  difficulty,
  mode,
  muted,
  onChangeDifficulty,
  onChangeMode,
  onToggleMute,
  onStartGame,
}: HomeProps) {
  const bestOverall = scoreService.getBestScore('space-shooter');
  const bestWave = scoreService.getBestWave('space-shooter');
  const bestByDifficulty: Record<Difficulty, number> = {
    easy: scoreService.getBestScoreByDifficulty('space-shooter', 'easy'),
    medium: scoreService.getBestScoreByDifficulty('space-shooter', 'medium'),
    hard: scoreService.getBestScoreByDifficulty('space-shooter', 'hard'),
    expert: scoreService.getBestScoreByDifficulty('space-shooter', 'expert'),
  };
  const recentRuns = scoreService.getRecentRuns('space-shooter');
  const dailyChallenge = dailyChallengeService.getTodayChallenge();
  const achievements = achievementService.getAll();
  const upcomingGames = GAME_CATALOG.filter((g) => g.status === 'coming_soon');

  return (
    <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14">
      {/* Hero / Active Game Setup */}
      <section
        id="play-section"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 p-6 sm:p-8 bg-[#111827] border border-slate-800 rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-4">
                {/* Custom inline SVG Space Shooter emblem */}
                <svg
                  width="52"
                  height="52"
                  viewBox="0 0 52 52"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect width="52" height="52" rx="10" fill="#0B101B" stroke="#1E293B" />
                  <path d="M26 8L11 37L21 33L26 14L31 33L41 37L26 8Z" fill="#334155" />
                  <path d="M26 7L19 36H33L26 7Z" fill="#E2E8F0" />
                  <ellipse cx="26" cy="21" rx="3.2" ry="6.2" fill="#38BDF8" />
                  <path d="M13 36L19 25L20 34L13 36Z" fill="#F59E0B" />
                  <path d="M39 36L33 25L32 34L39 36Z" fill="#F59E0B" />
                  <rect x="20" y="38" width="4" height="5" rx="1.5" fill="#38BDF8" />
                  <rect x="28" y="38" width="4" height="5" rx="1.5" fill="#38BDF8" />
                </svg>

                <div>
                  <div className="text-xs text-slate-400">
                    Top-Down Arcade · Single Player · No Login Required
                  </div>
                  <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-100 tracking-tight leading-none mt-1">
                    Space Shooter
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="p-2.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors shrink-0"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Pilot an orbital interceptor through escalating enemy waves, dreadnought boss
              battles, and endless survival sectors. Collect weapon upgrades, shields, and hull
              repairs on the fly.
            </p>

            {/* Mode Selector */}
            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-300">Game Mode</span>
                <span className="text-xs text-slate-400">
                  {mode === 'waves'
                    ? '10-wave sector campaign with bosses'
                    : 'Infinite waves with escalating threat'}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Select game mode"
                className="grid grid-cols-2 gap-1.5 p-1 bg-[#0b101b] border border-slate-800 rounded-lg"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'waves'}
                  onClick={() => onChangeMode('waves')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'waves'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Classic Waves
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'endless'}
                  onClick={() => onChangeMode('endless')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'endless'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Endless Survival
                </button>
              </div>
            </div>

            {/* Difficulty Selector */}
            <div className="mt-5">
              <DifficultySelector value={difficulty} onChange={onChangeDifficulty} />
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Personal Best</div>
              <div className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                {bestOverall.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartGame()}
              className="py-3 px-7 inline-flex items-center gap-2.5 text-base font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Space Shooter</span>
            </button>
          </div>
        </div>

        {/* Right Column: Concise Game Instructions */}
        <div className="lg:col-span-5 p-6 sm:p-8 bg-[#111827] border border-slate-800 rounded-lg flex flex-col justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-100">Flight Instructions</h2>
            <p className="mt-1 text-sm text-slate-400">
              Jump straight in on desktop or mobile. Progress saves automatically in your browser.
            </p>

            <div className="mt-6 space-y-5 text-sm">
              <div>
                <h3 className="font-semibold text-slate-200 mb-2">Desktop Controls</h3>
                <ul className="space-y-1.5 text-slate-400">
                  <li className="flex items-center justify-between gap-4">
                    <span>Move ship</span>
                    <span className="font-mono text-xs text-slate-200">WASD or Arrow Keys</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span>Fire weapons</span>
                    <span className="font-mono text-xs text-slate-200">Spacebar or Mouse Click</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span>Pause game</span>
                    <span className="font-mono text-xs text-slate-200">Esc or P</span>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <h3 className="font-semibold text-slate-200 mb-2">Mobile Controls</h3>
                <ul className="space-y-1.5 text-slate-400">
                  <li className="flex items-center justify-between gap-4">
                    <span>Move ship</span>
                    <span className="text-xs text-slate-200">Touch pad or Drag on screen</span>
                  </li>
                  <li className="flex items-center justify-between gap-4">
                    <span>Fire weapons</span>
                    <span className="text-xs text-slate-200">Fire button or Auto-Fire</span>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <h3 className="font-semibold text-slate-200 mb-2">Power-Ups & Bosses</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Collect amber triangles for multi-shot weapon upgrades, cyan rings for energy
                  shields, green crosses for hull repair, and magenta cores for 2x score
                  multipliers. Dreadnought bosses arrive every 3 waves.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Quick Launch</span>
            <button
              type="button"
              onClick={() => onStartGame('endless')}
              className="font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap"
            >
              Launch Endless Survival
            </button>
          </div>
        </div>
      </section>

      {/* Daily Challenge, Best Scores, Achievements */}
      <ScoreBoard
        bestOverall={bestOverall}
        bestWave={bestWave}
        bestByDifficulty={bestByDifficulty}
        recentRuns={recentRuns}
        dailyChallenge={dailyChallenge}
        achievements={achievements}
      />

      {/* Upcoming Games Platform Catalog */}
      <section id="catalog-section" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-100">
            Upcoming Arcade Modules
          </h2>
          <span className="text-xs text-slate-400">
            Modular shooting platform · Instant play, no registration
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcomingGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </main>
  );
}
