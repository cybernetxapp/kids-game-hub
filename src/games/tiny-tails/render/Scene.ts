import type { CallKind, Needs, Personality, RoomSetup } from '../engine/types';
import type { Reaction } from '../engine/actions';
import { drawFood, drawMedicine, drawMedicineIcon, drawPoop, drawBall } from './itemArt';
import { type Expr, type Pose, basePose, heartPath, starPath } from './kit';
import { drawEgg, drawPet, type PetLook } from './petArt';
import { Backdrop } from './backdrop';
import { drawRoom, layoutRoom, type RoomLayout } from './roomArt';
import { skyColors } from './scenery';

/**
 * The living room scene. Runs its own animation loop and makes the pet feel alive: it blinks,
 * breathes, wanders, plays with toys, looks out of the window, does its species' own little
 * flourish, yawns, calls when it needs something, sleeps in its bed and reacts to taps.
 *
 * The scene never changes the pet's needs. It reports taps to the game, which applies care
 * actions and then asks the scene to `react()`.
 */

export interface SceneInput {
  pet: PetLook | null;
  egg: boolean;
  /** Seconds until the egg hatches (for the cracking animation). */
  hatchIn: number;
  passed: boolean;
  asleep: boolean;
  lightsOn: boolean;
  weak: boolean;
  sick: 0 | 1 | 2;
  poops: number;
  needs: Needs;
  call: CallKind | null;
  cheeky: boolean;
  /** The pet has thrown its toys about and needs gentle teaching. */
  messy: boolean;
  personality: Personality;
  bondLevel: number;
  hour: number;
  room: RoomSetup;
  calm: boolean;
  paused: boolean;
}

/** Things in the room that do something when tapped. */
export type RoomThing = 'poop' | 'bowl' | 'lamp' | 'bed';

export interface SceneCallbacks {
  onThing(thing: RoomThing): void;
  onPetTap(kind: 'tap' | 'tickle' | 'stroke'): void;
  onToyTap(id: string): void;
  onEggTap(): void;
  onCall(kind: CallKind): void;
  onSfx(name: SceneSfx): void;
}

export type SceneSfx = 'step' | 'boing' | 'yawn' | 'giggle' | 'snore' | 'sparkle' | 'sneeze' | 'chirp' | 'pop' | 'crack' | 'hatch';

type ActKind = 'idle' | 'walk' | 'toy' | 'window' | 'sit' | 'special' | 'jump' | 'yawn' | 'poop-look' | 'call' | 'sneeze' | 'affection' | 'dance' | 'react' | 'stretch';

interface Activity {
  kind: ActKind;
  t: number;
  dur: number;
  target?: number;
  toy?: string;
  reaction?: Reaction | 'hatch' | 'grow' | 'celebrate' | 'ball' | 'toy-play' | 'dance' | 'shake' | 'wake';
  food?: string;
  arrived?: boolean;
}

/**
 * What the room remembers while the child is on another screen (shop, mini-game, Pet Book...).
 * The scene is rebuilt each time the room opens, so without this the pet would jump back to the
 * middle of the floor, walk to bed all over again and repeat its last reaction.
 */
export interface SceneMemory {
  petId: string | null;
  /** Where the pet was standing, as a fraction of the room's width. */
  x: number;
  facing: 1 | -1;
  t: number;
  /** Id of the last reaction already played. */
  reactionId: number;
}

export function newSceneMemory(): SceneMemory {
  return { petId: null, x: 0.5, facing: 1, t: 0, reactionId: 0 };
}

interface Particle {
  kind: 'heart' | 'sparkle' | 'note' | 'zzz' | 'bubble' | 'crumb' | 'star' | 'puff' | 'drop' | 'seed';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color?: string;
}

const SPEED: Record<Personality, number> = { playful: 1.15, sleepy: 0.75, curious: 1, shy: 0.85, mischievous: 1.1, affectionate: 1, energetic: 1.35, calm: 0.85 };

export class PetScene {
  private ctx: CanvasRenderingContext2D;
  private input: SceneInput | null = null;
  private L: RoomLayout | null = null;
  private dpr = 1;
  private raf = 0;
  private backdrop = new Backdrop();
  private last = 0;
  private t = 0;
  private x = 0;
  private facing: 1 | -1 = 1;
  private walkPhase = 0;
  /** 0 = standing beside the bed, 1 = tucked in. */
  private tucked = 0;
  private act: Activity = { kind: 'idle', t: 0, dur: 1.5 };
  private blinkIn = 2;
  private blink = 0;
  private parts: Particle[] = [];
  private bounds = { x: 0, y: 0, w: 0, h: 0, headY: 0 };
  private callCooldown = 3;
  private zzzIn = 0;
  private ball: { x: number; y: number; vx: number; vy: number; spin: number } | null = null;
  private toyJiggle: Record<string, { dx: number; dy: number; spin: number }> = {};
  private cleanSweep = -1;
  private flash = 0;
  private eggWobble = 0;
  private taps: number[] = [];
  private down: { x: number; y: number; moved: number; onPet: boolean; stroked: boolean } | null = null;
  private lastStroke = 0;
  private tapped: RoomThing | null = null;
  private running = false;
  private disposed = false;
  private cb: SceneCallbacks;
  private canvas: HTMLCanvasElement;
  private memory: SceneMemory;

  constructor(canvas: HTMLCanvasElement, cb: SceneCallbacks, memory: SceneMemory = newSceneMemory()) {
    this.canvas = canvas;
    this.cb = cb;
    this.memory = memory;
    this.facing = memory.facing;
    this.t = memory.t;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    this.ctx = ctx;
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('click', this.onClick);
    canvas.addEventListener('pointercancel', this.onCancel);
    canvas.addEventListener('pointerleave', this.onCancel);
  }

  setInput(input: SceneInput) {
    const prev = this.input;
    this.input = input;
    if (!this.L || prev?.room !== input.room) this.resize();
    if (prev && prev.asleep && !input.asleep) this.start_('stretch', 1.6);
    if (prev && !prev.asleep && input.asleep) {
      // Whatever it was doing stops, so no dancing notes or bouncing toys carry on in its sleep.
      this.ball = null;
      this.start_('idle', 1);
    }
    if (input.paused) this.stop();
    else if (!this.running) this.start();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const W = Math.max(200, r.width || 360);
    const H = Math.max(200, r.height || 400);
    this.dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    const before = this.L;
    this.L = layoutRoom(W, H, this.input?.room ?? ({} as RoomSetup));
    if (!before) {
      // Opening the room: an already sleeping pet is in its bed, otherwise it is where we left it.
      this.x = this.input?.asleep ? this.L.bed.x : W * this.memory.x;
      this.tucked = this.input?.asleep ? 1 : 0;
    } else if (before.W !== W) {
      // The screen turned or resized: keep everything in the same place in the room.
      const k = W / before.W;
      this.x *= k;
      if (this.act.target !== undefined) this.act.target *= k;
      if (this.ball) this.ball.x *= k;
    }
    this.x = Math.max(this.L.minX, Math.min(this.L.maxX, this.x));
    this.draw();
  }

  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      if (now >= this.last && now - this.last < this.frameGap()) return;
      // The first frame's timestamp can be slightly earlier than start(): never step backwards.
      const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000));
      this.last = now;
      this.step(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /**
   * Shortest time between frames in ms: 60 a second at most (also on 120 Hz screens), 30 with calm
   * motion, and 20 while the pet is tucked up asleep, when hardly anything moves.
   */
  private frameGap(): number {
    if (this.input?.asleep && this.tucked === 1 && this.act.kind === 'idle' && this.cleanSweep < 0) return 47;
    return this.input?.calm ? 30 : 14;
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.backdrop.dispose();
    if (this.L) {
      this.memory.x = this.x / this.L.W;
      this.memory.facing = this.facing;
      this.memory.t = this.t;
    }
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('click', this.onClick);
    this.canvas.removeEventListener('pointercancel', this.onCancel);
    this.canvas.removeEventListener('pointerleave', this.onCancel);
  }

  /** Where the pet's head is on screen (for floating messages). */
  petHead() {
    return { x: this.bounds.x, y: this.bounds.headY };
  }

  /** Play a reaction to something the child did. */
  react(r: Reaction | 'hatch' | 'grow' | 'celebrate' | 'ball' | 'toy-play' | 'dance', data?: { food?: string; toy?: string }) {
    const L = this.L;
    if (!L) return;
    const u = L.u;
    switch (r) {
      case 'eat':
      case 'love-food':
        this.act = { kind: 'react', t: 0, dur: 2.3, reaction: r, food: data?.food };
        break;
      case 'tummy':
        this.act = { kind: 'react', t: 0, dur: 1.6, reaction: r };
        break;
      case 'pet':
        this.act = { kind: 'react', t: 0, dur: 1.3, reaction: r };
        this.burst('heart', 3);
        break;
      case 'tickle':
        this.act = { kind: 'react', t: 0, dur: 1.3, reaction: r };
        this.burst('sparkle', 5);
        this.cb.onSfx('giggle');
        break;
      case 'ball':
        this.ball = { x: this.x + this.facing * 40 * u, y: L.ground - 60 * u, vx: this.facing * 160 * u, vy: -80 * u, spin: 0 };
        this.act = { kind: 'react', t: 0, dur: 3.2, reaction: 'ball' };
        break;
      case 'toy-play': {
        const toy = L.toys.find((x) => x.id === data?.toy) ?? L.toys[0];
        // Stand beside the toy, on whichever side the pet is already, so it doesn't cover it.
        if (toy) this.act = { kind: 'toy', t: 0, dur: 3.4, target: toy.x + (this.x < toy.x ? -30 : 30) * u, toy: toy.id };
        break;
      }
      case 'dance':
        this.act = { kind: 'dance', t: 0, dur: 3 };
        break;
      case 'play':
      case 'celebrate':
        this.act = { kind: 'react', t: 0, dur: 1.6, reaction: 'celebrate' };
        this.burst('star', 6);
        break;
      case 'clean':
        this.cleanSweep = 0;
        this.act = { kind: 'react', t: 0, dur: 1.6, reaction: 'clean' };
        this.burst('bubble', 8, true);
        break;
      case 'medicine':
      case 'medicine-more':
        this.act = { kind: 'react', t: 0, dur: 2, reaction: r };
        break;
      case 'taught':
        this.act = { kind: 'react', t: 0, dur: 1.8, reaction: 'taught' };
        break;
      case 'hatch':
        this.flash = 1;
        this.burst('sparkle', 14);
        this.act = { kind: 'react', t: 0, dur: 1.6, reaction: 'celebrate' };
        this.cb.onSfx('hatch');
        break;
      case 'grow':
        this.flash = 1;
        this.burst('star', 12);
        this.act = { kind: 'react', t: 0, dur: 2, reaction: 'celebrate' };
        break;
      case 'refuse':
      case 'full':
      case 'not-sick':
      case 'not-sleepy':
      case 'nothing-to-teach':
      case 'too-tired':
      case 'too-poorly':
      case 'already-clean':
      case 'just-wanted-play':
        this.act = { kind: 'react', t: 0, dur: 1.2, reaction: r };
        break;
      case 'wake':
        this.act = { kind: 'stretch', t: 0, dur: 1.6 };
        break;
      default:
        break;
    }
  }

  // ---- Input ---------------------------------------------------------------------------------

  private pos(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onPet(x: number, y: number) {
    const b = this.bounds;
    const pad = 14;
    return x > b.x - b.w / 2 - pad && x < b.x + b.w / 2 + pad && y > b.headY - pad && y < b.y + pad;
  }

  private onDown = (e: PointerEvent) => {
    const p = this.pos(e);
    this.down = { x: p.x, y: p.y, moved: 0, onPet: this.onPet(p.x, p.y), stroked: false };
  };

  private onMove = (e: PointerEvent) => {
    if (!this.down) return;
    const p = this.pos(e);
    const d = Math.hypot(p.x - this.down.x, p.y - this.down.y);
    this.down.moved += d;
    this.down.x = p.x;
    this.down.y = p.y;
    // Stroking across the pet = petting.
    if (this.onPet(p.x, p.y) && this.down.moved > 50 && performance.now() - this.lastStroke > 900) {
      this.lastStroke = performance.now();
      this.down.moved = 0;
      this.down.stroked = true;
      this.cb.onPetTap('stroke');
    }
  };

  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d || d.stroked || !this.input || !this.L) return;
    const p = this.pos(e);
    if (this.input.egg) {
      if (Math.abs(p.x - this.L.W / 2) < 60 && p.y > this.L.ground - 120) {
        this.eggWobble = 1;
        this.cb.onEggTap();
      }
      return;
    }
    if (this.onPet(p.x, p.y)) {
      const now = performance.now();
      this.taps = this.taps.filter((t) => now - t < 1300);
      this.taps.push(now);
      if (this.taps.length >= 3) {
        this.taps = [];
        this.cb.onPetTap('tickle');
      } else this.cb.onPetTap('tap');
      return;
    }
    for (const toy of this.L.toys) {
      if (Math.abs(p.x - toy.x) < 30 * this.L.u && Math.abs(p.y - (toy.y - 12 * this.L.u)) < 30 * this.L.u) {
        this.cb.onToyTap(toy.id);
        return;
      }
    }
    if (!this.input.passed) this.tapped = this.thingAt(p.x, p.y);
  };

  /**
   * Things that open a menu wait for the click that follows the tap. Acting on pointerup would let
   * a touchscreen's late click land on the menu that has just opened.
   */
  private onClick = () => {
    const thing = this.tapped;
    this.tapped = null;
    if (thing) this.cb.onThing(thing);
  };

  private thingAt(x: number, y: number): RoomThing | null {
    const { L, input: I } = this;
    if (!L || !I) return null;
    const { u } = L;
    const near = (cx: number, cy: number, rx: number, ry: number) => Math.abs(x - cx) < Math.max(22, rx * u) && Math.abs(y - cy) < Math.max(22, ry * u);
    if (L.poops.slice(0, I.poops).some((p) => near(p.x, p.y - 8 * u, 22, 22))) return 'poop';
    if (near(L.bowl.x + 22 * u, L.bowl.y + 5 * u, 46, 18)) return 'bowl';
    if (I.room.lamp !== 'lamp-fairy' && near(L.W * 0.07, L.floorTop - 30 * u, 26, 58)) return 'lamp';
    if (near(L.bed.x, L.bed.y - 24 * u, 80, 50)) return 'bed';
    return null;
  }

  private onCancel = () => {
    this.down = null;
  };

  // ---- Simulation of the little animated life ------------------------------------------------

  private start_(kind: ActKind, dur: number, extra: Partial<Activity> = {}) {
    this.act = { kind, t: 0, dur, ...extra };
  }

  private chooseNext() {
    const I = this.input!;
    const L = this.L!;
    const n = I.needs;
    const r = Math.random();
    if (I.call && this.callCooldown <= 0) {
      this.callCooldown = 7 + Math.random() * 4;
      this.start_('call', 2.2);
      this.cb.onCall(I.call);
      return;
    }
    if (I.sick && r < 0.25) return this.start_('sneeze', 1);
    if (n.energy < 30 && r < 0.3) return this.start_('yawn', 1.6);
    if (I.poops > 0 && r < 0.2) {
      const p = L.poops[0];
      return this.start_('poop-look', 3, { target: p.x + (p.x > L.W / 2 ? -40 : 40) * L.u });
    }
    const pers = I.personality;
    const weights: [ActKind, number][] = [
      ['idle', 3],
      ['walk', 4],
      ['toy', L.toys.length ? (pers === 'playful' || pers === 'energetic' || pers === 'curious' ? 3 : 1.5) : 0],
      ['window', pers === 'curious' ? 2.5 : pers === 'calm' ? 1.8 : 1],
      ['sit', pers === 'sleepy' || pers === 'calm' ? 2.5 : 1],
      ['special', pers === 'shy' ? 2.5 : 1.8],
      ['jump', n.happy > 70 && !I.sick ? (pers === 'energetic' ? 2.5 : 1.2) : 0],
      ['affection', pers === 'affectionate' ? 2 : I.bondLevel >= 2 ? 1 : 0.3],
      ['dance', I.bondLevel >= 4 && n.happy > 60 ? 1 : 0],
    ];
    if (n.happy < 30 || n.fullness < 20 || I.sick || n.energy < 25) {
      // poorly or sad pets keep still more
      weights[0][1] += 4;
      weights[1][1] = 1;
      weights[6][1] = 0;
      weights[8][1] = 0;
    }
    const total = weights.reduce((a, [, w]) => a + w, 0);
    let pick = Math.random() * total;
    let kind: ActKind = 'idle';
    for (const [k, w] of weights) {
      pick -= w;
      if (pick <= 0) {
        kind = k;
        break;
      }
    }
    switch (kind) {
      case 'walk':
        return this.start_('walk', 6, { target: L.minX + Math.random() * (L.maxX - L.minX) });
      case 'toy': {
        const toy = L.toys[Math.floor(Math.random() * L.toys.length)];
        return this.start_('toy', 3.4, { target: toy.x + (Math.random() < 0.5 ? -30 : 30) * L.u, toy: toy.id });
      }
      case 'window':
        return this.start_('window', 3.5, { target: L.window.x + L.window.w / 2 });
      case 'sit':
        return this.start_('sit', 4, { target: L.cushion ? L.cushion.x : L.rug.x });
      case 'special':
        return this.start_('special', 2.6);
      case 'jump':
        return this.start_('jump', 1.4);
      case 'affection':
        return this.start_('affection', 3, { target: L.W / 2 });
      case 'dance':
        return this.start_('dance', 3);
      default:
        return this.start_('idle', 1.5 + Math.random() * 2.5);
    }
  }

  private burst(kind: Particle['kind'], n: number, floor = false) {
    if (!this.L) return;
    const u = this.L.u;
    const count = this.input?.calm ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i++) {
      const fx = floor ? Math.random() * this.L.W : this.bounds.x + (Math.random() - 0.5) * this.bounds.w;
      const fy = floor ? this.L.ground + Math.random() * (this.L.H - this.L.ground) : this.bounds.headY + Math.random() * this.bounds.h * 0.5;
      this.parts.push({ kind, x: fx, y: fy, vx: (Math.random() - 0.5) * 40 * u, vy: (-30 - Math.random() * 40) * u, life: 0, max: 1 + Math.random() * 0.8, size: (6 + Math.random() * 4) * u });
    }
  }

  step(dt: number) {
    const I = this.input;
    const L = this.L;
    if (!I || !L) return;
    const calm = I.calm;
    this.t += dt;
    this.callCooldown -= dt;
    this.flash = Math.max(0, this.flash - dt * 1.5);
    this.eggWobble = Math.max(0, this.eggWobble - dt * 1.2);
    // blinking
    this.blinkIn -= dt;
    if (this.blinkIn <= 0) {
      this.blink = 1;
      this.blinkIn = 2 + Math.random() * 3.5;
    }
    this.blink = Math.max(0, this.blink - dt * 7);

    const u = L.u;
    const speed = 70 * u * SPEED[I.personality] * (I.needs.energy < 25 ? 0.6 : 1) * (calm ? 0.75 : 1) * (I.sick ? 0.7 : 1);
    const a = this.act;
    a.t += dt;
    // Hopping into bed, and out again in the morning.
    const inBed = I.asleep && !I.egg && !I.passed && Math.abs(this.x - L.bed.x) <= 4;
    this.tucked = Math.max(0, Math.min(1, this.tucked + (inBed ? dt : -dt) / 0.45));

    if (I.egg || I.passed || !I.pet) {
      // nothing walks around
    } else if (I.asleep) {
      // walk to bed then sleep
      const bedX = L.bed.x;
      if (Math.abs(this.x - bedX) > 4) {
        this.moveToward(bedX, speed * 1.4, dt);
      }
      this.zzzIn -= dt;
      if (this.zzzIn <= 0 && Math.abs(this.x - bedX) <= 4) {
        this.zzzIn = calm ? 2.6 : 1.6;
        this.parts.push({ kind: 'zzz', x: this.bounds.x + 14 * u, y: this.bounds.headY, vx: 8 * u, vy: -18 * u, life: 0, max: 2.4, size: 10 * u });
        if (Math.random() < 0.35) this.cb.onSfx('snore');
      }
      // Care given during sleep (medicine, a clean) plays once and then ends.
      if (a.kind !== 'idle' && a.t >= a.dur) this.start_('idle', 1);
    } else {
      // wake-up lights: if lights are off and the pet is awake, it wanders less
      if (a.target !== undefined && !a.arrived) {
        const done = this.moveToward(a.target, speed * (a.kind === 'toy' ? 1.2 : 1), dt);
        if (done) {
          a.arrived = true;
          a.t = 0;
          if (a.kind === 'walk') a.dur = 0;
        }
        a.t = 0; // the activity's own timer starts once it arrives
      } else {
        this.walkPhase = 0;
      }
      if (a.kind === 'react' && a.reaction === 'ball' && this.ball) {
        const b = this.ball;
        b.vy += 400 * u * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.spin += b.vx * dt * 0.05;
        if (b.y > L.ground - 8 * u) {
          b.y = L.ground - 8 * u;
          b.vy = -Math.abs(b.vy) * 0.65;
          if (Math.abs(b.vy) > 60 * u) this.cb.onSfx('boing');
        }
        if (b.x < L.minX) b.vx = Math.abs(b.vx);
        if (b.x > L.maxX) b.vx = -Math.abs(b.vx);
        b.vx *= 1 - 0.3 * dt;
        // Stop just short of the ball on the pet's own side, always looking at it.
        const side = b.x >= this.x ? 1 : -1;
        if (Math.abs(b.x - this.x) > 20 * u) this.moveToward(b.x - side * 20 * u, speed * 1.5, dt);
        this.facing = side;
      }
      if (a.t >= a.dur && (a.target === undefined || a.arrived)) {
        if (a.kind === 'react' && a.reaction === 'ball') this.ball = null;
        this.chooseNext();
      }
    }
    // The ball only exists while it is being chased (a tap or a snack can interrupt the game).
    if (!(this.act.kind === 'react' && this.act.reaction === 'ball')) this.ball = null;
    if (a.kind === 'toy' && a.arrived && a.toy) {
      const j = Math.sin(a.t * 9);
      this.toyJiggle[a.toy] = { dx: j * 5 * u, dy: -Math.abs(Math.sin(a.t * 6)) * 6 * u, spin: a.t * 4 };
      if (Math.random() < dt * 1.5) this.parts.push({ kind: 'note', x: this.bounds.x, y: this.bounds.headY, vx: (Math.random() - 0.5) * 20 * u, vy: -30 * u, life: 0, max: 1.4, size: 8 * u });
    } else {
      for (const k of Object.keys(this.toyJiggle)) {
        const j = this.toyJiggle[k];
        j.dx *= 0.9;
        j.dy *= 0.9;
      }
    }
    if (a.kind === 'special' && !calm && Math.random() < dt * 4) this.specialParticles();
    if (a.kind === 'react' && (a.reaction === 'eat' || a.reaction === 'love-food') && Math.random() < dt * 6) {
      this.parts.push({ kind: 'crumb', x: this.bounds.x + this.facing * 14 * u, y: this.bounds.headY + this.bounds.h * 0.45, vx: (Math.random() - 0.5) * 60 * u, vy: -20 * u, life: 0, max: 0.7, size: 3 * u });
    }
    if (a.kind === 'react' && a.reaction === 'love-food' && a.t > 1.8 && a.t - dt <= 1.8) this.burst('heart', 4);
    if (a.kind === 'react' && a.reaction === 'taught' && a.t > 1.1 && a.t - dt <= 1.1) this.burst('star', 4);
    if (a.kind === 'react' && a.reaction === 'medicine' && a.t > 1.2 && a.t - dt <= 1.2) {
      this.burst('sparkle', 6);
      this.cb.onSfx('sparkle');
    }
    if (a.kind === 'sneeze' && a.t > 0.6 && a.t - dt <= 0.6) {
      this.cb.onSfx('sneeze');
      this.parts.push({ kind: 'puff', x: this.bounds.x + this.facing * 20 * u, y: this.bounds.headY + this.bounds.h * 0.4, vx: this.facing * 40 * u, vy: -5 * u, life: 0, max: 0.8, size: 10 * u });
    }
    if (a.kind === 'yawn' && a.t > 0.2 && a.t - dt <= 0.2) this.cb.onSfx('yawn');
    if (a.kind === 'jump' && Math.abs(Math.sin(a.t * 9)) < 0.15 && Math.random() < 0.3) this.cb.onSfx('boing');
    if (a.kind === 'affection' && a.arrived && Math.random() < dt * 2) this.burst('heart', 1);
    if (a.kind === 'dance' && Math.random() < dt * 3) this.parts.push({ kind: 'note', x: this.bounds.x + (Math.random() - 0.5) * this.bounds.w, y: this.bounds.headY, vx: (Math.random() - 0.5) * 30 * u, vy: -35 * u, life: 0, max: 1.4, size: 9 * u });
    if (this.cleanSweep >= 0) {
      this.cleanSweep += dt / 1.2;
      if (this.cleanSweep > 1) this.cleanSweep = -1;
    }
    // particles
    for (const p of this.parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'crumb' || p.kind === 'drop') p.vy += 300 * u * dt;
    }
    this.parts = this.parts.filter((p) => p.life < p.max);
    if (this.parts.length > 80) this.parts.splice(0, this.parts.length - 80);
    this.draw();
  }

  private moveToward(target: number, speed: number, dt: number): boolean {
    const d = target - this.x;
    if (Math.abs(d) < 3) return true;
    this.facing = d > 0 ? 1 : -1;
    this.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    this.walkPhase += dt * (speed / (this.L!.u * 40));
    return false;
  }

  private specialParticles() {
    const I = this.input!;
    const u = this.L!.u;
    const b = this.bounds;
    const sp = I.pet?.species;
    const push = (kind: Particle['kind'], color?: string) => this.parts.push({ kind, x: b.x + (Math.random() - 0.5) * b.w * 0.6, y: b.headY + b.h * 0.3, vx: (Math.random() - 0.5) * 30 * u, vy: -40 * u, life: 0, max: 1.6, size: (4 + Math.random() * 4) * u, color });
    if (sp === 'bubbles' || sp === 'fizz') push('bubble');
    else if (sp === 'spark') push('sparkle', '#FFE15A');
    else if (sp === 'luna') push('star', '#FFF3B0');
    else if (sp === 'marshmallow') push(I.needs.happy > 50 ? 'sparkle' : 'drop');
    else if (sp === 'sprout' || sp === 'clover') push('sparkle', '#9FE07A');
    else if (sp === 'nibbles') push('seed');
    else if (sp === 'swirl') push('sparkle', '#FF9FC4');
    else if (sp === 'ember') push('puff');
    else if (sp === 'flap') push('star', '#FFE27A');
    else if (sp === 'pip') push('heart');
  }

  // ---- Drawing ---------------------------------------------------------------------------------

  private pose(): Pose {
    const I = this.input!;
    const a = this.act;
    const p = basePose(this.t);
    p.calm = I.calm;
    p.blink = this.blink;
    p.facing = this.facing;
    const n = I.needs;
    let expr: Expr = 'normal';
    if (I.sick) expr = 'sick';
    else if (n.happy < 25 || n.fullness < 15) expr = 'sad';
    else if (n.energy < 25) expr = 'sleepy';
    else if (I.cheeky && Math.sin(this.t * 0.7) > 0.3) expr = 'cheeky';
    else if (n.happy > 80 && Math.sin(this.t * 0.4) > 0.6) expr = 'happy';
    p.expr = expr;
    p.look = Math.sin(this.t * 0.6) * 0.6;
    const breath = I.calm ? 0.008 : 0.018;
    p.squash = 1 + Math.sin(this.t * 2.2) * breath;
    const walking = a.target !== undefined && !a.arrived;
    if (walking || (a.kind === 'react' && a.reaction === 'ball')) {
      p.walk = this.walkPhase;
      p.hop = Math.abs(Math.sin(this.walkPhase * Math.PI)) * (I.calm ? 1.5 : 3.5);
      p.look = this.facing * 0.8;
    }
    const k = Math.min(1, a.t / Math.max(0.01, a.dur));
    const env = Math.sin(k * Math.PI);
    switch (a.kind) {
      case 'window':
        if (a.arrived) {
          p.expr = n.happy > 40 ? 'happy' : expr;
          p.tilt = -0.08;
          p.look = 0;
        }
        break;
      case 'sit':
        if (a.arrived) {
          p.squash = 1.08;
          p.blink = Math.max(p.blink, 0.3);
        }
        break;
      case 'special':
        p.special = env;
        if (I.pet?.species === 'pebble') p.shy = env;
        if (I.pet?.species === 'fizz') p.hop = Math.abs(Math.sin(a.t * 7)) * 14 * (I.calm ? 0.3 : 1);
        if (I.pet?.species === 'flap' || I.pet?.species === 'ember') {
          p.expr = 'happy';
          p.hop = env * (I.calm ? 4 : 14);
        }
        if (I.pet?.species === 'luna') p.tilt = Math.sin(a.t * 4) * 0.15;
        if (I.pet?.species === 'mochi') {
          p.squash = 1 + env * 0.15;
          p.expr = 'sleepy';
        }
        if (I.pet?.species === 'marshmallow') p.squash = 1 + env * 0.1 * Math.sin(a.t * 5);
        break;
      case 'jump':
        p.hop = Math.abs(Math.sin(a.t * 9)) * (I.calm ? 6 : 16);
        p.squash = 1 - Math.sin(a.t * 18) * 0.05;
        p.expr = 'happy';
        break;
      case 'yawn':
        p.mouth = 'yawn';
        p.expr = 'sleepy';
        p.squash = 1 - env * 0.08;
        break;
      case 'stretch':
        p.squash = 1 - env * 0.12;
        p.mouth = k < 0.6 ? 'yawn' : undefined;
        p.expr = 'sleepy';
        break;
      case 'poop-look':
        if (a.arrived) {
          p.expr = 'confused';
          p.facing = this.L!.poops[0].x > this.x ? 1 : -1;
          p.look = p.facing;
        }
        break;
      case 'call':
        p.expr = I.call === 'cheeky' ? 'cheeky' : 'calling';
        p.facing = 1;
        p.look = 0;
        p.hop = Math.abs(Math.sin(a.t * 8)) * (I.calm ? 3 : 8);
        break;
      case 'sneeze':
        p.squash = a.t < 0.55 ? 1 - a.t * 0.15 : 1.1;
        p.expr = a.t < 0.55 ? 'bitter' : 'sick';
        break;
      case 'affection':
        if (a.arrived) {
          p.facing = 1;
          p.look = 0;
          p.blush = 1;
          p.expr = 'happy';
          p.tilt = Math.sin(a.t * 3) * 0.08;
        }
        break;
      case 'dance':
        p.hop = Math.abs(Math.sin(a.t * 6)) * (I.calm ? 4 : 10);
        p.tilt = Math.sin(a.t * 6) * 0.15;
        p.facing = Math.sin(a.t * 3) > 0 ? 1 : -1;
        p.expr = 'happy';
        break;
      case 'toy':
        if (a.arrived) {
          p.expr = 'happy';
          p.hop = Math.abs(Math.sin(a.t * 6)) * (I.calm ? 3 : 7);
          p.facing = a.toy && this.L!.toys.find((t) => t.id === a.toy)!.x > this.x ? 1 : -1;
        }
        break;
      case 'react':
        switch (a.reaction) {
          case 'eat':
          case 'love-food':
            p.expr = 'yum';
            p.mouth = 'chew';
            p.squash = 1 + Math.sin(a.t * 16) * 0.02;
            if (a.reaction === 'love-food' && k > 0.75) p.expr = 'love';
            break;
          case 'tummy':
            p.expr = 'sick';
            p.tilt = Math.sin(a.t * 8) * 0.08;
            break;
          case 'pet':
            p.expr = 'happy';
            p.blush = 1;
            p.squash = 1 + Math.sin(a.t * 10) * 0.04;
            break;
          case 'tickle':
            p.expr = 'happy';
            p.mouth = 'open';
            p.tilt = Math.sin(a.t * 25) * 0.12;
            p.blush = 1;
            break;
          case 'celebrate':
            p.expr = 'happy';
            p.hop = Math.abs(Math.sin(a.t * 7)) * (I.calm ? 6 : 16);
            break;
          case 'ball':
            p.expr = 'happy';
            break;
          case 'clean':
            p.expr = 'happy';
            p.tilt = Math.sin(a.t * 18) * 0.1 * env;
            break;
          case 'medicine':
          case 'medicine-more':
            p.expr = a.t < 1.1 ? 'bitter' : 'happy';
            break;
          case 'taught':
            p.tilt = a.t < 1.1 ? Math.sin(a.t * 12) * 0.1 : 0;
            p.expr = a.t < 1.1 ? 'normal' : 'happy';
            p.look = 0;
            break;
          case 'refuse':
            p.expr = 'cheeky';
            p.facing = (this.facing * -1) as 1 | -1;
            p.tilt = Math.sin(a.t * 14) * 0.1;
            break;
          case 'just-wanted-play':
            p.expr = 'confused';
            p.hop = Math.abs(Math.sin(a.t * 6)) * 5;
            break;
          default:
            p.expr = 'confused';
            p.tilt = Math.sin(a.t * 14) * 0.1 * env;
        }
        break;
    }
    if (I.asleep) {
      p.asleep = true;
      p.expr = 'asleep';
      p.squash = 1.06 + Math.sin(this.t * 1.4) * 0.025;
      p.hop = 0;
      p.walk = 0;
      p.tilt = 0;
      p.mouth = undefined;
      if (Math.abs(this.x - this.L!.bed.x) > 4) {
        p.asleep = false;
        p.expr = 'sleepy';
        p.walk = this.walkPhase;
        p.hop = Math.abs(Math.sin(this.walkPhase * Math.PI)) * (I.calm ? 1 : 2);
      }
    }
    return p;
  }

  draw() {
    const I = this.input;
    const L = this.L;
    if (!I || !L) return;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, L.W, L.H);
    const u = L.u;
    const grime = Math.max(0, 1 - I.needs.hygiene / 60);
    const roomState = { hour: I.hour, lightsOn: I.lightsOn, poops: I.poops, t: this.t, calm: I.calm, grime, toyOffset: this.toyJiggle, messy: I.messy };
    const tucked = this.tucked;
    const state = { ...roomState, tucked: tucked > 0.5 ? (tucked - 0.5) * 2 : 0 };
    // By day with the light on, the lighting never touches the pet, so it is part of the scenery.
    const plainLight = I.lightsOn && skyColors(I.hour).night <= 0.5;
    const key = `${Object.values(I.room).join()} ${I.lightsOn} ${I.hour.toFixed(1)} ${grime.toFixed(1)} ${tucked > 0.5} ${I.calm}`;
    this.backdrop.paint(c, L.W, L.H, this.dpr, this.t, key, (b) => {
      drawRoom(b, L, I.room, state, 'scenery');
      // The quilt goes over a sleeping pet, but behind one that is up and about.
      if (tucked <= 0.5) drawRoom(b, L, I.room, state, 'bed');
      if (plainLight) drawRoom(b, L, I.room, state, 'light');
    });
    drawRoom(c, L, I.room, state, 'things');
    const size = Math.min(L.H * 0.48, L.W * 0.42);

    if (I.egg && I.pet) {
      const crack = I.hatchIn < 20 ? 1 - I.hatchIn / 20 : 0;
      drawEgg(c, I.pet.species, I.pet.look, L.W / 2, L.ground, size * 0.75, this.t + this.eggWobble * 6, Math.max(crack, this.eggWobble * 0.3), I.calm);
      this.bounds = { x: L.W / 2, y: L.ground, w: size * 0.6, h: size * 0.8, headY: L.ground - size * 0.8 };
    } else if (I.passed) {
      // a soft glowing star resting on the bed
      const x = L.bed.x;
      const y = L.bed.y - 30 * u + Math.sin(this.t) * 4 * u;
      const g = c.createRadialGradient(x, y, 2, x, y, 40 * u);
      g.addColorStop(0, 'rgba(255,240,180,0.9)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, 40 * u, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFE27A';
      starPath(c, x, y, 12 * u, true);
    } else if (I.pet) {
      const pose = this.pose();
      const ease = tucked * tucked * (3 - 2 * tucked);
      const y = L.ground + (L.bed.y - 4 * u - L.ground) * ease - Math.sin(tucked * Math.PI) * 26 * u;
      // food / medicine held in front of the pet
      const a = this.act;
      this.bounds = drawPet(c, I.pet, pose, this.x, y, size);
      if (a.kind === 'react' && (a.reaction === 'eat' || a.reaction === 'love-food') && a.food) {
        const eaten = Math.min(1, a.t / (a.dur * 0.8));
        drawFood(c, a.food, this.bounds.x + this.facing * this.bounds.w * 0.32, y - 10 * u, 34 * u, eaten, this.t);
      }
      if (a.kind === 'react' && (a.reaction === 'medicine' || a.reaction === 'medicine-more') && a.t < 1.1) {
        drawMedicine(c, this.bounds.x + this.facing * this.bounds.w * 0.3, this.bounds.headY + this.bounds.h * 0.45, 34 * u);
      }
      if (this.ball) drawBall(c, this.ball.x, this.ball.y, 9 * u, this.ball.spin);
      if (a.kind === 'call' && I.call) this.drawBubble(I.call);
    }
    if (tucked > 0.5) drawRoom(c, L, I.room, state, 'bed');
    if (!plainLight) drawRoom(c, L, I.room, state, 'light');
    if (this.cleanSweep >= 0) {
      const x = this.cleanSweep * (L.W + 80) - 40;
      c.fillStyle = 'rgba(190,235,255,0.55)';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(x - i * 18 * u, L.ground + ((i * 37) % 50) * u * 0.6, (8 + (i % 3) * 3) * u, 0, Math.PI * 2);
        c.fill();
      }
    }
    for (const p of this.parts) this.drawParticle(p);
    if (this.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${this.flash * 0.8})`;
      c.fillRect(0, 0, L.W, L.H);
    }
  }

  private drawBubble(kind: CallKind) {
    const c = this.ctx;
    const u = this.L!.u;
    const b = this.bounds;
    const bw = 44 * u;
    const bx = Math.max(bw / 2 + 4, Math.min(this.L!.W - bw / 2 - 4, b.x + 26 * u));
    const by = Math.max(bw / 2 + 4, b.headY - 34 * u);
    c.fillStyle = '#FFFFFF';
    c.strokeStyle = '#5A4A5E';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx - bw / 2, by - bw / 2, bw, bw, 12 * u);
    c.moveTo(bx - 8 * u, by + bw / 2);
    c.lineTo(bx - 14 * u, by + bw / 2 + 10 * u);
    c.lineTo(bx + 2 * u, by + bw / 2);
    c.fill();
    c.stroke();
    switch (kind) {
      case 'hungry':
        drawFood(c, 'yum-bowl', bx, by + 2 * u, 34 * u);
        break;
      case 'sad':
        c.fillStyle = '#FF7AA8';
        heartPath(c, bx, by, 11 * u, true);
        break;
      case 'poop':
        drawPoop(c, bx, by + 12 * u, 26 * u, this.t, true);
        break;
      case 'sick':
        drawMedicineIcon(c, bx, by, 30 * u);
        break;
      case 'tired':
      case 'lights':
        c.fillStyle = '#6C63C9';
        c.font = `bold ${18 * u}px sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(kind === 'lights' ? '💡' : 'Zz', bx, by);
        break;
      case 'attention':
        drawBall(c, bx, by, 11 * u, this.t);
        break;
      case 'cheeky':
        c.fillStyle = '#FF8F3D';
        c.font = `bold ${22 * u}px sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('?!', bx, by);
        break;
    }
  }

  private drawParticle(p: Particle) {
    const c = this.ctx;
    const k = p.life / p.max;
    c.globalAlpha = Math.max(0, 1 - k);
    switch (p.kind) {
      case 'heart':
        c.fillStyle = p.color ?? '#FF7AA8';
        heartPath(c, p.x, p.y, p.size * 0.7, true);
        break;
      case 'sparkle':
        c.fillStyle = p.color ?? '#FFE27A';
        starPath(c, p.x, p.y, p.size * 0.7, true, 4, 0.35);
        break;
      case 'star':
        c.fillStyle = p.color ?? '#FFD34D';
        starPath(c, p.x, p.y, p.size * 0.7, true);
        break;
      case 'note':
        c.fillStyle = p.color ?? '#B78CFF';
        c.beginPath();
        c.ellipse(p.x, p.y, p.size * 0.35, p.size * 0.28, -0.4, 0, Math.PI * 2);
        c.fill();
        c.fillRect(p.x + p.size * 0.25, p.y - p.size, p.size * 0.14, p.size);
        break;
      case 'zzz':
        c.fillStyle = '#B9C6FF';
        c.font = `bold ${p.size * (1 + k * 0.6)}px sans-serif`;
        c.fillText('z', p.x, p.y);
        break;
      case 'bubble':
        c.strokeStyle = '#8EDBFF';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.beginPath();
        c.arc(p.x - p.size * 0.15, p.y - p.size * 0.15, p.size * 0.15, 0, Math.PI * 2);
        c.fill();
        break;
      case 'crumb':
        c.fillStyle = '#E8B070';
        c.fillRect(p.x, p.y, p.size, p.size);
        break;
      case 'seed':
        c.fillStyle = '#5A4632';
        c.beginPath();
        c.ellipse(p.x, p.y, p.size * 0.3, p.size * 0.5, k * 4, 0, Math.PI * 2);
        c.fill();
        break;
      case 'puff':
        c.fillStyle = 'rgba(230,240,255,0.8)';
        c.beginPath();
        c.arc(p.x, p.y, p.size * (0.5 + k), 0, Math.PI * 2);
        c.fill();
        break;
      case 'drop':
        c.fillStyle = '#7CC8FF';
        c.beginPath();
        c.ellipse(p.x, p.y, p.size * 0.2, p.size * 0.35, 0, 0, Math.PI * 2);
        c.fill();
        break;
    }
    c.globalAlpha = 1;
  }
}
