import type { FishDef } from '../data/fish';
import { WORLD_W, type ObstacleKind, type World } from '../data/zones';
import type { Loadout } from './loadout';
import { hash2, mulberry32, pick } from './rng';
import { pickSpecies } from './spawn';

/**
 * One fishing trip, as a plain simulation with no drawing or sound, so it can be tested
 * and stepped at a fixed rate. The ocean is generated in horizontal "bands" from a seed:
 * a band is created when it comes near the camera and forgotten when it is far away, and
 * coming back to it (while reeling up) recreates exactly the same fish and rocks.
 */

export const BAND = 2.4;
export const HOOK_R = 0.28;
/** Where the boat floats and the rod tip hangs, in world units. */
export const BOAT_X = 8.2;
export const ROD_TIP = { x: 11.2, y: -2.1 } as const;
export const HANG_Y = -0.7;

export type DiveMode = 'ready' | 'falling' | 'bottom' | 'hooking' | 'reeling' | 'landed';

export interface FishInst {
  uid: number;
  def: FishDef;
  x: number;
  y: number;
  baseY: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  t: number;
  vx: number;
  /** Seconds left of swimming away from the hook. */
  flee: number;
  /** Puffers puff up when the hook comes close (0..1). */
  inflate: number;
  /** For drawing a quick "noticed you" wiggle. */
  excite: number;
}

export interface Circle {
  dx: number;
  dy: number;
  r: number;
}

export interface ObstacleInst {
  uid: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  baseY: number;
  /** Solid parts. Empty for soft obstacles (kelp, currents). */
  circles: Circle[];
  /** Soft area (kelp, currents, vent bubbles): x/y offsets and size. */
  area: { dx: number; dy: number; w: number; h: number } | null;
  /** Current direction (+1 right, -1 left). */
  dir: number;
  seed: number;
  phase: number;
  /** Bump animation 0..1. */
  wobble: number;
}

export type TreasureKind = 'chest' | 'clam' | 'bottle' | 'map';

/** Something to pick up by steering the hook into it. */
export interface TreasureInst {
  uid: number;
  kind: TreasureKind;
  x: number;
  y: number;
  phase: number;
}

/** What was picked up on this dive. */
export interface Finds {
  /** Depth in metres of each chest opened. */
  chests: number[];
  pearls: number;
  bottles: number;
  maps: number;
}

/** How far a clam is open, 0..1. It opens and closes slowly, and stays open most of the time. */
export const clamOpen = (time: number, phase: number) => Math.max(0, Math.min(1, 0.75 + Math.sin(time * 1.1 + phase)));

export type DiveEvent =
  | { type: 'splash' }
  | { type: 'zone'; index: number }
  | { type: 'bump'; x: number; y: number; ice: boolean }
  | { type: 'shield'; x: number; y: number }
  | { type: 'rustle' }
  | { type: 'target'; fish: FishInst | null; tooBig: boolean }
  | { type: 'bottom' }
  | { type: 'hooked'; fish: FishInst }
  | { type: 'landed'; fish: FishInst | null }
  | { type: 'treasure'; kind: TreasureKind; x: number; y: number }
  | { type: 'sonar' };

export interface SteerInput {
  /** -1..1 from buttons or keys. */
  steer: number;
  /** World x the player is dragging towards, or null. */
  dragX: number | null;
}

interface Band {
  fish: FishInst[];
  obstacles: ObstacleInst[];
  treasures: TreasureInst[];
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class Dive {
  readonly seed: number;
  loadout: Loadout;
  mode: DiveMode = 'ready';
  hook: { x: number; y: number; vx: number; vy: number } = { x: ROD_TIP.x, y: HANG_Y, vx: 0, vy: 0 };
  /** Deepest point reached this dive (world units). */
  maxY = 0;
  /** Deepest zone index reached this dive. */
  maxZone = 0;
  time = 0;
  target: FishInst | null = null;
  targetTooBig = false;
  hooked: FishInst | null = null;
  readonly world: World;
  readonly finds: Finds = { chests: [], pearls: 0, bottles: 0, maps: 0 };
  /** Depth band hiding this dive's map piece, or -1. */
  private readonly mapBand: number;
  shieldLeft: number;
  sonarLeft: number;
  /** Seconds the sonar picture stays up. */
  sonarT = 0;
  /** Seconds left of the bubble-shield "ghost" after it pops. */
  ghostT = 0;
  /** Seconds of slow sinking after a bump. */
  slowT = 0;
  inKelp = false;
  inCurrent = 0;
  inVent = false;
  modeT = 0;
  reelDur = 1;
  private reelFrom = { x: 0, y: 0 };
  private bumpCool = 0;
  /** Seconds without getting any deeper, and bumps in that time. */
  private stallT = 0;
  private stallBumps = 0;
  private rustleCool = 0;
  private readonly bands = new Map<number, Band>();
  private readonly takenUids = new Set<number>();
  readonly events: DiveEvent[] = [];
  /** Range of world y the camera can see; bands around it stay alive. */
  viewTop = -6;
  viewBottom = 10;

  constructor(loadout: Loadout, seed: number) {
    this.loadout = loadout;
    this.seed = seed >>> 0;
    this.world = loadout.world;
    const rng = mulberry32(hash2(this.seed, 0x3a9));
    this.mapBand = rng() < loadout.mapChance ? Math.max(3, Math.floor(((0.35 + rng() * 0.55) * loadout.maxDepthU) / BAND)) : -1;
    this.shieldLeft = loadout.shieldHits;
    this.sonarLeft = loadout.sonarUses;
    this.updateBands();
  }

  get depthM(): number {
    return this.world.unitsToMetres(Math.max(0, this.hook.y));
  }

  get maxDepthM(): number {
    return this.world.unitsToMetres(this.maxY);
  }

  get zoneIndex(): number {
    return this.world.zoneIndexAtUnits(Math.max(0, this.hook.y));
  }

  get active(): boolean {
    return this.mode === 'falling' || this.mode === 'bottom';
  }

  /** All fish and obstacles currently alive (near the camera). */
  *allFish(): Iterable<FishInst> {
    for (const b of this.bands.values()) yield* b.fish;
  }

  *allObstacles(): Iterable<ObstacleInst> {
    for (const b of this.bands.values()) yield* b.obstacles;
  }

  *allTreasures(): Iterable<TreasureInst> {
    for (const b of this.bands.values()) yield* b.treasures;
  }

  // ---- Player actions --------------------------------------------------------------------

  drop(): boolean {
    if (this.mode !== 'ready') return false;
    this.mode = 'falling';
    this.modeT = 0;
    this.hook.vy = 1.5;
    return true;
  }

  /** Hook the fish in range. Returns false if there isn't one (or it's too big). */
  strike(): boolean {
    if (!this.active || !this.target || this.targetTooBig) return false;
    const fish = this.target;
    this.takenUids.add(fish.uid);
    for (const b of this.bands.values()) {
      const i = b.fish.indexOf(fish);
      if (i >= 0) b.fish.splice(i, 1);
    }
    this.hooked = fish;
    this.setTarget(null, false);
    this.mode = 'hooking';
    this.modeT = 0;
    this.events.push({ type: 'hooked', fish });
    return true;
  }

  /** Bring the line back up (with whatever is on it). */
  reelIn(): boolean {
    if (!this.active) return false;
    this.setTarget(null, false);
    this.startReel();
    return true;
  }

  useSonar(): boolean {
    if (!this.active || this.sonarLeft <= 0) return false;
    this.sonarLeft--;
    this.sonarT = 6;
    this.events.push({ type: 'sonar' });
    return true;
  }

  private startReel() {
    this.mode = 'reeling';
    this.modeT = 0;
    this.reelFrom = { x: this.hook.x, y: this.hook.y };
    const y = Math.max(0, this.hook.y);
    this.reelDur = (1.3 + 0.95 * Math.log2(1 + y / 8)) / this.loadout.reel;
  }

  // ---- Simulation ----------------------------------------------------------------------------

  step(dt: number, input: SteerInput): void {
    this.time += dt;
    this.modeT += dt;
    this.sonarT = Math.max(0, this.sonarT - dt);
    this.ghostT = Math.max(0, this.ghostT - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.bumpCool = Math.max(0, this.bumpCool - dt);
    this.rustleCool = Math.max(0, this.rustleCool - dt);

    switch (this.mode) {
      case 'ready':
        this.hook.x = ROD_TIP.x + Math.sin(this.time * 1.3) * 0.05;
        this.hook.y = HANG_Y + Math.sin(this.time * 2.1) * 0.04;
        break;
      case 'falling':
      case 'bottom':
        this.moveHook(dt, input);
        break;
      case 'hooking':
        if (this.modeT >= 0.55) this.startReel();
        break;
      case 'reeling': {
        const t = clamp(this.modeT / this.reelDur, 0, 1);
        const e = easeInOut(t);
        this.hook.y = this.reelFrom.y + (HANG_Y - this.reelFrom.y) * e;
        this.hook.x = this.reelFrom.x + (ROD_TIP.x - this.reelFrom.x) * e * e;
        if (t >= 1) {
          this.mode = 'landed';
          this.modeT = 0;
          this.events.push({ type: 'landed', fish: this.hooked });
        }
        break;
      }
      case 'landed':
        break;
    }

    if (this.hooked) {
      const f = this.hooked;
      f.t += dt;
      f.x = this.hook.x;
      f.y = this.hook.y + f.def.length * 0.42;
    }

    this.updateBands();
    this.updateFish(dt);
    if (this.active) {
      this.findTarget();
      this.collectTreasure(dt);
    }
  }

  private moveHook(dt: number, input: SteerInput) {
    const L = this.loadout;
    const h = this.hook;

    // Steering.
    const desired = input.dragX !== null ? clamp((input.dragX - h.x) * 3.2, -L.steerSpeed, L.steerSpeed) : clamp(input.steer, -1, 1) * L.steerSpeed;
    h.vx += (desired - h.vx) * Math.min(1, L.steerAccel * dt);

    // Soft areas.
    this.inKelp = false;
    this.inCurrent = 0;
    this.inVent = false;
    for (const o of this.allObstacles()) {
      if (!o.area) continue;
      const ax = o.x + o.area.dx;
      const ay = o.y + o.area.dy;
      if (h.x < ax || h.x > ax + o.area.w || h.y < ay || h.y > ay + o.area.h) continue;
      if (o.kind === 'kelp') this.inKelp = true;
      else if (o.kind === 'current') this.inCurrent = o.dir;
      else if (o.kind === 'vent') this.inVent = true;
    }
    if (this.inCurrent) h.vx += this.inCurrent * 5.5 * dt;
    if (this.inKelp) {
      h.vx *= 1 - Math.min(1, 2 * dt);
      if (this.rustleCool <= 0) {
        this.events.push({ type: 'rustle' });
        this.rustleCool = 0.9;
      }
    }

    // Sinking.
    if (this.mode === 'falling') {
      let target = L.descent;
      if (this.slowT > 0) target *= 0.2;
      if (this.inKelp) target *= 0.55;
      if (this.inVent) target *= 0.5;
      if (this.target && !this.targetTooBig) target *= L.nearSlow;
      if (h.y < 0) target = Math.max(target, 4); // dropping through the air
      h.vy += (target - h.vy) * Math.min(1, (h.y < 0 ? 6 : 3.5) * dt);
    } else {
      h.vy = 0;
    }

    const wasAbove = h.y < 0;
    h.x = clamp(h.x + h.vx * dt, 0.6, WORLD_W - 0.6);
    h.y += h.vy * dt;
    if (wasAbove && h.y >= 0) this.events.push({ type: 'splash' });

    // Stop just short of the next zone's edge, so the end of a line never counts as a new zone.
    const limit = Math.min(L.maxDepthU - 0.05, this.world.bottomU - 0.6);
    if (this.mode === 'falling' && h.y >= limit) {
      h.y = limit;
      h.vy = 0;
      this.mode = 'bottom';
      this.modeT = 0;
      this.events.push({ type: 'bottom' });
    }

    this.collide();
    // A bump must never push the hook past the end of the line.
    if (h.y > limit) h.y = limit;

    // Never let the hook sit on an obstacle for long: after a few seconds it slips past.
    if (h.y > this.maxY + 0.002 || this.mode !== 'falling') {
      this.stallT = 0;
      this.stallBumps = 0;
    } else {
      this.stallT += dt;
      if (this.stallT > 2.4 && this.stallBumps >= 2) {
        this.ghostT = 1.3;
        this.slowT = 0;
        this.stallT = 0;
        this.stallBumps = 0;
      }
    }

    if (h.y > this.maxY) this.maxY = h.y;
    const z = this.zoneIndex;
    if (h.y > 0 && z > this.maxZone) {
      this.maxZone = z;
      this.events.push({ type: 'zone', index: z });
    }
  }

  private collide() {
    const h = this.hook;
    for (const o of this.allObstacles()) {
      for (const c of o.circles) {
        const cx = o.x + c.dx;
        const cy = o.y + c.dy;
        const dx = h.x - cx;
        const dy = h.y - cy;
        const rr = c.r + HOOK_R;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        if (this.ghostT > 0) continue;
        if (this.shieldLeft > 0) {
          this.shieldLeft--;
          this.ghostT = 1.1;
          this.events.push({ type: 'shield', x: h.x, y: h.y });
          o.wobble = 1;
          continue;
        }
        // Gently push the hook out and to the side, and slow the sinking for a moment.
        const d = Math.sqrt(d2);
        let nx = d > 1e-4 ? dx / d : h.x < WORLD_W / 2 ? 1 : -1;
        let ny = d > 1e-4 ? dy / d : 0;
        // Landing on top of something: tilt the push sideways so the hook slides off instead of resting.
        if (ny < -0.6) {
          // A column is a row of bumps: always slide towards its nearer end, never into a dip.
          const side = o.kind === 'column' ? (h.x >= o.x ? 1 : -1) : nx >= 0 ? 1 : -1;
          nx = o.kind === 'column' ? side * Math.max(0.6, Math.abs(nx) + 0.3) : nx + side * 0.6;
          const n = Math.hypot(nx, ny);
          nx /= n;
          ny /= n;
        }
        h.x = clamp(cx + nx * rr * 1.01, 0.6, WORLD_W - 0.6);
        h.y = cy + ny * rr * 1.01;
        const ox = h.x - cx;
        if (ox * ox + (h.y - cy) ** 2 < rr * rr) {
          // Pinned against the side of the ocean: step out vertically instead.
          h.y = cy + (ny >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, rr * rr - ox * ox)) * 1.01;
        }
        if (this.bumpCool <= 0) {
          // Ice is slippery: the hook skids off sideways and hardly slows down.
          const ice = o.kind === 'iceberg';
          h.vx = Math.sign(nx || 1) * (ice ? 6.5 : 5);
          if (!ice) h.vy = Math.min(h.vy, 0.3);
          this.slowT = ice ? 0.15 : 0.7;
          this.bumpCool = 0.6;
          this.stallBumps++;
          o.wobble = 1;
          this.events.push({ type: 'bump', x: h.x, y: h.y, ice });
        }
      }
    }
  }

  private collectTreasure(dt: number) {
    const reach = this.loadout.easy ? 1.35 : 1.05;
    for (const b of this.bands.values()) {
      for (let i = b.treasures.length - 1; i >= 0; i--) {
        const q = b.treasures[i];
        if (q.kind === 'map') {
          // Map pieces are kind: they drift to a hook that comes anywhere near.
          const dx = this.hook.x - q.x;
          const dy = this.hook.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < 6 && d > 0.01) {
            q.x += (dx / d) * 2.6 * dt;
            q.y += (dy / d) * 1.4 * dt;
          }
        }
        if (Math.hypot(q.x - this.hook.x, q.y - this.hook.y) > reach) continue;
        if (q.kind === 'clam' && clamOpen(this.time, q.phase) < 0.35) continue;
        b.treasures.splice(i, 1);
        this.takenUids.add(q.uid);
        if (q.kind === 'chest') this.finds.chests.push(Math.round(this.world.unitsToMetres(q.y)));
        else if (q.kind === 'clam') this.finds.pearls++;
        else if (q.kind === 'bottle') this.finds.bottles++;
        else this.finds.maps++;
        this.events.push({ type: 'treasure', kind: q.kind, x: q.x, y: q.y });
      }
    }
  }

  private findTarget() {
    const h = this.hook;
    const R = this.loadout.catchRadius;
    let best: FishInst | null = null;
    let bestD = Infinity;
    let bestOk: FishInst | null = null;
    let bestOkD = Infinity;
    for (const f of this.allFish()) {
      const d = Math.hypot(f.x - h.x, f.y - h.y) - f.def.length * 0.36;
      if (d > R) continue;
      if (d < bestD) {
        best = f;
        bestD = d;
      }
      if (f.def.size <= this.loadout.maxFishSize && d < bestOkD) {
        bestOk = f;
        bestOkD = d;
      }
    }
    const chosen = bestOk ?? best;
    const tooBig = !!chosen && chosen.def.size > this.loadout.maxFishSize;
    // Keep the current target while it is still in range, so the prompt doesn't flicker.
    if (this.target && this.target !== chosen && chosen) {
      const cur = this.target;
      const dc = Math.hypot(cur.x - h.x, cur.y - h.y) - cur.def.length * 0.36;
      if (dc <= R * 1.1 && (cur.def.size <= this.loadout.maxFishSize || tooBig)) return;
    }
    this.setTarget(chosen, tooBig);
  }

  private setTarget(fish: FishInst | null, tooBig: boolean) {
    if (fish === this.target && tooBig === this.targetTooBig) return;
    this.target = fish;
    this.targetTooBig = tooBig;
    if (fish) fish.excite = 1;
    this.events.push({ type: 'target', fish, tooBig });
  }

  private updateFish(dt: number) {
    const h = this.hook;
    const L = this.loadout;
    const active = this.active;
    for (const f of this.allFish()) {
      f.t += dt;
      f.excite = Math.max(0, f.excite - dt * 1.5);
      const dx = f.x - h.x;
      const dy = f.y - h.y;
      const dist = Math.hypot(dx, dy);

      if (f.def.shy && !L.easy && active && dist < 2.4 && f.flee <= 0 && f !== this.target) {
        f.flee = 1.1;
        f.dir = dx >= 0 ? 1 : -1;
      }
      f.flee = Math.max(0, f.flee - dt);
      if (f.def.art.form === 'puffer') {
        const want = active && dist < 2.2 ? 1 : 0;
        f.inflate += (want - f.inflate) * Math.min(1, dt * (want ? 6 : 1.2));
      }

      const t = f.t + f.phase;
      const s = f.speed;
      let vx = f.dir * s;
      let wob = 0;
      switch (f.def.behaviour) {
        case 'cruise':
        case 'wiggle':
          wob = Math.sin(t * 1.3) * 0.2;
          break;
        case 'school':
          wob = Math.sin(t * 1.6) * 0.14;
          break;
        case 'dart': {
          const burst = Math.pow(Math.max(0, Math.sin(t * 1.7)), 6);
          vx = f.dir * s * (0.3 + 2.4 * burst);
          wob = Math.sin(t * 0.9) * 0.18;
          break;
        }
        case 'bob':
          vx = f.dir * s * 0.6;
          wob = Math.sin(t * 1.6) * 0.45;
          break;
        case 'glide':
          wob = Math.sin(t * 0.7) * 0.55;
          break;
        case 'pulse':
          vx = f.dir * s * 0.5;
          wob = Math.sin(t * 2.4) * 0.45 + Math.sin(t * 0.5) * 0.3;
          break;
        case 'jet': {
          const j = Math.pow(Math.max(0, Math.sin(t * 2.1)), 8);
          vx = f.dir * s * (0.2 + 3.2 * j);
          wob = Math.sin(t * 0.8) * 0.25;
          break;
        }
        case 'drift':
          vx = f.dir * s * 0.5;
          wob = Math.sin(t * 0.9) * 0.16;
          break;
      }
      if (f.flee > 0) vx = f.dir * Math.max(Math.abs(vx), s * 2);
      if (f === this.target && !this.targetTooBig) vx *= L.easy ? 0.25 : 0.45; // pauses to look at the bait
      // Curious fish: when the bait is close they slow down and drift towards it, so there is
      // always a chance to hook them. Magnet hooks (and Easy Mode) make them much more curious.
      const curiosity = (L.magnet ? L.catchRadius * 2.6 : 2.6) * (L.easy ? 1.35 : 1) * (this.mode === 'bottom' ? 1.5 : 1);
      if (active && dist < curiosity && f.flee <= 0 && !(f.def.shy && !L.easy && !L.magnet)) {
        const pull = L.magnet ? 0.9 : this.mode === 'bottom' ? 0.7 : 0.45;
        f.baseY += clamp(-dy, -1, 1) * pull * dt;
        vx = vx * 0.55 + clamp(-dx, -1, 1) * pull;
        if (Math.abs(vx) > 0.25 && Math.sign(vx) !== f.dir) f.dir = vx > 0 ? 1 : -1;
      }
      f.vx = vx;
      f.x += vx * dt;
      f.y = f.baseY + wob;
      if (f.x > WORLD_W + 3) f.x = -3;
      else if (f.x < -3) f.x = WORLD_W + 3;
    }
    for (const o of this.allObstacles()) {
      o.wobble = Math.max(0, o.wobble - dt * 2.5);
      if (o.kind === 'jelly') o.y = o.baseY + Math.sin(this.time * 0.8 + o.phase) * 0.6;
    }
  }

  // ---- Bands -----------------------------------------------------------------------------------

  private updateBands() {
    const top = Math.min(this.viewTop, this.hook.y - 6) - 3;
    const bottom = Math.max(this.viewBottom, this.hook.y + 8) + 4;
    const b0 = Math.max(1, Math.floor(top / BAND));
    const b1 = Math.min(Math.ceil(this.world.bottomU / BAND), Math.floor(bottom / BAND));
    for (const key of this.bands.keys()) if (key < b0 - 3 || key > b1 + 3) this.bands.delete(key);
    for (let b = b0; b <= b1; b++) if (!this.bands.has(b)) this.bands.set(b, this.makeBand(b));
  }

  private makeBand(b: number): Band {
    const rng = mulberry32(hash2(this.seed, b));
    const y0 = b * BAND;
    const fish: FishInst[] = [];
    const obstacles: ObstacleInst[] = [];
    if (y0 >= this.world.bottomU) return { fish, obstacles, treasures: [] };
    const zone = this.world.zones[this.world.zoneIndexAtUnits(y0 + BAND / 2)];
    const L = this.loadout;
    let uidN = 0;
    const uid = () => b * 64 + uidN++;

    const count = Math.max(1, Math.floor(zone.fishDensity + (L.easy ? 0.15 : 0) + rng()));
    for (let i = 0; i < count; i++) {
      const y = Math.min(this.world.bottomU - 0.8, y0 + 0.3 + rng() * (BAND - 0.6));
      const def = pickSpecies(this.world.unitsToMetres(y), rng, L.bait, this.world.id, L.clue);
      const n = def.school ? def.school[0] + Math.floor(rng() * (def.school[1] - def.school[0] + 1)) : 1;
      const x = rng() * WORLD_W;
      const dir: 1 | -1 = rng() < 0.5 ? 1 : -1;
      const speed = def.speed * (0.85 + rng() * 0.3);
      const phase = rng() * 10;
      for (let k = 0; k < n; k++) {
        const id = uid();
        const fy = y + (k === 0 ? 0 : (rng() - 0.5) * 0.9);
        const f: FishInst = {
          uid: id,
          def,
          x: x - dir * k * def.length * 1.1,
          y: fy,
          baseY: fy,
          dir,
          speed,
          phase: phase + k * 0.4,
          t: 0,
          vx: 0,
          flee: 0,
          inflate: 0,
          excite: 0,
        };
        if (!this.takenUids.has(id)) fish.push(f);
      }
    }

    // Obstacles: at most one per band and never wider than half the ocean, so there is always a way down.
    if (b >= 2 && rng() < zone.obstacleChance * L.obstacleMult) {
      const kind = pick(rng, zone.obstacles);
      const o = this.makeObstacle(kind, uid(), y0 + BAND * 0.5, rng);
      if (o) obstacles.push(o);
    }
    return { fish, obstacles, treasures: this.makeTreasures(b, y0, obstacles) };
  }

  /** Treasure has its own random stream, so it never changes which fish appear. */
  private makeTreasures(b: number, y0: number, obstacles: readonly ObstacleInst[]): TreasureInst[] {
    const L = this.loadout;
    const y = y0 + BAND * 0.5;
    if (b < 2 || y > L.maxDepthU - 0.2) return [];
    const rng = mulberry32(hash2(this.seed ^ 0x5eed, b));
    // About 1.5 finds on a short line, rising to 5 or so on the longest.
    const chance = 0.11 * Math.pow(14 / Math.max(14, L.maxDepthU / BAND), 0.55);
    const roll = rng();
    let kind: TreasureKind | null = null;
    if (b === this.mapBand) kind = 'map';
    else if (roll < chance * 0.4) kind = 'chest';
    else if (roll < chance * 0.8) kind = 'clam';
    else if (roll < chance) kind = 'bottle';
    const uid = b * 64 + 63;
    if (!kind || this.takenUids.has(uid)) return [];
    // Keep clear of anything solid in the same band.
    let x = 0;
    for (let i = 0; i < 8; i++) {
      const tryX = 2.2 + rng() * (WORLD_W - 4.4);
      x = tryX;
      if (!obstacles.some((o) => o.circles.some((c) => Math.abs(o.x + c.dx - tryX) < c.r + 1.3))) break;
    }
    return [{ uid, kind, x, y, phase: rng() * 6 }];
  }

  private makeObstacle(kind: ObstacleKind, uid: number, y: number, rng: () => number): ObstacleInst | null {
    const base = { uid, kind, y, baseY: y, dir: rng() < 0.5 ? 1 : -1, seed: Math.floor(rng() * 1e9), phase: rng() * 6, wobble: 0, area: null, circles: [] as Circle[] };
    // Keep the top of the dive (just below the boat) clear.
    if (y < 4) return null;
    switch (kind) {
      case 'rock': {
        const r = 0.8 + rng() * 0.7;
        const x = 2.9 + rng() * (WORLD_W - 6.3);
        return { ...base, x, circles: [{ dx: 0, dy: 0, r }, { dx: r * 0.9, dy: r * 0.3, r: r * 0.6 }] };
      }
      case 'iceberg': {
        // One smooth lump of ice. Slippery: see collide().
        const r = 0.9 + rng() * 0.55;
        return { ...base, x: 2.9 + rng() * (WORLD_W - 5.8), circles: [{ dx: 0, dy: 0, r }] };
      }
      case 'column': {
        // A fallen column lying on a slope.
        const x = 3.2 + rng() * (WORLD_W - 6.4);
        return { ...base, x, circles: [-0.85, -0.425, 0, 0.425, 0.85].map((dx) => ({ dx, dy: dx * 0.22 * base.dir, r: 0.5 })) };
      }
      case 'coral':
      case 'crystal': {
        const r = 0.7 + rng() * 0.5;
        return { ...base, x: 2.4 + rng() * (WORLD_W - 4.8), circles: [{ dx: 0, dy: 0, r }] };
      }
      case 'debris':
        return { ...base, x: 2 + rng() * (WORLD_W - 4), circles: [{ dx: 0, dy: 0, r: 0.55 + rng() * 0.25 }] };
      case 'jelly':
        return { ...base, x: 2 + rng() * (WORLD_W - 4), circles: [{ dx: 0, dy: 0, r: 0.55 }] };
      case 'arch': {
        // Two rocky pillars with a wide, friendly gap to thread through.
        const gap = 3.2;
        const x = 4.4 + rng() * (WORLD_W - 8.8);
        return { ...base, x, circles: [{ dx: -gap / 2 - 0.7, dy: 0, r: 0.9 }, { dx: gap / 2 + 0.7, dy: 0, r: 0.9 }] };
      }
      case 'vent': {
        const x = 2 + rng() * (WORLD_W - 4);
        return { ...base, x, circles: [{ dx: 0, dy: 0.4, r: 0.65 }], area: { dx: -0.6, dy: -3.4, w: 1.2, h: 3.4 } };
      }
      case 'kelp': {
        const x = 1 + rng() * (WORLD_W - 4);
        return { ...base, x, area: { dx: 0, dy: -2.2, w: 1.8, h: 4.4 } };
      }
      case 'current': {
        const x = 1 + rng() * (WORLD_W - 9);
        return { ...base, x, area: { dx: 0, dy: -1, w: 8, h: 2 } };
      }
    }
  }
}
