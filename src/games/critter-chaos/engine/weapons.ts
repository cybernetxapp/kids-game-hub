import type { Sim } from './sim';
import type { Enemy, Friend, Shot, Weapon } from './types';

/** How every ability behaves. Numbers come from data/abilities.ts through `weapon.s`. */

const TAU = Math.PI * 2;

export function updateWeapons(sim: Sim, dt: number): void {
  for (const w of sim.weapons) {
    w.t += dt;
    w.cd -= dt;
    RUN[w.id](sim, w, dt);
  }
}

type Run = (sim: Sim, w: Weapon, dt: number) => void;

const RUN: Record<Weapon['id'], Run> = {
  // Throws a quick handful, one after another, at the closest creatures.
  acorn(sim, w, dt) {
    const p = sim.player;
    if (w.cd <= 0) {
      const aim = sim.nearest(p.x, p.y, 460, 1);
      if (!aim.length) return;
      w.cd = w.s.cd;
      w.queue = w.s.count;
      w.queueT = 0;
      w.ang += 0.37;
    }
    if (w.queue <= 0) return;
    w.queueT -= dt;
    while (w.queue > 0 && w.queueT <= 0) {
      const i = w.s.count - w.queue;
      w.queue--;
      w.queueT += w.evolved ? 0.018 : 0.07;
      let a: number;
      if (w.evolved) a = w.ang + (i / w.s.count) * TAU;
      else {
        const list = sim.nearest(p.x, p.y, 460, w.s.count);
        if (list.length) {
          const e = list[i % list.length];
          const lead = Math.hypot(e.x - p.x, e.y - p.y) / w.s.speed;
          a = Math.atan2(e.y + e.vy * lead - p.y, e.x + e.vx * lead - p.x) + (i >= list.length ? (sim.rng.next() - 0.5) * 0.4 : 0);
        } else a = Math.atan2(p.dirY, p.dirX) + (sim.rng.next() - 0.5) * 0.5;
      }
      const s = sim.shoot('acorn', 'acorn', w.evolved, p.x, p.y - 6, Math.cos(a) * w.s.speed, Math.sin(a) * w.s.speed, w.s.area, w.s.dmg, w.s.dur);
      if (!s) break;
      s.pierce = w.s.pierce;
      s.bounce = w.s.bounce;
      s.spin = 14;
    }
    p.castT = 0.16;
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'acorn');
  },

  leaf(sim, w, dt) {
    const p = sim.player;
    w.ang += dt * (w.evolved ? 5.2 : 3.6);
    if (w.cd <= 0) {
      w.cd = w.s.cd;
      const h = sim.query(p.x, p.y, w.s.area);
      for (let i = 0; i < h.n; i++) {
        const e = h.items[i];
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
        sim.hit(e, w.s.dmg, ((e.x - p.x) / d) * 55, ((e.y - p.y) / d) * 55, 'leaf');
      }
      if (h.n) sim.emit('throw', p.x, p.y, 0, 0, 'leaf');
    }
    if (!w.evolved) return;
    // Mega Cyclone: three tornadoes sweep round, dragging creatures along.
    w.tick -= dt;
    const bite = w.tick <= 0;
    if (bite) w.tick = 0.22;
    for (let i = 0; i < 3; i++) {
      const c = cyclone(sim, w, i, TMP);
      const r = w.s.area * 0.56;
      const h = sim.query(c.x, c.y, r);
      for (let j = 0; j < h.n; j++) {
        const e = h.items[j];
        if (!e.boss && !e.elite) {
          e.kx += (c.x - e.x) * dt * 9 * e.def.push;
          e.ky += (c.y - e.y) * dt * 9 * e.def.push;
        }
        if (bite) sim.hit(e, w.s.dmg * 1.05, 0, 0, 'leaf');
      }
    }
  },

  rainbow(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    if (!sim.nearest(p.x, p.y, w.s.area + 30, 1).length) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const s = sim.shoot('wave', 'rainbow', w.evolved, p.x, p.y, 0, 0, 0, w.s.dmg, 0.42 + w.s.area / 900);
      if (!s) break;
      s.area = w.s.area;
      s.age = -i * 0.24;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'rainbow');
    p.castT = 0.25;
  },

  fairy(sim, w, dt) {
    const p = sim.player;
    while (w.friends.length < w.s.count) w.friends.push({ x: p.x, y: p.y, ang: 0, cd: w.friends.length * 0.13 });
    for (let i = 0; i < w.s.count; i++) {
      const f = w.friends[i];
      const a = w.t * 0.9 + (i / w.s.count) * TAU;
      const rr = w.evolved ? 74 + (i % 2) * 22 : 52;
      const tx = p.x + Math.cos(a) * rr;
      const ty = p.y - 26 + Math.sin(a) * rr * 0.55 + Math.sin(w.t * 4 + i) * 5;
      const k = Math.min(1, dt * 7);
      f.x += (tx - f.x) * k;
      f.y += (ty - f.y) * k;
      f.cd -= dt;
      if (f.cd > 0) continue;
      const list = sim.nearest(f.x, f.y, 330, 4);
      if (!list.length) {
        f.cd = 0.1;
        continue;
      }
      f.cd = w.s.cd * (0.92 + sim.rng.next() * 0.16);
      const e = list[sim.rng.int(list.length)];
      const ang = Math.atan2(e.y - f.y, e.x - f.x);
      f.ang = ang;
      const s = sim.shoot('bolt', 'fairy', w.evolved, f.x, f.y, Math.cos(ang) * w.s.speed, Math.sin(ang) * w.s.speed, 9, w.s.dmg, w.s.dur);
      if (s) s.area = w.s.area;
      sim.emit('throw', f.x, f.y, w.evolved ? 1 : 0, 0, 'fairy');
    }
  },

  bubble(sim, w, dt) {
    const p = sim.player;
    // grow back
    if (p.shield < p.shieldMax) {
      w.queueT += dt;
      if (w.queueT >= w.s.dur) {
        w.queueT = 0;
        p.shield++;
        sim.emit('shieldUp', p.x, p.y, w.s.area);
      }
    } else w.queueT = 0;
    // the bubble itself bumps creatures away
    w.tick -= dt;
    if (p.shield > 0 && w.tick <= 0) {
      w.tick = 0.4;
      const h = sim.query(p.x, p.y, w.s.area * 0.8);
      for (let i = 0; i < h.n; i++) {
        const e = h.items[i];
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
        const push = w.evolved ? 210 : 120;
        sim.hit(e, w.s.dmg * 0.45, ((e.x - p.x) / d) * push, ((e.y - p.y) / d) * push, 'bubble');
      }
    }
    if (w.cd > 0) return;
    const list = sim.nearest(p.x, p.y, 380, w.s.count);
    if (!list.length) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const e = list[i % list.length];
      const a = w.evolved ? w.t + (i / w.s.count) * TAU : Math.atan2(e.y - p.y, e.x - p.x) + (i - (w.s.count - 1) / 2) * 0.22;
      const sp = w.s.speed * (0.85 + sim.rng.next() * 0.3);
      const s = sim.shoot('bubble', 'bubble', w.evolved, p.x, p.y - 4, Math.cos(a) * sp, Math.sin(a) * sp, w.evolved ? 19 : 14, w.s.dmg, 2.3);
      if (s) s.pierce = w.s.pierce;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'bubble');
    p.castT = 0.2;
  },

  star(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    const h = sim.query(p.x, p.y, 400);
    if (!h.n) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      // aim at random creatures on the screen; the evolved sky also sprinkles in between
      let x: number;
      let y: number;
      let e: Enemy | null = null;
      for (let tries = 0; tries < 5 && !e; tries++) {
        const c = h.items[sim.rng.int(h.n)];
        if (sim.onScreen(c.x, c.y, 10)) e = c;
      }
      if (e && !(w.evolved && i % 4 === 3)) {
        x = e.x + e.vx * 0.35 + sim.rng.range(-14, 14);
        y = e.y + e.vy * 0.35 + sim.rng.range(-14, 14);
      } else {
        x = p.x + sim.rng.range(-1, 1) * sim.halfW * 0.9;
        y = p.y + sim.rng.range(-1, 1) * sim.halfH * 0.9;
      }
      const life = 0.42 + i * 0.05 + sim.rng.next() * 0.05;
      const s = sim.shoot('star', 'star', w.evolved, x, y, 0, 0, 0, w.s.dmg, life);
      if (!s) break;
      s.area = w.s.area * (w.evolved && sim.rng.chance(0.18) ? 1.45 : 1);
      s.spin = 5;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'star');
  },

  berry(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    const list = sim.nearest(p.x, p.y, 420, Math.max(1, Math.min(6, w.s.count)));
    if (!list.length) return;
    w.cd = w.s.cd;
    const base = Math.atan2(list[0].y - p.y, list[0].x - p.x);
    for (let i = 0; i < w.s.count; i++) {
      const e = list[i % list.length];
      const a = w.evolved ? base + (i - (w.s.count - 1) / 2) * 0.2 : Math.atan2(e.y - p.y, e.x - p.x) + (i >= list.length ? (sim.rng.next() - 0.5) * 0.6 : 0);
      const s = sim.shoot('berry', 'berry', w.evolved, p.x, p.y - 5, Math.cos(a) * w.s.speed, Math.sin(a) * w.s.speed, w.s.area, w.s.dmg, w.s.dur);
      if (!s) break;
      s.bounce = w.s.bounce;
      s.spin = 9;
    }
    p.castT = 0.16;
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'berry');
  },

  firefly(sim, w, dt) {
    const p = sim.player;
    if (w.evolved) w.on = true;
    else if (w.cd <= 0) {
      w.on = !w.on;
      w.cd = w.on ? w.s.dur : w.s.cd;
    }
    // ease the ring in and out
    w.queueT += ((w.on ? 1 : 0) - w.queueT) * Math.min(1, dt * 5);
    w.ang += dt * w.s.speed;
    const n = w.s.count;
    if (w.queueT > 0.5) {
      for (let i = 0; i < n; i++) {
        const f = fireflyAt(sim, w, i, TMP);
        const h = sim.query(f.x, f.y, 13);
        for (let j = 0; j < h.n; j++) {
          const e = h.items[j];
          if (e.flyCd > 0) continue;
          e.flyCd = 0.38;
          const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
          sim.hit(e, w.s.dmg, ((e.x - p.x) / d) * 110, ((e.y - p.y) / d) * 110, 'firefly');
        }
      }
    }
    if (!w.evolved) return;
    w.tick -= dt;
    if (w.tick > 0) return;
    w.tick = 0.13;
    const f = fireflyAt(sim, w, sim.rng.int(n), TMP);
    const list = sim.nearest(f.x, f.y, 300, 6);
    if (!list.length) return;
    const e = list[sim.rng.int(list.length)];
    const a = Math.atan2(e.y - f.y, e.x - f.x);
    const s = sim.shoot('zap', 'firefly', true, f.x, f.y, Math.cos(a) * 560, Math.sin(a) * 560, 11, w.s.dmg * 1.1, 0.9);
    if (s) s.pierce = 2;
    sim.emit('throw', f.x, f.y, 1, 0, 'firefly');
  },

  mushroom(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    const list = sim.nearest(p.x, p.y, 420, w.s.count);
    if (!list.length) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const s = sim.shoot('mushroom', 'mushroom', w.evolved, p.x, p.y, 0, 0, 14, w.s.dmg, 20);
      if (!s) break;
      s.area = w.s.area;
      s.bounce = w.s.bounce;
      const e = list[i % list.length];
      hopTo(sim, s, e.x + (i >= list.length ? sim.rng.range(-70, 70) : 0), e.y + (i >= list.length ? sim.rng.range(-70, 70) : 0), w.s.speed);
    }
    p.castT = 0.2;
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'mushroom');
  },

  mine(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    if (!sim.enemies.count) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const a = sim.rng.next() * TAU;
      const d = w.evolved ? sim.rng.range(50, 210) : w.s.count > 1 ? sim.rng.range(20, 100) : sim.rng.range(0, 40);
      const s = sim.shoot('mine', 'mine', w.evolved, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0, 0, 12, w.s.dmg, w.s.dur);
      if (!s) break;
      s.area = w.s.area;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'mine');
  },
};

const TMP = { x: 0, y: 0, r: 0 };

/** Where tornado `i` of the Mega Cyclone is right now (also used for drawing). */
export function cyclone(sim: Sim, w: Weapon, i: number, out: { x: number; y: number }): { x: number; y: number } {
  const a = w.t * 1.35 + (i / 3) * TAU;
  const d = 185 + Math.sin(w.t * 0.9 + i * 2.1) * 75;
  out.x = sim.player.x + Math.cos(a) * d * 1.25;
  out.y = sim.player.y + Math.sin(a) * d * 0.85;
  return out;
}

/** Where firefly `i` is right now (also used for drawing). */
export function fireflyAt(sim: Sim, w: Weapon, i: number, out: { x: number; y: number }): { x: number; y: number } {
  const p = sim.player;
  const n = w.s.count;
  let a: number;
  let r = w.s.area * w.queueT;
  if (w.evolved && i % 2) {
    a = -w.ang * 0.8 + (i / n) * TAU;
    r *= 1.5;
  } else a = w.ang + (i / n) * TAU;
  r *= 1 + Math.sin(w.t * 2.3 + i * 1.7) * 0.08;
  out.x = p.x + Math.cos(a) * r;
  out.y = p.y - 6 + Math.sin(a) * r * 0.86;
  return out;
}

const HOP_T = 0.56;
const GRAV = 1500;

function hopTo(sim: Sim, s: Shot, x: number, y: number, speed: number) {
  const dx = x - s.x;
  const dy = y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const go = Math.min(d, speed * (0.9 + sim.rng.next() * 0.2));
  s.vx = ((dx / d) * go) / HOP_T;
  s.vy = ((dy / d) * go) / HOP_T;
  s.vz = (GRAV * HOP_T) / 2;
  s.z = 0.01;
  s.r = speed;
}

/** Turn a shot gently towards the closest creature. */
function home(sim: Sim, s: Shot, range: number, turn: number, dt: number) {
  const list = sim.nearest(s.x, s.y, range, 1);
  if (!list.length) return;
  const e = list[0];
  const sp = Math.hypot(s.vx, s.vy);
  const want = Math.atan2(e.y - s.y, e.x - s.x);
  const a = Math.atan2(s.vy, s.vx);
  let d = want - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  const na = a + Math.max(-turn * dt, Math.min(turn * dt, d));
  s.vx = Math.cos(na) * sp;
  s.vy = Math.sin(na) * sp;
}

const seen = (s: Shot, uid: number) => s.hits.includes(uid);
function remember(s: Shot, uid: number) {
  s.hits[s.hitI] = uid;
  s.hitI = (s.hitI + 1) & 7;
}

/** Bounce to a new creature that hasn't just been hit. Returns false when there is nobody close. */
function bounceOn(sim: Sim, s: Shot, range: number): boolean {
  const h = sim.query(s.x, s.y, range);
  let best: Enemy | null = null;
  let bd = Infinity;
  for (let i = 0; i < h.n; i++) {
    const e = h.items[i];
    if (seen(s, e.uid)) continue;
    const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  const sp = Math.hypot(s.vx, s.vy);
  const a = best ? Math.atan2(best.y - s.y, best.x - s.x) : Math.atan2(s.vy, s.vx) + sim.rng.range(1.6, 4.6);
  s.vx = Math.cos(a) * sp;
  s.vy = Math.sin(a) * sp;
  return !!best;
}

export function updateShots(sim: Sim, dt: number): void {
  const { shots } = sim;
  for (let i = shots.count - 1; i >= 0; i--) {
    const s = shots.items[i];
    s.age += dt;
    s.rot += s.spin * dt;
    if (updateShot(sim, s, dt)) shots.kill(i);
  }
}

/** Returns true when the shot is finished. */
function updateShot(sim: Sim, s: Shot, dt: number): boolean {
  switch (s.kind) {
    case 'wave': {
      if (s.age < 0) {
        s.x = sim.player.x;
        s.y = sim.player.y;
        return false;
      }
      const prev = s.r;
      const k = Math.min(1, s.age / s.life);
      s.r = s.area * (1 - (1 - k) * (1 - k));
      const h = sim.query(s.x, s.y, s.r);
      for (let i = 0; i < h.n; i++) {
        const e = h.items[i];
        const dx = e.x - s.x;
        const dy = e.y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        if (prev > 0 && d - e.r < prev) continue;
        sim.hit(e, s.dmg, (dx / d) * 230, (dy / d) * 230, s.src);
      }
      return k >= 1;
    }
    case 'star': {
      if (s.age < s.life) return false;
      sim.boom(s.x, s.y, s.area, s.dmg, s.src, 120, s.evo);
      return true;
    }
    case 'mine': {
      if (s.age > s.life) {
        sim.boom(s.x, s.y, s.area, s.dmg, s.src, 170, s.evo);
        return true;
      }
      if (s.age < 0.35 || ((sim.tick + s.tint) & 1) === 0) return false;
      if (!sim.query(s.x, s.y, 16).n) return false;
      sim.boom(s.x, s.y, s.area, s.dmg, s.src, 170, s.evo);
      if (s.evo) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + s.rot;
          const b = sim.shoot('bomblet', 'mine', true, s.x, s.y, Math.cos(a) * 190, Math.sin(a) * 190, 8, s.dmg * 0.5, 0.5);
          if (!b) break;
          b.area = s.area * 0.6;
          b.vz = 360;
          b.spin = 12;
        }
      }
      return true;
    }
    case 'bomblet': {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vz -= 1440 * dt;
      s.z = Math.max(0, s.z + s.vz * dt);
      if (s.age < s.life) return false;
      sim.boom(s.x, s.y, s.area, s.dmg, s.src, 120, false);
      return true;
    }
    case 'mushroom':
    case 'mini': {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vz -= GRAV * dt;
      s.z += s.vz * dt;
      if (s.z > 0) return false;
      s.z = 0;
      sim.boom(s.x, s.y, s.area, s.dmg, s.src, 150, s.evo);
      if (s.kind === 'mushroom' && s.evo && s.bounce % 2 === 1) {
        for (let i = 0; i < 2; i++) {
          const m = sim.shoot('mini', 'mushroom', false, s.x, s.y, 0, 0, 10, s.dmg * 0.4, 20);
          if (!m) break;
          m.area = s.area * 0.5;
          m.bounce = 2;
          hopTo(sim, m, s.x + sim.rng.range(-120, 120), s.y + sim.rng.range(-120, 120), 130);
        }
      }
      if (--s.bounce < 0 || !sim.onScreen(s.x, s.y, 260)) return true;
      // hop towards somebody who isn't right underneath
      const h = sim.query(s.x, s.y, 300);
      const e = h.n ? h.items[sim.rng.int(h.n)] : null;
      if (e) hopTo(sim, s, e.x + e.vx * HOP_T, e.y + e.vy * HOP_T, s.r);
      else hopTo(sim, s, s.x + sim.rng.range(-120, 120), s.y + sim.rng.range(-120, 120), s.r);
      return false;
    }
    default:
      break;
  }

  // Everything else flies flat: acorns, berries, sparkles and bubbles.
  if (s.kind === 'bolt') home(sim, s, 160, 9, dt);
  else if (s.kind === 'zap') home(sim, s, 140, 12, dt);
  else if (s.kind === 'bubble') {
    home(sim, s, 190, 2.4, dt);
    s.vx *= 1 - dt * 0.25;
    s.vy *= 1 - dt * 0.25;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.age > s.life) return true;

  const h = sim.query(s.x, s.y, s.r);
  for (let i = 0; i < h.n; i++) {
    const e = h.items[i];
    if (!e.alive || seen(s, e.uid)) continue;
    remember(s, e.uid);
    const sp = Math.hypot(s.vx, s.vy) || 1;
    const push = s.kind === 'bubble' ? 190 : s.kind === 'bolt' || s.kind === 'zap' ? 50 : 95;
    if (s.kind === 'bubble' && !e.boss && !e.elite) {
      e.stun = Math.max(e.stun, s.evo ? 1.3 : 0.45);
      if (s.evo) {
        e.bubbled = 1.3;
        sim.emit('trapped', e.x, e.y);
      }
    }
    sim.hit(e, s.dmg, (s.vx / sp) * push, (s.vy / sp) * push, s.src);
    if (s.kind === 'bolt' && s.evo) {
      sim.boom(s.x, s.y, s.area, s.dmg * 0.5, s.src, 60, false);
      return true;
    }
    if (s.kind === 'berry') {
      if (s.evo) sim.boom(s.x, s.y, 46, s.dmg * 0.45, s.src, 50, false);
      if (s.bounce-- <= 0) return true;
      bounceOn(sim, s, 250);
      sim.emit('bounce', s.x, s.y);
      return false;
    }
    if (s.bounce > 0) {
      s.bounce--;
      s.life += 0.25;
      bounceOn(sim, s, 230);
      return false;
    }
    if (s.pierce-- <= 0) return true;
  }
  return false;
}

export type { Friend };
