import bakery from '../art/stickers/bakery';
import burger from '../art/stickers/burger';
import candy from '../art/stickers/candy';
import fashion from '../art/stickers/fashion';
import shared from '../art/stickers/shared';
import special from '../art/stickers/special';
import type { Category, ShopId, StickerDef } from './types';

/** Every sticker in the game, in sheet order. */
export const STICKERS: readonly StickerDef[] = [...burger, ...bakery, ...candy, ...fashion, ...shared, ...special];
export const STICKER_BY_ID: ReadonlyMap<string, StickerDef> = new Map(STICKERS.map((s) => [s.id, s]));

export const CATEGORIES: readonly { id: Category; name: string }[] = [
  { id: 'characters', name: 'Animals' },
  { id: 'furniture', name: 'Furniture' },
  { id: 'food', name: 'Food' },
  { id: 'drinks', name: 'Drinks' },
  { id: 'equipment', name: 'Shop things' },
  { id: 'signs', name: 'Signs' },
  { id: 'decor', name: 'Decorations' },
  { id: 'plants', name: 'Plants' },
  { id: 'toys', name: 'Toys' },
  { id: 'clothing', name: 'Clothes' },
  { id: 'accessories', name: 'Bags and bits' },
  { id: 'special', name: 'Special' },
];

export interface LibraryPage {
  /** This shop's own sheet, then the ones that suit every shop. */
  mine: StickerDef[];
  /** Stickers borrowed from the other shops. */
  others: StickerDef[];
}
export function libraryPage(shop: ShopId, cat: Category): LibraryPage {
  const all = STICKERS.filter((s) => s.cat === cat);
  return {
    mine: [...all.filter((s) => s.shop === shop), ...all.filter((s) => s.shop === 'shared')],
    others: all.filter((s) => s.shop !== shop && s.shop !== 'shared'),
  };
}

/** Flat things that hang on a wall. They are drawn for the right wall and mirrored for the left. */
const ON_WALL = new Set([
  'bread-shelf', 'jam-shelf', 'jar-shelf', 'lolly-shelf', 'shoe-shelf', 'bag-shelf', 'plant-shelf', 'sign-burgers', 'sign-bakery', 'sign-candy', 'sign-fashion',
  'menu-burger', 'menu-bakery', 'menu-candy', 'picture-burger', 'picture-flower', 'poster-dress', 'awning-honey', 'awning-candy', 'window-sunny',
]);
export const hangsOnWall = (id: string): boolean => ON_WALL.has(id);
/** Is this spot on the room's left-hand wall? */
export const onLeftWall = (x: number, y: number): boolean => x < 500 && y < 600 + (500 - x) * 0.577;

/** How big a sticker is when it first goes in: people and furniture large, things to put on them small. */
export function startSize(id: string): number {
  const cat = STICKER_BY_ID.get(id)!.cat;
  return cat === 'food' || cat === 'drinks' ? 0.85 : cat === 'accessories' || cat === 'toys' ? 1 : 1.2;
}
