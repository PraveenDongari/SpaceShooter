import { CheckCircle2, Trophy } from 'lucide-react';
import type { AchievementProgress, DailyChallenge, Difficulty, RunSummary } from '../types/game';
import { DIFFICULTY_CONFIGS } from '../games/space-shooter/config/gameConfig';

interface ScoreBoardProps {
  bestOverall: number;
  bestWave: number;
  bestByDifficulty: Record<Difficulty, number>;
  recentRuns: RunSummary[];
  dailyChallenge: DailyChallenge;
  achievements: AchievementProgress[];
}

export function ScoreBoard({
  bestOverall,
  bestWave,
  bestByDifficulty,
  recentRuns,
  dailyChallenge,
  achievements,
}: ScoreBoardProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const challengePct = Math.min(
    100,
    Math.round((dailyChallenge.progress / Math.max(1, dailyChallenge.target)) * 100),
  );

  return (
    <div className="space-y-10">
      {/* Daily Challenge & High Score Summary */}
      <section id="daily-section" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="p-6 bg-[#111827] border border-slate-800 rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 text-xs text-slate-400 mb-2">
              <span>Daily Challenge · {dailyChallenge.dateKey}</span>
              <span className={dailyChallenge.completed ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                {dailyChallenge.completed ? 'Completed' : 'Active'}
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold text-slate-100">
              {dailyChallenge.title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">{dailyChallenge.description}</p>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-300 mb-2">
              <span>Progress</span>
              <span>
                {dailyChallenge.progress.toLocaleString()} / {dailyChallenge.target.toLocaleString()}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  dailyChallenge.completed ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${challengePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Difficulty High Scores */}
        <div className="p-6 bg-[#111827] border border-slate-800 rounded-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 text-xs text-slate-400 mb-2">
              <span>Personal Records · Local Storage</span>
              <span>Highest Wave: {bestWave > 0 ? bestWave : '—'}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-display text-2xl font-bold text-slate-100">Best Scores</h3>
              <span className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                {bestOverall.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800/80">
            {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((diff) => (
              <div key={diff}>
                <div className="text-xs text-slate-400">{DIFFICULTY_CONFIGS[diff].label}</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {bestByDifficulty[diff].toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements & Recent Runs */}
      <section id="scores-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 bg-[#111827] border border-slate-800 rounded-lg">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-xl font-bold text-slate-100">Achievements</h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {unlockedCount} / {achievements.length} Unlocked
            </span>
          </div>

          <div className="divide-y divide-slate-800/70">
            {achievements.map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        item.unlocked ? 'text-slate-100' : 'text-slate-300'
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.unlocked && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                </div>

                <div className="text-right font-mono text-xs tabular-nums shrink-0">
                  <span className={item.unlocked ? 'text-emerald-400' : 'text-slate-400'}>
                    {item.progress.toLocaleString()} / {item.target.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 bg-[#111827] border border-slate-800 rounded-lg">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="font-display text-xl font-bold text-slate-100">Recent Runs</h3>
            <span className="text-xs text-slate-400">Last {recentRuns.length} games</span>
          </div>

          {recentRuns.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Launch a mission to record your first run.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {recentRuns.slice(0, 6).map((run, idx) => (
                <div
                  key={`${run.timestamp}-${idx}`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="font-medium text-slate-200">
                      Wave {run.wave} · {DIFFICULTY_CONFIGS[run.difficulty].label}
                    </div>
                    <div className="text-xs text-slate-500">
                      {run.mode === 'endless' ? 'Endless Survival' : 'Classic Waves'} ·{' '}
                      {run.enemiesDefeated} ships
                    </div>
                  </div>
                  <div className="font-mono font-semibold text-amber-400 tabular-nums">
                    {run.score.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
