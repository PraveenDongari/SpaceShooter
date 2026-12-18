import type { AchievementDefinition, AchievementProgress, RunSummary } from '../types/game';
import { scoreService } from './scoreService';
import { storageService } from './storageService';

const ACHIEVEMENTS_KEY = 'achievements';

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_contact',
    title: 'First Contact',
    description: 'Destroy 25 enemy ships across all runs.',
    target: 25,
    metric: 'enemies',
  },
  {
    id: 'fleet_breaker',
    title: 'Fleet Breaker',
    description: 'Destroy 250 enemy ships across all runs.',
    target: 250,
    metric: 'enemies',
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Defeat your first dreadnought boss.',
    target: 1,
    metric: 'bosses',
  },
  {
    id: 'survivor_five',
    title: 'Orbital Survivor',
    description: 'Reach Wave 5 in a single run.',
    target: 5,
    metric: 'wave',
  },
  {
    id: 'endless_legend',
    title: 'Deep Space Legend',
    description: 'Reach Wave 12 in a single run.',
    target: 12,
    metric: 'wave',
  },
  {
    id: 'ace_pilot',
    title: 'Ace Pilot',
    description: 'Score 5,000 points in one run.',
    target: 5000,
    metric: 'score',
  },
  {
    id: 'untouchable',
    title: 'Clean Sector',
    description: 'Clear a wave without taking hull damage.',
    target: 1,
    metric: 'damage_free_wave',
  },
  {
    id: 'expert_commander',
    title: 'Expert Commander',
    description: 'Score 2,500+ points on Expert difficulty.',
    target: 2500,
    metric: 'expert_score',
  },
];

interface StoredAchievements {
  unlocked: Record<string, number>;
  bestProgress: Record<string, number>;
}

const DEFAULT_DATA: StoredAchievements = {
  unlocked: {},
  bestProgress: {},
};

export const achievementService = {
  getAll(): AchievementProgress[] {
    const stored = storageService.get<StoredAchievements>(ACHIEVEMENTS_KEY, DEFAULT_DATA);
    const totals = scoreService.getLifetimeTotals();
    const bestScore = scoreService.getBestScore('space-shooter');
    const bestWave = scoreService.getBestWave('space-shooter');
    const expertBest = scoreService.getBestScoreByDifficulty('space-shooter', 'expert');

    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      let liveValue = stored.bestProgress[def.id] ?? 0;
      if (def.metric === 'enemies') liveValue = Math.max(liveValue, totals.totalEnemiesDefeated);
      if (def.metric === 'bosses') liveValue = Math.max(liveValue, totals.totalBossesDefeated);
      if (def.metric === 'wave') liveValue = Math.max(liveValue, bestWave);
      if (def.metric === 'score') liveValue = Math.max(liveValue, bestScore);
      if (def.metric === 'expert_score') liveValue = Math.max(liveValue, expertBest);

      const unlockedAt = stored.unlocked[def.id] ?? null;
      return {
        ...def,
        unlocked: unlockedAt !== null,
        unlockedAt,
        progress: Math.min(def.target, liveValue),
      };
    });
  },

  evaluateRun(summary: RunSummary): AchievementDefinition[] {
    const stored = storageService.get<StoredAchievements>(ACHIEVEMENTS_KEY, DEFAULT_DATA);
    const totals = scoreService.getLifetimeTotals();
    const newlyUnlocked: AchievementDefinition[] = [];
    const now = Date.now();

    for (const def of ACHIEVEMENT_DEFINITIONS) {
      let value = stored.bestProgress[def.id] ?? 0;
      switch (def.metric) {
        case 'enemies':
          value = Math.max(value, totals.totalEnemiesDefeated);
          break;
        case 'bosses':
          value = Math.max(value, totals.totalBossesDefeated);
          break;
        case 'wave':
          value = Math.max(value, summary.wave);
          break;
        case 'score':
          value = Math.max(value, summary.score);
          break;
        case 'expert_score':
          if (summary.difficulty === 'expert') {
            value = Math.max(value, summary.score);
          }
          break;
        case 'damage_free_wave':
          value = Math.max(value, summary.damageFreeWaves);
          break;
      }

      stored.bestProgress[def.id] = value;

      if (!stored.unlocked[def.id] && value >= def.target) {
        stored.unlocked[def.id] = now;
        newlyUnlocked.push(def);
      }
    }

    storageService.set(ACHIEVEMENTS_KEY, stored);
    return newlyUnlocked;
  },
};
