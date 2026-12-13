export type HatId = 'leafcap' | 'flower' | 'party' | 'bow' | 'propeller' | 'pirate' | 'wizard' | 'space' | 'crown';
export type OutfitId = 'scarf' | 'bowtie' | 'cape' | 'ring' | 'backpack' | 'wings' | 'starcape';

export interface Wearable<T extends string> {
  id: T;
  slot: 'hat' | 'outfit';
  name: string;
  /** Price in shiny acorns, which are only ever earned by playing. */
  price: number;
}

export const HATS: readonly Wearable<HatId>[] = [
  { id: 'leafcap', slot: 'hat', name: 'Leaf Cap', price: 40 },
  { id: 'flower', slot: 'hat', name: 'Flower Crown', price: 60 },
  { id: 'bow', slot: 'hat', name: 'Big Bow', price: 80 },
  { id: 'party', slot: 'hat', name: 'Party Hat', price: 110 },
  { id: 'propeller', slot: 'hat', name: 'Propeller Cap', price: 150 },
  { id: 'pirate', slot: 'hat', name: 'Pirate Hat', price: 220 },
  { id: 'wizard', slot: 'hat', name: 'Wizard Hat', price: 300 },
  { id: 'space', slot: 'hat', name: 'Space Helmet', price: 420 },
  { id: 'crown', slot: 'hat', name: 'Royal Crown', price: 600 },
];
export const OUTFITS: readonly Wearable<OutfitId>[] = [
  { id: 'scarf', slot: 'outfit', name: 'Cosy Scarf', price: 50 },
  { id: 'bowtie', slot: 'outfit', name: 'Bow Tie', price: 70 },
  { id: 'ring', slot: 'outfit', name: 'Swim Ring', price: 120 },
  { id: 'backpack', slot: 'outfit', name: 'Explorer Pack', price: 180 },
  { id: 'cape', slot: 'outfit', name: 'Hero Cape', price: 260 },
  { id: 'wings', slot: 'outfit', name: 'Fairy Wings', price: 380 },
  { id: 'starcape', slot: 'outfit', name: 'Galaxy Cape', price: 560 },
];
export const WEARABLES: readonly (Wearable<HatId> | Wearable<OutfitId>)[] = [...HATS, ...OUTFITS];
