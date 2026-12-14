/**
 * Foods. Basic meals, a basic snack and medicine are always free, so a child can never get
 * stuck without a way to feed or treat their pet. Fancier foods cost a few Pet Coins.
 */

export type FoodKind = 'meal' | 'snack';

export interface FoodDef {
  id: string;
  name: string;
  kind: FoodKind;
  price: number;
  /** Tummy points. */
  full: number;
  happy: number;
  /** Change to the playful "bounce" measure. */
  weight: number;
  /** Colours for the illustration. */
  colors: [string, string, string];
  /** Grown in the garden: eaten from the basket, never bought. */
  grown?: boolean;
  /** Counts as this food when it is a pet's favourite. */
  like?: string;
}

export const FOODS: FoodDef[] = [
  { id: 'yum-bowl', name: 'Yum Bowl', kind: 'meal', price: 0, full: 32, happy: 2, weight: 2, colors: ['#F2B45C', '#FFE6A8', '#7BB6E8'] },
  { id: 'veggie-soup', name: 'Veggie Soup', kind: 'meal', price: 0, full: 28, happy: 3, weight: 1, colors: ['#F28C4A', '#7CC46A', '#FFFFFF'] },
  { id: 'rice-ball', name: 'Rice Ball', kind: 'meal', price: 3, full: 30, happy: 6, weight: 2, colors: ['#FFFFFF', '#2E4A3A', '#FF8FA3'] },
  { id: 'berry-porridge', name: 'Berry Porridge', kind: 'meal', price: 3, full: 30, happy: 6, weight: 2, colors: ['#F3E2C4', '#C24B79', '#5B7CE0'] },
  { id: 'seaweed-salad', name: 'Seaweed Salad', kind: 'meal', price: 4, full: 26, happy: 6, weight: 0, colors: ['#4FAF6A', '#9FE07A', '#FFFFFF'] },
  { id: 'sunny-salad', name: 'Sunny Salad', kind: 'meal', price: 4, full: 26, happy: 6, weight: 0, colors: ['#7CC46A', '#FFD34D', '#FF8FA3'] },
  { id: 'noodles', name: 'Noodles', kind: 'meal', price: 5, full: 34, happy: 7, weight: 3, colors: ['#FFE08A', '#E85C4A', '#7CC46A'] },
  { id: 'pancakes', name: 'Pancakes', kind: 'meal', price: 5, full: 34, happy: 8, weight: 4, colors: ['#E8A85A', '#FFF3C4', '#E05A7A'] },
  { id: 'pizza', name: 'Pizza Slice', kind: 'meal', price: 6, full: 34, happy: 9, weight: 4, colors: ['#FFD166', '#E39A50', '#F2654F'] },
  { id: 'dumplings', name: 'Steamy Dumplings', kind: 'meal', price: 6, full: 32, happy: 8, weight: 2, colors: ['#FFFDF5', '#D79B5E', '#CBA982'] },
  { id: 'corn', name: 'Corn on the Cob', kind: 'meal', price: 0, full: 30, happy: 10, weight: 0, grown: true, colors: ['#FFD34D', '#83C969', '#FFC53A'] },
  { id: 'apple', name: 'Apple Slices', kind: 'snack', price: 0, full: 8, happy: 6, weight: 0, colors: ['#E94B4B', '#FFF3D6', '#6DBB5B'] },
  { id: 'carrot', name: 'Carrot Sticks', kind: 'snack', price: 0, full: 7, happy: 5, weight: 0, colors: ['#FF9A3D', '#6DBB5B', '#FFD08A'] },
  { id: 'sunflower-seeds', name: 'Sunflower Seeds', kind: 'snack', price: 2, full: 8, happy: 9, weight: 1, colors: ['#5A4632', '#F7E2B0', '#FFD34D'] },
  { id: 'cookie', name: 'Cookie', kind: 'snack', price: 2, full: 6, happy: 12, weight: 3, colors: ['#D99A55', '#5A3A22', '#F3D0A0'] },
  { id: 'ice-lolly', name: 'Ice Lolly', kind: 'snack', price: 3, full: 4, happy: 13, weight: 2, colors: ['#FF6F91', '#FFD34D', '#E8C08A'] },
  { id: 'fizzy-berries', name: 'Fizzy Berries', kind: 'snack', price: 3, full: 6, happy: 13, weight: 1, colors: ['#8B5BE0', '#FF5C8A', '#7CC46A'] },
  { id: 'star-jelly', name: 'Star Jelly', kind: 'snack', price: 4, full: 7, happy: 15, weight: 2, colors: ['#FFD34D', '#FF9FCB', '#FFFFFF'] },
  { id: 'cupcake', name: 'Cupcake', kind: 'snack', price: 4, full: 8, happy: 16, weight: 4, colors: ['#FF9FCB', '#E8A85A', '#E94B4B'] },
  { id: 'melon', name: 'Watermelon', kind: 'snack', price: 3, full: 8, happy: 13, weight: 0, colors: ['#F9566C', '#5FB565', '#E6F7C8'] },
  { id: 'cocoa', name: 'Hot Cocoa', kind: 'snack', price: 4, full: 6, happy: 16, weight: 3, colors: ['#FF9DB8', '#8A5238', '#FFFFFF'] },
  { id: 'strawberry', name: 'Giant Strawberry', kind: 'snack', price: 0, full: 9, happy: 14, weight: 0, grown: true, colors: ['#FF7A80', '#6DB85C', '#FFE7A0'] },
  { id: 'big-carrot', name: 'Garden Carrot', kind: 'snack', price: 0, full: 10, happy: 12, weight: 0, grown: true, like: 'carrot', colors: ['#FF9A4A', '#69B558', '#FFC08A'] },
];

export const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]));

/** Is this the food the pet loves best? A garden carrot counts as a carrot. */
export function isFavourite(food: FoodDef, favourite: string): boolean {
  return food.id === favourite || food.like === favourite;
}

export function foodById(id: string): FoodDef | undefined {
  return FOOD_BY_ID.get(id);
}
