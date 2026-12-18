import type { DailyChallenge, Difficulty, GameMode, RunSummary } from '../types/game';
import { storageService } from './storageService';

const DAILY_KEY = 'daily_challenge';

interface ChallengeTemplate {
  id: string;
  title: string;
  description: string;
  metric: DailyChallenge['metric'];
  target: number;
  minDifficulty?: Difficulty;
  requiredMode?: GameMode;
}

const CHALLENGE_POOL: ChallengeTemplate[] = [
  {
    id: 'daily_enemies_60',
    title: 'Sector Sweep',
    description: 'Destroy 60 enemy ships today on Medium difficulty or higher.',
    metric: 'enemies',
    target: 60,
    minDifficulty: 'medium',
  },
  {
    id: 'daily_score_3500',
    title: 'High Orbit Ace',
    description: 'Reach 3,500 points in a single run.',
    metric: 'score',
    target: 3500,
  },
  {
    id: 'daily_boss_hunter',
    title: 'Capital Threat',
    description: 'Defeat 2 dreadnought bosses today.',
    metric: 'bosses',
    target: 2,
  },
  {
    id: 'daily_endless_6',
    title: 'Endless Endurance',
    description: 'Reach Wave 6 in Endless Survival mode.',
    metric: 'waves',
    target: 6,
    requiredMode: 'endless',
  },
  {
    id: 'daily_hard_40',
    title: 'Redline Engagement',
    description: 'Destroy 40 enemy ships on Hard or Expert difficulty.',
    metric: 'enemies',
    target: 40,
    minDifficulty: 'hard',
  },
];

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pickTemplateForDate(dateKey: string): ChallengeTemplate {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return CHALLENGE_POOL[hash % CHALLENGE_POOL.length];
}

export const dailyChallengeService = {
  getTodayChallenge(): DailyChallenge {
    const dateKey = getTodayKey();
    const stored = storageService.get<DailyChallenge | null>(DAILY_KEY, null);
    if (stored && stored.dateKey === dateKey) {
      return stored;
    }

    const template = pickTemplateForDate(dateKey);
    const fresh: DailyChallenge = {
      ...template,
      dateKey,
      progress: 0,
      completed: false,
    };
    storageService.set(DAILY_KEY, fresh);
    return fresh;
  },

  recordRun(summary: RunSummary): { challenge: DailyChallenge; justCompleted: boolean } {
    const challenge = this.getTodayChallenge();
    if (challenge.completed) {
      return { challenge, justCompleted: false };
    }

    if (
      challenge.minDifficulty &&
      DIFFICULTY_RANK[summary.difficulty] < DIFFICULTY_RANK[challenge.minDifficulty]
    ) {
      return { challenge, justCompleted: false };
    }

    if (challenge.requiredMode && summary.mode !== challenge.requiredMode) {
      return { challenge, justCompleted: false };
    }

    let nextProgress = challenge.progress;
    if (challenge.metric === 'enemies') {
      nextProgress += summary.enemiesDefeated;
    } else if (challenge.metric === 'bosses') {
      nextProgress += summary.bossesDefeated;
    } else if (challenge.metric === 'score') {
      nextProgress = Math.max(nextProgress, summary.score);
    } else if (challenge.metric === 'waves') {
      nextProgress = Math.max(nextProgress, summary.wave);
    }

    const completed = nextProgress >= challenge.target;
    const updated: DailyChallenge = {
      ...challenge,
      progress: Math.min(challenge.target, nextProgress),
      completed,
    };

    storageService.set(DAILY_KEY, updated);
    return { challenge: updated, justCompleted: completed };
  },
};
