import type { GameMode } from '../../../types/game';
import { CAMPAIGN_FINAL_WAVE, CANVAS_WIDTH, type EnemyKind } from '../config/gameConfig';

export interface SpawnInstruction {
  kind: EnemyKind;
  x: number;
  delayMs: number;
}

export interface WavePlan {
  wave: number;
  isBossWave: boolean;
  bossName: string;
  bossHp: number;
  spawns: SpawnInstruction[];
}

const BOSS_NAMES = [
  'Vanguard Dreadnought',
  'Crimson Bastion',
  'Aegis Carrier',
  'Solaris Leviathan',
  'Apex Flagship',
];

export function isBossWaveNumber(wave: number, mode: GameMode): boolean {
  if (mode === 'waves' && wave === CAMPAIGN_FINAL_WAVE) {
    return true;
  }
  return wave % 3 === 0;
}

export function buildWavePlan(wave: number, mode: GameMode): WavePlan {
  const isBossWave = isBossWaveNumber(wave, mode);

  if (isBossWave) {
    const bossIndex = Math.max(0, Math.floor((wave - 1) / 3)) % BOSS_NAMES.length;
    const bossHp = Math.round(720 + wave * 240);
    return {
      wave,
      isBossWave: true,
      bossName: BOSS_NAMES[bossIndex],
      bossHp,
      spawns: [],
    };
  }

  const totalCount = Math.min(34, 7 + wave * 3);
  const spawns: SpawnInstruction[] = [];
  const margin = 56;
  const usableWidth = CANVAS_WIDTH - margin * 2;
  const intervalBase = Math.max(380, 940 - wave * 42);

  let currentDelay = 550;

  for (let i = 0; i < totalCount; i++) {
    const roll = Math.random();
    let kind: EnemyKind = 'scout';

    if (wave >= 5 && roll > 0.82) {
      kind = 'bomber';
    } else if (wave >= 4 && roll > 0.62) {
      kind = 'sniper';
    } else if (wave >= 2 && roll > 0.36) {
      kind = 'interceptor';
    }

    // Occasional twin formation burst
    if (i > 0 && i % 5 === 0 && i + 1 < totalCount) {
      const xLeft = margin + Math.random() * (usableWidth * 0.4);
      const xRight = CANVAS_WIDTH - xLeft;
      spawns.push({ kind, x: xLeft, delayMs: currentDelay });
      spawns.push({ kind, x: xRight, delayMs: currentDelay + 120 });
      i++;
      currentDelay += intervalBase;
      continue;
    }

    const x = margin + Math.random() * usableWidth;
    spawns.push({ kind, x, delayMs: currentDelay });
    currentDelay += intervalBase * (0.75 + Math.random() * 0.45);
  }

  return {
    wave,
    isBossWave: false,
    bossName: '',
    bossHp: 0,
    spawns,
  };
}
