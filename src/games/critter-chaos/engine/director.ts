import { BOSSES, enemyById, type BossId, type EnemyId } from '../data/creatures';
import { PACE } from '../data/pace';
import type { Wave } from '../data/worlds';
import type { Sim } from './sim';
import type { Enemy } from './types';

/**
 * The spawn director decides who turns up, when and how many. It aims for a crowd size that grows
 * with time (so a strong build always has plenty to pop and a weak one is never swamped), and
 * schedules elites, stampedes and bosses.
 */

const TAU = Math.PI * 2;

/** How many creatures should be around, by minutes played. */
export function crowdSize(min: number): number {
  const pts = PACE.crowd;
  for (let i = 1; i < pts.length; i++) {
    if (min <= pts[i][0]) {
      const [a, va] = pts[i - 1];
      const [b, vb] = pts[i];
      return va + ((vb - va) * (min - a)) / (b - a);
    }
  }
  return pts[pts.length - 1][1];
}

/** The level a typical player has reached by now. */
const expectedLevel = (min: number) => 1 + min * PACE.levelsPerMinute;

export class Director {
  /** Health and bump strength grow slowly over the run. */
  readonly growth = { hp: 1, dmg: 1, speed: 1 };
  private acc = 0;
  private nextElite: number = PACE.eliteFrom;
  private nextStampede: number = PACE.stampedeFrom;
  private bossI = 0;
  private warned = false;
  private evoWait = 0;
  private bossesOut = 0;
  private endlessCycle = 0;

  constructor(private readonly sim: Sim) {}

  get minutes(): number {
    return this.sim.t / 60;
  }

  wave(): Wave {
    const { waves } = this.sim.world;
    const m = this.minutes;
    // Endless keeps going round the later waves.
    const span = this.sim.world.minutes;
    const at = m < span ? m : span * 0.45 + ((m - span) % (span * 0.55));
    let w = waves[0];
    for (const x of waves) if (x.at <= at) w = x;
    return w;
  }

  /** When and who the next boss is, or null when there are none left. */
  nextBoss(): { at: number; id: BossId } | null {
    const { bosses, minutes } = this.sim.world;
    if (this.bossI < bosses.length) return bosses[this.bossI];
    if (this.sim.cfg.mode === 'adventure') return null;
    const n = this.bossI - bosses.length;
    return { at: minutes + 2 + n * 2, id: BOSSES[(n + BOSSES.findIndex((b) => b.id === bosses[0].id) + 1) % BOSSES.length].id };
  }

  isLast(i: number): boolean {
    return this.sim.cfg.mode === 'adventure' && i === this.sim.world.bosses.length - 1;
  }

  update(dt: number): void {
    const sim = this.sim;
    const m = this.minutes;
    // Creatures toughen up with time, but they wait for a player who is levelling slowly (and
    // keep up with one who is racing ahead), so a run never becomes hopeless or dull.
    const pace = Math.max(0.45, Math.min(1.15, sim.player.level / expectedLevel(m)));
    const e = m * pace;
    const late = Math.max(0, m - 7.5);
    const { a, b, c } = PACE.toughen;
    this.growth.hp = 1 + (e * a + e * e * b + e ** 3 * c) * sim.diff.growth + late * late * 2;
    this.growth.dmg = 1 + e * 0.11 + late * 0.15;
    this.growth.speed = 1.12 + Math.min(0.35, e * 0.06);

    this.bosses(m);
    this.spawnCrowd(dt, m);

    if (sim.t >= this.nextElite) {
      this.nextElite = sim.t + Math.max(PACE.eliteMin, PACE.eliteEvery - m * PACE.eliteSooner);
      this.elite();
    }
    if (sim.t >= this.nextStampede && !this.bossesOut) {
      this.nextStampede = sim.t + PACE.stampedeEvery;
      this.stampede(m);
    }
    // An evolution is waiting: make sure somebody brings a chest soon.
    if (sim.readyToEvolve() > 0 && !this.chestAround()) {
      this.evoWait += dt;
      if (this.evoWait > 12) {
        this.evoWait = -15;
        this.elite();
      }
    } else if (this.evoWait > 0) this.evoWait = 0;
  }

  private chestAround(): boolean {
    const { pickups, enemies } = this.sim;
    for (let i = 0; i < pickups.count; i++) if (pickups.items[i].kind === 'chest') return true;
    for (let i = 0; i < enemies.count; i++) if (enemies.items[i].elite) return true;
    return false;
  }

  private bosses(m: number) {
    const next = this.nextBoss();
    if (!next) return;
    if (!this.warned && m >= next.at - 4 / 60) {
      this.warned = true;
      this.sim.emit('bossWarn', 0, 0, 0, 0, next.id);
    }
    if (m < next.at) return;
    this.warned = false;
    const p = this.sim.player;
    const over = Math.max(0, this.bossI - this.sim.world.bosses.length + 1);
    const side = this.sim.rng.chance(0.5) ? 1 : -1;
    const late = this.sim.cfg.mode === 'endless' ? 1 + over * 0.6 : 1;
    this.sim.spawnBoss(next.id, p.x + side * (this.sim.halfW * 0.72), p.y - this.sim.halfH * 0.3, late);
    this.bossI++;
    this.bossesOut++;
  }

  /** A boss was beaten. Returns true if that wins the run. */
  bossDown(_id: BossId): boolean {
    this.bossesOut = Math.max(0, this.bossesOut - 1);
    if (this.sim.cfg.mode === 'endless') {
      this.endlessCycle++;
      return false;
    }
    return this.bossI >= this.sim.world.bosses.length && this.bossesOut === 0;
  }

  private spawnCrowd(dt: number, m: number) {
    const sim = this.sim;
    let want = crowdSize(m) * sim.diff.density;
    if (this.bossesOut) want *= 0.5;
    const alive = sim.enemies.count;
    if (alive >= want) return;
    const { base, perMinute, perMissing } = PACE.spawn;
    this.acc += dt * (base + m * perMinute + (want - alive) * perMissing) * sim.diff.density;
    const wave = this.wave();
    while (this.acc >= 1) {
      this.acc -= 1;
      const [id] = sim.rng.weighted(wave.mix, (x) => x[1]);
      const def = enemyById(id);
      const pos = this.edge(POS);
      const n = def.pack ?? 1;
      let front: Enemy | null = null;
      for (let i = 0; i < n; i++) {
        const e = sim.spawnEnemy(id, pos.x + sim.rng.range(-34, 34) * (n > 1 ? 1 : 0), pos.y + sim.rng.range(-34, 34) * (n > 1 ? 1 : 0), false);
        if (e && front && def.ai === 'march') {
          e.lead = front;
          e.leadUid = front.uid;
        }
        front = e;
      }
      if (n > 1) this.acc -= (n - 1) * 0.6;
    }
  }

  /** A random spot just outside the screen. */
  edge(out: { x: number; y: number }): { x: number; y: number } {
    const { player: p, halfW, halfH, rng } = this.sim;
    const w = halfW + 45;
    const h = halfH + 50;
    const r = rng.next() * (w + h) * 2;
    if (r < w * 2) {
      out.x = p.x - w + r;
      out.y = p.y + (rng.chance(0.5) ? h : -h);
    } else {
      out.x = p.x + (rng.chance(0.5) ? w : -w);
      out.y = p.y - h + (r - w * 2);
    }
    if (Math.abs(out.y - p.y) > h) out.y = p.y + rng.range(-h, h);
    return out;
  }

  /** A big, golden version of somebody in the current wave. It carries a treasure chest. */
  elite(): void {
    const sim = this.sim;
    const mix = this.wave().mix.filter(([id]) => !enemyById(id).pack && enemyById(id).ai !== 'egg');
    const [id] = sim.rng.weighted(mix.length ? mix : this.wave().mix, (x) => x[1]);
    const pos = this.edge(POS);
    if (sim.spawnEnemy(id, pos.x, pos.y, true)) sim.emit('eliteIn', pos.x, pos.y);
  }

  /** A whole crowd of small fast ones runs in from one side, or pops up in a circle. */
  private stampede(m: number) {
    const sim = this.sim;
    const p = sim.player;
    const small = { woods: 'acornling', sugar: 'jellybean', bay: 'shrimp', starfall: 'moonmouse' } as const satisfies Record<string, EnemyId>;
    const id = small[sim.world.id];
    const { base, perMinute, max } = PACE.stampede;
    const n = Math.round(Math.min(max, base + m * perMinute) * sim.diff.density);
    const side = sim.rng.next() * TAU;
    for (let i = 0; i < n; i++) {
      const a = side + (sim.rng.next() - 0.5) * 0.9;
      const d = Math.max(sim.halfW, sim.halfH) + 60 + sim.rng.next() * 150;
      if (!sim.spawnEnemy(id, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, false)) break;
    }
    sim.emit('stampede', p.x + Math.cos(side) * 200, p.y + Math.sin(side) * 200);
  }
}

const POS = { x: 0, y: 0 };
