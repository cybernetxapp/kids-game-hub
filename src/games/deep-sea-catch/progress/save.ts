import type { GameSDK } from '@game-sdk';
import { GEAR_SLOTS, ITEMS, ITEMS_BY_ID, SLOTS, STARTER_GEAR, STARTER_KIT, isGearSlot, itemById, itemPlace, maxLevel, priceForLevel, type GearSlot, type Slot } from '../data/equipment';
import { FISH, FISH_BY_ID, fishById, type FishDef } from '../data/fish';
import { RARITIES, RARITY, type Rarity } from '../data/rarity';
import { TANK_ITEMS, TANK_SIZE, tankItem } from '../data/aquarium';
import { ALL_ZONES, MAX_PIECES, PLACES, placeById, placesOpen, residents, type PlaceDef } from '../data/places';
import { COLOURS, advanceWish, describeWish, makeWish, wishCoins, type FishColour, type WishState } from '../data/wishes';
import { inZone, type PlaceId, type ZoneDef } from '../data/zones';
import type { Finds } from '../engine/Dive';
import { hash2, mulberry32 } from '../engine/rng';

/**
 * Deep Sea Catch save data. Stored through `sdk.progress`, which the hub keeps separately
 * for every child, so each child has their own coins, gear and fish book.
 *
 * Every change is a pure function returning a new save, so it is easy to test and a reward
 * or purchase can never be applied twice by accident (dive results carry an id; purchases
 * check the price and the owned level before deducting).
 */

export interface FishRecord {
  count: number;
  /** Most coins earned from one catch of this species. */
  bestValue: number;
  /** Deepest catch, metres. */
  bestDepth: number;
}

export type OtherPlace = Exclude<PlaceId, 'ocean'>;
export const OTHER_PLACES: readonly OtherPlace[] = ['frozen', 'city'];

export interface DeepSeaSave {
  version: 1;
  /** Spendable Shell Coins. */
  coins: number;
  /** Every coin ever earned. Spending never lowers it. */
  lifetimeCoins: number;
  /** Deepest the hook has ever been anywhere, metres. */
  bestDepth: number;
  /** Deepest the hook has been in each place, metres. */
  placeBest: Record<PlaceId, number>;
  dives: number;
  caught: number;
  /** Zone ids reached at least once. */
  zones: string[];
  /** Item id → owned level (1 for normal items). */
  owned: Record<string, number>;
  /** Gear and cosmetics in use. Its rod, line, sinker, hook and bait are the Open Ocean's. */
  equipped: Record<Slot, string>;
  /** Gear in use in the other places: each place has its own. */
  placeGear: Record<OtherPlace, Record<GearSlot, string>>;
  fish: Record<string, FishRecord>;
  /** Rarities caught at least once. */
  rarities: Rarity[];
  /** Depth milestones (metres) already rewarded. */
  milestones: number[];
  /** Id of the last dive result applied (stops double rewards). */
  lastDive: string;
  /** The biggest single catch: species and coins. */
  bestCatch: { id: string; value: number } | null;
  /** Where the boat is. */
  place: PlaceId;
  /** Map pieces found so far; every 4 open a new place. */
  mapPieces: number;
  /** Dives since the last map piece (makes the next one likelier). */
  mapDry: number;
  /** Pearls to spend on the aquarium. */
  pearls: number;
  /** Pearls ever found, shown as a string of pearls on the boat. */
  pearlsFound: number;
  /** Species the last message in a bottle pointed to. */
  clue: string | null;
  /** Captain Pip's three wishes. */
  wishes: WishState[];
  wishesDone: number;
  /** My Aquarium: the fish living there, decorations owned, and those on show. */
  tank: { fish: string[]; owned: string[]; shown: string[] };
  easyMode: boolean;
  musicOn: boolean;
  soundOn: boolean;
  /** The first-dive tips have been shown. */
  tutorialDone: boolean;
}

export const DEPTH_MILESTONES: readonly number[] = [
  25, 50, 100, 200, 300, 450, 600, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000,
];

export function milestoneReward(m: number): number {
  return Math.round(m * 0.12 + 6);
}

/** Everyone's first wishes: easy to do on the very first trips. */
const FIRST_WISHES: readonly WishState[] = [
  { key: 'catch:clownfish:1', have: 0 },
  { key: 'treasure:any:1', have: 0 },
  { key: 'zone:coral:1', have: 0 },
];

export function defaultSave(): DeepSeaSave {
  const owned: Record<string, number> = {};
  for (const id of Object.values(STARTER_KIT)) owned[id] = 1;
  for (const kit of Object.values(STARTER_GEAR)) for (const id of Object.values(kit)) owned[id] = 1;
  return {
    version: 1,
    coins: 0,
    lifetimeCoins: 0,
    bestDepth: 0,
    placeBest: { ocean: 0, frozen: 0, city: 0 },
    dives: 0,
    caught: 0,
    zones: ['shallows'],
    owned,
    equipped: { ...STARTER_KIT },
    placeGear: { frozen: { ...STARTER_GEAR.frozen }, city: { ...STARTER_GEAR.city } },
    fish: {},
    rarities: [],
    milestones: [],
    lastDive: '',
    bestCatch: null,
    place: 'ocean',
    mapPieces: 0,
    mapDry: 0,
    pearls: 0,
    pearlsFound: 0,
    clue: null,
    wishes: FIRST_WISHES.map((w) => ({ ...w })),
    wishesDone: 0,
    tank: { fish: [], owned: ['tank-weed'], shown: ['tank-weed'] },
    easyMode: false,
    musicOn: true,
    soundOn: true,
    tutorialDone: false,
  };
}

const num = (v: unknown, min: number, max: number, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
const int = (v: unknown, max = 1e12) => Math.floor(num(v, 0, max));

/**
 * Saves from before each place had its own gear: those places used the ocean line. So nobody
 * is sent back up, each place gets the line that reaches the deepest of its zones already
 * visited, ready to use.
 */
function keepReach(save: DeepSeaSave) {
  for (const place of OTHER_PLACES) {
    const zones = placeById(place).world.zones.filter((z) => save.zones.includes(z.id));
    const need = Math.max(0, ...zones.map((z) => z.top));
    if (!need) continue;
    const line = ITEMS.filter((i) => i.category === 'line' && itemPlace(i) === place && (i.depth ?? 0) > need).sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0))[0];
    if (!line) continue;
    save.owned[line.id] = 1;
    save.placeGear[place].line = line.id;
  }
}

/**
 * Saves from before each place had its own record only know the deepest dive anywhere. Works
 * out what must be true from the zones reached and the fish caught in that place.
 */
function guessPlaceBest(save: DeepSeaSave, place: PlaceId): number {
  const zone = placeById(place).world.zones.filter((z) => save.zones.includes(z.id)).at(-1);
  if (!zone) return 0;
  if (place === 'ocean') return Math.min(save.bestDepth, zone.bottom);
  const caught = residents(place).map((r) => save.fish[r.def.id]?.bestDepth ?? 0);
  return Math.min(save.bestDepth, Math.max(zone.top, ...caught));
}

/** Fish that were swapped for a new one: old saves keep the catch under the new name. */
const RENAMED: Record<string, string> = { 'sea-bunny': 'pink-anthias' };
const renamed = (id: string) => RENAMED[id] ?? id;
const renameWish = (key: string) => key.replace(/^(catch:)([^:]+)/, (_, a: string, id: string) => a + renamed(id));

/** Reads saved data defensively: anything missing or malformed falls back to defaults. */
export function normalizeSave(raw: unknown): DeepSeaSave {
  const save = defaultSave();
  if (!raw || typeof raw !== 'object') return save;
  const r = raw as Partial<Record<keyof DeepSeaSave, unknown>>;
  save.coins = int(r.coins);
  save.lifetimeCoins = Math.max(int(r.lifetimeCoins), save.coins);
  save.bestDepth = num(r.bestDepth, 0, 100000);
  save.dives = int(r.dives);
  save.caught = int(r.caught);
  if (Array.isArray(r.zones)) {
    const ids = new Set(['shallows', ...r.zones.filter((z): z is string => typeof z === 'string' && ALL_ZONES.some((d) => d.id === z))]);
    save.zones = ALL_ZONES.filter((z) => ids.has(z.id)).map((z) => z.id);
  }
  if (r.owned && typeof r.owned === 'object') {
    for (const [id, lvl] of Object.entries(r.owned as Record<string, unknown>)) {
      const item = ITEMS_BY_ID.get(id);
      if (!item) continue;
      const level = Math.min(maxLevel(item), int(lvl, 99));
      if (level > 0) save.owned[id] = level;
    }
  }
  for (const kit of Object.values(STARTER_GEAR)) for (const id of Object.values(kit)) save.owned[id] = Math.max(1, save.owned[id] ?? 0);
  const fits = (id: unknown, slot: Slot, place: PlaceId) => {
    const item = typeof id === 'string' ? itemById(id) : undefined;
    return !!item && !!save.owned[item.id] && item.category === slot && (!isGearSlot(slot) || itemPlace(item) === place);
  };
  if (r.equipped && typeof r.equipped === 'object') {
    const eq = r.equipped as Record<string, unknown>;
    for (const slot of SLOTS) if (fits(eq[slot], slot, 'ocean')) save.equipped[slot] = eq[slot] as string;
  }
  if (r.placeGear && typeof r.placeGear === 'object') {
    const pg = r.placeGear as Record<string, unknown>;
    for (const place of OTHER_PLACES) {
      const kit = pg[place];
      if (!kit || typeof kit !== 'object') continue;
      for (const slot of GEAR_SLOTS) if (fits((kit as Record<string, unknown>)[slot], slot, place)) save.placeGear[place][slot] = (kit as Record<string, string>)[slot];
    }
  }
  if (r.fish && typeof r.fish === 'object') {
    for (const [old, rec] of Object.entries(r.fish as Record<string, unknown>)) {
      const id = renamed(old);
      if (!FISH_BY_ID.has(id) || !rec || typeof rec !== 'object') continue;
      const f = rec as Partial<FishRecord>;
      const count = int(f.count, 1e9);
      if (count > 0) save.fish[id] = { count, bestValue: int(f.bestValue), bestDepth: num(f.bestDepth, 0, 100000) };
    }
  }
  if (Array.isArray(r.rarities)) save.rarities = RARITIES.filter((x) => (r.rarities as unknown[]).includes(x));
  if (Array.isArray(r.milestones)) save.milestones = DEPTH_MILESTONES.filter((m) => (r.milestones as unknown[]).includes(m));
  if (typeof r.lastDive === 'string' && r.lastDive.length < 80) save.lastDive = r.lastDive;
  if (r.bestCatch && typeof r.bestCatch === 'object') {
    const b = r.bestCatch as { id?: unknown; value?: unknown };
    if (typeof b.id === 'string' && FISH_BY_ID.has(renamed(b.id))) save.bestCatch = { id: renamed(b.id), value: int(b.value) };
  }
  save.mapPieces = int(r.mapPieces, MAX_PIECES);
  save.mapDry = int(r.mapDry, 99);
  save.pearls = int(r.pearls, 1e6);
  save.pearlsFound = Math.max(int(r.pearlsFound, 1e6), save.pearls);
  if (typeof r.clue === 'string' && FISH_BY_ID.has(renamed(r.clue)) && !save.fish[renamed(r.clue)]) save.clue = renamed(r.clue);
  if (placesOpen(save.mapPieces).some((p) => p.id === r.place)) save.place = r.place as PlaceId;
  save.wishesDone = int(r.wishesDone, 1e9);
  if (Array.isArray(r.wishes)) {
    const good = (r.wishes as unknown[])
      .filter((w): w is WishState => !!w && typeof w === 'object' && typeof (w as WishState).key === 'string')
      .map((w) => ({ ...w, key: renameWish(w.key) }))
      .filter((w) => !!describeWish(w.key));
    if (good.length === 3) save.wishes = good.map((w) => ({ key: w.key, have: Math.min(describeWish(w.key)!.goal - 1, int(w.have, 99)) }));
  }
  if (r.tank && typeof r.tank === 'object') {
    const q = r.tank as Record<string, unknown>;
    const ids = (v: unknown) => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])];
    save.tank.fish = [...new Set(ids(q.fish).map(renamed))].filter((id) => save.fish[id]).slice(0, TANK_SIZE);
    save.tank.owned = TANK_ITEMS.map((i) => i.id).filter((id) => id === 'tank-weed' || ids(q.owned).includes(id));
    if (Array.isArray(q.shown)) save.tank.shown = save.tank.owned.filter((id) => ids(q.shown).includes(id));
  }
  for (const k of ['easyMode', 'musicOn', 'soundOn', 'tutorialDone'] as const) if (typeof r[k] === 'boolean') save[k] = r[k] as boolean;
  if (!r.placeGear) keepReach(save);
  const best = (r.placeBest && typeof r.placeBest === 'object' ? r.placeBest : {}) as Record<string, unknown>;
  for (const p of PLACES) {
    const known = best[p.id];
    save.placeBest[p.id] = typeof known === 'number' && Number.isFinite(known) ? num(known, 0, 100000) : guessPlaceBest(save, p.id);
    save.bestDepth = Math.max(save.bestDepth, save.placeBest[p.id]);
  }
  return save;
}

export function loadSave(sdk: GameSDK): DeepSeaSave {
  try {
    return normalizeSave(sdk.progress.load());
  } catch {
    return defaultSave();
  }
}

export function writeSave(sdk: GameSDK, save: DeepSeaSave): boolean {
  try {
    return sdk.progress.save(save);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------
// Dive results and rewards
// ---------------------------------------------------------------------------------------

export interface DiveResult {
  /** Unique per dive, so the same result can't be rewarded twice. */
  id: string;
  /** Deepest point of this dive, metres. */
  maxDepth: number;
  /** The fish brought up, if any. */
  catch: { speciesId: string; depth: number } | null;
  /** Where the dive was. Defaults to the open ocean. */
  place?: PlaceId;
  /** Treasure picked up on the way down. */
  finds?: Finds;
}

export interface RewardLine {
  label: string;
  coins: number;
  kind: 'fish' | 'depth' | 'rod' | 'new' | 'rarity' | 'zone' | 'milestone' | 'explore' | 'treasure' | 'wish' | 'complete';
}

export interface Reward {
  lines: RewardLine[];
  total: number;
  fish: FishDef | null;
  depth: number;
  /** Deepest point of the dive, metres. */
  maxDepth: number;
  isNewSpecies: boolean;
  newRarity: Rarity | null;
  newZones: ZoneDef[];
  /** Deeper than ever before in this place. */
  newRecord: boolean;
  /** Coins earned for the fish itself (fish + depth + rod bonus). */
  catchValue: number;
  pearls: number;
  maps: number;
  /** A fish a message in a bottle gave a clue about. */
  clue: FishDef | null;
  /** A place the map pieces have just opened. */
  newPlace: PlaceDef | null;
}

/** Coins for a fish caught at `depth` metres with a rod giving `coinBonus` (0.2 = +20%). */
export function fishValue(fish: FishDef, depth: number, coinBonus: number): { base: number; depthBonus: number; rodBonus: number; total: number } {
  const base = fish.value;
  const depthBonus = Math.round(depth * 0.04);
  const rodBonus = Math.round((base + depthBonus) * coinBonus);
  return { base, depthBonus, rodBonus, total: base + depthBonus + rodBonus };
}

export function exploreReward(depth: number): number {
  return Math.max(1, Math.round(depth * 0.05 + 2));
}

export const chestReward = (depth: number): number => Math.round(12 + depth * 0.045);

/** A bottle's clue: an uncaught fish you could reach now, somewhere you can already sail. Rarer ones first. */
function pickClue(save: DeepSeaSave, rng: () => number): FishDef | null {
  const list = placesOpen(save.mapPieces)
    .flatMap((p) => {
      const kit = gearOf(save, p.id);
      const reach = itemById(kit.line)?.depth ?? 100;
      const size = itemById(kit.rod)?.maxSize ?? 2;
      return residents(p.id).filter((r) => !save.fish[r.def.id] && r.min < reach * 0.9 && r.def.size <= size);
    })
    .map((r) => r.def)
    .sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
  return list.length ? list[Math.floor(rng() * Math.min(3, list.length))] : null;
}

export function discoveryBonus(fish: FishDef): number {
  return Math.max(5, Math.round(fish.value * 0.35));
}

const zoneFish = (zone: ZoneDef) => FISH.filter((f) => f.zone === zone.id);
/** Every fish that lives in this zone is in the fish book. */
export const zoneComplete = (save: DeepSeaSave, zone: ZoneDef): boolean => zoneFish(zone).every((f) => save.fish[f.id]);
/** Shell Coins for finding the last fish of a zone. */
export const zoneCompleteReward = (zone: ZoneDef): number => Math.round(40 + zone.bottom * 0.08);

/**
 * Applies a finished dive to the save. Returns null if this dive was already applied.
 */
export function applyDive(save: DeepSeaSave, result: DiveResult, coinBonus: number): { save: DeepSeaSave; reward: Reward } | null {
  if (!result.id || save.lastDive === result.id) return null;
  const lines: RewardLine[] = [];
  const next: DeepSeaSave = {
    ...save,
    fish: { ...save.fish },
    zones: [...save.zones],
    rarities: [...save.rarities],
    milestones: [...save.milestones],
    lastDive: result.id,
    dives: save.dives + 1,
  };
  const maxDepth = Math.max(0, result.maxDepth, result.catch?.depth ?? 0);

  let fish: FishDef | null = null;
  let isNewSpecies = false;
  let newRarity: Rarity | null = null;
  let catchValue = 0;
  if (result.catch) {
    fish = fishById(result.catch.speciesId) ?? null;
  }
  if (fish && result.catch) {
    const v = fishValue(fish, result.catch.depth, coinBonus);
    catchValue = v.total;
    lines.push({ label: fish.name, coins: v.base, kind: 'fish' });
    if (v.depthBonus > 0) lines.push({ label: 'Depth bonus', coins: v.depthBonus, kind: 'depth' });
    if (v.rodBonus > 0) lines.push({ label: 'Rod bonus', coins: v.rodBonus, kind: 'rod' });
    const prev = save.fish[fish.id];
    isNewSpecies = !prev;
    if (isNewSpecies) lines.push({ label: 'New fish discovered!', coins: discoveryBonus(fish), kind: 'new' });
    next.fish[fish.id] = {
      count: (prev?.count ?? 0) + 1,
      bestValue: Math.max(prev?.bestValue ?? 0, v.total),
      bestDepth: Math.max(prev?.bestDepth ?? 0, result.catch.depth),
    };
    next.caught = save.caught + 1;
    const home = ALL_ZONES.find((z) => z.id === fish!.zone);
    if (isNewSpecies && home && zoneComplete(next, home)) lines.push({ label: `Every fish in ${inZone(home)}!`, coins: zoneCompleteReward(home), kind: 'complete' });
    if (!save.rarities.includes(fish.rarity)) {
      newRarity = fish.rarity;
      next.rarities = RARITIES.filter((r) => r === fish!.rarity || save.rarities.includes(r));
      const bonus = RARITY[fish.rarity].firstBonus;
      if (bonus > 0) lines.push({ label: `First ${RARITY[fish.rarity].label} fish!`, coins: bonus, kind: 'rarity' });
    }
    if (!save.bestCatch || v.total > save.bestCatch.value) next.bestCatch = { id: fish.id, value: v.total };
  } else {
    lines.push({ label: `Explored to ${Math.round(maxDepth)} m`, coins: exploreReward(maxDepth), kind: 'explore' });
  }

  // Treasure.
  const finds = result.finds ?? { chests: [], pearls: 0, bottles: 0, maps: 0 };
  if (finds.chests.length) {
    const coins = finds.chests.reduce((n, depth) => n + chestReward(depth), 0);
    lines.push({ label: finds.chests.length > 1 ? `${finds.chests.length} treasure chests` : 'Treasure chest', coins, kind: 'treasure' });
  }
  next.pearls = save.pearls + finds.pearls;
  next.pearlsFound = save.pearlsFound + finds.pearls;
  next.mapPieces = Math.min(MAX_PIECES, save.mapPieces + finds.maps);
  next.mapDry = finds.maps ? 0 : save.mapDry + 1;
  const newPlace = PLACES.find((p) => p.pieces > save.mapPieces && p.pieces <= next.mapPieces) ?? null;
  if (next.clue && next.fish[next.clue]) next.clue = null;
  let clue: FishDef | null = null;
  if (finds.bottles) {
    clue = pickClue(next, mulberry32(hash2(next.dives, 77)));
    if (clue) next.clue = clue.id;
    else lines.push({ label: 'Message in a bottle', coins: chestReward(maxDepth), kind: 'treasure' });
  }

  // New zones reached on this dive.
  const world = placeById(result.place ?? 'ocean').world;
  const deepestZone = world.zoneIndexAtMetres(maxDepth);
  const newZones: ZoneDef[] = [];
  for (let i = 0; i <= deepestZone; i++) {
    const z = world.zones[i];
    if (!next.zones.includes(z.id)) {
      newZones.push(z);
      if (z.firstVisitBonus > 0) lines.push({ label: `Reached ${z.name}!`, coins: z.firstVisitBonus, kind: 'zone' });
    }
  }
  if (newZones.length) {
    const ids = new Set([...next.zones, ...newZones.map((z) => z.id)]);
    next.zones = ALL_ZONES.filter((z) => ids.has(z.id)).map((z) => z.id);
  }

  // Depth milestones.
  for (const m of DEPTH_MILESTONES) {
    if (m <= maxDepth + 0.5 && !next.milestones.includes(m)) {
      next.milestones.push(m);
      lines.push({ label: `${m.toLocaleString('en-GB')} m milestone`, coins: milestoneReward(m), kind: 'milestone' });
    }
  }
  next.milestones.sort((a, b) => a - b);

  // Captain Pip's wishes.
  const kit = gearOf(save, world.id);
  const reach = itemById(kit.line)?.depth ?? 100;
  next.wishes = save.wishes.map((w) =>
    advanceWish(w, {
      fish,
      zone: fish && result.catch ? world.zones[world.zoneIndexAtMetres(result.catch.depth)].id : null,
      isNew: isNewSpecies,
      maxDepth,
      treasures: finds.chests.length + finds.pearls + finds.bottles + finds.maps,
    }),
  );
  next.wishes.forEach((w, i) => {
    const info = describeWish(w.key);
    if (info && w.have < info.goal) return;
    if (info) {
      next.wishesDone++;
      lines.push({ label: `Wish: ${info.text}`, coins: wishCoins(w.key, reach), kind: 'wish' });
    }
    const others = next.wishes.filter((_, k) => k !== i);
    const ctx = { reach, place: world.id, maxFishSize: itemById(kit.rod)?.maxSize ?? 2, found: new Set(Object.keys(next.fish)) };
    next.wishes[i] = makeWish(ctx, others, mulberry32(hash2(next.wishesDone, next.dives * 31 + i)));
  });

  const newRecord = maxDepth > save.placeBest[world.id] + 0.5;
  next.placeBest = { ...save.placeBest, [world.id]: Math.max(save.placeBest[world.id], maxDepth) };
  next.bestDepth = Math.max(save.bestDepth, maxDepth);
  const total = lines.reduce((n, l) => n + l.coins, 0);
  next.coins = save.coins + total;
  next.lifetimeCoins = save.lifetimeCoins + total;
  return {
    save: next,
    reward: { lines, total, fish, depth: result.catch?.depth ?? maxDepth, maxDepth, isNewSpecies, newRarity, newZones, newRecord, catchValue, pearls: finds.pearls, maps: next.mapPieces - save.mapPieces, clue, newPlace },
  };
}

// ---------------------------------------------------------------------------------------
// Shop
// ---------------------------------------------------------------------------------------

export const ownedLevel = (save: DeepSeaSave, id: string) => save.owned[id] ?? 0;

/** The price of the next purchase of an item, or null if it can't be bought any more. */
export function nextPrice(save: DeepSeaSave, id: string): number | null {
  const item = itemById(id);
  if (!item) return null;
  const level = ownedLevel(save, id);
  if (level >= maxLevel(item)) return null;
  return priceForLevel(item, level + 1);
}

export type BuyResult = { ok: true; save: DeepSeaSave; price: number; level: number } | { ok: false; reason: 'unknown' | 'owned' | 'coins' };

/**
 * Buys an item (or the next level of a gadget). Coins are only deducted when everything
 * checks out, and never below zero. Bought gear is equipped straight away.
 */
export function buy(save: DeepSeaSave, id: string): BuyResult {
  const item = itemById(id);
  if (!item) return { ok: false, reason: 'unknown' };
  const price = nextPrice(save, id);
  if (price === null) return { ok: false, reason: 'owned' };
  if (save.coins < price) return { ok: false, reason: 'coins' };
  const level = ownedLevel(save, id) + 1;
  const bought: DeepSeaSave = { ...save, coins: save.coins - price, owned: { ...save.owned, [id]: level } };
  return { ok: true, save: item.category === 'gadget' ? bought : equip(bought, id), price, level };
}

export function equip(save: DeepSeaSave, id: string): DeepSeaSave {
  const item = itemById(id);
  if (!item || item.category === 'gadget' || !save.owned[id]) return save;
  const place = itemPlace(item);
  if (place !== 'ocean' && isGearSlot(item.category)) {
    if (save.placeGear[place][item.category] === id) return save;
    return { ...save, placeGear: { ...save.placeGear, [place]: { ...save.placeGear[place], [item.category]: id } } };
  }
  if (save.equipped[item.category] === id) return save;
  return { ...save, equipped: { ...save.equipped, [item.category]: id } };
}

/** Everything in use in a place: that place's gear, plus the shared cosmetics. */
export function gearOf(save: DeepSeaSave, place: PlaceId = save.place): Record<Slot, string> {
  return place === 'ocean' ? save.equipped : { ...save.equipped, ...save.placeGear[place] };
}

// ---------------------------------------------------------------------------------------
// Places and the aquarium
// ---------------------------------------------------------------------------------------

export function sailTo(save: DeepSeaSave, place: PlaceId): DeepSeaSave {
  if (save.place === place || !placesOpen(save.mapPieces).some((p) => p.id === place)) return save;
  return { ...save, place };
}

/** If a wish can't be done where the boat is now: the open place where it can. */
export function wishElsewhere(save: DeepSeaSave, key: string): PlaceDef | null {
  const [kind, a] = key.split(':');
  const possible = (p: PlaceDef): boolean => {
    if (kind === 'catch') return residents(p.id).some((r) => r.def.id === a);
    if (kind === 'colour') return residents(p.id).some((r) => COLOURS[a as FishColour]?.includes(r.def.id));
    if (kind === 'zone') return p.world.zones.some((z) => z.id === a);
    if (kind === 'depth') return (itemById(gearOf(save, p.id).line)?.depth ?? 100) >= Number(a);
    return true;
  };
  return possible(placeById(save.place)) ? null : (placesOpen(save.mapPieces).find(possible) ?? null);
}

/** Puts a caught fish in the tank, or lets it out again. A full tank stays as it is. */
export function toggleTankFish(save: DeepSeaSave, id: string): DeepSeaSave {
  if (!save.fish[id]) return save;
  const has = save.tank.fish.includes(id);
  if (!has && save.tank.fish.length >= TANK_SIZE) return save;
  return { ...save, tank: { ...save.tank, fish: has ? save.tank.fish.filter((f) => f !== id) : [...save.tank.fish, id] } };
}

/** Buys a decoration and shows it, or hides/shows one already owned. Returns the same save if it can't. */
export function tapTankItem(save: DeepSeaSave, id: string): DeepSeaSave {
  const item = tankItem(id);
  if (!item) return save;
  const { owned, shown } = save.tank;
  if (owned.includes(id)) return { ...save, tank: { ...save.tank, shown: shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id] } };
  const pearls = item.pearls ?? 0;
  if (save.coins < item.price || save.pearls < pearls) return save;
  return { ...save, coins: save.coins - item.price, pearls: save.pearls - pearls, tank: { ...save.tank, owned: [...owned, id], shown: [...shown, id] } };
}

export const discoveredCount = (save: DeepSeaSave) => Object.keys(save.fish).length;
