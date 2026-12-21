import { Sound, type Sfx } from '../audio/Sound';
import type { FishDef } from '../data/fish';
import { RARITY, rarityRank, type Rarity } from '../data/rarity';
import type { DiveResult } from '../progress/save';
import type { BoatLook } from '../render/boat';
import { hslHex } from '../render/color';
import { Particles } from '../render/particles';
import { Renderer, type Banner, type SafeArea } from '../render/Renderer';
import { Dive, ROD_TIP, type DiveEvent, type FishInst } from './Dive';
import type { Loadout } from './loadout';
import { botStep, createBot } from './bot';

/**
 * Runs Deep Sea Catch: the fixed-step dive simulation, camera, input, effects, sound and
 * drawing. The React UI drives it with a few methods and gets two callbacks back.
 */

export type EngineMode = 'menu' | 'boat' | 'dive' | 'result';

export interface PromptState {
  mode: EngineMode;
  /** Dive phase, when diving. */
  phase: Dive['mode'];
  target: { name: string; rarity: Rarity; tooBig: boolean } | null;
  sonarLeft: number;
  atBottom: boolean;
}

export interface LandedInfo {
  result: DiveResult;
  fish: FishDef | null;
}

export interface EngineCallbacks {
  onPrompt(p: PromptState): void;
  onLanded(info: LandedInfo): void;
  /** Something worth keeping happened mid-dive: a good moment to save `abortResult()`. */
  onCheckpoint?(): void;
}

const STEP = 1 / 60;
/** Screens faster than about 100 Hz skip frames: the sea moves at 60 steps a second, so more only drains the battery. */
const MIN_FRAME_MS = 10;

export class GameEngine {
  readonly sound = new Sound();
  readonly renderer: Renderer;
  private readonly particles = new Particles();
  private dive: Dive;
  private loadout: Loadout;
  private look: BoatLook;
  private mode: EngineMode = 'menu';
  private raf = 0;
  private last: number | null = null;
  private acc = 0;
  private time = 0;
  private paused = false;
  private destroyed = false;
  private camY = -6;
  private camX = 0;
  private bestDepth = 0;
  private zonesSeen = new Set<string>(['shallows']);
  private banner: Banner | null = null;
  private toast: { text: string; age: number } | null = null;
  private recordShown = false;
  private landedAge = -1;
  private landedFish: FishInst | null = null;
  private landedSent = false;
  private cheer = 0;
  private shake = 0;
  private reelTick = 0;
  private bubbleT = 0;
  private diveId = '';
  private lastPromptKey = '';
  private reducedMotion = false;
  // input
  private keyLeft = false;
  private keyRight = false;
  private btnLeft = false;
  private btnRight = false;
  /** The arrow pressed last: it wins while both are held. */
  private btnLast = 0;
  private dragX: number | null = null;
  private covered = false;
  private bot = false;
  private botState = createBot();

  constructor(
    canvas: HTMLCanvasElement,
    loadout: Loadout,
    look: BoatLook,
    private readonly callbacks: EngineCallbacks,
  ) {
    this.renderer = new Renderer(canvas);
    this.loadout = loadout;
    this.look = look;
    this.dive = new Dive(loadout, this.newSeed());
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    this.sound.dispose();
  }

  get isDestroyed() {
    return this.destroyed;
  }

  resize(w: number, h: number, dpr: number, safe: SafeArea, controlsBottom: number): void {
    this.renderer.safe = safe;
    this.renderer.controlsBottom = controlsBottom;
    this.renderer.resize(w, h, dpr);
    if (this.paused) this.render();
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused || this.destroyed) return;
    this.paused = paused;
    this.sound.setPaused(paused);
    this.releaseAll();
    cancelAnimationFrame(this.raf);
    if (!paused) {
      this.last = null;
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  setAudio(sound: boolean, music: boolean) {
    this.sound.setEnabled(sound, music);
  }

  setReducedMotion(v: boolean) {
    this.reducedMotion = v;
    this.particles.scale = v ? 0.4 : 1;
  }

  setLoadout(l: Loadout) {
    this.loadout = l;
    // Gear changes apply to the next dive; while waiting at the boat, rebuild it now.
    if (this.dive.mode === 'ready') this.dive = new Dive(l, this.dive.seed);
    else this.dive.loadout = { ...l, maxDepthU: this.dive.loadout.maxDepthU, maxDepthM: this.dive.loadout.maxDepthM, world: this.dive.world };
  }

  setLook(look: BoatLook) {
    this.look = look;
  }

  setProgress(bestDepth: number, zones: readonly string[]) {
    this.bestDepth = bestDepth;
    this.zonesSeen = new Set(zones);
  }

  // ---- Modes -----------------------------------------------------------------------------

  /** Sail somewhere else: the new loadout carries the place. */
  sail(l: Loadout) {
    this.loadout = l;
    this.freshDive();
  }

  showMenu() {
    this.mode = 'menu';
    if (this.dive.mode !== 'ready') this.freshDive();
    this.emitPrompt(true);
  }

  toBoat() {
    this.mode = 'boat';
    if (this.dive.mode !== 'ready') this.freshDive();
    this.emitPrompt(true);
  }

  private freshDive() {
    this.dive = new Dive(this.loadout, this.newSeed());
    this.landedAge = -1;
    this.landedFish = null;
    this.landedSent = false;
    this.cheer = 0;
    this.particles.clear();
    this.sound.setZone(this.dive.world.zones[0], 0);
    this.botState = createBot();
  }

  private newSeed() {
    return (Math.random() * 0xffffffff) >>> 0;
  }

  drop(): boolean {
    if (this.dive.mode !== 'ready') return false;
    // The arrows and the sea disappear under a finger when a dive ends, so its "up" can get lost.
    this.releaseAll();
    this.mode = 'dive';
    this.recordShown = this.bestDepth <= 0;
    this.diveId = `${this.dive.seed.toString(36)}-${Date.now().toString(36)}`;
    this.sound.unlock();
    this.sound.play('drop');
    this.dive.drop();
    this.emitPrompt(true);
    return true;
  }

  strike(): boolean {
    const ok = this.dive.strike();
    if (!ok && this.dive.target && this.dive.targetTooBig) this.sound.play('nope');
    return ok;
  }

  reelIn(): boolean {
    return this.dive.reelIn();
  }

  sonar(): boolean {
    const ok = this.dive.useSonar();
    if (ok) this.emitPrompt(true);
    return ok;
  }

  /** An on-screen arrow (-1 left, 1 right) was pressed or let go. */
  pressSteer(dir: -1 | 1, down: boolean) {
    if (dir < 0) this.btnLeft = down;
    else this.btnRight = down;
    if (down) this.btnLast = dir;
  }

  /** -1..1 from the arrows and keys together. */
  get steering(): number {
    const btn = this.btnLeft && this.btnRight ? this.btnLast : (this.btnRight ? 1 : 0) - (this.btnLeft ? 1 : 0);
    return Math.max(-1, Math.min(1, btn + (this.keyRight ? 1 : 0) - (this.keyLeft ? 1 : 0)));
  }

  /** Pointer position in CSS pixels, or null when the finger lifts. */
  setDragPx(px: number | null) {
    this.dragX = px === null ? null : px / this.renderer.scale + this.camX;
  }

  /** If the game closes mid-dive, what should still be rewarded. */
  abortResult(): DiveResult | null {
    if (this.mode !== 'dive' || this.landedSent || !this.diveId) return null;
    const d = this.dive;
    if (d.mode === 'ready') return null;
    const fish = d.hooked;
    return { id: this.diveId, maxDepth: d.maxDepthM, place: d.world.id, finds: d.finds, catch: fish ? { speciesId: fish.def.id, depth: Math.max(1, Math.round(this.caughtDepth)) } : null };
  }

  /** Dev helper: steer automatically towards the rarest fish below and hook it. */
  setBot(on: boolean) {
    this.bot = on;
    this.botState = createBot();
  }

  get debugDive() {
    return this.dive;
  }

  // ---- Input ----------------------------------------------------------------------------------

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') this.keyLeft = true;
    else if (k === 'arrowright' || k === 'd') this.keyRight = true;
    else if (k === ' ' || k === 'enter') {
      // Only while diving: elsewhere these keys belong to the buttons and switches.
      if (this.mode !== 'dive' || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.strike();
    } else if (k === 'arrowup' || k === 'w' || k === 'r') {
      if (this.mode === 'dive') this.reelIn();
    } else if (k === 's' && this.mode === 'dive') this.sonar();
    else return;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') this.keyLeft = false;
    else if (k === 'arrowright' || k === 'd') this.keyRight = false;
  };

  private releaseAll = () => {
    this.keyLeft = false;
    this.keyRight = false;
    this.btnLeft = false;
    this.btnRight = false;
    this.dragX = null;
  };

  // ---- Loop -------------------------------------------------------------------------------------

  private loop = (now: number) => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.last !== null && now - this.last < MIN_FRAME_MS) return;
    let dt = this.last === null ? STEP : Math.min(0.1, (now - this.last) / 1000);
    // On a 60 Hz screen, take exactly one step a frame instead of sometimes none and then two.
    if (Math.abs(dt - STEP) < 0.001) dt = STEP;
    this.last = now;
    try {
      this.update(dt);
      this.render();
    } catch (err) {
      console.error('[deep-sea-catch]', err);
    }
  };

  private update(dt: number) {
    this.time += dt;
    const d = this.dive;
    const r = this.renderer;
    d.viewTop = this.camY;
    d.viewBottom = this.camY + r.viewH;

    let steer = this.steering;
    let drag = this.dragX;
    if (this.bot && d.active) {
      const input = botStep(d, this.botState, dt);
      steer = input.steer;
      drag = input.dragX;
    }

    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 8) {
      d.step(STEP, { steer, dragX: drag });
      this.acc -= STEP;
      steps++;
      let keep = false;
      for (const ev of d.events) {
        this.handle(ev);
        if (ev.type === 'hooked' || ev.type === 'treasure' || ev.type === 'zone' || ev.type === 'bottom') keep = true;
      }
      d.events.length = 0;
      if (keep) this.callbacks.onCheckpoint?.();
    }
    if (steps === 8) this.acc = 0;

    // camera
    const surfaceCam = -r.viewH * (this.mode === 'menu' ? 0.6 : 0.52);
    let target = surfaceCam;
    if (d.mode === 'falling' || d.mode === 'bottom' || d.mode === 'hooking') target = Math.max(surfaceCam, d.hook.y - r.viewH * 0.36);
    else if (d.mode === 'reeling') target = Math.max(surfaceCam, d.hook.y - r.viewH * 0.5);
    const k = d.mode === 'reeling' ? 7 : 5;
    this.camY += (target - this.camY) * (1 - Math.exp(-dt * k));
    this.camX = r.cameraX(d.hook.x);

    // effects
    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - dt * 3);
    if (this.banner) {
      this.banner.age += dt;
      if (this.banner.age > 3.2) this.banner = null;
    }
    if (this.toast) {
      this.toast.age += dt;
      if (this.toast.age > 2.4) this.toast = null;
    }
    if (d.mode === 'falling') {
      this.bubbleT -= dt;
      if (this.bubbleT <= 0 && d.hook.y > 0) {
        this.particles.bubbles(d.hook.x, d.hook.y - 0.5, 1, 0.2);
        this.bubbleT = 0.25;
      }
    }
    if (this.loadout.sinkerTrail && d.mode === 'falling' && Math.random() < 30 * dt) this.particles.bubbles(d.hook.x, d.hook.y - 0.6, 1, 0.15);
    const rod = this.loadout.rodSparkle;
    if (rod && Math.random() < 5 * dt) {
      if (this.camY < ROD_TIP.y) this.particles.sparkles(ROD_TIP.x, ROD_TIP.y, 1, rod, 0.3, 0.4);
      else if (d.active || d.mode === 'reeling') this.particles.sparkles(d.hook.x, d.hook.y - 0.8, 1, rod, 0.3, 0.4);
    }
    if (d.mode === 'reeling') {
      this.reelTick -= dt;
      if (this.reelTick <= 0) {
        this.sound.play('reelTick');
        this.reelTick = 0.09;
      }
    }
    // rare fish sparkle as they swim
    for (const f of d.allFish()) {
      const rate = RARITY[f.def.rarity].sparkles;
      if (rate <= 0 || f.y < this.camY - 1 || f.y > this.camY + r.viewH + 1) continue;
      if (Math.random() < rate * dt * (this.reducedMotion ? 0.4 : 1)) {
        const col = f.def.rarity === 'mythical' ? hslHex(this.time * 120 + Math.random() * 90, 100, 75) : RARITY[f.def.rarity].color;
        this.particles.sparkles(f.x + (Math.random() - 0.5) * f.def.length, f.y, 1, col, 0.3, 0.5);
      }
    }
    if (d.hooked && d.mode !== 'landed' && rarityRank(d.hooked.def.rarity) >= 2 && Math.random() < 10 * dt) {
      this.particles.sparkles(d.hooked.x, d.hooked.y, 1, RARITY[d.hooked.def.rarity].color, 0.6);
    }

    // record toast
    if (!this.recordShown && d.maxDepthM > this.bestDepth + 1) {
      this.recordShown = true;
      this.toast = { text: '★ New depth record!', age: 0 };
      this.sound.play('record');
    }

    // landing
    if (this.landedAge >= 0) {
      this.landedAge += dt;
      this.cheer = Math.max(0, 1 - Math.max(0, this.landedAge - 1.6) / 0.6);
      const delay = this.landedFish ? 1 : 0.35;
      if (!this.landedSent && this.landedAge >= delay) {
        this.landedSent = true;
        this.mode = 'result';
        const fish = this.landedFish?.def ?? null;
        const result: DiveResult = {
          id: this.diveId,
          maxDepth: d.maxDepthM,
          place: d.world.id,
          finds: d.finds,
          catch: fish && this.landedFish ? { speciesId: fish.id, depth: Math.max(1, Math.round(this.caughtDepth)) } : null,
        };
        this.emitPrompt(true);
        this.callbacks.onLanded({ result, fish });
      }
    } else this.cheer = Math.max(0, this.cheer - dt);

    this.sound.setZone(d.world.zones[this.mode === 'dive' ? d.zoneIndex : 0], this.mode === 'dive' ? d.depthM : 0);
    this.emitPrompt(false);
  }

  private caughtDepth = 0;

  private handle(ev: DiveEvent) {
    const d = this.dive;
    switch (ev.type) {
      case 'splash':
        this.sound.play('splash');
        this.particles.splash(d.hook.x, 0);
        break;
      case 'zone': {
        const z = d.world.zones[ev.index];
        const first = !this.zonesSeen.has(z.id);
        this.banner = { title: z.name, sub: first ? '✨ New zone discovered! ✨' : z.tagline, color: z.accent, age: 0 };
        this.sound.play('zone');
        break;
      }
      case 'treasure': {
        const says = { chest: '★ Treasure chest!', clam: '★ You found a pearl!', bottle: '★ A message in a bottle!', map: '★ A piece of the map!' };
        this.sound.play(ev.kind === 'chest' ? 'treasure' : ev.kind === 'map' ? 'mapPiece' : 'pearl');
        this.toast = { text: says[ev.kind], age: 0 };
        this.particles.sparkles(ev.x, ev.y, 22, ev.kind === 'clam' ? '#FFD6F0' : '#FFD25A', 0.9, 2);
        this.particles.ring(ev.x, ev.y, 1.4, '#FFF6C2', 0.6);
        break;
      }
      case 'bump':
        this.sound.play(ev.ice ? 'ice' : 'bump');
        this.shake = 0.6;
        this.particles.puff(ev.x, ev.y, '#ffffff');
        this.particles.bubbles(ev.x, ev.y, 4);
        break;
      case 'shield':
        this.sound.play('shield');
        this.particles.bubbles(ev.x, ev.y, 12, 1);
        this.particles.ring(ev.x, ev.y, 1.2, '#A0F0FF', 0.6);
        break;
      case 'rustle':
        this.sound.play('rustle');
        break;
      case 'target':
        if (ev.fish && !ev.tooBig) this.sound.play('notice');
        break;
      case 'bottom':
        this.sound.play('bottom');
        this.toast = { text: 'End of the line! Catch a fish or reel in', age: 0 };
        break;
      case 'hooked': {
        this.caughtDepth = d.depthM;
        const rr = rarityRank(ev.fish.def.rarity);
        this.sound.play('hook');
        this.particles.sparkles(ev.fish.x, ev.fish.y, 10 + rr * 5, rr >= 2 ? RARITY[ev.fish.def.rarity].color : '#ffffff', 0.8, 1.5);
        this.particles.ring(ev.fish.x, ev.fish.y, 1.5, '#ffffff', 0.5);
        this.shake = 0.3;
        break;
      }
      case 'landed': {
        this.landedFish = ev.fish;
        this.landedAge = 0;
        if (ev.fish) {
          const rr = rarityRank(ev.fish.def.rarity);
          const s: Sfx = rr >= 4 ? 'legendary' : rr === 3 ? 'epic' : rr === 2 ? 'rare' : 'catch';
          this.sound.play(s);
          this.cheer = 1;
          this.particles.splash(d.hook.x, 0);
          this.particles.sparkles(d.hook.x, d.hook.y, 20 + rr * 8, RARITY[ev.fish.def.rarity].color, 1.5, 2);
        } else {
          this.sound.play('splash');
          this.particles.splash(d.hook.x, 0);
        }
        break;
      }
      case 'sonar':
        this.sound.play('sonar');
        this.particles.ring(d.hook.x, d.hook.y, 6, '#50FFB4', 1.5);
        break;
    }
  }

  // ---- Prompt / render ---------------------------------------------------------------------------

  private emitPrompt(force: boolean) {
    const d = this.dive;
    const t = d.active && d.target ? d.target : null;
    const key = `${this.mode}|${d.mode}|${t ? t.uid : ''}|${d.targetTooBig}|${d.sonarLeft}`;
    if (!force && key === this.lastPromptKey) return;
    this.lastPromptKey = key;
    this.callbacks.onPrompt({
      mode: this.mode,
      phase: d.mode,
      target: t ? { name: t.def.name, rarity: t.def.rarity, tooBig: d.targetTooBig } : null,
      sonarLeft: d.sonarLeft,
      atBottom: d.mode === 'bottom',
    });
  }

  /** A full-screen panel is covering the sea: keep time going but don't draw. */
  setCovered(covered: boolean) {
    this.covered = covered;
  }

  render() {
    if (this.covered) return;
    const d = this.dive;
    this.renderer.draw({
      t: this.time,
      dive: d,
      camX: this.camX,
      camY: this.camY,
      loadout: this.loadout,
      look: this.look,
      cheer: this.cheer,
      wave: this.mode === 'menu',
      particles: this.particles,
      hud: this.mode === 'dive' && d.mode !== 'landed',
      bestDepth: this.bestDepth,
      banner: this.banner,
      toast: this.toast,
      landedAge: this.landedAge,
      landedFish: this.landedFish,
      reducedMotion: this.reducedMotion,
      shake: this.shake,
    });
  }
}
