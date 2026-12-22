import { abilityById, type AbilityId } from '../data/abilities';
import { bossById, enemyById, type BossId, type CreatureId, type EnemyId } from '../data/creatures';
import { critterById, type CritterId } from '../data/critters';
import { difficultyById, type DifficultyDef, type DifficultyId } from '../data/difficulty';
import { PACE } from '../data/pace';
import { PERK_IDS, PERK_VALUES, type PerkId } from '../data/perks';
import { worldById, type WorldDef, type WorldId } from '../data/worlds';
import { applyCard, computeStats, dealCards, effective, evolvable, rollChest, type Build, type Card, type ChestReward, type Stats } from './build';
import { Director } from './director';
import { updateEnemies, updateFoeShots, updateZones } from './foes';
import { Grid, type Hits } from './grid';
import { Pool } from './pool';
import { cellHash, Rng } from './rng';
import { tucked, vanished } from './tricks';
import type { Enemy, EventKind, FoeShot, Gem, Pickup, PickupKind, Player, Shot, ShotKind, SimEvent, Weapon, Zone } from './types';
import { echo, updateShots, updateWeapons } from './weapons';

/**
 * One run of Critter Chaos, with no drawing and no sound: the screen, the tests and the balance
 * bot all drive exactly this. It moves in fixed 1/60 s steps and is fully repeatable from a seed.
 *
 * When there is a choice to make (level up) or a chest to open, `modal` is set and the run stands
 * still until `choose` / `closeChest` is called.
 */

export const STEP = 1 / 60;
export const MAX_ENEMIES = 340;
export const PLAYER_R = 15;
export const FEATURE_CELL = 620;
const V = PERK_VALUES;

export type RunMode = 'adventure' | 'endless';

export interface RunConfig {
  critter: CritterId;
  critterLevel: number;
  world: WorldId;
  mode: RunMode;
  difficulty: DifficultyId;
  /** Abilities this child has unlocked. */
  abilities: readonly AbilityId[];
  seed: number;
}

export type Modal = { type: 'level'; level: number; cards: Card[] } | { type: 'chest'; reward: ChestReward; tier: number } | { type: 'perk'; perks: PerkId[] };

export interface RunSummary {
  result: 'victory' | 'defeat' | 'quit';
  time: number;
  pops: number;
  level: number;
  coins: number;
  build: Build;
  /** Damage by ability, for the "star of the run" at the end. */
  dealt: Partial<Record<AbilityId, number>>;
  bosses: BossId[];
  evolutions: AbilityId[];
  perks: PerkId[];
}

const newEnemy = (): Enemy => ({
  uid: 0, alive: false, def: enemyById('slime'), boss: null, elite: false, x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, z: 0, r: 1, hp: 1, maxHp: 1, dmg: 0, speed: 0, xp: 0,
  t: 0, phase: 0, flash: 0, stun: 0, bubbled: 0, flyCd: 0, rollCd: 0, slowT: 0, slowK: 1, dance: 0, state: 0, st: 0, ang: 0, move: null, moveI: 0, reps: 0, tx: 0, ty: 0, sx: 0, sy: 0, fire: 0,
  cx: 0, cy: 0, look: 0, lead: null, leadUid: 0,
});
const newShot = (): Shot => ({ kind: 'acorn', src: 'acorn', evo: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, area: 0, dmg: 0, age: 0, life: 0, pierce: 0, bounce: 0, rot: 0, spin: 0, tick: 0, rate: 0, tint: 0, hits: new Int32Array(8), hitI: 0 });

export class Sim {
  readonly cfg: RunConfig;
  readonly world: WorldDef;
  readonly diff: DifficultyDef;
  readonly rng: Rng;
  t = 0;
  tick = 0;
  /** Half the visible area, in world units; creatures arrive just outside it. */
  halfW = 500;
  halfH = 240;

  readonly player: Player;
  readonly build: Build;
  stats: Stats;
  weapons: Weapon[] = [];

  readonly enemies = new Pool<Enemy>(newEnemy, MAX_ENEMIES);
  readonly shots = new Pool<Shot>(newShot, 420);
  readonly foeShots = new Pool<FoeShot>(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, dmg: 0, life: 0, age: 0, color: '#fff' }), 110);
  readonly gems = new Pool<Gem>(() => ({ x: 0, y: 0, vx: 0, vy: 0, v: 1, tier: 0, pull: false, age: 0 }), 260);
  readonly pickups = new Pool<Pickup>(() => ({ kind: 'coin', x: 0, y: 0, age: 0, tier: 0, pull: false }), 60);
  readonly zones = new Pool<Zone>(() => ({ kind: 'goo', x: 0, y: 0, r: 0, ang: 0, len: 0, age: 0, life: 0, dmg: 0, color: '', fromX: 0, fromY: 0, lob: false }), 120);
  readonly grid = new Grid(MAX_ENEMIES);
  readonly director: Director;

  /** Things that happened since the screen last looked. Objects are reused; read, then `clearEvents`. */
  readonly events: SimEvent[] = Array.from({ length: 400 }, () => ({ k: 'hit' as EventKind, x: 0, y: 0, a: 0, b: 0, s: '' }));
  eventCount = 0;

  modal: Modal | null = null;
  pendingLevels = 0;
  pendingChests: number[] = [];
  /** Boss perks picked in this run, and seconds until the next choice appears (the confetti goes first). */
  perks: PerkId[] = [];
  private pendingPerks = 0;
  private perkWait = 0;
  /** Hits waiting to jump to somebody else (Lightning Jar). Reused, never grows. */
  private jumps = Array.from({ length: 24 }, () => ({ x: 0, y: 0, dmg: 0, uid: 0, src: 'acorn' as AbilityId }));
  private jumpCount = 0;
  private jumping = false;
  private bumpT = 0;
  shuffles = 3;
  state: 'play' | 'winning' | 'over' = 'play';
  result: 'victory' | 'defeat' | null = null;
  winT = 0;
  freeze = 0;

  pops = 0;
  coins = 0;
  /** Creatures popped since the last time the save was updated. */
  tally = new Map<CreatureId, number>();
  met = new Set<CreatureId>();
  dealt: Partial<Record<AbilityId, number>> = {};
  bossesBeaten: BossId[] = [];
  evolutions: AbilityId[] = [];
  private uid = 1;
  private lastTreat = 0;
  private usedFeatures: { cx: number; cy: number; until: number }[] = [];
  /** Powers that are full and have their helper item. */
  private full = 0;
  private announced = 0;
  private lastEvolve = -Infinity;
  /** Damage in the last few seconds, used to give bosses a fair amount of health. */
  dps = 0;
  private dpsAcc = 0;
  /** For tests and the dev console: nothing can hurt the player. */
  god = false;

  constructor(cfg: RunConfig) {
    this.cfg = cfg;
    this.world = worldById(cfg.world);
    this.diff = difficultyById(cfg.difficulty);
    this.rng = new Rng(cfg.seed);
    const c = critterById(cfg.critter);
    this.build = { abilities: [{ id: c.start, level: 1, evolved: false }], passives: [] };
    this.stats = computeStats(cfg.critter, cfg.critterLevel, this.diff, this.build);
    this.player = {
      x: 0, y: 0, vx: 0, vy: 0, face: 1, hp: this.stats.maxHp, moving: false, dirX: 1, dirY: 0, invuln: 1, hurtT: 0, castT: 0, boost: 0, slow: 0,
      shield: 0, shieldMax: 0, xp: 0, level: 1, revives: this.diff.revives,
    };
    this.director = new Director(this);
    this.refresh();
  }

  // ---- Events ---------------------------------------------------------------------------------

  emit(k: EventKind, x: number, y: number, a = 0, b = 0, s = ''): void {
    if (this.eventCount >= this.events.length) return;
    const e = this.events[this.eventCount++];
    e.k = k;
    e.x = x;
    e.y = y;
    e.a = a;
    e.b = b;
    e.s = s;
  }
  clearEvents(): void {
    this.eventCount = 0;
  }

  // ---- The step -------------------------------------------------------------------------------

  /** Move the world on by 1/60 s. `mx, my` is the joystick, each -1..1. */
  step(mx: number, my: number): void {
    if (this.modal || this.state === 'over') return;
    const dt = STEP;
    this.tick++;
    const p = this.player;
    if (this.state === 'winning') {
      this.winStep(dt);
      return;
    }
    this.t += dt;
    if (this.freeze > 0) this.freeze -= dt;
    this.movePlayer(mx, my, dt);
    this.grid.rebuild(this.enemies.items, this.enemies.count, p.x, p.y);
    this.director.update(dt);
    updateWeapons(this, dt);
    updateShots(this, dt);
    this.jumpAround();
    if (this.perks.includes('big')) this.bumpAway(dt);
    updateEnemies(this, dt);
    updateFoeShots(this, dt);
    updateZones(this, dt);
    this.sweep();
    this.updateGems(dt);
    this.updatePickups(dt);
    if (this.tick % 30 === 0) {
      this.dps = this.dps * 0.85 + this.dpsAcc * 2 * 0.15;
      this.dpsAcc = 0;
      const ready = this.readyToEvolve();
      if (ready > this.announced) this.emit('evoReady', p.x, p.y);
      this.announced = ready;
    }
    if (this.perkWait > 0) this.perkWait -= dt;
    this.nextModal();
  }

  private winStep(dt: number) {
    const p = this.player;
    p.moving = false;
    this.winT += dt;
    // everyone left pops like confetti
    if (this.enemies.count && this.tick % 2 === 0) {
      for (let n = 0; n < 3 && this.enemies.count; n++) {
        const i = this.enemies.count - 1;
        const e = this.enemies.items[i];
        e.alive = false;
        this.emit('pop', e.x, e.y, e.r, 0, e.def.color);
        this.enemies.kill(i);
      }
    }
    this.zones.clear();
    this.foeShots.clear();
    for (let i = 0; i < this.gems.count; i++) this.gems.items[i].pull = true;
    this.updateGems(dt);
    this.sweepTreasure(dt);
    if (this.winT > 3.4) {
      this.state = 'over';
      this.result = 'victory';
      this.emit('victory', p.x, p.y);
    }
  }

  /** Winning: whatever is still lying about flies over, so the last boss's acorns are never lost. */
  private sweepTreasure(dt: number) {
    const p = this.player;
    for (let i = this.pickups.count - 1; i >= 0; i--) {
      const k = this.pickups.items[i];
      k.age += dt;
      if (this.winT < 0.5) continue;
      const dx = p.x - k.x;
      const dy = p.y - k.y;
      const d = Math.hypot(dx, dy) || 1;
      const go = Math.max(520, d * 3) * dt;
      if (d > go + 20 && this.winT < 3.2) {
        k.x += (dx / d) * go;
        k.y += (dy / d) * go;
        continue;
      }
      this.pickups.kill(i);
      this.coins += k.kind === 'coin' ? 1 : k.kind === 'chest' ? PACE.chestCoins : 0;
      this.emit('pickup', p.x, p.y, 0, 0, 'coin');
    }
  }

  private movePlayer(mx: number, my: number, dt: number) {
    const p = this.player;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    if (p.boost > 0) p.boost -= dt;
    if (p.slow > 0) p.slow -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.castT > 0) p.castT -= dt;
    const sp = this.stats.speed * (p.boost > 0 ? 1.7 : 1) * (p.slow > 0 ? 0.7 : 1);
    const k = Math.min(1, dt * 14);
    p.vx += (mx * sp - p.vx) * k;
    p.vy += (my * sp - p.vy) * k;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.moving = len > 0.08;
    if (p.moving) {
      p.dirX = mx / (len || 1);
      p.dirY = my / (len || 1);
      if (Math.abs(mx) > 0.12) p.face = mx > 0 ? 1 : -1;
    }
    if (p.hp < this.stats.maxHp) p.hp = Math.min(this.stats.maxHp, p.hp + dt * this.stats.regen);
    this.checkFeatures();
  }

  // ---- Looking for things ---------------------------------------------------------------------

  private near: Enemy[] = [];
  private nearD: number[] = [];
  /** The `n` closest creatures within `range`, nearest first. The list is reused by the next call. */
  nearest(x: number, y: number, range: number, n: number): Enemy[] {
    const h = this.grid.query(x, y, range);
    const out = this.near;
    const ds = this.nearD;
    out.length = 0;
    ds.length = 0;
    for (let i = 0; i < h.n; i++) {
      const e = h.items[i];
      if (tucked(e)) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2 - (e.boss ? e.r * e.r : 0);
      if (out.length === n && d >= ds[n - 1]) continue;
      let j = out.length < n ? out.length : n - 1;
      while (j > 0 && ds[j - 1] > d) {
        out[j] = out[j - 1];
        ds[j] = ds[j - 1];
        j--;
      }
      out[j] = e;
      ds[j] = d;
    }
    return out;
  }

  query(x: number, y: number, r: number): Hits {
    return this.grid.query(x, y, r);
  }

  onScreen(x: number, y: number, pad = 0): boolean {
    return Math.abs(x - this.player.x) < this.halfW + pad && Math.abs(y - this.player.y) < this.halfH + pad;
  }

  // ---- Hitting things ---------------------------------------------------------------------------

  /** Hit one creature. (px, py) is the push. */
  hit(e: Enemy, dmg: number, px: number, py: number, src: AbilityId): void {
    if (!e.alive || vanished(e)) return;
    if (tucked(e) && dmg < e.maxHp) {
      // tonk! The shell slides away, unharmed
      e.kx += px * e.def.push * 0.6;
      e.ky += py * e.def.push * 0.6;
      if (e.flash <= 0) {
        e.flash = 0.04;
        this.emit('tonk', e.x, e.y - e.r * 0.6);
      }
      return;
    }
    const crit = this.rng.chance(this.stats.crit);
    const d = (crit ? dmg * 2 : dmg) * echo(this, src);
    e.hp -= d;
    e.flash = 0.11;
    const push = (e.boss ? 0.02 : e.elite ? e.def.push * 0.35 : e.def.push) * this.stats.push;
    e.kx += px * push;
    e.ky += py * push;
    this.dealt[src] = (this.dealt[src] ?? 0) + d;
    this.dpsAcc += d;
    this.emit('hit', e.x, e.y - e.r * 0.6 - e.z, d, crit ? 1 : 0, src);
    if (this.stats.chill > 0) this.slowDown(e, this.stats.chill, 0.9);
    if (!this.jumping && this.stats.spark > 0 && this.jumpCount < this.jumps.length && this.rng.chance(this.stats.spark)) {
      // it jumps at the end of the step: looking around here would upset whoever is busy hitting
      const j = this.jumps[this.jumpCount++];
      j.x = e.x;
      j.y = e.y;
      j.dmg = dmg * 0.6;
      j.uid = e.uid;
      j.src = src;
    }
    if (e.hp <= 0) this.pop(e);
    else if (e.def.ai === 'hide' && e.state === 0 && !e.boss) {
      e.state = 1;
      e.st = e.elite ? 1 : 1.3;
    }
  }

  /** Makes a creature slower for a while. Bosses don't notice, golden ones only half. */
  slowDown(e: Enemy, amount: number, seconds: number): void {
    if (e.boss) return;
    const k = 1 - amount * (e.elite ? 0.5 : 1);
    e.slowK = e.slowT > 0 ? Math.min(e.slowK, k) : k;
    e.slowT = Math.max(e.slowT, seconds);
  }

  private jumpAround() {
    this.jumping = true;
    for (let i = 0; i < this.jumpCount; i++) {
      const j = this.jumps[i];
      for (const e of this.nearest(j.x, j.y, 150, 3)) {
        if (e.uid === j.uid || !e.alive) continue;
        this.emit('arc', j.x, j.y - 8, e.x, e.y - 8, 'jar');
        this.hit(e, j.dmg, 0, 0, j.src);
        break;
      }
    }
    this.jumpCount = 0;
    this.jumping = false;
  }

  /** Big Friend: small creatures bounce off. */
  private bumpAway(dt: number) {
    this.bumpT -= dt;
    if (this.bumpT > 0) return;
    this.bumpT = 0.1;
    const p = this.player;
    const h = this.grid.query(p.x, p.y, V.bumpRange);
    for (let i = 0; i < h.n; i++) {
      const e = h.items[i];
      if (!e.alive || e.boss || e.elite || e.def.r > 20 || e.rollCd > 0) continue;
      e.rollCd = 0.4;
      const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
      this.hit(e, V.bumpDmg * this.stats.dmg, ((e.x - p.x) / d) * V.bumpPush, ((e.y - p.y) / d) * V.bumpPush, this.build.abilities[0].id);
    }
  }

  /** A boom: hits everything in a circle and pushes it outwards. */
  boom(x: number, y: number, r: number, dmg: number, src: AbilityId, push = 150, evo = false): void {
    const h = this.grid.query(x, y, r);
    for (let i = 0; i < h.n; i++) {
      const e = h.items[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const d = Math.hypot(dx, dy) || 1;
      this.hit(e, dmg, (dx / d) * push, (dy / d) * push, src);
    }
    this.emit('boom', x, y, r, evo ? 1 : 0, src);
  }

  private pop(e: Enemy) {
    e.alive = false;
    const id: CreatureId = e.boss ? e.boss.id : e.def.id;
    this.pops++;
    this.tally.set(id, (this.tally.get(id) ?? 0) + 1);
    if (e.boss) {
      this.bossDown(e);
      return;
    }
    this.emit(e.elite ? 'elitePop' : 'pop', e.x, e.y - e.z, e.r, 0, e.def.color);
    this.dropGem(e.x, e.y, e.xp);
    if (e.elite) {
      this.dropPickup('chest', e.x, e.y, 0);
      for (let i = 0; i < 5; i++) this.dropPickup('coin', e.x + this.rng.range(-40, 40), e.y + this.rng.range(-30, 30));
    } else {
      const r = this.rng.next();
      const nose = this.perks.includes('nose') ? V.nose : 1;
      const coin = 0.025 * nose;
      if (r < coin) this.dropPickup('coin', e.x, e.y);
      else if (this.t - this.lastTreat > 9 / nose) {
        const hurt = this.player.hp < this.stats.maxHp * 0.5;
        if (r < coin + (hurt ? 0.05 : 0.014)) this.treat('heart', e.x, e.y);
        else if (r > 1 - 0.006 * nose) this.treat(this.rng.pick(['magnet', 'bomb', 'snow'] as const), e.x, e.y);
      }
    }
    if (e.def.split) for (let i = 0; i < e.def.split.n; i++) this.spawnEnemy(e.def.split.into, e.x + this.rng.range(-14, 14), e.y + this.rng.range(-14, 14), false);
  }

  private treat(kind: PickupKind, x: number, y: number) {
    this.lastTreat = this.t;
    this.dropPickup(kind, x, y);
  }

  private bossDown(e: Enemy) {
    const boss = e.boss!;
    this.bossesBeaten.push(boss.id);
    this.emit('bossPop', e.x, e.y, e.r, 0, boss.color);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 30 + this.rng.next() * 70;
      this.dropGem(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.8, Math.ceil(needXp(this.player.level) / 13));
    }
    for (let i = 0; i < 10; i++) this.dropPickup('coin', e.x + this.rng.range(-80, 80), e.y + this.rng.range(-60, 60));
    const last = this.director.bossDown(boss.id);
    if (last) {
      this.state = 'winning';
      this.winT = 0;
      this.emit('finalPop', e.x, e.y, e.r, 0, boss.color);
      return;
    }
    this.dropPickup('chest', e.x, e.y, 1);
    this.pendingPerks++;
    this.perkWait = 1.8;
    this.dropPickup('heart', e.x + 50, e.y + 10);
    // its helpers give up too
    for (let i = 0; i < this.enemies.count; i++) {
      const o = this.enemies.items[i];
      if (o.alive && !o.boss && !o.elite && this.onScreen(o.x, o.y, 40)) {
        o.alive = false;
        this.pops++;
        this.tally.set(o.def.id, (this.tally.get(o.def.id) ?? 0) + 1);
        this.emit('pop', o.x, o.y, o.r, 0, o.def.color);
        this.dropGem(o.x, o.y, o.xp);
      }
    }
  }

  private sweep() {
    for (let i = this.enemies.count - 1; i >= 0; i--) if (!this.enemies.items[i].alive) this.enemies.kill(i);
  }

  // ---- Creatures -------------------------------------------------------------------------------

  spawnEnemy(id: EnemyId, x: number, y: number, elite: boolean): Enemy | null {
    const e = this.enemies.spawn();
    if (!e) return null;
    const def = enemyById(id);
    const g = this.director.growth;
    this.resetEnemy(e, x, y);
    e.def = def;
    e.boss = null;
    e.elite = elite;
    e.r = def.r * (elite ? 1.7 : 1);
    e.hp = e.maxHp = def.hp * g.hp * this.world.hp * this.diff.enemyHp * (elite ? 14 : 1);
    e.dmg = def.dmg * g.dmg * this.world.dmg * this.diff.enemyDmg * (elite ? 1.4 : 1);
    e.speed = def.speed * this.diff.enemySpeed * g.speed * this.rng.range(0.9, 1.1) * (elite ? 0.85 : 1);
    e.xp = def.xp * (elite ? 6 : 1);
    this.met.add(id);
    return e;
  }

  spawnBoss(id: BossId, x: number, y: number, hpMul: number): Enemy | null {
    let e = this.enemies.spawn();
    if (!e) {
      // always room for the star of the show
      this.enemies.kill(0);
      e = this.enemies.spawn()!;
    }
    const def = bossById(id);
    this.resetEnemy(e, x, y);
    e.def = enemyById(def.minion);
    e.boss = def;
    e.elite = false;
    e.r = def.r;
    // Bosses read the room a little: never a pushover for a huge build, never a slog for a small one.
    const base = def.hp * hpMul * this.diff.enemyHp;
    e.hp = e.maxHp = Math.round(Math.max(base * 0.7, Math.min(base * 4, this.dps * 22)));
    e.dmg = def.dmg * this.diff.enemyDmg;
    e.speed = def.speed * this.diff.enemySpeed;
    e.xp = 0;
    this.met.add(id);
    this.emit('bossIn', x, y, 0, 0, id);
    return e;
  }

  private resetEnemy(e: Enemy, x: number, y: number) {
    e.uid = this.uid++;
    e.alive = true;
    e.x = x;
    e.y = y;
    e.vx = e.vy = e.kx = e.ky = e.z = 0;
    e.t = this.rng.next() * 10;
    e.phase = this.rng.next();
    e.flash = e.stun = e.bubbled = e.flyCd = e.rollCd = e.slowT = e.dance = 0;
    e.slowK = 1;
    e.state = 0;
    e.st = this.rng.range(0.5, 2);
    e.ang = 0;
    e.move = null;
    e.moveI = 0;
    e.reps = 0;
    e.fire = 0;
    e.look = 0;
    e.lead = null;
  }

  boss(): Enemy | null {
    for (let i = 0; i < this.enemies.count; i++) if (this.enemies.items[i].boss && this.enemies.items[i].alive) return this.enemies.items[i];
    return null;
  }

  // ---- Getting hurt -----------------------------------------------------------------------------

  hurt(dmg: number, fromX: number, fromY: number): void {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'play' || this.god) return;
    if (p.shield > 0) {
      p.shield--;
      p.invuln = 0.7;
      const w = this.weapons.find((x) => x.id === 'bubble');
      this.emit('block', p.x, p.y, w?.s.area ?? 70);
      if (w) this.boom(p.x, p.y, w.s.area * 1.5, w.s.dmg * 1.5, 'bubble', 420, w.evolved);
      return;
    }
    const d = Math.max(dmg * 0.35, dmg - this.stats.armour);
    p.hp -= d;
    p.invuln = this.cfg.difficulty === 'easy' ? 0.95 : 0.6;
    p.hurtT = 0.35;
    const a = Math.atan2(p.y - fromY, p.x - fromX);
    p.vx += Math.cos(a) * 120;
    p.vy += Math.sin(a) * 120;
    this.emit('hurt', p.x, p.y, d);
    if (p.hp > 0) return;
    if (p.revives > 0) {
      p.revives--;
      p.hp = this.stats.maxHp * 0.7;
      p.invuln = 3;
      this.foeShots.clear();
      this.boom(p.x, p.y, 300, 40 * this.stats.dmg, this.build.abilities[0].id, 700, true);
      this.emit('revive', p.x, p.y, p.revives);
      return;
    }
    p.hp = 0;
    this.state = 'over';
    this.result = 'defeat';
    this.emit('defeat', p.x, p.y);
  }

  heal(n: number): void {
    this.player.hp = Math.min(this.stats.maxHp, this.player.hp + n);
  }

  // ---- Stars, treats and chests --------------------------------------------------------------------

  dropGem(x: number, y: number, v: number): void {
    const tierOf = (n: number) => (n >= 24 ? 3 : n >= 7 ? 2 : n >= 2 ? 1 : 0);
    let g = this.gems.spawn();
    if (!g) {
      // Too many on the ground. Use the star that was left furthest behind, so a pop always leaves one where it happened.
      const p = this.player;
      let far = (x - p.x) ** 2 + (y - p.y) ** 2;
      for (let i = 0; i < this.gems.count; i++) {
        const o = this.gems.items[i];
        const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
        if (o.pull || d <= far) continue;
        far = d;
        g = o;
      }
      // the new one would be the furthest itself: nobody is going to miss it
      if (!g) return;
    }
    g.x = x + this.rng.range(-6, 6);
    g.y = y + this.rng.range(-6, 6);
    g.vx = g.vy = 0;
    g.v = v;
    g.tier = tierOf(v);
    g.pull = false;
    g.age = 0;
  }

  dropPickup(kind: PickupKind, x: number, y: number, tier = 0): void {
    const k = this.pickups.spawn();
    if (!k) {
      if (kind === 'chest') this.pendingChests.push(tier);
      return;
    }
    k.kind = kind;
    k.x = x;
    k.y = y;
    k.age = 0;
    k.tier = tier;
    k.pull = false;
  }

  private updateGems(dt: number) {
    const p = this.player;
    const range = this.stats.pickup;
    for (let i = this.gems.count - 1; i >= 0; i--) {
      const g = this.gems.items[i];
      g.age += dt;
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const d2 = dx * dx + dy * dy;
      if (!g.pull) {
        if (d2 < range * range && g.age > 0.18) {
          g.pull = true;
          // a little hop away first, then it zooms in
          const d = Math.sqrt(d2) || 1;
          g.vx = (-dx / d) * 120;
          g.vy = (-dy / d) * 120;
        }
        continue;
      }
      const d = Math.sqrt(d2) || 1;
      const acc = 2600;
      g.vx += (dx / d) * acc * dt;
      g.vy += (dy / d) * acc * dt;
      const drag = Math.max(0, 1 - dt * 4);
      g.vx *= drag;
      g.vy *= drag;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      if (d < 24) {
        this.emit('gem', g.x, g.y, g.tier, g.v);
        this.gainXp(g.v);
        this.gems.kill(i);
      }
    }
  }

  gainXp(v: number): void {
    const p = this.player;
    p.xp += v * this.stats.xp;
    let need = needXp(p.level);
    while (p.xp >= need) {
      p.xp -= need;
      p.level++;
      if (this.state === 'play') this.pendingLevels++;
      need = needXp(p.level);
    }
  }

  private updatePickups(dt: number) {
    const p = this.player;
    for (let i = this.pickups.count - 1; i >= 0; i--) {
      const k = this.pickups.items[i];
      k.age += dt;
      const dx = p.x - k.x;
      const dy = p.y - k.y;
      const d = Math.hypot(dx, dy) || 1;
      if (k.kind === 'coin' && d < this.stats.pickup) k.pull = true;
      if (k.pull) {
        k.x += (dx / d) * 420 * dt;
        k.y += (dy / d) * 420 * dt;
      }
      if (d < PLAYER_R + (k.kind === 'chest' ? 24 : 16) && k.age > 0.3) {
        const { kind, x, y, tier } = k;
        this.pickups.kill(i);
        this.collect(kind, x, y, tier);
      } else if (k.kind === 'coin' && k.age > 40) this.pickups.kill(i);
    }
  }

  private collect(kind: PickupKind, x: number, y: number, tier: number) {
    this.emit('pickup', x, y, tier, 0, kind);
    if (kind === 'coin') this.coins++;
    else if (kind === 'heart') this.heal(this.stats.maxHp * 0.3);
    else if (kind === 'magnet') for (let i = 0; i < this.gems.count; i++) this.gems.items[i].pull = true;
    else if (kind === 'snow') this.freeze = 5;
    else if (kind === 'bomb') {
      for (let i = 0; i < this.enemies.count; i++) {
        const e = this.enemies.items[i];
        if (e.alive && this.onScreen(e.x, e.y, 30)) this.hit(e, e.boss ? e.maxHp * 0.05 : e.elite ? e.maxHp * 0.3 : e.maxHp + 1, 0, 0, this.build.abilities[0].id);
      }
      this.emit('boom', x, y, 460, 1, 'rainbow');
    } else if (kind === 'chest') this.pendingChests.push(tier);
  }

  // ---- Choices ----------------------------------------------------------------------------------

  private nextModal() {
    if (this.modal || this.state !== 'play') return;
    if (this.pendingChests.length) {
      const tier = this.pendingChests.shift()!;
      this.modal = { type: 'chest', tier, reward: rollChest(this.build, this.rng, tier, this.canEvolve()) };
    } else if (this.pendingPerks > 0 && this.perkWait <= 0) {
      this.pendingPerks--;
      const left = PERK_IDS.filter((id) => !this.perks.includes(id));
      for (let i = left.length - 1; i > 0; i--) {
        const j = this.rng.int(i + 1);
        [left[i], left[j]] = [left[j], left[i]];
      }
      if (left.length) this.modal = { type: 'perk', perks: left.slice(0, 3) };
    } else if (this.pendingLevels > 0) {
      this.pendingLevels--;
      this.modal = { type: 'level', level: this.player.level - this.pendingLevels, cards: dealCards(this.build, this.cfg.abilities, this.rng, this.cardCount()) };
      this.emit('levelup', this.player.x, this.player.y, this.player.level);
    }
  }

  /** Deal three different cards (a few times per run). */
  shuffle(): boolean {
    if (this.modal?.type !== 'level' || this.shuffles <= 0) return false;
    this.shuffles--;
    this.modal = { ...this.modal, cards: dealCards(this.build, this.cfg.abilities, this.rng, this.cardCount(), this.modal.cards) };
    return true;
  }

  private cardCount(): number {
    return this.perks.includes('dip') ? V.cards : 3;
  }

  /** Answer a level-up or a boss perk. */
  choose(i: number): void {
    if (this.modal?.type === 'perk') {
      const id = this.modal.perks[i];
      if (!id) return;
      this.modal = null;
      this.addPerk(id);
    } else if (this.modal?.type === 'level') {
      const card = this.modal.cards[i];
      if (!card) return;
      this.modal = null;
      this.take(card);
    } else return;
    // A short moment to breathe, and a gentle shove for anyone standing too close.
    this.player.invuln = Math.max(this.player.invuln, 0.6);
    const h = this.grid.query(this.player.x, this.player.y, 90);
    for (let j = 0; j < h.n; j++) {
      const e = h.items[j];
      const a = Math.atan2(e.y - this.player.y, e.x - this.player.x);
      const push = e.boss ? 0 : 260 * Math.min(1, e.def.push);
      e.kx += Math.cos(a) * push;
      e.ky += Math.sin(a) * push;
    }
    this.nextModal();
  }

  closeChest(): void {
    if (this.modal?.type !== 'chest') return;
    const { reward } = this.modal;
    this.modal = null;
    this.coins += Math.round(reward.coins * (this.perks.includes('nose') ? V.noseChest : 1));
    for (const c of reward.cards) this.take(c);
    if (reward.evolve) this.evolve(reward.evolve);
    this.player.invuln = Math.max(this.player.invuln, 1);
    this.nextModal();
  }

  addPerk(id: PerkId): void {
    if (this.perks.includes(id)) return;
    this.perks.push(id);
    const p = this.player;
    if (id === 'heart') {
      p.revives++;
      p.hp = this.stats.maxHp;
    }
    this.emit('perk', p.x, p.y, 0, 0, id);
  }

  private take(card: Card) {
    const p = this.player;
    if (card.kind === 'snack') this.heal(this.stats.maxHp * 0.4);
    else if (card.kind === 'coins') this.coins += 15;
    else {
      const before = this.stats.maxHp;
      applyCard(this.build, card);
      this.refresh();
      if (this.stats.maxHp > before) p.hp += this.stats.maxHp - before;
      this.emit('upgrade', p.x, p.y, 0, 0, card.id);
    }
  }

  evolve(id: AbilityId): void {
    const a = this.build.abilities.find((x) => x.id === id);
    if (!a || a.evolved) return;
    a.evolved = true;
    this.lastEvolve = this.t;
    this.evolutions.push(id);
    this.refresh();
    const p = this.player;
    // Show off straight away.
    this.boom(p.x, p.y, 340, 60 * this.stats.dmg, id, 500, true);
    p.invuln = 1.6;
    this.emit('evolve', p.x, p.y, 0, 0, abilityById(id).evo.name);
  }

  /** Rework every number after the build changes. */
  refresh(): void {
    this.stats = computeStats(this.cfg.critter, this.cfg.critterLevel, this.diff, this.build);
    for (const a of this.build.abilities) {
      let w = this.weapons.find((x) => x.id === a.id);
      if (!w) {
        w = { id: a.id, level: a.level, evolved: a.evolved, s: effective(a.id, a.level, a.evolved, this.stats), cd: 0.25, t: 0, tick: 0, queue: 0, queueT: 0, ang: 0, on: true, friends: [] };
        this.weapons.push(w);
      }
      w.level = a.level;
      w.evolved = a.evolved;
      w.s = effective(a.id, a.level, a.evolved, this.stats);
      if (a.id === 'bubble') {
        const max = a.evolved ? 3 : 1;
        if (this.player.shieldMax < max) this.player.shield = max;
        this.player.shieldMax = max;
      }
    }
    this.full = evolvable(this.build).length;
  }

  /** Evolutions are spaced out, so that each one is a big moment. */
  canEvolve(): boolean {
    return this.t >= PACE.evolveFrom && this.t - this.lastEvolve >= PACE.evolveGap;
  }
  /** How many powers would evolve from a chest right now. */
  readyToEvolve(): number {
    return this.canEvolve() ? this.full : 0;
  }

  // ---- Ground features ------------------------------------------------------------------------------

  private checkFeatures() {
    const kind = this.world.feature.kind;
    if (kind === 'river' || this.tick % 4) return;
    const p = this.player;
    const cx = Math.floor(p.x / FEATURE_CELL);
    const cy = Math.floor(p.y / FEATURE_CELL);
    const f = featureAt(cx, cy);
    if (!f || Math.hypot(f.x - p.x, f.y - p.y) > 36 || this.featureUsed(cx, cy)) return;
    this.usedFeatures = this.usedFeatures.filter((u) => u.until > this.t);
    this.usedFeatures.push({ cx, cy, until: this.t + (kind === 'boost' ? 3 : 45) });
    if (kind === 'boost') p.boost = 1.6;
    else if (kind === 'heal') this.heal(this.stats.maxHp * 0.25);
    else if (kind === 'magnet') {
      for (let i = 0; i < this.gems.count; i++) {
        const g = this.gems.items[i];
        if (Math.hypot(g.x - p.x, g.y - p.y) < 700) g.pull = true;
      }
    }
    this.emit('feature', f.x, f.y, 0, 0, kind);
  }

  featureUsed(cx: number, cy: number): boolean {
    return this.usedFeatures.some((u) => u.cx === cx && u.cy === cy && u.until > this.t);
  }

  // ---- Shots ------------------------------------------------------------------------------------

  shoot(kind: ShotKind, src: AbilityId, evo: boolean, x: number, y: number, vx: number, vy: number, r: number, dmg: number, life: number): Shot | null {
    const s = this.shots.spawn();
    if (!s) return null;
    s.kind = kind;
    s.src = src;
    s.evo = evo;
    s.x = x;
    s.y = y;
    s.z = s.vz = 0;
    s.vx = vx;
    s.vy = vy;
    s.r = r;
    s.area = 0;
    s.dmg = dmg;
    s.age = 0;
    s.life = life;
    s.pierce = s.bounce = 0;
    s.rot = this.rng.next() * 6.28;
    s.spin = s.tick = s.rate = 0;
    s.tint = this.rng.int(6);
    s.hits.fill(0);
    s.hitI = 0;
    return s;
  }

  // ---- The end ------------------------------------------------------------------------------------

  summary(): RunSummary {
    return {
      // once the last boss has popped it is a win, even if the party is cut short
      result: this.result ?? (this.state === 'winning' ? 'victory' : 'quit'),
      time: this.t,
      pops: this.pops,
      level: this.player.level,
      coins: this.coins,
      build: this.build,
      dealt: this.dealt,
      bosses: [...this.bossesBeaten],
      evolutions: [...this.evolutions],
      perks: [...this.perks],
    };
  }
}

/** Experience needed to go from `level` to the next one. */
export function needXp(level: number): number {
  const { base, perLevel, perLevelSq } = PACE.xp;
  return Math.floor(base + level * perLevel + level ** 2 * perLevelSq);
}

/** The ground feature in a map cell, if it has one. */
export function featureAt(cx: number, cy: number): { x: number; y: number } | null {
  if (cellHash(cx, cy, 91) > 0.5) return null;
  if (cx === 0 && cy === 0) return null;
  return { x: (cx + 0.2 + cellHash(cx, cy, 92) * 0.6) * FEATURE_CELL, y: (cy + 0.2 + cellHash(cx, cy, 93) * 0.6) * FEATURE_CELL };
}
