import type { Category, Color, SetId, ShopId, StickerDef, Tag } from '../../data/types';
import type { Bit } from '../bits';

const COLORS: Record<string, Color> = { p: 'pink', r: 'red', o: 'orange', y: 'yellow', g: 'green', b: 'blue', u: 'purple', n: 'brown', w: 'white' };

/**
 * One sheet of stickers. `colors` is a short code of the main colours, strongest first:
 * p pink, r red, o orange, y yellow, g green, b blue, u purple, n brown, w white.
 */
export function sheet(shop: ShopId | 'shared', set?: SetId) {
  const defs: StickerDef[] = [];
  const add = (cat: Category, id: string, name: string, colors: string, draw: Bit, ...tags: Tag[]) => {
    defs.push({ id, name, cat, shop, colors: [...colors].map((c) => COLORS[c]), tags, draw, ...(set ? { set } : {}) });
  };
  return { defs, add };
}
