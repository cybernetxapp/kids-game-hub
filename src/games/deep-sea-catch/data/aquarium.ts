/** Things to put in My Aquarium. Bought with Shell Coins, or pearls for the special ones. */
export interface TankItem {
  id: string;
  name: string;
  /** Price in Shell Coins. */
  price: number;
  /** Price in pearls instead, for the special ones. */
  pearls?: number;
  /** Where it stands: 0..1 across the tank. Every item has its own spot. */
  x: number;
}

/** How many fish fit in the tank. */
export const TANK_SIZE = 8;

export const TANK_ITEMS: readonly TankItem[] = [
  { id: 'tank-weed', name: 'Wavy Weeds', price: 0, x: 0.05 },
  { id: 'tank-coral', name: 'Coral Garden', price: 60, x: 0.44 },
  { id: 'tank-rock', name: 'Starfish Rock', price: 90, x: 0.93 },
  { id: 'tank-chest', name: 'Treasure Chest', price: 180, x: 0.19 },
  { id: 'tank-castle', name: 'Pink Castle', price: 350, x: 0.75 },
  { id: 'tank-clam', name: 'Giant Clam', price: 0, pearls: 5, x: 0.57 },
  { id: 'tank-arch', name: 'Palace Columns', price: 0, pearls: 12, x: 0.32 },
];

export const tankItem = (id: string): TankItem | undefined => TANK_ITEMS.find((i) => i.id === id);
