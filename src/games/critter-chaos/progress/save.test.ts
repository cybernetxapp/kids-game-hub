import { createMockSdk } from '@game-sdk';
import { ABILITY_IDS } from '../data/abilities';
import { CRITTER_IDS, MAX_CRITTER_LEVEL } from '../data/critters';
import { WORLD_IDS } from '../data/worlds';
import { playRun } from '../engine/bot';
import { Sim, type RunConfig } from '../engine/sim';
import { ACHIEVEMENTS } from './achievements';
import { abilityUnlocked, award, bankRun, buyWearable, critterLevel, critterUnlocked, defaultSave, endlessUnlocked, loadSave, newLedger, newsBetween, newsText, normalizeSave, unlockedAbilities, wear, worldUnlocked, writeSave } from './save';

const cfg = (p: Partial<RunConfig> = {}): RunConfig => ({ critter: 'nutty', critterLevel: 1, world: 'woods', mode: 'adventure', difficulty: 'easy', abilities: ABILITY_IDS, seed: 5, ...p });

describe('Critter Chaos saves', () => {
  it('survives anything odd in storage', () => {
    for (const bad of [null, undefined, 7, 'hi', [], { coins: 'lots', critters: 3, wins: null, last: { critter: 'dog', world: 'moon' }, settings: { sfx: 9 } }, { coins: -5, owned: ['crown', 'tank'], evolutions: 'all' }]) {
      const s = normalizeSave(bad);
      expect(s.version).toBe(1);
      expect(s.coins).toBeGreaterThanOrEqual(0);
      expect(s.last).toMatchObject({ critter: 'nutty', world: 'woods' });
      expect(s.settings.sfx).toBeLessThanOrEqual(1);
      expect(s.owned).not.toContain('tank');
    }
    expect(normalizeSave(JSON.parse(JSON.stringify(defaultSave())))).toEqual(defaultSave());
  });

  it('keeps each child’s progress apart', () => {
    const a = createMockSdk({ gameId: 'critter-chaos', player: { id: 'a', nickname: 'Ash' } });
    const b = createMockSdk({ gameId: 'critter-chaos', player: { id: 'b', nickname: 'Bea' } });
    writeSave(a.sdk, { ...defaultSave(), coins: 77 });
    expect(loadSave(a.sdk).coins).toBe(77);
    expect(loadSave(b.sdk)).toEqual(defaultSave());
  });

  it('banks a run in parts without counting anything twice', () => {
    const sim = new Sim(cfg());
    const led = newLedger();
    let s = defaultSave();
    sim.god = true;
    playRun(sim, 'good', 1, 1);
    s = bankRun(s, sim, led);
    const pops = s.stats.pops;
    expect(pops).toBe(sim.pops);
    expect(bankRun(s, sim, led).stats.pops).toBe(pops);
    playRun(sim, 'good', 1, 2);
    s = bankRun(s, sim, led);
    expect(s.stats.pops).toBe(sim.pops);
    expect(s.stats.runs).toBe(1);
    expect(s.stats.seconds).toBeCloseTo(sim.t, 5);
    expect(Object.values(s.book).reduce((n, v) => n + (v ?? 0), 0)).toBe(sim.pops);
    expect(s.critters.nutty.xp).toBeGreaterThan(0);
    expect(s.critters.bubbles.xp).toBe(0);
  });

  it('counts a win once, even if the party is cut short', () => {
    const sim = new Sim(cfg());
    const led = newLedger();
    sim.director.update = () => {};
    for (let i = 0; i < 90; i++) sim.step(0, 0);
    sim.state = 'winning';
    let s = bankRun(defaultSave(), sim, led);
    expect(s.wins.woods).toEqual({ easy: 1 });
    expect(worldUnlocked(s, 'sugar')).toBe(true);
    for (let i = 0; i < 600; i++) sim.step(0, 0);
    expect(sim.result).toBe('victory');
    s = bankRun(s, sim, led);
    expect(s.wins.woods).toEqual({ easy: 1 });
    expect(s.stats.wins).toBe(1);
    expect(bankRun(s, sim, led)).toBe(s);
  });

  it('opens critters, worlds and powers by playing', () => {
    const s = defaultSave();
    expect(CRITTER_IDS.filter((c) => critterUnlocked(s, c))).toEqual(['nutty']);
    expect(WORLD_IDS.filter((w) => worldUnlocked(s, w))).toEqual(['woods']);
    expect(endlessUnlocked(s)).toBe(false);
    expect(unlockedAbilities(s).length).toBeGreaterThanOrEqual(5);
    expect(abilityUnlocked(s, 'mine')).toBe(false);
    // two of the newer powers are there from the start, four are earned
    expect((['snowball', 'banana', 'puddle', 'thunder', 'drum', 'sunflower'] as const).filter((a) => abilityUnlocked(s, a))).toEqual(['snowball', 'banana']);
    const all = { ...s, wins: Object.fromEntries(WORLD_IDS.map((w) => [w, { easy: 1 }])), evolutions: [...ABILITY_IDS], book: { mushking: 1 }, stats: { ...s.stats, longest: 999, bosses: 99, pops: 9999, wins: 4, level: 30 } };
    expect(CRITTER_IDS.every((c) => critterUnlocked(all, c))).toBe(true);
    expect(WORLD_IDS.every((w) => worldUnlocked(all, w))).toBe(true);
    expect(unlockedAbilities(all)).toEqual([...ABILITY_IDS]);
    const news = newsBetween(s, all);
    expect(news.map((n) => n.kind)).toEqual(expect.arrayContaining(['critter', 'world', 'ability', 'endless', 'evolution']));
    for (const n of news) expect(newsText(n).title.length).toBeGreaterThan(3);
  });

  it('levels critters up to a limit', () => {
    expect(critterLevel(0)).toMatchObject({ level: 1, into: 0 });
    expect(critterLevel(60).level).toBe(2);
    expect(critterLevel(1e6).level).toBe(MAX_CRITTER_LEVEL);
  });

  it('gives awards once, with their acorns', () => {
    const s = award({ ...defaultSave(), stats: { ...defaultSave().stats, runs: 1 } });
    expect(s.achievements).toEqual(['first-run']);
    expect(s.coins).toBe(ACHIEVEMENTS[0].coins);
    expect(award(s)).toBe(s);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('only sells hats you can afford, and only lets you wear what you own', () => {
    const poor = defaultSave();
    expect(buyWearable(poor, 'leafcap')).toBe(poor);
    expect(wear(poor, 'nutty', 'leafcap')).toBe(poor);
    let s = buyWearable({ ...poor, coins: 100 }, 'leafcap');
    expect(s.coins).toBe(60);
    expect(buyWearable(s, 'leafcap')).toBe(s);
    s = wear(s, 'nutty', 'leafcap');
    expect(s.critters.nutty.hat).toBe('leafcap');
    expect(s.critters.bubbles.hat).toBeNull();
    expect(wear(s, 'nutty', 'leafcap').critters.nutty.hat).toBeNull();
  });
});
