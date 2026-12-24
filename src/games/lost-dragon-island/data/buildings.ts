import type { ElementId, HabitatType } from './elements';
import type { Bag } from './resources';

/**
 * Buildings. Level 0 is the ruin you find; `levels[i]` is what it costs to go from level i to i+1
 * and what that upgrade unlocks. Every level looks different (see render/buildingArt.ts).
 */

export type BuildingKind =
  | 'castle'
  | 'hatchery'
  | 'farm'
  | 'workshop'
  | 'storage'
  | 'library'
  | 'sanctuary'
  | 'harbour'
  | 'monument'
  | 'nest'
  | 'windmill'
  | 'forge'
  | 'mine'
  | 'lighthouse'
  | 'skytemple'
  | 'habitat';

export interface LevelDef {
  cost: Bag;
  /** Other buildings that must reach a level first (on the same island). */
  needs?: Partial<Record<BuildingKind, number>>;
  /** A dragon of this element must help. */
  helper?: ElementId;
  /** Short, child-friendly description of what this level brings. */
  unlock: string;
  /** Passive production per minute at this level (production buildings). */
  produce?: Bag;
}

export interface BuildingDef {
  kind: BuildingKind;
  name: string;
  ruinName: string;
  text: string;
  levels: LevelDef[];
  /** Approximate footprint radius in world units (hit testing and placement). */
  radius: number;
}

export const BUILDINGS: Record<Exclude<BuildingKind, 'habitat'>, BuildingDef> = {
  castle: {
    kind: 'castle', name: 'Dragon Castle', ruinName: 'Ruined Castle', radius: 120,
    text: 'The heart of the island. Restoring it brings the island back to life.',
    levels: [
      { cost: { wood: 45, stone: 55, gold: 140 }, unlock: 'Decorating! Make the island your own.' },
      { cost: { wood: 105, stone: 125, gold: 345 }, needs: { workshop: 1 }, unlock: 'The Harbour can be rebuilt. Mystic habitats can be built.' },
      { cost: { wood: 185, stone: 230, gold: 745, crystals: 30 }, needs: { workshop: 2 }, unlock: 'Golden towers and more land on the cliffs.' },
      { cost: { wood: 300, stone: 370, gold: 1380, crystals: 70 }, needs: { workshop: 3 }, unlock: 'The castle shines like new. A gift from the dragons!' },
    ],
  },
  hatchery: {
    kind: 'hatchery', name: 'Dragon Hatchery', ruinName: 'Old Hatchery', radius: 85,
    text: 'Keeps eggs cosy until they hatch. More levels mean more nests.',
    levels: [
      { cost: { wood: 25, stone: 15, gold: 45 }, unlock: 'A warm nest, and you can look for new eggs here.' },
      { cost: { wood: 80, stone: 80, gold: 255 }, needs: { castle: 1 }, unlock: 'A second nest: hatch two eggs at once.' },
      { cost: { wood: 175, stone: 175, gold: 690, crystals: 35 }, needs: { castle: 2, workshop: 2 }, unlock: 'A third nest and Rare eggs!' },
    ],
  },
  farm: {
    kind: 'farm', name: 'Dragon Farm', ruinName: 'Overgrown Farm', radius: 95,
    text: 'Grows tasty food for your dragons.',
    levels: [
      { cost: { wood: 30, stone: 10, gold: 55 }, unlock: '2 fields. Grow Dragonberries and Sunfruit.' },
      { cost: { wood: 70, stone: 45, gold: 205 }, needs: { castle: 1 }, unlock: '3 fields. Sweet Flowers and Moonberries.' },
      { cost: { wood: 140, stone: 105, gold: 520, crystals: 15 }, needs: { workshop: 2 }, unlock: '4 fields. Crystal Apples and Golden Fruit.' },
    ],
  },
  workshop: {
    kind: 'workshop', name: 'Workshop', ruinName: 'Broken Workshop', radius: 80,
    text: 'Turns wood and stone into crystals and gold, and helps with bigger upgrades.',
    levels: [
      { cost: { wood: 45, stone: 45, gold: 115 }, unlock: 'Make crystals from stone. Bigger upgrades are possible.' },
      { cost: { wood: 115, stone: 115, gold: 370 }, needs: { castle: 1 }, unlock: 'New recipes and level 3 buildings.' },
      { cost: { wood: 230, stone: 230, gold: 805, crystals: 45 }, needs: { castle: 3 }, unlock: 'The best recipes and the finest upgrades.' },
    ],
  },
  storage: {
    kind: 'storage', name: 'Storehouse', ruinName: 'Collapsed Storehouse', radius: 70,
    text: 'Holds wood, stone, crystals and food. Upgrade it to store more.',
    levels: [
      { cost: { wood: 35, stone: 30, gold: 70 }, unlock: 'Store up to 300 of each.' },
      { cost: { wood: 90, stone: 90, gold: 230 }, unlock: 'Store up to 600 of each, and collect everything on an island in one tap!' },
      { cost: { wood: 185, stone: 185, gold: 520 }, needs: { workshop: 2 }, unlock: 'Store up to 1000 of each.' },
      { cost: { wood: 320, stone: 320, gold: 1035, crystals: 45 }, needs: { workshop: 3 }, unlock: 'Store up to 1600 of each.' },
    ],
  },
  library: {
    kind: 'library', name: 'Ancient Library', ruinName: 'Dusty Library', radius: 80,
    text: 'Old books about dragons. Learn where to find every species.',
    levels: [
      { cost: { wood: 70, stone: 80, gold: 230 }, unlock: 'The Dragon Book shows hints for undiscovered dragons.' },
      { cost: { wood: 150, stone: 160, gold: 575, crystals: 30 }, needs: { castle: 2 }, unlock: 'Dragon stories and element lore.' },
    ],
  },
  sanctuary: {
    kind: 'sanctuary', name: 'Dragon Sanctuary', ruinName: 'Empty Sanctuary', radius: 85,
    text: 'A peaceful garden where all your dragons gather to play.',
    levels: [
      { cost: { wood: 80, stone: 70, gold: 255 }, unlock: 'Dragon Play Time: every dragon grows a little together.' },
      { cost: { wood: 175, stone: 160, gold: 635, crystals: 25 }, needs: { castle: 2 }, unlock: 'Play Time helps dragons grow twice as much.' },
    ],
  },
  harbour: {
    kind: 'harbour', name: 'Harbour', ruinName: 'Broken Harbour', radius: 85,
    text: 'Boats to sail to other lost dragon islands.',
    levels: [
      { cost: { wood: 160, stone: 90, gold: 460 }, needs: { castle: 2 }, unlock: 'Sail to Emberfall Island!' },
      { cost: { wood: 255, stone: 205, gold: 1035, embers: 55 }, needs: { castle: 3 }, unlock: 'Sail to Frostmoon Island!' },
      { cost: { wood: 300, stone: 260, gold: 1400, frost: 60 }, needs: { castle: 3 }, unlock: 'A sky boat! Fly up to Skyhaven.' },
    ],
  },
  monument: {
    kind: 'monument', name: 'Dragon Monument', ruinName: 'Sleeping Monument', radius: 70,
    text: 'An ancient monument. When it wakes, a legendary egg appears.',
    levels: [{ cost: { stone: 230, gold: 920, crystals: 70 }, needs: { castle: 3 }, unlock: 'A Legendary egg!' }],
  },
  nest: {
    kind: 'nest', name: 'Dragon Nest', ruinName: 'Forgotten Nest', radius: 45,
    text: 'An old nest. Tidy it up and you might find an egg!',
    levels: [{ cost: { wood: 10, gold: 25 }, unlock: 'A dragon egg!' }],
  },
  windmill: {
    kind: 'windmill', name: 'Windmill', ruinName: 'Broken Windmill', radius: 60,
    text: 'Air dragons help spin the sails to make gold and wood.',
    levels: [
      { cost: { wood: 70, stone: 45, gold: 185 }, helper: 'air', unlock: 'Makes gold and wood by itself.', produce: { gold: 8, wood: 2 } },
      { cost: { wood: 160, stone: 115, gold: 485 }, needs: { workshop: 2 }, unlock: 'Spins faster: more gold and wood.', produce: { gold: 16, wood: 4 } },
    ],
  },
  forge: {
    kind: 'forge', name: 'Ember Forge', ruinName: 'Cold Forge', radius: 70,
    text: 'A volcanic forge that collects glowing embers.',
    levels: [
      { cost: { wood: 90, stone: 90, gold: 290 }, helper: 'fire', unlock: 'Makes embers by itself.', produce: { embers: 5, gold: 4 } },
      { cost: { wood: 185, stone: 185, gold: 690, embers: 45 }, unlock: 'Makes twice as many embers.', produce: { embers: 10, gold: 8 } },
    ],
  },
  mine: {
    kind: 'mine', name: 'Crystal Mine', ruinName: 'Frozen Mine', radius: 70,
    text: 'An icy mine full of frost shards and crystals.',
    levels: [
      { cost: { wood: 115, stone: 115, gold: 400, embers: 35 }, helper: 'fire', unlock: 'Makes frost shards and crystals.', produce: { frost: 5, crystals: 1 } },
      { cost: { wood: 230, stone: 230, gold: 920, frost: 70 }, unlock: 'Digs deeper: more shards and crystals.', produce: { frost: 10, crystals: 2 } },
    ],
  },
  lighthouse: {
    kind: 'lighthouse', name: 'Moon Lighthouse', ruinName: 'Dark Lighthouse', radius: 60,
    text: 'Its light guides lost dragons home across the frozen sea.',
    levels: [{ cost: { wood: 175, stone: 230, gold: 805, frost: 55 }, helper: 'light', unlock: 'Lost dragons find their way: a Rare egg!' }],
  },
  skytemple: {
    kind: 'skytemple', name: 'Sky Temple', ruinName: 'Silent Sky Temple', radius: 108,
    text: 'The wind sings through its towers. Dragons can hear it from far away.',
    levels: [
      { cost: { wood: 200, stone: 240, gold: 900, wind: 25 }, unlock: 'The wind brings an Air egg!' },
      { cost: { wood: 280, stone: 320, gold: 1500, wind: 70, crystals: 30 }, unlock: 'The golden dome. The Sky Monument can be woken.' },
    ],
  },
};

export const HABITAT_RADIUS = 72;

/** Building a habitat on an empty plot, then upgrading it (index = current level). */
export const HABITAT_COSTS: Record<HabitatType, Bag[]> = {
  fire: [{ wood: 15, stone: 10, gold: 35 }, { wood: 55, stone: 45, gold: 175 }, { wood: 125, stone: 105, gold: 435, crystals: 10 }],
  water: [{ wood: 35, stone: 30, gold: 105 }, { wood: 70, stone: 55, gold: 205 }, { wood: 140, stone: 115, gold: 460, crystals: 10 }],
  earth: [{ wood: 35, stone: 25, gold: 105 }, { wood: 70, stone: 55, gold: 205 }, { wood: 140, stone: 115, gold: 460, crystals: 10 }],
  nature: [{ wood: 25, stone: 30, gold: 105 }, { wood: 70, stone: 55, gold: 205 }, { wood: 140, stone: 115, gold: 460, crystals: 10 }],
  air: [{ wood: 45, stone: 35, gold: 160 }, { wood: 90, stone: 70, gold: 300 }, { wood: 175, stone: 140, gold: 575, crystals: 15 }],
  lightning: [{ wood: 55, stone: 45, gold: 205, crystals: 5 }, { wood: 105, stone: 90, gold: 370 }, { wood: 195, stone: 160, gold: 690, crystals: 25 }],
  mystic: [{ wood: 70, stone: 70, gold: 255, crystals: 10 }, { wood: 125, stone: 115, gold: 460, crystals: 10 }, { wood: 230, stone: 205, gold: 860, crystals: 35 }],
  ice: [{ wood: 70, stone: 55, gold: 230, frost: 15 }, { wood: 125, stone: 105, gold: 435, frost: 35 }, { wood: 230, stone: 195, gold: 805, frost: 70 }],
};

/** Upgrades to level 3 need a level 2 workshop (on the main island). */
export const HABITAT_NEEDS: (Partial<Record<BuildingKind, number>> | undefined)[] = [undefined, { workshop: 1 }, { workshop: 2 }];

export const HABITAT_CAPACITY = [0, 2, 3, 4];
/** Minutes of production a habitat holds before it's full. Tap it to collect. */
export const HABITAT_HOLD_MINUTES = [0, 4, 6, 9];

/** Habitat types the player can build, and when they become available. */
export const HABITAT_UNLOCKS: Record<HabitatType, { needs?: Partial<Record<BuildingKind, number>>; island?: string; text: string }> = {
  fire: { text: 'Available from the start.' },
  water: { needs: { hatchery: 1 }, text: 'Restore the Hatchery first.' },
  earth: { needs: { hatchery: 1 }, text: 'Restore the Hatchery first.' },
  nature: { needs: { hatchery: 1 }, text: 'Restore the Hatchery first.' },
  air: { needs: { castle: 1 }, text: 'Restore the Castle first.' },
  lightning: { needs: { workshop: 1 }, text: 'Restore the Workshop first.' },
  mystic: { needs: { castle: 2 }, text: 'Upgrade the Castle to level 2 first.' },
  ice: { island: 'frostmoon', text: 'Sail to Frostmoon Island first.' },
};

export interface StorageInfo {
  level: number;
  cap: number;
}
export const STORAGE_CAPS = [150, 300, 600, 1000, 1600];
/** Farm fields per farm level. */
export const FARM_FIELDS = [0, 2, 3, 4];

export interface Recipe {
  id: string;
  name: string;
  input: Bag;
  output: Bag;
  workshopLevel: number;
}

export const RECIPES: readonly Recipe[] = [
  { id: 'crystal-small', name: 'Polish crystals', input: { stone: 20, wood: 5 }, output: { crystals: 2 }, workshopLevel: 1 },
  { id: 'sell-wood', name: 'Wood to gold', input: { wood: 20 }, output: { gold: 40 }, workshopLevel: 1 },
  { id: 'sell-stone', name: 'Stone to gold', input: { stone: 20 }, output: { gold: 40 }, workshopLevel: 1 },
  { id: 'crystal-big', name: 'Crystal cluster', input: { stone: 40, gold: 60 }, output: { crystals: 6 }, workshopLevel: 2 },
  { id: 'wood-from-gold', name: 'Buy logs', input: { gold: 50 }, output: { wood: 20 }, workshopLevel: 1 },
  { id: 'stone-from-gold', name: 'Buy stone', input: { gold: 50 }, output: { stone: 20 }, workshopLevel: 1 },
  { id: 'ember-glass', name: 'Ember glass', input: { embers: 10, stone: 10 }, output: { crystals: 4 }, workshopLevel: 3 },
  { id: 'frost-gem', name: 'Frost gems', input: { frost: 10, stone: 10 }, output: { crystals: 4 }, workshopLevel: 3 },
];
