import type { AbilityId } from '../data/abilities';
import { PERK_VALUES } from '../data/perks';
import type { Sim } from './sim';
import type { Enemy, Friend, Shot, Weapon } from './types';

/** How every ability behaves. Numbers come from data/abilities.ts through `weapon.s`. */

const TAU = Math.PI * 2;

export function updateWeapons(sim: Sim, dt: number): void {
  const copy = sim.perks.includes('copy') ? sim.weapons[0]?.id : undefined;
  for (const w of sim.weapons) {
    w.t += dt;
    w.cd -= dt;
    const before = w.cd;
    RUN[w.id](sim, w, dt);
    // Copycat: your first power often goes again (the ones that never stop hit twice instead: see `echo`)
    if (copy === w.id && w.cd > before + 0.05 && !ECHO.includes(w.id) && sim.rng.chance(PERK_VALUES.copy)) w.cd = Math.min(w.cd, (ROLLERS.includes(w.id) ? 0.45 : 0.16) + Math.max(0, w.queue) * 0.075);
  }
}

/** These bump each creature only now and then, so a copy has to leave a little gap. */
const ROLLERS: readonly AbilityId[] = ['snowball', 'banana'];
/** Powers without one clear moment of firing. With Copycat their hits sometimes count double. */
const ECHO: readonly AbilityId[] = ['fairy', 'firefly', 'thunder'];
export const echo = (sim: Sim, src: AbilityId): number => (ECHO.includes(src) && sim.perks.includes('copy') && sim.weapons[0]?.id === src && sim.rng.chance(PERK_VALUES.copy) ? 2 : 1);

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

  // Rolls the way you run (or at somebody, when you stand still) and steers itself a little.
  snowball(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    const list = sim.nearest(p.x, p.y, 430, 1);
    if (!list.length) return;
    w.cd = w.s.cd;
    const base = p.moving ? Math.atan2(p.dirY, p.dirX) : Math.atan2(list[0].y - p.y, list[0].x - p.x);
    const n = w.s.count;
    for (let i = 0; i < n; i++) {
      const a = base + (w.evolved ? (i / n) * TAU : (i - (n - 1) / 2) * 0.7);
      const s = sim.shoot('snowball', 'snowball', w.evolved, p.x, p.y + 4, Math.cos(a) * w.s.speed, Math.sin(a) * w.s.speed, 10, w.s.dmg, w.s.dur);
      if (!s) break;
      s.area = w.s.area;
    }
    p.castT = 0.2;
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'snowball');
  },

  banana(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    const list = sim.nearest(p.x, p.y, 400, w.s.count);
    if (!list.length) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const e = list[i % list.length];
      const a = Math.atan2(e.y - p.y, e.x - p.x) + (i >= list.length ? (i % 2 ? 0.5 : -0.5) * Math.ceil(i / 2) : 0);
      const s = sim.shoot('banana', 'banana', w.evolved, p.x, p.y - 6, Math.cos(a) * w.s.speed, Math.sin(a) * w.s.speed, w.s.area, w.s.dmg, w.s.dur + 2.2);
      if (!s) break;
      s.rate = w.s.dur;
      s.spin = 15;
      s.bounce = w.evolved ? 1 : 0;
    }
    p.castT = 0.16;
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'banana');
  },

  puddle(sim, w, dt) {
    const p = sim.player;
    if (w.evolved) {
      // the big wave, from one side and then the other
      w.tick -= dt;
      if (w.tick <= 0 && sim.enemies.count) {
        w.tick = 3.6;
        w.on = !w.on;
        const dir = w.on ? 1 : -1;
        const speed = 420;
        const s = sim.shoot('tide', 'puddle', true, p.x - dir * (sim.halfW + 50), p.y, dir * speed, 0, 40, w.s.dmg * 1.6, (sim.halfW * 2 + 160) / speed);
        if (s) s.area = w.s.area * 2.1;
        sim.emit('throw', p.x, p.y, 1, 0, 'tide');
      }
    }
    if (w.cd > 0) return;
    const list = sim.nearest(p.x, p.y, 300, 10);
    if (!list.length) return;
    w.cd = w.s.cd;
    for (let i = 0; i < w.s.count; i++) {
      const e = list[sim.rng.int(list.length)];
      const s = sim.shoot('puddle', 'puddle', w.evolved, e.x + e.vx * 0.4 + sim.rng.range(-18, 18), e.y + e.vy * 0.4 + sim.rng.range(-18, 18), 0, 0, 0, w.s.dmg, w.s.dur);
      if (!s) break;
      s.area = w.s.area;
      s.tick = 0.3 + i * 0.06;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'puddle');
  },

  thunder(sim, w, dt) {
    const p = sim.player;
    while (w.friends.length < w.s.count) w.friends.push({ x: p.x, y: p.y - 60, ang: 0, cd: w.friends.length * 0.3 });
    // high enough never to cover your face, even when you have grown
    const tall = sim.perks.includes('big') ? PERK_VALUES.grow : 1;
    for (let i = 0; i < w.s.count; i++) {
      const f = w.friends[i];
      const a = w.t * 0.7 + (i / w.s.count) * TAU;
      const k = Math.min(1, dt * 4);
      f.x += (p.x + Math.cos(a) * 60 * tall - f.x) * k;
      f.y += (p.y - (70 - Math.sin(a) * 10) * tall - f.y) * k;
      if (f.ang > 0) f.ang -= dt;
      f.cd -= dt;
      if (f.cd > 0) continue;
      const first = sim.nearest(f.x, f.y, w.s.area, 3);
      if (!first.length) {
        f.cd = 0.12;
        continue;
      }
      f.cd = w.s.cd;
      f.ang = 0.22;
      let e: Enemy | undefined = first[sim.rng.int(first.length)];
      let { x, y } = f;
      let dmg = w.s.dmg;
      ZAPPED.length = 0;
      while (e) {
        sim.emit('arc', x, y, e.x, e.y - 6, 'thunder');
        x = e.x;
        y = e.y - 6;
        ZAPPED.push(e.uid);
        sim.hit(e, dmg, 0, 0, 'thunder');
        if (!e.boss && !e.elite) e.stun = Math.max(e.stun, 0.16);
        dmg *= 0.88;
        e = ZAPPED.length > w.s.bounce ? undefined : sim.nearest(x, y, 135, 8).find((o) => o.alive && !ZAPPED.includes(o.uid));
      }
      sim.emit('throw', f.x, f.y, w.evolved ? 1 : 0, 0, 'thunder');
      if (w.evolved) sim.boom(x, y, 62, w.s.dmg * 0.6, 'thunder', 60, true);
    }
  },

  // Boom, boom, boom, BOOM: every fourth beat is a big one.
  drum(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    if (!sim.nearest(p.x, p.y, w.s.area + 90, 1).length) return;
    w.cd = w.s.cd;
    w.ang = (w.ang + 1) % 4;
    const big = w.ang === 0;
    const r = w.s.area * (big ? 1.25 : 1);
    const push = big ? 420 : 270;
    const h = sim.query(p.x, p.y, r);
    for (let i = 0; i < h.n; i++) {
      const e = h.items[i];
      const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
      if (big && w.evolved && !e.boss) {
        e.stun = Math.max(e.stun, e.elite ? 0.6 : 1.3);
        e.dance = e.stun;
      }
      sim.hit(e, w.s.dmg * (big ? 1.8 : 1), ((e.x - p.x) / d) * push, ((e.y - p.y) / d) * push, 'drum');
    }
    sim.emit('beat', p.x, p.y, r, (big ? 1 : 0) + (w.evolved ? 2 : 0), 'drum');
  },

  sunflower(sim, w) {
    if (w.cd > 0) return;
    const p = sim.player;
    if (!sim.enemies.count) return;
    w.cd = w.s.cd;
    const n = w.s.count;
    const turn = sim.rng.next() * TAU;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * TAU;
      const d = w.evolved ? 82 : n > 1 ? 46 : 20;
      const s = sim.shoot('flower', 'sunflower', w.evolved, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.8, 0, 0, 12, w.s.dmg, w.s.dur);
      if (!s) break;
      s.area = w.s.area;
      s.pierce = w.s.pierce;
      s.rate = (w.evolved ? 0.62 : 0.72) / sim.stats.haste;
      s.tick = 0.4 + i * 0.09;
      // how fast its seeds fly; the flower itself stays put
      s.vz = w.s.speed;
    }
    sim.emit('throw', p.x, p.y, w.evolved ? 1 : 0, 0, 'sunflower');
  },
};

/** Who the current bolt has been to already. */
const ZAPPED: number[] = [];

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

/** Hits everybody a rolling or returning thing touches, each at most once per `gap` seconds. */
function runOver(sim: Sim, s: Shot, gap: number, dmg: number, push: number, slow: number) {
  const h = sim.query(s.x, s.y, s.r);
  for (let i = 0; i < h.n; i++) {
    const e = h.items[i];
    if (!e.alive || e.rollCd > 0) continue;
    e.rollCd = gap;
    const d = Math.hypot(e.x - s.x, e.y - s.y) || 1;
    if (slow) sim.slowDown(e, slow, 1.2);
    sim.hit(e, dmg, ((e.x - s.x) / d) * push, ((e.y - s.y) / d) * push, s.src);
  }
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
    case 'snowball': {
      const k = Math.min(1, s.age / (s.life * 0.75));
      home(sim, s, 200, 1.7, dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r = 10 + (s.area - 10) * k;
      s.rot += (Math.hypot(s.vx, s.vy) / Math.max(12, s.r)) * dt * (s.vx < 0 ? -1 : 1);
      runOver(sim, s, 0.4, s.dmg * (0.7 + k * 0.8), 190, 0.3);
      if (s.age < s.life) return false;
      if (s.evo) {
        const h = sim.query(s.x, s.y, s.area * 1.9);
        for (let i = 0; i < h.n; i++) if (!h.items[i].boss) h.items[i].stun = Math.max(h.items[i].stun, 0.7);
        sim.boom(s.x, s.y, s.area * 1.9, s.dmg, s.src, 120, true);
      }
      sim.emit('burst', s.x, s.y, s.r, 0, 'snowball');
      return true;
    }
    case 'banana': {
      const p = sim.player;
      if (s.age < s.rate) {
        const k = 1 - (s.age / s.rate) ** 3;
        s.x += s.vx * k * dt;
        s.y += s.vy * k * dt;
      } else {
        if (s.bounce > 0) {
          // Banana Split: two little ones fly off to the sides
          s.bounce = 0;
          const a = Math.atan2(p.y - s.y, p.x - s.x);
          for (const side of [-1.2, 1.2]) {
            const b = sim.shoot('banana', 'banana', false, s.x, s.y, Math.cos(a + side) * 400, Math.sin(a + side) * 400, s.r * 0.72, s.dmg * 0.6, 2.4);
            if (!b) break;
            b.rate = 0.42;
            b.spin = 18;
          }
        }
        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 24 || s.age > s.life) return true;
        const sp = Math.min(1, (s.age - s.rate) * 3 + 0.15) * 560;
        s.x += (dx / d) * sp * dt;
        s.y += (dy / d) * sp * dt;
      }
      runOver(sim, s, 0.34, s.dmg, 70, 0);
      return false;
    }
    case 'puddle': {
      s.tick -= dt;
      if (s.tick <= 0) {
        if (s.r === 0) sim.emit('splash', s.x, s.y, s.area, s.evo ? 1 : 0, 'puddle');
        s.r = s.area;
        s.tick = 0.5;
        const h = sim.query(s.x, s.y, s.area * 0.92);
        for (let i = 0; i < h.n; i++) {
          sim.slowDown(h.items[i], 0.45, 0.7);
          sim.hit(h.items[i], s.dmg, 0, 0, s.src);
        }
      }
      return s.age > s.life;
    }
    case 'tide': {
      s.x += s.vx * dt;
      const dir = Math.sign(s.vx);
      const { items, count } = sim.enemies;
      for (let i = 0; i < count; i++) {
        const e = items[i];
        if (!e.alive || Math.abs(e.y - s.y) > s.area + e.r || Math.abs(e.x - s.x) > s.r + e.r) continue;
        if (!e.boss) e.kx = dir * 400 * (e.elite ? 0.3 : Math.min(1, 0.4 + e.def.push * 0.6));
        if (e.rollCd > 0) continue;
        e.rollCd = 0.5;
        sim.hit(e, s.dmg, 0, 0, s.src);
      }
      return s.age > s.life;
    }
    case 'flower': {
      if (s.age > s.life) return true;
      s.tick -= dt;
      if (s.tick > 0) return false;
      const list = sim.nearest(s.x, s.y - 14, s.area, 2);
      if (!list.length) {
        s.tick = 0.15;
        return false;
      }
      s.tick = s.rate;
      const e = list[sim.rng.int(list.length)];
      const lead = Math.hypot(e.x - s.x, e.y - s.y) / s.vz;
      const a = Math.atan2(e.y + e.vy * lead - s.y + 14, e.x + e.vx * lead - s.x);
      s.rot = a;
      for (let i = 0; i < (s.evo ? 3 : 1); i++) {
        const b = a + (s.evo ? (i - 1) * 0.22 : 0);
        const q = sim.shoot('seed', s.src, s.evo, s.x, s.y - 14, Math.cos(b) * s.vz, Math.sin(b) * s.vz, s.evo ? 9 : 7, s.dmg * (s.evo ? 0.7 : 1), (s.area * 1.25) / s.vz);
        if (!q) break;
        q.pierce = s.pierce;
      }
      sim.emit('throw', s.x, s.y, s.evo ? 1 : 0, 0, 'seed');
      return false;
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
