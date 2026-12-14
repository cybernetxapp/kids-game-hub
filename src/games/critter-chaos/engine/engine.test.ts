import { ABILITIES, ABILITY_IDS, abilityById, baseStats, MAX_ABILITY_LEVEL, type AbilityId } from '../data/abilities';
import { BOSSES, bossById, ENEMIES, enemyById } from '../data/creatures';
import { CRITTER_IDS, critterById } from '../data/critters';
import { difficultyById } from '../data/difficulty';
import { PACE } from '../data/pace';
import { maxPassiveLevel, PASSIVE_IDS, PASSIVES, type PassiveId } from '../data/passives';
import { WORLD_IDS, WORLDS } from '../data/worlds';
import { playRun } from './bot';
import { ABILITY_SLOTS, applyCard, computeStats, dealCards, effective, evolvable, PASSIVE_SLOTS, possibleCards, rollChest, type Build } from './build';
import { Grid } from './grid';
import { Pool } from './pool';
import { Rng } from './rng';
import { MAX_ENEMIES, needXp, Sim, STEP, type RunConfig } from './sim';
import type { Enemy } from './types';

const cfg = (p: Partial<RunConfig> = {}): RunConfig => ({ critter: 'nutty', critterLevel: 1, world: 'woods', mode: 'adventure', difficulty: 'normal', abilities: ABILITY_IDS, seed: 7, ...p });
const build = (a: Partial<Record<AbilityId, number>>, p: Partial<Record<PassiveId, number>> = {}): Build => ({
  abilities: Object.entries(a).map(([id, level]) => ({ id: id as AbilityId, level, evolved: false })),
  passives: Object.entries(p).map(([id, level]) => ({ id: id as PassiveId, level })),
});
/** Stops the director so a test has the arena to itself. */
function quiet(sim: Sim): Sim {
  sim.director.update = () => {};
  return sim;
}
function steps(sim: Sim, n: number, mx = 0, my = 0) {
  for (let i = 0; i < n; i++) {
    sim.step(mx, my);
    if (sim.modal?.type === 'level') sim.choose(0);
    else if (sim.modal) sim.closeChest();
  }
}
function until(sim: Sim, done: () => boolean, max = 600) {
  for (let i = 0; i < max && !done(); i++) sim.step(0, 0);
  return done();
}
const alive = (sim: Sim) => sim.enemies.items.slice(0, sim.enemies.count).filter((e) => e.alive);
const events = (sim: Sim) => sim.events.slice(0, sim.eventCount).map((e) => e.k);

describe('pieces', () => {
  it('recycles pooled objects instead of making new ones', () => {
    let made = 0;
    const pool = new Pool(() => ({ n: ++made }), 3);
    const a = pool.spawn();
    pool.spawn();
    pool.spawn();
    expect(pool.spawn()).toBeNull();
    pool.kill(0);
    expect(pool.count).toBe(2);
    expect(pool.spawn()).toBe(a);
    expect(made).toBe(3);
  });

  it('finds exactly the same creatures as checking every one of them', () => {
    const rng = new Rng(3);
    const list = Array.from({ length: 300 }, () => ({ x: rng.range(-1400, 1400), y: rng.range(-1200, 1200), r: rng.range(8, 40), alive: rng.chance(0.9), boss: null }) as unknown as Enemy);
    const grid = new Grid(MAX_ENEMIES);
    grid.rebuild(list, list.length, 0, 0);
    for (let i = 0; i < 60; i++) {
      const [x, y, r] = [rng.range(-900, 900), rng.range(-700, 700), rng.range(5, 260)];
      const hits = grid.query(x, y, r);
      const got = new Set(hits.items.slice(0, hits.n));
      const want = new Set(list.filter((e) => e.alive && Math.hypot(e.x - x, e.y - y) < r + e.r));
      expect(got).toEqual(want);
      expect(hits.n).toBe(got.size);
    }
  });

  it('plays the same run twice from the same seed', () => {
    const run = () => {
      const s = new Sim(cfg({ seed: 99 }));
      playRun(s, 'good', 5, 1.5);
      return [s.pops, s.player.x, s.player.hp, s.coins];
    };
    expect(run()).toEqual(run());
  });
});

describe('game data', () => {
  it('has four critters, ten abilities and four worlds, each with its own look and boss', () => {
    expect(CRITTER_IDS).toHaveLength(4);
    expect(ABILITIES).toHaveLength(10);
    expect(WORLDS).toHaveLength(4);
    expect(new Set(WORLDS.map((w) => w.bosses.at(-1)!.id)).size).toBe(4);
    expect(new Set(CRITTER_IDS.map((c) => critterById(c).start)).size).toBe(4);
  });
  it('gives every ability six levels and an evolution with its own helper item', () => {
    for (const a of ABILITIES) {
      expect(a.levels).toHaveLength(MAX_ABILITY_LEVEL);
      expect(PASSIVE_IDS).toContain(a.evo.needs);
      for (const l of a.levels) expect(l.text.length).toBeGreaterThan(3);
    }
    expect(new Set(ABILITIES.map((a) => a.evo.needs)).size).toBe(ABILITIES.length);
    expect(new Set(ABILITIES.map((a) => a.evo.name)).size).toBe(ABILITIES.length);
  });
  it('makes each level of each ability stronger than the last', () => {
    const score = (id: AbilityId, l: number, evo = false) => {
      const s = baseStats(abilityById(id), l, evo);
      return (s.dmg * s.count * s.area * (1 + s.pierce) * (1 + s.bounce * 0.5) * Math.max(0.5, s.dur)) / s.cd;
    };
    // the bubble's "dur" is its refill time, so it is checked separately
    for (const id of ABILITY_IDS.filter((x) => x !== 'bubble')) {
      for (let l = 2; l <= MAX_ABILITY_LEVEL; l++) expect(score(id, l), `${id} level ${l}`).toBeGreaterThan(score(id, l - 1));
      expect(score(id, MAX_ABILITY_LEVEL, true), `${id} evolved`).toBeGreaterThan(score(id, MAX_ABILITY_LEVEL));
    }
  });
  it('only uses creatures that exist, and uses all of them somewhere', () => {
    const used = new Set(WORLDS.flatMap((w) => w.waves.flatMap((v) => v.mix.map(([id]) => id))));
    for (const id of used) expect(enemyById(id)).toBeDefined();
    const born = new Set(ENEMIES.map((e) => e.split?.into).filter(Boolean));
    for (const b of BOSSES) born.add(b.minion);
    for (const e of ENEMIES) expect(used.has(e.id) || born.has(e.id), e.id).toBe(true);
  });
});

describe('moving', () => {
  it('moves where the stick points, at the same speed in every direction', () => {
    const a = quiet(new Sim(cfg()));
    const b = quiet(new Sim(cfg()));
    steps(a, 120, 1, 0);
    steps(b, 120, 1, 1);
    expect(a.player.x).toBeGreaterThan(200);
    expect(Math.abs(a.player.y)).toBeLessThan(1);
    expect(Math.hypot(b.player.x, b.player.y)).toBeCloseTo(a.player.x, 0);
    expect(a.player.face).toBe(1);
    steps(a, 10, -1, 0);
    expect(a.player.face).toBe(-1);
  });
  it('goes slower with a small push, and stops when you let go', () => {
    const a = quiet(new Sim(cfg()));
    steps(a, 60, 0.4, 0);
    const slow = a.player.vx;
    steps(a, 60, 1, 0);
    expect(slow).toBeLessThan(a.player.vx * 0.5);
    steps(a, 60);
    expect(Math.abs(a.player.vx)).toBeLessThan(1);
  });
  it('makes boots faster', () => {
    const d = difficultyById('normal');
    expect(computeStats('nutty', 1, d, build({}, { boots: 2 })).speed).toBeGreaterThan(computeStats('nutty', 1, d, build({})).speed);
  });
});

describe('attacks', () => {
  it('aims at the closest critter first', () => {
    const s = quiet(new Sim(cfg()));
    s.spawnEnemy('slime', 400, 0, false);
    const close = s.spawnEnemy('slime', -150, 0, false)!;
    s.grid.rebuild(s.enemies.items, s.enemies.count, 0, 0);
    expect(s.nearest(0, 0, 600, 1)[0]).toBe(close);
    expect(s.nearest(0, 0, 100, 5)).toHaveLength(0);
  });

  for (const evolved of [false, true])
    it.each(ABILITY_IDS)(`%s hurts critters by itself${evolved ? ' once evolved' : ''}`, (id) => {
      const s = quiet(new Sim(cfg()));
      s.build.abilities.splice(0, 1, { id, level: evolved ? MAX_ABILITY_LEVEL : 1, evolved });
      s.weapons.length = 0;
      s.refresh();
      s.god = true;
      for (let i = 0; i < 1500; i++) {
        // a steady supply of visitors from every side
        if (i % 25 === 0) {
          const a = i * 0.7;
          const e = s.spawnEnemy('slime', s.player.x + Math.cos(a) * 210, s.player.y + Math.sin(a) * 160, false);
          if (e) e.hp = e.maxHp = 60;
        }
        s.step(Math.cos(i / 90) * 0.5, Math.sin(i / 90) * 0.5);
        if (s.modal) s.choose(0);
        s.clearEvents();
      }
      // the bubble only fights back when bumped, so bump it
      if (id === 'bubble' && !s.dealt.bubble) {
        s.god = false;
        s.player.invuln = 0;
        s.player.shield = Math.max(1, s.player.shield);
        s.spawnEnemy('slime', s.player.x + 30, s.player.y, false);
        s.grid.rebuild(s.enemies.items, s.enemies.count, s.player.x, s.player.y);
        s.hurt(5, s.player.x + 10, s.player.y);
      }
      expect(s.dealt[id] ?? 0).toBeGreaterThan(0);
    });

  it('keeps every shot, spark and critter inside its limit', () => {
    const s = new Sim(cfg({ world: 'starfall', difficulty: 'challenge', mode: 'endless' }));
    s.god = true;
    playRun(s, 'good', 1, 7);
    expect(s.enemies.items.length).toBeLessThanOrEqual(s.enemies.max);
    expect(s.shots.items.length).toBeLessThanOrEqual(s.shots.max);
    expect(s.gems.items.length).toBeLessThanOrEqual(s.gems.max);
  }, 60_000);
});

describe('upgrades', () => {
  it('deals three different useful cards, always with an attack while one is left', () => {
    const rng = new Rng(1);
    for (let i = 0; i < 200; i++) {
      const b = build({ acorn: 1 + (i % MAX_ABILITY_LEVEL), leaf: 2 }, i % 2 ? { wind: 1 } : {});
      const cards = dealCards(b, ABILITY_IDS, rng);
      expect(cards).toHaveLength(3);
      expect(new Set(cards.map((c) => JSON.stringify(c))).size).toBe(3);
      expect(cards.some((c) => c.kind === 'ability')).toBe(true);
    }
  });
  it('never offers something full, locked or that will not fit', () => {
    const full = build({ acorn: 6, leaf: 6, star: 6, berry: 6, rainbow: 3 }, { wind: 3, power: 1, boots: 1, pearl: 1, crown: 1 });
    for (const { card } of possibleCards(full, ABILITY_IDS)) {
      if (card.kind === 'ability') expect(card.id).toBe('rainbow');
      if (card.kind === 'passive') {
        expect(card.isNew).toBe(false);
        expect(card.id).not.toBe('wind');
      }
    }
    for (const { card } of possibleCards(build({ acorn: 1 }), ['acorn', 'leaf'])) if (card.kind === 'ability') expect(['acorn', 'leaf']).toContain(card.id);
  });
  it('falls back to a snack and shiny acorns when everything is full', () => {
    const b: Build = { abilities: ABILITY_IDS.slice(0, ABILITY_SLOTS).map((id) => ({ id, level: MAX_ABILITY_LEVEL, evolved: true })), passives: PASSIVE_IDS.slice(0, PASSIVE_SLOTS).map((id) => ({ id, level: maxPassiveLevel(id) })) };
    expect(dealCards(b, ABILITY_IDS, new Rng(1)).map((c) => c.kind).sort()).toEqual(['coins', 'snack']);
  });
  it('keeps to the number of slots', () => {
    const b = build({});
    for (const id of ABILITY_IDS) applyCard(b, { kind: 'ability', id, level: 1, isNew: true, combo: false });
    for (const id of PASSIVE_IDS) applyCard(b, { kind: 'passive', id, level: 1, isNew: true, combo: false });
    expect(b.abilities).toHaveLength(ABILITY_SLOTS);
    expect(b.passives).toHaveLength(PASSIVE_SLOTS);
  });
  it.each(PASSIVES.map((p) => p.id))('%s changes something for the better', (id) => {
    const d = difficultyById('normal');
    const without = computeStats('nutty', 1, d, build({ acorn: 1 }));
    const withIt = computeStats('nutty', 1, d, build({ acorn: 1 }, { [id]: 1 }));
    expect(withIt).not.toEqual(without);
    for (const k of Object.keys(without) as (keyof typeof without)[]) expect(withIt[k], k).toBeGreaterThanOrEqual(without[k]);
  });
  it('adds helper items to abilities', () => {
    const d = difficultyById('normal');
    const plain = effective('acorn', 1, false, computeStats('bubbles', 1, d, build({})));
    const strong = effective('acorn', 1, false, computeStats('bubbles', 1, d, build({}, { power: 2, wind: 2 })));
    expect(strong.dmg).toBeGreaterThan(plain.dmg);
    expect(strong.cd).toBeLessThan(plain.cd);
  });
});

describe('experience', () => {
  it('needs more for each level', () => {
    for (let l = 1; l < 60; l++) expect(needXp(l + 1)).toBeGreaterThanOrEqual(needXp(l));
  });
  it('pulls in stars, levels up and waits for a choice', () => {
    const s = quiet(new Sim(cfg()));
    s.dropGem(60, 0, needXp(1) + 1);
    expect(until(s, () => !!s.modal)).toBe(true);
    expect(s.player.level).toBe(2);
    const t = s.t;
    s.step(1, 0);
    expect(s.t).toBe(t);
    expect(s.modal).toMatchObject({ type: 'level', level: 2 });
    s.choose(7);
    expect(s.modal).not.toBeNull();
    s.choose(0);
    expect(s.modal).toBeNull();
    s.step(1, 0);
    expect(s.t).toBeGreaterThan(t);
  });
  it('asks once for every level gained at once', () => {
    const s = quiet(new Sim(cfg()));
    s.gainXp(needXp(1) + needXp(2) + needXp(3) + 0.5);
    s.step(0, 0);
    for (const level of [2, 3, 4]) {
      expect(s.modal).toMatchObject({ type: 'level', level });
      s.choose(0);
    }
    expect(s.modal).toBeNull();
  });
  it('shuffles to different cards a few times', () => {
    const s = quiet(new Sim(cfg()));
    s.gainXp(needXp(1));
    s.step(0, 0);
    const n = s.shuffles;
    for (let i = 0; i < n; i++) expect(s.shuffle()).toBe(true);
    expect(s.shuffle()).toBe(false);
  });
  it('reaches further with the clover', () => {
    const d = difficultyById('normal');
    expect(computeStats('nutty', 1, d, build({}, { clover: 2 })).pickup).toBeGreaterThan(computeStats('nutty', 1, d, build({})).pickup);
  });
});

describe('evolutions', () => {
  it('needs full power and the matching helper item', () => {
    expect(evolvable(build({ leaf: 6 }))).toEqual([]);
    expect(evolvable(build({ leaf: 5 }, { wind: 1 }))).toEqual([]);
    expect(evolvable(build({ leaf: 6 }, { power: 1 }))).toEqual([]);
    expect(evolvable(build({ leaf: 6 }, { wind: 1 }))).toEqual(['leaf']);
  });
  it.each(ABILITY_IDS)('%s evolves from a chest', (id) => {
    const s = quiet(new Sim(cfg()));
    s.t = PACE.evolveFrom;
    s.build.abilities = [{ id, level: MAX_ABILITY_LEVEL, evolved: false }];
    s.build.passives = [{ id: abilityById(id).evo.needs, level: 1 }];
    s.weapons.length = 0;
    s.refresh();
    s.dropPickup('chest', 0, 0, 0);
    expect(until(s, () => s.modal?.type === 'chest')).toBe(true);
    expect(s.modal).toMatchObject({ reward: { evolve: id } });
    s.closeChest();
    expect(s.build.abilities[0].evolved).toBe(true);
    expect(s.evolutions).toEqual([id]);
    expect(s.weapons.find((w) => w.id === id)!.evolved).toBe(true);
    expect(events(s)).toContain('evolve');
    // once is enough
    s.evolve(id);
    expect(s.evolutions).toHaveLength(1);
  });
  it('otherwise fills chests with upgrades for things you already have', () => {
    const rng = new Rng(4);
    for (let i = 0; i < 100; i++) {
      const r = rollChest(build({ acorn: 2, leaf: 1 }, { boots: 1 }), rng, i % 2);
      expect(r.evolve).toBeNull();
      expect(r.cards.length).toBeGreaterThan(0);
      for (const c of r.cards) expect(c.kind === 'ability' || c.kind === 'passive' ? ['acorn', 'leaf', 'boots'].includes(c.id) : false).toBe(true);
    }
  });
  it('spaces evolutions out, and gives an upgrade until it is time for the next one', () => {
    const s = quiet(new Sim(cfg()));
    s.build.abilities = [{ id: 'leaf', level: MAX_ABILITY_LEVEL, evolved: false }, { id: 'acorn', level: MAX_ABILITY_LEVEL, evolved: false }, { id: 'star', level: 1, evolved: false }];
    s.build.passives = [{ id: 'wind', level: 1 }, { id: 'power', level: 1 }];
    s.refresh();
    const open = () => {
      s.dropPickup('chest', s.player.x, s.player.y, 0);
      expect(until(s, () => s.modal?.type === 'chest')).toBe(true);
      s.closeChest();
      return s.evolutions.length;
    };
    const told = () => events(s).filter((k) => k === 'evoReady').length;
    s.t = PACE.evolveFrom - 20;
    expect(s.readyToEvolve()).toBe(0);
    expect(open()).toBe(0);
    expect(told()).toBe(0);
    s.t = PACE.evolveFrom;
    steps(s, 40);
    expect(told()).toBe(1);
    expect(open()).toBe(1);
    expect(s.readyToEvolve()).toBe(0);
    expect(open()).toBe(1);
    s.t += PACE.evolveGap;
    expect(s.readyToEvolve()).toBe(1);
    expect(open()).toBe(2);
  });
  it('puts one upgrade in a golden critter chest and two in a boss chest', () => {
    const rng = new Rng(9);
    for (let i = 0; i < 40; i++) {
      expect(rollChest(build({ acorn: 1, leaf: 1 }), rng, 0).cards).toHaveLength(PACE.chest);
      expect(rollChest(build({ acorn: 1, leaf: 1 }), rng, 1).cards).toHaveLength(PACE.bossChest);
    }
    expect(rollChest(build({ leaf: MAX_ABILITY_LEVEL }, { wind: 1 }), rng, 0, false).evolve).toBeNull();
  });
  it('sends a chest when an evolution is ready', () => {
    const s = new Sim(cfg());
    s.god = true;
    s.t = PACE.evolveFrom;
    s.build.abilities = [{ id: 'leaf', level: MAX_ABILITY_LEVEL, evolved: false }];
    s.build.passives = [{ id: 'wind', level: 1 }];
    s.refresh();
    let elite = false;
    for (let i = 0; i < 60 * 30 && !elite; i++) {
      steps(s, 1);
      elite = alive(s).some((e) => e.elite) || s.build.abilities[0].evolved;
    }
    expect(elite).toBe(true);
    expect(s.t - PACE.evolveFrom).toBeLessThan(25);
  });
});

describe('critters and bosses', () => {
  it('brings more and tougher critters as time goes on', () => {
    const s = new Sim(cfg());
    s.god = true;
    const at: number[] = [];
    const hp: number[] = [];
    for (let m = 0; m < 3; m++) {
      playRun(s, 'good', 2, m + 1);
      at.push(s.enemies.count);
      hp.push(s.director.growth.hp);
    }
    expect(Math.max(...at)).toBeGreaterThan(20);
    expect(hp[2]).toBeGreaterThan(hp[0]);
  });
  it('gives golden critters more health and a chest', () => {
    const s = quiet(new Sim(cfg()));
    const e = s.spawnEnemy('slime', 300, 0, true)!;
    const plain = s.spawnEnemy('slime', -300, 0, false)!;
    expect(e.maxHp).toBeGreaterThan(plain.maxHp * 8);
    s.hit(e, 1e6, 0, 0, 'acorn');
    expect(s.pickups.items.slice(0, s.pickups.count).map((p) => p.kind)).toContain('chest');
  });
  it('splits the ones that split', () => {
    const s = quiet(new Sim(cfg()));
    const def = ENEMIES.find((e) => e.split)!;
    s.hit(s.spawnEnemy(def.id, 300, 0, false)!, 1e6, 0, 0, 'acorn');
    expect(alive(s).filter((e) => e.def.id === def.split!.into)).toHaveLength(def.split!.n);
  });
  it('warns before a boss arrives', () => {
    const s = new Sim(cfg());
    s.god = true;
    s.t = s.world.bosses[0].at * 60 - 4.5;
    const seen: string[] = [];
    for (let i = 0; i < 60 * 6; i++) {
      s.step(0, 0);
      if (s.modal) s.choose(0);
      seen.push(...events(s).filter((k) => k === 'bossWarn' || k === 'bossIn'));
      s.clearEvents();
    }
    expect(seen).toEqual(['bossWarn', 'bossIn']);
    expect(s.boss()?.boss?.id).toBe(s.world.bosses[0].id);
  });
  it.each(BOSSES.map((b) => b.id))('%s uses all its moves without any trouble', (id) => {
    const s = quiet(new Sim(cfg()));
    s.god = true;
    const b = s.spawnBoss(id, 250, 0, 1)!;
    const moves = new Set<string>();
    for (let i = 0; i < 60 * 45; i++) {
      b.hp = b.maxHp;
      s.step(Math.cos(i / 80), Math.sin(i / 80));
      if (b.move) moves.add(b.move);
      if (s.modal) s.choose(0);
      s.clearEvents();
      if (![b.x, b.y, s.player.x].every(Number.isFinite)) throw new Error(`${id} got lost`);
    }
    expect(moves.size).toBe(new Set(bossById(id).moves).size);
  });
});

describe('getting bumped', () => {
  it('loses health, then is safe for a moment', () => {
    const s = quiet(new Sim(cfg()));
    s.player.invuln = 0;
    s.hurt(10, 5, 0);
    const hp = s.player.hp;
    expect(hp).toBeLessThan(s.stats.maxHp);
    s.hurt(10, 5, 0);
    expect(s.player.hp).toBe(hp);
  });
  it('gives second chances on easy, then ends the run kindly', () => {
    const s = quiet(new Sim(cfg({ difficulty: 'easy' })));
    const chances = s.player.revives;
    expect(chances).toBeGreaterThan(0);
    for (let i = 0; i < chances; i++) {
      s.player.invuln = 0;
      s.hurt(9999, 1, 0);
      expect(s.state).toBe('play');
      expect(s.player.hp).toBeGreaterThan(0);
    }
    s.player.invuln = 0;
    s.hurt(9999, 1, 0);
    expect(s.result).toBe('defeat');
    const t = s.t;
    s.step(1, 1);
    expect(s.t).toBe(t);
  });
  it('can use a second chance while shots are flying everywhere', () => {
    const s = quiet(new Sim(cfg({ difficulty: 'easy' })));
    for (let i = 0; i < 40; i++) {
      const f = s.foeShots.spawn()!;
      Object.assign(f, { x: (i % 5) - 2, y: 0, vx: 0, vy: 0, r: 8, dmg: 9999, life: 5, age: 0 });
    }
    s.player.invuln = 0;
    expect(() => steps(s, 30)).not.toThrow();
    expect(s.player.revives).toBeLessThan(difficultyById('easy').revives);
  });
  it('is gentler on easy than on challenge', () => {
    const e = difficultyById('easy');
    const c = difficultyById('challenge');
    expect(e.enemyDmg).toBeLessThan(c.enemyDmg);
    expect(e.enemyHp).toBeLessThan(c.enemyHp);
    expect(e.revives).toBeGreaterThan(c.revives);
  });
});

describe('pace', () => {
  it.each([['kid', 'easy'], ['kid', 'normal'], ['good', 'normal']] as const)('a %s on %s is neither rushed nor swamped', (skill, difficulty) => {
    const runs = [1, 2, 3, 4, 5].map((seed) => {
      const s = new Sim(cfg({ difficulty, seed: seed * 23 }));
      return playRun(s, skill, seed);
    });
    const mid = (f: (r: (typeof runs)[number]) => number) => runs.map(f).sort((a, b) => a - b)[2];
    // a choice every ten seconds or so, not every few
    expect(mid((r) => r.levelAt[0])).toBeLessThanOrEqual(5);
    expect(mid((r) => r.levelAt[1])).toBeLessThanOrEqual(10);
    expect(mid((r) => r.level)).toBeGreaterThan(20);
    expect(mid((r) => r.level)).toBeLessThan(36);
    // the first evolution is a highlight in the middle of the run, with time left to enjoy it
    for (const r of runs) if (r.firstEvolution !== null) expect(r.firstEvolution).toBeGreaterThanOrEqual(PACE.evolveFrom);
    expect(mid((r) => r.firstEvolution ?? 999)).toBeLessThan(5.5 * 60);
    expect(mid((r) => r.evolutions.length)).toBeLessThanOrEqual(4);
    expect(mid((r) => r.maxEnemies)).toBeLessThan(170);
  }, 60_000);
});

describe('winning', () => {
  it('wins when the last boss pops, and only then', () => {
    const s = quiet(new Sim(cfg()));
    const real = new Sim(cfg());
    s.director.bossDown = (id) => id === real.world.bosses.at(-1)!.id;
    s.hit(s.spawnBoss(s.world.bosses[0].id, 200, 0, 1)!, 1e9, 0, 0, 'acorn');
    expect(s.state).toBe('play');
    s.hit(s.spawnBoss(s.world.bosses.at(-1)!.id, 200, 0, 1)!, 1e9, 0, 0, 'acorn');
    expect(s.state).toBe('winning');
    // nothing can spoil it now
    s.player.invuln = 0;
    s.hurt(9999, 0, 0);
    expect(until(s, () => s.state === 'over')).toBe(true);
    expect(s.result).toBe('victory');
    expect(s.summary().result).toBe('victory');
  });
  it('can be won by a young player on easy in the first world', () => {
    let wins = 0;
    for (let seed = 1; seed <= 4; seed++) wins += playRun(new Sim(cfg({ difficulty: 'easy', abilities: ['acorn', 'leaf', 'rainbow', 'star', 'bubble', 'berry'], seed: seed * 31 })), 'kid', seed).won ? 1 : 0;
    expect(wins).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('cannot be won by standing still', () => {
    expect(playRun(new Sim(cfg({ seed: 11 })), 'still', 1).won).toBe(false);
  }, 60_000);
  it.each(WORLD_IDS)('%s can be finished by a good player, with evolutions on the way', (world) => {
    let best = { won: false, evolutions: [] as string[] };
    for (let seed = 1; seed <= 5 && !(best.won && best.evolutions.length); seed++) best = playRun(new Sim(cfg({ world, critterLevel: 4, seed: seed * 17 })), 'good', seed);
    expect(best.won).toBe(true);
    expect(best.evolutions.length).toBeGreaterThan(0);
  }, 60_000);
  it('keeps going in Endless Chaos with more and more bosses', () => {
    const s = new Sim(cfg({ mode: 'endless' }));
    s.god = true;
    playRun(s, 'good', 1, 11);
    expect(s.t).toBeGreaterThan(650);
    expect(s.state).toBe('play');
    expect(s.bossesBeaten.length).toBeGreaterThan(s.world.bosses.length);
  }, 60_000);
});

describe('speed', () => {
  it('handles a full crowd with time to spare', () => {
    const s = new Sim(cfg({ world: 'starfall', mode: 'endless', difficulty: 'challenge' }));
    s.god = true;
    playRun(s, 'good', 3, 6);
    while (s.enemies.count < 300) s.spawnEnemy('slime', s.player.x + s.rng.range(-500, 500), s.player.y + s.rng.range(-300, 300), false);
    const t0 = performance.now();
    const n = 300;
    for (let i = 0; i < n; i++) {
      while (s.enemies.count < 300) s.spawnEnemy('slime', s.player.x + s.rng.range(-500, 500), s.player.y + s.rng.range(-300, 300), false);
      s.step(Math.cos(i / 50), Math.sin(i / 50));
      if (s.modal?.type === 'level') s.choose(0);
      else if (s.modal) s.closeChest();
      s.clearEvents();
    }
    const ms = (performance.now() - t0) / n;
    // a frame is 16.7 ms and drawing needs most of it; usually this is well under 0.5 ms
    expect(ms).toBeLessThan(STEP * 1000 * 0.3);
  }, 60_000);
});
