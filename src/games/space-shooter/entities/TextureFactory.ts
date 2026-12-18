import type Phaser from 'phaser';

export function createSpaceShooterTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('player-ship')) {
    return;
  }

  // 1. Player Interceptor Ship (48x48)
  const playerGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  // Wing engines
  playerGfx.fillStyle(0x0ea5e9, 0.9);
  playerGfx.fillRoundedRect(10, 34, 6, 9, 2);
  playerGfx.fillRoundedRect(32, 34, 6, 9, 2);
  // Outer wings
  playerGfx.fillStyle(0x334155, 1);
  playerGfx.fillTriangle(24, 6, 2, 38, 18, 34);
  playerGfx.fillTriangle(24, 6, 46, 38, 30, 34);
  // Wing accents
  playerGfx.fillStyle(0xf59e0b, 1);
  playerGfx.fillTriangle(8, 35, 15, 22, 16, 34);
  playerGfx.fillTriangle(40, 35, 33, 22, 32, 34);
  // Center fuselage
  playerGfx.fillStyle(0xe2e8f0, 1);
  playerGfx.fillTriangle(24, 2, 15, 36, 33, 36);
  // Cockpit canopy
  playerGfx.fillStyle(0x38bdf8, 1);
  playerGfx.fillEllipse(24, 19, 7, 13);
  playerGfx.fillStyle(0xbae6fd, 0.8);
  playerGfx.fillEllipse(23, 17, 3, 6);
  playerGfx.generateTexture('player-ship', 48, 48);
  playerGfx.destroy();

  // 2. Shield Ring (66x66)
  const shieldGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  shieldGfx.lineStyle(2.5, 0x38bdf8, 0.85);
  shieldGfx.strokeCircle(33, 33, 30);
  shieldGfx.lineStyle(1, 0xbae6fd, 0.45);
  shieldGfx.strokeCircle(33, 33, 26);
  shieldGfx.fillStyle(0x38bdf8, 0.12);
  shieldGfx.fillCircle(33, 33, 29);
  shieldGfx.generateTexture('shield-ring', 66, 66);
  shieldGfx.destroy();

  // 3. Player Laser Bolt (8x22)
  const pBullet = scene.make.graphics({ x: 0, y: 0 }, false);
  pBullet.fillStyle(0x38bdf8, 0.35);
  pBullet.fillRoundedRect(0, 0, 8, 22, 4);
  pBullet.fillStyle(0xe0f2fe, 1);
  pBullet.fillRoundedRect(2, 2, 4, 18, 2);
  pBullet.generateTexture('player-bullet', 8, 22);
  pBullet.destroy();

  // 4. Player Overcharged Plasma (10x24)
  const pPlasma = scene.make.graphics({ x: 0, y: 0 }, false);
  pPlasma.fillStyle(0xf59e0b, 0.38);
  pPlasma.fillRoundedRect(0, 0, 10, 24, 5);
  pPlasma.fillStyle(0xfef3c7, 1);
  pPlasma.fillRoundedRect(2.5, 2, 5, 20, 2.5);
  pPlasma.generateTexture('player-plasma', 10, 24);
  pPlasma.destroy();

  // 5. Enemy Scout (36x36)
  const scoutGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  scoutGfx.fillStyle(0xef4444, 1);
  scoutGfx.fillTriangle(18, 33, 4, 9, 32, 9);
  scoutGfx.fillStyle(0x991b1b, 1);
  scoutGfx.fillTriangle(18, 27, 10, 11, 26, 11);
  scoutGfx.fillStyle(0xfca5a5, 1);
  scoutGfx.fillCircle(18, 17, 4);
  scoutGfx.generateTexture('enemy-scout', 36, 36);
  scoutGfx.destroy();

  // 6. Enemy Interceptor (42x42)
  const interGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  interGfx.fillStyle(0xf97316, 1);
  interGfx.fillTriangle(21, 38, 3, 14, 15, 8);
  interGfx.fillTriangle(21, 38, 39, 14, 27, 8);
  interGfx.fillStyle(0x475569, 1);
  interGfx.fillRoundedRect(14, 6, 14, 22, 4);
  interGfx.fillStyle(0xfed7aa, 1);
  interGfx.fillEllipse(21, 22, 6, 10);
  interGfx.generateTexture('enemy-interceptor', 42, 42);
  interGfx.destroy();

  // 7. Enemy Bomber (54x52)
  const bomberGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  bomberGfx.fillStyle(0x475569, 1);
  bomberGfx.fillRoundedRect(4, 10, 46, 26, 8);
  bomberGfx.fillStyle(0xdc2626, 1);
  bomberGfx.fillTriangle(27, 48, 12, 22, 42, 22);
  bomberGfx.fillStyle(0xf59e0b, 1);
  bomberGfx.fillCircle(11, 22, 4);
  bomberGfx.fillCircle(43, 22, 4);
  bomberGfx.fillStyle(0xfef08a, 1);
  bomberGfx.fillCircle(27, 29, 5);
  bomberGfx.generateTexture('enemy-bomber', 54, 52);
  bomberGfx.destroy();

  // 8. Enemy Sniper (40x42)
  const sniperGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  sniperGfx.fillStyle(0x1e293b, 1);
  sniperGfx.fillTriangle(20, 40, 6, 6, 34, 6);
  sniperGfx.lineStyle(2, 0xf43f5e, 1);
  sniperGfx.strokeTriangle(20, 38, 8, 8, 32, 8);
  sniperGfx.fillStyle(0xfb7185, 1);
  sniperGfx.fillCircle(20, 20, 5);
  sniperGfx.generateTexture('enemy-sniper', 40, 42);
  sniperGfx.destroy();

  // 9. Boss Dreadnought (140x104)
  const bossGfx = scene.make.graphics({ x: 0, y: 0 }, false);
  // Outer armored hull
  bossGfx.fillStyle(0x1e293b, 1);
  bossGfx.fillRoundedRect(8, 14, 124, 54, 12);
  // Forward prow
  bossGfx.fillStyle(0x334155, 1);
  bossGfx.fillTriangle(70, 98, 28, 42, 112, 42);
  // Crimson armor plates
  bossGfx.fillStyle(0xb91c1c, 1);
  bossGfx.fillRoundedRect(14, 24, 26, 36, 5);
  bossGfx.fillRoundedRect(100, 24, 26, 36, 5);
  bossGfx.fillTriangle(70, 90, 48, 48, 92, 48);
  // Reactor core
  bossGfx.fillStyle(0xf59e0b, 1);
  bossGfx.fillCircle(70, 52, 13);
  bossGfx.fillStyle(0xfef3c7, 1);
  bossGfx.fillCircle(70, 52, 6);
  // Cannon emitters
  bossGfx.fillStyle(0xf87171, 1);
  bossGfx.fillRect(24, 60, 6, 14);
  bossGfx.fillRect(110, 60, 6, 14);
  bossGfx.lineStyle(2, 0x94a3b8, 0.7);
  bossGfx.strokeRoundedRect(8, 14, 124, 54, 12);
  bossGfx.generateTexture('enemy-boss', 140, 104);
  bossGfx.destroy();

  // 10. Enemy Bullet (12x12)
  const eBullet = scene.make.graphics({ x: 0, y: 0 }, false);
  eBullet.fillStyle(0xef4444, 0.45);
  eBullet.fillCircle(6, 6, 6);
  eBullet.fillStyle(0xfecaca, 1);
  eBullet.fillCircle(6, 6, 3.2);
  eBullet.generateTexture('enemy-bullet', 12, 12);
  eBullet.destroy();

  // 11. Power-up textures (26x26)
  const makePowerUp = (key: string, ringColor: number, innerColor: number, symbol: 'W' | 'S' | 'H' | 'X') => {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x0f172a, 0.92);
    g.fillCircle(13, 13, 12);
    g.lineStyle(2.2, ringColor, 1);
    g.strokeCircle(13, 13, 11);
    g.fillStyle(innerColor, 1);
    if (symbol === 'H') {
      g.fillRect(11, 7, 4, 12);
      g.fillRect(7, 11, 12, 4);
    } else if (symbol === 'S') {
      g.strokeCircle(13, 13, 5.5);
    } else if (symbol === 'W') {
      g.fillTriangle(13, 6, 7, 18, 19, 18);
    } else {
      g.fillRect(9, 9, 8, 8);
    }
    g.generateTexture(key, 26, 26);
    g.destroy();
  };

  makePowerUp('powerup-weapon', 0xf59e0b, 0xfcd34d, 'W');
  makePowerUp('powerup-shield', 0x38bdf8, 0x7dd3fc, 'S');
  makePowerUp('powerup-health', 0x10b981, 0x34d399, 'H');
  makePowerUp('powerup-multiplier', 0xe879f9, 0xf0abfc, 'X');

  // 12. Particle Spark (8x8)
  const spark = scene.make.graphics({ x: 0, y: 0 }, false);
  spark.fillStyle(0xffffff, 1);
  spark.fillCircle(4, 4, 4);
  spark.generateTexture('particle-spark', 8, 8);
  spark.destroy();
}
