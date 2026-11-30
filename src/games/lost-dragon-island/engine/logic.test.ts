import { HABITAT_CAPACITY } from '../data/buildings';
import { SPECIES_BY_ID, growthNeeded } from '../data/dragons';
import type { HabitatType } from '../data/elements';
import * as L from './logic';
import { defaultSave, normalizeSave, type LdiSave } from './state';

const T0 = 1_000_000;

function must<T extends object>(r: L.Result<T>): { save: LdiSave; events: L.GameEvent[] } & T {
  if (!r.ok) throw new Error(`expected ok, got ${JSON.stringify(r)}`);
  return r;
}

/** Fresh save with the first egg hatched. */
function withFirstDragon(): LdiSave {
  let s = defaultSave(T0, 42);
  s = must(L.warmEgg(s, 0, 20)).save;
  return must(L.hatch(s, 0, T0)).save;
}

function rich(s: LdiSave): LdiSave {
  const res = { ...s.res, gold: 100000, wood: 5000, stone: 5000, crystals: 5000, embers: 5000, frost: 5000 };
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
  it('hatches only after enough warming taps, keeping warmth if interrupted', () => {
    let s = defaultSave(T0);
    for (let i = 0; i < 4; i++) s = must(L.warmEgg(s, 0)).save;
    expect(L.hatch(s, 0, T0)).toMatchObject({ ok: false, reason: 'notReady' });
    // "closing the game" = saving and loading again
    s = normalizeSave(JSON.parse(JSON.stringify(s)), T0);
    expect(s.nests[0]!.warmth).toBeGreaterThan(40);
    for (let i = 0; i < 4; i++) s = must(L.warmEgg(s, 0)).save;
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
    const plain = must(L.feedDragon(s, id, 'dragonberry'));
    const fav = must(L.feedDragon(s, id, 'sunfruit'));
    expect(fav.favourite).toBe(true);
    expect(fav.xp).toBeGreaterThan(plain.xp);
    const sp = SPECIES_BY_ID.get('emberwing')!;
    let grew = 0;
    for (let i = 0; i < 40 && s.dragons[0].stage < 2; i++) {
      const r = must(L.feedDragon(s, id, 'sunfruit'));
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
    const s = withFirstDragon();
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
    const s = withFirstDragon();
    const r = must(L.clearObstacle(s, 'lost', 'rubble'));
    expect(r.save.islands.lost.regions).toContain(1);
    expect(r.events).toContainEqual({ type: 'region', island: 'lost', region: 1 });
    expect(r.save.res.stone).toBeGreaterThan(s.res.stone);
    expect(L.clearObstacle(r.save, 'lost', 'rubble')).toMatchObject({ ok: false, reason: 'max' });
  });

  it('restoring a nest finds an egg and a cave needs the right dragon', () => {
    let s = rich(must(L.clearObstacle(withFirstDragon(), 'lost', 'rubble')).save);
    const r = must(L.upgradeSite(s, 'lost', 'nest2', T0));
    expect(r.events.some((e) => e.type === 'egg')).toBe(true);
    s = must(L.clearObstacle(r.save, 'lost', 'vines')).save;
    expect(L.exploreCave(s, 'lost', 'crystalcave')).toMatchObject({ ok: false, reason: 'helper', element: 'earth' });
    s = addDragon(s, 'pebblehorn');
    const c = must(L.exploreCave(s, 'lost', 'crystalcave'));
    expect(c.save.eggs.some((e) => e.species === 'crystalhorn')).toBe(true);
  });

  it('unlocks the second island once the harbour is rebuilt', () => {
    let s = rich(must(L.clearObstacle(withFirstDragon(), 'lost', 'rubble')).save);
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
    let s = rich(must(L.clearObstacle(withFirstDragon(), 'lost', 'rubble')).save);
    s = must(L.upgradeSite(s, 'lost', 'farm', T0)).save;
    s = must(L.plant(s, 'lost', 'farm', 0, 'dragonberry', T0)).save;
    expect(L.harvest(s, 'lost', 'farm', 0, T0 + 1000)).toMatchObject({ ok: false, reason: 'notReady' });
    for (let i = 0; i < 5; i++) s = must(L.tendCrop(s, 'lost', 'farm', 0, T0 + 1000)).save;
    const h = must(L.harvest(s, 'lost', 'farm', 0, T0 + 1000));
    expect(h.save.res.dragonberry).toBe(s.res.dragonberry + 5);
    expect(L.plant(h.save, 'lost', 'farm', 0, 'goldenfruit', T0)).toMatchObject({ ok: false, reason: 'locked' });
  });

  it('crafts at the workshop', () => {
    let s = rich(must(L.clearObstacle(withFirstDragon(), 'lost', 'rubble')).save);
    expect(L.craft(s, 'crystal-small')).toMatchObject({ ok: false, reason: 'needs' });
    s = must(L.clearObstacle(s, 'lost', 'vines')).save;
    s = must(L.upgradeSite(s, 'lost', 'workshop', T0)).save;
    s = { ...s, res: { ...s.res, crystals: 0 } };
    expect(must(L.craft(s, 'crystal-small')).save.res.crystals).toBe(2);
  });
});

describe('decorating', () => {
  it('places, moves, recolours and removes decorations with a full refund', () => {
    let s = rich(must(L.clearObstacle(withFirstDragon(), 'lost', 'rubble')).save);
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
    let s = rich(withFirstDragon());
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
