import { bob, boxesOverlap, circleHitsBox, lowerBound, type Box } from './collision';
import {
  FALL_LIMIT,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_FALL_SPEED,
  ORB_RADIUS,
  ORB_VELOCITY,
  PAD_VELOCITY,
  PLAYER_HEIGHT,
  SOLID_LEFT,
  SOLID_RIGHT,
  STAR_RADIUS,
  STEP,
  type Rules,
} from './constants';
import type { BobberObj, LevelDef, OrbObj, PadObj, PlatformObj, SpikeObj, StarObj } from './types';

export type DeathCause = 'spike' | 'crash' | 'fall' | 'bobber';

export type WorldEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'pad'; index: number; x: number; y: number }
  | { type: 'orb'; index: number; x: number; y: number }
  | { type: 'star'; index: number; x: number; y: number }
  | { type: 'checkpoint'; x: number }
  | { type: 'death'; cause: DeathCause }
  | { type: 'finish' };

/** A solid surface. Ground spans are tall solids whose top is y = 0. */
export interface Solid {
  x: number;
  w: number;
  /** Resting top surface. */
  top: number;
  height: number;
  /** Set for moving platforms. */
  mover?: PlatformObj;
  id: number;
}

/** Everything that changes during a run. Small and flat so it can be copied cheaply. */
export interface WorldState {
  time: number;
  y: number;
  vy: number;
  grounded: boolean;
  /** Seconds since Pip was last on the ground. */
  airTime: number;
  /** Seconds left on a remembered tap. */
  buffer: number;
  /** True after a ground jump until the next landing (stops double jumps from coyote time). */
  jumped: boolean;
  /** Solid id Pip is standing on, or -1. */
  standingOn: number;
  /** Bit i set when star i is collected. */
  stars: number;
  lastPad: number;
  lastOrb: number;
  dead: boolean;
  finished: boolean;
  checkpoint: CheckpointState | null;
  nextCheckpoint: number;
}

export interface CheckpointState {
  time: number;
  y: number;
  stars: number;
  index: number;
}

const DEADLY_FRACTION_OFFSET = 0.5;

/**
 * The simulation. Pure and deterministic: no DOM, no randomness, fixed time step.
 * The same code runs the real game, the level tests and the level solver.
 */
export class World {
  readonly level: LevelDef;
  readonly rules: Rules;
  readonly beatsPerSecond: number;
  readonly solids: Solid[];
  readonly spikes: SpikeObj[];
  readonly pads: PadObj[];
  readonly orbs: OrbObj[];
  readonly stars: StarObj[];
  readonly bobbers: BobberObj[];
  readonly checkpoints: number[];
  private readonly maxSolidWidth: number;
  private readonly solidById: Solid[] = [];
  state: WorldState;
  /** Events from the most recent step(s). The caller drains this. */
  readonly events: WorldEvent[] = [];
  private readonly box: Box = { left: 0, right: 0, bottom: 0, top: 0 };
  private readonly hazardBox: Box = { left: 0, right: 0, bottom: 0, top: 0 };
  private readonly tmp: Box = { left: 0, right: 0, bottom: 0, top: 0 };

  constructor(level: LevelDef, rules: Rules) {
    this.level = level;
    this.rules = rules;
    this.beatsPerSecond = level.bpm / 60;
    const byX = <T extends { x: number }>(a: T, b: T) => a.x - b.x;
    let id = 0;
    const solids: Solid[] = level.ground.map(([from, to]) => ({ x: from, w: to - from, top: 0, height: 60, id: id++ }));
    for (const o of level.objects) {
      if (o.type === 'block') solids.push({ x: o.x, w: o.w, top: o.y + o.h, height: o.h, id: id++ });
      else if (o.type === 'platform') solids.push({ x: o.x, w: o.w, top: o.y, height: 0.5, mover: o, id: id++ });
    }
    this.solids = solids.sort(byX);
    for (const solid of solids) this.solidById[solid.id] = solid;
    this.maxSolidWidth = solids.reduce((m, s) => Math.max(m, s.w), 1);
    const of = <K extends string>(type: K) =>
      level.objects.filter((o) => o.type === type).sort(byX) as Array<Extract<LevelDef['objects'][number], { type: K }>>;
    this.spikes = of('spike');
    this.pads = of('pad');
    this.orbs = of('orb');
    this.stars = of('star');
    this.bobbers = of('bobber');
    this.checkpoints = [...level.checkpoints].sort((a, b) => a - b);
    this.state = World.initialState();
  }

  static initialState(): WorldState {
    return {
      time: 0,
      y: 0,
      vy: 0,
      grounded: true,
      airTime: 0,
      buffer: 0,
      jumped: false,
      standingOn: -1,
      stars: 0,
      lastPad: -1,
      lastOrb: -1,
      dead: false,
      finished: false,
      checkpoint: null,
      nextCheckpoint: 0,
    };
  }

  get x(): number {
    return this.state.time * this.level.speed;
  }

  get beat(): number {
    return this.state.time * this.beatsPerSecond;
  }

  /** 0..1 progress through the level. */
  get progress(): number {
    return Math.max(0, Math.min(1, this.x / this.level.length));
  }

  reset(): void {
    this.state = World.initialState();
    this.events.length = 0;
  }

  /** Easy Mode: restart from the last checkpoint, keeping stars collected before it. */
  respawnAtCheckpoint(): boolean {
    const cp = this.state.checkpoint;
    if (!cp) {
      this.reset();
      return false;
    }
    this.state = {
      ...World.initialState(),
      time: cp.time,
      y: cp.y,
      stars: cp.stars,
      checkpoint: cp,
      nextCheckpoint: cp.index + 1,
    };
    this.events.length = 0;
    return true;
  }

  snapshot(): WorldState {
    return { ...this.state };
  }

  restore(s: WorldState): void {
    this.state = { ...s };
  }

  /** Top of a solid at a given beat. */
  solidTop(s: Solid, beat: number): number {
    return s.mover ? s.top + bob(beat, s.mover.amp, s.mover.period, s.mover.phase) : s.top;
  }

  bobberY(b: BobberObj, beat: number): number {
    return b.y + bob(beat, b.amp, b.period, b.phase);
  }

  /** True when a tap right now would do something (used by the solver to limit choices). */
  canAct(): boolean {
    const s = this.state;
    if (s.dead || s.finished) return false;
    if (s.grounded || (s.airTime < this.rules.coyote && !s.jumped)) return true;
    return this.touchingOrb() >= 0;
  }

  private touchingOrb(): number {
    const x = this.x;
    const s = this.state;
    this.setBox(this.box, x, s.y);
    const start = lowerBound(this.orbs, x - 2);
    for (let i = start; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (o.x > x + 3) break;
      if (i !== s.lastOrb && circleHitsBox(o.x, o.y, ORB_RADIUS, this.box)) return i;
    }
    return -1;
  }

  private setBox(b: Box, x: number, y: number) {
    b.left = x + SOLID_LEFT;
    b.right = x + SOLID_RIGHT;
    b.bottom = y;
    b.top = y + PLAYER_HEIGHT;
  }

  /**
   * Advance one fixed step.
   * @param pressed a new tap happened since the last step
   * @param held the screen / key is being held (keeps hopping on landing)
   */
  step(pressed: boolean, held: boolean): void {
    const s = this.state;
    if (s.dead || s.finished) return;
    const rules = this.rules;
    const dt = STEP;
    const prevBeat = this.beat;

    if (pressed) s.buffer = Math.max(rules.buffer, dt * 0.5);

    // ---- Jumping ---------------------------------------------------------
    const canGroundJump = s.grounded || (s.airTime < rules.coyote && !s.jumped);
    if (canGroundJump && (s.buffer > 0 || held)) {
      s.vy = JUMP_VELOCITY;
      s.grounded = false;
      s.jumped = true;
      s.buffer = 0;
      s.standingOn = -1;
      s.airTime = rules.coyote; // no second coyote jump
      this.events.push({ type: 'jump' });
    } else if (!s.grounded && s.buffer > 0) {
      const orb = this.touchingOrb();
      if (orb >= 0) {
        s.vy = ORB_VELOCITY;
        s.lastOrb = orb;
        s.buffer = 0;
        s.jumped = true;
        const o = this.orbs[orb];
        this.events.push({ type: 'orb', index: orb, x: o.x, y: o.y });
      }
    }

    // ---- Move ------------------------------------------------------------
    s.time += dt;
    const x = this.x;
    const beat = this.beat;
    s.vy = Math.max(s.vy - GRAVITY * dt, -MAX_FALL_SPEED);

    // Ride moving platforms.
    if (s.grounded && s.standingOn >= 0) {
      const p = this.solidById[s.standingOn];
      if (p?.mover) s.y += this.solidTop(p, beat) - this.solidTop(p, prevBeat);
    }
    const prevBottom = s.y;
    const prevTop = s.y + PLAYER_HEIGHT;
    const wasGrounded = s.grounded;
    s.y += s.vy * dt;
    s.grounded = false;

    // ---- Solids ----------------------------------------------------------
    const box = this.box;
    this.setBox(box, x, s.y);
    const start = lowerBound(this.solids, x - this.maxSolidWidth - 1);
    for (let i = start; i < this.solids.length; i++) {
      const solid = this.solids[i];
      if (solid.x > box.right) break;
      if (solid.x + solid.w <= box.left) continue;
      const top = this.solidTop(solid, beat);
      const bottom = top - solid.height;
      if (!(s.y < top && s.y + PLAYER_HEIGHT > bottom)) continue;
      const topBefore = this.solidTop(solid, prevBeat);
      const cameFromAbove = prevBottom >= Math.min(topBefore, top) - 0.02;
      if (s.vy <= 0 && (cameFromAbove || s.y >= top - rules.stepUp)) {
        s.y = top;
        if (!wasGrounded) this.events.push({ type: 'land', impact: -s.vy });
        s.vy = 0;
        s.grounded = true;
        s.jumped = false;
        s.airTime = 0;
        s.standingOn = solid.id;
        this.setBox(box, x, s.y);
      } else if (s.vy > 0 && s.y >= top - rules.stepUp) {
        // Rising past a ledge we will clear: let it go.
      } else if (s.vy > 0 && prevTop <= bottom + 0.05) {
        // Bumped a ceiling: a harmless bonk.
        s.y = bottom - PLAYER_HEIGHT;
        s.vy = 0;
        this.setBox(box, x, s.y);
      } else {
        return this.die('crash');
      }
    }
    if (!s.grounded) {
      s.airTime += dt;
      s.standingOn = -1;
    }
    if (s.buffer > 0) s.buffer -= dt;

    // ---- Hazards ---------------------------------------------------------
    const hb = this.hazardBox;
    const inset = rules.hazardInset;
    hb.left = x + inset;
    hb.right = x + 1 - inset;
    hb.bottom = s.y + inset;
    hb.top = s.y + 1 - inset;
    const t = this.tmp;
    for (let i = lowerBound(this.spikes, x - 2); i < this.spikes.length; i++) {
      const sp = this.spikes[i];
      if (sp.x > x + 2) break;
      const cx = sp.x + DEADLY_FRACTION_OFFSET;
      t.left = cx - rules.spikeHalfWidth;
      t.right = cx + rules.spikeHalfWidth;
      t.bottom = sp.y;
      t.top = sp.y + sp.h * rules.spikeHeight;
      if (boxesOverlap(hb, t)) return this.die('spike');
    }
    for (let i = lowerBound(this.bobbers, x - 4); i < this.bobbers.length; i++) {
      const b = this.bobbers[i];
      if (b.x > x + 4) break;
      if (circleHitsBox(b.x, this.bobberY(b, beat), b.r * rules.bobberScale, hb)) return this.die('bobber');
    }

    // ---- Pads ------------------------------------------------------------
    for (let i = lowerBound(this.pads, x - 2); i < this.pads.length; i++) {
      const p = this.pads[i];
      if (p.x > x + 2) break;
      if (i === s.lastPad || s.vy > 0.5) continue;
      t.left = p.x + 0.05;
      t.right = p.x + 0.95;
      t.bottom = p.y - 0.1;
      t.top = p.y + 0.4;
      if (boxesOverlap(box, t)) {
        s.vy = PAD_VELOCITY;
        s.grounded = false;
        s.jumped = true;
        s.airTime = rules.coyote;
        s.standingOn = -1;
        s.lastPad = i;
        this.events.push({ type: 'pad', index: i, x: p.x + 0.5, y: p.y });
      }
    }

    // ---- Stars -----------------------------------------------------------
    for (let i = lowerBound(this.stars, x - 2); i < this.stars.length; i++) {
      const st = this.stars[i];
      if (st.x > x + 2) break;
      if (s.stars & (1 << i)) continue;
      if (circleHitsBox(st.x, st.y, STAR_RADIUS, box)) {
        s.stars |= 1 << i;
        this.events.push({ type: 'star', index: i, x: st.x, y: st.y });
      }
    }

    // ---- Checkpoints (Easy Mode) ------------------------------------------
    if (rules.checkpoints && s.grounded && s.nextCheckpoint < this.checkpoints.length) {
      const cpx = this.checkpoints[s.nextCheckpoint];
      if (x >= cpx) {
        if (x < cpx + 8) {
          s.checkpoint = { time: s.time, y: s.y, stars: s.stars, index: s.nextCheckpoint };
          this.events.push({ type: 'checkpoint', x: cpx });
        }
        s.nextCheckpoint++;
      }
    }

    // ---- Falling and finishing --------------------------------------------
    if (s.y < FALL_LIMIT) return this.die('fall');
    if (x + 0.5 >= this.level.length) {
      s.finished = true;
      this.events.push({ type: 'finish' });
    }
  }

  private die(cause: DeathCause): void {
    this.state.dead = true;
    this.events.push({ type: 'death', cause });
  }
}
