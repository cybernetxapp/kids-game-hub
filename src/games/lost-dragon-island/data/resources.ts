/**
 * Resources and dragon food.
 *
 * Everything the player can own is a number in one "bag" keyed by these ids, so rewards,
 * costs and storage all use the same simple shape: `{ wood: 10, stone: 5 }`.
 */

export type MaterialId = 'gold' | 'wood' | 'stone' | 'crystals' | 'embers' | 'frost' | 'wind';
export type FoodId = 'dragonberry' | 'sunfruit' | 'sweetflower' | 'moonberry' | 'crystalapple' | 'goldenfruit' | 'emberfig' | 'frostmelon' | 'cloudberry';
export type ResourceId = MaterialId | FoodId;
export type Bag = Partial<Record<ResourceId, number>>;

export interface MaterialDef {
  id: MaterialId;
  name: string;
  /** Storage buildings limit this material (gold is never limited). */
  stored: boolean;
  colors: [string, string];
  text: string;
}

export const MATERIALS: readonly MaterialDef[] = [
  { id: 'gold', name: 'Gold', stored: false, colors: ['#FFD54A', '#E09A12'], text: 'Shiny dragon gold for building and upgrades.' },
  { id: 'wood', name: 'Wood', stored: true, colors: ['#C98B4E', '#8A5528'], text: 'Logs from the forest, for building.' },
  { id: 'stone', name: 'Stone', stored: true, colors: ['#B9C2CF', '#7D8797'], text: 'Strong stones for repairing ruins.' },
  { id: 'crystals', name: 'Crystals', stored: true, colors: ['#B98CFF', '#6E44D9'], text: 'Magic crystals for special upgrades and rare areas.' },
  { id: 'embers', name: 'Embers', stored: true, colors: ['#FF8A3D', '#D63A1A'], text: 'Warm glowing embers from Emberfall Island.' },
  { id: 'frost', name: 'Frost Shards', stored: true, colors: ['#BFF2FF', '#5CB8E6'], text: 'Sparkly ice shards from Frostmoon Island.' },
  { id: 'wind', name: 'Wind Crystals', stored: true, colors: ['#A8F0E4', '#2F9FB0'], text: 'Singing crystals blown in on the winds of Skyhaven.' },
];

export interface FoodDef {
  id: FoodId;
  name: string;
  /** Seconds to grow on a farm plot. Short on purpose: no long waits. */
  growSeconds: number;
  /** Food picked from one plot. */
  harvest: number;
  /** Gold to plant one plot. */
  seedCost: number;
  /** Farm level that unlocks this crop. */
  farmLevel: number;
  /** Only grows on this island's farm (undefined = any farm). */
  island?: string;
  /** Growth points when a dragon eats it (doubled for favourite food). */
  xp: number;
  colors: [string, string, string];
  text: string;
}

export const FOODS: readonly FoodDef[] = [
  { id: 'dragonberry', name: 'Dragonberries', growSeconds: 15, harvest: 5, seedCost: 5, farmLevel: 1, xp: 6, colors: ['#E8366B', '#9C1747', '#4FAE4A'], text: 'Juicy berries every dragon loves.' },
  { id: 'sunfruit', name: 'Sunfruit', growSeconds: 25, harvest: 5, seedCost: 10, farmLevel: 1, xp: 8, colors: ['#FFB31F', '#F06B12', '#4FAE4A'], text: 'Warm, sunny fruit. Fire and Lightning dragons adore it.' },
  { id: 'sweetflower', name: 'Sweet Flowers', growSeconds: 25, harvest: 5, seedCost: 12, farmLevel: 2, xp: 9, colors: ['#FF8FD0', '#D94BA0', '#5DBB53'], text: 'Nectar-filled flowers. Nature dragons nibble them.' },
  { id: 'moonberry', name: 'Moonberries', growSeconds: 30, harvest: 5, seedCost: 14, farmLevel: 2, xp: 10, colors: ['#7C7CFF', '#3B3BA8', '#5DBB53'], text: 'Berries that glow softly at night.' },
  { id: 'crystalapple', name: 'Crystal Apples', growSeconds: 35, harvest: 4, seedCost: 18, farmLevel: 3, xp: 14, colors: ['#9BE8FF', '#3E9FD6', '#5DBB53'], text: 'Crunchy apples with crystal skins.' },
  { id: 'goldenfruit', name: 'Golden Fruit', growSeconds: 40, harvest: 4, seedCost: 22, farmLevel: 3, xp: 16, colors: ['#FFE36B', '#D9A400', '#5DBB53'], text: 'A rare golden treat full of magic.' },
  { id: 'emberfig', name: 'Ember Figs', growSeconds: 25, harvest: 5, seedCost: 12, farmLevel: 1, island: 'emberfall', xp: 12, colors: ['#FF5B3B', '#9E1F1F', '#7A6A3A'], text: 'Spicy figs that grow in warm volcanic soil.' },
  { id: 'frostmelon', name: 'Frost Melons', growSeconds: 25, harvest: 5, seedCost: 12, farmLevel: 1, island: 'frostmoon', xp: 12, colors: ['#D8F6FF', '#77C6E8', '#5AA88F'], text: 'Cool, crunchy melons from the snowy fields.' },
  { id: 'cloudberry', name: 'Cloudberries', growSeconds: 25, harvest: 5, seedCost: 12, farmLevel: 1, island: 'skyhaven', xp: 12, colors: ['#FFD6EC', '#C77FC9', '#5DBB8F'], text: 'So light they float off the bush if you are slow.' },
];

export const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]));
export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));
export const FOOD_IDS: readonly FoodId[] = FOODS.map((f) => f.id);
export const MATERIAL_IDS: readonly MaterialId[] = MATERIALS.map((m) => m.id);
export const RESOURCE_IDS: readonly ResourceId[] = [...MATERIAL_IDS, ...FOOD_IDS];

export const isFood = (id: string): id is FoodId => FOOD_BY_ID.has(id as FoodId);

export function resourceName(id: ResourceId): string {
  return (isFood(id) ? FOOD_BY_ID.get(id)?.name : MATERIAL_BY_ID.get(id as MaterialId)?.name) ?? id;
}

/** Adds bags together (missing keys are 0). */
export function addBags(...bags: (Bag | undefined)[]): Bag {
  const out: Bag = {};
  for (const b of bags) {
    if (!b) continue;
    for (const [k, v] of Object.entries(b) as [ResourceId, number][]) out[k] = (out[k] ?? 0) + v;
  }
  return out;
}

export function scaleBag(bag: Bag, factor: number): Bag {
  const out: Bag = {};
  for (const [k, v] of Object.entries(bag) as [ResourceId, number][]) out[k] = Math.round(v * factor);
  return out;
}

export const bagEntries = (bag: Bag | undefined) => Object.entries(bag ?? {}).filter(([, v]) => (v ?? 0) > 0) as [ResourceId, number][];
