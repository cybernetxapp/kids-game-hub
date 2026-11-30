import type { GameSDK } from '@game-sdk';
import { ITEMS_BY_ID, SLOTS, STARTER_KIT, itemById, maxLevel, priceForLevel, type Slot } from '../data/equipment';
import { FISH_BY_ID, fishById, type FishDef } from '../data/fish';
import { RARITIES, RARITY, type Rarity } from '../data/rarity';
import { ZONES, zoneIndexAtMetres, type ZoneDef } from '../data/zones';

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

export interface DeepSeaSave {
  version: 1;
  /** Spendable Shell Coins. */
  coins: number;
  /** Every coin ever earned. Spending never lowers it. */
  lifetimeCoins: number;
  /** Deepest the hook has ever been, metres. */
  bestDepth: number;
  dives: number;
  caught: number;
  /** Zone ids reached at least once. */
  zones: string[];
  /** Item id → owned level (1 for normal items). */
  owned: Record<string, number>;
  equipped: Record<Slot, string>;
  fish: Record<string, FishRecord>;
  /** Rarities caught at least once. */
  rarities: Rarity[];
  /** Depth milestones (metres) already rewarded. */
  milestones: number[];
  /** Id of the last dive result applied (stops double rewards). */
  lastDive: string;
  /** The biggest single catch: species and coins. */
  bestCatch: { id: string; value: number } | null;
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

export function defaultSave(): DeepSeaSave {
  const owned: Record<string, number> = {};
  for (const id of Object.values(STARTER_KIT)) owned[id] = 1;
  return {
    version: 1,
    coins: 0,
    lifetimeCoins: 0,
    bestDepth: 0,
    dives: 0,
    caught: 0,
    zones: ['shallows'],
    owned,
    equipped: { ...STARTER_KIT },
    fish: {},
    rarities: [],
    milestones: [],
    lastDive: '',
    bestCatch: null,
    easyMode: false,
    musicOn: true,
    soundOn: true,
    tutorialDone: false,
  };
}

const num = (v: unknown, min: number, max: number, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
const int = (v: unknown, max = 1e12) => Math.floor(num(v, 0, max));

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
    const ids = new Set(['shallows', ...r.zones.filter((z): z is string => typeof z === 'string' && ZONES.some((d) => d.id === z))]);
    save.zones = ZONES.filter((z) => ids.has(z.id)).map((z) => z.id);
  }
  if (r.owned && typeof r.owned === 'object') {
    for (const [id, lvl] of Object.entries(r.owned as Record<string, unknown>)) {
      const item = ITEMS_BY_ID.get(id);
      if (!item) continue;
      const level = Math.min(maxLevel(item), int(lvl, 99));
      if (level > 0) save.owned[id] = level;
    }
  }
  if (r.equipped && typeof r.equipped === 'object') {
    const eq = r.equipped as Record<string, unknown>;
    for (const slot of SLOTS) {
      const id = eq[slot];
      if (typeof id === 'string' && save.owned[id] && itemById(id)?.category === slot) save.equipped[slot] = id;
    }
  }
  if (r.fish && typeof r.fish === 'object') {
    for (const [id, rec] of Object.entries(r.fish as Record<string, unknown>)) {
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
    if (typeof b.id === 'string' && FISH_BY_ID.has(b.id)) save.bestCatch = { id: b.id, value: int(b.value) };
  }
  for (const k of ['easyMode', 'musicOn', 'soundOn', 'tutorialDone'] as const) if (typeof r[k] === 'boolean') save[k] = r[k] as boolean;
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
}

export interface RewardLine {
  label: string;
  coins: number;
  kind: 'fish' | 'depth' | 'rod' | 'new' | 'rarity' | 'zone' | 'milestone' | 'explore';
}

export interface Reward {
  lines: RewardLine[];
  total: number;
  fish: FishDef | null;
  depth: number;
  isNewSpecies: boolean;
  newRarity: Rarity | null;
  newZones: ZoneDef[];
  newRecord: boolean;
  previousBest: number;
  /** Coins earned for the fish itself (fish + depth + rod bonus). */
  catchValue: number;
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

export function discoveryBonus(fish: FishDef): number {
  return Math.max(5, Math.round(fish.value * 0.35));
}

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

  // New zones reached on this dive.
  const deepestZone = zoneIndexAtMetres(maxDepth);
  const newZones: ZoneDef[] = [];
  for (let i = 0; i <= deepestZone; i++) {
    const z = ZONES[i];
    if (!next.zones.includes(z.id)) {
      newZones.push(z);
      if (z.firstVisitBonus > 0) lines.push({ label: `Reached ${z.name}!`, coins: z.firstVisitBonus, kind: 'zone' });
    }
  }
  if (newZones.length) {
    const ids = new Set([...next.zones, ...newZones.map((z) => z.id)]);
    next.zones = ZONES.filter((z) => ids.has(z.id)).map((z) => z.id);
  }

  // Depth milestones.
  for (const m of DEPTH_MILESTONES) {
    if (m <= maxDepth + 0.5 && !next.milestones.includes(m)) {
      next.milestones.push(m);
      lines.push({ label: `${m.toLocaleString('en-GB')} m milestone`, coins: milestoneReward(m), kind: 'milestone' });
    }
  }
  next.milestones.sort((a, b) => a - b);

  const newRecord = maxDepth > save.bestDepth + 0.5;
  next.bestDepth = Math.max(save.bestDepth, maxDepth);
  const total = lines.reduce((n, l) => n + l.coins, 0);
  next.coins = save.coins + total;
  next.lifetimeCoins = save.lifetimeCoins + total;
  return {
    save: next,
    reward: { lines, total, fish, depth: result.catch?.depth ?? maxDepth, isNewSpecies, newRarity, newZones, newRecord, previousBest: save.bestDepth, catchValue },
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
  const next: DeepSeaSave = { ...save, coins: save.coins - price, owned: { ...save.owned, [id]: level }, equipped: { ...save.equipped } };
  if (item.category !== 'gadget') next.equipped[item.category] = id;
  return { ok: true, save: next, price, level };
}

export function equip(save: DeepSeaSave, id: string): DeepSeaSave {
  const item = itemById(id);
  if (!item || item.category === 'gadget' || !save.owned[id] || save.equipped[item.category] === id) return save;
  return { ...save, equipped: { ...save.equipped, [item.category]: id } };
}

export const discoveredCount = (save: DeepSeaSave) => Object.keys(save.fish).length;
