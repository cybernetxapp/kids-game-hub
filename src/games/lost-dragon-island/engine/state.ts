import type { GameSDK } from '@game-sdk';
import { BUILDINGS, type BuildingKind } from '../data/buildings';
import { DECOR_BY_ID } from '../data/decorations';
import { PERSONALITIES, SPECIES, SPECIES_BY_ID, type Personality, type Stage } from '../data/dragons';
import { HABITAT_BY_TYPE, type HabitatType } from '../data/elements';
import { ISLANDS, islandById, type IslandId, type SiteDef } from '../data/islands';
import { QUEST_BY_ID } from '../data/quests';
import { FOOD_BY_ID, RESOURCE_IDS, type Bag, type FoodId, type ResourceId } from '../data/resources';

/**
 * Lost Dragon Island save data, stored per child through `sdk.progress`.
 * Everything is plain JSON and every change goes through the pure functions in logic.ts.
 */

export interface EggState {
  id: string;
  species: string;
  /** Where it came from, shown in the hatchery ("Found in the Crystal Cave"). */
  from: string;
}

export interface NestState {
  egg: EggState;
  /** 0..100. Tapping the egg warms it; at 100 it hatches. Saved, so closing never loses it. */
  warmth: number;
}

export interface DragonState {
  id: string;
  species: string;
  name: string;
  /** Growth points towards the next stage. */
  xp: number;
  stage: Stage;
  personality: Personality;
  favourite: boolean;
  /** Habitat it lives in, or null = roaming the meadow near the hatchery. */
  home: { island: IslandId; site: string } | null;
  /** Order hatched (for "age" in days-on-the-island style display). */
  born: number;
  /** Last time care gave growth points (ms). Petting is always allowed, growth has a short cool-down. */
  cared: number;
  fed: number;
}

export interface CropState {
  food: FoodId;
  /** When it was planted (ms). Tapping a growing crop moves this back to speed it up. */
  planted: number;
}

export interface SiteState {
  level: number;
  /** Plots: the habitat built here. */
  habitat?: HabitatType;
  flip?: boolean;
  /** Production waiting to be collected, settled at `since`. */
  bank?: Bag;
  since?: number;
  /** Farms: one entry per field. */
  crops?: (CropState | null)[];
  /** Obstacles cleared / caves explored. */
  done?: boolean;
}

export interface DecorState {
  id: string;
  type: string;
  x: number;
  y: number;
  color: number;
  flip: boolean;
}

export type ForageKind = 'logs' | 'stones' | 'berries' | 'chest' | 'crystal';
export interface ForageState {
  x: number;
  y: number;
  kind: ForageKind;
}

export interface IslandState {
  regions: number[];
  sites: Record<string, SiteState>;
  decor: DecorState[];
  visited: boolean;
  forage: ForageState[];
  forageAt: number;
}

/** Small things a dragon might wish for. Every one can be granted straight away. */
export type WishKind = 'snack' | 'splash' | 'friend' | 'song' | 'cuddle';
export const WISH_KINDS: readonly WishKind[] = ['snack', 'splash', 'friend', 'song', 'cuddle'];
export interface WishState {
  dragon: string;
  kind: WishKind;
  /** Snack wishes: the food it's dreaming about. */
  food?: FoodId;
}

export interface LdiSave {
  version: 1;
  res: Record<ResourceId, number>;
  island: IslandId;
  islands: Record<IslandId, IslandState>;
  dragons: DragonState[];
  eggs: EggState[];
  nests: (NestState | null)[];
  /** Species hatched at least once. */
  species: string[];
  /** Quest ids whose reward has been collected. */
  quests: string[];
  stats: Record<string, number>;
  /** Extra decorations unlocked by quests. */
  decorUnlocked: string[];
  /** Small JPEG data URLs from the camera. */
  photos: string[];
  /** Story cards already shown. */
  stories: string[];
  /** Tips already shown. */
  tips: string[];
  groupPlayAt: number;
  /** The wish a dragon is thinking about right now (it waits as long as it takes). */
  wish: WishState | null;
  /** When the next wish may appear (ms). */
  wishAt: number;
  nextId: number;
  seed: number;
  soundOn: boolean;
  musicOn: boolean;
  /** Let the sun go down now and then. */
  evenings: boolean;
  /** Seconds into the island's day, so an evening carries on where it was next time. */
  dayTime: number;
  createdAt: number;
}

export const MAX_NESTS = 3;
export const MAX_PHOTOS = 6;
/** Room for this many dragons. A kind the child hasn't met yet may always hatch, even beyond it. */
export const MAX_DRAGONS = 80;
/** Eggs that can wait at the Hatchery before "Find an egg" asks for some to be hatched first. */
export const MAX_WAITING_EGGS = 20;

export function defaultIslandState(id: IslandId, now: number): IslandState {
  const def = islandById(id);
  const sites: Record<string, SiteState> = {};
  for (const s of def.sites) sites[s.id] = defaultSite(s, now);
  return { regions: [0], sites, decor: [], visited: id === 'lost', forage: [], forageAt: now };
}

function defaultSite(s: SiteDef, now: number): SiteState {
  if (s.kind === 'building') {
    const st: SiteState = { level: s.start ?? 0 };
    if (s.building === 'farm') st.crops = [];
    if (['windmill', 'forge', 'mine'].includes(s.building)) {
      st.bank = {};
      st.since = now;
    }
    return st;
  }
  return { level: 0 };
}

export function defaultSave(now = Date.now(), seed = 12345): LdiSave {
  const res = Object.fromEntries(RESOURCE_IDS.map((r) => [r, 0])) as Record<ResourceId, number>;
  res.gold = 100;
  res.wood = 30;
  res.stone = 20;
  res.dragonberry = 8;
  return {
    version: 1,
    res,
    island: 'lost',
    islands: Object.fromEntries(ISLANDS.map((i) => [i.id, defaultIslandState(i.id, now)])) as Record<IslandId, IslandState>,
    dragons: [],
    eggs: [],
    nests: [{ egg: { id: 'e1', species: 'emberwing', from: 'The Old Nest' }, warmth: 0 }, null, null],
    species: [],
    quests: [],
    stats: {},
    decorUnlocked: [],
    photos: [],
    stories: [],
    tips: [],
    groupPlayAt: 0,
    wish: null,
    wishAt: 0,
    nextId: 2,
    seed: seed >>> 0 || 1,
    soundOn: true,
    musicOn: true,
    evenings: true,
    dayTime: 0,
    createdAt: now,
  };
}

// ---------------------------------------------------------------------------------------------
// Loading (defensive: anything missing or broken falls back to defaults, nothing crashes)
// ---------------------------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, min: number, max: number, fb = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fb);
const str = (v: unknown, max = 60): string | null => (typeof v === 'string' && v.length <= max ? v : null);
const STAGES: Stage[] = [0, 1, 2];
const ISLAND_IDS = ISLANDS.map((i) => i.id);

function readBag(v: unknown): Bag {
  const out: Bag = {};
  if (!isObj(v)) return out;
  for (const r of RESOURCE_IDS) {
    const n = num(v[r], 0, 1e7);
    if (n > 0) out[r] = n;
  }
  return out;
}

function readEgg(v: unknown): EggState | null {
  if (!isObj(v)) return null;
  const id = str(v.id);
  const species = str(v.species);
  if (!id || !species || !SPECIES_BY_ID.has(species)) return null;
  return { id, species, from: str(v.from, 80) ?? 'Somewhere on the island' };
}

function maxLevelFor(site: SiteDef, st: SiteState): number {
  if (site.kind === 'building') return (site.levels ?? BUILDINGS[site.building].levels).length;
  if (site.kind === 'plot') return st.habitat ? 3 : 0;
  return 0;
}

function readIsland(id: IslandId, v: unknown, now: number): IslandState {
  const out = defaultIslandState(id, now);
  if (!isObj(v)) return out;
  const def = islandById(id);
  if (Array.isArray(v.regions)) {
    const set = new Set([0, ...v.regions.filter((r): r is number => typeof r === 'number')]);
    out.regions = def.regions.map((_, i) => i).filter((i) => set.has(i));
  }
  out.visited = id === 'lost' || v.visited === true;
  if (isObj(v.sites)) {
    for (const site of def.sites) {
      const raw = v.sites[site.id];
      if (!isObj(raw)) continue;
      const st = out.sites[site.id];
      if (site.kind === 'plot' && typeof raw.habitat === 'string' && HABITAT_BY_TYPE.has(raw.habitat as HabitatType)) st.habitat = raw.habitat as HabitatType;
      st.level = Math.floor(num(raw.level, 0, maxLevelFor(site, st), st.level));
      if (site.kind === 'plot' && st.habitat && st.level < 1) st.level = 1;
      if (site.kind === 'plot' && !st.habitat) st.level = 0;
      if (raw.flip === true) st.flip = true;
      if (raw.done === true && (site.kind === 'obstacle' || site.kind === 'cave')) st.done = true;
      if (isObj(raw.bank)) st.bank = readBag(raw.bank);
      if (typeof raw.since === 'number' && Number.isFinite(raw.since)) st.since = Math.min(raw.since, now);
      if (st.habitat && st.since === undefined) st.since = now;
      if (site.kind === 'building' && site.building === 'farm' && Array.isArray(raw.crops)) {
        st.crops = raw.crops.slice(0, 4).map((c) => {
          if (!isObj(c) || typeof c.food !== 'string' || !FOOD_BY_ID.has(c.food as FoodId)) return null;
          return { food: c.food as FoodId, planted: Math.min(num(c.planted, 0, 1e15, now), now) };
        });
      }
    }
  }
  // An obstacle that's done always unlocks its region (repairs inconsistent saves).
  for (const site of def.sites) if (site.kind === 'obstacle' && out.sites[site.id].done && !out.regions.includes(site.unlocks)) out.regions.push(site.unlocks);
  out.regions.sort((a, b) => a - b);
  if (Array.isArray(v.decor)) {
    for (const d of v.decor.slice(0, 300)) {
      if (!isObj(d)) continue;
      const type = str(d.type);
      const did = str(d.id);
      if (!type || !did || !DECOR_BY_ID.has(type)) continue;
      out.decor.push({ id: did, type, x: num(d.x, 0, 1600, 800), y: num(d.y, 0, 1100, 550), color: Math.floor(num(d.color, 0, 9)), flip: d.flip === true });
    }
  }
  if (Array.isArray(v.forage)) {
    for (const f of v.forage.slice(0, 8)) {
      if (!isObj(f) || typeof f.kind !== 'string' || !['logs', 'stones', 'berries', 'chest', 'crystal'].includes(f.kind)) continue;
      out.forage.push({ x: num(f.x, 0, 1600), y: num(f.y, 0, 1100), kind: f.kind as ForageKind });
    }
  }
  out.forageAt = Math.min(num(v.forageAt, 0, 1e15, now), now);
  return out;
}

export function normalizeSave(raw: unknown, now = Date.now()): LdiSave {
  const save = defaultSave(now, Math.floor(Math.random() * 2 ** 31));
  if (!isObj(raw) || raw.version !== 1) return save;
  if (isObj(raw.res)) for (const r of RESOURCE_IDS) save.res[r] = Math.floor(num(raw.res[r], 0, 1e7, save.res[r]));
  for (const id of ISLAND_IDS) save.islands[id] = readIsland(id, isObj(raw.islands) ? raw.islands[id] : undefined, now);
  if (typeof raw.island === 'string' && ISLAND_IDS.includes(raw.island as IslandId)) save.island = raw.island as IslandId;
  if (!save.islands[save.island].visited) save.island = 'lost';

  const ids = new Set<string>();
  if (Array.isArray(raw.dragons)) {
    save.dragons = [];
    for (const d of raw.dragons.slice(0, MAX_DRAGONS + SPECIES.length)) {
      if (!isObj(d)) continue;
      const id = str(d.id);
      const species = str(d.species);
      if (!id || ids.has(id) || !species || !SPECIES_BY_ID.has(species)) continue;
      ids.add(id);
      let home: DragonState['home'] = null;
      if (isObj(d.home) && typeof d.home.island === 'string' && typeof d.home.site === 'string' && ISLAND_IDS.includes(d.home.island as IslandId)) {
        home = { island: d.home.island as IslandId, site: d.home.site };
      }
      const personality = (typeof d.personality === 'string' && d.personality in PERSONALITIES ? d.personality : 'friendly') as Personality;
      save.dragons.push({
        id,
        species,
        name: (str(d.name, 14) ?? SPECIES_BY_ID.get(species)!.names[0]).replace(/[^A-Za-z ]/g, '') || SPECIES_BY_ID.get(species)!.names[0],
        xp: num(d.xp, 0, 1e6),
        stage: STAGES.includes(d.stage as Stage) ? (d.stage as Stage) : 0,
        personality,
        favourite: d.favourite === true,
        home,
        born: num(d.born, 0, 1e9),
        cared: Math.min(num(d.cared, 0, 1e15), now),
        fed: Math.floor(num(d.fed, 0, 1e9)),
      });
    }
  }
  // Homes must point at a real habitat of the right type with room; otherwise the dragon roams freely.
  for (const d of save.dragons) {
    if (!d.home) continue;
    const st = save.islands[d.home.island]?.sites[d.home.site];
    const hab = st?.habitat ? HABITAT_BY_TYPE.get(st.habitat) : undefined;
    if (!hab || !hab.elements.includes(SPECIES_BY_ID.get(d.species)!.element)) d.home = null;
  }
  for (const island of ISLAND_IDS) {
    for (const [siteId, st] of Object.entries(save.islands[island].sites)) {
      if (!st.habitat) continue;
      const cap = [0, 2, 3, 4][st.level] ?? 2;
      const living = save.dragons.filter((d) => d.home?.island === island && d.home.site === siteId);
      living.slice(cap).forEach((d) => (d.home = null));
    }
  }

  if (Array.isArray(raw.eggs)) save.eggs = raw.eggs.slice(0, 200).map(readEgg).filter((e): e is EggState => !!e);
  if (Array.isArray(raw.nests)) {
    save.nests = [0, 1, 2].map((i) => {
      const n = (raw.nests as unknown[])[i];
      if (!isObj(n)) return null;
      const egg = readEgg(n.egg);
      return egg ? { egg, warmth: num(n.warmth, 0, 100) } : null;
    });
  }
  // No dragon and no egg would leave nothing to do: the glowing egg is always there to start again.
  if (!save.dragons.length && !save.eggs.length && !save.nests.some(Boolean)) save.nests[0] = { egg: { id: 'e1', species: 'emberwing', from: 'The Old Nest' }, warmth: 0 };
  if (Array.isArray(raw.species)) save.species = [...new Set(raw.species.filter((s): s is string => typeof s === 'string' && SPECIES_BY_ID.has(s)))];
  for (const d of save.dragons) if (!save.species.includes(d.species)) save.species.push(d.species);
  if (Array.isArray(raw.quests)) save.quests = [...new Set(raw.quests.filter((q): q is string => typeof q === 'string' && QUEST_BY_ID.has(q)))];
  if (isObj(raw.stats)) for (const [k, v] of Object.entries(raw.stats)) if (k.length < 40) save.stats[k] = Math.floor(num(v, 0, 1e9));
  if (Array.isArray(raw.decorUnlocked)) save.decorUnlocked = raw.decorUnlocked.filter((d): d is string => typeof d === 'string' && DECOR_BY_ID.has(d));
  if (Array.isArray(raw.photos)) save.photos = raw.photos.filter((p): p is string => typeof p === 'string' && p.startsWith('data:image/') && p.length < 60000).slice(0, MAX_PHOTOS);
  if (Array.isArray(raw.stories)) save.stories = raw.stories.filter((s): s is string => typeof s === 'string').slice(0, 100);
  if (Array.isArray(raw.tips)) save.tips = raw.tips.filter((s): s is string => typeof s === 'string').slice(0, 100);
  save.groupPlayAt = Math.min(num(raw.groupPlayAt, 0, 1e15), now);
  if (isObj(raw.wish) && WISH_KINDS.includes(raw.wish.kind as WishKind)) {
    const who = str(raw.wish.dragon);
    const kind = raw.wish.kind as WishKind;
    const food = typeof raw.wish.food === 'string' && FOOD_BY_ID.has(raw.wish.food as FoodId) ? (raw.wish.food as FoodId) : undefined;
    if (who && ids.has(who) && (kind !== 'snack' || food)) save.wish = kind === 'snack' ? { dragon: who, kind, food } : { dragon: who, kind };
  }
  // never further off than the longest gap, even if the clock was changed
  save.wishAt = Math.min(num(raw.wishAt, 0, 1e15), now + 5 * 60_000);
  // ids stay unique even if a save was edited: never reuse a number already taken
  const idNum = (id: string) => Number(/\d+$/.exec(id)?.[0] ?? 0);
  const taken = [...save.dragons.map((d) => d.id), ...save.eggs.map((e) => e.id), ...save.nests.flatMap((n) => (n ? [n.egg.id] : [])), ...ISLAND_IDS.flatMap((i) => save.islands[i].decor.map((d) => d.id))].map(idNum);
  save.nextId = Math.max(Math.floor(num(raw.nextId, 1, 1e9, 2)), ...taken.map((n) => n + 1));
  save.seed = Math.floor(num(raw.seed, 1, 2 ** 32 - 1, save.seed));
  save.soundOn = raw.soundOn !== false;
  save.musicOn = raw.musicOn !== false;
  save.evenings = raw.evenings !== false;
  save.dayTime = num(raw.dayTime, 0, 1e6);
  save.createdAt = num(raw.createdAt, 0, 1e15, now);
  return save;
}

export function loadSave(sdk: GameSDK, now = Date.now()): LdiSave {
  try {
    return normalizeSave(sdk.progress.load(), now);
  } catch {
    return defaultSave(now, Math.floor(Math.random() * 2 ** 31));
  }
}

/**
 * Saves the game. If the device is too full, it tries again without the oldest photos: pictures
 * can be taken again, dragons can't. Returns false only if nothing could be saved at all.
 */
export function writeSave(sdk: GameSDK, save: LdiSave): boolean {
  try {
    for (let keep = save.photos.length; keep >= 0; keep--) {
      if (sdk.progress.save(keep === save.photos.length ? save : { ...save, photos: save.photos.slice(0, keep) })) return true;
    }
  } catch {
    /* storage blocked */
  }
  return false;
}

export type { BuildingKind };
