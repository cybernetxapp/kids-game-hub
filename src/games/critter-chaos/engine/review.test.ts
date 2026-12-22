import { ABILITIES, ABILITY_IDS } from '../data/abilities';
import { PASSIVE_IDS } from '../data/passives';
import { bankRun, defaultSave, newLedger } from '../progress/save';
import { helps, possibleCards, type Build } from './build';
import { Sim, type RunConfig } from './sim';

/** Things found in the senior review of 1.3.0, so they stay fixed. */
const cfg = (over: Partial<RunConfig> = {}): RunConfig => ({ critter: 'nutty', critterLevel: 1, world: 'woods', mode: 'adventure', difficulty: 'normal', abilities: ABILITY_IDS, seed: 5, ...over });
function stage() {
  const s = new Sim(cfg());
  s.director.update = () => {};
  s.weapons.length = 0;
  s.god = true;
  return s;
}

describe('stars on the ground', () => {
  it('always leaves one where a critter popped, however many are lying about', () => {
    const s = stage();
    for (let i = 0; i < s.gems.max; i++) s.dropGem(2000 + i, 0, 1);
    expect(s.gems.count).toBe(s.gems.max);
    s.dropGem(120, 40, 7);
    expect(s.gems.count).toBe(s.gems.max);
    const here = s.gems.items.slice(0, s.gems.count).filter((g) => Math.hypot(g.x - 120, g.y - 40) < 12);
    expect(here).toHaveLength(1);
    expect(here[0]).toMatchObject({ v: 7, tier: 2, pull: false });
    // the one that was furthest away made room
    expect(Math.max(...s.gems.items.slice(0, s.gems.count).map((g) => g.x))).toBeLessThan(2000 + s.gems.max - 1 + 6);
  });
  it('leaves stars that are already flying to you alone', () => {
    const s = stage();
    for (let i = 0; i < s.gems.max; i++) s.dropGem(2000 + i, 0, 1);
    for (let i = 0; i < s.gems.count; i++) s.gems.items[i].pull = true;
    s.dropGem(120, 40, 7);
    expect(s.gems.items.slice(0, s.gems.count).every((g) => g.v === 1)).toBe(true);
  });
});

describe('the winning party', () => {
  const win = () => {
    const s = stage();
    const d = s.director as unknown as { bossI: number; bossesOut: number };
    d.bossI = s.world.bosses.length;
    d.bossesOut = 1;
    s.t = 300;
    s.dropPickup('coin', 400, 0);
    s.dropPickup('chest', -300, 0);
    s.hit(s.spawnBoss('greatacorn', 200, 0, 1)!, 1e9, 0, 0, 'acorn');
    expect(s.state).toBe('winning');
    return s;
  };
  it('brings the last boss’s acorns, and anything else left behind', () => {
    const s = win();
    while (s.state !== 'over') s.step(0, 0);
    expect(s.result).toBe('victory');
    expect(s.pickups.count).toBe(0);
    // ten from the boss, one that was lying about, and what was in the chest
    expect(s.coins).toBe(10 + 1 + 20);
  });
  it('counts as a win even when the party is cut short', () => {
    const s = win();
    s.step(0, 0);
    expect(s.summary().result).toBe('victory');
    const led = newLedger();
    const save = bankRun(defaultSave(), s, led);
    expect(save.wins.woods?.normal).toBe(1);
  });
});

describe('helper items on offer', () => {
  const build = (...ids: Build['abilities'][number]['id'][]): Build => ({ abilities: ids.map((id) => ({ id, level: 2, evolved: false })), passives: [] });
  const offered = (b: Build) => possibleCards(b, ABILITY_IDS).flatMap(({ card }) => (card.kind === 'passive' ? [card.id] : []));
  it('never offers one that would do nothing', () => {
    const b = offered(build('leaf'));
    for (const id of ['crown', 'sap', 'cloud', 'twig', 'basket'] as const) expect(b, id).not.toContain(id);
    expect(offered(build('leaf', 'fairy'))).toEqual(expect.arrayContaining(['crown', 'twig', 'basket']));
    expect(offered(build('leaf', 'mine'))).toEqual(expect.arrayContaining(['sap', 'cloud']));
  });
  it('always offers the one a power needs to evolve', () => {
    for (const a of ABILITIES) {
      expect(helps(build(a.id), a.evo.needs), a.id).toBe(true);
      expect(offered(build(a.id)), a.id).toContain(a.evo.needs);
    }
    expect(PASSIVE_IDS.filter((id) => helps(build('leaf'), id)).length).toBeGreaterThan(10);
  });
});
