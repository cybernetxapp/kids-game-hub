import type { Pen } from '../art/kit';

export type ShopId = 'burger' | 'bakery' | 'candy' | 'fashion';
export type Category =
  | 'furniture' | 'food' | 'drinks' | 'decor' | 'plants' | 'signs' | 'characters'
  | 'clothing' | 'toys' | 'accessories' | 'equipment' | 'special';
export type Color = 'pink' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'brown' | 'white';
export type Tag = 'sweet' | 'baked' | 'meal' | 'seat' | 'table' | 'counter' | 'light' | 'welcome' | 'outfit' | 'display' | 'party';
/** Sticker collections opened with stars. */
export type SetId = 'party' | 'garden' | 'rainbow' | 'cosy' | 'royal';

export interface StickerDef {
  id: string;
  name: string;
  cat: Category;
  /** The shop whose sticker sheet it belongs to, or 'shared'. */
  shop: ShopId | 'shared';
  set?: SetId;
  /** Main colours, for colour challenges. */
  colors: Color[];
  tags: Tag[];
  draw: (p: Pen) => void;
}
