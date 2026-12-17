import { TANK_ITEMS, TANK_SIZE } from '../data/aquarium';
import { FISH } from '../data/fish';
import { ALL_ZONES, MAX_PIECES, PLACES, placeById, residents } from '../data/places';
import { COLOURS, advanceWish, describeWish, makeWish, wishCoins } from '../data/wishes';
import { Dive, clamOpen, type Finds } from '../engine/Dive';
import { computeLoadout } from '../engine/loadout';
import { mulberry32 } from '../engine/rng';
import { shop, simulateDive } from '../engine/sim';
import { applyDive, buy, defaultSave, equip, gearOf, normalizeSave, sailTo, tapTankItem, toggleTankFish, type DeepSeaSave, type OtherPlace } from './save';
import { itemsFor } from '../data/equipment';

const finds = (p: Partial<Finds> = {}): Finds => ({ chests: [], pearls: 0, bottles: 0, maps: 0, ...p });
const rich = (p: Partial<DeepSeaSave> = {}): DeepSeaSave => ({ ...defaultSave(), coins: 5000, lifetimeCoins: 5000, ...p });

describe('places', () => {
  it('give every zone a unique id and continuous depths', () => {
    expect(new Set(ALL_ZONES.map((z) => z.id)).size).toBe(ALL_ZONES.length);
    for (const p of PLACES) {
      const z = p.world.zones;
      expect(z[0].top).toBe(0);
      for (let i = 1; i < z.length; i++) expect(z[i].top).toBe(z[i - 1].bottom);
      for (const m of [0, 40, 333, p.world.maxM]) expect(p.world.unitsToMetres(p.world.metresToUnits(m))).toBeCloseTo(m, 5);
    }
  });

  it('always have common fish at every depth, and real species as visitors', () => {
    for (const p of PLACES) {
      for (const id of Object.keys(p.visitors)) expect(FISH.some((f) => f.id === id), id).toBe(true);
      for (let m = 0; m <= p.world.maxM; m += 5) {
        expect(residents(p.id).some((r) => r.def.rarity === 'common' && m >= r.min && m <= r.max), `${p.name} at ${m} m`).toBe(true);
      }
      expect(residents(p.id).filter((r) => p.world.zones.some((z) => z.id === r.def.zone)).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('can be dived to the bottom without getting stuck', () => {
    for (const p of PLACES.slice(1)) {
      for (let seed = 1; seed <= 8; seed++) {
        const deepest = itemsFor('line', p.id).at(-1)!.id;
        const s = rich({ place: p.id, mapPieces: MAX_PIECES, owned: { ...defaultSave().owned, [deepest]: 1 } });
        s.placeGear = { ...s.placeGear, [p.id]: { ...s.placeGear[p.id as OtherPlace], line: deepest } };
        const sim = simulateDive(s, seed * 17, { steer: false, maxSeconds: 300 });
        expect(sim.events, `${p.name} seed ${seed}`).toContain('bottom');
        expect(sim.result.place).toBe(p.id);
        expect(sim.result.maxDepth).toBeGreaterThan(p.world.maxM * 0.98);
      }
    }
  });

  it('open with map pieces and not before', () => {
    const s = defaultSave();
    expect(sailTo(s, 'frozen')).toBe(s);
    const four = applyDive({ ...s, mapPieces: 3 }, { id: 'm', maxDepth: 60, catch: null, finds: finds({ maps: 1 }) }, 0)!;
    expect(four.reward.newPlace?.id).toBe('frozen');
    expect(sailTo(four.save, 'frozen').place).toBe('frozen');
    expect(sailTo(four.save, 'city')).toBe(four.save);
    const again = applyDive(four.save, { id: 'n', maxDepth: 60, catch: null, finds: finds() }, 0)!;
    expect(again.reward.newPlace).toBeNull();
  });

  it('reward their own zones, not the ocean’s at the same depth', () => {
    const r = applyDive(rich({ mapPieces: 4, place: 'frozen' }), { id: 'f', maxDepth: 250, place: 'frozen', catch: null }, 0)!;
    expect(r.reward.newZones.map((z) => z.id)).toEqual(['snowy', 'floes']);
    expect(r.save.zones).not.toContain('coral');
  });

  it('become reachable in a sensible number of dives', () => {
    for (const seed of [1, 2, 3]) {
      let s = defaultSave();
      let frozen = 0;
      let n = 0;
      while (s.mapPieces < MAX_PIECES && n < 150) {
        n++;
        const d = simulateDive(s, (seed * 7919 + n * 104729) >>> 0);
        s = shop(applyDive(s, d.result, 0)!.save).save;
        if (!frozen && s.mapPieces >= 4) frozen = n;
      }
      // eslint-disable-next-line no-console
      console.info(`[places] Frozen Bay after ${frozen} dives, Sunken City after ${n}; ${s.pearlsFound} pearls, ${s.wishesDone} wishes`);
      expect(frozen).toBeGreaterThanOrEqual(4);
      expect(frozen).toBeLessThanOrEqual(45);
      expect(n).toBeLessThanOrEqual(90);
    }
  });
});

describe('treasure', () => {
  it('is picked up by steering into it, once', () => {
    const d = new Dive(computeLoadout(defaultSave()), 4);
    d.drop();
    let got = 0;
    for (let i = 0; i < 60 * 40 && d.active; i++) {
      const q = [...d.allTreasures()].filter((x) => x.y > d.hook.y - 1).sort((a, b) => a.y - b.y)[0];
      d.step(1 / 60, { steer: 0, dragX: q ? q.x : null });
      got += d.events.filter((e) => e.type === 'treasure').length;
      d.events.length = 0;
    }
    expect(got).toBe(d.finds.chests.length + d.finds.pearls + d.finds.bottles + d.finds.maps);
    for (const q of d.allTreasures()) expect(q.y).toBeLessThan(d.loadout.maxDepthU);
  });

  it('turns up on most short dives but never floods a long one', () => {
    const count = (save: DeepSeaSave) => {
      let n = 0;
      for (let seed = 0; seed < 40; seed++) {
        const d = new Dive(computeLoadout(save), seed * 991);
        const seen = new Set<number>();
        for (let y = 0; y < d.loadout.maxDepthU; y += 6) {
          d.hook.y = y;
          d.viewTop = y - 6;
          d.viewBottom = y + 6;
          d.step(0, { steer: 0, dragX: null });
          for (const q of d.allTreasures()) seen.add(q.uid);
        }
        n += seen.size;
      }
      return n / 40;
    };
    const short = count(defaultSave());
    const long = rich({ owned: { ...defaultSave().owned, 'line-trench': 1 } });
    long.equipped.line = 'line-trench';
    expect(short).toBeGreaterThan(0.8);
    expect(short).toBeLessThan(3);
    expect(count(long)).toBeGreaterThan(2.5);
    expect(count(long)).toBeLessThan(9);
  });

  it('keeps clams open most of the time', () => {
    let open = 0;
    for (let t = 0; t < 600; t++) if (clamOpen(t / 10, 1) >= 0.35) open++;
    expect(open / 600).toBeGreaterThan(0.55);
  });

  it('pays chests, pearls and clues when the dive ends', () => {
    const r = applyDive(defaultSave(), { id: 't', maxDepth: 80, catch: null, finds: finds({ chests: [50], pearls: 2, bottles: 1 }) }, 0)!;
    expect(r.reward.lines.some((l) => l.kind === 'treasure' && l.coins > 0)).toBe(true);
    expect(r.save.pearls).toBe(2);
    expect(r.save.clue).toBe(r.reward.clue!.id);
    expect(r.save.fish[r.save.clue!]).toBeUndefined();
    const caught = applyDive(r.save, { id: 'u', maxDepth: 80, catch: { speciesId: r.save.clue!, depth: 70 } }, 0)!;
    expect(caught.save.clue).toBeNull();
  });
});

describe('wishes', () => {
  it('use real fish and can always be described', () => {
    for (const list of Object.values(COLOURS)) for (const id of list) expect(FISH.some((f) => f.id === id), id).toBe(true);
    expect(describeWish('catch:unicorn:1')).toBeNull();
    expect(describeWish('nonsense')).toBeNull();
    for (const w of defaultSave().wishes) expect(describeWish(w.key)).not.toBeNull();
  });

  it('only ask for things the current gear can do', () => {
    const rng = mulberry32(5);
    for (const reach of [100, 300, 1200, 10000]) {
      let current = defaultSave().wishes;
      for (let i = 0; i < 200; i++) {
        const w = makeWish({ reach, maxFishSize: 2, found: new Set() }, current.slice(1), rng);
        const info = describeWish(w.key)!;
        expect(info, w.key).not.toBeNull();
        const [kind, a] = w.key.split(':');
        if (kind === 'depth') expect(Number(a)).toBeLessThanOrEqual(reach);
        if (kind === 'catch') expect(info.fish!.min).toBeLessThan(reach);
        if (kind === 'catch') expect(info.fish!.size).toBeLessThanOrEqual(2);
        current = [...current.slice(1), w];
      }
    }
  });

  it('count progress, pay once and are replaced', () => {
    const s = defaultSave();
    const r = applyDive(s, { id: 'w', maxDepth: 40, catch: { speciesId: 'clownfish', depth: 30 } }, 0)!;
    const pay = r.reward.lines.filter((l) => l.kind === 'wish');
    expect(pay.length).toBe(1);
    expect(pay[0].coins).toBe(wishCoins('catch:clownfish:1', 100));
    expect(r.save.wishesDone).toBe(1);
    expect(r.save.wishes.length).toBe(3);
    expect(r.save.wishes[0].have).toBe(0);
    expect(advanceWish({ key: 'colour:blue:3', have: 1 }, { fish: FISH.find((f) => f.id === 'blue-tang')!, zone: 'shallows', isNew: false, maxDepth: 20, treasures: 0 }).have).toBe(2);
  });
});

describe('aquarium', () => {
  it('only holds fish you have caught, up to its size', () => {
    let s = defaultSave();
    expect(toggleTankFish(s, 'clownfish')).toBe(s);
    s = { ...s, fish: Object.fromEntries(FISH.slice(0, 12).map((f) => [f.id, { count: 1, bestValue: 1, bestDepth: 1 }])) };
    for (const f of FISH.slice(0, 12)) s = toggleTankFish(s, f.id);
    expect(s.tank.fish.length).toBe(TANK_SIZE);
    s = toggleTankFish(s, FISH[0].id);
    expect(s.tank.fish).not.toContain(FISH[0].id);
  });

  it('charges coins or pearls exactly once, then just shows or hides', () => {
    const castle = TANK_ITEMS.find((i) => i.id === 'tank-castle')!;
    const poor = defaultSave();
    expect(tapTankItem(poor, 'tank-castle')).toBe(poor);
    expect(tapTankItem(poor, 'tank-clam')).toBe(poor);
    const a = tapTankItem(rich({ pearls: 5 }), 'tank-castle');
    expect(a.coins).toBe(5000 - castle.price);
    const b = tapTankItem(a, 'tank-castle');
    expect(b.coins).toBe(a.coins);
    expect(b.tank.shown).not.toContain('tank-castle');
    expect(b.tank.owned).toContain('tank-castle');
    expect(tapTankItem(a, 'tank-clam').pearls).toBe(0);
  });
});

describe('saves', () => {
  it('from before this update keep everything and gain the new parts', () => {
    const { place, mapPieces, mapDry, pearls, pearlsFound, clue, wishes, wishesDone, tank, ...old } = rich({ zones: ['shallows', 'coral'], fish: { clownfish: { count: 4, bestValue: 12, bestDepth: 50 } }, bestDepth: 250 });
    void [place, mapPieces, mapDry, pearls, pearlsFound, clue, wishes, wishesDone, tank];
    const s = normalizeSave(JSON.parse(JSON.stringify(old)));
    expect(s.coins).toBe(5000);
    expect(s.zones).toEqual(['shallows', 'coral']);
    expect(s.fish.clownfish.count).toBe(4);
    expect(s.place).toBe('ocean');
    expect(s.wishes.length).toBe(3);
    expect(s.tank.owned).toEqual(['tank-weed']);
  });

  it('survive nonsense in the new parts', () => {
    const s = normalizeSave({ place: 'city', mapPieces: 99, pearls: -4, clue: 'ghost', wishes: [{ key: 'x' }], tank: { fish: ['clownfish', 7], owned: 'all', shown: ['tank-castle'] } });
    expect(s.mapPieces).toBe(MAX_PIECES);
    expect(placeById(s.place).id).toBe('city');
    expect(s.clue).toBeNull();
    expect(s.wishes.length).toBe(3);
    expect(s.tank).toEqual({ fish: [], owned: ['tank-weed'], shown: [] });
    expect(normalizeSave({ place: 'city', mapPieces: 2 }).place).toBe('ocean');
  });

  it('round-trip unchanged', () => {
    const s = applyDive(rich(), { id: 'z', maxDepth: 80, catch: { speciesId: 'clownfish', depth: 30 }, finds: finds({ pearls: 3, maps: 1, bottles: 1 }) }, 0)!.save;
    expect(normalizeSave(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe('renamed fish', () => {
  it('turns an old Sea Bunny into a Pink Anthias everywhere in the save', () => {
    const s = normalizeSave({
      fish: { 'sea-bunny': { count: 3, bestValue: 20, bestDepth: 40 } },
      bestCatch: { id: 'sea-bunny', value: 20 },
      tank: { fish: ['sea-bunny'], owned: [], shown: [] },
      wishes: [{ key: 'catch:sea-bunny:3', have: 1 }, { key: 'treasure:any:1', have: 0 }, { key: 'zone:coral:1', have: 0 }],
    });
    expect(s.fish['pink-anthias']?.count).toBe(3);
    expect(s.fish['sea-bunny']).toBeUndefined();
    expect(s.bestCatch?.id).toBe('pink-anthias');
    expect(s.tank.fish).toEqual(['pink-anthias']);
    expect(s.wishes[0].key).toBe('catch:pink-anthias:3');
  });
});

describe('gear for each place', () => {
  it('starts every place with free gear, and buying there only changes that place', () => {
    const s = { ...defaultSave(), coins: 5000, mapPieces: MAX_PIECES };
    expect(gearOf(s, 'frozen').line).toBe('fz-line-0');
    expect(gearOf(s, 'city').rod).toBe('ct-rod-0');
    const res = buy(s, 'fz-line-2');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(gearOf(res.save, 'frozen').line).toBe('fz-line-2');
    expect(gearOf(res.save, 'ocean').line).toBe('line-basic');
    expect(gearOf(res.save, 'city').line).toBe('ct-line-0');
    expect(equip(res.save, 'fz-line-0').placeGear.frozen.line).toBe('fz-line-0');
    // cosmetics are shared
    expect(gearOf(res.save, 'frozen').hat).toBe(res.save.equipped.hat);
    const loaded = normalizeSave(JSON.parse(JSON.stringify(res.save)));
    expect(loaded.placeGear.frozen.line).toBe('fz-line-2');
  });

  it('never equips gear from another place', () => {
    const s = normalizeSave({ owned: { 'fz-line-3': 1, 'line-strong': 1 }, equipped: { line: 'fz-line-3' }, placeGear: { frozen: { line: 'line-strong' }, city: {} } });
    expect(s.equipped.line).toBe('line-basic');
    expect(s.placeGear.frozen.line).toBe('fz-line-0');
  });

  it('lets old saves keep reaching the zones they already visited', () => {
    const s = normalizeSave({ mapPieces: 8, zones: ['shallows', 'coral', 'snowy', 'icecaves', 'midnightice', 'gardens'], owned: { 'line-abyss': 1 }, equipped: { line: 'line-abyss' } });
    expect(s.equipped.line).toBe('line-abyss');
    expect(s.placeGear.frozen.line).toBe('fz-line-4');
    expect(s.owned['fz-line-4']).toBe(1);
    expect(s.placeGear.city.line).toBe('ct-line-0');
    for (const id of ['fz-rod-0', 'ct-bait-0']) expect(s.owned[id]).toBe(1);
  });
});
