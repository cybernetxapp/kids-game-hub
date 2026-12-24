import {
  BUILDINGS,
  FARM_FIELDS,
  HABITAT_CAPACITY,
  HABITAT_COSTS,
  HABITAT_HOLD_MINUTES,
  HABITAT_NEEDS,
  HABITAT_UNLOCKS,
  RECIPES,
  STORAGE_CAPS,
  type BuildingKind,
  type LevelDef,
} from '../data/buildings';
import { DECORATIONS, DECOR_BY_ID } from '../data/decorations';
import { RARITY, SPECIES, SPECIES_BY_ID, growthNeeded, type Rarity, type SpeciesDef, type Stage } from '../data/dragons';
import { HABITAT_BY_TYPE, HABITATS, elementOf, type ElementId, type HabitatType } from '../data/elements';
import { ISLANDS, WORLD_H, WORLD_W, islandById, type EggGrant, type IslandId, type Reward, type SiteDef } from '../data/islands';
import { ACTIVE_QUESTS, QUESTS, type Goal, type QuestDef } from '../data/quests';
import { FOODS, FOOD_BY_ID, FOOD_IDS, MATERIAL_BY_ID, addBags, isFood, type Bag, type FoodId, type ResourceId } from '../data/resources';
import type { DecorState, DragonState, EggState, ForageKind, IslandState, LdiSave, SiteState, WishState } from './state';
import { MAX_DRAGONS, MAX_NESTS, MAX_PHOTOS, MAX_WAITING_EGGS } from './state';

/**
 * Every game rule, as pure functions: (save, ...) -> new save (+ events), never mutating the input.
 * The UI calls these, then saves the result straight away. The balance test drives the same
 * functions with a bot to prove the whole journey (first egg -> third island) is achievable.
 */

// ---------------------------------------------------------------------------------------------
// Events and results
// ---------------------------------------------------------------------------------------------

export type GameEvent =
  | { type: 'egg'; egg: EggState }
  | { type: 'region'; island: IslandId; region: number }
  | { type: 'newSpecies'; species: string }
  | { type: 'grew'; dragonId: string; stage: Stage }
  | { type: 'reward'; bag: Bag }
  | { type: 'decor'; decor: string[] }
  | { type: 'story'; id: string }
  | { type: 'full'; resources: ResourceId[] }
  | { type: 'island'; island: IslandId };

export type Fail =
  | { ok: false; reason: 'cost'; missing: Bag }
  | { ok: false; reason: 'needs'; kind: BuildingKind; level: number }
  | { ok: false; reason: 'helper'; element: ElementId | 'any' }
  /** The right dragon is here, but it's still a baby. */
  | { ok: false; reason: 'young'; dragon: string }
  | { ok: false; reason: 'locked' | 'max' | 'invalid' | 'full' | 'space' | 'busy' | 'notReady' | 'storage' | 'crowded' | 'eggs' };

export type Result<T = object> = ({ ok: true; save: LdiSave; events: GameEvent[] } & T) | Fail;

const ok = <T extends object>(save: LdiSave, events: GameEvent[] = [], extra?: T) => ({ ok: true as const, save, events, ...(extra as T) });
const fail = (reason: 'locked' | 'max' | 'invalid' | 'full' | 'space' | 'busy' | 'notReady' | 'storage' | 'crowded' | 'eggs'): Fail => ({ ok: false, reason });

// ---------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------

/** Copy-on-write: clones the parts of the save we're about to change. */
function draft(save: LdiSave, island?: IslandId): LdiSave {
  const next: LdiSave = { ...save, res: { ...save.res }, stats: { ...save.stats } };
  if (island) {
    next.islands = { ...save.islands, [island]: cloneIsland(save.islands[island]) };
  }
  return next;
}

function cloneIsland(st: IslandState): IslandState {
  const sites: Record<string, SiteState> = {};
  for (const [k, v] of Object.entries(st.sites)) {
    const c: SiteState = { ...v };
    if (v.bank) c.bank = { ...v.bank };
    if (v.crops) c.crops = [...v.crops];
    sites[k] = c;
  }
  return { ...st, regions: [...st.regions], sites, decor: st.decor.map((d) => ({ ...d })), forage: [...st.forage] };
}

const bump = (save: LdiSave, key: string, by = 1) => {
  save.stats[key] = (save.stats[key] ?? 0) + by;
};

function rand(save: LdiSave): number {
  // mulberry32 stepping the save's seed, so outcomes are reproducible and saved.
  let t = (save.seed = (save.seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function newId(save: LdiSave, prefix: string): string {
  const id = `${prefix}${save.nextId}`;
  save.nextId += 1;
  return id;
}

export function siteDef(island: IslandId, siteId: string): SiteDef | undefined {
  return islandById(island).sites.find((s) => s.id === siteId);
}

export function siteName(island: IslandId, siteId: string, save?: LdiSave): string {
  const def = siteDef(island, siteId);
  if (!def) return siteId;
  if (def.kind === 'obstacle' || def.kind === 'cave') return def.name;
  if (def.kind === 'plot') {
    const hab = save?.islands[island].sites[siteId]?.habitat;
    return hab ? HABITAT_BY_TYPE.get(hab)!.name : 'Empty Plot';
  }
  const level = save?.islands[island].sites[siteId]?.level ?? 1;
  const b = BUILDINGS[def.building];
  return level > 0 ? (def.name ?? b.name) : (def.ruinName ?? b.ruinName);
}

export function levelsFor(island: IslandId, siteId: string, save: LdiSave): LevelDef[] {
  const def = siteDef(island, siteId);
  if (!def) return [];
  if (def.kind === 'building') return def.levels ?? BUILDINGS[def.building].levels;
  if (def.kind === 'plot') {
    const hab = save.islands[island].sites[siteId]?.habitat;
    if (!hab) return [];
    return HABITAT_COSTS[hab].map((cost, i) => ({
      cost,
      needs: HABITAT_NEEDS[i],
      unlock: i === 0 ? `Room for ${HABITAT_CAPACITY[1]} dragons.` : `Room for ${HABITAT_CAPACITY[i + 1]} dragons, and it holds more.`,
    }));
  }
  return [];
}

/** Highest level of a building kind on any island (castle/workshop/hatchery live on the main island). */
export function buildingLevel(save: LdiSave, kind: BuildingKind): number {
  let best = 0;
  for (const island of ISLANDS) {
    for (const s of island.sites) {
      if (s.kind === 'building' && s.building === kind) best = Math.max(best, save.islands[island.id].sites[s.id]?.level ?? 0);
    }
  }
  return best;
}

export function islandUnlocked(save: LdiSave, island: IslandId): boolean {
  const def = islandById(island);
  return def.harbourLevel === 0 || buildingLevel(save, 'harbour') >= def.harbourLevel;
}

export const unlockedIslands = (save: LdiSave) => ISLANDS.filter((i) => islandUnlocked(save, i.id)).map((i) => i.id);

export function regionOpen(save: LdiSave, island: IslandId, region: number): boolean {
  return save.islands[island].regions.includes(region);
}

export function storageCap(save: LdiSave): number {
  return STORAGE_CAPS[Math.min(STORAGE_CAPS.length - 1, buildingLevel(save, 'storage'))];
}

export const foodTotal = (save: LdiSave) => FOOD_IDS.reduce((n, f) => n + (save.res[f] ?? 0), 0);

/** How much more of a resource fits in storage (Infinity for gold). */
export function space(save: LdiSave, id: ResourceId): number {
  const cap = storageCap(save);
  if (isFood(id)) return Math.max(0, cap - foodTotal(save));
  if (!MATERIAL_BY_ID.get(id)?.stored) return Infinity;
  return Math.max(0, cap - (save.res[id] ?? 0));
}

export function missing(save: LdiSave, cost: Bag): Bag {
  const out: Bag = {};
  for (const [k, v] of Object.entries(cost) as [ResourceId, number][]) {
    const have = save.res[k] ?? 0;
    if (have < v) out[k] = v - have;
  }
  return out;
}

export const canAfford = (save: LdiSave, cost: Bag) => Object.keys(missing(save, cost)).length === 0;

function pay(save: LdiSave, cost: Bag) {
  for (const [k, v] of Object.entries(cost) as [ResourceId, number][]) save.res[k] = Math.max(0, (save.res[k] ?? 0) - v);
}

/** Adds rewards ignoring storage limits (rewards are never wasted). */
function give(save: LdiSave, bag: Bag) {
  for (const [k, v] of Object.entries(bag) as [ResourceId, number][]) save.res[k] = (save.res[k] ?? 0) + Math.floor(v);
}

/** Adds as much as fits in storage; returns what was added and what didn't fit. */
function store(save: LdiSave, bag: Bag): { added: Bag; left: Bag } {
  const added: Bag = {};
  const left: Bag = {};
  for (const [k, v] of Object.entries(bag) as [ResourceId, number][]) {
    const whole = Math.floor(v);
    const fit = Math.min(whole, space(save, k));
    if (fit > 0) {
      save.res[k] = (save.res[k] ?? 0) + fit;
      added[k] = fit;
    }
    const rest = v - fit;
    if (rest > 0.0001) left[k] = rest;
  }
  return { added, left };
}

function needsMet(save: LdiSave, needs?: Partial<Record<BuildingKind, number>>): Fail | null {
  if (!needs) return null;
  for (const [kind, level] of Object.entries(needs) as [BuildingKind, number][]) {
    if (buildingLevel(save, kind) < level) return { ok: false, reason: 'needs', kind, level };
  }
  return null;
}

export const dragonById = (save: LdiSave, id: string) => save.dragons.find((d) => d.id === id);
export const speciesOf = (d: DragonState): SpeciesDef => SPECIES_BY_ID.get(d.species)!;
export const elementOfDragon = (d: DragonState): ElementId => speciesOf(d).element;

const matches = (d: DragonState, element: ElementId | 'any' | undefined) => !element || element === 'any' || elementOfDragon(d) === element;

/** Dragons are big enough to help once they're Young. */
export const HELPER_STAGE: Stage = 1;

/** Picks a helper: the given dragon if suitable, else any grown dragon with the element (prefer favourites). */
export function findHelper(save: LdiSave, element: ElementId | 'any' | undefined, preferId?: string): DragonState | null {
  const fits = (d: DragonState) => d.stage >= HELPER_STAGE && matches(d, element);
  const preferred = preferId ? dragonById(save, preferId) : undefined;
  if (preferred && fits(preferred)) return preferred;
  return save.dragons.filter(fits).sort((a, b) => Number(b.favourite) - Number(a.favourite) || b.stage - a.stage)[0] ?? null;
}

/** Why nobody can help: the closest baby that needs to grow first, or no dragon of that element at all. */
function noHelper(save: LdiSave, element: ElementId | 'any'): Fail {
  const baby = save.dragons.filter((d) => matches(d, element)).sort((a, b) => b.xp - a.xp)[0];
  return baby ? { ok: false, reason: 'young', dragon: baby.id } : { ok: false, reason: 'helper', element };
}

// ---------------------------------------------------------------------------------------------
// Eggs
// ---------------------------------------------------------------------------------------------

const RARITY_WEIGHT: Record<Rarity, number> = { common: 6, uncommon: 4, rare: 2.2, epic: 1.2, legendary: 0.5 };

/** Species an element egg can contain right now. */
export function eggPool(save: LdiSave, element: ElementId): SpeciesDef[] {
  const islands = unlockedIslands(save);
  const rareEggs = buildingLevel(save, 'hatchery') >= 3;
  return SPECIES.filter(
    (s) => s.element === element && islands.includes(s.island) && (s.source === 'wild' || s.source === 'starter' || (rareEggs && s.source === 'cave')),
  );
}

function pendingSpecies(save: LdiSave): Set<string> {
  const set = new Set<string>(save.eggs.map((e) => e.species));
  for (const n of save.nests) if (n) set.add(n.egg.species);
  return set;
}

/** Chooses a species for an element egg, always preferring ones the child hasn't got yet. */
export function pickSpecies(save: LdiSave, element: ElementId): string {
  let pool = eggPool(save, element);
  if (!pool.length) pool = SPECIES.filter((s) => s.element === element && s.source !== 'monument');
  if (!pool.length) pool = SPECIES.filter((s) => s.source === 'wild');
  const pending = pendingSpecies(save);
  const fresh = pool.filter((s) => !save.species.includes(s.id) && !pending.has(s.id));
  const from = fresh.length ? fresh : pool;
  const total = from.reduce((n, s) => n + RARITY_WEIGHT[s.rarity], 0);
  let r = rand(save) * total;
  for (const s of from) {
    r -= RARITY_WEIGHT[s.rarity];
    if (r <= 0) return s.id;
  }
  return from[from.length - 1].id;
}

function grantEgg(save: LdiSave, grant: EggGrant, from: string): EggState {
  const species = grant.species && SPECIES_BY_ID.has(grant.species) ? grant.species : pickSpecies(save, grant.element ?? 'fire');
  const egg: EggState = { id: newId(save, 'e'), species, from };
  save.eggs = [...save.eggs, egg];
  return egg;
}

function applyReward(save: LdiSave, reward: Reward | undefined, from: string, events: GameEvent[]) {
  if (!reward) return;
  if (reward.bag) {
    give(save, reward.bag);
    events.push({ type: 'reward', bag: reward.bag });
  }
  for (const g of reward.eggs ?? []) events.push({ type: 'egg', egg: grantEgg(save, g, from) });
  if (reward.decor?.length) {
    save.decorUnlocked = [...new Set([...save.decorUnlocked, ...reward.decor])];
    events.push({ type: 'decor', decor: reward.decor });
  }
}

/** Number of nests the hatchery can warm at once. */
export const nestCount = (save: LdiSave) => Math.max(1, Math.min(MAX_NESTS, buildingLevel(save, 'hatchery')));

export function placeEgg(save: LdiSave, eggId: string): Result<{ nest: number }> {
  const egg = save.eggs.find((e) => e.id === eggId);
  if (!egg) return fail('invalid');
  const n = save.nests.findIndex((x, i) => i < nestCount(save) && !x);
  if (n < 0) return fail('full');
  const next = draft(save);
  next.eggs = save.eggs.filter((e) => e.id !== eggId);
  next.nests = save.nests.map((x, i) => (i === n ? { egg, warmth: 0 } : x));
  return ok(next, [], { nest: n });
}

/**
 * Hatching is three cosy steps: keep the egg warm, turn it gently, then sing to it. They all fill
 * the same 0..100 `warmth`, so an egg left half-way carries on exactly where it was.
 */
export type HatchStep = 'warm' | 'turn' | 'sing';
export const HATCH_STEPS: readonly { step: HatchStep; from: number; to: number }[] = [
  { step: 'warm', from: 0, to: 34 },
  { step: 'turn', from: 34, to: 67 },
  { step: 'sing', from: 67, to: 100 },
];
export const hatchStep = (warmth: number) => HATCH_STEPS.find((s) => warmth < s.to) ?? HATCH_STEPS[2];

/** Rarer eggs take a little longer to warm and turn (more suspense, never long). */
export function eggPatience(species: string): number {
  const r = SPECIES_BY_ID.get(species)?.rarity ?? 'common';
  return { common: 1, uncommon: 1.1, rare: 1.2, epic: 1.35, legendary: 1.5 }[r];
}

/** Looks after an egg. Progress stops at the end of each step, so no step is ever skipped. */
export function tendEgg(save: LdiSave, nest: number, points: number): Result<{ warmth: number; step: HatchStep }> {
  const n = save.nests[nest];
  if (!n) return fail('invalid');
  const now = hatchStep(n.warmth);
  const warmth = Math.min(now.to, n.warmth + Math.max(0, points));
  const next = draft(save);
  next.nests = save.nests.map((x, i) => (i === nest ? { ...n, warmth } : x));
  return ok(next, [], { warmth, step: hatchStep(warmth).step });
}

function pickPersonality(save: LdiSave, s: SpeciesDef) {
  const all = ['playful', 'sleepy', 'curious', 'brave', 'shy', 'mischievous', 'friendly'] as const;
  // Mostly the species' usual personalities, sometimes a surprise.
  return rand(save) < 0.8 ? s.personalities[Math.floor(rand(save) * s.personalities.length)] : all[Math.floor(rand(save) * all.length)];
}

export function hatch(save: LdiSave, nest: number, now: number): Result<{ dragon: DragonState; isNew: boolean }> {
  const n = save.nests[nest];
  if (!n) return fail('invalid');
  if (n.warmth < 99.9) return fail('notReady');
  const s = SPECIES_BY_ID.get(n.egg.species)!;
  // a full island never stops the collection: a new kind of dragon is always welcome
  if (save.dragons.length >= MAX_DRAGONS && save.species.includes(s.id)) return fail('crowded');
  const next = draft(save);
  const events: GameEvent[] = [];
  next.nests = save.nests.map((x, i) => (i === nest ? null : x));
  const used = new Set(save.dragons.map((d) => d.name));
  const name = s.names.find((x) => !used.has(x)) ?? s.names[0];
  const dragon: DragonState = {
    id: newId(next, 'd'),
    species: s.id,
    name,
    xp: 0,
    stage: 0,
    personality: pickPersonality(next, s),
    favourite: false,
    home: null,
    born: (save.stats.hatched ?? 0) + 1,
    cared: 0,
    fed: 0,
  };
  next.dragons = [...save.dragons, dragon];
  bump(next, 'hatched');
  const isNew = !save.species.includes(s.id);
  if (isNew) {
    next.species = [...save.species, s.id];
    give(next, { gold: RARITY[s.rarity].discovery });
    events.push({ type: 'newSpecies', species: s.id });
  }
  if (!save.stories.includes('firstHatch')) events.push({ type: 'story', id: 'firstHatch' });
  if (s.rarity === 'legendary') events.push({ type: 'story', id: `legend-${s.id}` });
  // Move straight into a matching habitat with room, if there is one (current island first).
  const home = findHome(next, dragon, now);
  if (home) {
    const moved = assignDragon(next, dragon.id, home.island, home.site, now);
    if (moved.ok) return ok(moved.save, events, { dragon: dragonById(moved.save, dragon.id)!, isNew });
  }
  return ok(next, events, { dragon, isNew });
}

function findHome(save: LdiSave, d: DragonState, now: number): { island: IslandId; site: string } | null {
  void now;
  const islands = [save.island, ...unlockedIslands(save).filter((i) => i !== save.island)];
  for (const island of islands) {
    for (const [siteId, st] of Object.entries(save.islands[island].sites)) {
      if (st.habitat && habitatAccepts(st.habitat, d) && residents(save, island, siteId).length < HABITAT_CAPACITY[st.level]) return { island, site: siteId };
    }
  }
  return null;
}

export function renameDragon(save: LdiSave, id: string, name: string): Result {
  const clean = name.replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  const d = dragonById(save, id);
  if (!d || !clean) return fail('invalid');
  const next = draft(save);
  next.dragons = save.dragons.map((x) => (x.id === id ? { ...x, name: clean } : x));
  bump(next, 'named');
  return ok(next);
}

export function toggleFavourite(save: LdiSave, id: string): Result {
  if (!dragonById(save, id)) return fail('invalid');
  const next = draft(save);
  next.dragons = save.dragons.map((x) => (x.id === id ? { ...x, favourite: !x.favourite } : x));
  return ok(next);
}

/** Cost to search for a new egg at the hatchery. Grows gently with the size of the collection. */
export function findEggCost(save: LdiSave): Bag {
  const n = save.stats.foundEggs ?? 0;
  return { gold: Math.min(500, 80 + n * 25), dragonberry: Math.min(12, 4 + n) };
}

/** Elements the hatchery can search for: the habitat type must be unlocked and have species. */
export function searchableElements(save: LdiSave): ElementId[] {
  const out: ElementId[] = [];
  for (const h of HABITATS) {
    if (!habitatUnlocked(save, h.type)) continue;
    for (const el of h.elements) if (eggPool(save, el).length) out.push(el);
  }
  return out;
}

export function findEgg(save: LdiSave, element: ElementId): Result<{ egg: EggState }> {
  if (buildingLevel(save, 'hatchery') < 1) return { ok: false, reason: 'needs', kind: 'hatchery', level: 1 };
  if (!searchableElements(save).includes(element)) return fail('locked');
  if (save.eggs.length >= MAX_WAITING_EGGS) return fail('eggs');
  if (save.dragons.length + save.eggs.length >= MAX_DRAGONS) {
    const pending = pendingSpecies(save);
    if (!eggPool(save, element).some((s) => !save.species.includes(s.id) && !pending.has(s.id))) return fail('crowded');
  }
  const cost = findEggCost(save);
  if (!canAfford(save, cost)) return { ok: false, reason: 'cost', missing: missing(save, cost) };
  const next = draft(save);
  pay(next, cost);
  bump(next, 'foundEggs');
  const egg = grantEgg(next, { element }, 'Found at the Hatchery');
  return ok(next, [{ type: 'egg', egg }], { egg });
}

// ---------------------------------------------------------------------------------------------
// Growth and care
// ---------------------------------------------------------------------------------------------

function addXp(save: LdiSave, id: string, xp: number, events: GameEvent[]) {
  save.dragons = save.dragons.map((d) => {
    if (d.id !== id || d.stage >= 2) return d;
    const s = speciesOf(d);
    let total = d.xp + xp;
    let stage = d.stage;
    while (stage < 2 && total >= growthNeeded(s, stage)) {
      total -= growthNeeded(s, stage);
      stage = (stage + 1) as Stage;
      events.push({ type: 'grew', dragonId: id, stage });
      bump(save, stage === 1 ? 'grewYoung' : 'grewAdult');
    }
    return { ...d, xp: stage >= 2 ? 0 : total, stage };
  });
}

export const isFavouriteFood = (d: DragonState, food: FoodId) => elementOf(elementOfDragon(d)).favourites.includes(food);

export function feedDragon(save: LdiSave, id: string, food: FoodId, now: number): Result<{ xp: number; favourite: boolean; wish: boolean }> {
  const d = dragonById(save, id);
  const f = FOOD_BY_ID.get(food);
  if (!d || !f) return fail('invalid');
  if ((save.res[food] ?? 0) < 1) return { ok: false, reason: 'cost', missing: { [food]: 1 } };
  const next = draft(save);
  const events: GameEvent[] = [];
  next.res[food] -= 1;
  const favourite = isFavouriteFood(d, food);
  const xp = f.xp * (favourite ? 2 : 1);
  next.dragons = save.dragons.map((x) => (x.id === id ? { ...x, fed: x.fed + 1 } : x));
  addXp(next, id, xp, events);
  bump(next, 'fed');
  // exactly the snack it was dreaming about
  const wish = save.wish?.dragon === id && save.wish.kind === 'snack' && save.wish.food === food;
  if (wish) finishWish(next, now, events);
  return ok(next, events, { xp, favourite, wish });
}

export const CARE_COOLDOWN = 12_000;
export type CareAction = 'pet' | 'play' | 'dance' | 'jump' | 'fly' | 'sleep' | 'stretch' | 'special' | 'photo';

/** Pet, play, dance... always allowed and always cheerful. Growth points have a short cool-down. */
export function careFor(save: LdiSave, id: string, action: CareAction, now: number): Result<{ xp: number }> {
  const d = dragonById(save, id);
  if (!d) return fail('invalid');
  const next = draft(save);
  const events: GameEvent[] = [];
  bump(next, 'care');
  bump(next, `care_${action}`);
  let xp = 0;
  if (now - d.cared >= CARE_COOLDOWN && d.stage < 2) {
    xp = action === 'pet' || action === 'play' ? 4 : 3;
    next.dragons = save.dragons.map((x) => (x.id === id ? { ...x, cared: now } : x));
    addXp(next, id, xp, events);
  }
  return ok(next, events, { xp });
}

export const GROUP_PLAY_COOLDOWN = 45_000;

export function groupPlay(save: LdiSave, now: number): Result<{ xp: number }> {
  const level = buildingLevel(save, 'sanctuary');
  if (level < 1) return { ok: false, reason: 'needs', kind: 'sanctuary', level: 1 };
  if (now - save.groupPlayAt < GROUP_PLAY_COOLDOWN) return fail('busy');
  const next = draft(save);
  const events: GameEvent[] = [];
  const xp = level >= 2 ? 10 : 5;
  for (const d of save.dragons) addXp(next, d.id, xp, events);
  next.groupPlayAt = now;
  bump(next, 'groupPlay');
  bump(next, 'care', save.dragons.length);
  return ok(next, events, { xp });
}

// ---------------------------------------------------------------------------------------------
// Dragon wishes: one small, kind thing to do every few minutes. A wish never runs out and can be
// ignored; granting it helps that dragon grow.
// ---------------------------------------------------------------------------------------------

export const WISH_EVERY = 150_000;
export const WISH_XP = 12;
export const WISH_GOLD = 30;

const onIsland = (save: LdiSave, d: DragonState) => (d.home ? d.home.island === save.island : save.island === 'lost');

/** Foods the child has, or could plant right now on an island they can reach. */
function reachableFoods(save: LdiSave): Set<FoodId> {
  const out = new Set<FoodId>(FOOD_IDS.filter((f) => (save.res[f] ?? 0) > 0));
  for (const island of unlockedIslands(save)) {
    for (const s of islandById(island).sites) if (s.kind === 'building' && s.building === 'farm') for (const f of cropsFor(save, island, s.id)) out.add(f.id);
  }
  return out;
}

/** Dragons on this island who could come over to play. */
export const friendsFor = (save: LdiSave, id: string) => save.dragons.filter((d) => d.id !== id && onIsland(save, d));

/** Everything this dragon could wish for that can be granted today. */
export function possibleWishes(save: LdiSave, d: DragonState): WishState[] {
  const out: WishState[] = [
    { dragon: d.id, kind: 'song' },
    { dragon: d.id, kind: 'cuddle' },
  ];
  const foods = reachableFoods(save);
  for (const food of elementOf(elementOfDragon(d)).favourites) if (foods.has(food)) out.push({ dragon: d.id, kind: 'snack', food });
  if (friendsFor(save, d.id).length) out.push({ dragon: d.id, kind: 'friend' });
  const pool = Object.values(save.islands[save.island].sites).some((s) => s.habitat === 'water');
  if (pool) out.push({ dragon: d.id, kind: 'splash' });
  return out;
}

/** Called every second or so: gives a dragon on this island a wish when it's time for one. */
export function refreshWish(save: LdiSave, now: number): LdiSave {
  if (save.wish) {
    const d = dragonById(save, save.wish.dragon);
    if (d && onIsland(save, d)) return save;
    return { ...save, wish: null, wishAt: now + 15_000 };
  }
  // the first wish waits until feeding has been learnt
  if (!save.quests.includes('feed1')) return save;
  if (!save.wishAt) return { ...save, wishAt: now + 45_000 };
  if (now < save.wishAt) return save;
  const here = save.dragons.filter((d) => onIsland(save, d));
  if (!here.length) return save;
  const next = draft(save);
  // growing dragons wish more often, because wishes help them grow
  const pick = here.flatMap((d) => (d.stage < 2 ? [d, d, d] : [d]));
  const d = pick[Math.floor(rand(next) * pick.length)];
  const wishes = possibleWishes(save, d);
  next.wish = wishes[Math.floor(rand(next) * wishes.length)];
  return next;
}

function finishWish(next: LdiSave, now: number, events: GameEvent[]) {
  const id = next.wish!.dragon;
  next.wish = null;
  next.wishAt = now + WISH_EVERY;
  give(next, { gold: WISH_GOLD });
  addXp(next, id, WISH_XP, events);
  bump(next, 'wishes');
}

/** The child did what the dragon was wishing for (snacks are granted by feeding instead). */
export function grantWish(save: LdiSave, now: number): Result<{ dragon: string }> {
  if (!save.wish || save.wish.kind === 'snack') return fail('invalid');
  const dragon = save.wish.dragon;
  const next = draft(save);
  const events: GameEvent[] = [];
  finishWish(next, now, events);
  return ok(next, events, { dragon });
}

/** "Maybe later": the dragon happily thinks of something else in a while. */
export function skipWish(save: LdiSave, now: number): LdiSave {
  return save.wish ? { ...save, wish: null, wishAt: now + WISH_EVERY / 2 } : save;
}

export function savePhoto(save: LdiSave, dataUrl: string): LdiSave {
  if (!dataUrl.startsWith('data:image/') || dataUrl.length > 60000) return save;
  const next = draft(save);
  next.photos = [dataUrl, ...save.photos].slice(0, MAX_PHOTOS);
  bump(next, 'photos');
  return next;
}

// ---------------------------------------------------------------------------------------------
// Habitats and production
// ---------------------------------------------------------------------------------------------

export function habitatAccepts(type: HabitatType, d: DragonState): boolean {
  return HABITAT_BY_TYPE.get(type)!.elements.includes(elementOfDragon(d));
}

export function residents(save: LdiSave, island: IslandId, siteId: string): DragonState[] {
  return save.dragons.filter((d) => d.home?.island === island && d.home.site === siteId);
}

export function habitatUnlocked(save: LdiSave, type: HabitatType): boolean {
  const u = HABITAT_UNLOCKS[type];
  if (u.island && !islandUnlocked(save, u.island as IslandId)) return false;
  return !needsMet(save, u.needs);
}

const STAGE_POWER = [1, 1.6, 2.4];

/** Production per minute of a site right now. */
export function productionRate(save: LdiSave, island: IslandId, siteId: string): Bag {
  const st = save.islands[island].sites[siteId];
  const def = siteDef(island, siteId);
  if (!st || !def) return {};
  const islandRes = islandById(island).resource;
  const filter = (bag: Bag) => {
    const out: Bag = {};
    for (const [k, v] of Object.entries(bag) as [ResourceId, number][]) {
      if ((k === 'embers' || k === 'frost' || k === 'wind') && islandRes !== k) continue;
      out[k] = v;
    }
    return out;
  };
  if (def.kind === 'plot' && st.habitat) {
    const levelBonus = 1 + (st.level - 1) * 0.25;
    let total: Bag = {};
    for (const d of residents(save, island, siteId)) {
      const s = speciesOf(d);
      const mult = STAGE_POWER[d.stage] * RARITY[s.rarity].power * levelBonus;
      const p = elementOf(s.element).produces;
      total = addBags(total, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v * mult])) as Bag);
    }
    return filter(total);
  }
  if (def.kind === 'building' && st.level > 0) {
    const lvl = levelsFor(island, siteId, save)[st.level - 1];
    if (lvl?.produce) {
      // Windmills spin faster with Air dragons on the island.
      const air = def.building === 'windmill' ? save.dragons.filter((d) => d.home?.island === island && elementOfDragon(d) === 'air').length : 0;
      const mult = 1 + Math.min(4, air) * 0.25;
      return Object.fromEntries(Object.entries(lvl.produce).map(([k, v]) => [k, v * mult])) as Bag;
    }
  }
  return {};
}

export function holdMinutes(save: LdiSave, island: IslandId, siteId: string): number {
  const st = save.islands[island].sites[siteId];
  if (st?.habitat) return HABITAT_HOLD_MINUTES[st.level] ?? 4;
  return 8;
}

/** What's waiting to be collected (capped, so being away never wastes anything or punishes). */
export function pending(save: LdiSave, island: IslandId, siteId: string, now: number): Bag {
  const st = save.islands[island].sites[siteId];
  if (!st || st.since === undefined) return {};
  const rate = productionRate(save, island, siteId);
  const minutes = Math.max(0, (now - st.since) / 60000);
  const hold = holdMinutes(save, island, siteId);
  const out: Bag = {};
  const keys = new Set([...Object.keys(rate), ...Object.keys(st.bank ?? {})]) as Set<ResourceId>;
  for (const k of keys) {
    const r = rate[k] ?? 0;
    const cap = Math.max(r * hold, 0);
    const banked = st.bank?.[k] ?? 0;
    const v = Math.min(Math.max(cap, banked), banked + r * minutes);
    if (v > 0) out[k] = v;
  }
  return out;
}

export function pendingFraction(save: LdiSave, island: IslandId, siteId: string, now: number): number {
  const rate = productionRate(save, island, siteId);
  const p = pending(save, island, siteId, now);
  const hold = holdMinutes(save, island, siteId);
  let best = 0;
  for (const [k, r] of Object.entries(rate) as [ResourceId, number][]) if (r > 0) best = Math.max(best, (p[k] ?? 0) / (r * hold));
  return Math.min(1, best);
}

function settle(save: LdiSave, island: IslandId, siteId: string, now: number) {
  const st = save.islands[island].sites[siteId];
  if (!st || st.since === undefined) return;
  st.bank = pending(save, island, siteId, now);
  st.since = now;
}

export function collect(save: LdiSave, island: IslandId, siteId: string, now: number): Result<{ added: Bag; full: boolean }> {
  const p = pending(save, island, siteId, now);
  const whole = Object.entries(p).some(([, v]) => v >= 1);
  if (!whole) return fail('notReady');
  const next = draft(save, island);
  const st = next.islands[island].sites[siteId];
  const { added, left } = store(next, p);
  st.bank = left;
  st.since = now;
  const full = Object.keys(left).some((k) => (left[k as ResourceId] ?? 0) >= 1);
  const events: GameEvent[] = [];
  if (Object.keys(added).length) bump(next, 'collected');
  if (full) events.push({ type: 'full', resources: Object.keys(left) as ResourceId[] });
  if (!Object.keys(added).length) return { ok: false, reason: 'storage' };
  return ok(next, events, { added, full });
}

/** Places on an island with a bubble worth collecting right now. */
export const readySites = (save: LdiSave, island: IslandId, now: number) =>
  Object.keys(save.islands[island].sites).filter((id) => pendingFraction(save, island, id, now) > 0.12 && Object.values(pending(save, island, id, now)).some((v) => (v ?? 0) >= 1));

/** Storehouse level that can gather everything on the island at once. */
export const COLLECT_ALL_LEVEL = 2;

/** Gathers from every habitat and machine on an island in one go (a reward for a bigger Storehouse). */
export function collectAll(save: LdiSave, island: IslandId, now: number): Result<{ added: Bag; from: { site: string; added: Bag }[] }> {
  if (buildingLevel(save, 'storage') < COLLECT_ALL_LEVEL) return { ok: false, reason: 'needs', kind: 'storage', level: COLLECT_ALL_LEVEL };
  let next = save;
  let added: Bag = {};
  let blocked = false;
  const from: { site: string; added: Bag }[] = [];
  const full = new Set<ResourceId>();
  for (const site of Object.keys(save.islands[island].sites)) {
    const r = collect(next, island, site, now);
    if (!r.ok) {
      blocked ||= r.reason === 'storage';
      continue;
    }
    next = r.save;
    added = addBags(added, r.added);
    from.push({ site, added: r.added });
    for (const e of r.events) if (e.type === 'full') e.resources.forEach((x) => full.add(x));
  }
  if (!from.length) return fail(blocked ? 'storage' : 'notReady');
  return ok(next, full.size ? [{ type: 'full', resources: [...full] }] : [], { added, from });
}

/** Materials this cost needs more of than the Storehouse can ever hold right now. */
export function overStorage(save: LdiSave, cost: Bag): boolean {
  const cap = storageCap(save);
  return (Object.entries(cost) as [ResourceId, number][]).some(([k, v]) => !isFood(k) && MATERIAL_BY_ID.get(k)?.stored && v > cap && (save.res[k] ?? 0) < v);
}

export function buildHabitat(save: LdiSave, island: IslandId, plotId: string, type: HabitatType, now: number): Result {
  const def = siteDef(island, plotId);
  const st = save.islands[island].sites[plotId];
  if (!def || def.kind !== 'plot' || !st) return fail('invalid');
  if (!regionOpen(save, island, def.region)) return fail('locked');
  if (st.habitat) return fail('busy');
  if (!habitatUnlocked(save, type)) {
    const u = HABITAT_UNLOCKS[type];
    const need = needsMet(save, u.needs);
    return need ?? fail('locked');
  }
  const cost = HABITAT_COSTS[type][0];
  if (!canAfford(save, cost)) return { ok: false, reason: 'cost', missing: missing(save, cost) };
  let next = draft(save, island);
  pay(next, cost);
  next.islands[island].sites[plotId] = { level: 1, habitat: type, bank: {}, since: now };
  bump(next, 'habitats');
  bump(next, 'restored');
  // Homeless dragons of this element move in automatically.
  for (const d of next.dragons) {
    if (d.home || !habitatAccepts(type, d)) continue;
    if (residents(next, island, plotId).length >= HABITAT_CAPACITY[1]) break;
    const r = assignDragon(next, d.id, island, plotId, now);
    if (r.ok) next = r.save;
  }
  return ok(next);
}

export function moveHabitat(save: LdiSave, island: IslandId, from: string, to: string): Result {
  const a = siteDef(island, from);
  const b = siteDef(island, to);
  const sa = save.islands[island].sites[from];
  const sb = save.islands[island].sites[to];
  if (!a || !b || a.kind !== 'plot' || b.kind !== 'plot' || !sa?.habitat || !sb || sb.habitat) return fail('invalid');
  if (!regionOpen(save, island, b.region)) return fail('locked');
  const next = draft(save, island);
  next.islands[island].sites[to] = { ...sa };
  next.islands[island].sites[from] = { level: 0 };
  next.dragons = save.dragons.map((d) => (d.home?.island === island && d.home.site === from ? { ...d, home: { island, site: to } } : d));
  bump(next, 'moved');
  return ok(next);
}

export function flipSite(save: LdiSave, island: IslandId, siteId: string): Result {
  const st = save.islands[island].sites[siteId];
  if (!st?.habitat) return fail('invalid');
  const next = draft(save, island);
  next.islands[island].sites[siteId].flip = !st.flip;
  return ok(next);
}

/** Moves a dragon into a habitat (or back to the meadow with site = null). */
export function assignDragon(save: LdiSave, dragonId: string, island: IslandId | null, siteId: string | null, now: number): Result {
  const d = dragonById(save, dragonId);
  if (!d) return fail('invalid');
  if (island && siteId) {
    const st = save.islands[island]?.sites[siteId];
    if (!st?.habitat) return fail('invalid');
    if (!habitatAccepts(st.habitat, d)) return fail('invalid');
    if (d.home?.island === island && d.home.site === siteId) return ok(save);
    if (residents(save, island, siteId).length >= HABITAT_CAPACITY[st.level]) return fail('full');
  }
  const touched = new Set<IslandId>();
  if (d.home) touched.add(d.home.island);
  if (island) touched.add(island);
  const next = draft(save);
  next.islands = { ...save.islands };
  for (const i of touched) next.islands[i] = cloneIsland(save.islands[i]);
  if (d.home) settle(next, d.home.island, d.home.site, now);
  if (island && siteId) settle(next, island, siteId, now);
  next.dragons = save.dragons.map((x) => (x.id === dragonId ? { ...x, home: island && siteId ? { island, site: siteId } : null } : x));
  if (island && siteId) bump(next, 'assigned');
  return ok(next);
}

// ---------------------------------------------------------------------------------------------
// Restoring and upgrading
// ---------------------------------------------------------------------------------------------

export interface UpgradeInfo {
  level: number;
  max: number;
  next: LevelDef | null;
}

export function upgradeInfo(save: LdiSave, island: IslandId, siteId: string): UpgradeInfo {
  const levels = levelsFor(island, siteId, save);
  const level = save.islands[island].sites[siteId]?.level ?? 0;
  return { level, max: levels.length, next: level < levels.length ? levels[level] : null };
}

/** Restores a ruin (level 0 -> 1) or upgrades a building or habitat by one level. */
export function upgradeSite(save: LdiSave, island: IslandId, siteId: string, now: number, helperId?: string): Result<{ helper: string | null; level: number }> {
  const def = siteDef(island, siteId);
  const st = save.islands[island].sites[siteId];
  if (!def || !st || (def.kind !== 'building' && def.kind !== 'plot')) return fail('invalid');
  if (def.kind === 'plot' && !st.habitat) return fail('invalid');
  if (!regionOpen(save, island, def.region)) return fail('locked');
  const info = upgradeInfo(save, island, siteId);
  if (!info.next) return fail('max');
  const need = needsMet(save, info.next.needs);
  if (need) return need;
  let helper: DragonState | null = null;
  if (info.next.helper) {
    helper = findHelper(save, info.next.helper, helperId);
    if (!helper) return noHelper(save, info.next.helper);
  } else if (helperId) helper = dragonById(save, helperId) ?? null;
  if (!canAfford(save, info.next.cost)) return { ok: false, reason: 'cost', missing: missing(save, info.next.cost) };
  const next = draft(save, island);
  const events: GameEvent[] = [];
  settle(next, island, siteId, now);
  pay(next, info.next.cost);
  const s = next.islands[island].sites[siteId];
  s.level = info.level + 1;
  if (def.kind === 'building' && ['windmill', 'forge', 'mine'].includes(def.building) && s.since === undefined) {
    s.since = now;
    s.bank = {};
  }
  bump(next, 'restored');
  bump(next, info.level === 0 ? 'repaired' : 'upgraded');
  if (def.kind === 'plot') bump(next, 'habitatUpgrades');
  if (info.level === 0 && def.kind === 'building') {
    applyReward(next, def.reward, siteName(island, siteId, next), events);
    if (def.building === 'castle') events.push({ type: 'story', id: 'castle1' });
    if (def.building === 'harbour') events.push({ type: 'story', id: 'harbour' });
  }
  if (def.kind === 'building' && def.building === 'harbour') {
    for (const i of ISLANDS) if (i.harbourLevel === s.level) events.push({ type: 'island', island: i.id });
  }
  if (def.kind === 'building' && def.building === 'castle' && s.level === 4) events.push({ type: 'story', id: 'castle4' });
  return ok(next, events, { helper: helper?.id ?? null, level: s.level });
}

export function clearObstacle(save: LdiSave, island: IslandId, siteId: string, helperId?: string): Result<{ helper: string; region: number }> {
  const def = siteDef(island, siteId);
  const st = save.islands[island].sites[siteId];
  if (!def || def.kind !== 'obstacle' || !st) return fail('invalid');
  if (st.done) return fail('max');
  if (!regionOpen(save, island, def.region)) return fail('locked');
  const helper = findHelper(save, def.helper ?? 'any', helperId);
  if (!helper) return noHelper(save, def.helper ?? 'any');
  if (!canAfford(save, def.cost)) return { ok: false, reason: 'cost', missing: missing(save, def.cost) };
  const next = draft(save, island);
  const events: GameEvent[] = [];
  pay(next, def.cost);
  next.islands[island].sites[siteId].done = true;
  if (!next.islands[island].regions.includes(def.unlocks)) {
    next.islands[island].regions = [...next.islands[island].regions, def.unlocks].sort((a, b) => a - b);
    events.push({ type: 'region', island, region: def.unlocks });
  }
  bump(next, 'cleared');
  bump(next, 'restored');
  applyReward(next, def.reward, def.name, events);
  if ((save.stats.cleared ?? 0) === 0) events.push({ type: 'story', id: 'firstClear' });
  return ok(next, events, { helper: helper.id, region: def.unlocks });
}

export function exploreCave(save: LdiSave, island: IslandId, siteId: string, helperId?: string): Result<{ helper: string }> {
  const def = siteDef(island, siteId);
  const st = save.islands[island].sites[siteId];
  if (!def || def.kind !== 'cave' || !st) return fail('invalid');
  if (st.done) return fail('max');
  if (!regionOpen(save, island, def.region)) return fail('locked');
  const helper = findHelper(save, def.helper, helperId);
  if (!helper) return noHelper(save, def.helper);
  const next = draft(save, island);
  const events: GameEvent[] = [];
  next.islands[island].sites[siteId].done = true;
  bump(next, 'explored');
  applyReward(next, def.reward, def.name, events);
  return ok(next, events, { helper: helper.id });
}

// ---------------------------------------------------------------------------------------------
// Farming and crafting
// ---------------------------------------------------------------------------------------------

export function farmFields(save: LdiSave, island: IslandId, siteId: string): number {
  return FARM_FIELDS[save.islands[island].sites[siteId]?.level ?? 0] ?? 0;
}

export function cropsFor(save: LdiSave, island: IslandId, siteId: string) {
  const level = save.islands[island].sites[siteId]?.level ?? 0;
  if (level < 1) return [];
  // The main farm grows the everyday crops; other islands' gardens grow their own speciality too.
  if (island === 'lost') return FOODS.filter((f) => !f.island && f.farmLevel <= level);
  return FOODS.filter((f) => f.island === island || f.id === 'dragonberry' || (level >= 2 && f.id === 'sunfruit'));
}

export function cropReady(crop: { food: FoodId; planted: number }, now: number) {
  return now - crop.planted >= FOOD_BY_ID.get(crop.food)!.growSeconds * 1000;
}

export function cropProgress(crop: { food: FoodId; planted: number }, now: number) {
  return Math.min(1, (now - crop.planted) / (FOOD_BY_ID.get(crop.food)!.growSeconds * 1000));
}

export function plant(save: LdiSave, island: IslandId, siteId: string, field: number, food: FoodId, now: number): Result {
  const st = save.islands[island].sites[siteId];
  const def = siteDef(island, siteId);
  if (!st || def?.kind !== 'building' || def.building !== 'farm' || field < 0 || field >= farmFields(save, island, siteId)) return fail('invalid');
  if (st.crops?.[field]) return fail('busy');
  const f = FOOD_BY_ID.get(food);
  if (!f || !cropsFor(save, island, siteId).includes(f)) return fail('locked');
  if (!canAfford(save, { gold: f.seedCost })) return { ok: false, reason: 'cost', missing: missing(save, { gold: f.seedCost }) };
  const next = draft(save, island);
  pay(next, { gold: f.seedCost });
  const crops = [...(next.islands[island].sites[siteId].crops ?? [])];
  while (crops.length <= field) crops.push(null);
  crops[field] = { food, planted: now };
  next.islands[island].sites[siteId].crops = crops;
  bump(next, 'planted');
  return ok(next);
}

/** Tapping a growing crop helps it along (a few seconds per tap). */
export function tendCrop(save: LdiSave, island: IslandId, siteId: string, field: number, now: number): Result {
  const c = save.islands[island].sites[siteId]?.crops?.[field];
  if (!c) return fail('invalid');
  if (cropReady(c, now)) return fail('max');
  const next = draft(save, island);
  const crops = [...next.islands[island].sites[siteId].crops!];
  crops[field] = { ...c, planted: c.planted - 3000 };
  next.islands[island].sites[siteId].crops = crops;
  return ok(next);
}

export function harvest(save: LdiSave, island: IslandId, siteId: string, field: number, now: number): Result<{ food: FoodId; amount: number }> {
  const c = save.islands[island].sites[siteId]?.crops?.[field];
  if (!c) return fail('invalid');
  if (!cropReady(c, now)) return fail('notReady');
  const f = FOOD_BY_ID.get(c.food)!;
  if (space(save, c.food) < 1) return { ok: false, reason: 'storage' };
  const next = draft(save, island);
  const { added } = store(next, { [c.food]: f.harvest });
  const crops = [...next.islands[island].sites[siteId].crops!];
  crops[field] = null;
  next.islands[island].sites[siteId].crops = crops;
  bump(next, 'harvested');
  bump(next, `harvest_${c.food}`);
  const events: GameEvent[] = [];
  if ((added[c.food] ?? 0) < f.harvest) events.push({ type: 'full', resources: [c.food] });
  return ok(next, events, { food: c.food, amount: added[c.food] ?? 0 });
}

export function craft(save: LdiSave, recipeId: string): Result<{ output: Bag }> {
  const r = RECIPES.find((x) => x.id === recipeId);
  if (!r) return fail('invalid');
  if (buildingLevel(save, 'workshop') < r.workshopLevel) return { ok: false, reason: 'needs', kind: 'workshop', level: r.workshopLevel };
  if (!canAfford(save, r.input)) return { ok: false, reason: 'cost', missing: missing(save, r.input) };
  for (const [k, v] of Object.entries(r.output) as [ResourceId, number][]) if (space(save, k) < v) return { ok: false, reason: 'storage' };
  const next = draft(save);
  pay(next, r.input);
  store(next, r.output);
  bump(next, 'crafted');
  return ok(next, [], { output: r.output });
}

// ---------------------------------------------------------------------------------------------
// Foraging: little bundles of logs, stones and berries appear on open land to tap and collect
// ---------------------------------------------------------------------------------------------

const FORAGE_EVERY = 25_000;
const FORAGE_MAX = 5;

export function forageReward(kind: ForageKind): Bag {
  switch (kind) {
    case 'logs':
      return { wood: 12 };
    case 'stones':
      return { stone: 10 };
    case 'berries':
      return { dragonberry: 3 };
    case 'chest':
      return { gold: 25 };
    case 'crystal':
      return { crystals: 2 };
  }
}

/** Is (x, y) on open, unlocked land and not on top of a building? */
export function isOpenLand(save: LdiSave, island: IslandId, x: number, y: number, margin = 30, ignoreDecor?: string): boolean {
  const def = islandById(island);
  const st = save.islands[island];
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return false;
  const inRegion = st.regions.some((ri) => def.regions[ri].circles.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 1.1) < r - margin));
  if (!inRegion) return false;
  for (const s of def.sites) {
    const r = s.kind === 'building' ? BUILDINGS[s.building].radius * 0.85 : s.kind === 'plot' ? 70 : 60;
    if (s.kind === 'obstacle' && st.sites[s.id]?.done && s.style !== 'bridge' && s.style !== 'lava') continue;
    if (Math.hypot(x - s.x, (y - s.y) * 1.25) < r) return false;
  }
  for (const rv of def.rivers) {
    for (let i = 0; i < rv.points.length - 1; i++) {
      const [x0, y0] = rv.points[i];
      const [x1, y1] = rv.points[i + 1];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - (x0 + u * dx), y - (y0 + u * dy)) < rv.width / 2 + 16) return false;
    }
  }
  for (const w of def.water) {
    if (w.kind === 'waterfall') continue;
    if (((x - w.x) / (w.rx + 14)) ** 2 + ((y - w.y) / (w.ry + 14)) ** 2 < 1) return false;
  }
  if (ignoreDecor !== undefined) {
    for (const d of st.decor) if (d.id !== ignoreDecor && Math.hypot(x - d.x, y - d.y) < 14) return false;
  }
  return true;
}

export function refreshForage(save: LdiSave, island: IslandId, now: number): LdiSave {
  const st = save.islands[island];
  const due = Math.floor((now - st.forageAt) / FORAGE_EVERY);
  if (due <= 0 || st.forage.length >= FORAGE_MAX) {
    if (st.forage.length >= FORAGE_MAX && now - st.forageAt > FORAGE_EVERY) {
      const next = draft(save, island);
      next.islands[island].forageAt = now;
      return next;
    }
    return save;
  }
  const next = draft(save, island);
  const ist = next.islands[island];
  const kinds: ForageKind[] = ['logs', 'stones', 'logs', 'stones', 'berries', 'chest'];
  if (buildingLevel(save, 'workshop') >= 1) kinds.push('crystal');
  for (let i = 0; i < Math.min(due, FORAGE_MAX - ist.forage.length); i++) {
    for (let tries = 0; tries < 40; tries++) {
      const x = 80 + rand(next) * (WORLD_W - 160);
      const y = 80 + rand(next) * (WORLD_H - 160);
      if (!isOpenLand(next, island, x, y, 40)) continue;
      if (ist.forage.some((f) => Math.hypot(f.x - x, f.y - y) < 90)) continue;
      ist.forage = [...ist.forage, { x, y, kind: kinds[Math.floor(rand(next) * kinds.length)] }];
      break;
    }
  }
  ist.forageAt = now;
  return next;
}

export function pickForage(save: LdiSave, island: IslandId, index: number): Result<{ added: Bag; kind: ForageKind }> {
  const f = save.islands[island].forage[index];
  if (!f) return fail('invalid');
  const next = draft(save, island);
  const { added } = store(next, forageReward(f.kind));
  if (!Object.keys(added).length) return { ok: false, reason: 'storage' };
  next.islands[island].forage = save.islands[island].forage.filter((_, i) => i !== index);
  bump(next, 'foraged');
  return ok(next, [], { added, kind: f.kind });
}

// ---------------------------------------------------------------------------------------------
// Decorating
// ---------------------------------------------------------------------------------------------

export function decorUnlocked(save: LdiSave, id: string): boolean {
  const d = DECOR_BY_ID.get(id);
  if (!d) return false;
  const castle = buildingLevel(save, 'castle');
  switch (d.unlock) {
    case 'start':
      return true;
    case 'castle1':
      return castle >= 1;
    case 'castle2':
      return castle >= 2;
    case 'castle3':
      return castle >= 3;
    case 'quest':
      return save.decorUnlocked.includes(id);
    case 'emberfall':
      return save.islands.emberfall.visited;
    case 'frostmoon':
      return save.islands.frostmoon.visited;
    case 'skyhaven':
      return save.islands.skyhaven.visited;
  }
}

export const availableDecor = (save: LdiSave) => DECORATIONS.filter((d) => decorUnlocked(save, d.id));
export const canDecorate = (save: LdiSave) => buildingLevel(save, 'castle') >= 1;

export function placeDecor(save: LdiSave, island: IslandId, type: string, x: number, y: number, color = 0): Result<{ decor: DecorState }> {
  const def = DECOR_BY_ID.get(type);
  if (!def || !decorUnlocked(save, type)) return fail('locked');
  if (!isOpenLand(save, island, x, y, 12, '')) return fail('space');
  if (save.islands[island].decor.length >= 250) return fail('full');
  if (!canAfford(save, def.cost)) return { ok: false, reason: 'cost', missing: missing(save, def.cost) };
  const next = draft(save, island);
  pay(next, def.cost);
  const decor: DecorState = { id: newId(next, 'o'), type, x, y, color: Math.min(color, def.colors.length - 1), flip: false };
  next.islands[island].decor = [...next.islands[island].decor, decor];
  bump(next, 'decorPlaced');
  return ok(next, [], { decor });
}

/** Re-places a decoration exactly as it was (used by Undo after removing). */
export function restoreDecor(save: LdiSave, island: IslandId, decor: DecorState): Result {
  const def = DECOR_BY_ID.get(decor.type);
  if (!def) return fail('invalid');
  if (!canAfford(save, def.cost)) return { ok: false, reason: 'cost', missing: missing(save, def.cost) };
  const next = draft(save, island);
  pay(next, def.cost);
  next.islands[island].decor = [...next.islands[island].decor, { ...decor }];
  return ok(next);
}

export function moveDecor(save: LdiSave, island: IslandId, id: string, x: number, y: number): Result {
  const d = save.islands[island].decor.find((o) => o.id === id);
  if (!d) return fail('invalid');
  if (!isOpenLand(save, island, x, y, 12, id)) return fail('space');
  const next = draft(save, island);
  next.islands[island].decor = next.islands[island].decor.map((o) => (o.id === id ? { ...o, x, y } : o));
  return ok(next);
}

export function editDecor(save: LdiSave, island: IslandId, id: string, change: { color?: number; flip?: boolean }): Result {
  const d = save.islands[island].decor.find((o) => o.id === id);
  if (!d) return fail('invalid');
  const def = DECOR_BY_ID.get(d.type)!;
  const next = draft(save, island);
  next.islands[island].decor = next.islands[island].decor.map((o) =>
    o.id === id ? { ...o, color: change.color !== undefined ? change.color % def.colors.length : o.color, flip: change.flip ?? o.flip } : o,
  );
  return ok(next);
}

/** Removing gives back the full cost, so there's never a penalty for changing your mind. */
export function removeDecor(save: LdiSave, island: IslandId, id: string): Result<{ removed: DecorState }> {
  const d = save.islands[island].decor.find((o) => o.id === id);
  if (!d) return fail('invalid');
  const next = draft(save, island);
  give(next, DECOR_BY_ID.get(d.type)!.cost);
  next.islands[island].decor = next.islands[island].decor.filter((o) => o.id !== id);
  return ok(next, [], { removed: d });
}

// ---------------------------------------------------------------------------------------------
// Travel
// ---------------------------------------------------------------------------------------------

export function travel(save: LdiSave, island: IslandId): Result {
  if (!islandUnlocked(save, island)) return fail('locked');
  if (save.island === island) return ok(save);
  const next = draft(save, island);
  const events: GameEvent[] = [];
  next.island = island;
  if (!save.islands[island].visited) {
    next.islands[island].visited = true;
    events.push({ type: 'story', id: `arrive-${island}` });
    bump(next, 'islandsVisited');
  }
  bump(next, 'sailed');
  return ok(next, events);
}

// ---------------------------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------------------------

export interface QuestStatus {
  quest: QuestDef;
  current: number;
  target: number;
  done: boolean;
}

function countHabitats(save: LdiSave, type?: HabitatType): number {
  let n = 0;
  for (const i of ISLANDS) for (const st of Object.values(save.islands[i.id].sites)) if (st.habitat && (!type || st.habitat === type)) n++;
  return n;
}

export function goalProgress(save: LdiSave, goal: Goal): { current: number; target: number } {
  const s = (k: string) => save.stats[k] ?? 0;
  switch (goal.type) {
    case 'hatch':
      return { current: s('hatched'), target: goal.count };
    case 'restore': {
      const level = save.islands[goal.island ?? 'lost'].sites[goal.site]?.level ?? 0;
      return { current: Math.min(level, goal.level ?? 1), target: goal.level ?? 1 };
    }
    case 'clear':
      return { current: save.islands[goal.island ?? 'lost'].sites[goal.site]?.done ? 1 : 0, target: 1 };
    case 'habitats':
      return { current: countHabitats(save, goal.habitat), target: goal.count };
    case 'habitatLevel': {
      let best = 0;
      for (const i of ISLANDS) for (const st of Object.values(save.islands[i.id].sites)) if (st.habitat) best = Math.max(best, st.level);
      return { current: Math.min(best, goal.level), target: goal.level };
    }
    case 'assign':
      return { current: save.dragons.filter((d) => d.home).length, target: goal.count };
    case 'feed':
      return { current: s('fed'), target: goal.count };
    case 'care':
      return { current: s('care'), target: goal.count };
    case 'collect':
      return { current: s('collected'), target: goal.count };
    case 'harvest':
      return { current: goal.food ? s(`harvest_${goal.food}`) : s('harvested'), target: goal.count };
    case 'grow':
      return { current: save.dragons.filter((d) => d.stage >= goal.stage).length, target: goal.count ?? 1 };
    case 'dragons':
      return { current: save.dragons.length, target: goal.count };
    case 'species':
      return { current: save.species.length, target: goal.count };
    case 'element':
      return { current: save.dragons.some((d) => elementOfDragon(d) === goal.element) ? 1 : 0, target: 1 };
    case 'decor':
      return { current: s('decorPlaced'), target: goal.count };
    case 'explore':
      return { current: s('explored'), target: goal.count };
    case 'island':
      return { current: save.islands[goal.island].visited ? 1 : 0, target: 1 };
    case 'craft':
      return { current: s('crafted'), target: goal.count };
    case 'wishes':
      return { current: s('wishes'), target: goal.count };
    case 'findEgg':
      return { current: s('foundEggs'), target: goal.count };
  }
}

export function activeQuests(save: LdiSave): QuestStatus[] {
  const out: QuestStatus[] = [];
  for (const q of QUESTS) {
    if (save.quests.includes(q.id)) continue;
    const { current, target } = goalProgress(save, q.goal);
    out.push({ quest: q, current: Math.min(current, target), target, done: current >= target });
    if (out.length >= ACTIVE_QUESTS) break;
  }
  return out;
}

export function claimQuest(save: LdiSave, id: string): Result<{ quest: QuestDef }> {
  const status = activeQuests(save).find((q) => q.quest.id === id);
  if (!status) return fail('invalid');
  if (!status.done) return fail('notReady');
  const next = draft(save);
  const events: GameEvent[] = [];
  next.quests = [...save.quests, id];
  applyReward(next, status.quest.reward, 'A quest reward', events);
  bump(next, 'quests');
  return ok(next, events, { quest: status.quest });
}

// ---------------------------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------------------------

export function markStory(save: LdiSave, id: string): LdiSave {
  if (save.stories.includes(id)) return save;
  return { ...save, stories: [...save.stories, id] };
}

export function markTip(save: LdiSave, id: string): LdiSave {
  if (save.tips.includes(id)) return save;
  return { ...save, tips: [...save.tips, id] };
}

/** Island restoration: share of things fixed (for the travel screen and progress rings). */
export function islandProgress(save: LdiSave, island: IslandId): number {
  const def = islandById(island);
  let have = 0;
  let total = 0;
  for (const s of def.sites) {
    const st = save.islands[island].sites[s.id];
    if (s.kind === 'building') {
      if ((s.start ?? 0) >= 1 && (s.levels ?? BUILDINGS[s.building].levels).length <= 1) continue;
      total += 1;
      if (st.level > 0) have += 1;
    } else if (s.kind === 'obstacle' || s.kind === 'cave') {
      total += 1;
      if (st.done) have += 1;
    } else {
      total += 1;
      if (st.habitat) have += 1;
    }
  }
  return total ? have / total : 1;
}

/** 0..1 how restored a region looks (drives the ruined -> lush transformation). */
export function regionBloom(save: LdiSave, island: IslandId, region: number): number {
  const def = islandById(island);
  const st = save.islands[island];
  if (!st.regions.includes(region)) return 0;
  let have = 0;
  let total = 0;
  for (const s of def.sites) {
    if (s.region !== region) continue;
    const ss = st.sites[s.id];
    total += 1;
    if (s.kind === 'building' ? ss.level > 0 : s.kind === 'plot' ? !!ss.habitat : ss.done) have += 1;
  }
  // Opening a region already makes it a little greener.
  return Math.min(1, 0.2 + 0.8 * (total ? have / total : 1));
}

export function speciesHint(save: LdiSave, s: SpeciesDef): string {
  const libLevel = buildingLevel(save, 'library');
  if (libLevel < 1) return 'Restore the Ancient Library to learn where this dragon lives.';
  const island = islandById(s.island).name;
  switch (s.source) {
    case 'starter':
      return `Found in ${island}.`;
    case 'wild':
      return `Look for ${elementOf(s.element).name} eggs at the Hatchery${s.island !== 'lost' ? ` once you've reached ${island}` : ''}.`;
    case 'cave': {
      const cave = ISLANDS.flatMap((i) => i.sites.map((x) => ({ i, x }))).find(({ x }) => x.kind === 'cave' && x.reward.eggs?.some((e) => e.species === s.id));
      return cave && cave.x.kind === 'cave' ? `Hidden in the ${cave.x.name} on ${cave.i.name}. Bring ${/^[AEIOU]/.test(elementOf(cave.x.helper).name) ? 'an' : 'a'} ${elementOf(cave.x.helper).name} dragon.` : `Hidden in a cave.`;
    }
    case 'monument':
      return `Sleeps inside the monument on ${island}.`;
  }
}

/** Everything a child could do right now, used to make sure progress never gets stuck. */
export function totalDragonsWithElement(save: LdiSave, el: ElementId) {
  return save.dragons.filter((d) => elementOfDragon(d) === el).length;
}
