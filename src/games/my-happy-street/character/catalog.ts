import { ACCESSORIES as BASE_ACCESSORIES } from './clothes/accessories';
import { BOTTOMS } from './clothes/bottoms';
import { DRESSES as BASE_DRESSES } from './clothes/dresses';
import { OUTER } from './clothes/outer';
import { SHOES } from './clothes/shoes';
import { SPECIALS as BASE_SPECIALS } from './clothes/special';
import { HEAD_SCARF, STORY_DRESSES, STORY_SPECIALS } from './clothes/storybook';
import { TOPS } from './clothes/tops';
import type { AccSlot, ClothCat, Garment, Outfit, Worn } from './types';
import { ACC_SLOTS } from './types';

const DRESSES = [...BASE_DRESSES, ...STORY_DRESSES];
const SPECIALS = [...BASE_SPECIALS, ...STORY_SPECIALS];
const ACCESSORIES = [...BASE_ACCESSORIES, HEAD_SCARF];

/** Every garment in the game, keyed by id. */
export const ALL_GARMENTS: Garment[] = [...TOPS, ...BOTTOMS, ...DRESSES, ...SHOES, ...OUTER, ...ACCESSORIES, ...SPECIALS];
const BY_ID = new Map(ALL_GARMENTS.map((g) => [g.id, g]));

export function garment(id: string | undefined): Garment | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export const BY_CAT: Record<ClothCat, Garment[]> = {
  top: TOPS,
  bottom: BOTTOMS,
  dress: DRESSES,
  shoes: SHOES,
  outer: OUTER,
  acc: ACCESSORIES,
  special: SPECIALS,
};

export const ACC_SLOT_NAMES: Record<AccSlot, string> = {
  head: 'Hats & hair',
  face: 'Glasses',
  ears: 'Earrings',
  neck: 'Necklaces & scarves',
  wrist: 'Bracelets',
  bag: 'Bags',
  waist: 'Belts',
};

/** Returns a new outfit with `item` put on, removing anything it can't be worn with. */
export function wear(outfit: Outfit, item: Garment, variant: number): Outfit {
  const w: Worn = { id: item.id, v: Math.max(0, Math.min(variant, item.variants.length - 1)) };
  const next: Outfit = { ...outfit, acc: { ...outfit.acc } };
  switch (item.cat) {
    case 'top':
      next.top = w;
      delete next.dress;
      delete next.special;
      break;
    case 'bottom':
      next.bottom = w;
      delete next.dress;
      delete next.special;
      break;
    case 'dress':
      next.dress = w;
      delete next.top;
      delete next.bottom;
      delete next.special;
      break;
    case 'special':
      next.special = w;
      delete next.top;
      delete next.bottom;
      delete next.dress;
      // a costume shows its own hat or hood (another hat can still be put on over it afterwards)
      if (item.head) delete next.acc.head;
      break;
    case 'shoes':
      next.shoes = w;
      break;
    case 'outer':
      next.outer = w;
      break;
    case 'acc':
      if (item.slot) next.acc[item.slot] = w;
      break;
  }
  return next;
}

export function takeOff(outfit: Outfit, item: Garment): Outfit {
  const next: Outfit = { ...outfit, acc: { ...outfit.acc } };
  if (item.cat === 'acc') {
    if (item.slot && next.acc[item.slot]?.id === item.id) delete next.acc[item.slot];
    return next;
  }
  const key = item.cat as Exclude<ClothCat, 'acc'>;
  if (next[key]?.id === item.id) delete next[key];
  return next;
}

export function isWorn(outfit: Outfit, item: Garment): Worn | undefined {
  if (item.cat === 'acc') return item.slot && outfit.acc[item.slot]?.id === item.id ? outfit.acc[item.slot] : undefined;
  const w = outfit[item.cat as Exclude<ClothCat, 'acc'>];
  return w?.id === item.id ? w : undefined;
}

const sameWorn = (a?: Worn, b?: Worn) => a?.id === b?.id && a?.v === b?.v;
export function sameOutfit(a: Outfit, b: Outfit): boolean {
  return (['top', 'bottom', 'dress', 'special', 'shoes', 'outer'] as const).every((k) => sameWorn(a[k], b[k])) && ACC_SLOTS.every((s) => sameWorn(a.acc[s], b.acc[s]));
}

/** Drops unknown items and out-of-range colours (e.g. from an old save). */
export function sanitizeOutfit(raw: unknown): Outfit {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ok = (x: unknown, cat: ClothCat, slot?: AccSlot): Worn | undefined => {
    if (!x || typeof x !== 'object') return undefined;
    const { id, v } = x as { id?: unknown; v?: unknown };
    const g = garment(typeof id === 'string' ? id : undefined);
    if (!g || g.cat !== cat || (slot && g.slot !== slot)) return undefined;
    const vi = typeof v === 'number' && v >= 0 && v < g.variants.length ? Math.floor(v) : 0;
    return { id: g.id, v: vi };
  };
  const acc: Outfit['acc'] = {};
  const rawAcc = (o.acc && typeof o.acc === 'object' ? o.acc : {}) as Record<string, unknown>;
  for (const s of ACC_SLOTS) {
    const w = ok(rawAcc[s], 'acc', s);
    if (w) acc[s] = w;
  }
  const out: Outfit = { acc };
  const top = ok(o.top, 'top');
  const bottom = ok(o.bottom, 'bottom');
  const dress = ok(o.dress, 'dress');
  const special = ok(o.special, 'special');
  const shoes = ok(o.shoes, 'shoes');
  const outer = ok(o.outer, 'outer');
  if (special) out.special = special;
  else if (dress) out.dress = dress;
  else {
    if (top) out.top = top;
    if (bottom) out.bottom = bottom;
  }
  if (shoes) out.shoes = shoes;
  if (outer) out.outer = outer;
  return out;
}

const pick = <T,>(arr: T[], rnd: () => number) => arr[Math.floor(rnd() * arr.length)];

/** A random outfit that always looks put-together. */
export function randomOutfit(rnd: () => number = Math.random): Outfit {
  let o: Outfit = { acc: {} };
  const put = (g: Garment) => (o = wear(o, g, Math.floor(rnd() * g.variants.length)));
  const r = rnd();
  if (r < 0.12) put(pick(SPECIALS, rnd));
  else if (r < 0.55) put(pick(DRESSES, rnd));
  else {
    put(pick(TOPS, rnd));
    put(pick(BOTTOMS, rnd));
  }
  put(pick(SHOES, rnd));
  if (rnd() < 0.3 && !o.special) put(pick(OUTER, rnd));
  const accs = [...ACCESSORIES].sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 3));
  for (const a of accs) if (a.slot !== 'head' || !o.special || !garment(o.special.id)?.head) put(a);
  return o;
}
