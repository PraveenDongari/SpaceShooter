import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Heart, Shield, Zap } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { GameOverModal } from '../components/GameOverModal';
import { SpaceShooterCanvas, type SpaceShooterHandle } from '../games/space-shooter/SpaceShooterCanvas';
import { DIFFICULTY_CONFIGS } from '../games/space-shooter/config/gameConfig';
import { achievementService } from '../services/achievementService';
import { adService } from '../services/adService';
import { dailyChallengeService } from '../services/dailyChallengeService';
import { scoreService } from '../services/scoreService';
import type {
  AchievementDefinition,
  Difficulty,
  GameHUDState,
  GameMode,
  RunSummary,
} from '../types/game';

interface GameProps {
  difficulty: Difficulty;
  mode: GameMode;
  muted: boolean;
  autoFire: boolean;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onReturnHome: () => void;
}

function createInitialHud(difficulty: Difficulty): GameHUDState {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  return {
    score: 0,
    wave: 1,
    health: cfg.playerMaxHealth,
    maxHealth: cfg.playerMaxHealth,
    lives: cfg.startingLives,
    weaponLevel: 1,
    shieldCharges: 0,
    scoreMultiplier: 1,
    enemiesDefeated: 0,
    bossActive: false,
    bossName: '',
    bossHealth: 0,
    bossMaxHealth: 1,
    waveMessage: 'Wave 1',
  };
}

export function Game({
  difficulty,
  mode,
  muted,
  autoFire,
  onToggleMute,
  onToggleAutoFire,
  onReturnHome,
}: GameProps) {
  const canvasRef = useRef<SpaceShooterHandle | null>(null);
  const [runKey, setRunKey] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [hud, setHud] = useState<GameHUDState>(() => createInitialHud(difficulty));
  const [bestScore, setBestScore] = useState(() => scoreService.getBestScore('space-shooter'));

  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementDefinition[]>([]);
  const [respawnUsed, setRespawnUsed] = useState(false);
  const [isLoadingAd, setIsLoadingAd] = useState(false);

  const canRespawnWithAd = adService.isH5AdsAvailable();

  // Auto-pause when browser tab becomes inactive
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !runSummary) {
        setIsPaused(true);
      }
    };
    const handleBlur = () => {
      if (!runSummary) {
        setIsPaused(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
    };
  }, [runSummary]);

  const handleHudUpdate = useCallback((nextHud: GameHUDState) => {
    setHud(nextHud);
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (runSummary) return;
    setIsPaused((prev) => !prev);
  }, [runSummary]);

  const handleRunEnded = useCallback((summary: RunSummary) => {
    const { isNewBest: newBest } = scoreService.recordRun(summary);
    const unlocked = achievementService.evaluateRun(summary);
    dailyChallengeService.recordRun(summary);

    setBestScore(scoreService.getBestScore('space-shooter'));
    setIsNewBest(newBest);
    setNewlyUnlocked(unlocked);
    setRunSummary(summary);
    setIsPaused(false);
  }, []);

  const handleRestart = useCallback(() => {
    setRunSummary(null);
    setIsNewBest(false);
    setNewlyUnlocked([]);
    setRespawnUsed(false);
    setIsPaused(false);
    setHud(createInitialHud(difficulty));
    setRunKey((k) => k + 1);
  }, [difficulty]);

  const handleWatchAdRespawn = async () => {
    if (!canRespawnWithAd || respawnUsed || isLoadingAd) return;
    setIsLoadingAd(true);
    const rewarded = await adService.requestRewardedRespawn();
    setIsLoadingAd(false);

    if (rewarded) {
      setRespawnUsed(true);
      setRunSummary(null);
      setIsPaused(false);
      canvasRef.current?.respawn();
    }
  };

  const healthPct = Math.max(0, Math.min(100, Math.round((hud.health / Math.max(1, hud.maxHealth)) * 100)));
  const bossPct = Math.max(0, Math.min(100, Math.round((hud.bossHealth / Math.max(1, hud.bossMaxHealth)) * 100)));
  const displayBest = Math.max(bestScore, hud.score);

  return (
    <main className="max-w-[900px] mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col items-center gap-3">
      {/* Advertisement Slot 1: Strictly Above the Gameplay Area */}
      <AdSlot position="top" />

      {/* Gameplay HUD */}
      <section
        aria-label="Game status"
        className="w-full max-w-[720px] px-3 sm:px-4 py-2.5 bg-[#111827] border border-slate-800 rounded-lg space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 sm:gap-6">
            <div>
              <div className="text-[11px] text-slate-400">Score</div>
              <div className="font-mono text-lg sm:text-xl font-bold text-amber-400 tabular-nums leading-tight">
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-400">Best</div>
              <div className="font-mono text-sm sm:text-base font-semibold text-slate-200 tabular-nums leading-tight">
                {displayBest.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-400">Wave</div>
              <div className="font-mono text-sm sm:text-base font-semibold text-slate-100 tabular-nums leading-tight">
                {hud.wave}
                {mode === 'endless' ? ' · Endless' : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoFire}
              className={`hidden lg:inline-flex px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                autoFire
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-slate-100'
              }`}
            >
              {autoFire ? 'Auto-Fire On' : 'Auto-Fire'}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:text-slate-100 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handlePauseToggle}
              disabled={Boolean(runSummary)}
              className="px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>

        {/* Health, Lives, and Ship Upgrades Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <span className="text-slate-400 whitespace-nowrap">Hull</span>
            <div className="flex-1 max-w-[180px] h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  healthPct > 50 ? 'bg-emerald-500' : healthPct > 25 ? 'bg-amber-500' : 'bg-red-500'
                }`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
            <span className="font-mono tabular-nums text-slate-200">
              {hud.health}/{hud.maxHealth}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-300">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>Lives: {hud.lives}</span>
            </span>

            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Weapon Lv.{hud.weaponLevel}</span>
            </span>

            {hud.shieldCharges > 0 && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-sky-300">
                <Shield className="w-3.5 h-3.5" />
                <span>Shield {hud.shieldCharges}</span>
              </span>
            )}

            {hud.scoreMultiplier > 1 && (
              <span className="font-mono font-semibold text-fuchsia-300">
                {hud.scoreMultiplier}x Score
              </span>
            )}
          </div>
        </div>

        {/* Boss Health Bar (visible only during boss wave) */}
        {hud.bossActive && (
          <div className="pt-2 border-t border-slate-800/80 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-rose-400">{hud.bossName}</span>
              <span className="font-mono tabular-nums text-slate-300">
                {hud.bossHealth.toLocaleString()} / {hud.bossMaxHealth.toLocaleString()}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-100"
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Playable Game Canvas Area */}
      <div className="relative w-full max-w-[720px] flex flex-col items-center">
        <SpaceShooterCanvas
          ref={canvasRef}
          runKey={runKey}
          difficulty={difficulty}
          mode={mode}
          isPaused={isPaused}
          autoFire={autoFire}
          onToggleAutoFire={onToggleAutoFire}
          onHudUpdate={handleHudUpdate}
          onPauseRequested={handlePauseToggle}
          onRunEnded={handleRunEnded}
        />

        {/* Non-obstructive top-edge wave banner */}
        {hud.waveMessage && !isPaused && !runSummary && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-950/80 border border-slate-700/80 rounded text-xs font-medium text-amber-300 whitespace-nowrap">
            {hud.waveMessage}
          </div>
        )}

        {/* Pause Overlay */}
        {isPaused && !runSummary && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game paused"
            className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs rounded-lg p-4"
          >
            <div className="w-full max-w-xs p-6 bg-[#111827] border border-slate-700 rounded-lg text-center space-y-4">
              <div>
                <h2 className="font-display text-3xl font-bold text-slate-100">Paused</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Wave {hud.wave} · Score {hud.score.toLocaleString()}
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>

                <button
                  type="button"
                  onClick={onReturnHome}
                  className="w-full py-2 px-4 text-sm font-medium text-slate-400 hover:text-slate-100 transition-colors"
                >
                  Return to Home
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Advertisement Slot 2: Strictly Below the Gameplay Area */}
      <AdSlot position="bottom" />

      {/* Game Over / Sector Cleared Modal */}
      {runSummary && (
        <GameOverModal
          summary={runSummary}
          personalBest={bestScore}
          isNewBest={isNewBest}
          newlyUnlocked={newlyUnlocked}
          canRespawnWithAd={canRespawnWithAd}
          respawnUsed={respawnUsed}
          isLoadingAd={isLoadingAd}
          onWatchAdRespawn={handleWatchAdRespawn}
          onRestart={handleRestart}
          onReturnHome={onReturnHome}
        />
      )}
    </main>
  );
}
