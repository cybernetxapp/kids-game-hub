import { ITEMS } from '../data/equipment';
import { FISH } from '../data/fish';
import { ZONES } from '../data/zones';
import { computeLoadout } from '../engine/loadout';
import { applyDive, defaultSave, normalizeSave, wishElsewhere, zoneCompleteReward, type DeepSeaSave } from './save';

const old = (patch: Partial<DeepSeaSave>) => {
  const { placeBest: _, ...rest } = { ...defaultSave(), ...patch };
  return normalizeSave(JSON.parse(JSON.stringify(rest)));
};

describe('depth records for each place', () => {
  it('gives every place its own record and keeps the overall one', () => {
    let s: DeepSeaSave = { ...defaultSave(), bestDepth: 5000, placeBest: { ocean: 5000, frozen: 0, city: 0 } };
    const cold = applyDive(s, { id: 'a', place: 'frozen', maxDepth: 90, catch: null }, 0)!;
    expect(cold.reward.newRecord).toBe(true);
    s = cold.save;
    expect(s.placeBest).toEqual({ ocean: 5000, frozen: 90, city: 0 });
    expect(s.bestDepth).toBe(5000);
    expect(applyDive(s, { id: 'b', place: 'ocean', maxDepth: 4000, catch: null }, 0)!.reward.newRecord).toBe(false);
  });

  it('works out records for older saves without losing anything', () => {
    const s = old({ coins: 42, bestDepth: 2500, zones: ['shallows', 'coral', 'kelp', 'twilight', 'midnight', 'snowy', 'floes'], fish: { 'icicle-smelt': { count: 1, bestValue: 5, bestDepth: 70 } } });
    expect(s.coins).toBe(42);
    expect(s.bestDepth).toBe(2500);
    expect(s.placeBest).toEqual({ ocean: 2500, frozen: 100, city: 0 });
    expect(old({}).placeBest).toEqual({ ocean: 0, frozen: 0, city: 0 });
    // A record set in the bay is not credited to an ocean only explored to 300 m.
    expect(old({ bestDepth: 900, zones: ['shallows', 'coral', 'snowy', 'floes', 'icecaves'] }).placeBest.ocean).toBe(300);
  });

  it('survives damaged records and round-trips good ones', () => {
    expect(normalizeSave({ ...defaultSave(), placeBest: 'nope' }).placeBest.ocean).toBe(0);
    expect(normalizeSave({ ...defaultSave(), placeBest: { ocean: -5, frozen: 'x', city: null } }).placeBest).toEqual({ ocean: 0, frozen: 0, city: 0 });
    const good = { ...defaultSave(), bestDepth: 800, placeBest: { ocean: 800, frozen: 120, city: 0 } };
    expect(normalizeSave(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });
});

describe('finding every fish in a zone', () => {
  const shallow = FISH.filter((f) => f.zone === 'shallows');
  const allBut = Object.fromEntries(shallow.slice(1).map((f) => [f.id, { count: 1, bestValue: 1, bestDepth: 10 }]));

  it('pays a bonus for the last one, and only then', () => {
    const last = applyDive({ ...defaultSave(), fish: allBut }, { id: 'a', maxDepth: 50, catch: { speciesId: shallow[0].id, depth: 50 } }, 0)!;
    expect(last.reward.lines.filter((l) => l.kind === 'complete')).toEqual([{ kind: 'complete', label: 'Every fish in the Sunny Shallows!', coins: zoneCompleteReward(ZONES[0]) }]);
    expect(last.save.coins).toBe(last.reward.total);
    const again = applyDive(last.save, { id: 'b', maxDepth: 50, catch: { speciesId: shallow[0].id, depth: 50 } }, 0)!;
    expect(again.reward.lines.some((l) => l.kind === 'complete')).toBe(false);
    const first = applyDive(defaultSave(), { id: 'c', maxDepth: 50, catch: { speciesId: shallow[0].id, depth: 50 } }, 0)!;
    expect(first.reward.lines.some((l) => l.kind === 'complete')).toBe(false);
  });
});

describe('wishes for somewhere else', () => {
  it('names an open place where the wish can be done', () => {
    const s = { ...defaultSave(), mapPieces: 4, place: 'frozen' as const };
    expect(wishElsewhere(s, 'catch:clownfish:1')?.id).toBe('ocean');
    expect(wishElsewhere(s, 'zone:coral:1')?.id).toBe('ocean');
    expect(wishElsewhere(s, 'treasure:any:1')).toBeNull();
    expect(wishElsewhere({ ...s, place: 'ocean' }, 'catch:clownfish:1')).toBeNull();
    // Too deep for the bay's short line, fine for a long ocean one.
    const deep = { ...s, equipped: { ...s.equipped, line: 'line-reinforced' } };
    expect(wishElsewhere(deep, 'depth:900:1')?.id).toBe('ocean');
    expect(wishElsewhere(s, 'depth:900:1')).toBeNull();
  });
});

describe('gear that promises a special look', () => {
  it('delivers it in every place', () => {
    for (const i of ITEMS) {
      if (i.category === 'hook' && /glows$/.test(i.effect)) expect(i.glow, i.id).toBe(true);
      if (i.magnet) expect(['magnet', 'star', 'key'], i.id).toContain(i.look);
    }
    for (const place of ['ocean', 'frozen', 'city'] as const) {
      const top = (cat: string) => ITEMS.filter((i) => i.category === cat && (i.place ?? 'ocean') === place).at(-1)!.id;
      const s = defaultSave();
      const kit = { rod: top('rod'), hook: top('hook'), sinker: top('sinker') };
      const L = computeLoadout(place === 'ocean' ? { ...s, equipped: { ...s.equipped, ...kit } } : { ...s, place, placeGear: { ...s.placeGear, [place]: { ...s.placeGear[place], ...kit } } });
      expect(L, place).toMatchObject({ hookGlow: true, sinkerTrail: true });
      expect(L.rodSparkle, place).toBeTruthy();
    }
  });
});
