import { PERK_VALUES } from '../data/perks';
import { inRiver } from '../data/worlds';
import { PLAYER_R, type Sim } from './sim';
import { calmDown, harmless, trick } from './tricks';
import type { Enemy } from './types';

/** How the mischievous creatures and the bosses behave. */

const TAU = Math.PI * 2;

export function updateEnemies(sim: Sim, dt: number): void {
  const list = sim.enemies.items;
  const p = sim.player;
  const river = sim.world.feature.kind === 'river';
  const frozen = sim.freeze > 0;
  const breeze = sim.perks.includes('breeze') ? PERK_VALUES.breeze : 1;
  const farX = sim.halfW + 260;
  const farY = sim.halfH + 260;
  const n = sim.enemies.count;
  for (let i = 0; i < n; i++) {
    const e = list[i];
    if (!e.alive) continue;
    if (e.flash > 0) e.flash -= dt;
    if (e.flyCd > 0) e.flyCd -= dt;
    if (e.bubbled > 0) e.bubbled -= dt;
    if (e.rollCd > 0) e.rollCd -= dt;
    if (e.dance > 0) e.dance -= dt;
    if (e.slowT > 0) e.slowT -= dt;

    if (e.boss) {
      e.t += dt;
      updateBoss(sim, e, (frozen ? dt * 0.5 : dt) * breeze);
      if (dist(e.x, e.y, p.x, p.y) < e.r * 0.86 + PLAYER_R && e.z < 30) sim.hurt(e.dmg, e.x, e.y);
      continue;
    }

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;

    if (e.stun > 0) {
      e.stun -= dt;
      e.vx = e.vy = 0;
    } else if (!frozen) {
      e.t += dt;
      if (!trick(sim, e, dx / d, dy / d, d, dt)) think(sim, e, dx / d, dy / d, d, dt);
      if (!e.alive) continue;
    } else e.vx = e.vy = 0;

    let slow = breeze * (e.slowT > 0 ? e.slowK : 1);
    if (river && inRiver(e.x, e.y)) slow *= 0.45;
    const cap = 620;
    if (e.kx > cap) e.kx = cap;
    else if (e.kx < -cap) e.kx = -cap;
    if (e.ky > cap) e.ky = cap;
    else if (e.ky < -cap) e.ky = -cap;
    e.x += (e.vx * slow + e.kx) * dt;
    e.y += (e.vy * slow + e.ky) * dt;
    const fade = Math.max(0, 1 - dt * 7);
    e.kx *= fade;
    e.ky *= fade;

    // Don't stand on top of each other. Half the crowd each step is plenty.
    if (((i + sim.tick) & 1) === 0) {
      const h = sim.query(e.x, e.y, e.r * 0.55);
      for (let j = 0; j < h.n; j++) {
        const o = h.items[j];
        if (o === e) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const want = (e.r + o.r) * 0.82;
        const od = Math.hypot(ox, oy);
        if (od >= want) continue;
        const k = od > 0.01 ? ((want - od) / od) * 0.22 : 0;
        e.x += od > 0.01 ? ox * k : (e.phase - 0.5) * 2;
        e.y += od > 0.01 ? oy * k : (e.phase - 0.4) * 2;
      }
    }

    if (d < e.r * 0.8 + PLAYER_R && !frozen && e.stun <= 0 && e.z < 22 && !harmless(e)) sim.hurt(e.dmg, e.x, e.y);

    // Left far behind? Pop up again on the other side, so running away never empties the world.
    if (Math.abs(dx) > farX || Math.abs(dy) > farY) {
      const s = sim.director.edge(TMP);
      e.x = s.x;
      e.y = s.y;
      e.kx = e.ky = 0;
      if (e.def.trick) calmDown(sim, e);
    }
  }
}

const TMP = { x: 0, y: 0 };
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/** Sets vx, vy (and z for hoppers). (nx, ny) points at the player, `d` away. */
function think(sim: Sim, e: Enemy, nx: number, ny: number, d: number, dt: number) {
  const sp = e.speed;
  switch (e.def.ai) {
    case 'hop': {
      const cyc = (e.t * 1.25 + e.phase) % 1;
      if (cyc < 0.58) {
        const k = cyc / 0.58;
        e.z = Math.sin(k * Math.PI) * 13;
        e.vx = (nx * sp) / 0.58;
        e.vy = (ny * sp) / 0.58;
      } else {
        e.z = 0;
        e.vx = e.vy = 0;
      }
      return;
    }
    case 'wander': {
      const a = Math.atan2(ny, nx) + Math.sin(e.t * 1.9 + e.phase * 9) * 1.25 + Math.sin(e.t * 0.7 + e.phase * 4) * 0.5;
      e.vx = Math.cos(a) * sp;
      e.vy = Math.sin(a) * sp;
      return;
    }
    case 'shoot': {
      e.st -= dt;
      if (e.state === 1) {
        // winding up
        e.vx = e.vy = 0;
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(2.6, 4);
          if (sim.onScreen(e.x, e.y, -10)) foeShot(sim, e.x, e.y - 8, Math.atan2(ny, nx), 128, e.dmg, 7, e.def.color);
        }
        return;
      }
      const want = d > 250 ? 1 : d < 170 ? -0.8 : 0;
      const side = e.phase > 0.5 ? 0.6 : -0.6;
      e.vx = (nx * want - ny * side) * sp;
      e.vy = (ny * want + nx * side) * sp;
      if (e.st <= 0 && d < 330) {
        e.state = 1;
        e.st = 0.55;
      }
      return;
    }
    case 'circle': {
      e.st -= dt;
      const side = e.phase > 0.5 ? 1 : -1;
      if (e.state === 1) {
        // dart in
        e.vx = Math.cos(e.ang) * sp * 1.35;
        e.vy = Math.sin(e.ang) * sp * 1.35;
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(2.2, 4);
        }
        return;
      }
      const R = 165;
      if (d > R * 1.5) {
        e.vx = nx * sp;
        e.vy = ny * sp;
      } else {
        const pull = (d - R) / R;
        e.vx = (-ny * side + nx * pull * 1.6) * sp * 0.9;
        e.vy = (nx * side + ny * pull * 1.6) * sp * 0.9;
        if (e.st <= 0) {
          e.state = 1;
          e.st = 0.95;
          e.ang = Math.atan2(ny, nx);
        }
      }
      return;
    }
    case 'charge': {
      e.st -= dt;
      if (e.state === 0) {
        e.vx = nx * sp;
        e.vy = ny * sp;
        if (d < 235 && e.st <= 0) {
          e.state = 1;
          e.st = 0.75;
        }
      } else if (e.state === 1) {
        e.vx = e.vy = 0;
        e.ang = Math.atan2(ny, nx);
        if (e.st <= 0) {
          e.state = 2;
          e.st = 1.05;
        }
      } else if (e.state === 2) {
        e.vx = Math.cos(e.ang) * 330;
        e.vy = Math.sin(e.ang) * 330;
        if (e.st <= 0) {
          e.state = 0;
          e.st = sim.rng.range(1.2, 2.2);
        }
      }
      return;
    }
    default: {
      // Runners weave a little, so a crowd looks alive instead of marching in a line.
      const w = Math.sin(e.t * 2.2 + e.phase * 7) * 0.28;
      e.vx = (nx - ny * w) * sp;
      e.vy = (ny + nx * w) * sp;
      if (e.def.trail) {
        e.st -= dt;
        if (e.st <= 0) {
          e.st = 0.75;
          const z = sim.zones.spawn();
          if (z) {
            z.kind = 'goo';
            z.x = e.x;
            z.y = e.y + e.r * 0.4;
            z.r = e.r * 0.9;
            z.age = 0;
            z.life = 4.5;
            z.dmg = 0;
            z.color = e.def.color;
            z.lob = false;
          }
        }
      }
    }
  }
}

export function foeShot(sim: Sim, x: number, y: number, a: number, speed: number, dmg: number, r: number, color: string, life = 5): void {
  const s = sim.foeShots.spawn();
  if (!s) return;
  s.x = x;
  s.y = y;
  s.vx = Math.cos(a) * speed * sim.diff.enemySpeed;
  s.vy = Math.sin(a) * speed * sim.diff.enemySpeed;
  s.r = r;
  s.dmg = dmg;
  s.age = 0;
  s.life = life;
  s.color = color;
  sim.emit('foeShot', x, y);
}

export function updateFoeShots(sim: Sim, dt: number): void {
  const p = sim.player;
  for (let i = sim.foeShots.count - 1; i >= 0; i--) {
    const s = sim.foeShots.items[i];
    s.age += dt;
    const k = sim.freeze > 0 ? 0.25 : 1;
    s.x += s.vx * dt * k;
    s.y += s.vy * dt * k;
    if (dist(s.x, s.y, p.x, p.y) < s.r + PLAYER_R * 0.75) {
      const { dmg, x, y } = s;
      sim.foeShots.kill(i);
      sim.hurt(dmg, x, y);
      // a second chance sweeps every ball away
      if (i > sim.foeShots.count) i = sim.foeShots.count;
    } else if (s.age > s.life) sim.foeShots.kill(i);
  }
}

export function updateZones(sim: Sim, dt: number): void {
  const p = sim.player;
  for (let i = sim.zones.count - 1; i >= 0; i--) {
    const z = sim.zones.items[i];
    z.age += dt;
    if (z.kind === 'goo' || z.kind === 'ink') {
      if (z.age < 0) continue;
      if (dist(z.x, z.y, p.x, p.y) < z.r + 8) p.slow = 0.15;
      if (z.age > z.life) sim.zones.kill(i);
      continue;
    }
    if (z.age < z.life) continue;
    if (z.kind === 'slam') {
      sim.emit('land', z.x, z.y, z.r, 0, z.color);
      if (dist(z.x, z.y, p.x, p.y) < z.r + PLAYER_R * 0.4) sim.hurt(z.dmg, z.x, z.y);
    }
    sim.zones.kill(i);
  }
}

function slam(sim: Sim, x: number, y: number, r: number, delay: number, dmg: number, color: string, from?: Enemy) {
  const z = sim.zones.spawn();
  if (!z) return;
  z.kind = 'slam';
  z.x = x;
  z.y = y;
  z.r = r;
  z.age = 0;
  z.life = delay;
  z.dmg = dmg;
  z.color = color;
  z.lob = !!from;
  z.fromX = from?.x ?? x;
  z.fromY = from ? from.y - from.r : y;
}

function lane(sim: Sim, e: Enemy, len: number, delay: number) {
  const z = sim.zones.spawn();
  if (!z) return;
  z.kind = 'lane';
  z.x = e.x;
  z.y = e.y;
  z.ang = e.ang;
  z.len = len;
  z.r = e.r * 0.85;
  z.age = 0;
  z.life = delay;
  z.dmg = 0;
  z.color = e.boss!.color;
  z.lob = false;
}

// ---- Bosses ----------------------------------------------------------------------------------------
// state 0: strolling, 1: winding up (with a warning on the ground), 2: doing the move

function updateBoss(sim: Sim, e: Enemy, dt: number) {
  const p = sim.player;
  const b = e.boss!;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const angry = e.hp < e.maxHp * 0.4;
  e.st -= dt;

  // never lose the player
  if (d > sim.halfW * 1.5 && e.state === 0) {
    const s = sim.director.edge(TMP);
    e.x = s.x;
    e.y = s.y;
  }

  if (e.state === 0) {
    const sp = e.speed * (angry ? 1.3 : 1) * (d > 340 ? 2 : 1);
    e.vx = (dx / d) * sp;
    e.vy = (dy / d) * sp;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.z = Math.abs(Math.sin(e.t * 4)) * 5;
    if (e.st <= 0 && d < 420) {
      e.move = b.moves[e.moveI % b.moves.length];
      e.moveI++;
      e.state = 1;
      begin(sim, e, d);
      sim.emit('bossMove', e.x, e.y, 0, 0, e.move);
    }
    return;
  }

  if (e.state === 1) {
    e.vx = e.vy = 0;
    e.z = 0;
    if (e.st <= 0) {
      e.state = 2;
      act(sim, e, angry);
    }
    return;
  }

  // doing it
  const rest = () => {
    e.state = 0;
    e.z = 0;
    e.move = null;
    e.st = angry ? 1.1 : 1.8;
  };
  switch (e.move) {
    case 'leap': {
      const T = 0.65;
      const k = Math.min(1, 1 - e.st / T);
      e.x = e.sx + (e.tx - e.sx) * k;
      e.y = e.sy + (e.ty - e.sy) * k;
      e.z = Math.sin(k * Math.PI) * 170;
      if (e.st <= 0) {
        e.z = 0;
        sim.emit('bossMove', e.x, e.y, e.r * 1.6, 1, 'thud');
        if (b.id === 'giantslime' || b.id === 'gummygoliath') helpers(sim, e, 3);
        if (--e.reps > 0) {
          e.state = 1;
          begin(sim, e, d);
        } else rest();
      }
      break;
    }
    case 'dash':
    case 'roll': {
      const sp = e.move === 'dash' ? 560 : 400;
      e.vx = Math.cos(e.ang) * sp;
      e.vy = Math.sin(e.ang) * sp;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.move === 'roll') {
        // bounce off the edges of the screen
        if (Math.abs(e.x - p.x) > sim.halfW - e.r && Math.sign(e.vx) === Math.sign(e.x - p.x)) {
          e.ang = Math.PI - e.ang;
          sim.emit('bossMove', e.x, e.y, 30, 1, 'thud');
        }
        if (Math.abs(e.y - p.y) > sim.halfH - e.r * 0.7 && Math.sign(e.vy) === Math.sign(e.y - p.y)) {
          e.ang = -e.ang;
          sim.emit('bossMove', e.x, e.y, 30, 1, 'thud');
        }
        e.fire -= dt;
        if (e.fire <= 0) {
          e.fire = 0.5;
          foeShot(sim, e.x, e.y, sim.rng.next() * TAU, 90, e.dmg * 0.5, 9, b.color, 4);
        }
      }
      if (e.st <= 0) {
        if (--e.reps > 0) {
          e.state = 1;
          begin(sim, e, d);
        } else rest();
      }
      break;
    }
    case 'spiral': {
      e.fire -= dt;
      e.ang += dt * 1.5;
      if (e.fire <= 0) {
        e.fire = 0.17;
        const arms = angry ? 4 : 3;
        for (let i = 0; i < arms; i++) foeShot(sim, e.x, e.y - 10, e.ang + (i / arms) * TAU, 118, e.dmg * 0.55, 9, b.color, 4.5);
      }
      if (e.st <= 0) rest();
      break;
    }
    case 'rings': {
      e.fire -= dt;
      if (e.fire <= 0 && e.reps > 0) {
        e.reps--;
        e.fire = 0.85;
        ring(sim, e);
      }
      if (e.st <= 0) rest();
      break;
    }
    default:
      if (e.st <= 0) rest();
  }
}

/** Wind-up: show exactly where it's going to happen. */
function begin(sim: Sim, e: Enemy, d: number) {
  const p = sim.player;
  const b = e.boss!;
  const ease = sim.cfg.difficulty === 'easy' ? 1.3 : sim.cfg.difficulty === 'challenge' ? 0.88 : 1;
  e.vx = e.vy = 0;
  switch (e.move) {
    case 'leap':
      if (e.reps <= 0) e.reps = 1 + (e.hp < e.maxHp * 0.5 ? 1 : 0);
      e.sx = e.x;
      e.sy = e.y;
      e.tx = p.x + p.vx * 0.3;
      e.ty = p.y + p.vy * 0.3;
      e.st = 0.75 * ease;
      slam(sim, e.tx, e.ty, e.r * 1.45, e.st + 0.65, e.dmg, b.color);
      break;
    case 'dash':
      if (e.reps <= 0) e.reps = 3;
      e.ang = Math.atan2(p.y - e.y, p.x - e.x);
      e.st = 0.7 * ease;
      lane(sim, e, Math.max(380, d + 160), e.st);
      break;
    case 'roll':
      if (e.reps <= 0) e.reps = 1;
      e.ang = Math.atan2(p.y - e.y, p.x - e.x);
      e.st = 1 * ease;
      lane(sim, e, 700, e.st);
      break;
    case 'minions':
      e.st = 0.6;
      break;
    case 'lob': {
      e.st = 0.5;
      break;
    }
    default:
      e.st = 0.8 * ease;
  }
}

function act(sim: Sim, e: Enemy, angry: boolean) {
  const p = sim.player;
  const b = e.boss!;
  switch (e.move) {
    case 'leap':
      e.st = 0.65;
      break;
    case 'dash':
      e.st = 0.75;
      break;
    case 'roll':
      e.st = angry ? 3.4 : 2.6;
      e.fire = 0.3;
      break;
    case 'minions':
      helpers(sim, e, angry ? 9 : 6);
      e.st = 0.6;
      break;
    case 'lob': {
      const n = angry ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = sim.rng.next() * TAU;
        const r = i === 0 ? 0 : sim.rng.range(70, 210);
        slam(sim, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.8, 46, 1.15 + i * 0.14, e.dmg * 0.8, b.color, e);
      }
      e.st = 1.4;
      break;
    }
    case 'spiral':
      e.st = angry ? 3.2 : 2.4;
      e.ang = sim.rng.next() * TAU;
      e.fire = 0;
      break;
    case 'rings':
      e.reps = angry ? 3 : 2;
      e.st = e.reps * 0.85 + 0.3;
      e.fire = 0;
      break;
    default:
      e.st = 0.5;
  }
}

/** A ring of slow balls with two big gaps to slip through. */
function ring(sim: Sim, e: Enemy) {
  const n = 18;
  const gap = sim.rng.int(n);
  for (let i = 0; i < n; i++) {
    const k = (i - gap + n) % (n / 2);
    if (k < 3) continue;
    foeShot(sim, e.x, e.y - 10, (i / n) * TAU, 105, e.dmg * 0.6, 10, e.boss!.color, 5);
  }
}

function helpers(sim: Sim, e: Enemy, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const m = sim.spawnEnemy(e.boss!.minion, e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, false);
    if (!m) break;
    m.kx = Math.cos(a) * 260;
    m.ky = Math.sin(a) * 260;
  }
}
