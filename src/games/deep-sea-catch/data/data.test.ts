import { CATEGORIES, GEAR_SLOTS, ITEMS, STARTER_GEAR, STARTER_KIT, itemById, itemPlace, itemsFor, itemsIn } from './equipment';
import { FISH } from './fish';
import { RARITIES, RARITY, rarityRank } from './rarity';
import { ALL_ZONES, PLACES, placeOfZone } from './places';
import { OCEAN, ZONES } from './zones';

const MAX_DEPTH_M = OCEAN.maxM;

describe('fish data', () => {
  it('has plenty of unique species', () => {
    expect(FISH.length).toBeGreaterThanOrEqual(40);
    expect(new Set(FISH.map((f) => f.id)).size).toBe(FISH.length);
    expect(new Set(FISH.map((f) => f.name)).size).toBe(FISH.length);
  });

  it('uses every rarity, and every zone has its own species', () => {
    for (const r of RARITIES) expect(FISH.some((f) => f.rarity === r)).toBe(true);
    for (const z of ZONES) expect(FISH.filter((f) => f.zone === z.id).length).toBeGreaterThanOrEqual(6);
  });

  it('keeps each species in (or next to) its home zone', () => {
    for (const f of FISH) {
      const z = ALL_ZONES.find((x) => x.id === f.zone)!;
      expect(f.min).toBeLessThan(f.max);
      expect(f.min).toBeGreaterThanOrEqual(z.top - 120);
      const place = placeOfZone(f.zone);
      expect(f.max).toBeLessThanOrEqual(place.id === 'ocean' ? z.bottom + 150 : place.world.maxM);
      expect(f.value).toBeGreaterThan(0);
      expect(f.length).toBeGreaterThan(0.5);
      expect([1, 2, 3, 4]).toContain(f.size);
    }
  });

  it('never leaves the sea empty: common fish swim at every depth', () => {
    for (let m = 0; m <= MAX_DEPTH_M; m += 5) {
      const commons = FISH.filter((f) => ZONES.some((z) => z.id === f.zone) && f.rarity === 'common' && m >= f.min && m <= f.max);
      expect(commons.length, `no common fish at ${m} m`).toBeGreaterThan(0);
    }
  });

  it('makes deeper fish worth more than shallow fish of the same rarity', () => {
    for (const r of RARITIES) {
      const list = FISH.filter((f) => f.rarity === r);
      const byZone = ZONES.map((z) => list.filter((f) => f.zone === z.id).map((f) => f.value)).filter((v) => v.length);
      for (let i = 1; i < byZone.length; i++) expect(Math.min(...byZone[i])).toBeGreaterThan(Math.max(...byZone[i - 1]) * 0.9);
    }
  });

  it('gives rarer fish of the same zone higher values', () => {
    for (const z of ZONES) {
      const list = FISH.filter((f) => f.zone === z.id).sort((a, b) => rarityRank(a.rarity) - rarityRank(b.rarity));
      for (let i = 1; i < list.length; i++) {
        if (rarityRank(list[i].rarity) > rarityRank(list[i - 1].rarity)) expect(list[i].value).toBeGreaterThan(list[i - 1].value);
      }
    }
  });

  it('only gives glowing auras to genuinely rare fish', () => {
    expect(RARITY.common.glow).toBe(0);
    expect(RARITY.uncommon.glow).toBe(0);
    expect(RARITY.mythical.glow).toBeGreaterThan(RARITY.rare.glow);
  });
});

describe('zones', () => {
  it('are continuous and get deeper', () => {
    expect(ZONES[0].top).toBe(0);
    for (let i = 1; i < ZONES.length; i++) expect(ZONES[i].top).toBe(ZONES[i - 1].bottom);
    expect(ZONES.length).toBe(7);
  });

  it('converts depths both ways', () => {
    for (const m of [0, 50, 100, 250, 999, 3000, 7777, 10000]) expect(OCEAN.unitsToMetres(OCEAN.metresToUnits(m))).toBeCloseTo(m, 5);
    expect(OCEAN.zoneIndexAtMetres(99.9)).toBe(0);
    expect(OCEAN.zoneIndexAtMetres(100)).toBe(1);
  });
});

describe('equipment data', () => {
  it('has unique ids and a valid starter kit', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const [slot, id] of Object.entries(STARTER_KIT)) {
      const item = itemById(id)!;
      expect(item.category).toBe(slot);
      expect(item.price).toBe(0);
    }
    for (const c of CATEGORIES) expect(itemsIn(c.id).length).toBeGreaterThan(0);
  });

  it('has a fishing line for every zone of every place, each one reaching a new zone', () => {
    for (const p of PLACES) {
      const lines = itemsFor('line', p.id).sort((a, b) => a.price - b.price);
      expect(lines.length, p.name).toBe(p.world.zones.length);
      lines.forEach((line, i) => expect(line.depth).toBe(p.world.zones[i].bottom));
    }
    expect(itemsFor('line', 'ocean').map((l) => l.depth)).toEqual(ZONES.map((z) => z.bottom));
  });

  it('gives every place its own full set of gear, with free starters', () => {
    for (const p of PLACES) {
      for (const slot of GEAR_SLOTS) {
        const list = itemsFor(slot, p.id);
        expect(list.length, `${p.name} ${slot}`).toBe(itemsFor(slot, 'ocean').length);
        const starter = itemById(STARTER_GEAR[p.id][slot])!;
        expect(starter.price).toBe(0);
        expect(itemPlace(starter)).toBe(p.id);
      }
    }
  });

  it('prices upgrades in a steady climb', () => {
    for (const p of PLACES) {
      for (const cat of GEAR_SLOTS) {
        const list = itemsFor(cat, p.id);
        for (let i = 1; i < list.length; i++) expect(list[i].price).toBeGreaterThan(list[i - 1].price);
      }
    }
  });

  it('can land every species with the best rod', () => {
    const best = Math.max(...itemsIn('rod').map((r) => r.maxSize ?? 0));
    for (const f of FISH) expect(f.size).toBeLessThanOrEqual(best);
  });
});
