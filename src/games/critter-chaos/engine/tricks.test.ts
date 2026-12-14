import { ABILITY_IDS } from '../data/abilities';
import { ENEMIES, enemyById, type EnemyId } from '../data/creatures';
import { WORLDS } from '../data/worlds';
import { POSES } from '../render/trickArt';
import { Sim, type RunConfig } from './sim';
import { EGG_TIME, fluffStage, LEAP_R, tucked, vanished } from './tricks';
import type { Enemy } from './types';

const cfg = (over: Partial<RunConfig> = {}): RunConfig => ({ critter: 'nutty', critterLevel: 1, world: 'woods', mode: 'adventure', difficulty: 'normal', abilities: ABILITY_IDS, seed: 5, ...over });

/** A run with nobody in it and no powers going off, so one creature can be watched. */
function stage(over: Partial<RunConfig> = {}) {
  const s = new Sim(cfg(over));
  s.director.update = () => {};
  s.weapons.length = 0;
  s.player.invuln = 0;
  return s;
}
const add = (s: Sim, id: EnemyId, x: number, y = 0) => {
  const e = s.spawnEnemy(id, x, y, false)!;
  e.st = 0.1;
  return e;
};
/** Steps until `done` says so, and returns the seconds it took (or fails). */
function until(s: Sim, done: () => boolean, max = 12, mx = 0, my = 0): number {
  const from = s.t;
  while (!done()) {
    s.step(mx, my);
    if (s.t - from > max) throw new Error('it never happened');
  }
  return s.t - from;
}
const seen = (s: Sim, k: string) => s.events.slice(0, s.eventCount).some((e) => e.k === k);

describe('creatures with a trick', () => {
  it('gives every level three new ones, met gradually', () => {
    const per = { woods: ['frog', 'stump', 'owl'], sugar: ['ginger', 'sheep', 'fizz'], bay: ['hermit', 'octo', 'turtle'], starfall: ['bot', 'star', 'egg'] };
    for (const w of WORLDS) {
      for (const id of per[w.id]) {
        const first = w.waves.find((v) => v.mix.some(([m]) => m === id));
        expect(first, `${id} in ${w.id}`).toBeDefined();
        expect(first!.at, id).toBeGreaterThan(1);
      }
    }
  });
  it('has drawings for each pose', () => {
    for (const e of ENEMIES) if (e.trick) expect(POSES[e.id as keyof typeof POSES]?.length, e.id).toBeGreaterThan(0);
  });

  it('frog: marks where it will land, jumps there, and only bumps you on the mark', () => {
    const s = stage();
    const e = add(s, 'frog', 150);
    until(s, () => e.state === 1);
    const { tx, ty } = e;
    expect(Math.hypot(tx - s.player.x, ty - s.player.y)).toBeLessThan(40);
    const warned = until(s, () => e.state === 2);
    expect(warned).toBeGreaterThan(0.6);
    until(s, () => e.z > 50);
    const hp = s.player.hp;
    // standing on the mark: bonk
    until(s, () => e.state === 0);
    expect(Math.hypot(e.x - tx, e.y - ty)).toBeLessThan(12);
    expect(s.player.hp).toBeLessThan(hp);
    // off the mark: nothing
    const b = stage();
    const f = add(b, 'frog', 150);
    until(b, () => f.state === 2);
    b.player.y = LEAP_R + 60;
    until(b, () => f.state === 0);
    expect(b.player.hp).toBe(b.stats.maxHp);
  });

  it('stump: stands still until you come close, then chases for a while', () => {
    const s = stage();
    const e = add(s, 'stump', 330);
    until(s, () => e.state === 1);
    const x = e.x;
    for (let i = 0; i < 60; i++) s.step(0, 0);
    expect(e.x).toBeCloseTo(x, 3);
    s.player.x = e.x - 100;
    s.clearEvents();
    until(s, () => e.state === 2, 0.2);
    expect(seen(s, 'peek')).toBe(true);
    until(s, () => e.state === 3);
    expect(Math.abs(e.vx)).toBe(0);
    s.god = true;
    s.step(0, 0);
    expect(Math.hypot(e.vx, e.vy)).toBeGreaterThan(40);
    until(s, () => e.state === 1);
  });

  it('owl: swoops through where you were, then naps harmlessly', () => {
    const s = stage();
    const e = add(s, 'owl', 200, -60);
    until(s, () => e.state === 2);
    let near = Infinity;
    s.god = true;
    until(s, () => {
      near = Math.min(near, Math.hypot(e.x, e.y));
      return e.state === 3;
    });
    expect(near).toBeLessThan(12);
    s.god = false;
    s.player.invuln = 0;
    s.player.x = e.x;
    s.player.y = e.y;
    for (let i = 0; i < 60; i++) s.step(0, 0);
    expect(s.player.hp).toBe(s.stats.maxHp);
  });

  it('gingerbread: follows the leader, and panics when the leader is popped', () => {
    const s = stage({ world: 'sugar' });
    const gang: Enemy[] = [];
    for (let i = 0; i < 4; i++) {
      const e = add(s, 'ginger', 260 + i * 24);
      if (i) {
        e.lead = gang[i - 1];
        e.leadUid = gang[i - 1].uid;
      }
      gang.push(e);
    }
    for (let i = 0; i < 40; i++) s.step(0, 0);
    for (let i = 1; i < 4; i++) expect(Math.hypot(gang[i].x - gang[i - 1].x, gang[i].y - gang[i - 1].y)).toBeLessThan(60);
    const [boss, ...rest] = gang;
    s.hit(boss, 1e6, 0, 0, 'acorn');
    for (let i = 0; i < 8; i++) s.step(0, 0);
    expect(rest.every((e) => e.state === 1)).toBe(true);
    const far = rest.map((e) => Math.hypot(e.x, e.y));
    for (let i = 0; i < 50; i++) s.step(0, 0);
    rest.forEach((e, i) => expect(Math.hypot(e.x, e.y)).toBeGreaterThan(far[i]));
    // and then they remember what they were doing
    until(s, () => rest.every((e) => e.state === 0), 3);
  });

  it('sheep: loses fluff, shrinks and speeds up', () => {
    const s = stage({ world: 'sugar' });
    const e = add(s, 'sheep', 420);
    s.step(0, 0);
    const r = e.r;
    const v = Math.hypot(e.vx, e.vy);
    s.hit(e, e.maxHp * 0.9, 0, 0, 'acorn');
    if (!e.alive) return; // a lucky double hit
    s.step(0, 0);
    expect(fluffStage(e)).toBe(2);
    expect(e.r).toBeLessThan(r * 0.8);
    expect(Math.hypot(e.vx, e.vy)).toBeGreaterThan(v * 1.7);
  });

  it('fizzy pop: shakes first, then loops round and leaves the middle safe', () => {
    const s = stage({ world: 'sugar' });
    const e = add(s, 'fizz', 170);
    until(s, () => e.state === 1);
    expect(until(s, () => e.state === 2)).toBeGreaterThan(0.75);
    until(s, () => {
      expect(Math.hypot(e.x - e.cx, e.y - e.cy)).toBeGreaterThan(95);
      return e.state === 3;
    });
    expect(s.player.hp).toBe(s.stats.maxHp);
  });

  it('hermit: hides when hit, shrugs off more hits, is left alone by aimed powers, then peeps out', () => {
    const s = stage({ world: 'bay' });
    const e = add(s, 'hermit', 150);
    s.step(0, 0);
    s.hit(e, 3, 0, 0, 'acorn');
    expect(tucked(e)).toBe(true);
    const hp = e.hp;
    e.flash = 0;
    s.hit(e, 20, 100, 0, 'acorn');
    expect(e.hp).toBe(hp);
    expect(seen(s, 'tonk')).toBe(true);
    s.step(0, 0);
    expect(s.nearest(0, 0, 400, 5)).not.toContain(e);
    until(s, () => !tucked(e), 3);
    // a moment to hit it before it can hide again
    s.hit(e, 5, 0, 0, 'acorn');
    expect(e.hp).toBeLessThan(hp);
    expect(tucked(e)).toBe(false);
  });

  it('octopus: the ink lands after a moment, slows you and never hurts', () => {
    const s = stage({ world: 'bay' });
    const e = add(s, 'octo', 200);
    until(s, () => s.zones.count > 0);
    const z = s.zones.items[0];
    expect(z.kind).toBe('ink');
    expect(s.player.slow).toBeLessThanOrEqual(0);
    e.x = 900;
    s.player.x = z.x;
    s.player.y = z.y;
    until(s, () => s.player.slow > 0, 1);
    expect(s.player.hp).toBe(s.stats.maxHp);
    until(s, () => s.zones.count === 0, 8);
  });

  it('turtle taxi: the passengers hop off when it pops', () => {
    const s = stage({ world: 'bay' });
    const e = add(s, 'turtle', 200);
    s.hit(e, 1e6, 0, 0, 'acorn');
    s.step(0, 0);
    const left = s.enemies.items.slice(0, s.enemies.count);
    expect(left.map((x) => x.def.id)).toEqual(['shrimp', 'shrimp']);
  });

  it('bot: beeps, then walks in a straight line along its path', () => {
    const s = stage({ world: 'starfall' });
    const e = add(s, 'bot', 220, 50);
    until(s, () => e.state === 1);
    expect(seen(s, 'beep')).toBe(true);
    until(s, () => e.state === 2);
    const y = e.y;
    s.god = true;
    until(s, () => {
      expect(e.y).toBeCloseTo(y, 1);
      return e.state === 0;
    }, 4);
  });

  it('star: vanishes, cannot be hit meanwhile, and comes back where the sparkles were', () => {
    const s = stage({ world: 'starfall' });
    const e = add(s, 'star', 180);
    until(s, () => e.state === 1);
    const { tx, ty } = e;
    expect(Math.hypot(tx, ty)).toBeGreaterThan(80);
    until(s, () => vanished(e));
    const hp = e.hp;
    s.hit(e, 10, 0, 0, 'acorn');
    expect(e.hp).toBe(hp);
    s.step(0, 0);
    expect(s.query(e.x, e.y, 60).n).toBe(0);
    until(s, () => e.state === 0);
    expect(Math.hypot(e.x - tx, e.y - ty)).toBeLessThan(4);
  });

  it('egg: hatches three chicks if left alone, and none if popped in time', () => {
    const s = stage({ world: 'starfall' });
    const e = add(s, 'egg', 160);
    until(s, () => e.state === 1);
    const took = until(s, () => !e.alive || s.enemies.count > 1, EGG_TIME + 1);
    expect(took).toBeGreaterThan(EGG_TIME - 0.5);
    s.step(0, 0);
    expect(s.enemies.items.slice(0, s.enemies.count).map((x) => x.def.id)).toEqual(['chick', 'chick', 'chick']);
    const b = stage({ world: 'starfall' });
    const f = add(b, 'egg', 160);
    b.hit(f, 1e6, 0, 0, 'acorn');
    b.step(0, 0);
    expect(b.enemies.count).toBe(0);
  });

  it('never carries a chest away: eggs are never golden, and golden hermits still come out', () => {
    const s = stage({ world: 'starfall' });
    s.t = 6.2 * 60;
    for (let i = 0; i < 60; i++) s.director.elite();
    for (let i = 0; i < s.enemies.count; i++) expect(enemyById(s.enemies.items[i].def.id).ai).not.toBe('egg');
    const g = stage({ world: 'bay' }).spawnEnemy('hermit', 200, 0, true)!;
    expect(g.elite).toBe(true);
  });

  it('starts again politely after being moved back to the edge of the screen', () => {
    for (const id of ENEMIES.filter((e) => e.trick).map((e) => e.id)) {
      const s = stage();
      s.god = true;
      const e = add(s, id, 150);
      for (let i = 0; i < 90; i++) s.step(0, 0);
      s.player.x += 3000;
      for (let i = 0; i < 120; i++) s.step(0, 0);
      const { x, y } = s.enemies.items[0];
      expect(Number.isFinite(x + y), id).toBe(true);
      expect(Math.abs(x - s.player.x), id).toBeLessThan(s.halfW + 300);
      expect(e).toBeDefined();
    }
  });
});
