import type { Difficulty, GameId, PlatformSettings, RunSummary } from '../types/game';
import { storageService } from './storageService';

interface StoredScores {
  bestOverall: Record<string, number>;
  bestByDifficulty: Record<string, Record<Difficulty, number>>;
  bestWave: Record<string, number>;
  recentRuns: RunSummary[];
  totalEnemiesDefeated: number;
  totalBossesDefeated: number;
}

const SCORES_KEY = 'scores';
const SETTINGS_KEY = 'settings';

const DEFAULT_SCORES: StoredScores = {
  bestOverall: {},
  bestByDifficulty: {},
  bestWave: {},
  recentRuns: [],
  totalEnemiesDefeated: 0,
  totalBossesDefeated: 0,
};

const DEFAULT_SETTINGS: PlatformSettings = {
  difficulty: 'medium',
  mode: 'waves',
  muted: false,
  autoFire: false,
};

export const scoreService = {
  getSettings(): PlatformSettings {
    return {
      ...DEFAULT_SETTINGS,
      ...storageService.get<Partial<PlatformSettings>>(SETTINGS_KEY, DEFAULT_SETTINGS),
    };
  },

  saveSettings(patch: Partial<PlatformSettings>): PlatformSettings {
    const next = { ...this.getSettings(), ...patch };
    storageService.set(SETTINGS_KEY, next);
    return next;
  },

  getBestScore(gameId: GameId): number {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    return data.bestOverall[gameId] ?? 0;
  },

  getBestScoreByDifficulty(gameId: GameId, difficulty: Difficulty): number {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    return data.bestByDifficulty[gameId]?.[difficulty] ?? 0;
  },

  getBestWave(gameId: GameId): number {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    return data.bestWave[gameId] ?? 0;
  },

  getRecentRuns(gameId?: GameId): RunSummary[] {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    const runs = data.recentRuns ?? [];
    return gameId ? runs.filter((r) => r.gameId === gameId) : runs;
  },

  getLifetimeTotals(): { totalEnemiesDefeated: number; totalBossesDefeated: number } {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    return {
      totalEnemiesDefeated: data.totalEnemiesDefeated ?? 0,
      totalBossesDefeated: data.totalBossesDefeated ?? 0,
    };
  },

  recordRun(summary: RunSummary): { isNewBest: boolean; previousBest: number } {
    const data = storageService.get<StoredScores>(SCORES_KEY, DEFAULT_SCORES);
    const previousBest = data.bestOverall[summary.gameId] ?? 0;
    const isNewBest = summary.score > previousBest;

    if (isNewBest) {
      data.bestOverall[summary.gameId] = summary.score;
    }

    if (!data.bestByDifficulty[summary.gameId]) {
      data.bestByDifficulty[summary.gameId] = {
        easy: 0,
        medium: 0,
        hard: 0,
        expert: 0,
      };
    }

    const diffBest = data.bestByDifficulty[summary.gameId][summary.difficulty] ?? 0;
    if (summary.score > diffBest) {
      data.bestByDifficulty[summary.gameId][summary.difficulty] = summary.score;
    }

    const waveBest = data.bestWave[summary.gameId] ?? 0;
    if (summary.wave > waveBest) {
      data.bestWave[summary.gameId] = summary.wave;
    }

    data.totalEnemiesDefeated = (data.totalEnemiesDefeated ?? 0) + summary.enemiesDefeated;
    data.totalBossesDefeated = (data.totalBossesDefeated ?? 0) + summary.bossesDefeated;
    data.recentRuns = [summary, ...(data.recentRuns ?? [])].slice(0, 12);

    storageService.set(SCORES_KEY, data);

    return { isNewBest, previousBest };
  },
};
