import { FISH, fishById, type FishDef } from './fish';
import { placeById, residents, zoneById } from './places';
import { RARITY, rarityRank, type Rarity } from './rarity';
import { inZone, type PlaceId } from './zones';

/**
 * Captain Pip's wish list: three small goals at a time. A wish is saved as a short key plus
 * progress; everything else (text, picture, goal, coins) is worked out from the key, so old
 * saves keep working if the wording changes. There are no timers and nothing to lose.
 */

export interface WishState {
  key: string;
  have: number;
}

export interface WishInfo {
  text: string;
  /** Species shown as the picture, or a prop for non-fish wishes. */
  fish: FishDef | null;
  prop: 'chest' | 'hook' | null;
  goal: number;
}

export type FishColour = 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink';

/** Which colour family a fish belongs to, for "catch 3 blue fish". Chosen by eye, not by formula. */
export const COLOURS: Readonly<Record<FishColour, readonly string[]>> = {
  orange: ['clownfish', 'garibaldi', 'sunset-mandarin', 'golden-guppy', 'seahorse'],
  yellow: ['butterflyfish', 'boxfish', 'pufferfish', 'penny-fish', 'lumpsucker', 'vault-minnow', 'fountain-goldfish', 'coin-purse'],
  green: ['parrotfish', 'moray-eel', 'sea-turtle', 'kelp-bass', 'kelp-king', 'ivy-tetra', 'topiary-puffer', 'northern-light-eel'],
  blue: ['blue-tang', 'sunny-sardine', 'rainbow-wrasse', 'lanternfish', 'comet-squid', 'glass-fish', 'icicle-smelt', 'frostfin', 'hammerhead', 'mosaic-fish', 'snowflake-sculpin', 'blue-ice-ray', 'icefish', 'lamplighter', 'cobble-ray'],
  purple: ['angelfish', 'moon-jelly', 'cuttlefish', 'crystal-fish', 'tiny-kraken', 'anglerfish', 'silk-eel', 'ink-squid', 'scholar-octopus', 'throne-angelfish'],
  pink: ['snailfish', 'dumbo-octopus', 'prism-ray', 'starhorn', 'pink-anthias', 'rosebud-wrasse', 'polar-squid', 'rainbow-char'],
};

/** "a Clownfish", "an Anglerfish". */
export const aOr = (name: string) => (/^([aeio]|un)/i.test(name) ? `an ${name}` : `a ${name}`);

export function describeWish(key: string): WishInfo | null {
  const [kind, a, b] = key.split(':');
  const n = Math.max(1, Math.floor(Number(b) || 1));
  switch (kind) {
    case 'catch': {
      const f = fishById(a);
      return f ? { text: n === 1 ? `Catch ${aOr(f.name)}` : `Catch ${n} of these: ${f.name}`, fish: f, prop: null, goal: n } : null;
    }
    case 'colour': {
      const ids = COLOURS[a as FishColour];
      return ids ? { text: `Catch ${n} ${a} fish`, fish: fishById(ids[0]) ?? null, prop: null, goal: n } : null;
    }
    case 'zone': {
      const z = zoneById(a);
      const f = FISH.find((x) => x.zone === a && x.rarity === 'common');
      return z ? { text: `Catch ${n === 1 ? 'a fish' : `${n} fish`} in ${inZone(z)}`, fish: f ?? null, prop: null, goal: n } : null;
    }
    case 'rarity':
      return a in RARITY ? { text: `Catch ${aOr(RARITY[a as Rarity].label)} fish`, fish: FISH.find((f) => f.rarity === a) ?? null, prop: null, goal: n } : null;
    case 'new':
      return { text: 'Discover a new fish', fish: null, prop: 'hook', goal: 1 };
    case 'depth':
      return Number(a) > 0 ? { text: `Dive down to ${Number(a).toLocaleString('en-GB')} m`, fish: null, prop: 'hook', goal: 1 } : null;
    case 'treasure':
      return { text: n === 1 ? 'Find a treasure' : `Find ${n} treasures`, fish: null, prop: 'chest', goal: n };
    default:
      return null;
  }
}

export interface WishContext {
  /** Deepest the line reaches where the boat is, metres. */
  reach: number;
  /** Where the boat is: wishes use that place's fish and zones. */
  place?: PlaceId;
  maxFishSize: number;
  /** Species already caught. */
  found: ReadonlySet<string>;
}

/** Picks a fresh wish the player can manage with the gear they have, unlike the current ones. */
export function makeWish(ctx: WishContext, current: readonly WishState[], rng: () => number): WishState {
  const kinds = new Set(current.map((w) => w.key.split(':')[0]));
  const place = placeById(ctx.place ?? 'ocean');
  const here = residents(place.id).filter((r) => r.min < ctx.reach * 0.85 && r.def.size <= ctx.maxFishSize);
  const easy = here.filter((r) => rarityRank(r.def.rarity) <= 1 && r.max > ctx.reach * 0.12);
  const one = <T>(list: readonly T[]): T | undefined => list[Math.floor(rng() * list.length)];
  const pool: string[] = [];
  const f = one(easy);
  if (f) pool.push(`catch:${f.def.id}:${f.def.rarity === 'common' ? 1 + Math.floor(rng() * 2) : 1}`);
  const colour = one((Object.keys(COLOURS) as FishColour[]).filter((c) => easy.some((r) => COLOURS[c].includes(r.def.id))));
  if (colour) pool.push(`colour:${colour}:${2 + Math.floor(rng() * 2)}`);
  const zone = one(place.world.zones.filter((q) => q.top < ctx.reach));
  if (zone) pool.push(`zone:${zone.id}:2`);
  pool.push(`depth:${Math.max(50, Math.round((ctx.reach * (0.55 + rng() * 0.35)) / 10) * 10)}`);
  pool.push(`treasure:any:${1 + Math.floor(rng() * 2)}`);
  if (here.some((r) => !ctx.found.has(r.def.id))) pool.push('new:any:1');
  if (here.some((r) => r.def.rarity === 'rare')) pool.push('rarity:rare:1');
  const fresh = pool.filter((k) => !kinds.has(k.split(':')[0]));
  return { key: one(fresh.length ? fresh : pool) ?? 'treasure:any:1', have: 0 };
}

/** What happened on a dive, as far as wishes care. */
export interface WishDive {
  fish: FishDef | null;
  zone: string | null;
  isNew: boolean;
  maxDepth: number;
  treasures: number;
}

export function advanceWish(w: WishState, d: WishDive): WishState {
  const [kind, a] = w.key.split(':');
  const info = describeWish(w.key);
  if (!info) return w;
  let add = 0;
  if (kind === 'catch') add = d.fish?.id === a ? 1 : 0;
  else if (kind === 'colour') add = d.fish && COLOURS[a as FishColour].includes(d.fish.id) ? 1 : 0;
  else if (kind === 'zone') add = d.fish && d.zone === a ? 1 : 0;
  else if (kind === 'rarity') add = d.fish && rarityRank(d.fish.rarity) >= rarityRank(a as Rarity) ? 1 : 0;
  else if (kind === 'new') add = d.isNew ? 1 : 0;
  else if (kind === 'depth') add = d.maxDepth + 0.5 >= Number(a) ? 1 : 0;
  else if (kind === 'treasure') add = d.treasures;
  return add ? { ...w, have: Math.min(info.goal, w.have + add) } : w;
}

/** Shell Coins for a finished wish: worth more once the line reaches deeper. */
export function wishCoins(key: string, reach: number): number {
  const goal = describeWish(key)?.goal ?? 1;
  return Math.round((12 + reach * 0.045) * (0.8 + goal * 0.3));
}
