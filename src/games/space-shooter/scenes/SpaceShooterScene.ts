import Phaser from 'phaser';
import { soundService } from '../../../services/soundService';
import type { Difficulty, GameHUDState, GameMode, RunSummary } from '../../../types/game';
import {
  CAMPAIGN_FINAL_WAVE,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIFFICULTY_CONFIGS,
  ENEMY_ARCHETYPES,
  type EnemyKind,
  type PowerUpKind,
} from '../config/gameConfig';
import { createSpaceShooterTextures } from '../entities/TextureFactory';
import { buildWavePlan, type SpawnInstruction, type WavePlan } from '../systems/WaveManager';

export interface SceneCallbacks {
  onHudUpdate: (hud: GameHUDState) => void;
  onPauseRequested: () => void;
  onRunEnded: (summary: RunSummary) => void;
}

export interface SceneInitOptions {
  difficulty: Difficulty;
  mode: GameMode;
  autoFire: boolean;
  callbacks: SceneCallbacks;
}

interface StarDot {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
}

interface PooledEnemyMeta {
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  score: number;
  speed: number;
  fireCooldown: number;
  nextFireAt: number;
  collisionDamage: number;
  phaseOffset: number;
  spawnX: number;
}

export class SpaceShooterScene extends Phaser.Scene {
  private options!: SceneInitOptions;

  // Game state
  private gameTime = 0;
  private isPaused = false;
  private isEnded = false;
  private score = 0;
  private wave = 1;
  private health = 100;
  private maxHealth = 100;
  private lives = 3;
  private weaponLevel = 1;
  private shieldCharges = 0;
  private scoreMultiplier = 1;
  private multiplierExpiresAt = 0;
  private invulnerableUntil = 0;
  private enemiesDefeated = 0;
  private bossesDefeated = 0;
  private damageFreeWaves = 0;
  private tookDamageThisWave = false;

  // Wave scheduling
  private wavePlan: WavePlan | null = null;
  private pendingSpawns: SpawnInstruction[] = [];
  private waveStartedAt = 0;
  private waveClearPendingAt = 0;
  private waveMessage: string | null = null;
  private waveMessageUntil = 0;

  // Entities & pools
  private player!: Phaser.Physics.Arcade.Image;
  private shieldRing!: Phaser.GameObjects.Image;
  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private powerUps!: Phaser.Physics.Arcade.Group;
  private enemyMeta = new WeakMap<Phaser.Physics.Arcade.Image, PooledEnemyMeta>();
  private bulletDamage = new WeakMap<Phaser.Physics.Arcade.Image, number>();
  private powerUpKindMap = new WeakMap<Phaser.Physics.Arcade.Image, PowerUpKind>();

  // Boss state
  private boss: Phaser.Physics.Arcade.Image | null = null;
  private bossActive = false;
  private bossName = '';
  private bossHp = 0;
  private bossMaxHp = 0;
  private bossNextAttackAt = 0;
  private bossAttackStep = 0;
  private bossSpawnedReinforcements = false;

  // Visual layers
  private starGraphics!: Phaser.GameObjects.Graphics;
  private stars: StarDot[] = [];
  private burstEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Input state
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private keyP!: Phaser.Input.Keyboard.Key;
  private mouseFiring = false;
  private lastShotAt = 0;
  private autoFire = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFiring = false;
  private pointerDragActive = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // HUD throttle
  private lastHudPushAt = 0;

  constructor(options: SceneInitOptions) {
    super({ key: 'SpaceShooterScene' });
    this.options = options;
    this.autoFire = options.autoFire;
  }

  public create(): void {
    createSpaceShooterTextures(this);

    const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    this.maxHealth = diffCfg.playerMaxHealth;
    this.health = diffCfg.playerMaxHealth;
    this.lives = diffCfg.startingLives;

    // Starfield background
    this.starGraphics = this.add.graphics();
    this.initStars();

    // Explosion particle emitter
    this.burstEmitter = this.add.particles(0, 0, 'particle-spark', {
      speed: { min: 45, max: 210 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 220, max: 460 },
      emitting: false,
    });
    this.burstEmitter.setDepth(20);

    // Object Pools
    this.playerBullets = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 90,
      runChildUpdate: false,
    });

    this.enemyBullets = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 180,
      runChildUpdate: false,
    });

    this.enemies = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 45,
      runChildUpdate: false,
    });

    this.powerUps = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 20,
      runChildUpdate: false,
    });

    // Player ship
    this.player = this.physics.add.image(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 74, 'player-ship');
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(10);
    if (this.player.body) {
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      body.setCircle(14, 10, 10);
    }

    this.shieldRing = this.add.image(this.player.x, this.player.y, 'shield-ring');
    this.shieldRing.setDepth(11);
    this.shieldRing.setVisible(false);

    // Collisions
    this.physics.add.overlap(
      this.playerBullets,
      this.enemies,
      this.handlePlayerBulletHitEnemy as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.enemyBullets,
      this.player,
      this.handleEnemyBulletHitPlayer as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.enemies,
      this.player,
      this.handleEnemyCollidePlayer as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.powerUps,
      this.player,
      this.handleCollectPowerUp as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    // Inputs
    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.keyP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);

      this.keyEsc.on('down', () => {
        if (!this.isEnded && !this.isPaused) {
          this.options.callbacks.onPauseRequested();
        }
      });

      this.keyP.on('down', () => {
        if (!this.isEnded && !this.isPaused) {
          this.options.callbacks.onPauseRequested();
        }
      });
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isPaused || this.isEnded) return;
      if (pointer.wasTouch) {
        this.pointerDragActive = true;
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
        this.mouseFiring = true;
      } else {
        this.mouseFiring = true;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDragActive || this.isPaused || this.isEnded) return;
      if (pointer.isDown && pointer.wasTouch) {
        const dx = pointer.x - this.lastPointerX;
        const dy = pointer.y - this.lastPointerY;
        this.player.x = Phaser.Math.Clamp(this.player.x + dx, 24, CANVAS_WIDTH - 24);
        this.player.y = Phaser.Math.Clamp(this.player.y + dy, 30, CANVAS_HEIGHT - 28);
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
      }
    });

    this.input.on('pointerup', () => {
      this.mouseFiring = false;
      this.pointerDragActive = false;
    });

    this.startWave(1);
    if (this.isPaused && this.physics?.world) {
      this.physics.world.pause();
    }
    this.pushHud(true);
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    const world = this.physics?.world;
    if (paused) {
      world?.pause();
      this.mouseFiring = false;
      this.pointerDragActive = false;
    } else if (!this.isEnded) {
      world?.resume();
    }
  }

  public setAutoFire(enabled: boolean): void {
    this.autoFire = enabled;
  }

  public setTouchControls(dx: number, dy: number, firing: boolean): void {
    this.touchMoveX = Phaser.Math.Clamp(dx, -1, 1);
    this.touchMoveY = Phaser.Math.Clamp(dy, -1, 1);
    this.touchFiring = firing;
  }

  public respawnPlayer(): void {
    if (!this.isEnded) return;
    this.isEnded = false;
    this.isPaused = false;
    this.lives = 1;
    this.health = this.maxHealth;
    this.shieldCharges = 1;
    this.invulnerableUntil = this.gameTime + 3000;
    this.player.enableBody(true, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 74, true, true);
    this.clearAllEnemyBullets();
    this.physics.world.resume();
    this.showWaveBanner('Emergency Respawn Ready', 1800);
    this.pushHud(true);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    this.updateStars(dt);

    if (this.isPaused || this.isEnded) {
      return;
    }

    this.gameTime += dt;

    if (this.scoreMultiplier > 1 && this.gameTime >= this.multiplierExpiresAt) {
      this.scoreMultiplier = 1;
    }

    if (this.waveMessage && this.gameTime >= this.waveMessageUntil) {
      this.waveMessage = null;
    }

    this.handlePlayerMovement();
    this.handlePlayerShooting();
    this.updateShieldVisual();
    this.processWaveSpawns();
    this.updateEnemies();
    this.updateBoss();
    this.recycleOffscreenObjects();
    this.checkWaveCompletion();

    if (this.gameTime - this.lastHudPushAt >= 65) {
      this.pushHud(false);
    }
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      const layer = i % 3;
      this.stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        speed: layer === 0 ? 22 : layer === 1 ? 48 : 88,
        size: layer === 0 ? 1 : layer === 1 ? 1.5 : 2.1,
        alpha: layer === 0 ? 0.35 : layer === 1 ? 0.6 : 0.9,
      });
    }
  }

  private updateStars(dt: number): void {
    const sec = dt / 1000;
    this.starGraphics.clear();
    for (const s of this.stars) {
      if (!this.isPaused) {
        s.y += s.speed * sec;
        if (s.y > CANVAS_HEIGHT) {
          s.y = -2;
          s.x = Math.random() * CANVAS_WIDTH;
        }
      }
      this.starGraphics.fillStyle(0xe2e8f0, s.alpha);
      this.starGraphics.fillCircle(s.x, s.y, s.size);
    }
  }

  private handlePlayerMovement(): void {
    const speed = 335;
    let vx = 0;
    let vy = 0;

    if (this.cursors?.left.isDown || this.keyA?.isDown) vx -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) vx += 1;
    if (this.cursors?.up.isDown || this.keyW?.isDown) vy -= 1;
    if (this.cursors?.down.isDown || this.keyS?.isDown) vy += 1;

    if (Math.abs(this.touchMoveX) > 0.08 || Math.abs(this.touchMoveY) > 0.08) {
      vx = this.touchMoveX;
      vy = this.touchMoveY;
    }

    if (vx !== 0 && vy !== 0) {
      const mag = Math.hypot(vx, vy);
      if (mag > 1) {
        vx /= mag;
        vy /= mag;
      }
    }

    this.player.setVelocity(vx * speed, vy * speed);
    this.player.setAngle(Phaser.Math.Clamp(vx * 9, -9, 9));
  }

  private handlePlayerShooting(): void {
    const wantsFire =
      this.autoFire ||
      this.mouseFiring ||
      this.touchFiring ||
      Boolean(this.keySpace?.isDown);

    if (!wantsFire) return;

    const fireInterval = this.weaponLevel === 1 ? 185 : this.weaponLevel === 2 ? 160 : 145;
    if (this.gameTime - this.lastShotAt < fireInterval) {
      return;
    }

    this.lastShotAt = this.gameTime;
    soundService.playShoot(this.weaponLevel);

    const y = this.player.y - 24;
    if (this.weaponLevel === 1) {
      this.spawnPlayerBullet(this.player.x, y, 0, -580, 14, 'player-bullet');
    } else if (this.weaponLevel === 2) {
      this.spawnPlayerBullet(this.player.x - 10, y + 4, 0, -610, 13, 'player-bullet');
      this.spawnPlayerBullet(this.player.x + 10, y + 4, 0, -610, 13, 'player-bullet');
    } else {
      this.spawnPlayerBullet(this.player.x, y, 0, -640, 14, 'player-plasma');
      this.spawnPlayerBullet(this.player.x - 12, y + 6, -125, -605, 11, 'player-bullet');
      this.spawnPlayerBullet(this.player.x + 12, y + 6, 125, -605, 11, 'player-bullet');
    }
  }

  private spawnPlayerBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    texture: string,
  ): void {
    const bullet = this.playerBullets.get(x, y, texture) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;

    bullet.enableBody(true, x, y, true, true);
    bullet.setTexture(texture);
    bullet.setDepth(8);
    bullet.setVelocity(vx, vy);
    bullet.setAngle(Phaser.Math.RadToDeg(Math.atan2(vy, vx)) + 90);
    this.bulletDamage.set(bullet, damage);
  }

  private updateShieldVisual(): void {
    const isInvuln = this.gameTime < this.invulnerableUntil;
    this.player.setAlpha(isInvuln ? (Math.floor(this.gameTime / 80) % 2 === 0 ? 0.45 : 0.95) : 1);

    if (this.shieldCharges > 0) {
      this.shieldRing.setVisible(true);
      this.shieldRing.setPosition(this.player.x, this.player.y);
      this.shieldRing.rotation += 0.03;
      this.shieldRing.setAlpha(this.shieldCharges >= 2 ? 0.92 : 0.6);
    } else {
      this.shieldRing.setVisible(false);
    }
  }

  private startWave(waveNum: number): void {
    this.wave = waveNum;
    this.tookDamageThisWave = false;
    this.waveClearPendingAt = 0;
    this.waveStartedAt = this.gameTime;
    this.wavePlan = buildWavePlan(waveNum, this.options.mode);
    this.pendingSpawns = [...this.wavePlan.spawns];

    if (this.wavePlan.isBossWave) {
      this.showWaveBanner(`Warning: ${this.wavePlan.bossName}`, 2600);
      soundService.playBossWarning();
      this.spawnBoss(this.wavePlan);
    } else {
      const label =
        this.options.mode === 'endless' ? `Endless Wave ${waveNum}` : `Wave ${waveNum} of ${CAMPAIGN_FINAL_WAVE}`;
      this.showWaveBanner(label, 1900);
    }
    this.pushHud(true);
  }

  private showWaveBanner(text: string, durationMs: number): void {
    this.waveMessage = text;
    this.waveMessageUntil = this.gameTime + durationMs;
  }

  private processWaveSpawns(): void {
    if (!this.wavePlan || this.pendingSpawns.length === 0) return;

    const elapsed = this.gameTime - this.waveStartedAt;
    while (this.pendingSpawns.length > 0 && elapsed >= this.pendingSpawns[0].delayMs) {
      const next = this.pendingSpawns.shift()!;
      this.spawnEnemy(next.kind, next.x);
    }
  }

  private spawnEnemy(kind: EnemyKind, x: number): void {
    const arch = ENEMY_ARCHETYPES[kind];
    const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    const waveScale = 1 + (this.wave - 1) * 0.08;

    const enemy = this.enemies.get(x, -36, arch.texture) as Phaser.Physics.Arcade.Image | null;
    if (!enemy) return;

    enemy.enableBody(true, x, -36, true, true);
    enemy.setTexture(arch.texture);
    enemy.setDepth(9);
    enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);

    if (enemy.body) {
      const body = enemy.body as Phaser.Physics.Arcade.Body;
      body.setCircle(arch.radius, enemy.width / 2 - arch.radius, enemy.height / 2 - arch.radius);
    }

    const hp = Math.round(arch.baseHp * diffCfg.enemyHpMultiplier * waveScale);
    const speed = arch.baseSpeed * diffCfg.enemySpeedMultiplier * (1 + Math.min(0.45, (this.wave - 1) * 0.03));
    const fireCooldown = Math.max(
      650,
      arch.fireCooldownMs / diffCfg.enemyFireRateMultiplier - this.wave * 24,
    );

    this.enemyMeta.set(enemy, {
      kind,
      hp,
      maxHp: hp,
      score: arch.score,
      speed,
      fireCooldown,
      nextFireAt: this.gameTime + 650 + Math.random() * 900,
      collisionDamage: arch.collisionDamage,
      phaseOffset: Math.random() * Math.PI * 2,
      spawnX: x,
    });

    enemy.setVelocity(0, speed);
  }

  private updateEnemies(): void {
    const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];

    for (const child of this.enemies.getChildren()) {
      const enemy = child as Phaser.Physics.Arcade.Image;
      if (!enemy.active) continue;

      const meta = this.enemyMeta.get(enemy);
      if (!meta) continue;

      // Pattern movement
      if (meta.kind === 'interceptor') {
        const vx = Math.cos(this.gameTime * 0.0038 + meta.phaseOffset) * 115;
        enemy.setVelocityX(vx);
      } else if (meta.kind === 'sniper') {
        if (enemy.y > 140 && enemy.y < 230) {
          enemy.setVelocityY(meta.speed * 0.25);
        } else {
          enemy.setVelocityY(meta.speed);
        }
      }

      // Enemy firing
      if (enemy.y > 24 && enemy.y < CANVAS_HEIGHT - 120 && this.gameTime >= meta.nextFireAt) {
        meta.nextFireAt = this.gameTime + meta.fireCooldown;
        this.fireEnemyWeapon(enemy, meta, diffCfg.enemyBulletSpeed);
      }

      if (enemy.y > CANVAS_HEIGHT + 50 || enemy.x < -60 || enemy.x > CANVAS_WIDTH + 60) {
        this.enemies.killAndHide(enemy);
        enemy.disableBody(true, true);
      }
    }
  }

  private fireEnemyWeapon(
    enemy: Phaser.Physics.Arcade.Image,
    meta: PooledEnemyMeta,
    baseBulletSpeed: number,
  ): void {
    if (meta.kind === 'bomber') {
      const angles = [Math.PI / 2 - 0.28, Math.PI / 2, Math.PI / 2 + 0.28];
      for (const a of angles) {
        this.spawnEnemyBullet(
          enemy.x,
          enemy.y + 18,
          Math.cos(a) * baseBulletSpeed,
          Math.sin(a) * baseBulletSpeed,
        );
      }
      return;
    }

    if (meta.kind === 'sniper' || meta.kind === 'interceptor') {
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      const speed = meta.kind === 'sniper' ? baseBulletSpeed * 1.28 : baseBulletSpeed;
      this.spawnEnemyBullet(
        enemy.x,
        enemy.y + 16,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
      );
      return;
    }

    this.spawnEnemyBullet(enemy.x, enemy.y + 14, 0, baseBulletSpeed);
  }

  private spawnEnemyBullet(x: number, y: number, vx: number, vy: number): void {
    const bullet = this.enemyBullets.get(x, y, 'enemy-bullet') as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;

    bullet.enableBody(true, x, y, true, true);
    bullet.setDepth(8);
    bullet.setVelocity(vx, vy);
  }

  private spawnBoss(plan: WavePlan): void {
    const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    const scaledHp = Math.round(plan.bossHp * diffCfg.enemyHpMultiplier);

    this.boss = this.physics.add.image(CANVAS_WIDTH / 2, -80, 'enemy-boss');
    this.boss.setDepth(9);
    if (this.boss.body) {
      const body = this.boss.body as Phaser.Physics.Arcade.Body;
      body.setSize(112, 74, true);
    }

    this.physics.add.overlap(
      this.playerBullets,
      this.boss,
      this.handlePlayerBulletHitBoss as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    this.bossActive = true;
    this.bossName = plan.bossName;
    this.bossHp = scaledHp;
    this.bossMaxHp = scaledHp;
    this.bossNextAttackAt = this.gameTime + 1500;
    this.bossAttackStep = 0;
    this.bossSpawnedReinforcements = false;
  }

  private updateBoss(): void {
    if (!this.bossActive || !this.boss || !this.boss.active) return;

    if (this.boss.y < 105) {
      this.boss.setVelocityY(85);
      return;
    }

    this.boss.setVelocityY(0);
    const sweepX = CANVAS_WIDTH / 2 + Math.sin(this.gameTime * 0.0014) * (CANVAS_WIDTH * 0.31);
    const dx = sweepX - this.boss.x;
    this.boss.setVelocityX(dx * 2.4);

    if (this.gameTime >= this.bossNextAttackAt) {
      const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];
      const baseSpeed = diffCfg.enemyBulletSpeed;
      const enraged = this.bossHp <= this.bossMaxHp * 0.5;
      this.bossNextAttackAt = this.gameTime + (enraged ? 980 : 1320);

      if (enraged && !this.bossSpawnedReinforcements) {
        this.bossSpawnedReinforcements = true;
        this.spawnEnemy('scout', 90);
        this.spawnEnemy('scout', CANVAS_WIDTH - 90);
      }

      this.bossAttackStep = (this.bossAttackStep + 1) % 3;
      if (this.bossAttackStep === 0) {
        // Radial fan volley
        const count = enraged ? 9 : 7;
        for (let i = 0; i < count; i++) {
          const angle = Phaser.Math.DegToRad(40 + (100 / (count - 1)) * i);
          this.spawnEnemyBullet(
            this.boss.x,
            this.boss.y + 38,
            Math.cos(angle) * baseSpeed,
            Math.sin(angle) * baseSpeed,
          );
        }
      } else if (this.bossAttackStep === 1) {
        // Twin wing aimed bursts
        for (const offset of [-44, 44]) {
          const bx = this.boss.x + offset;
          const by = this.boss.y + 26;
          const angle = Phaser.Math.Angle.Between(bx, by, this.player.x, this.player.y);
          this.spawnEnemyBullet(bx, by, Math.cos(angle) * (baseSpeed * 1.15), Math.sin(angle) * (baseSpeed * 1.15));
        }
      } else {
        // Central triple spread aimed at player
        const centerAngle = Phaser.Math.Angle.Between(this.boss.x, this.boss.y + 42, this.player.x, this.player.y);
        for (const spread of [-0.22, 0, 0.22]) {
          const a = centerAngle + spread;
          this.spawnEnemyBullet(
            this.boss.x,
            this.boss.y + 42,
            Math.cos(a) * (baseSpeed * 1.1),
            Math.sin(a) * (baseSpeed * 1.1),
          );
        }
      }
    }
  }

  private handlePlayerBulletHitEnemy(
    bulletObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
  ): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    const enemy = enemyObj as Phaser.Physics.Arcade.Image;
    if (!bullet.active || !enemy.active) return;

    const damage = this.bulletDamage.get(bullet) ?? 12;
    this.playerBullets.killAndHide(bullet);
    bullet.disableBody(true, true);

    const meta = this.enemyMeta.get(enemy);
    if (!meta) return;

    meta.hp -= damage;
    if (meta.hp <= 0) {
      this.destroyEnemy(enemy, meta);
    } else {
      soundService.playEnemyHit();
      enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(55, () => {
        if (enemy.active) {
          enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      });
    }
  }

  private handlePlayerBulletHitBoss(
    objA: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    objB: Phaser.Types.Physics.Arcade.GameObjectWithBody,
  ): void {
    if (!this.bossActive || !this.boss) return;
    const bullet = (objA === this.boss ? objB : objA) as Phaser.Physics.Arcade.Image;
    if (!bullet.active || !this.boss.active) return;

    const damage = this.bulletDamage.get(bullet) ?? 12;
    this.playerBullets.killAndHide(bullet);
    bullet.disableBody(true, true);

    this.bossHp = Math.max(0, this.bossHp - damage);
    soundService.playEnemyHit();
    this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(45, () => {
      if (this.boss && this.boss.active) {
        this.boss.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    if (this.bossHp <= 0) {
      this.defeatBoss();
    }
  }

  private destroyEnemy(enemy: Phaser.Physics.Arcade.Image, meta: PooledEnemyMeta): void {
    const x = enemy.x;
    const y = enemy.y;
    this.enemies.killAndHide(enemy);
    enemy.disableBody(true, true);

    this.enemiesDefeated += 1;
    const diffMult = DIFFICULTY_CONFIGS[this.options.difficulty].scoreMultiplier;
    this.score += Math.round(meta.score * diffMult * this.scoreMultiplier);

    soundService.playExplosion(meta.kind === 'bomber');
    this.emitExplosion(x, y, meta.kind === 'bomber' ? 16 : 9, 0xf97316);

    const dropChance = DIFFICULTY_CONFIGS[this.options.difficulty].powerUpDropChance;
    if (Math.random() < dropChance) {
      this.spawnPowerUp(x, y);
    }
  }

  private defeatBoss(): void {
    if (!this.boss) return;
    const bx = this.boss.x;
    const by = this.boss.y;
    this.boss.destroy();
    this.boss = null;
    this.bossActive = false;

    this.bossesDefeated += 1;
    this.enemiesDefeated += 1;
    const diffMult = DIFFICULTY_CONFIGS[this.options.difficulty].scoreMultiplier;
    this.score += Math.round((800 + this.wave * 150) * diffMult * this.scoreMultiplier);

    soundService.playExplosion(true);
    this.cameras.main.shake(260, 0.01);
    this.emitExplosion(bx, by, 34, 0xf59e0b);
    this.clearAllEnemyBullets();

    // Guaranteed double power-up reward
    this.spawnPowerUp(bx - 24, by, 'weapon');
    this.spawnPowerUp(bx + 24, by, 'health');
  }

  private spawnPowerUp(x: number, y: number, forcedKind?: PowerUpKind): void {
    const roll = Math.random();
    let kind: PowerUpKind = forcedKind ?? 'health';
    if (!forcedKind) {
      if (roll < 0.34) kind = 'weapon';
      else if (roll < 0.62) kind = 'shield';
      else if (roll < 0.86) kind = 'health';
      else kind = 'multiplier';
    }

    const textureMap: Record<PowerUpKind, string> = {
      weapon: 'powerup-weapon',
      shield: 'powerup-shield',
      health: 'powerup-health',
      multiplier: 'powerup-multiplier',
    };

    const pickup = this.powerUps.get(x, y, textureMap[kind]) as Phaser.Physics.Arcade.Image | null;
    if (!pickup) return;

    pickup.enableBody(true, x, y, true, true);
    pickup.setTexture(textureMap[kind]);
    pickup.setDepth(9);
    pickup.setVelocity(0, 95);
    this.powerUpKindMap.set(pickup, kind);
  }

  private handleCollectPowerUp(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    pickupObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
  ): void {
    const pickup = pickupObj as Phaser.Physics.Arcade.Image;
    if (!pickup.active) return;

    const kind = this.powerUpKindMap.get(pickup) ?? 'health';
    this.powerUps.killAndHide(pickup);
    pickup.disableBody(true, true);

    soundService.playPowerUp();

    if (kind === 'weapon') {
      if (this.weaponLevel < 3) {
        this.weaponLevel += 1;
        this.showWaveBanner(`Weapon Upgraded · Lv ${this.weaponLevel}`, 1300);
      } else {
        this.score += 150;
        this.showWaveBanner('Overcharge Bonus +150', 1100);
      }
    } else if (kind === 'shield') {
      this.shieldCharges = Math.min(2, this.shieldCharges + 1);
      this.showWaveBanner('Energy Shield Active', 1200);
    } else if (kind === 'health') {
      this.health = Math.min(this.maxHealth, this.health + 30);
      this.showWaveBanner('Hull Repaired +30', 1200);
    } else if (kind === 'multiplier') {
      this.scoreMultiplier = 2;
      this.multiplierExpiresAt = this.gameTime + 12000;
      this.showWaveBanner('2x Score Multiplier (12s)', 1300);
    }

    this.pushHud(true);
  }

  private handleEnemyBulletHitPlayer(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    bulletObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
  ): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    if (!bullet.active) return;

    this.enemyBullets.killAndHide(bullet);
    bullet.disableBody(true, true);

    this.damagePlayer(20);
  }

  private handleEnemyCollidePlayer(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
  ): void {
    const enemy = enemyObj as Phaser.Physics.Arcade.Image;
    if (!enemy.active) return;

    const meta = this.enemyMeta.get(enemy);
    this.enemies.killAndHide(enemy);
    enemy.disableBody(true, true);

    this.emitExplosion(enemy.x, enemy.y, 10, 0xef4444);
    this.damagePlayer(meta?.collisionDamage ?? 25);
  }

  private damagePlayer(amount: number): void {
    if (this.gameTime < this.invulnerableUntil || this.isEnded) return;

    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.invulnerableUntil = this.gameTime + 750;
      soundService.playEnemyHit();
      this.cameras.main.shake(90, 0.004);
      this.pushHud(true);
      return;
    }

    this.tookDamageThisWave = true;
    this.health = Math.max(0, this.health - amount);
    soundService.playPlayerHit();
    this.cameras.main.shake(140, 0.007);
    this.invulnerableUntil = this.gameTime + 650;

    if (this.health <= 0) {
      this.lives -= 1;
      this.emitExplosion(this.player.x, this.player.y, 20, 0x38bdf8);

      if (this.lives <= 0) {
        this.endRun(false);
        return;
      }

      // Respawn with remaining life
      this.health = this.maxHealth;
      this.weaponLevel = Math.max(1, this.weaponLevel - 1);
      this.invulnerableUntil = this.gameTime + 2400;
      this.player.setPosition(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 74);
      this.clearAllEnemyBullets();
      this.showWaveBanner(`${this.lives} ${this.lives === 1 ? 'Ship' : 'Ships'} Remaining`, 1500);
    }

    this.pushHud(true);
  }

  private checkWaveCompletion(): void {
    if (this.waveClearPendingAt > 0) {
      if (this.gameTime >= this.waveClearPendingAt) {
        this.waveClearPendingAt = 0;
        if (this.options.mode === 'waves' && this.wave >= CAMPAIGN_FINAL_WAVE) {
          this.endRun(true);
          return;
        }
        this.startWave(this.wave + 1);
      }
      return;
    }

    const activeEnemies = this.enemies.countActive(true);
    if (this.pendingSpawns.length === 0 && activeEnemies === 0 && !this.bossActive) {
      if (!this.tookDamageThisWave) {
        this.damageFreeWaves += 1;
      }
      soundService.playWaveClear();
      this.waveClearPendingAt = this.gameTime + 1500;
      this.showWaveBanner(`Wave ${this.wave} Cleared`, 1350);
    }
  }

  private endRun(isVictory: boolean): void {
    this.isEnded = true;
    this.isPaused = false;
    this.physics.world.pause();
    this.player.disableBody(true, true);
    this.shieldRing.setVisible(false);
    this.pushHud(true);

    this.options.callbacks.onRunEnded({
      gameId: 'space-shooter',
      score: this.score,
      wave: this.wave,
      difficulty: this.options.difficulty,
      mode: this.options.mode,
      enemiesDefeated: this.enemiesDefeated,
      bossesDefeated: this.bossesDefeated,
      damageFreeWaves: this.damageFreeWaves,
      timestamp: Date.now(),
      isVictory,
    });
  }

  private clearAllEnemyBullets(): void {
    for (const child of this.enemyBullets.getChildren()) {
      const bullet = child as Phaser.Physics.Arcade.Image;
      if (bullet.active) {
        this.enemyBullets.killAndHide(bullet);
        bullet.disableBody(true, true);
      }
    }
  }

  private recycleOffscreenObjects(): void {
    for (const child of this.playerBullets.getChildren()) {
      const b = child as Phaser.Physics.Arcade.Image;
      if (b.active && (b.y < -30 || b.x < -30 || b.x > CANVAS_WIDTH + 30)) {
        this.playerBullets.killAndHide(b);
        b.disableBody(true, true);
      }
    }

    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Phaser.Physics.Arcade.Image;
      if (b.active && (b.y > CANVAS_HEIGHT + 30 || b.y < -40 || b.x < -40 || b.x > CANVAS_WIDTH + 40)) {
        this.enemyBullets.killAndHide(b);
        b.disableBody(true, true);
      }
    }

    for (const child of this.powerUps.getChildren()) {
      const p = child as Phaser.Physics.Arcade.Image;
      if (p.active && p.y > CANVAS_HEIGHT + 30) {
        this.powerUps.killAndHide(p);
        p.disableBody(true, true);
      }
    }
  }

  private emitExplosion(x: number, y: number, count: number, tint: number): void {
    this.burstEmitter.setParticleTint(tint);
    this.burstEmitter.explode(count, x, y);
  }

  private pushHud(force: boolean): void {
    if (!force && this.gameTime - this.lastHudPushAt < 65) return;
    this.lastHudPushAt = this.gameTime;

    this.options.callbacks.onHudUpdate({
      score: this.score,
      wave: this.wave,
      health: this.health,
      maxHealth: this.maxHealth,
      lives: this.lives,
      weaponLevel: this.weaponLevel,
      shieldCharges: this.shieldCharges,
      scoreMultiplier: this.scoreMultiplier,
      enemiesDefeated: this.enemiesDefeated,
      bossActive: this.bossActive,
      bossName: this.bossName,
      bossHealth: this.bossHp,
      bossMaxHealth: this.bossMaxHp,
      waveMessage: this.waveMessage,
    });
  }
}
