export type GameId =
  | 'space-shooter'
  | 'zombie-survival'
  | 'tank-battle'
  | 'arena-shooter'
  | 'bullet-hell'
  | 'target-shooting'
  | 'alien-invasion';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type GameMode = 'waves' | 'endless';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover' | 'victory';

export interface GameHUDState {
  score: number;
  wave: number;
  health: number;
  maxHealth: number;
  lives: number;
  weaponLevel: number;
  shieldCharges: number;
  scoreMultiplier: number;
  enemiesDefeated: number;
  bossActive: boolean;
  bossName: string;
  bossHealth: number;
  bossMaxHealth: number;
  waveMessage: string | null;
}

export interface RunSummary {
  gameId: GameId;
  score: number;
  wave: number;
  difficulty: Difficulty;
  mode: GameMode;
  enemiesDefeated: number;
  bossesDefeated: number;
  damageFreeWaves: number;
  timestamp: number;
  isVictory: boolean;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: 'enemies' | 'bosses' | 'wave' | 'score' | 'expert_score' | 'damage_free_wave';
}

export interface AchievementProgress extends AchievementDefinition {
  unlocked: boolean;
  unlockedAt: number | null;
  progress: number;
}

export interface DailyChallenge {
  id: string;
  dateKey: string;
  title: string;
  description: string;
  metric: 'enemies' | 'score' | 'waves' | 'bosses';
  minDifficulty?: Difficulty;
  requiredMode?: GameMode;
  target: number;
  progress: number;
  completed: boolean;
}

export interface PlatformSettings {
  difficulty: Difficulty;
  mode: GameMode;
  muted: boolean;
  autoFire: boolean;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  subtitle: string;
  status: 'playable' | 'coming_soon';
  genre: string;
  controlsSummary: string;
}
