import { SPRITE_MANIFEST } from './data/spriteManifest';
import { SKINS, type SkinDef } from './data/skins';
import type { UpgradeLevels } from '../store/gameStore';
import { SpriteAnimator } from './SpriteAnimator';
import { InputManager } from './InputManager';
import { AudioManager } from './AudioManager';

export const GAME_W = 1280;
export const GAME_H = 720;
export const GROUND_Y = 590;

type ObstacleKind = 'cat' | 'simit' | 'awning' | 'oil';
type PickupKind = 'coin' | 'ayran' | 'chili' | 'shield';

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hit: boolean;
}

interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface KnifeProj {
  x: number;
  y: number;
  vx: number;
  rot: number;
  hit: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  text?: string;
}

export interface EngineCallbacks {
  onHudUpdate: (data: {
    distance: number;
    runCoins: number;
    combo: number;
    chefDanger: number;
    activePowers: { id: 'ayran' | 'chili' | 'shield'; label: string; remainingRatio: number }[];
  }) => void;
  onGameOver: (finalDistance: number, earnedCoins: number, reason: 'obstacles' | 'chef') => void;
  onPauseToggle: () => void;
  onQuickRestart: () => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private images: Record<string, HTMLImageElement> = {};
  private bgImage: HTMLImageElement | null = null;

  private input: InputManager;
  private audio: AudioManager;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private isRunning = false;
  private isPaused = false;
  private isGameOver = false;

  // Player state
  private playerX = 240;
  private playerY = GROUND_Y;
  private vy = 0;
  private jumpsUsed = 0;
  private coyoteTimer = 0;
  private isSliding = false;
  private wasAirborne = false;
  private invulnTimer = 0;
  private animator = new SpriteAnimator('kebabRun', 'run');

  // Chef state
  private chefDanger = 18;
  private chefAnimator = new SpriteAnimator('chefRun', 'run');
  private chefAttackTimer = 0;
  private chefKnifeCooldown = 5.5;
  private knives: KnifeProj[] = [];

  // Power-ups & scoring
  private ayranTimer = 0;
  private ayranMax = 6;
  private chiliTimer = 0;
  private chiliMax = 5;
  private hasShield = false;

  private distance = 0;
  private runCoins = 0;
  private combo = 1;
  private comboTimer = 0;
  private baseSpeed = 470;

  // Spawners & FX
  private nextEntityId = 1;
  private obstacles: Obstacle[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private obstacleSpawnTimer = 1.3;
  private pickupSpawnTimer = 0.7;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hudEmitTimer = 0;
  private bgScrollX = 0;

  private skin: SkinDef = SKINS[0];
  private upgrades: UpgradeLevels = {
    ayranBoost: 0,
    chiliBoost: 0,
    magnetRadius: 0,
    chefHeadstart: 0,
  };

  constructor(canvas: HTMLCanvasElement, audio: AudioManager, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas context unavailable');
    this.ctx = context;
    this.audio = audio;
    this.callbacks = callbacks;

    this.input = new InputManager({
      onJumpPressed: () => this.handleJumpInput(),
      onPausePressed: () => {
        if (this.isRunning) this.callbacks.onPauseToggle();
      },
      onQuickRestartPressed: () => {
        if (this.isGameOver) this.callbacks.onQuickRestart();
      },
    });

    this.loadAssets();
  }

  private loadAssets() {
    for (const [id, def] of Object.entries(SPRITE_MANIFEST)) {
      const img = new Image();
      img.src = def.src;
      this.images[id] = img;
    }

    const bg = new Image();
    bg.src = './assets/bg/istanbul-bg.webp';
    bg.onload = () => {
      this.bgImage = bg;
    };
    bg.onerror = () => {
      // Fallback əgər png qoyulubsa
      const fallback = new Image();
      fallback.src = './assets/bg/istanbul-bg.png';
      fallback.onload = () => {
        this.bgImage = fallback;
      };
    };
  }

  setCustomImage(target: 'bg' | 'kebabRun' | 'chefRun', url: string) {
    const img = new Image();
    img.src = url;
    if (target === 'bg') {
      this.bgImage = img;
    } else {
      this.images[target] = img;
    }
  }

  attachInput(el: HTMLElement) {
    this.input.attach(el);
  }

  detachInput() {
    this.input.detach();
  }

  startNewRun(skin: SkinDef, upgrades: UpgradeLevels) {
    this.skin = skin;
    this.upgrades = upgrades;

    this.playerX = 250;
    this.playerY = GROUND_Y;
    this.vy = 0;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0;
    this.isSliding = false;
    this.wasAirborne = false;
    this.invulnTimer = 0;
    this.animator.play('kebabRun', 'run');

    this.chefDanger = Math.max(5, 20 - upgrades.chefHeadstart * 3);
    this.chefAnimator.play('chefRun', 'run');
    this.chefAttackTimer = 0;
    this.chefKnifeCooldown = 5.5;
    this.knives = [];

    this.ayranMax = 6 + upgrades.ayranBoost * 1.1;
    this.chiliMax = (5 + upgrades.chiliBoost * 0.9) * skin.chiliMult;
    this.ayranTimer = 0;
    this.chiliTimer = 0;
    this.hasShield = false;

    this.distance = 0;
    this.runCoins = 0;
    this.combo = 1;
    this.comboTimer = 0;

    this.obstacles = [];
    this.pickups = [];
    this.particles = [];
    this.obstacleSpawnTimer = 1.25;
    this.pickupSpawnTimer = 0.6;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;

    this.isRunning = true;
    this.isPaused = false;
    this.isGameOver = false;
    this.lastTime = performance.now();

    this.audio.playBgm();
    this.emitHud();

    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) {
      this.input.clear();
      this.audio.pauseBgm();
    } else if (this.isRunning && !this.isGameOver) {
      this.lastTime = performance.now();
      this.audio.playBgm();
    }
  }

  stopToMenu() {
    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;
    this.input.clear();
    this.audio.pauseBgm();
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.input.detach();
    this.audio.dispose();
  }

  private handleJumpInput() {
    if (!this.isRunning || this.isPaused || this.isGameOver) return;
    const canGroundOrCoyoteJump = this.playerY >= GROUND_Y - 1 || this.coyoteTimer > 0;
    const maxJumps = 2;

    if (canGroundOrCoyoteJump && this.jumpsUsed === 0) {
      this.performJump(false);
    } else if (this.jumpsUsed < maxJumps) {
      this.performJump(true);
    }
  }

  private performJump(isDouble: boolean) {
    const jumpImpulse = -790 * this.skin.jumpMult * (isDouble ? 0.92 : 1);
    this.vy = jumpImpulse;
    this.playerY = Math.min(this.playerY, GROUND_Y - 2);
    this.coyoteTimer = 0;
    this.jumpsUsed++;
    this.isSliding = false;
    this.wasAirborne = true;
    this.animator.play('kebabJump', 'jump');
    this.audio.playJump(isDouble);
    this.spawnBurst(this.playerX, GROUND_Y, isDouble ? '#ffca45' : '#fff2d6', 8);
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0, rawDt)); // Tab dəyişəndə sıçrayışın qarşısını alır

    if (this.isRunning && !this.isPaused && !this.isGameOver) {
      this.update(dt);
    }
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.input.update(dt);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.ayranTimer > 0) this.ayranTimer = Math.max(0, this.ayranTimer - dt);
    if (this.chiliTimer > 0) this.chiliTimer = Math.max(0, this.chiliTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    const speedMult = this.chiliTimer > 0 ? 1.32 : 1;
    const progressBonus = Math.min(260, this.distance * 0.08);
    const currentSpeed = (this.baseSpeed + progressBonus) * speedMult;

    this.distance += (currentSpeed * dt) / 28;
    this.bgScrollX = (this.bgScrollX + currentSpeed * 0.35 * dt) % GAME_W;

    // Player vertical physics
    const onGround = this.playerY >= GROUND_Y - 0.5 && this.vy >= 0;
    if (onGround) {
      this.playerY = GROUND_Y;
      this.vy = 0;
      this.jumpsUsed = 0;
      this.coyoteTimer = 0.09;

      if (this.wasAirborne) {
        this.wasAirborne = false;
        this.animator.play('kebabFall', 'land', { sheetId: 'kebabRun', clipName: 'run' });
        this.spawnBurst(this.playerX, GROUND_Y, '#fff2d6', 6);
      }

      const wantSlide = this.input.isSlideHeld();
      if (wantSlide && !this.isSliding) {
        this.isSliding = true;
        this.animator.play('kebabSlide', 'slideEnter', {
          sheetId: 'kebabSlide',
          clipName: 'slideLoop',
        });
      } else if (!wantSlide && this.isSliding) {
        this.isSliding = false;
        this.animator.play('kebabRun', 'run');
      }
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      const fastFallMult = this.input.isSlideHeld() ? 2.1 : 1;
      const gravity = 2250 * fastFallMult;
      this.vy += gravity * dt;
      this.playerY += this.vy * dt;

      if (this.playerY >= GROUND_Y) {
        this.playerY = GROUND_Y;
      }

      if (this.vy > 120 && this.invulnTimer <= 0) {
        this.animator.play('kebabFall', 'fall');
      }
    }

    // Consume buffered jump if just landed
    if (this.playerY >= GROUND_Y - 0.5 && this.jumpsUsed === 0) {
      if (this.input.consumeJumpBuffer()) {
        this.performJump(false);
      }
    }

    // Running dust & chili flame trail
    if (this.playerY >= GROUND_Y - 1 && Math.random() < dt * 16) {
      this.particles.push({
        x: this.playerX - 24,
        y: GROUND_Y - 4,
        vx: -currentSpeed * 0.25 - Math.random() * 40,
        vy: -20 - Math.random() * 45,
        size: this.chiliTimer > 0 ? 7 : 5,
        alpha: 0.75,
        life: 0,
        maxLife: 0.32,
        color: this.chiliTimer > 0 ? '#ff5722' : '#f4e3c1',
      });
    }

    // Chef danger progression
    const ayranFactor = this.ayranTimer > 0 ? -10 : 3.2 + Math.min(4.5, this.distance * 0.0015);
    this.chefDanger = Math.max(5, Math.min(100, this.chefDanger + ayranFactor * dt));

    if (this.chefDanger >= 100 && this.chiliTimer <= 0) {
      this.triggerGameOver('chef');
      return;
    }

    // Chef periodic knife throw when danger > 45
    this.chefKnifeCooldown -= dt;
    if (this.chefKnifeCooldown <= 0 && this.chefDanger > 45) {
      this.chefKnifeCooldown = Math.max(3.2, 6.2 - this.chefDanger * 0.025);
      this.chefAttackTimer = 0.45;
      this.chefAnimator.play('chefAttack', 'attack', {
        sheetId: 'chefRun',
        clipName: 'run',
      });
      this.knives.push({
        x: 150,
        y: GROUND_Y - 68,
        vx: currentSpeed * 1.18 + 160,
        rot: 0,
        hit: false,
      });
    }

    if (this.chefAttackTimer > 0) {
      this.chefAttackTimer = Math.max(0, this.chefAttackTimer - dt);
    }

    // Spawn obstacles
    this.obstacleSpawnTimer -= dt;
    if (this.obstacleSpawnTimer <= 0) {
      this.spawnObstacle();
      const minGap = Math.max(0.85, 1.55 - this.distance * 0.00025);
      this.obstacleSpawnTimer = minGap + Math.random() * 0.65;
    }

    // Spawn pickups
    this.pickupSpawnTimer -= dt;
    if (this.pickupSpawnTimer <= 0) {
      this.spawnPickup();
      this.pickupSpawnTimer = 0.55 + Math.random() * 0.45;
    }

    this.updateEntities(dt, currentSpeed);
    this.updateParticles(dt);

    this.animator.update(dt);
    this.chefAnimator.update(dt);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private spawnObstacle() {
    const kinds: ObstacleKind[] = ['cat', 'simit', 'awning', 'oil'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const x = GAME_W + 80;

    if (kind === 'awning') {
      // Altından sürüşərək keçilən maneə
      this.obstacles.push({
        id: this.nextEntityId++,
        kind,
        x,
        y: GROUND_Y - 115,
        w: 110,
        h: 58,
        hit: false,
      });
    } else if (kind === 'oil') {
      this.obstacles.push({
        id: this.nextEntityId++,
        kind,
        x,
        y: GROUND_Y - 14,
        w: 76,
        h: 14,
        hit: false,
      });
    } else if (kind === 'cat') {
      this.obstacles.push({
        id: this.nextEntityId++,
        kind,
        x,
        y: GROUND_Y - 46,
        w: 58,
        h: 46,
        hit: false,
      });
    } else {
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'simit',
        x,
        y: GROUND_Y - 68,
        w: 64,
        h: 68,
        hit: false,
      });
    }
  }

  private spawnPickup() {
    const roll = Math.random();
    let kind: PickupKind = 'coin';
    if (roll > 0.93) kind = 'shield';
    else if (roll > 0.86) kind = 'chili';
    else if (roll > 0.78) kind = 'ayran';

    const airHeight = Math.random() > 0.5 ? GROUND_Y - 125 : GROUND_Y - 42;
    this.pickups.push({
      id: this.nextEntityId++,
      kind,
      x: GAME_W + 60,
      y: kind === 'coin' ? airHeight : GROUND_Y - 56,
      r: kind === 'coin' ? 18 : 24,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private updateEntities(dt: number, speed: number) {
    // Player hitbox (tight & fair)
    const pHalfW = 24;
    const pHeight = this.isSliding ? 56 : 104;
    const pTop = this.playerY - pHeight;
    const pBottom = this.playerY;
    const pLeft = this.playerX - pHalfW;
    const pRight = this.playerX + pHalfW;

    // Magnet pull for coins
    const magnetRange = (130 + this.upgrades.magnetRadius * 55) * this.skin.magnetMult;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.phase += dt * 5;
      const py = p.y + Math.sin(p.phase) * 6;

      const dx = this.playerX - p.x;
      const dy = (pTop + pHeight * 0.5) - py;
      const dist = Math.hypot(dx, dy);

      if (p.kind === 'coin' && dist < magnetRange) {
        p.x += (dx / Math.max(1, dist)) * (speed + 360) * dt;
        p.y += (dy / Math.max(1, dist)) * 420 * dt;
      } else {
        p.x -= speed * dt;
      }

      if (dist < p.r + 34) {
        this.collectPickup(p);
        this.pickups.splice(i, 1);
        continue;
      }

      if (p.x < -80) this.pickups.splice(i, 1);
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= speed * dt;

      const overlap =
        pRight > obs.x + 8 &&
        pLeft < obs.x + obs.w - 8 &&
        pBottom > obs.y + 6 &&
        pTop < obs.y + obs.h - 6;

      if (overlap && !obs.hit) {
        if (this.chiliTimer > 0) {
          obs.hit = true;
          this.shake(0.14, 7);
          this.spawnBurst(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5, '#ff6b35', 14);
          this.spawnFloatingText(obs.x, obs.y - 10, 'SMASH!', '#ffca45');
        } else if (this.invulnTimer <= 0) {
          obs.hit = true;
          this.handleDamage(obs.x, obs.y);
          if (this.isGameOver) return;
        }
      }

      if (obs.x + obs.w < -120) this.obstacles.splice(i, 1);
    }

    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      k.x += k.vx * dt;
      k.rot += dt * 16;

      if (
        !k.hit &&
        this.invulnTimer <= 0 &&
        this.chiliTimer <= 0 &&
        Math.abs(k.x - this.playerX) < 32 &&
        Math.abs(k.y - (pTop + pHeight * 0.5)) < pHeight * 0.55
      ) {
        k.hit = true;
        this.knives.splice(i, 1);
        this.handleDamage(k.x, k.y);
        if (this.isGameOver) return;
        continue;
      }

      if (k.x > GAME_W + 120) this.knives.splice(i, 1);
    }
  }

  private collectPickup(p: Pickup) {
    if (p.kind === 'coin') {
      this.combo = Math.min(10, this.combo + 1);
      this.comboTimer = 2.6;
      const gain = (1 + Math.floor(this.combo / 4)) * this.skin.cleanBonus;
      this.runCoins += gain;
      this.audio.playCoin(this.combo);
      this.spawnFloatingText(p.x, p.y - 16, `+${gain}₺`, '#ffca45');
    } else if (p.kind === 'ayran') {
      this.ayranTimer = this.ayranMax;
      this.chefDanger = Math.max(8, this.chefDanger - 22);
      this.audio.playPowerup();
      this.spawnFloatingText(p.x, p.y - 20, 'AYRAN BOOST!', '#7be8ff');
    } else if (p.kind === 'chili') {
      this.chiliTimer = this.chiliMax;
      this.audio.playPowerup();
      this.spawnFloatingText(p.x, p.y - 20, 'SPICY CHILI!', '#ff6b35');
    } else if (p.kind === 'shield') {
      this.hasShield = true;
      this.audio.playPowerup();
      this.spawnFloatingText(p.x, p.y - 20, 'SHIELD READY!', '#88f79c');
    }
  }

  private handleDamage(hx: number, hy: number) {
    if (this.hasShield) {
      this.hasShield = false;
      this.invulnTimer = 1.1;
      this.shake(0.18, 8);
      this.spawnBurst(hx, hy, '#88f79c', 16);
      this.spawnFloatingText(this.playerX, this.playerY - 110, 'SHIELD SAVED!', '#88f79c');
      return;
    }

    this.combo = 1;
    this.chefDanger = Math.min(100, this.chefDanger + 34);
    this.shake(0.26, 12);
    this.audio.playHit();
    this.spawnBurst(hx, hy, '#e94b35', 16);

    if (this.chefDanger >= 100) {
      this.triggerGameOver('obstacles');
      return;
    }

    this.invulnTimer = 1.15;
    this.animator.play('kebabHit', 'hit', { sheetId: 'kebabRun', clipName: 'run' });
  }

  private triggerGameOver(reason: 'obstacles' | 'chef') {
    this.isGameOver = true;
    this.isRunning = false;
    this.input.clear();
    this.audio.pauseBgm();
    this.emitHud();
    this.callbacks.onGameOver(this.distance, this.runCoins, reason);
  }

  private shake(duration: number, intensity: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 80 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 5,
        alpha: 1,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        color,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: -55,
      size: 20,
      alpha: 1,
      life: 0,
      maxLife: 0.75,
      color,
      text,
    });
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (!pt.text) pt.vy += 420 * dt;
      pt.alpha = 1 - pt.life / pt.maxLife;
    }
  }

  private emitHud() {
    const activePowers: { id: 'ayran' | 'chili' | 'shield'; label: string; remainingRatio: number }[] = [];
    if (this.chiliTimer > 0) {
      activePowers.push({
        id: 'chili',
        label: '🌶️ CHILI',
        remainingRatio: this.chiliTimer / this.chiliMax,
      });
    }
    if (this.ayranTimer > 0) {
      activePowers.push({
        id: 'ayran',
        label: '🥛 AYRAN',
        remainingRatio: this.ayranTimer / this.ayranMax,
      });
    }
    if (this.hasShield) {
      activePowers.push({
        id: 'shield',
        label: '🛡️ SHIELD',
        remainingRatio: 1,
      });
    }

    this.callbacks.onHudUpdate({
      distance: this.distance,
      runCoins: this.runCoins,
      combo: this.combo,
      chefDanger: this.chefDanger,
      activePowers,
    });
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    this.renderBiomeBackground(ctx);
    this.renderGround(ctx);

    for (const p of this.pickups) {
      const py = p.y + Math.sin(p.phase) * 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle =
        p.kind === 'coin'
          ? '#ffca45'
          : p.kind === 'ayran'
          ? '#8ceeff'
          : p.kind === 'chili'
          ? '#ff5a36'
          : '#8bf59c';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#281a20';
      ctx.stroke();

      ctx.fillStyle = '#281a20';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        p.kind === 'coin' ? '₺' : p.kind === 'ayran' ? 'A' : p.kind === 'chili' ? 'C' : 'S',
        p.x,
        py + 1
      );
      ctx.restore();
    }

    for (const obs of this.obstacles) {
      ctx.save();
      ctx.fillStyle =
        obs.kind === 'awning'
          ? '#d93829'
          : obs.kind === 'oil'
          ? '#3b2f38'
          : obs.kind === 'cat'
          ? '#f29f4b'
          : '#c97b38';
      ctx.strokeStyle = '#281a20';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chef positioned dynamically based on chefDanger
    const chefX = 75 + (this.chefDanger / 100) * 95;
    this.chefAnimator.draw(ctx, this.images, chefX, GROUND_Y, 0.56);

    for (const k of this.knives) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.rot);
      ctx.fillStyle = '#dfe6ee';
      ctx.strokeStyle = '#281a20';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(18, 0);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player draw (blink when invulnerable)
    const blinkSkip = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
    if (!blinkSkip) {
      this.animator.draw(ctx, this.images, this.playerX, this.playerY, 0.56);

      if (this.hasShield) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.playerX, this.playerY - 52, 62, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(136, 245, 156, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Particles & floating labels
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      if (pt.text) {
        ctx.font = `900 ${pt.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#281a20';
        ctx.fillText(pt.text, pt.x + 2, pt.y + 2);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, pt.x, pt.y);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private renderBiomeBackground(ctx: CanvasRenderingContext2D) {
    // Biom atmosferi məsafəyə görə dəyişir
    const biomeIdx = Math.floor(this.distance / 500) % 4;
    const skyGradients = [
      ['#75d3ef', '#fff1d2'], // 0-500m: Səhər Eminönü
      ['#8ec5fc', '#e0c3fc'], // 500-1000m: Günorta İstiklal
      ['#ff9966', '#ff5e62'], // 1000-1500m: Boğaz Qürubu
      ['#1b264f', '#3d2c5e'], // 1500m+: Gecə İstanbulu
    ];
    const [topCol, botCol] = skyGradients[biomeIdx];

    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, GAME_W, GROUND_Y);

    if (this.bgImage && this.bgImage.complete && this.bgImage.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = biomeIdx === 3 ? 0.55 : 0.85;
      const x1 = -this.bgScrollX;
      ctx.drawImage(this.bgImage, x1, 0, GAME_W, GROUND_Y);
      ctx.drawImage(this.bgImage, x1 + GAME_W, 0, GAME_W, GROUND_Y);
      ctx.restore();
    }
  }

  private renderGround(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#c89b66';
    ctx.fillRect(0, GROUND_Y, GAME_W, GAME_H - GROUND_Y);

    ctx.fillStyle = '#fff2d6';
    ctx.fillRect(0, GROUND_Y, GAME_W, 6);

    ctx.fillStyle = '#8b6338';
    ctx.fillRect(0, GROUND_Y + 6, GAME_W, 8);
  }
}