/**
 * Rewards: safari camp decorations and explorer customisation.
 *
 * Stars are never spent. Camp items simply unlock when the child's total stars reach a
 * threshold (or an environment is finished), so a reward can never be lost.
 * Each item's artwork is in art/camp.tsx under the same id.
 */

export interface CampItemDef {
  id: string;
  name: string;
  /** Total stars needed. */
  stars: number;
  /** Or: unlocked by finishing every mission in this environment. */
  environment?: string;
}

export const CAMP_ITEMS: CampItemDef[] = [
  { id: 'tent', name: 'Explorer tent', stars: 0 },
  { id: 'campfire', name: 'Campfire', stars: 3 },
  { id: 'flag', name: 'Safari flag', stars: 6 },
  { id: 'flowers', name: 'Flower patch', stars: 9 },
  { id: 'sign', name: 'Camp sign', stars: 12 },
  { id: 'lantern', name: 'Lantern', stars: 16 },
  { id: 'palm', name: 'Palm tree', stars: 20 },
  { id: 'binoculars', name: 'Lookout binoculars', stars: 25 },
  { id: 'hammock', name: 'Hammock', stars: 30 },
  { id: 'jeep', name: 'Safari jeep', stars: 36 },
  { id: 'telescope', name: 'Star telescope', stars: 42 },
  { id: 'big-tent', name: 'Big striped tent', stars: 50 },
  { id: 'fountain', name: 'Waterhole fountain', stars: 60 },
  { id: 'balloon', name: 'Hot-air balloon', stars: 70 },
  { id: 'statue-elephant', name: 'Elephant statue', stars: 0, environment: 'savannah' },
  { id: 'statue-monkey', name: 'Monkey statue', stars: 0, environment: 'jungle' },
  { id: 'statue-octopus', name: 'Octopus statue', stars: 0, environment: 'ocean' },
  { id: 'statue-wolf', name: 'Wolf statue', stars: 0, environment: 'woodland' },
];

export const CAMP_ITEM_BY_ID: Record<string, CampItemDef> = Object.fromEntries(CAMP_ITEMS.map((c) => [c.id, c]));

/** Spots in the camp where items can be placed (percent of the camp scene). */
export const CAMP_SPOTS: { x: number; y: number }[] = [
  { x: 18, y: 58 }, { x: 38, y: 54 }, { x: 60, y: 55 }, { x: 82, y: 58 },
  { x: 10, y: 76 }, { x: 30, y: 74 }, { x: 52, y: 76 }, { x: 72, y: 74 }, { x: 90, y: 78 },
  { x: 20, y: 92 }, { x: 44, y: 93 }, { x: 66, y: 92 }, { x: 86, y: 94 },
];

// ---- Explorer avatar --------------------------------------------------------------------------

export interface ExplorerLook {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'curly' | 'long' | 'puffs' | 'braid' | 'buzz';
  shirt: string;
  hat: 'safari' | 'cap' | 'bucket' | 'none';
  hatColor: string;
  backpack: string;
  accessory: 'binoculars' | 'magnifier' | 'camera' | 'compass' | 'none';
}

export const SKIN_TONES = ['#FFDCC2', '#F1C27D', '#D9A066', '#B9774A', '#8D5524', '#5C3A1E'];
export const HAIR_COLOURS = ['#2B1B12', '#5A3214', '#A0522D', '#E3B04B', '#C8553D', '#1F1F2E'];
export const OUTFIT_COLOURS = ['#E8B85A', '#4CAF50', '#2E86DE', '#F06292', '#FF8A3D', '#8E6CEF', '#26A69A', '#EF5350'];
export const HAIR_STYLES: ExplorerLook['hairStyle'][] = ['short', 'curly', 'long', 'puffs', 'braid', 'buzz'];
export const HATS: ExplorerLook['hat'][] = ['safari', 'cap', 'bucket', 'none'];
export const ACCESSORIES: ExplorerLook['accessory'][] = ['binoculars', 'magnifier', 'camera', 'compass', 'none'];

/** Six ready-made explorers so a child can start in one tap. */
export const PRESET_EXPLORERS: ExplorerLook[] = [
  { skin: SKIN_TONES[0], hair: HAIR_COLOURS[3], hairStyle: 'long', shirt: '#E8B85A', hat: 'safari', hatColor: '#C9A063', backpack: '#4CAF50', accessory: 'binoculars' },
  { skin: SKIN_TONES[4], hair: HAIR_COLOURS[0], hairStyle: 'puffs', shirt: '#F06292', hat: 'none', hatColor: '#C9A063', backpack: '#8E6CEF', accessory: 'magnifier' },
  { skin: SKIN_TONES[2], hair: HAIR_COLOURS[1], hairStyle: 'short', shirt: '#2E86DE', hat: 'cap', hatColor: '#EF5350', backpack: '#FF8A3D', accessory: 'camera' },
  { skin: SKIN_TONES[5], hair: HAIR_COLOURS[0], hairStyle: 'buzz', shirt: '#26A69A', hat: 'bucket', hatColor: '#E8B85A', backpack: '#2E86DE', accessory: 'compass' },
  { skin: SKIN_TONES[1], hair: HAIR_COLOURS[0], hairStyle: 'braid', shirt: '#8E6CEF', hat: 'safari', hatColor: '#C9A063', backpack: '#EF5350', accessory: 'binoculars' },
  { skin: SKIN_TONES[3], hair: HAIR_COLOURS[4], hairStyle: 'curly', shirt: '#FF8A3D', hat: 'none', hatColor: '#C9A063', backpack: '#26A69A', accessory: 'magnifier' },
];
