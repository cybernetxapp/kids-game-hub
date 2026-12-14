import { PLAYER_R, type Sim } from './sim';
import type { Enemy } from './types';

/**
 * Creatures with one special trick each. Every trick shows itself first (a marked spot, a lit path,
 * a wobble or some sparkles), so a child can see it coming.
 *
 * `state` 0 is always the ordinary "coming to get you" state, so anything can be sent back to it.
 */

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hyp = Math.hypot;

/** Seconds a surprise egg sits before it hatches, and how long an owl's swoop and a bottle's loop take. */
export const EGG_TIME = 7;
export const SWOOP_TIME = 1.7;
export const FIZZ_TIME = 2.2;
export const LEAP_TIME = 0.72;
/** How wide the marked landing spot of a leaping frog is. */
export const LEAP_R = 36;

/** Tucked into its shell: hits bounce off, and powers look for somebody else. */
export const tucked = (e: Enemy) => e.state === 1 && !e.boss && e.def.ai === 'hide';
/** Twinkled away: not there at all for a moment. */
export const vanished = (e: Enemy) => e.state === 2 && !e.boss && e.def.ai === 'blink';
/** Can't bump you right now. */
export const harmless = (e: Enemy) => tucked(e) || (e.def.ai === 'blink' && e.state !== 0) || (e.def.ai === 'swoop' && e.state === 3);

/** How much candyfloss is left: 0 all of it, 1 some, 2 hardly any. */
export const fluffStage = (e: Enemy) => (e.hp > e.maxHp * 0.66 ? 0 : e.hp > e.maxHp * 0.33 ? 1 : 2);
const FLUFF = [
  { speed: 1, size: 1 },
  { speed: 1.4, size: 0.86 },
  { speed: 2, size: 0.7 },
] as const;

/** More warning on Easy, a little less on Challenge. */
const warn = (sim: Sim) => (sim.cfg.difficulty === 'easy' ? 1.35 : sim.cfg.difficulty === 'challenge' ? 0.88 : 1);

/** Forget the trick (used when a creature is moved back to the edge of the screen). */
export function calmDown(sim: Sim, e: Enemy): void {
  e.state = 0;
  e.z = 0;
  e.look = 0;
  e.lead = null;
  e.st = sim.rng.range(0.8, 2);
}

/** Sets vx, vy and the trick's own state. (nx, ny) points at the player, `d` away. Returns false for ordinary creatures. */
export function trick(sim: Sim, e: Enemy, nx: number, ny: number, d: number, dt: number): boolean {
  const p = sim.player;
  const sp = e.speed;
  const go = (k: number) => {
    e.vx = nx * sp * k;
    e.vy = ny * sp * k;
  };
  const stop = () => {
    e.vx = e.vy = 0;
  };
  e.st -= dt;
  switch (e.def.ai) {
    // ---- Leap Frog: little hops, then one huge leap onto a marked circle
    case 'leap': {
      if (e.state === 0) {
        if (d > 215) {
          const cyc = (e.t * 1.3 + e.phase) % 1;
          e.z = cyc < 0.5 ? Math.sin(cyc * TAU) * 12 : 0;
          if (cyc < 0.5) go(2);
          else stop();
        } else {
          e.z = 0;
          stop();
        }
        if (e.st <= 0 && d < 250 && sim.onScreen(e.x, e.y, -10)) {
          const reach = clamp(d + 15, 90, 215);
          e.state = 1;
          e.st = 0.75 * warn(sim);
          e.fire = e.st;
          e.z = 0;
          e.sx = e.x;
          e.sy = e.y;
          e.tx = e.x + nx * reach;
          e.ty = e.y + ny * reach;
          e.look = e.tx >= e.x ? 1 : -1;
        }
      } else if (e.state === 1) {
        stop();
        e.sx = e.x;
        e.sy = e.y;
        if (e.st <= 0) {
          e.state = 2;
          e.st = LEAP_TIME;
        }
      } else {
        stop();
        const k = clamp(1 - e.st / LEAP_TIME, 0, 1);
        e.x = e.sx + (e.tx - e.sx) * k;
        e.y = e.sy + (e.ty - e.sy) * k;
        e.z = Math.sin(k * Math.PI) * 62;
        if (e.st <= 0) {
          e.state = 0;
          e.z = 0;
          e.look = 0;
          e.st = sim.rng.range(1.8, 3.2);
          sim.emit('land', e.x, e.y, LEAP_R, 0, e.def.color);
          if (hyp(p.x - e.x, p.y - e.y) < LEAP_R + PLAYER_R * 0.4) sim.hurt(e.dmg, e.x, e.y);
        }
      }
      return true;
    }
    // ---- Peekaboo Stump: creeps closer, stands still like scenery, then pops up
    case 'peek': {
      if (e.state === 0) {
        // shuffling into place
        if (d < 190 + e.phase * 110 && sim.onScreen(e.x, e.y, -24)) {
          e.state = 1;
          e.st = 9;
          stop();
        } else go(1);
      } else if (e.state === 1) {
        stop();
        if (d < 118) {
          e.state = 2;
          e.st = 0.45 * warn(sim);
          sim.emit('peek', e.x, e.y - e.r);
        } else if (e.st <= 0) e.state = 0;
      } else if (e.state === 2) {
        // "boo!"
        stop();
        e.z = Math.max(0, Math.sin((1 - e.st / 0.45) * Math.PI)) * 12;
        if (e.st <= 0) {
          e.z = 0;
          e.state = 3;
          e.st = 3.4;
        }
      } else {
        go(1.6);
        if (e.st <= 0) {
          e.state = 1;
          e.st = 5;
        }
      }
      return true;
    }
    // ---- Snoozy Owl: one long swoop through where you are, then a nap
    case 'swoop': {
      if (e.state === 0) {
        e.z = 12;
        if (d > 250) go(1.15);
        else stop();
        if (e.st <= 0 && d < 300 && sim.onScreen(e.x, e.y, -10)) {
          // a curve that passes through the player's spot half way along
          const side = e.phase > 0.5 ? 1 : -1;
          const ex = p.x + nx * 170 - ny * side * 90;
          const ey = p.y + (ny * 170 + nx * side * 90) * 0.8;
          e.state = 1;
          e.st = 0.65 * warn(sim);
          e.sx = e.x;
          e.sy = e.y;
          e.tx = ex;
          e.ty = ey;
          e.cx = 2 * p.x - (e.x + ex) / 2;
          e.cy = 2 * p.y - (e.y + ey) / 2;
          e.look = ex >= e.x ? 1 : -1;
        }
      } else if (e.state === 1) {
        stop();
        e.x = e.sx;
        e.y = e.sy;
        e.z = 12 + Math.sin(e.st * 20) * 2;
        if (e.st <= 0) {
          e.state = 2;
          e.st = SWOOP_TIME;
        }
      } else if (e.state === 2) {
        stop();
        const k = clamp(1 - e.st / SWOOP_TIME, 0, 1);
        const q = 1 - k;
        e.x = q * q * e.sx + 2 * q * k * e.cx + k * k * e.tx;
        e.y = q * q * e.sy + 2 * q * k * e.cy + k * k * e.ty;
        e.z = 12 * (1 - clamp((k - 0.85) / 0.15, 0, 1));
        if (e.st <= 0) {
          e.state = 3;
          e.st = 3;
          e.z = 0;
        }
      } else {
        stop();
        e.z = 0;
        if (e.st <= 0) {
          e.state = 0;
          e.look = 0;
          e.st = sim.rng.range(1.2, 2.4);
        }
      }
      return true;
    }
    // ---- Gingerbread Gang: follow the leader, until there isn't one
    case 'march': {
      if (e.state === 1) {
        // eek!
        e.vx = Math.cos(e.ang) * sp * 1.7;
        e.vy = Math.sin(e.ang) * sp * 1.7;
        if (e.st <= 0) e.state = 0;
        return true;
      }
      const l = e.lead;
      if (!l) {
        const w = Math.sin(e.t * 1.6 + e.phase * 7) * 0.7;
        e.vx = (nx - ny * w) * sp;
        e.vy = (ny + nx * w) * sp;
        return true;
      }
      if (!l.alive || l.uid !== e.leadUid || (l.state === 1 && l.def.ai === 'march')) {
        e.lead = null;
        e.state = 1;
        e.st = sim.rng.range(1.6, 2.4);
        e.ang = Math.atan2(-ny, -nx) + sim.rng.range(-1, 1);
        return true;
      }
      const lx = l.x - e.x;
      const ly = l.y - e.y;
      const ld = hyp(lx, ly) || 1;
      if (ld > 420) e.lead = null;
      const k = ld > 60 ? 1.6 : ld > 27 ? 1.05 : 0.25;
      e.vx = (lx / ld) * sp * k;
      e.vy = (ly / ld) * sp * k;
      return true;
    }
    // ---- Candyfloss Sheep: every hit knocks fluff off, so it gets smaller and quicker
    case 'fluffy': {
      const s = fluffStage(e);
      if (s > e.reps) {
        e.reps = s;
        e.r = e.def.r * (e.elite ? 1.7 : 1) * FLUFF[s].size;
        sim.emit('fluff', e.x, e.y - e.r * 0.6, e.r);
      }
      const w = Math.sin(e.t * 2 + e.phase * 7) * 0.2;
      const k = FLUFF[e.reps].speed;
      e.vx = (nx - ny * w) * sp * k;
      e.vy = (ny + nx * w) * sp * k;
      return true;
    }
    // ---- Fizzy Pop: shakes, then whizzes round you in a loop
    case 'fizz': {
      if (e.state === 0) {
        go(1);
        if (e.st <= 0 && d < 205 && d > 70 && sim.onScreen(e.x, e.y, -10)) {
          e.state = 1;
          e.st = 0.9 * warn(sim);
        }
      } else if (e.state === 1) {
        stop();
        if (e.st <= 0) {
          e.state = 2;
          e.st = FIZZ_TIME;
          e.cx = p.x;
          e.cy = p.y;
          e.ang = Math.atan2(e.y - p.y, e.x - p.x);
          e.fire = d;
          e.look = e.phase > 0.5 ? 1 : -1;
          sim.emit('whizz', e.x, e.y);
        }
      } else if (e.state === 2) {
        stop();
        const q = fizzAt(e, 1 - e.st / FIZZ_TIME, SPOT);
        e.x = q.x;
        e.y = q.y;
        if (e.st <= 0) {
          e.state = 3;
          e.st = 1.3;
          e.look = 0;
        }
      } else {
        // all out of fizz
        stop();
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(2.4, 4);
        }
      }
      return true;
    }
    // ---- Hidey Hermit: ducks into its shell when hit (see Sim.hit), then peeps out again
    case 'hide': {
      if (e.state === 1) {
        stop();
        if (e.st <= 0) {
          e.state = 2;
          e.st = e.elite ? 3.2 : 2.2;
        }
        return true;
      }
      if (e.state === 2 && e.st <= 0) e.state = 0;
      const side = Math.sin(e.t * 1.5 + e.phase * 9) * 0.5;
      e.vx = (nx - ny * side) * sp;
      e.vy = (ny + nx * side) * sp;
      return true;
    }
    // ---- Inky Octopus: keeps away and squirts slippery puddles where you are going
    case 'ink': {
      if (e.state === 1) {
        stop();
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(3.2, 5);
          if (sim.onScreen(e.x, e.y, 10)) squirt(sim, e);
        }
        return true;
      }
      const want = d > 240 ? 1 : d < 165 ? -0.8 : 0;
      const side = e.phase > 0.5 ? 0.5 : -0.5;
      e.vx = (nx * want - ny * side) * sp;
      e.vy = (ny * want + nx * side) * sp;
      if (e.st <= 0 && d < 320) {
        e.state = 1;
        e.st = 0.6;
      }
      return true;
    }
    // ---- Bleep Bot: straight lines only, and it lights the path up before it goes
    case 'square': {
      if (e.state === 0) {
        stop();
        if (e.st <= 0) {
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const across = Math.abs(dx) > Math.abs(dy);
          e.ang = across ? (dx > 0 ? 0 : Math.PI) : dy > 0 ? Math.PI / 2 : -Math.PI / 2;
          e.fire = clamp((across ? Math.abs(dx) : Math.abs(dy)) + 24, 90, 260);
          e.sx = e.x;
          e.sy = e.y;
          e.state = 1;
          e.st = 0.6 * warn(sim);
          if (sim.onScreen(e.x, e.y)) sim.emit('beep', e.x, e.y - e.r);
        }
      } else if (e.state === 1) {
        stop();
        if (e.st <= 0) {
          e.state = 2;
          e.st = 2.6;
          e.sx = e.x;
          e.sy = e.y;
        }
      } else {
        e.vx = Math.cos(e.ang) * sp * 1.9;
        e.vy = Math.sin(e.ang) * sp * 1.9;
        if (e.st <= 0 || hyp(e.x - e.sx, e.y - e.sy) >= e.fire) {
          e.state = 0;
          e.st = 0.1;
        }
      }
      return true;
    }
    // ---- Blinky Star: twinkles out, sparkles show where it will be, twinkles in
    case 'blink': {
      if (e.state === 0) {
        go(1);
        if (e.st <= 0 && d < 330) {
          const a = Math.atan2(-ny, -nx) + sim.rng.range(0.9, 2.4) * (sim.rng.chance(0.5) ? 1 : -1);
          const r = sim.rng.range(115, 165);
          e.tx = p.x + Math.cos(a) * r;
          e.ty = p.y + Math.sin(a) * r * 0.85;
          e.state = 1;
          e.st = 0.35;
        }
      } else if (e.state === 1) {
        stop();
        if (e.st <= 0) {
          e.state = 2;
          e.st = 0.7 * warn(sim);
          e.x = e.tx;
          e.y = e.ty;
        }
      } else if (e.state === 2) {
        stop();
        if (e.st <= 0) {
          e.state = 3;
          e.st = 0.35;
        }
      } else {
        stop();
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(2.4, 3.8);
        }
      }
      return true;
    }
    // ---- Surprise Egg: rolls up, sits down, and hatches if nobody pops it
    case 'egg': {
      if (e.state === 0) {
        go(1.5);
        if (d < 165 + e.phase * 90 && sim.onScreen(e.x, e.y, -30)) {
          e.state = 1;
          e.st = EGG_TIME * (sim.cfg.difficulty === 'easy' ? 1.3 : 1);
          e.fire = e.st;
        }
      } else {
        stop();
        if (e.st <= 0) {
          e.alive = false;
          sim.emit('hatch', e.x, e.y - e.r * 0.5, e.r, 0, e.def.color);
          const { into, n } = e.def.hatch!;
          for (let i = 0; i < n; i++) {
            const a = e.phase * TAU + (i / n) * TAU;
            const c = sim.spawnEnemy(into, e.x + Math.cos(a) * 10, e.y + Math.sin(a) * 8, false);
            if (!c) break;
            c.kx = Math.cos(a) * 240;
            c.ky = Math.sin(a) * 200;
          }
        }
      }
      return true;
    }
    default:
      e.st += dt;
      return false;
  }
}

const SPOT = { x: 0, y: 0 };
/** Where a whizzing bottle is, `k` 0..1 of the way round its loop. The screen draws its trail with this too. */
export function fizzAt(e: Enemy, k: number, out: { x: number; y: number }): { x: number; y: number } {
  const r = e.fire + (Math.max(105, Math.min(150, e.fire)) - e.fire) * Math.min(1, k * 4);
  const a = e.ang + k * TAU * e.look;
  out.x = e.cx + Math.cos(a) * r;
  out.y = e.cy + Math.sin(a) * r;
  return out;
}

function squirt(sim: Sim, e: Enemy) {
  const z = sim.zones.spawn();
  if (!z) return;
  const p = sim.player;
  z.kind = 'ink';
  z.x = p.x + p.vx * 0.55 + sim.rng.range(-22, 22);
  z.y = p.y + p.vy * 0.55 + sim.rng.range(-16, 16);
  z.r = 42;
  z.ang = sim.rng.next() * TAU;
  z.len = 0;
  // still in the air until its age reaches 0
  z.age = -INK_AIR;
  z.life = 3.6;
  z.dmg = 0;
  z.color = '#5a3fa0';
  z.fromX = e.x;
  z.fromY = e.y - e.r;
  z.lob = true;
  sim.emit('squirt', e.x, e.y);
}
export const INK_AIR = 0.6;
