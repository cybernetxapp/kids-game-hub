import { hangsOnWall, STICKER_BY_ID } from './stickers';
import type { ShopId } from './types';

/**
 * How each sticker sits in the room, for the snap helper: what it stands on, and what can stand on it.
 * Numbers are in the sticker's own drawing units, the same ones its `draw` function uses.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  d: number;
}
/** Somewhere to put things: an isometric rectangle at height z, or an oval drawn at `y`. */
export type Top = ({ rect: Rect; z: number } | { oval: readonly [y: number, rx: number, ry: number] }) & { seat?: true };

export type Shape =
  /** Floats or hangs anywhere: never snaps. */
  | { how: 'free' }
  /** Flat on a wall: how wide, and how far below and above its corner. */
  | { how: 'wall'; w: number; lo: number; hi: number }
  /** Has a hook for the clothes rail. */
  | { how: 'hook'; y: number }
  /** Stands up. Small ones go on tables and shelves, animals only on seats. `foot` = square-cornered base. */
  | { how: 'stand'; on: 'tops' | 'seats' | 'floor'; foot?: Rect };

const rect = (x: number, y: number, w: number, d: number): Rect => ({ x, y, w, d });
const counter = (w: number) => rect(-4, -4, w + 8, 64);

const FOOT: Record<string, Rect> = {
  'burger-counter': counter(170), 'bakery-counter': counter(170), 'candy-counter': counter(160), 'boutique-counter': counter(150),
  'burger-table': rect(0, 0, 120, 74), 'baking-table': rect(0, 0, 116, 62), bench: rect(0, 0, 110, 34),
  'diner-sofa': rect(0, 0, 46, 110), 'candy-sofa': rect(0, 0, 46, 110), 'boutique-sofa': rect(0, 0, 46, 116),
  'burger-chair': rect(0, 0, 35, 35), 'cafe-chair': rect(0, 0, 35, 35),
  grill: rect(-3, -3, 110, 64), fryer: rect(-3, -3, 82, 62), 'drinks-machine': rect(0, 0, 80, 46), 'food-warmer': rect(0, 0, 96, 36),
  oven: rect(0, 0, 92, 62), 'cake-cabinet': rect(0, 0, 130, 50), 'fitting-room': rect(0, 0, 78, 60), 'clothes-rack': rect(0, -9, 130, 18), fireplace: rect(0, 0, 104, 30),
  'candy-fence': rect(-5, -132, 10, 132), 'rug-heart': rect(0, 0, 124, 90), 'rug-check': rect(0, 0, 130, 90), 'rug-red': rect(0, 0, 120, 84), welcome: rect(0, 0, 150, 66),
  'cash-register': rect(0, 0, 66, 54), 'coffee-machine': rect(0, 0, 76, 44), 'lolly-stand': rect(0, 0, 64, 40), 'flower-box': rect(0, 0, 110, 26),
  'burger-tray': rect(0, 0, 104, 74), 'shake-tray': rect(0, 0, 108, 52), 'tea-set': rect(0, 0, 92, 58),
  'food-truck': rect(0, 0, 122, 48), train: rect(0, 0, 84, 30), 'toy-kitchen': rect(0, 0, 74, 40),
};

const SHELF: Record<string, number> = { 'bread-shelf': 130, 'jam-shelf': 112, 'jar-shelf': 150, 'lolly-shelf': 120, 'shoe-shelf': 140, 'bag-shelf': 140, 'plant-shelf': 112 };
/** Boards and pictures: width and height, hanging down from their corner. */
const BOARD: Record<string, readonly [number, number]> = {
  'sign-burgers': [190, 56], 'sign-bakery': [170, 54], 'sign-candy': [160, 54], 'sign-fashion': [184, 54], 'menu-burger': [100, 86], 'menu-bakery': [92, 92], 'menu-candy': [80, 96],
  'picture-burger': [62, 62], 'picture-flower': [58, 58], 'poster-dress': [64, 84], 'window-sunny': [94, 100],
};

const flat = (id: string, z: number): Top => ({ rect: FOOT[id], z });
const seat = (r: Rect, z: number): Top => ({ rect: r, z, seat: true });
const oval = (y: number, rx: number, ry: number): Top => ({ oval: [y, rx, ry] });
const stool = (y: number, rx: number, ry = rx * 0.5): Top => ({ oval: [y, rx, ry], seat: true });
const TOPS: Record<string, Top[]> = {
  ...Object.fromEntries(['burger-counter', 'bakery-counter', 'candy-counter', 'boutique-counter'].map((id) => [id, [flat(id, 73)]])),
  // The lollipop shelf is full: a box stands on it from end to end.
  ...Object.fromEntries(Object.entries(SHELF).filter(([id]) => id !== 'lolly-shelf').map(([id, w]) => [id, [{ rect: rect(0, 0, w, 26), z: 8 }]])),
  'burger-table': [flat('burger-table', 50)], 'baking-table': [flat('baking-table', 54)],
  'cafe-table': [oval(-52, 48, 26)], 'candy-table': [oval(-48, 46, 25)], 'display-table': [oval(-46, 52, 28)],
  grill: [flat('grill', 67)], 'drinks-machine': [flat('drinks-machine', 104)], 'food-warmer': [flat('food-warmer', 110)], 'cake-cabinet': [flat('cake-cabinet', 96)], fireplace: [flat('fireplace', 84)],
  'burger-chair': [seat(rect(6, 0, 29, 35), 32)], 'cafe-chair': [seat(rect(6, 0, 29, 35), 32)], bench: [seat(FOOT.bench, 33)],
  'diner-sofa': [seat(rect(14, 8, 32, 94), 31)], 'candy-sofa': [seat(rect(14, 8, 32, 94), 31)], 'boutique-sofa': [seat(rect(14, 8, 32, 100), 31)],
  'round-stool': [stool(-41, 20)], 'candy-stool': [stool(-41, 20)], 'diner-stool': [stool(-47, 21)], pouffe: [stool(-28, 37, 17)],
  'cloud-sofa': [stool(-16, 46, 6)], 'cosy-armchair': [stool(-32, 26, 4)], throne: [stool(-38, 26, 4)], 'swing-seat': [stool(-54, 20, 3)],
};
export const topsOf = (id: string): readonly Top[] => TOPS[id] ?? [];

/** The clothes rail, end to end. */
export const RAIL = { id: 'clothes-rack', w: 130, z: 112 } as const;

/** Shelves that are part of a room, on its right wall: from, to and height, in room units. */
export const ROOM_SHELVES: Partial<Record<ShopId, readonly { from: number; to: number; z: number }[]>> = {
  bakery: [224, 144, 64].map((z) => ({ from: 312, to: 448, z: z - 6 })),
};

const FREE = new Set([
  'hanging-ivy', 'lamp-stripy', 'bunting', 'check-flags', 'fairy-lights', 'star-mobile', 'curtains', 'balloons', 'sign-croissant', 'sign-sale', 'sign-sweet', 'open',
  'party-banner', 'butterflies', 'shooting-star', 'rainbow', 'chandelier',
]);
const HUNG = new Set(['dress-pink', 'dress-blue', 'dress-lemon', 'dress-mint']);
/** Little things from the kinds of sticker that are mostly big. */
const LITTLE = new Set([
  'sauces', 'mixer', 'coffee-machine', 'cake-stand', 'flour', 'cash-register', 'lolly-stand', 'sweet-scales', 'jewellery-stand', 'price-tag', 'clock', 'cushions', 'wheat',
  'birthday-cake', 'gift-stack', 'castle-cake', 'party-popper', 'snowman',
]);
const LITTLE_KINDS = new Set(['food', 'drinks', 'toys', 'accessories', 'plants', 'clothing']);

export function shapeOf(id: string): Shape {
  if (FREE.has(id)) return { how: 'free' };
  if (HUNG.has(id)) return { how: 'hook', y: -101 };
  if (SHELF[id]) return { how: 'wall', w: SHELF[id], lo: 0, hi: 8 };
  if (BOARD[id]) return { how: 'wall', w: BOARD[id][0], lo: -BOARD[id][1], hi: 0 };
  if (hangsOnWall(id)) return { how: 'wall', w: 150, lo: 4, hi: 52 }; // the awnings
  const def = STICKER_BY_ID.get(id)!;
  const animal = def.cat === 'characters' || (def.cat === 'special' && def.tags.includes('welcome') && id !== 'balloon-arch');
  return { how: 'stand', on: animal ? 'seats' : LITTLE.has(id) || LITTLE_KINDS.has(def.cat) ? 'tops' : 'floor', foot: FOOT[id] };
}
