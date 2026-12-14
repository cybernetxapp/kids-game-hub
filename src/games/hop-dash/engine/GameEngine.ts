import { AudioEngine } from '../audio/AudioEngine';
import { SONGS } from '../audio/songs';
import { DEFAULT_CHARACTER, PipAnimator, type Skin } from '../render/character';
import { Particles } from '../render/particles';
import { renderThumbnail, Renderer, type HudState, type SafeArea } from '../render/Renderer';
import { THEMES } from '../render/themes';
import { EASY_RULES, NORMAL_RULES, STEP } from './constants';
import { inputPlayer, type Inputs } from './inputs';
import type { LevelDef, ThemeId } from './types';
import { World, type DeathCause } from './world';

export interface DeathInfo {
  progress: number;
  cause: DeathCause;
  /** True when Easy Mode saved a checkpoint this run. */
  hasCheckpoint: boolean;
  /** Whole tiles (shown as metres) run so far. */
  distance: number;
}

export interface CompleteInfo {
  stars: number;
  distance: number;
}

export interface EngineCallbacks {
  onDeath(info: DeathInfo): void;
  onComplete(info: CompleteInfo): void;
}

export interface StartOptions {
  easy: boolean;
  /** Stars earned in earlier runs, drawn as ghosts. */
  ghostStars: number;
  /** Endless Hop: the distance to beat. */
  best?: number;
}

type Mode = 'menu' | 'play' | 'dead' | 'finished';

const MENU_BPM = 100;

/**
 * Runs Hop Dash: the fixed-step simulation, rendering, input, camera, effects and music.
 * The React UI drives it through a handful of methods and gets two callbacks back.
 */
export class GameEngine {
  readonly audio = new AudioEngine();
  private readonly renderer: Renderer;
  private readonly particles = new Particles();
  private readonly pip = new PipAnimator();
  private skin: Skin = DEFAULT_CHARACTER;
  private hat = '';
  private best = 0;
  private mode: Mode = 'menu';
  private themeId: ThemeId = 'sunny';
  private world: World | null = null;
  private easy = false;
  private ghostStars = 0;
  private attempt = 0;
  private raf = 0;
  private lastFrame: number | null = null;
  private paused = false;
  private destroyed = false;
  private acc = 0;
  private prevTime = 0;
  private prevY = 0;
  private realTime = 0;
  private runTime = 0;
  private camY = 0;
  private menuClock = 0;
  private menuCamX = 0;
  private menuHopY = 0;
  private menuHopV = 0;
  private finishX = 0;
  private finishY = 0;
  private finishVy = 0;
  private modeTimer = 0;
  private callbackDue = false;
  private shake = 0;
  private flash = 0;
  private trailTimer = 0;
  private pendingPress = false;
  private readonly pointers = new Set<number>();
  private keyHeld = false;
  private readonly padHits = new Map<number, number>();
  private readonly orbHits = new Map<number, number>();
  private readonly sparkHits = new Set<number>();
  private sparkStreak = 0;
  private sparkTimer = 0;
  /** How far the parasol is open, 0..1 (eased). */
  private parasol = 0;
  private zone = 0;
  private zoneStart = 0;
  private prepareTimer = 0;
  private checkpointReached = -1;
  private hud: HudState = { progress: 0, stars: 0, starPopAt: [0, 0, 0], easy: false, levelName: '', runTime: 0, attempt: 0 };
  private deathInfo: DeathInfo | null = null;
  reducedMotion = false;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly callbacks: EngineCallbacks,
  ) {
    this.renderer = new Renderer(canvas);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    this.loop(performance.now());
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    this.audio.dispose();
  }

  resize(w: number, h: number, dpr: number, safe: SafeArea): void {
    this.renderer.safe = safe;
    this.renderer.resize(w, h, dpr);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.particles.scale = reduced ? 0.4 : 1;
  }

  setAudio(sound: boolean, music: boolean): void {
    const wasOn = this.audio.musicOn;
    this.audio.setEnabled(sound, music);
    if (music && !wasOn) this.restartMusic();
  }

  /** Hub pause (menu, app switch, wrong orientation). Freezes everything, including music. */
  setPaused(paused: boolean): void {
    if (this.paused === paused || this.destroyed) return;
    this.paused = paused;
    this.audio.setPaused(paused);
    this.releaseAll();
    cancelAnimationFrame(this.raf);
    if (!paused) {
      this.lastFrame = null;
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  get currentLevel(): LevelDef | null {
    return this.world?.level ?? null;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  // ---- Modes --------------------------------------------------------------------

  showMenu(theme: ThemeId = 'sunny'): void {
    const changed = this.mode !== 'menu';
    this.mode = 'menu';
    this.themeId = theme;
    this.world = null;
    this.pip.reset();
    this.pip.appear = 1;
    this.pip.running = true;
    this.camY = 0;
    this.particles.clear();
    if (changed || !this.audio.musicPlaying) {
      this.menuClock = 0;
      this.restartMusic();
    }
  }

  /** Swap who is playing. Takes effect immediately, even mid-run. */
  setCharacter(skin: Skin, celebrate = false): void {
    if (this.skin === skin && !celebrate) return;
    this.skin = skin;
    if (celebrate && !this.destroyed) {
      this.pip.cheer();
      this.audio.starReveal(2);
    }
  }

  setHat(hat: string, celebrate = false): void {
    this.hat = hat;
    if (celebrate && !this.destroyed) {
      this.pip.cheer();
      this.audio.starReveal(1);
    }
  }

  setMenuTheme(theme: ThemeId): void {
    this.themeId = theme;
  }

  startLevel(level: LevelDef, options: StartOptions): void {
    this.best = options.best ?? 0;
    this.easy = options.easy;
    this.ghostStars = options.ghostStars;
    this.themeId = level.theme;
    this.world = new World(level, options.easy ? EASY_RULES : NORMAL_RULES);
    this.attempt = 0;
    this.beginRun(false);
  }

  /** Try again: from the Easy Mode checkpoint if asked and available, otherwise from the start. */
  retry(fromCheckpoint: boolean): void {
    if (!this.world) return;
    this.beginRun(fromCheckpoint);
  }

  private beginRun(fromCheckpoint: boolean) {
    const world = this.world!;
    if (fromCheckpoint && world.state.checkpoint) world.respawnAtCheckpoint();
    else {
      world.reset();
      this.checkpointReached = -1;
    }
    this.attempt++;
    this.mode = 'play';
    this.acc = 0;
    this.prevTime = world.state.time;
    this.prevY = world.state.y;
    this.camY = 0;
    this.runTime = 0;
    this.shake = 0;
    this.flash = 0;
    this.deathInfo = null;
    this.callbackDue = false;
    this.pendingPress = false;
    this.releaseAll();
    this.padHits.clear();
    this.orbHits.clear();
    this.sparkHits.clear();
    this.sparkStreak = 0;
    this.parasol = 0;
    this.zone = 0;
    this.zoneStart = 0;
    this.themeId = world.level.theme;
    this.particles.clear();
    this.pip.reset();
    this.pip.running = true;
    this.hud = {
      progress: world.progress,
      stars: world.state.stars,
      starPopAt: [-9, -9, -9],
      easy: this.easy,
      levelName: world.level.zones?.[0].name ?? world.level.name,
      runTime: 0,
      attempt: this.attempt,
      ...(world.level.zones ? { distance: 0, best: this.best } : {}),
    };
    // A little pop of sparkles where Pip appears.
    this.particles.emit(world.x + 0.5, world.state.y + 0.5, {
      count: 14,
      colors: [this.skin.light, '#FFFFFF'],
      shape: 'star',
      speed: [2, 5],
      life: [0.3, 0.6],
      size: [0.06, 0.12],
    });
    this.restartMusic();
  }

  private restartMusic() {
    if (!this.audio.musicOn) return;
    if (this.mode === 'menu') this.audio.startMusic(SONGS.menu, MENU_BPM, this.menuClock, 1);
    else if (this.mode === 'play' && this.world) {
      const w = this.world;
      this.audio.startMusic(SONGS[w.level.zones?.[this.zone].song ?? w.level.song] ?? SONGS.sunny, w.level.bpm, w.state.time, w.rules.timeScale);
    }
  }

  // ---- Input ----------------------------------------------------------------------

  /** Tap / click / key press. */
  press(pointerId = -1): void {
    this.audio.unlock();
    if (this.paused || this.mode !== 'play') return;
    if (pointerId >= 0) this.pointers.add(pointerId);
    this.pendingPress = true;
  }

  release(pointerId = -1): void {
    if (pointerId >= 0) this.pointers.delete(pointerId);
  }

  private readonly releaseAll = () => {
    this.pointers.clear();
    this.keyHeld = false;
  };

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'KeyW') return;
    if (this.mode !== 'play' || this.paused) return;
    e.preventDefault();
    if (e.repeat) return;
    this.keyHeld = true;
    this.press();
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') this.keyHeld = false;
  };

  private get held(): boolean {
    return this.keyHeld || this.pointers.size > 0;
  }

  /**
   * Development aid: plays these inputs (from the level solver), so a level can be
   * watched start to finish in the real renderer. Not reachable in production builds.
   */
  private autopilot: ReturnType<typeof inputPlayer> | null = null;
  setAutopilot(inputs: Inputs | null): void {
    this.autopilot = inputs ? inputPlayer(inputs) : null;
  }

  // ---- Loop ----------------------------------------------------------------------------

  private readonly loop = (now: number) => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.lastFrame === null ? 1 / 60 : Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.realTime += dt;
    try {
      this.update(dt);
      this.render();
    } catch (error) {
      cancelAnimationFrame(this.raf);
      throw error;
    }
  };

  private update(dt: number) {
    const reduced = this.reducedMotion;
    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt * 2.5);

    if (this.mode === 'menu') {
      this.menuClock += dt;
      this.menuCamX += dt * 5;
      // Pip hops happily every two beats.
      const beat = this.menuClock * (MENU_BPM / 60);
      const wasUp = this.menuHopY > 0;
      if (!wasUp && Math.floor(beat) % 2 === 0 && beat % 1 < 0.1 && this.menuHopV <= 0) {
        this.menuHopV = 9;
        this.pip.jump();
      }
      this.menuHopV -= 40 * dt;
      this.menuHopY = Math.max(0, this.menuHopY + this.menuHopV * dt);
      if (this.menuHopY === 0 && wasUp) {
        this.pip.land(this.menuHopV * -1);
        this.menuHopV = 0;
      }
      this.pip.grounded = this.menuHopY === 0;
      this.pip.update(dt, this.menuHopV, 5, reduced);
      this.audio.updateMusic(this.menuClock);
      return;
    }

    const world = this.world;
    if (!world) return;

    if (this.mode === 'play') {
      this.acc += dt * world.rules.timeScale;
      this.runTime += dt;
      while (this.acc >= STEP) {
        this.prevTime = world.state.time;
        this.prevY = world.state.y;
        let pressed = this.pendingPress;
        this.pendingPress = false;
        let held = this.held;
        if (this.autopilot) ({ tap: pressed, held } = this.autopilot(Math.round(world.state.time / STEP)));
        world.step(pressed, held);
        this.acc -= STEP;
        this.handleEvents(world);
        if (this.mode !== 'play') break;
      }
      if (this.mode === 'play') {
        const s = world.state;
        // Standing still on the cloud, running everywhere else.
        const riding = s.riding >= 0;
        this.pip.running = !riding;
        this.pip.grounded = s.grounded || riding;
        this.parasol += ((s.gliding ? 1 : 0) - this.parasol) * Math.min(1, dt * 14);
        if (this.parasol < 0.02) this.parasol = 0;
        this.sparkTimer -= dt;
        if (world.level.zones) this.updateZone(dt, world);
        this.pip.update(dt, s.vy, world.level.speed, reduced);
        this.audio.updateMusic(s.time + this.acc);
        this.emitTrail(dt, world);
      }
      this.hud.progress = world.progress;
      this.hud.stars = world.state.stars;
      this.hud.runTime = this.runTime - this.zoneStart;
      if (this.hud.distance !== undefined) this.hud.distance = Math.floor(world.x);
    } else if (this.mode === 'dead') {
      this.modeTimer -= dt;
      if (this.modeTimer <= 0 && this.callbackDue) {
        this.callbackDue = false;
        this.callbacks.onDeath(this.deathInfo!);
      }
    } else if (this.mode === 'finished') {
      // Run on past the finish line with happy hops.
      this.finishX += dt * world.level.speed * Math.max(0.2, this.modeTimer / 1.6);
      this.finishVy -= 50 * dt;
      this.finishY += this.finishVy * dt;
      if (this.finishY <= 0) {
        this.finishY = 0;
        if (this.finishVy < -1) this.pip.land(-this.finishVy);
        this.finishVy = this.modeTimer > 0.3 ? 11 : 0;
        if (this.finishVy) this.pip.jump();
      }
      this.pip.grounded = this.finishY === 0;
      this.pip.update(dt, this.finishVy, world.level.speed, reduced);
      this.modeTimer -= dt;
      if (!reduced && Math.random() < dt * 14) this.confetti(6);
      if (this.modeTimer <= -0.2 && this.callbackDue) {
        this.callbackDue = false;
        this.callbacks.onComplete({ stars: world.state.stars, distance: Math.floor(world.x) });
      }
    }
  }

  /** Endless Hop: move on to the next world, and paint its scenery ahead of time. */
  private updateZone(dt: number, world: World) {
    const zones = world.level.zones!;
    const next = zones[this.zone + 1];
    if (!next) return;
    this.prepareTimer -= dt;
    if (next.from - world.x < 90 && this.prepareTimer <= 0) {
      this.prepareTimer = 0.4;
      this.renderer.prepare(THEMES[next.theme]);
    }
    if (world.x < next.from) return;
    this.zone++;
    this.themeId = next.theme;
    this.zoneStart = this.runTime;
    this.hud.levelName = next.name;
    if (!this.reducedMotion) this.flash = 0.8;
    this.audio.checkpoint();
    this.restartMusic();
  }

  private handleEvents(world: World) {
    const reduced = this.reducedMotion;
    const theme = THEMES[this.themeId];
    const x = world.x;
    const y = world.state.y;
    for (const e of world.events) {
      switch (e.type) {
        case 'jump':
          this.pip.jump();
          this.audio.jump();
          this.particles.emit(x + 0.5, y, { count: 6, colors: ['#FFFFFF'], shape: 'puff', speed: [1, 3], angle: -Math.PI / 2, spread: 2.5, life: [0.2, 0.4], size: [0.1, 0.2], grow: 0.4 });
          break;
        case 'land':
          this.pip.land(e.impact);
          this.audio.land(e.impact);
          if (e.impact > 8) this.particles.emit(x + 0.5, y, { count: 8, colors: ['#FFFFFF', theme.particles[0]], shape: 'puff', speed: [1.5, 4], angle: Math.PI / 2, spread: 2.6, gravity: 4, life: [0.2, 0.45], size: [0.08, 0.16], grow: 0.3 });
          break;
        case 'pad':
          this.pip.bounce();
          this.audio.pad();
          this.padHits.set(e.index, this.realTime);
          this.particles.emit(e.x, e.y + 0.3, { count: 14, colors: theme.particles, shape: 'dot', speed: [3, 7], angle: Math.PI / 2, spread: 1.6, gravity: 10, life: [0.3, 0.6], glow: !reduced });
          break;
        case 'orb':
          this.audio.orb();
          this.orbHits.set(e.index, this.realTime);
          this.particles.emit(e.x, e.y, { count: 3, colors: ['#FFE14F'], shape: 'ring', speed: [0, 0.2], life: [0.35, 0.5], size: [0.4, 0.5], grow: 2.5 });
          this.particles.emit(e.x, e.y, { count: 10, colors: ['#FFE14F', '#FFFFFF'], shape: 'star', speed: [2, 5], life: [0.3, 0.6] });
          break;
        case 'star':
          this.audio.star();
          this.hud.starPopAt[e.index] = this.realTime;
          if (!reduced) this.flash = 0.35;
          this.particles.emit(e.x, e.y, { count: 18, colors: ['#FFE14F', '#FFFFFF', '#FFB627'], shape: 'star', speed: [3, 8], life: [0.4, 0.9], size: [0.1, 0.2], gravity: 6, glow: !reduced });
          this.particles.emit(e.x, e.y, { count: 1, colors: ['#FFFFFF'], shape: 'ring', speed: [0, 0], life: [0.4, 0.4], size: [0.3, 0.3], grow: 4 });
          break;
        case 'checkpoint':
          this.checkpointReached = world.state.checkpoint?.index ?? this.checkpointReached;
          this.audio.checkpoint();
          this.particles.emit(e.x + 0.3, 1.4, { count: 12, colors: ['#2BD67B', '#FFFFFF'], shape: 'star', speed: [2, 5], life: [0.4, 0.8] });
          break;
        case 'bubble':
          this.pip.cheer();
          this.audio.bubble();
          this.particles.emit(e.x, e.y, { count: 10, colors: ['#BFF2FF', '#FFFFFF'], shape: 'ring', speed: [1, 3], life: [0.3, 0.6], size: [0.06, 0.14] });
          break;
        case 'pop':
          this.pip.cheer();
          this.audio.pop();
          this.particles.emit(e.x, e.y, { count: 1, colors: ['#FFFFFF'], shape: 'ring', speed: [0, 0], life: [0.35, 0.35], size: [0.7, 0.7], grow: 3 });
          this.particles.emit(e.x, e.y, { count: 14, colors: ['#BFF2FF', '#FFFFFF', '#FFC6EC'], shape: 'ring', speed: [2, 6], life: [0.3, 0.7], size: [0.08, 0.2] });
          break;
        case 'parasol':
          this.pip.cheer();
          this.audio.orb();
          this.particles.emit(e.x, e.y, { count: 10, colors: ['#FF6F91', '#FFC93D', '#5CC8F2'], shape: 'star', speed: [2, 5], life: [0.3, 0.6] });
          break;
        case 'glide':
          this.audio.glide();
          break;
        case 'ride':
        case 'rideEnd':
          this.pip.cheer();
          this.audio.ride();
          this.particles.emit(x + 0.5, y, { count: 10, colors: ['#FFFFFF', '#E3D3F7'], shape: 'puff', speed: [1.5, 4], life: [0.3, 0.6], size: [0.14, 0.26], grow: 0.4 });
          break;
        case 'spark':
          this.sparkStreak = this.sparkTimer > 0 ? this.sparkStreak + 1 : 0;
          this.sparkTimer = 1;
          this.sparkHits.add(e.index);
          this.audio.spark(this.sparkStreak);
          this.particles.emit(e.x, e.y, { count: 5, colors: ['#FFF3A8', '#FFFFFF'], shape: 'star', speed: [1, 4], life: [0.2, 0.45], size: [0.06, 0.12] });
          break;
        case 'death':
          this.die(world, e.cause);
          break;
        case 'finish':
          this.finish(world);
          break;
      }
    }
    world.events.length = 0;
  }

  private die(world: World, cause: DeathCause) {
    this.mode = 'dead';
    this.modeTimer = 0.75;
    this.callbackDue = true;
    this.deathInfo = { progress: world.progress, cause, hasCheckpoint: !!world.state.checkpoint, distance: Math.floor(world.x) };
    this.audio.stopMusic(0.25);
    this.audio.oops();
    this.pip.visible = false;
    if (!this.reducedMotion) this.shake = 0.22;
    const px = world.x + 0.5;
    const py = Math.max(world.state.y, -0.5) + 0.5;
    const colors = [this.skin.light, this.skin.base, this.skin.dark, '#FFFFFF', this.skin.accent];
    this.particles.emit(px, py, { count: 26, colors, shape: 'star', speed: [3, 9], life: [0.6, 1.1], size: [0.1, 0.22], gravity: 9 });
    this.particles.emit(px, py, { count: 14, colors, shape: 'dot', speed: [2, 6], life: [0.5, 0.9], size: [0.08, 0.16], gravity: 6 });
    this.particles.emit(px, py, { count: 10, colors: ['#FFFFFF'], shape: 'puff', speed: [1, 3], life: [0.5, 0.8], size: [0.2, 0.35], grow: 0.6 });
  }

  private finish(world: World) {
    this.mode = 'finished';
    this.modeTimer = 1.6;
    this.callbackDue = true;
    this.finishX = world.x;
    this.finishY = world.state.y;
    this.finishVy = 6;
    this.audio.stopMusic(0.4);
    this.audio.complete();
    this.pip.cheer();
    if (!this.reducedMotion) this.flash = 0.6;
    this.confetti(40);
    this.particles.emit(world.level.length, 2, { count: 30, colors: THEMES[this.themeId].particles, shape: 'star', speed: [4, 10], life: [0.6, 1.2], gravity: 6, glow: !this.reducedMotion });
  }

  private confetti(count: number) {
    const w = this.renderer.w;
    for (let i = 0; i < count; i++) {
      this.particles.emit(Math.random() * w, -10, {
        count: 1,
        colors: ['#FF4F7E', '#FFC23D', '#3DD9C9', '#9B7BFF', '#4DA3FF', '#7CE38B'],
        shape: 'confetti',
        speed: [40, 160],
        angle: -Math.PI / 2,
        spread: 1.2,
        gravity: -260,
        drag: 0.8,
        life: [1.8, 2.8],
        size: [5, 9],
        screen: true,
      });
    }
  }

  private emitTrail(dt: number, world: World) {
    this.trailTimer -= dt;
    if (this.trailTimer > 0) return;
    const s = world.state;
    const x = world.x;
    if (s.riding >= 0) {
      this.trailTimer = this.reducedMotion ? 0.3 : 0.08;
      this.particles.emit(x - 0.1, s.y - 0.05, { count: 1, colors: ['rgba(255,255,255,0.9)'], shape: 'puff', speed: [0.5, 1.5], angle: Math.PI, spread: 0.8, life: [0.3, 0.55], size: [0.1, 0.18], grow: 0.2 });
    } else if (s.grounded) {
      this.trailTimer = this.reducedMotion ? 0.3 : 0.09;
      this.particles.emit(x + 0.15, s.y + 0.05, { count: 1, colors: ['rgba(255,255,255,0.8)'], shape: 'puff', speed: [0.5, 1.5], angle: Math.PI * 0.8, spread: 0.6, life: [0.25, 0.4], size: [0.06, 0.11], grow: 0.25 });
    } else {
      this.trailTimer = this.reducedMotion ? 0.12 : 0.035;
      this.particles.emit(x + 0.2, s.y + 0.5, { count: 1, colors: [this.skin.light, '#FFFFFF'], shape: 'dot', speed: [0.3, 1], angle: Math.PI, spread: 1, life: [0.3, 0.5], size: [0.05, 0.09], glow: !this.reducedMotion });
    }
  }

  // ---- Render -----------------------------------------------------------------------------

  private render() {
    const theme = THEMES[this.themeId];
    const world = this.world;
    const reduced = this.reducedMotion;
    const shakeAmt = this.shake > 0 ? this.shake * 30 : 0;
    const shakeX = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
    const shakeY = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
    const common = {
      theme,
      skin: this.skin,
      pip: this.pip,
      particles: this.particles,
      time: this.realTime,
      reduced,
      shakeX,
      shakeY,
      padHits: this.padHits,
      orbHits: this.orbHits,
      sparkHits: this.sparkHits,
      hat: this.hat,
      parasol: this.mode === 'play' ? this.parasol : 0,
      checkpointReached: this.checkpointReached,
      flash: this.flash,
    };

    if (this.mode === 'menu' || !world) {
      this.renderer.draw({
        ...common,
        beat: this.menuClock * (MENU_BPM / 60),
        camX: this.menuCamX,
        camY: 0,
        playerX: this.menuCamX - 0.5 + (this.renderer.w * 0.22 - this.renderer.anchorX) / this.renderer.unit,
        playerY: this.menuHopY,
        pipScale: 2.4,
        world: null,
        ghostStars: 0,
        hud: null,
      });
      return;
    }

    const alpha = this.mode === 'play' ? this.acc / STEP : 1;
    const s = world.state;
    let px: number;
    let py: number;
    if (this.mode === 'finished') {
      px = this.finishX;
      py = this.finishY;
    } else {
      const t = this.prevTime + (s.time - this.prevTime) * alpha;
      px = t * world.level.speed;
      py = this.prevY + (s.y - this.prevY) * alpha;
    }
    const camX = this.mode === 'finished' ? Math.min(px, world.level.length + 2) : px;
    const targetY = Math.max(0, py - 3.2);
    this.camY += (targetY - this.camY) * Math.min(1, (1 / 60) * 4);
    const beat = (this.mode === 'play' ? s.time + this.acc : s.time) * world.beatsPerSecond;
    this.renderer.draw({
      ...common,
      beat,
      camX,
      camY: this.camY,
      playerX: px,
      playerY: py,
      world,
      ghostStars: this.ghostStars,
      hud: this.mode === 'play' || this.mode === 'dead' ? this.hud : null,
    });
  }

  // ---- Thumbnails -------------------------------------------------------------------------

  thumbnail(level: LevelDef, width: number, height: number): string | null {
    const pip = new PipAnimator();
    return renderThumbnail(level, new World(level, NORMAL_RULES), THEMES[level.theme], width, height, pip, this.skin, new Particles(8));
  }
}
