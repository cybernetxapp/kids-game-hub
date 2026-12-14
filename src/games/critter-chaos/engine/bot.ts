import { abilityById } from '../data/abilities';
import type { Card } from './build';
import { Rng } from './rng';
import type { Sim } from './sim';

/**
 * A pretend player, used by the balance tests, the performance test and the dev autoplay.
 *
 * - 'kid': changes direction only now and then, wobbles, notices danger late, picks cards at random.
 * - 'still': never moves.
 * - 'good': looks ahead, dodges marked attacks, collects stars and builds towards evolutions.
 */
export type BotSkill = 'kid' | 'good' | 'still';

const DIRS = 16;

export class Bot {
  private rng: Rng;
  private think = 0;
  private mx = 0;
  private my = 0;
  constructor(
    private readonly sim: Sim,
    private readonly skill: BotSkill,
    seed = 1,
  ) {
    this.rng = new Rng(seed * 7919 + 13);
  }

  /** Plays one 1/60 s step, answering any choice on the way. */
  step(): void {
    const { sim } = this;
    if (sim.modal?.type === 'level') sim.choose(this.pick(sim.modal.cards));
    else if (sim.modal?.type === 'perk') sim.choose(this.rng.int(sim.modal.perks.length));
    else if (sim.modal?.type === 'chest') sim.closeChest();
    if (--this.think <= 0) {
      this.think = this.skill === 'kid' ? 22 : 6;
      this.decide();
    }
    sim.step(this.mx, this.my);
  }

  stick(): { x: number; y: number } {
    if (--this.think <= 0) {
      this.think = this.skill === 'kid' ? 22 : 6;
      this.decide();
    }
    return { x: this.mx, y: this.my };
  }

  pick(cards: readonly Card[]): number {
    if (this.skill !== 'good') return this.rng.int(cards.length);
    let best = 0;
    let bs = -1;
    cards.forEach((c, i) => {
      let s = this.rng.next();
      if (c.kind === 'ability') s += (c.isNew ? (this.sim.build.abilities.length < 3 ? 7 : 3) : 4 + c.level) + (c.combo ? 3 : 0);
      else if (c.kind === 'passive') s += c.combo ? 8 : 3;
      if (s > bs) {
        bs = s;
        best = i;
      }
    });
    return best;
  }

  private decide() {
    if (this.skill === 'still') return;
    const { sim } = this;
    const p = sim.player;
    let best = -Infinity;
    let bx = 0;
    let by = 0;
    const look = this.skill === 'kid' ? 95 : 150;
    const h = sim.query(p.x, p.y, look + 60);
    for (let i = -1; i < DIRS; i++) {
      const a = (i / DIRS) * Math.PI * 2;
      const dx = i < 0 ? 0 : Math.cos(a);
      const dy = i < 0 ? 0 : Math.sin(a);
      let s = this.rng.next() * (this.skill === 'kid' ? 2.4 : 0.15);
      for (const t of this.skill === 'kid' ? [0.35] : [0.2, 0.5, 0.8]) {
        const x = p.x + dx * sim.stats.speed * t;
        const y = p.y + dy * sim.stats.speed * t;
        for (let j = 0; j < h.n; j++) {
          const e = h.items[j];
          const ex = e.x + e.vx * t;
          const ey = e.y + e.vy * t;
          const d = Math.hypot(ex - x, ey - y) - e.r - 14;
          if (d < 32) s -= d < 4 ? 5 : ((32 - d) / 32) * 1.6;
          // marked landing spots of leaping frogs
          if (e.def.ai === 'leap' && e.state > 0 && Math.hypot(e.tx - x, e.ty - y) < 56) s -= 3;
        }
        for (let j = 0; j < sim.foeShots.count; j++) {
          const f = sim.foeShots.items[j];
          const d = Math.hypot(f.x + f.vx * t - x, f.y + f.vy * t - y);
          if (d < 34) s -= 3;
        }
        for (let j = 0; j < sim.zones.count; j++) {
          const z = sim.zones.items[j];
          if (z.kind === 'slam') {
            if (Math.hypot(z.x - x, z.y - y) < z.r + 16) s -= 5;
          } else if (z.kind === 'lane') {
            const rx = x - z.x;
            const ry = y - z.y;
            const along = rx * Math.cos(z.ang) + ry * Math.sin(z.ang);
            const off = Math.abs(-rx * Math.sin(z.ang) + ry * Math.cos(z.ang));
            if (along > -30 && along < z.len && off < z.r + 16) s -= 4;
          }
        }
      }
      // go and get things
      let gx = 0;
      let gy = 0;
      for (let j = 0; j < sim.pickups.count; j++) {
        const k = sim.pickups.items[j];
        const d = Math.hypot(k.x - p.x, k.y - p.y) || 1;
        if (d > 700) continue;
        const w = (k.kind === 'chest' ? 5 : k.kind === 'heart' && p.hp < sim.stats.maxHp * 0.7 ? 4 : k.kind === 'coin' ? 0.3 : 1.2) / (1 + d / 120);
        gx += ((k.x - p.x) / d) * w;
        gy += ((k.y - p.y) / d) * w;
      }
      for (let j = 0; j < sim.gems.count; j += 1) {
        const g = sim.gems.items[j];
        const d = Math.hypot(g.x - p.x, g.y - p.y) || 1;
        if (d > 420) continue;
        const w = (0.5 + g.tier * 0.4) / (1 + (d / 70) ** 1.6);
        gx += ((g.x - p.x) / d) * w;
        gy += ((g.y - p.y) / d) * w;
      }
      // short-range critters need to stay close to the action
      const near = sim.nearest(p.x, p.y, 420, 1);
      if (near.length) {
        const d = Math.hypot(near[0].x - p.x, near[0].y - p.y) || 1;
        if (d > 85) {
          gx += ((near[0].x - p.x) / d) * 0.7;
          gy += ((near[0].y - p.y) / d) * 0.7;
        }
      }
      s += (dx * gx + dy * gy) * 0.8;
      // drifting in roughly the same direction looks (and works) better than jittering
      s += (dx * this.mx + dy * this.my) * 0.25;
      if (s > best) {
        best = s;
        bx = dx;
        by = dy;
      }
    }
    this.mx = bx;
    this.my = by;
  }
}

export interface BotReport {
  won: boolean;
  time: number;
  level: number;
  pops: number;
  evolutions: string[];
  firstEvolution: number | null;
  levelAt: number[];
  minHp: number;
  revivesUsed: number;
  maxEnemies: number;
  maxShots: number;
  bossTimes: number[];
  damageTaken: number;
  build: string;
}

/** Plays a whole run and reports how it went. */
export function playRun(sim: Sim, skill: BotSkill, seed: number, maxMinutes = 14): BotReport {
  const bot = new Bot(sim, skill, seed);
  const r: BotReport = { won: false, time: 0, level: 1, pops: 0, evolutions: [], firstEvolution: null, levelAt: [], minHp: 1, revivesUsed: 0, maxEnemies: 0, maxShots: 0, bossTimes: [], damageTaken: 0, build: '' };
  let bossSince: number | null = null;
  const revives = sim.player.revives;
  while (sim.state !== 'over' && sim.t < maxMinutes * 60) {
    bot.step();
    if (sim.evolutions.length && r.firstEvolution === null) r.firstEvolution = sim.t;
    if (r.levelAt.length < Math.floor(sim.t / 60)) r.levelAt.push(sim.player.level);
    r.minHp = Math.min(r.minHp, sim.player.hp / sim.stats.maxHp);
    r.maxEnemies = Math.max(r.maxEnemies, sim.enemies.count);
    r.maxShots = Math.max(r.maxShots, sim.shots.count);
    for (let i = 0; i < sim.eventCount; i++) {
      const e = sim.events[i];
      if (e.k === 'bossIn') bossSince = sim.t;
      else if (e.k === 'bossPop' && bossSince !== null) r.bossTimes.push(sim.t - bossSince);
      else if (e.k === 'hurt') r.damageTaken += e.a;
    }
    sim.clearEvents();
  }
  r.won = sim.result === 'victory';
  r.time = sim.t;
  r.level = sim.player.level;
  r.pops = sim.pops;
  r.evolutions = sim.evolutions.map((id) => abilityById(id).evo.name);
  r.revivesUsed = revives - sim.player.revives;
  r.build = [...sim.build.abilities.map((a) => `${a.id}${a.evolved ? '*' : a.level}`), ...sim.build.passives.map((p) => `${p.id}${p.level}`)].join(' ');
  return r;
}
