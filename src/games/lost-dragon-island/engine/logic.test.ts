import { HABITAT_CAPACITY } from '../data/buildings';
import { SPECIES_BY_ID, growthNeeded } from '../data/dragons';
import type { HabitatType } from '../data/elements';
import * as L from './logic';
import { MAX_DRAGONS, MAX_WAITING_EGGS, defaultSave, normalizeSave, writeSave, type LdiSave } from './state';
import { BUILDINGS, STORAGE_CAPS } from '../data/buildings';
import { ISLANDS } from '../data/islands';

const T0 = 1_000_000;

function must<T extends object>(r: L.Result<T>): { save: LdiSave; events: L.GameEvent[] } & T {
  if (!r.ok) throw new Error(`expected ok, got ${JSON.stringify(r)}`);
  return r;
}

/** Fresh save with the first egg hatched. */
function withFirstDragon(): LdiSave {
  let s = defaultSave(T0, 42);
  s = ready(s);
  return must(L.hatch(s, 0, T0)).save;
}

/** Takes the egg in a nest through all three hatching steps. */
function ready(s: LdiSave, nest = 0): LdiSave {
  for (const _ of L.HATCH_STEPS) s = must(L.tendEgg(s, nest, 100)).save;
  return s;
}

/** Everyone grows to at least this stage (babies can't help with big jobs). */
function grown(s: LdiSave, stage: 1 | 2 = 1): LdiSave {
  return { ...s, dragons: s.dragons.map((d) => ({ ...d, stage: d.stage > stage ? d.stage : stage })) };
}

/** Fresh save whose first dragon has grown big enough to help. */
const withHelper = () => grown(withFirstDragon());

function rich(s: LdiSave): LdiSave {
  const res = { ...s.res, gold: 100000, wood: 5000, stone: 5000, crystals: 5000, embers: 5000, frost: 5000, wind: 5000 };
  return { ...s, res };
}

/** Adds a dragon of a species by hatching a granted egg (the real path). */
function addDragon(s: LdiSave, species: string): LdiSave {
  let next = { ...s, eggs: [...s.eggs, { id: `t${species}${s.nextId}`, species, from: 'test' }], nextId: s.nextId + 1 };
  const empty = next.nests.findIndex((n) => !n);
  if (empty < 0) throw new Error('no nest');
  next = { ...next, nests: next.nests.map((n, i) => (i === empty ? { egg: next.eggs[next.eggs.length - 1], warmth: 100 } : n)), eggs: next.eggs.slice(0, -1) };
  return must(L.hatch(next, empty, T0)).save;
}

describe('starting a new island', () => {
  it('begins with one glowing egg, a ruined island and only the shore open', () => {
    const s = defaultSave(T0);
    expect(s.dragons).toHaveLength(0);
    expect(s.nests[0]?.egg.species).toBe('emberwing');
    expect(s.islands.lost.regions).toEqual([0]);
    expect(s.islands.lost.sites.castle.level).toBe(0);
    expect(L.islandUnlocked(s, 'emberfall')).toBe(false);
    expect(L.activeQuests(s).map((q) => q.quest.id)).toEqual(['hatch1', 'habitat1', 'assign1']);
  });
});

describe('eggs and hatching', () => {
  it('hatches after warming, turning and singing, keeping its place if interrupted', () => {
    let s = defaultSave(T0);
    expect(L.hatchStep(0).step).toBe('warm');
    s = must(L.tendEgg(s, 0, 20)).save;
    expect(L.hatch(s, 0, T0)).toMatchObject({ ok: false, reason: 'notReady' });
    // however hard a step is worked at, the next one is never skipped
    const turned = must(L.tendEgg(s, 0, 500));
    expect(turned.step).toBe('turn');
    // "closing the game" = saving and loading again
    s = normalizeSave(JSON.parse(JSON.stringify(turned.save)), T0);
    expect(L.hatchStep(s.nests[0]!.warmth).step).toBe('turn');
    const singing = must(L.tendEgg(s, 0, 100));
    expect(singing.step).toBe('sing');
    s = must(L.tendEgg(singing.save, 0, 100)).save;
    const r = must(L.hatch(s, 0, T0));
    expect(r.dragon.species).toBe('emberwing');
    expect(r.isNew).toBe(true);
    expect(r.save.species).toEqual(['emberwing']);
    expect(r.save.nests[0]).toBeNull();
    expect(r.events.some((e) => e.type === 'newSpecies')).toBe(true);
  });

  it('names dragons with letters only', () => {
    const s = withFirstDragon();
    const id = s.dragons[0].id;
    expect(must(L.renameDragon(s, id, 'Zoe 123!')).save.dragons[0].name).toBe('Zoe');
    expect(L.renameDragon(s, id, '!!!').ok).toBe(false);
  });

  it('finds element eggs that prefer undiscovered species and fills nests in order', () => {
    let s = rich(withFirstDragon());
    s = must(L.upgradeSite(s, 'lost', 'hatchery', T0)).save;
    s = { ...s, res: { ...s.res, dragonberry: 100 } };
    const seen = new Set<string>();
    for (let i = 0; i < 2; i++) {
      const r = must(L.findEgg(s, 'earth'));
      expect(seen.has(r.egg.species)).toBe(false);
      seen.add(r.egg.species);
      s = r.save;
    }
    expect(s.eggs).toHaveLength(2);
    // one nest at hatchery level 1: the second egg waits
    s = must(L.placeEgg(s, s.eggs[0].id)).save;
    expect(L.placeEgg(s, s.eggs[0].id)).toMatchObject({ ok: false, reason: 'full' });
    expect(s.eggs).toHaveLength(1);
  });
});

describe('habitats', () => {
  it('builds a habitat and moves the homeless dragon in automatically', () => {
    const s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotA', 'fire', T0)).save;
    expect(s.dragons[0].home).toEqual({ island: 'lost', site: 'plotA' });
    expect(L.activeQuests(s).find((q) => q.quest.id === 'assign1')?.done).toBe(true);
  });

  it('explains a full habitat and never places dragons in the wrong habitat', () => {
    let s = rich(withFirstDragon());
    s = must(L.buildHabitat(s, 'lost', 'plotA', 'fire', T0)).save;
    s = addDragon(s, 'flamecrest');
    s = addDragon(s, 'emberling');
    const living = L.residents(s, 'lost', 'plotA');
    expect(living).toHaveLength(HABITAT_CAPACITY[1]);
    const extra = s.dragons.find((d) => !d.home)!;
    s = grown(s);
    expect(L.assignDragon(s, extra.id, 'lost', 'plotA', T0)).toMatchObject({ ok: false, reason: 'full' });
    // upgrading makes room (the workshop is in the forest, behind the rubble and vines)
    s = must(L.clearObstacle(s, 'lost', 'rubble')).save;
    s = must(L.clearObstacle(s, 'lost', 'vines')).save;
    s = must(L.upgradeSite(s, 'lost', 'workshop', T0)).save;
    s = must(L.upgradeSite(s, 'lost', 'plotA', T0)).save;
    expect(L.assignDragon(s, extra.id, 'lost', 'plotA', T0).ok).toBe(true);
    // a water dragon can't live in a fire habitat
    s = addDragon(s, 'bubblefin');
    const water = s.dragons.find((d) => d.species === 'bubblefin')!;
    expect(L.assignDragon(s, water.id, 'lost', 'plotA', T0).ok).toBe(false);
  });

  it('moves and flips habitats, taking the dragons along', () => {
    let s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotA', 'fire', T0)).save;
    s = must(L.moveHabitat(s, 'lost', 'plotA', 'plotB')).save;
    expect(s.islands.lost.sites.plotA.habitat).toBeUndefined();
    expect(s.islands.lost.sites.plotB.habitat).toBe('fire');
    expect(s.dragons[0].home?.site).toBe('plotB');
    expect(must(L.flipSite(s, 'lost', 'plotB')).save.islands.lost.sites.plotB.flip).toBe(true);
  });
});

describe('production, storage and offline time', () => {
  it('fills up while away but is capped, so there is no penalty and no endless pile', () => {
    const s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotA', 'fire', T0)).save;
    const oneMin = L.pending(s, 'lost', 'plotA', T0 + 60_000).gold ?? 0;
    const week = L.pending(s, 'lost', 'plotA', T0 + 7 * 24 * 3600_000).gold ?? 0;
    expect(oneMin).toBeGreaterThan(3);
    expect(week).toBeGreaterThan(oneMin);
    expect(week).toBeLessThan(oneMin * 10);
    const r = must(L.collect(s, 'lost', 'plotA', T0 + 60_000));
    expect(r.save.res.gold).toBe(s.res.gold + Math.floor(oneMin));
  });

  it('keeps what does not fit in a full storehouse and explains why', () => {
    let s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotB', 'fire', T0)).save;
    s = must(L.upgradeSite(rich(s), 'lost', 'hatchery', T0)).save;
    s = must(L.buildHabitat(addDragon(s, 'mossback'), 'lost', 'plotA', 'nature', T0)).save;
    const cap = L.storageCap(s);
    s = { ...s, res: { ...s.res, wood: cap - 2 } };
    const r = must(L.collect(s, 'lost', 'plotA', T0 + 5 * 60_000));
    expect(r.save.res.wood).toBe(cap);
    expect(r.full).toBe(true);
    expect(r.events.some((e) => e.type === 'full')).toBe(true);
    expect(r.save.islands.lost.sites.plotA.bank?.wood ?? 0).toBeGreaterThan(1);
  });

  it('never makes dragons hungry, sad or lose growth over time', () => {
    const s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotA', 'fire', T0)).save;
    const later = normalizeSave(JSON.parse(JSON.stringify(s)), T0 + 365 * 24 * 3600_000);
    expect(later.dragons).toEqual(s.dragons);
  });
});

describe('growing up and care', () => {
  it('feeds dragons (favourite food counts double) and grows them baby -> young -> adult', () => {
    let s = withFirstDragon();
    const id = s.dragons[0].id;
    s = { ...s, res: { ...s.res, sunfruit: 50, dragonberry: 50 } };
    const plain = must(L.feedDragon(s, id, 'dragonberry', T0));
    const fav = must(L.feedDragon(s, id, 'sunfruit', T0));
    expect(fav.favourite).toBe(true);
    expect(fav.xp).toBeGreaterThan(plain.xp);
    const sp = SPECIES_BY_ID.get('emberwing')!;
    let grew = 0;
    for (let i = 0; i < 40 && s.dragons[0].stage < 2; i++) {
      const r = must(L.feedDragon(s, id, 'sunfruit', T0));
      grew += r.events.filter((e) => e.type === 'grew').length;
      s = r.save;
    }
    expect(s.dragons[0].stage).toBe(2);
    expect(grew).toBe(2);
    expect(growthNeeded(sp, 0)).toBeGreaterThan(0);
  });

  it('lets children pet and play any time, with growth on a short cool-down', () => {
    let s = withFirstDragon();
    const id = s.dragons[0].id;
    const a = must(L.careFor(s, id, 'pet', T0 + 100_000));
    expect(a.xp).toBeGreaterThan(0);
    s = a.save;
    const b = must(L.careFor(s, id, 'dance', T0 + 101_000));
    expect(b.xp).toBe(0);
    expect(must(L.careFor(b.save, id, 'play', T0 + 100_000 + L.CARE_COOLDOWN)).xp).toBeGreaterThan(0);
  });
});

describe('restoring the island', () => {
  it('explains missing resources, missing buildings and missing helpers', () => {
    const s = withHelper();
    expect(L.upgradeSite(s, 'lost', 'castle', T0)).toMatchObject({ ok: false, reason: 'locked' });
    const opened = must(L.clearObstacle(rich(s), 'lost', 'rubble')).save;
    const poor = { ...opened, res: { ...opened.res, gold: 0, wood: 0, stone: 0 } };
    const r = L.upgradeSite(poor, 'lost', 'castle', T0);
    expect(r).toMatchObject({ ok: false, reason: 'cost' });
    if (!r.ok && r.reason === 'cost') expect(r.missing.gold).toBeGreaterThan(0);
    const castle1 = must(L.upgradeSite(rich(opened), 'lost', 'castle', T0)).save;
    expect(L.upgradeSite(castle1, 'lost', 'castle', T0)).toMatchObject({ ok: false, reason: 'needs', kind: 'workshop' });
    // the boulder needs an Earth dragon; Sparky is Fire
    expect(L.clearObstacle(rich(castle1), 'lost', 'boulder')).toMatchObject({ ok: false, reason: 'helper', element: 'earth' });
  });

  it('clearing an obstacle opens new land and rewards the child', () => {
    const s = withHelper();
    const r = must(L.clearObstacle(s, 'lost', 'rubble'));
    expect(r.save.islands.lost.regions).toContain(1);
    expect(r.events).toContainEqual({ type: 'region', island: 'lost', region: 1 });
    expect(r.save.res.stone).toBeGreaterThan(s.res.stone);
    expect(L.clearObstacle(r.save, 'lost', 'rubble')).toMatchObject({ ok: false, reason: 'max' });
  });

  it('restoring a nest finds an egg and a cave needs the right dragon', () => {
    let s = rich(must(L.clearObstacle(withHelper(), 'lost', 'rubble')).save);
    const r = must(L.upgradeSite(s, 'lost', 'nest2', T0));
    expect(r.events.some((e) => e.type === 'egg')).toBe(true);
    s = must(L.clearObstacle(r.save, 'lost', 'vines')).save;
    expect(L.exploreCave(s, 'lost', 'crystalcave')).toMatchObject({ ok: false, reason: 'helper', element: 'earth' });
    s = addDragon(s, 'pebblehorn');
    const baby = s.dragons.find((d) => d.species === 'pebblehorn')!;
    expect(L.exploreCave(s, 'lost', 'crystalcave')).toEqual({ ok: false, reason: 'young', dragon: baby.id });
    s = grown(s);
    const c = must(L.exploreCave(s, 'lost', 'crystalcave'));
    expect(c.save.eggs.some((e) => e.species === 'crystalhorn')).toBe(true);
  });

  it('unlocks the second island once the harbour is rebuilt', () => {
    let s = rich(must(L.clearObstacle(withHelper(), 'lost', 'rubble')).save);
    expect(L.travel(s, 'emberfall')).toMatchObject({ ok: false, reason: 'locked' });
    s = must(L.clearObstacle(s, 'lost', 'vines')).save;
    for (const id of ['castle', 'workshop', 'castle', 'harbour']) s = must(L.upgradeSite(s, 'lost', id, T0)).save;
    expect(L.islandUnlocked(s, 'emberfall')).toBe(true);
    const t = must(L.travel(s, 'emberfall'));
    expect(t.save.island).toBe('emberfall');
    expect(t.events).toContainEqual({ type: 'story', id: 'arrive-emberfall' });
    expect(L.islandUnlocked(t.save, 'frostmoon')).toBe(false);
  });
});

describe('farming and crafting', () => {
  it('plants, helps crops grow with taps, and harvests', () => {
    let s = rich(must(L.clearObstacle(withHelper(), 'lost', 'rubble')).save);
    s = must(L.upgradeSite(s, 'lost', 'farm', T0)).save;
    s = must(L.plant(s, 'lost', 'farm', 0, 'dragonberry', T0)).save;
    expect(L.harvest(s, 'lost', 'farm', 0, T0 + 1000)).toMatchObject({ ok: false, reason: 'notReady' });
    for (let i = 0; i < 5; i++) s = must(L.tendCrop(s, 'lost', 'farm', 0, T0 + 1000)).save;
    const h = must(L.harvest(s, 'lost', 'farm', 0, T0 + 1000));
    expect(h.save.res.dragonberry).toBe(s.res.dragonberry + 5);
    expect(L.plant(h.save, 'lost', 'farm', 0, 'goldenfruit', T0)).toMatchObject({ ok: false, reason: 'locked' });
  });

  it('crafts at the workshop', () => {
    let s = rich(must(L.clearObstacle(withHelper(), 'lost', 'rubble')).save);
    expect(L.craft(s, 'crystal-small')).toMatchObject({ ok: false, reason: 'needs' });
    s = must(L.clearObstacle(s, 'lost', 'vines')).save;
    s = must(L.upgradeSite(s, 'lost', 'workshop', T0)).save;
    s = { ...s, res: { ...s.res, crystals: 0 } };
    expect(must(L.craft(s, 'crystal-small')).save.res.crystals).toBe(2);
  });
});

describe('decorating', () => {
  it('places, moves, recolours and removes decorations with a full refund', () => {
    let s = rich(must(L.clearObstacle(withHelper(), 'lost', 'rubble')).save);
    s = must(L.upgradeSite(s, 'lost', 'castle', T0)).save;
    const gold = s.res.gold;
    const spot = { x: 720, y: 830 };
    expect(L.isOpenLand(s, 'lost', spot.x, spot.y, 12, '')).toBe(true);
    const p = must(L.placeDecor(s, 'lost', 'fountain', spot.x, spot.y));
    expect(p.save.res.gold).toBe(gold - 60);
    const moved = must(L.moveDecor(p.save, 'lost', p.decor.id, 760, 850)).save;
    expect(moved.islands.lost.decor[0]).toMatchObject({ x: 760, y: 850 });
    const coloured = must(L.editDecor(moved, 'lost', p.decor.id, { color: 1, flip: true })).save;
    expect(coloured.islands.lost.decor[0]).toMatchObject({ color: 1, flip: true });
    const removed = must(L.removeDecor(coloured, 'lost', p.decor.id));
    expect(removed.save.islands.lost.decor).toHaveLength(0);
    expect(removed.save.res.gold).toBe(gold);
    // undo of a removal puts it back exactly
    expect(must(L.restoreDecor(removed.save, 'lost', removed.removed)).save.islands.lost.decor[0]).toMatchObject({ x: 760, y: 850, color: 1 });
  });

  it('refuses to place decorations on buildings, water or locked land', () => {
    const s = rich(withFirstDragon());
    const castle = L.siteDef('lost', 'castle')!;
    expect(L.isOpenLand(s, 'lost', castle.x, castle.y)).toBe(false); // locked region (and a building)
    const hatchery = L.siteDef('lost', 'hatchery')!;
    expect(L.isOpenLand(s, 'lost', hatchery.x, hatchery.y)).toBe(false);
    expect(L.isOpenLand(s, 'lost', 20, 20)).toBe(false);
  });
});

describe('helpers', () => {
  it('asks babies to grow up before big jobs, and says which one', () => {
    const s = withFirstDragon();
    const id = s.dragons[0].id;
    expect(L.clearObstacle(s, 'lost', 'rubble')).toEqual({ ok: false, reason: 'young', dragon: id });
    expect(L.clearObstacle(s, 'lost', 'rubble', id)).toEqual({ ok: false, reason: 'young', dragon: id });
    expect(L.clearObstacle(grown(s), 'lost', 'rubble', id).ok).toBe(true);
  });

  it('can always raise the first dragon to a helper with what a new game starts with', () => {
    let s = withFirstDragon();
    const id = s.dragons[0].id;
    let t = T0;
    // petting is free and always works, so nobody can ever get stuck
    for (let i = 0; i < 40 && s.dragons[0].stage < L.HELPER_STAGE; i++) s = must(L.careFor(s, id, 'pet', (t += L.CARE_COOLDOWN))).save;
    expect(s.dragons[0].stage).toBe(1);
  });
});

describe('dragon wishes', () => {
  const learnt = (s: LdiSave) => ({ ...s, quests: [...s.quests, 'feed1'] });
  const wishing = (s: LdiSave, wish: LdiSave['wish']): LdiSave => ({ ...learnt(s), wish });

  it('waits until feeding is learnt, then appears and stays as long as it takes', () => {
    const s = withFirstDragon();
    expect(L.refreshWish(s, T0 + 1e9)).toBe(s);
    let w = L.refreshWish(learnt(s), T0);
    expect(w.wish).toBeNull();
    expect(L.refreshWish(w, T0 + 1000).wish).toBeNull();
    w = L.refreshWish(w, T0 + 60_000);
    expect(w.wish?.dragon).toBe(s.dragons[0].id);
    expect(L.refreshWish(w, T0 + 1e9)).toBe(w);
    expect(normalizeSave(JSON.parse(JSON.stringify(w)), T0 + 60_000).wish).toEqual(w.wish);
  });

  it('only asks for things that can be done today', () => {
    const s = { ...withFirstDragon() };
    const kinds = (x: LdiSave) => L.possibleWishes(x, x.dragons[0]).map((w) => w.kind);
    expect(kinds(s)).not.toContain('friend'); // all alone
    expect(kinds(s)).not.toContain('splash'); // no water habitat
    expect(kinds(s)).not.toContain('snack'); // no sunfruit, and no farm to grow it
    expect(L.possibleWishes({ ...s, res: { ...s.res, sunfruit: 1 } }, s.dragons[0])).toContainEqual({ dragon: s.dragons[0].id, kind: 'snack', food: 'sunfruit' });
    const pair = addDragon(s, 'bubblefin');
    expect(kinds(pair)).toContain('friend');
    // a friend who lives on another island can't pop over
    const away = { ...pair, dragons: pair.dragons.map((d, i) => (i ? { ...d, home: { island: 'emberfall' as const, site: 'ePlotA' } } : d)) };
    expect(kinds(away)).not.toContain('friend');
    const pool = must(L.buildHabitat(must(L.upgradeSite(rich(pair), 'lost', 'hatchery', T0)).save, 'lost', 'plotA', 'water', T0)).save;
    expect(kinds(pool)).toContain('splash');
  });

  it('helps the dragon grow and gives gold when granted, once', () => {
    const s = withFirstDragon();
    const id = s.dragons[0].id;
    const r = must(L.grantWish(wishing(s, { dragon: id, kind: 'song' }), T0));
    expect(r.save.dragons[0].xp).toBe(s.dragons[0].xp + L.WISH_XP);
    expect(r.save.res.gold).toBe(s.res.gold + L.WISH_GOLD);
    expect(r.save.wish).toBeNull();
    expect(r.save.stats.wishes).toBe(1);
    expect(L.grantWish(r.save, T0).ok).toBe(false);
    expect(L.refreshWish(r.save, T0 + 1000).wish).toBeNull();
  });

  it('grants a snack by feeding exactly that food, and skipping costs nothing', () => {
    let s = withFirstDragon();
    const id = s.dragons[0].id;
    s = wishing({ ...s, res: { ...s.res, sunfruit: 2 } }, { dragon: id, kind: 'snack', food: 'sunfruit' });
    expect(L.grantWish(s, T0).ok).toBe(false);
    const other = must(L.feedDragon(s, id, 'dragonberry', T0));
    expect(other.wish).toBe(false);
    expect(other.save.wish).not.toBeNull();
    expect(must(L.feedDragon(s, id, 'sunfruit', T0))).toMatchObject({ wish: true, save: { wish: null } });
    const later = L.skipWish(s, T0);
    expect(later).toMatchObject({ wish: null, res: s.res, dragons: s.dragons });
  });
});

describe('a very full game', () => {
  const crowd = (n: number): LdiSave => {
    const s = withFirstDragon();
    return { ...s, dragons: Array.from({ length: n }, (_, i) => ({ ...s.dragons[0], id: `d${i + 100}` })), nextId: 9000 };
  };
  const egg = (s: LdiSave, species: string): LdiSave => ({ ...s, nests: [{ egg: { id: 'e8000', species, from: 'test' }, warmth: 100 }, null, null] });

  it('always lets a new kind of dragon hatch, so the collection can be finished', () => {
    const s = crowd(MAX_DRAGONS);
    expect(L.hatch(egg(s, 'emberwing'), 0, T0)).toMatchObject({ ok: false, reason: 'crowded' });
    const r = must(L.hatch(egg(s, 'skycrown'), 0, T0));
    expect(r.save.dragons).toHaveLength(MAX_DRAGONS + 1);
    // ...and it's still there after closing the game
    expect(normalizeSave(JSON.parse(JSON.stringify(r.save)), T0).dragons).toHaveLength(MAX_DRAGONS + 1);
  });

  it('stops selling eggs that could never hatch, but not ones that can', () => {
    let s = rich(crowd(MAX_DRAGONS));
    s = { ...must(L.upgradeSite(s, 'lost', 'hatchery', T0)).save };
    s = { ...s, res: { ...s.res, dragonberry: 100 }, species: ['emberwing', 'flamecrest'] };
    expect(L.findEgg(s, 'fire')).toMatchObject({ ok: false, reason: 'crowded' });
    expect(L.findEgg(s, 'earth').ok).toBe(true);
  });

  it('never loses waiting eggs, and asks for some to be hatched before finding more', () => {
    let s = must(L.upgradeSite(rich(withFirstDragon()), 'lost', 'hatchery', T0)).save;
    s = { ...s, res: { ...s.res, dragonberry: 100 }, eggs: Array.from({ length: 70 }, (_, i) => ({ id: `e${i + 500}`, species: 'mossback', from: 'test' })) };
    expect(normalizeSave(JSON.parse(JSON.stringify(s)), T0).eggs).toHaveLength(70);
    expect(L.findEgg(s, 'earth')).toMatchObject({ ok: false, reason: 'eggs' });
    expect(L.findEgg({ ...s, eggs: s.eggs.slice(0, MAX_WAITING_EGGS - 1) }, 'earth').ok).toBe(true);
  });

  it('gives back the glowing egg if a damaged save has no dragons and no eggs', () => {
    const s = normalizeSave({ version: 1, dragons: [{ id: 'd1', species: 'nonsense' }], nests: [null, null, null], eggs: [] }, T0);
    expect(s.nests[0]?.egg.species).toBe('emberwing');
    // but never hands out a second one
    expect(normalizeSave(JSON.parse(JSON.stringify(withFirstDragon())), T0).nests[0]).toBeNull();
  });

  it('gives up old photos before it gives up dragons when the device is full', () => {
    const s = { ...withFirstDragon(), photos: ['data:image/a', 'data:image/b', 'data:image/c'] };
    const kept: LdiSave[] = [];
    const sdk = (fits: number) => ({ progress: { save: (d: LdiSave) => d.photos.length <= fits && !!kept.push(d) } }) as never;
    expect(writeSave(sdk(1), s)).toBe(true);
    expect(kept[0]).toMatchObject({ photos: ['data:image/a'], dragons: s.dragons });
    expect(writeSave(sdk(-1), s)).toBe(false);
  });
});

describe('the storehouse', () => {
  it('can always hold enough to upgrade itself, whatever level it is', () => {
    BUILDINGS.storage.levels.forEach((l, i) => expect(Math.max(l.cost.wood ?? 0, l.cost.stone ?? 0, l.cost.crystals ?? 0)).toBeLessThanOrEqual(STORAGE_CAPS[i]));
    const biggest = Math.max(...ISLANDS.flatMap((i) => i.sites).flatMap((s) => (s.kind === 'building' ? (s.levels ?? BUILDINGS[s.building].levels) : [])).flatMap((l) => Object.entries(l.cost).filter(([k]) => k !== 'gold').map(([, v]) => v as number)));
    expect(biggest).toBeLessThanOrEqual(STORAGE_CAPS[STORAGE_CAPS.length - 1]);
  });

  it('says when something costs more than it can hold', () => {
    const s = withFirstDragon();
    expect(L.overStorage(s, { wood: STORAGE_CAPS[0] + 10 })).toBe(true);
    expect(L.overStorage(s, { wood: STORAGE_CAPS[0], gold: 99999 })).toBe(false);
  });

  it('collects a whole island in one tap from level 2, exactly as much as tapping each place', () => {
    let s = rich(withFirstDragon());
    s = must(L.upgradeSite(s, 'lost', 'hatchery', T0)).save;
    s = must(L.buildHabitat(s, 'lost', 'plotA', 'fire', T0)).save;
    s = must(L.buildHabitat(addDragon(s, 'pebblehorn'), 'lost', 'plotB', 'earth', T0)).save;
    s = { ...s, res: { ...s.res, wood: 10, stone: 10 } };
    const later = T0 + 120_000;
    expect(L.collectAll(s, 'lost', later)).toMatchObject({ ok: false, reason: 'needs', kind: 'storage' });
    s = { ...s, islands: { ...s.islands, lost: { ...s.islands.lost, sites: { ...s.islands.lost.sites, storage: { level: 2 } } } } };
    expect(L.readySites(s, 'lost', later).sort()).toEqual(['plotA', 'plotB']);
    expect(L.readySites(s, 'lost', T0)).toEqual([]);
    const all = must(L.collectAll(s, 'lost', later));
    const each = must(L.collect(must(L.collect(s, 'lost', 'plotA', later)).save, 'lost', 'plotB', later)).save;
    expect(all.save.res).toEqual(each.res);
    expect(all.from.map((x) => x.site).sort()).toEqual(['plotA', 'plotB']);
    expect(L.collectAll(all.save, 'lost', later)).toMatchObject({ ok: false, reason: 'notReady' });
  });
});

describe('crops', () => {
  it('only grow on farms', () => {
    const s = must(L.buildHabitat(rich(withFirstDragon()), 'lost', 'plotA', 'fire', T0)).save;
    expect(L.plant(s, 'lost', 'plotA', 0, 'dragonberry', T0)).toMatchObject({ ok: false, reason: 'invalid' });
  });
});

describe('Skyhaven', () => {
  it('opens with the sky boat and needs the right dragons for its rainbows', () => {
    let s = rich(withFirstDragon());
    s = { ...s, islands: { ...s.islands, lost: { ...s.islands.lost, sites: { ...s.islands.lost.sites, castle: { level: 3 }, harbour: { level: 2 } } } } };
    expect(L.travel(s, 'skyhaven')).toMatchObject({ ok: false, reason: 'locked' });
    const boat = must(L.upgradeSite(s, 'lost', 'harbour', T0));
    expect(boat.events).toContainEqual({ type: 'island', island: 'skyhaven' });
    s = must(L.travel(boat.save, 'skyhaven')).save;
    expect(L.clearObstacle(s, 'skyhaven', 'rainbow1')).toMatchObject({ ok: false, reason: 'helper', element: 'light' });
    s = grown(addDragon(s, 'sunwhisker'));
    s = must(L.clearObstacle(s, 'skyhaven', 'rainbow1')).save;
    expect(s.islands.skyhaven.regions).toEqual([0, 1]);
  });

  it('only makes Wind Crystals up in the sky', () => {
    let s = rich(withFirstDragon());
    s = { ...s, islands: { ...s.islands, lost: { ...s.islands.lost, sites: { ...s.islands.lost.sites, castle: { level: 3 }, harbour: { level: 3 } } } } };
    s = must(L.buildHabitat(addDragon(s, 'cloudhopper'), 'lost', 'plotA', 'air', T0)).save;
    expect(L.productionRate(s, 'lost', 'plotA').wind).toBeUndefined();
    s = must(L.buildHabitat(s, 'skyhaven', 'sPlotA', 'air', T0)).save;
    s = must(L.assignDragon(s, s.dragons[1].id, 'skyhaven', 'sPlotA', T0)).save;
    expect(L.productionRate(s, 'skyhaven', 'sPlotA').wind).toBeGreaterThan(0);
  });

  it('loads saves from before it existed', () => {
    const old = JSON.parse(JSON.stringify(withFirstDragon()));
    delete old.islands.skyhaven;
    delete old.res.wind;
    delete old.wish;
    delete old.wishAt;
    delete old.evenings;
    const s = normalizeSave(old, T0);
    expect(s.islands.skyhaven).toMatchObject({ regions: [0], visited: false });
    expect(s.res.wind).toBe(0);
    expect(s.evenings).toBe(true);
    expect(s.dragons).toHaveLength(1);
  });
});

describe('quests', () => {
  it('shows three at a time and rewards once', () => {
    const s = withFirstDragon();
    const q = L.activeQuests(s);
    expect(q).toHaveLength(3);
    expect(q[0]).toMatchObject({ done: true });
    const r = must(L.claimQuest(s, 'hatch1'));
    expect(r.save.res.gold).toBe(s.res.gold + 30);
    expect(L.claimQuest(r.save, 'hatch1').ok).toBe(false);
    expect(L.claimQuest(r.save, 'habitat1')).toMatchObject({ ok: false, reason: 'notReady' });
  });
});

describe('save data', () => {
  it('survives garbage and partial saves without crashing', () => {
    for (const raw of [null, 42, 'x', [], { version: 2 }, { version: 1, dragons: 'nope', islands: { lost: { regions: ['a'], sites: { castle: { level: 99 } } } } }]) {
      const s = normalizeSave(raw, T0);
      expect(s.islands.lost.regions).toContain(0);
      expect(s.islands.lost.sites.castle.level).toBeLessThanOrEqual(4);
    }
  });

  it('round-trips a whole world exactly', () => {
    let s = rich(withHelper());
    s = must(L.buildHabitat(s, 'lost', 'plotA', 'fire' as HabitatType, T0)).save;
    s = must(L.clearObstacle(s, 'lost', 'rubble')).save;
    s = must(L.upgradeSite(s, 'lost', 'castle', T0)).save;
    s = must(L.placeDecor(s, 'lost', 'lantern', 720, 830)).save;
    s = must(L.toggleFavourite(s, s.dragons[0].id)).save;
    const back = normalizeSave(JSON.parse(JSON.stringify(s)), T0);
    expect(back).toEqual(s);
  });

  it('frees dragons whose home is invalid instead of losing them', () => {
    const s = must(L.buildHabitat(withFirstDragon(), 'lost', 'plotA', 'fire', T0)).save;
    const broken = JSON.parse(JSON.stringify(s));
    broken.islands.lost.sites.plotA = { level: 0 };
    const back = normalizeSave(broken, T0);
    expect(back.dragons).toHaveLength(1);
    expect(back.dragons[0].home).toBeNull();
  });
});
