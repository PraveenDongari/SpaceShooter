import type { Difficulty } from '../../../types/game';

export const CANVAS_WIDTH = 720;
export const CANVAS_HEIGHT = 600;
export const CAMPAIGN_FINAL_WAVE = 10;

export type EnemyKind = 'scout' | 'interceptor' | 'bomber' | 'sniper';
export type PowerUpKind = 'weapon' | 'shield' | 'health' | 'multiplier';

export interface DifficultyConfig {
  label: string;
  description: string;
  enemyHpMultiplier: number;
  enemySpeedMultiplier: number;
  enemyFireRateMultiplier: number;
  enemyBulletSpeed: number;
  scoreMultiplier: number;
  startingLives: number;
  playerMaxHealth: number;
  powerUpDropChance: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: 'Easy',
    description: 'Relaxed enemy speed, generous drops, 4 lives.',
    enemyHpMultiplier: 0.85,
    enemySpeedMultiplier: 0.82,
    enemyFireRateMultiplier: 0.72,
    enemyBulletSpeed: 210,
    scoreMultiplier: 0.85,
    startingLives: 4,
    playerMaxHealth: 120,
    powerUpDropChance: 0.24,
  },
  medium: {
    label: 'Medium',
    description: 'Balanced arcade pace, 3 lives.',
    enemyHpMultiplier: 1.0,
    enemySpeedMultiplier: 1.0,
    enemyFireRateMultiplier: 1.0,
    enemyBulletSpeed: 255,
    scoreMultiplier: 1.0,
    startingLives: 3,
    playerMaxHealth: 100,
    powerUpDropChance: 0.19,
  },
  hard: {
    label: 'Hard',
    description: 'Faster fleets, denser fire, higher score bonus.',
    enemyHpMultiplier: 1.25,
    enemySpeedMultiplier: 1.18,
    enemyFireRateMultiplier: 1.25,
    enemyBulletSpeed: 300,
    scoreMultiplier: 1.35,
    startingLives: 3,
    playerMaxHealth: 100,
    powerUpDropChance: 0.16,
  },
  expert: {
    label: 'Expert',
    description: 'Relentless firestorms, 2 lives, 1.75x score.',
    enemyHpMultiplier: 1.5,
    enemySpeedMultiplier: 1.32,
    enemyFireRateMultiplier: 1.48,
    enemyBulletSpeed: 345,
    scoreMultiplier: 1.75,
    startingLives: 2,
    playerMaxHealth: 85,
    powerUpDropChance: 0.14,
  },
};

export interface EnemyArchetype {
  kind: EnemyKind;
  texture: string;
  baseHp: number;
  baseSpeed: number;
  score: number;
  fireCooldownMs: number;
  collisionDamage: number;
  radius: number;
}

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetype> = {
  scout: {
    kind: 'scout',
    texture: 'enemy-scout',
    baseHp: 20,
    baseSpeed: 155,
    score: 50,
    fireCooldownMs: 2200,
    collisionDamage: 22,
    radius: 16,
  },
  interceptor: {
    kind: 'interceptor',
    texture: 'enemy-interceptor',
    baseHp: 38,
    baseSpeed: 118,
    score: 90,
    fireCooldownMs: 1650,
    collisionDamage: 28,
    radius: 18,
  },
  bomber: {
    kind: 'bomber',
    texture: 'enemy-bomber',
    baseHp: 85,
    baseSpeed: 74,
    score: 160,
    fireCooldownMs: 1950,
    collisionDamage: 38,
    radius: 23,
  },
  sniper: {
    kind: 'sniper',
    texture: 'enemy-sniper',
    baseHp: 45,
    baseSpeed: 92,
    score: 130,
    fireCooldownMs: 1450,
    collisionDamage: 26,
    radius: 18,
  },
};
