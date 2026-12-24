import type { SetId, StickerDef } from './types';

/** Extra collections. Everything a shop needs is open from the start; these are treats. */
export interface StickerSet {
  id: SetId;
  name: string;
  stars: number;
  /** The sticker shown on its card. */
  face: string;
}
export const SETS: readonly StickerSet[] = [
  { id: 'party', name: 'Party Time', stars: 2, face: 'birthday-cake' },
  { id: 'garden', name: 'Secret Garden', stars: 5, face: 'butterflies' },
  { id: 'rainbow', name: 'Rainbow Dreams', stars: 9, face: 'rainbow' },
  { id: 'cosy', name: 'Snow and Snuggles', stars: 14, face: 'snowman' },
  { id: 'royal', name: 'Royal Ball', stars: 20, face: 'throne' },
];
export const setById = (id: SetId): StickerSet => SETS.find((s) => s.id === id)!;
export const isOpen = (def: StickerDef, stars: number): boolean => !def.set || stars >= setById(def.set).stars;
export const nextSet = (stars: number): StickerSet | undefined => SETS.find((s) => s.stars > stars);
export const newlyOpen = (before: number, after: number): StickerSet[] => SETS.filter((s) => s.stars > before && s.stars <= after);
