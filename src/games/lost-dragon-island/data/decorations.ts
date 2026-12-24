import type { Bag } from './resources';

/**
 * Decorations the child can place, move, flip, recolour and remove anywhere on unlocked land.
 * Removing a decoration gives back everything it cost, so experimenting is free.
 */

export type DecorArt =
  | 'tree'
  | 'blossom'
  | 'pine'
  | 'palm'
  | 'flowerbed'
  | 'bush'
  | 'fountain'
  | 'statue'
  | 'bench'
  | 'lantern'
  | 'crystal'
  | 'mushroom'
  | 'path'
  | 'bridge'
  | 'banner'
  | 'pumpkin'
  | 'snowman'
  | 'arch'
  | 'pond'
  | 'rock'
  | 'well'
  | 'topiary'
  | 'pinwheel'
  | 'cloudpuff';

export interface DecorDef {
  id: string;
  name: string;
  art: DecorArt;
  cost: Bag;
  /** Colour choices; the first is the default. */
  colors: string[];
  /** Unlocked by default, or by a quest reward / castle level. */
  unlock: 'start' | 'castle1' | 'castle2' | 'castle3' | 'quest' | 'emberfall' | 'frostmoon' | 'skyhaven';
  size: number;
}

export const DECORATIONS: readonly DecorDef[] = [
  { id: 'flowerbed', name: 'Flower Bed', art: 'flowerbed', cost: { gold: 10 }, colors: ['#FF7AB8', '#FFD84A', '#B58CFF', '#FF6B5A', '#FFFFFF'], unlock: 'start', size: 34 },
  { id: 'tree', name: 'Round Tree', art: 'tree', cost: { gold: 15, wood: 5 }, colors: ['#5DB04C', '#8FD14F', '#E8A33A', '#D9544D'], unlock: 'start', size: 50 },
  { id: 'bush', name: 'Berry Bush', art: 'bush', cost: { gold: 10 }, colors: ['#4FA84A', '#7BC96F', '#3E8E5A'], unlock: 'start', size: 30 },
  { id: 'path', name: 'Stepping Stones', art: 'path', cost: { stone: 5 }, colors: ['#E8D3A0', '#C9CED6', '#F2B8A0'], unlock: 'start', size: 30 },
  { id: 'lantern', name: 'Lantern', art: 'lantern', cost: { gold: 20, stone: 5 }, colors: ['#FFD54A', '#FF8FD0', '#8FE3FF', '#B8FF8F'], unlock: 'castle1', size: 30 },
  { id: 'bench', name: 'Bench', art: 'bench', cost: { gold: 20, wood: 10 }, colors: ['#B5793E', '#E8E2D4', '#6FA8DC', '#E86F6F'], unlock: 'castle1', size: 36 },
  { id: 'blossom', name: 'Blossom Tree', art: 'blossom', cost: { gold: 25, wood: 5 }, colors: ['#FFB8D9', '#FFFFFF', '#D9B8FF'], unlock: 'castle1', size: 52 },
  { id: 'mushroom', name: 'Giant Mushroom', art: 'mushroom', cost: { gold: 20 }, colors: ['#E8463A', '#8C6BFF', '#3FA9F5', '#FFB13D'], unlock: 'castle1', size: 34 },
  { id: 'fountain', name: 'Fountain', art: 'fountain', cost: { gold: 60, stone: 20 }, colors: ['#E8E2D4', '#F2D7A8', '#C9D8E8'], unlock: 'castle1', size: 48 },
  { id: 'topiary', name: 'Dragon Hedge', art: 'topiary', cost: { gold: 40, wood: 10 }, colors: ['#4FA84A', '#6BC46B', '#3E8E5A'], unlock: 'castle2', size: 44 },
  { id: 'statue', name: 'Dragon Statue', art: 'statue', cost: { gold: 80, stone: 30 }, colors: ['#E8E2D4', '#FFD54A', '#9DB4C9', '#B98CFF'], unlock: 'castle2', size: 46 },
  { id: 'crystal', name: 'Crystal Cluster', art: 'crystal', cost: { gold: 30, crystals: 3 }, colors: ['#B98CFF', '#7FE0F2', '#FF8FD0', '#8FF2A8'], unlock: 'castle2', size: 34 },
  { id: 'arch', name: 'Flower Arch', art: 'arch', cost: { gold: 50, wood: 15 }, colors: ['#FF7AB8', '#FFD84A', '#FFFFFF', '#B58CFF'], unlock: 'castle2', size: 46 },
  { id: 'banner', name: 'Banner', art: 'banner', cost: { gold: 30, wood: 5 }, colors: ['#E8463A', '#3FA9F5', '#FFD54A', '#8C6BFF', '#4FB648'], unlock: 'castle1', size: 32 },
  { id: 'pond', name: 'Little Pond', art: 'pond', cost: { gold: 40, stone: 10 }, colors: ['#5CC4F0', '#7FE0D2'], unlock: 'castle2', size: 50 },
  { id: 'well', name: 'Wishing Well', art: 'well', cost: { gold: 60, stone: 25 }, colors: ['#C9CED6', '#E8D3A0'], unlock: 'castle3', size: 40 },
  { id: 'rock', name: 'Mossy Rock', art: 'rock', cost: { stone: 10 }, colors: ['#9DA3AE', '#B8A48C', '#7E8C99'], unlock: 'start', size: 32 },
  { id: 'bridge', name: 'Garden Bridge', art: 'bridge', cost: { wood: 30, gold: 30 }, colors: ['#B5793E', '#E86F6F', '#E8E2D4'], unlock: 'castle2', size: 48 },
  { id: 'pumpkin', name: 'Harvest Pumpkins', art: 'pumpkin', cost: { gold: 20 }, colors: ['#FF9A2E', '#FFD54A', '#E8E2D4'], unlock: 'quest', size: 30 },
  { id: 'palm', name: 'Ember Palm', art: 'palm', cost: { gold: 30, embers: 5 }, colors: ['#4FA84A', '#E8A33A', '#E8463A'], unlock: 'emberfall', size: 52 },
  { id: 'pine', name: 'Snowy Pine', art: 'pine', cost: { gold: 30, frost: 5 }, colors: ['#3E8E5A', '#2F6F6A', '#5AA88F'], unlock: 'frostmoon', size: 52 },
  { id: 'snowman', name: 'Snow Dragon', art: 'snowman', cost: { gold: 25, frost: 5 }, colors: ['#FF7A3D', '#3FA9F5', '#E8463A'], unlock: 'frostmoon', size: 36 },
  { id: 'pinwheel', name: 'Wind Spinner', art: 'pinwheel', cost: { gold: 30, wind: 5 }, colors: ['#FF8FD0', '#5CC4F0', '#FFC83D', '#8C6BFF'], unlock: 'skyhaven', size: 40 },
  { id: 'cloudpuff', name: 'Sleepy Cloud', art: 'cloudpuff', cost: { gold: 25, wind: 5 }, colors: ['#FFFFFF', '#FFD6EC', '#D6E8FF'], unlock: 'skyhaven', size: 38 },
];

export const DECOR_BY_ID = new Map(DECORATIONS.map((d) => [d.id, d]));
