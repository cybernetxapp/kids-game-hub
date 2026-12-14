import { ARENA_D } from '../data/arenas';
import { speciesById } from '../data/species';
import { mulberry32 } from './rng';

/**
 * Dung Ball Derby: a race with no fighting. Four bugs push dung balls along a long track. Rolling
 * over loose clumps makes your ball grow; a bigger ball scores more but rolls slower. Puddles wash
 * a little away, stones bump you, petals give you a push and mushrooms bounce you over things.
 *
 * Like the battle engine it runs in fixed steps of 1/60 s and knows nothing about the screen.
 */

export const DERBY_LENGTH = 210;
export const DERBY_STEP = 1 / 60;
export const START_R = 0.4;
export const MAX_R = 1.55;
export const PUSH_COOLDOWN = 4;

export type TrackItemType = 'clump' | 'stone' | 'puddle' | 'petal' | 'mushroom';

export interface TrackItem {
  id: number;
  type: TrackItemType;
  x: number;
  y: number;
  r: number;
}

export interface Racer {
  species: string;
  name: string;
  isPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Ball radius, world units. */
  r: number;
  /** Ball height when bounced. */
  z: number;
  vz: number;
  /** How far the ball has turned (drawing). */
  roll: number;
  walk: number;
  stunT: number;
  boostT: number;
  pushCd: number;
  /** Items this racer has already used. */
  used: Set<number>;
  /** Finishing time, or null while racing. */
  finish: number | null;
  /** Place over the line (1 = first). */
  order: number;
  speed: number;
  skill: number;
  aimY: number;
  thinkT: number;
}

export interface DerbyResult {
  racer: Racer;
  size: number;
  bonus: number;
  score: number;
}

export type DerbyEvent =
  | { type: 'clump'; racer: Racer; x: number; y: number }
  | { type: 'bump'; racer: Racer; x: number; y: number }
  | { type: 'boost'; racer: Racer }
  | { type: 'bounce'; racer: Racer }
  | { type: 'push'; racer: Racer }
  | { type: 'splash'; racer: Racer }
  | { type: 'go' }
  | { type: 'finish'; racer: Racer };

export interface DerbySetup {
  track: string;
  seed: number;
  player: string;
  rivals: { species: string; name: string }[];
  easy?: boolean;
  /** Tests: the computer steers the player too. */
  autoplay?: boolean;
}

export interface DerbyInput {
  mx: number;
  my: number;
  push: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Points for crossing the line first, second, third, fourth. */
const BONUS = [40, 25, 15, 5];
/** What the ball is worth: its width in centimetres. */
export const ballSize = (r: number) => Math.round(r * 40);

export class Derby {
  readonly racers: Racer[] = [];
  readonly items: TrackItem[] = [];
  readonly player: Racer;
  events: DerbyEvent[] = [];
  phase: 'ready' | 'race' | 'end' = 'ready';
  phaseT = 0;
  time = 0;
  private finished = 0;
  private playerDoneT = 0;
  private readonly rng: () => number;

  constructor(readonly setup: DerbySetup) {
    this.rng = mulberry32(setup.seed);
    const entrants = [{ species: setup.player, name: 'You' }, ...setup.rivals.slice(0, 3)];
    // the player starts in the middle so there's room on both sides
    const lanes = [2.4, 0.9, 3.9, 5.3];
    entrants.forEach((e, i) => {
      const sp = speciesById(e.species);
      const me = i === 0;
      this.racers.push({
        species: e.species,
        name: e.name,
        isPlayer: me,
        x: 2,
        y: lanes[i],
        vx: 0,
        vy: 0,
        r: START_R,
        z: 0,
        vz: 0,
        roll: 0,
        walk: 0,
        stunT: 0,
        boostT: 0,
        pushCd: 0,
        used: new Set(),
        finish: null,
        order: 0,
        // little differences only: every bug can win
        speed: me ? (sp.cls === 'scout' ? 1.02 : 1) * (setup.easy ? 1.06 : 1) : 0.95 + this.rng() * 0.07,
        skill: me ? 0.6 : (setup.easy ? 0.35 : 0.55) + this.rng() * 0.25,
        aimY: lanes[i],
        thinkT: this.rng() * 0.3,
      });
    });
    this.player = this.racers[0];
    this.layTrack();
  }

  private layTrack() {
    const r = this.rng;
    let id = 1;
    const put = (type: TrackItemType, x: number, y: number, rad: number) => this.items.push({ id: id++, type, x, y: clamp(y, 0.3, ARENA_D - 0.3), r: rad });
    let last = '';
    for (let x = 11; x < DERBY_LENGTH - 8; x += 5.2 + r() * 2) {
      const kinds = ['row', 'zig', 'stones', 'row', 'petal', 'puddle', 'zig', 'mushroom'];
      let k = kinds[Math.floor(r() * kinds.length)];
      if (k === last) k = k === 'row' ? 'zig' : 'row';
      last = k;
      const y = 0.8 + r() * (ARENA_D - 1.6);
      switch (k) {
        case 'row':
          for (let i = 0; i < 4; i++) put('clump', x + i * 0.95, y, 0.2);
          break;
        case 'zig':
          for (let i = 0; i < 4; i++) put('clump', x + i * 1.15, y + (i % 2 ? 0.8 : -0.8) * (y > 3 ? -1 : 1), 0.2);
          break;
        case 'stones': {
          // always leaves at least one clear way through, with a treat in it
          const gap = Math.floor(r() * 3);
          for (let i = 0; i < 3; i++) if (i !== gap) put('stone', x + 1, 1 + i * 2, 0.55);
          for (let i = 0; i < 3; i++) put('clump', x + 0.4 + i * 0.8, 1 + gap * 2, 0.2);
          break;
        }
        case 'petal':
          put('petal', x, y, 0.75);
          put('clump', x + 2.6, y + (r() - 0.5), 0.2);
          break;
        case 'puddle':
          put('puddle', x + 1, y, 1);
          put('clump', x + 1, y > 3 ? y - 2 : y + 2, 0.3);
          put('clump', x + 2, y > 3 ? y - 2 : y + 2, 0.3);
          break;
        case 'mushroom':
          put('mushroom', x, y, 0.6);
          put('stone', x + 2.2, y, 0.55);
          put('clump', x + 4.6, y, 0.3);
          break;
      }
    }
  }

  /** Where everyone is right now, the one in front first. */
  ranking(): Racer[] {
    return [...this.racers].sort((a, b) => (a.order || 9) - (b.order || 9) || b.x - a.x);
  }

  /** Final scores, best first (also works before everyone is home). */
  results(): DerbyResult[] {
    return this.ranking()
      .map((racer, i) => {
        const size = ballSize(racer.r);
        return { racer, size, bonus: BONUS[i], score: size + BONUS[i] };
      })
      .sort((a, b) => b.score - a.score || (a.racer.order || 9) - (b.racer.order || 9));
  }

  step(input: DerbyInput) {
    const dt = DERBY_STEP;
    this.phaseT += dt;
    if (this.phase === 'ready') {
      if (this.phaseT >= 3) {
        this.phase = 'race';
        this.phaseT = 0;
        this.events.push({ type: 'go' });
      }
      return;
    }
    this.time += dt;
    for (const c of this.racers) this.move(c, c.isPlayer && !this.setup.autoplay ? input : this.steer(c, dt), dt);
    if (this.phase === 'end') return;
    if (this.player.finish !== null) this.playerDoneT += dt;
    // a few seconds for the others to come home, then it's time for the scores
    if (this.racers.every((c) => c.finish !== null) || this.playerDoneT > 6) {
      for (const c of this.ranking()) if (!c.order) c.order = ++this.finished;
      this.phase = 'end';
      this.phaseT = 0;
    }
  }

  /** Simple computer steering: aim for clumps and petals, keep away from stones and puddles. */
  private steer(c: Racer, dt: number): DerbyInput {
    c.thinkT -= dt;
    if (c.thinkT <= 0) {
      c.thinkT = 0.22 + (1 - c.skill) * 0.4;
      let best = 0;
      let aim = c.aimY;
      for (let y = 0.5; y <= ARENA_D - 0.4; y += 0.5) {
        let s = -Math.abs(y - c.y) * 0.35 + (this.rng() - 0.5) * (1 - c.skill) * 3;
        for (const it of this.items) {
          const dx = it.x - c.x;
          if (dx < 0.5 || dx > 7 || c.used.has(it.id)) continue;
          const d = Math.abs(it.y - y);
          const near = 1.3 - dx / 9;
          if (it.type === 'clump' && d < 0.5 + c.r) s += near * (c.r < 1.2 ? 1 : 0.3);
          if (it.type === 'petal' && d < 0.8) s += near * 1.4;
          if (it.type === 'mushroom' && d < 0.6) s += near * 0.4;
          if (it.type === 'stone' && d < it.r + c.r + 0.2) s -= near * 3.4;
          if (it.type === 'puddle' && d < it.r + 0.2) s -= near * 1.6;
        }
        if (s > best || aim === c.aimY) {
          best = s;
          aim = y;
        }
      }
      c.aimY = aim;
    }
    const dy = c.aimY - c.y;
    return { mx: 0.4, my: Math.abs(dy) < 0.12 ? 0 : clamp(dy * 1.6, -1, 1), push: c.pushCd <= 0 && this.rng() < 0.01 };
  }

  private move(c: Racer, inp: DerbyInput, dt: number) {
    c.stunT = Math.max(0, c.stunT - dt);
    c.boostT = Math.max(0, c.boostT - dt);
    c.pushCd = Math.max(0, c.pushCd - dt);
    const done = c.finish !== null;
    if (inp.push && c.pushCd <= 0 && c.stunT <= 0 && !done) {
      c.pushCd = PUSH_COOLDOWN;
      c.boostT = Math.max(c.boostT, 0.9);
      this.events.push({ type: 'push', racer: c });
    }
    // the ball keeps rolling by itself; leaning forward or back changes the speed a little
    let top = 7.4 * c.speed * (1.1 - (c.r - START_R) * 0.26) * (0.94 + clamp(inp.mx, -1, 1) * 0.1);
    if (c.boostT > 0) top *= 1.45;
    if (!c.isPlayer && !done) top *= clamp(1 + (this.player.x - c.x) * 0.006, 0.94, 1.06); // keeps the pack together
    if (done) top = 2.5;
    const wet = c.z < 0.2 ? this.items.find((it) => it.type === 'puddle' && Math.hypot(it.x - c.x, (it.y - c.y) * 1.2) < it.r + 0.1) : undefined;
    if (wet) {
      top *= 0.6;
      c.r = Math.max(START_R, c.r - 0.14 * dt);
      if (!c.used.has(wet.id)) {
        c.used.add(wet.id);
        this.events.push({ type: 'splash', racer: c });
      }
    }
    if (c.stunT > 0) top = 0;
    c.vx += clamp(top - c.vx, -22 * dt, 11 * dt);
    c.vy += (clamp(inp.my, -1, 1) * (done ? 0 : 5) - c.vy) * Math.min(1, dt * 9);
    c.x += c.vx * dt;
    c.y = clamp(c.y + c.vy * dt, 0.35, ARENA_D - 0.35);
    c.walk += Math.hypot(c.vx, c.vy) * dt;
    c.roll += (c.vx * dt) / Math.max(0.2, c.r);
    if (c.z > 0 || c.vz > 0) {
      c.z += c.vz * dt;
      c.vz -= 16 * dt;
      if (c.z <= 0) {
        c.z = 0;
        c.vz = 0;
      }
    }
    if (done) return;
    // the ball rolls in front of the bug
    const bx = c.x + 0.5 + c.r;
    for (const it of this.items) {
      if (c.used.has(it.id) || it.type === 'puddle' || Math.abs(it.x - bx) > 2.5) continue;
      if (Math.hypot(it.x - bx, (it.y - c.y) * 1.1) > it.r + 0.25 + c.r * 0.4 || c.z > 0.9) continue;
      if (it.type === 'clump') {
        c.used.add(it.id);
        c.r = Math.min(MAX_R, c.r + it.r * 0.08);
        this.events.push({ type: 'clump', racer: c, x: it.x, y: it.y });
      } else if (it.type === 'petal') {
        c.used.add(it.id);
        c.boostT = 1.3;
        this.events.push({ type: 'boost', racer: c });
      } else if (it.type === 'mushroom') {
        c.used.add(it.id);
        c.vz = 7.5;
        this.events.push({ type: 'bounce', racer: c });
      } else {
        // a stone: stop, lose a few crumbs, then hop over it
        c.used.add(it.id);
        c.vx = -2.2;
        c.stunT = 0.4;
        c.boostT = 0;
        c.vz = 3;
        c.r = Math.max(START_R, c.r * 0.95);
        this.events.push({ type: 'bump', racer: c, x: it.x, y: it.y });
      }
    }
    if (c.x >= DERBY_LENGTH) {
      c.finish = this.time;
      c.order = ++this.finished;
      this.events.push({ type: 'finish', racer: c });
    }
  }
}
