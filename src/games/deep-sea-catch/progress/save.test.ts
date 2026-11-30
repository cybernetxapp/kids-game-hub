import { createMockSdk } from '@game-sdk';
import { ZONES } from '../data/zones';
import { applyDive, buy, defaultSave, equip, fishValue, loadSave, nextPrice, normalizeSave, writeSave } from './save';
import { fishById } from '../data/fish';

const dive = (id: string, maxDepth: number, speciesId?: string, depth = maxDepth) => ({
  id,
  maxDepth,
  catch: speciesId ? { speciesId, depth } : null,
});

describe('save data', () => {
  it('starts every child with the starter kit and no coins', () => {
    const s = defaultSave();
    expect(s.coins).toBe(0);
    expect(s.equipped.line).toBe('line-basic');
    expect(s.zones).toEqual(['shallows']);
    expect(Object.keys(s.fish)).toEqual([]);
  });

  it('recovers safely from missing or broken data', () => {
    expect(normalizeSave(null)).toEqual(defaultSave());
    expect(normalizeSave('nope')).toEqual(defaultSave());
    const s = normalizeSave({
      coins: -50,
      lifetimeCoins: 'lots',
      owned: { 'line-strong': 1, 'not-a-thing': 3, 'gadget-fins': 99 },
      equipped: { line: 'line-strong', rod: 'rod-crystal', hat: 'banana' },
      fish: { clownfish: { count: 2, bestValue: 8, bestDepth: 30 }, dragon: { count: 1 } },
      zones: ['coral', 'atlantis'],
      rarities: ['common', 'super'],
    });
    expect(s.coins).toBe(0);
    expect(s.owned['line-strong']).toBe(1);
    expect(s.owned['not-a-thing']).toBeUndefined();
    expect(s.owned['gadget-fins']).toBe(3); // clamped to its max level
    expect(s.equipped.line).toBe('line-strong');
    expect(s.equipped.rod).toBe('rod-starter'); // not owned, so not equipped
    expect(s.equipped.hat).toBe('hat-cap');
    expect(Object.keys(s.fish)).toEqual(['clownfish']);
    expect(s.zones).toEqual(['shallows', 'coral']);
    expect(s.rarities).toEqual(['common']);
  });

  it('saves separately for each child through the SDK', () => {
    const a = createMockSdk({ gameId: 'deep-sea-catch' });
    const b = createMockSdk({ gameId: 'deep-sea-catch' });
    writeSave(a.sdk, { ...defaultSave(), coins: 123 });
    expect(loadSave(a.sdk).coins).toBe(123);
    expect(loadSave(b.sdk).coins).toBe(0);
  });
});

describe('dive rewards', () => {
  it('pays for the fish, its depth, a first-find bonus and milestones', () => {
    const res = applyDive(defaultSave(), dive('d1', 60, 'clownfish', 55), 0)!;
    const kinds = res.reward.lines.map((l) => l.kind);
    expect(kinds).toContain('fish');
    expect(kinds).toContain('new');
    expect(kinds).toContain('milestone');
    expect(res.reward.isNewSpecies).toBe(true);
    expect(res.save.fish.clownfish.count).toBe(1);
    expect(res.save.coins).toBe(res.reward.total);
    expect(res.save.lifetimeCoins).toBe(res.reward.total);
    expect(res.save.bestDepth).toBe(60);
    expect(res.save.milestones).toEqual([25, 50]);
    expect(res.save.rarities).toEqual(['common']);
  });

  it('never rewards the same dive twice', () => {
    const first = applyDive(defaultSave(), dive('same', 40, 'clownfish'), 0)!;
    expect(applyDive(first.save, dive('same', 40, 'clownfish'), 0)).toBeNull();
    expect(applyDive(first.save, dive('', 40, 'clownfish'), 0)).toBeNull();
  });

  it('gives a small exploration reward for an empty line', () => {
    const res = applyDive(defaultSave(), dive('e', 99), 0)!;
    expect(res.reward.fish).toBeNull();
    expect(res.reward.lines[0].kind).toBe('explore');
    expect(res.reward.total).toBeGreaterThan(0);
  });

  it('only gives the first-find and milestone bonuses once', () => {
    const a = applyDive(defaultSave(), dive('a', 60, 'clownfish'), 0)!;
    const b = applyDive(a.save, dive('b', 60, 'clownfish'), 0)!;
    expect(b.reward.isNewSpecies).toBe(false);
    expect(b.reward.lines.map((l) => l.kind)).toEqual(['fish', 'depth']);
    expect(b.save.fish.clownfish.count).toBe(2);
  });

  it('rewards new zones once', () => {
    const a = applyDive(defaultSave(), dive('a', 250), 0)!;
    expect(a.reward.newZones.map((z) => z.id)).toEqual(['coral']);
    expect(a.reward.lines.some((l) => l.kind === 'zone' && l.coins === ZONES[1].firstVisitBonus)).toBe(true);
    const b = applyDive(a.save, dive('b', 250), 0)!;
    expect(b.reward.newZones).toEqual([]);
  });

  it('pays more for deeper catches and with better rods', () => {
    const f = fishById('lanternfish')!;
    expect(fishValue(f, 1100, 0).total).toBeGreaterThan(fishValue(f, 650, 0).total);
    expect(fishValue(f, 900, 0.5).total).toBeGreaterThan(fishValue(f, 900, 0).total);
  });
});

describe('shop', () => {
  const rich = () => ({ ...defaultSave(), coins: 1000, lifetimeCoins: 5000 });

  it('deducts exactly the price, once, and equips the item', () => {
    const res = buy(rich(), 'line-strong');
    if (!res.ok) throw new Error('should buy');
    expect(res.save.coins).toBe(920);
    expect(res.save.equipped.line).toBe('line-strong');
    const again = buy(res.save, 'line-strong');
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.reason).toBe('owned');
  });

  it('refuses without enough coins and never goes negative', () => {
    const res = buy({ ...defaultSave(), coins: 79 }, 'line-strong');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe('coins');
    expect(buy(defaultSave(), 'nonsense').ok).toBe(false);
  });

  it('keeps lifetime records when spending', () => {
    const res = buy(rich(), 'rod-reef');
    if (!res.ok) throw new Error('should buy');
    expect(res.save.lifetimeCoins).toBe(5000);
    expect(res.save.bestDepth).toBe(0);
  });

  it('levels gadgets up one level at a time', () => {
    let s = { ...defaultSave(), coins: 10000 };
    expect(nextPrice(s, 'gadget-fins')).toBe(150);
    for (const expected of [150, 500, 1500]) {
      const res = buy(s, 'gadget-fins');
      if (!res.ok) throw new Error('should buy');
      expect(res.price).toBe(expected);
      s = res.save;
    }
    expect(s.owned['gadget-fins']).toBe(3);
    expect(nextPrice(s, 'gadget-fins')).toBeNull();
    expect(s.coins).toBe(10000 - 150 - 500 - 1500);
  });

  it('equips only owned items', () => {
    const s = defaultSave();
    expect(equip(s, 'rod-crystal')).toBe(s);
    const res = buy({ ...s, coins: 100 }, 'hat-sun');
    if (!res.ok) throw new Error('should buy');
    const back = equip(res.save, 'hat-cap');
    expect(back.equipped.hat).toBe('hat-cap');
    expect(equip(back, 'hat-sun').equipped.hat).toBe('hat-sun');
  });
});
