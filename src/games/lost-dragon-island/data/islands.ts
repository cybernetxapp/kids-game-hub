import type { BuildingKind, LevelDef } from './buildings';
import type { ElementId } from './elements';
import type { Bag, MaterialId } from './resources';

/**
 * Islands. Each island is a set of regions (land made of overlapping circles) with sites on it:
 * buildings that start as ruins, empty plots for habitats, obstacles that block the next region,
 * and caves to explore. Coordinates are world units on a 1600 x 1100 map.
 *
 * Adding an island = adding an entry here (plus its sea crossing in `unlock`).
 */

export type IslandId = 'lost' | 'emberfall' | 'frostmoon' | 'skyhaven';
export const WORLD_W = 1600;
export const WORLD_H = 1100;

export type ObstacleStyle = 'rubble' | 'vines' | 'bridge' | 'boulder' | 'lava' | 'icewall' | 'snowdrift' | 'fog' | 'rainbow';

export interface EggGrant {
  /** A specific species, or a random new one of this element. */
  species?: string;
  element?: ElementId;
}

export interface Reward {
  bag?: Bag;
  eggs?: EggGrant[];
  decor?: string[];
}

interface SiteBase {
  id: string;
  x: number;
  y: number;
  region: number;
}

export interface BuildingSite extends SiteBase {
  kind: 'building';
  building: Exclude<BuildingKind, 'habitat'>;
  /** Optional custom name and levels (e.g. each island's monument). */
  name?: string;
  ruinName?: string;
  levels?: LevelDef[];
  /** Starting level (default 0 = ruin). */
  start?: number;
  /** Reward for restoring it the first time (eggs from nests and monuments). */
  reward?: Reward;
  /** Quest/landmark buildings can never be removed; all buildings are fixed in place. */
}

export interface PlotSite extends SiteBase {
  kind: 'plot';
}

export interface ObstacleSite extends SiteBase {
  kind: 'obstacle';
  name: string;
  style: ObstacleStyle;
  cost: Bag;
  /** A dragon of this element must help (otherwise any dragon can). */
  helper?: ElementId;
  unlocks: number;
  reward?: Reward;
  /** Rotation of bridges/rivers, radians. */
  angle?: number;
  /** Rainbow bridges: how far across and up the far end is. */
  span?: [number, number];
  text: string;
}

export interface CaveSite extends SiteBase {
  kind: 'cave';
  name: string;
  helper: ElementId;
  reward: Reward;
  text: string;
}

export type SiteDef = BuildingSite | PlotSite | ObstacleSite | CaveSite;

export interface RegionDef {
  name: string;
  /** Union of circles [x, y, r]. */
  circles: [number, number, number][];
}

export interface WaterFeature {
  kind: 'pond' | 'lava' | 'ice' | 'waterfall' | 'hotspring';
  x: number;
  y: number;
  rx: number;
  ry: number;
  region: number;
}

export interface IslandTheme {
  sea: [string, string];
  sand: string;
  cliff: string;
  lush: string;
  lush2: string;
  withered: string;
  withered2: string;
  path: string;
  trees: 'green' | 'volcanic' | 'snowy' | 'sky';
  /** Islands that hang in the sky above the clouds instead of sitting in the sea. */
  floating?: boolean;
  flowers: string[];
  sky: string;
}

export interface IslandDef {
  id: IslandId;
  name: string;
  tagline: string;
  /** Harbour level (on Lost Dragon Island) needed to sail here. 0 = home island. */
  harbourLevel: number;
  resource?: MaterialId;
  theme: IslandTheme;
  regions: RegionDef[];
  sites: SiteDef[];
  water: WaterFeature[];
  /** Streams: polylines of [x, y] with a width (bridges cross them). */
  rivers: { points: [number, number][]; width: number; kind: 'water' | 'lava' }[];
  /** Pairs of site ids joined by a path. */
  paths: [string, string][];
  /** Where the camera starts and where unassigned dragons hang out. */
  home: { x: number; y: number };
  dock: { x: number; y: number };
  /** Short story shown the first time the player arrives. */
  arrival: string;
  /** What's new here, for the travel screen. */
  features: string[];
}

export const ISLANDS: readonly IslandDef[] = [
  {
    id: 'lost',
    name: 'Lost Dragon Island',
    tagline: 'The old home of the dragons.',
    harbourLevel: 0,
    theme: {
      sea: ['#4CC3EC', '#1E86C8'],
      sand: '#F4DFA4',
      cliff: '#9A7550',
      lush: '#7CCB5E',
      lush2: '#5DB04C',
      withered: '#A59C68',
      withered2: '#8C8456',
      path: '#E8D3A0',
      trees: 'green',
      flowers: ['#FF7AB8', '#FFD84A', '#FFFFFF', '#B58CFF', '#FF8A5C'],
      sky: '#BDEBFF',
    },
    home: { x: 720, y: 880 },
    dock: { x: 1200, y: 1010 },
    arrival: 'Long ago, dragons lived here. Then they vanished. Can you bring them home?',
    features: ['Forests, waterfalls and ruins', 'Hatch, grow and care for dragons', 'Restore the castle'],
    regions: [
      { name: 'Sunny Shore', circles: [[800, 900, 210], [580, 880, 170], [1020, 900, 170], [1180, 950, 110]] },
      { name: 'Castle Meadow', circles: [[800, 540, 250], [600, 620, 160], [1000, 620, 160]] },
      { name: 'Whispering Forest', circles: [[330, 560, 190], [400, 780, 150], [280, 380, 140]] },
      { name: 'Waterfall Lagoon', circles: [[1270, 580, 200], [1250, 800, 140], [1300, 390, 140]] },
      { name: 'Sky Cliffs', circles: [[800, 220, 200], [580, 240, 150], [1030, 230, 150]] },
    ],
    water: [
      { kind: 'pond', x: 1290, y: 590, rx: 95, ry: 62, region: 3 },
      { kind: 'waterfall', x: 1290, y: 470, rx: 26, ry: 90, region: 3 },
      { kind: 'pond', x: 330, y: 270, rx: 50, ry: 30, region: 2 },
    ],
    rivers: [
      { points: [[1215, 520], [1150, 470], [1110, 520], [1125, 600], [1100, 680], [1060, 760]], width: 30, kind: 'water' },
    ],
    sites: [
      // Sunny Shore
      { id: 'oldnest', kind: 'building', building: 'nest', x: 700, y: 905, region: 0, name: 'Old Nest', ruinName: 'Old Nest', start: 1 },
      { id: 'hatchery', kind: 'building', building: 'hatchery', x: 500, y: 860, region: 0 },
      { id: 'plotA', kind: 'plot', x: 870, y: 950, region: 0 },
      { id: 'plotB', kind: 'plot', x: 1050, y: 870, region: 0 },
      { id: 'harbour', kind: 'building', building: 'harbour', x: 1220, y: 960, region: 0 },
      {
        id: 'rubble', kind: 'obstacle', name: 'Fallen Rubble', style: 'rubble', x: 800, y: 760, region: 0, unlocks: 1,
        cost: { gold: 60 }, reward: { bag: { stone: 30, wood: 20 } },
        text: 'A pile of old stones blocks the path to the castle.',
      },
      // Castle Meadow
      { id: 'castle', kind: 'building', building: 'castle', x: 800, y: 480, region: 1 },
      { id: 'farm', kind: 'building', building: 'farm', x: 580, y: 640, region: 1 },
      { id: 'storage', kind: 'building', building: 'storage', x: 1020, y: 650, region: 1 },
      { id: 'plotC', kind: 'plot', x: 610, y: 420, region: 1 },
      { id: 'plotD', kind: 'plot', x: 990, y: 440, region: 1 },
      { id: 'nest2', kind: 'building', building: 'nest', x: 690, y: 720, region: 1, reward: { eggs: [{ element: 'nature' }] }, levels: [{ cost: { wood: 30, stone: 20, gold: 60 }, unlock: 'A Nature egg!' }] },
      {
        id: 'vines', kind: 'obstacle', name: 'Thorny Vines', style: 'vines', x: 430, y: 540, region: 1, unlocks: 2, helper: 'fire',
        cost: { gold: 60 }, reward: { bag: { wood: 40 } },
        text: 'Thick thorny vines. A Fire dragon can gently burn them away.',
      },
      {
        id: 'bridge', kind: 'obstacle', name: 'Broken Bridge', style: 'bridge', x: 1118, y: 560, region: 1, unlocks: 3, angle: 0.1,
        cost: { wood: 80, stone: 50, gold: 120 }, reward: { bag: { gold: 60 } },
        text: 'The old bridge to the lagoon has fallen into the stream.',
      },
      {
        id: 'boulder', kind: 'obstacle', name: 'Giant Boulder', style: 'boulder', x: 800, y: 330, region: 1, unlocks: 4, helper: 'earth',
        cost: { gold: 200 }, reward: { bag: { stone: 80 } },
        text: 'A huge boulder blocks the cliff path. An Earth dragon can push it aside.',
      },
      // Whispering Forest
      { id: 'workshop', kind: 'building', building: 'workshop', x: 290, y: 500, region: 2 },
      { id: 'plotE', kind: 'plot', x: 400, y: 740, region: 2 },
      { id: 'plotF', kind: 'plot', x: 240, y: 680, region: 2 },
      { id: 'nest3', kind: 'building', building: 'nest', x: 430, y: 880, region: 2, reward: { eggs: [{ element: 'water' }] }, levels: [{ cost: { wood: 50, stone: 40, gold: 120 }, unlock: 'A Water egg!' }] },
      {
        id: 'crystalcave', kind: 'cave', name: 'Crystal Cave', x: 220, y: 360, region: 2, helper: 'earth',
        reward: { eggs: [{ species: 'crystalhorn' }], bag: { crystals: 20 } },
        text: 'Something sparkles deep inside. An Earth dragon could dig the way in.',
      },
      {
        id: 'shadowhollow', kind: 'cave', name: 'Shadow Hollow', x: 380, y: 330, region: 2, helper: 'light',
        reward: { eggs: [{ species: 'dreamwing' }], bag: { crystals: 30 } },
        text: 'A very dark hollow. A Light dragon could light the way.',
      },
      // Waterfall Lagoon
      { id: 'library', kind: 'building', building: 'library', x: 1170, y: 410, region: 3 },
      { id: 'sanctuary', kind: 'building', building: 'sanctuary', x: 1260, y: 790, region: 3 },
      { id: 'plotG', kind: 'plot', x: 1430, y: 640, region: 3 },
      { id: 'plotH', kind: 'plot', x: 1150, y: 700, region: 3 },
      { id: 'nest4', kind: 'building', building: 'nest', x: 1400, y: 470, region: 3, reward: { eggs: [{ element: 'lightning' }] }, levels: [{ cost: { wood: 80, stone: 60, gold: 200 }, unlock: 'A Lightning egg!' }] },
      {
        id: 'coralgrotto', kind: 'cave', name: 'Coral Grotto', x: 1420, y: 360, region: 3, helper: 'water',
        reward: { eggs: [{ species: 'coralcrown' }, { species: 'jellydrift' }], bag: { gold: 120 } },
        text: 'An underwater cave behind the waterfall. A Water dragon could swim in.',
      },
      // Sky Cliffs
      {
        id: 'monument', kind: 'building', building: 'monument', x: 800, y: 170, region: 4, name: 'Dawn Monument', ruinName: 'Sleeping Dawn Monument',
        reward: { eggs: [{ species: 'dawndragon' }] },
      },
      { id: 'windmill', kind: 'building', building: 'windmill', x: 580, y: 230, region: 4 },
      { id: 'plotI', kind: 'plot', x: 1000, y: 240, region: 4 },
      { id: 'plotJ', kind: 'plot', x: 650, y: 340, region: 4 },
      {
        id: 'stormpeak', kind: 'cave', name: 'Storm Peak Cave', x: 1110, y: 160, region: 4, helper: 'lightning',
        reward: { eggs: [{ species: 'stormpuff' }], bag: { crystals: 20 } },
        text: 'Thunder rumbles inside. A Lightning dragon could power the old door.',
      },
      {
        id: 'starfall', kind: 'cave', name: 'Starfall Crater', x: 470, y: 160, region: 4, helper: 'shadow',
        reward: { eggs: [{ species: 'starflare' }], bag: { crystals: 40 } },
        text: 'A fallen star sleeps here. A Shadow dragon can find the hidden way down.',
      },
    ],
    paths: [
      ['oldnest', 'hatchery'],
      ['oldnest', 'plotA'],
      ['plotA', 'plotB'],
      ['plotB', 'harbour'],
      ['oldnest', 'rubble'],
      ['rubble', 'castle'],
      ['castle', 'farm'],
      ['castle', 'storage'],
      ['castle', 'plotC'],
      ['castle', 'plotD'],
      ['farm', 'nest2'],
      ['farm', 'vines'],
      ['vines', 'workshop'],
      ['workshop', 'plotF'],
      ['plotF', 'plotE'],
      ['plotE', 'nest3'],
      ['storage', 'bridge'],
      ['bridge', 'library'],
      ['bridge', 'plotH'],
      ['plotH', 'sanctuary'],
      ['castle', 'boulder'],
      ['boulder', 'monument'],
      ['monument', 'windmill'],
      ['monument', 'plotI'],
      ['windmill', 'plotJ'],
    ],
  },
  {
    id: 'emberfall',
    name: 'Emberfall Island',
    tagline: 'A warm volcanic island of glowing embers.',
    harbourLevel: 1,
    resource: 'embers',
    theme: {
      sea: ['#3BA7D9', '#1A6BA8'],
      sand: '#5E4A48',
      cliff: '#3E2B2A',
      lush: '#D69455',
      lush2: '#C27A3E',
      withered: '#6E5E5A',
      withered2: '#5A4B48',
      path: '#F2C78C',
      trees: 'volcanic',
      flowers: ['#FF5A3D', '#FFD23F', '#FF9A2E', '#FFF0C9'],
      sky: '#FFD9B8',
    },
    home: { x: 760, y: 860 },
    dock: { x: 620, y: 1010 },
    arrival: 'Emberfall! Warm lava rivers and fire crystals. Fire dragons once lived here.',
    features: ['New Fire dragons', 'Embers to collect', 'The Ember Forge', 'Ember Figs to grow'],
    regions: [
      { name: 'Ash Beach', circles: [[760, 860, 240], [520, 860, 160], [1000, 860, 170]] },
      { name: 'Lava Fields', circles: [[560, 520, 220], [960, 520, 220], [760, 560, 180]] },
      { name: 'Volcano Peak', circles: [[780, 230, 220], [560, 260, 130], [1010, 260, 130]] },
    ],
    water: [
      { kind: 'hotspring', x: 1080, y: 560, rx: 70, ry: 42, region: 1 },
      { kind: 'lava', x: 780, y: 130, rx: 70, ry: 30, region: 2 },
    ],
    rivers: [{ points: [[420, 700], [560, 676], [700, 700], [840, 684], [980, 700], [1120, 680]], width: 40, kind: 'lava' }],
    sites: [
      { id: 'forge', kind: 'building', building: 'forge', x: 480, y: 840, region: 0 },
      {
        id: 'ashgarden', kind: 'building', building: 'farm', x: 1040, y: 880, region: 0, name: 'Ash Garden', ruinName: 'Dusty Ash Garden',
        levels: [{ cost: { wood: 60, stone: 40, gold: 150 }, unlock: '2 fields. Grow spicy Ember Figs.' }, { cost: { wood: 120, stone: 90, gold: 380, embers: 30 }, unlock: '3 fields.' }],
      },
      { id: 'ePlotA', kind: 'plot', x: 760, y: 900, region: 0 },
      { id: 'ePlotB', kind: 'plot', x: 850, y: 770, region: 0 },
      { id: 'eNest', kind: 'building', building: 'nest', x: 640, y: 780, region: 0, reward: { eggs: [{ element: 'fire' }] }, levels: [{ cost: { wood: 20, gold: 60 }, unlock: 'A Fire egg!' }] },
      {
        id: 'lavariver', kind: 'obstacle', name: 'Lava River', style: 'lava', x: 770, y: 692, region: 0, unlocks: 1, helper: 'water', angle: Math.PI / 2,
        cost: { gold: 150, stone: 60 }, reward: { bag: { embers: 30 } },
        text: 'A river of hot lava. A Water dragon can cool it into a stone path.',
      },
      { id: 'ePlotC', kind: 'plot', x: 520, y: 500, region: 1 },
      { id: 'ePlotD', kind: 'plot', x: 1000, y: 440, region: 1 },
      { id: 'eNest2', kind: 'building', building: 'nest', x: 760, y: 560, region: 1, reward: { eggs: [{ element: 'fire' }] }, levels: [{ cost: { wood: 40, gold: 120, embers: 20 }, unlock: 'A Fire egg!' }] },
      {
        id: 'lavatube', kind: 'cave', name: 'Lava Tube', x: 380, y: 440, region: 1, helper: 'water',
        reward: { eggs: [{ species: 'lavaloop' }], bag: { embers: 40 } },
        text: 'A tunnel of glowing rock. A Water dragon can cool the entrance.',
      },
      {
        id: 'rockfall', kind: 'obstacle', name: 'Fallen Rocks', style: 'rubble', x: 780, y: 380, region: 1, unlocks: 2, helper: 'earth',
        cost: { gold: 200, embers: 40 }, reward: { bag: { stone: 100 } },
        text: 'Rocks from the volcano block the way. An Earth dragon can move them.',
      },
      {
        id: 'emonument', kind: 'building', building: 'monument', x: 780, y: 210, region: 2, name: 'Blazing Monument', ruinName: 'Cold Monument',
        levels: [{ cost: { stone: 200, gold: 700, embers: 120, crystals: 30 }, helper: 'fire', unlock: 'A Legendary egg!' }],
        reward: { eggs: [{ species: 'blazeheart' }] },
      },
      { id: 'ePlotE', kind: 'plot', x: 560, y: 270, region: 2 },
    ],
    paths: [
      ['ePlotA', 'eNest'],
      ['eNest', 'forge'],
      ['ePlotA', 'ashgarden'],
      ['ePlotA', 'ePlotB'],
      ['ePlotB', 'lavariver'],
      ['lavariver', 'eNest2'],
      ['eNest2', 'ePlotC'],
      ['eNest2', 'ePlotD'],
      ['eNest2', 'rockfall'],
      ['rockfall', 'emonument'],
      ['emonument', 'ePlotE'],
    ],
  },
  {
    id: 'frostmoon',
    name: 'Frostmoon Island',
    tagline: 'A sparkling island of snow and ice.',
    harbourLevel: 2,
    resource: 'frost',
    theme: {
      sea: ['#3E8CC2', '#1D4F8A'],
      sand: '#DCEBF4',
      cliff: '#7088A6',
      lush: '#F2FAFF',
      lush2: '#D9ECF8',
      withered: '#A2ADB8',
      withered2: '#8D98A4',
      path: '#BFD9EE',
      trees: 'snowy',
      flowers: ['#9BE8FF', '#FFFFFF', '#C9A6FF', '#FF9EC7'],
      sky: '#D9F1FF',
    },
    home: { x: 800, y: 860 },
    dock: { x: 980, y: 1010 },
    arrival: 'Frostmoon! Snow, frozen waterfalls and ice crystals. Ice dragons are waiting.',
    features: ['Ice dragons', 'Ice habitats', 'Frost Shards', 'The Moon Lighthouse'],
    regions: [
      { name: 'Frost Bay', circles: [[800, 860, 240], [560, 870, 160], [1040, 860, 160]] },
      { name: 'Frozen Lake', circles: [[800, 540, 230], [560, 520, 170], [1040, 520, 170]] },
      { name: 'Moon Peak', circles: [[800, 230, 200], [600, 250, 130], [1000, 250, 130]] },
    ],
    water: [
      { kind: 'ice', x: 800, y: 560, rx: 120, ry: 70, region: 1 },
      { kind: 'ice', x: 1080, y: 900, rx: 60, ry: 34, region: 0 },
    ],
    rivers: [],
    sites: [
      { id: 'mine', kind: 'building', building: 'mine', x: 540, y: 850, region: 0 },
      {
        id: 'frostgarden', kind: 'building', building: 'farm', x: 960, y: 780, region: 0, name: 'Snow Garden', ruinName: 'Frozen Garden',
        levels: [{ cost: { wood: 80, stone: 60, gold: 220, embers: 20 }, unlock: '2 fields. Grow Frost Melons.' }, { cost: { wood: 150, stone: 120, gold: 500, frost: 40 }, unlock: '3 fields.' }],
      },
      { id: 'fPlotA', kind: 'plot', x: 780, y: 920, region: 0 },
      { id: 'fPlotB', kind: 'plot', x: 700, y: 760, region: 0 },
      { id: 'fNest', kind: 'building', building: 'nest', x: 380, y: 860, region: 0, reward: { eggs: [{ element: 'ice' }] }, levels: [{ cost: { wood: 30, gold: 80 }, unlock: 'An Ice egg!' }] },
      {
        id: 'icewall', kind: 'obstacle', name: 'Ice Wall', style: 'icewall', x: 800, y: 680, region: 0, unlocks: 1, helper: 'fire',
        cost: { gold: 200, embers: 30 }, reward: { bag: { frost: 40 } },
        text: 'A wall of ice. A Fire dragon can melt a doorway.',
      },
      {
        id: 'lighthouse', kind: 'building', building: 'lighthouse', x: 1100, y: 500, region: 1,
        reward: { eggs: [{ species: 'shiverling' }] },
      },
      { id: 'fPlotC', kind: 'plot', x: 560, y: 480, region: 1 },
      { id: 'fNest2', kind: 'building', building: 'nest', x: 640, y: 600, region: 1, reward: { eggs: [{ element: 'ice' }] }, levels: [{ cost: { wood: 50, gold: 150, frost: 20 }, unlock: 'An Ice egg!' }] },
      {
        id: 'glaciercavern', kind: 'cave', name: 'Glacier Cavern', x: 430, y: 420, region: 1, helper: 'fire',
        reward: { eggs: [{ species: 'glacieron' }], bag: { frost: 40 } },
        text: 'A cave sealed with ice. A Fire dragon can melt the door.',
      },
      {
        id: 'snowdrift', kind: 'obstacle', name: 'Snowdrift', style: 'snowdrift', x: 800, y: 380, region: 1, unlocks: 2, helper: 'air',
        cost: { gold: 250, frost: 40 }, reward: { bag: { crystals: 20 } },
        text: 'A giant snowdrift. An Air dragon can blow it away.',
      },
      {
        id: 'fmonument', kind: 'building', building: 'monument', x: 800, y: 200, region: 2, name: 'Moon Monument', ruinName: 'Frozen Monument',
        levels: [{ cost: { stone: 250, gold: 900, frost: 120, crystals: 40 }, helper: 'ice', unlock: 'A Legendary egg!' }],
        reward: { eggs: [{ species: 'auroraveil' }] },
      },
      { id: 'fPlotD', kind: 'plot', x: 1000, y: 250, region: 2 },
    ],
    paths: [
      ['fPlotA', 'fPlotB'],
      ['fPlotB', 'mine'],
      ['fPlotA', 'frostgarden'],
      ['fNest', 'mine'],
      ['fPlotB', 'icewall'],
      ['icewall', 'fNest2'],
      ['fNest2', 'fPlotC'],
      ['icewall', 'lighthouse'],
      ['icewall', 'snowdrift'],
      ['snowdrift', 'fmonument'],
      ['fmonument', 'fPlotD'],
    ],
  },
  {
    id: 'skyhaven',
    name: 'Skyhaven',
    tagline: 'Floating islands high above the clouds.',
    harbourLevel: 3,
    resource: 'wind',
    theme: {
      sea: ['#5E8FE8', '#FFE3D6'],
      sand: '#D9C4D6',
      cliff: '#9A6E8A',
      lush: '#8FDDA4',
      lush2: '#5FC3A0',
      withered: '#B5B4C4',
      withered2: '#9C9AB2',
      path: '#F6E6D2',
      trees: 'sky',
      flowers: ['#FFC6E4', '#FFFFFF', '#FFE38A', '#C9B8FF'],
      sky: '#BFE0FF',
      floating: true,
    },
    home: { x: 570, y: 830 },
    dock: { x: 560, y: 1000 },
    arrival: 'Skyhaven! Islands that float on the wind. Can you light the rainbows between them?',
    features: ['Rainbow bridges to light', 'The Sky Temple', 'Wind Crystals', 'A new legendary dragon'],
    regions: [
      { name: 'Cloud Landing', circles: [[560, 800, 200], [390, 780, 140], [730, 830, 130]] },
      { name: 'Temple Isle', circles: [[1060, 520, 220], [1240, 560, 150], [900, 490, 130]] },
      { name: 'Thunder Shelf', circles: [[420, 380, 180], [560, 330, 120], [290, 410, 110]] },
      { name: 'Crown Peak', circles: [[1340, 190, 130], [1210, 160, 90], [1450, 230, 95]] },
    ],
    water: [],
    rivers: [],
    sites: [
      {
        id: 'skygarden', kind: 'building', building: 'farm', x: 400, y: 790, region: 0, name: 'Cloud Garden', ruinName: 'Windblown Garden',
        levels: [{ cost: { wood: 100, stone: 80, gold: 300 }, unlock: '2 fields. Grow floaty Cloudberries.' }, { cost: { wood: 170, stone: 140, gold: 600, wind: 40 }, unlock: '3 fields.' }],
      },
      { id: 'sPlotA', kind: 'plot', x: 610, y: 910, region: 0 },
      { id: 'sPlotB', kind: 'plot', x: 580, y: 730, region: 0 },
      { id: 'sNest', kind: 'building', building: 'nest', x: 765, y: 850, region: 0, reward: { eggs: [{ element: 'air' }] }, levels: [{ cost: { wood: 40, gold: 120 }, unlock: 'An Air egg!' }] },
      {
        id: 'rainbow1', kind: 'obstacle', name: 'Faded Rainbow', style: 'rainbow', x: 862, y: 706, region: 0, unlocks: 1, helper: 'light', span: [170, -150],
        cost: { gold: 300, wind: 15 }, reward: { bag: { wind: 15 } },
        text: 'A rainbow bridge that lost its colours. A Light dragon can make it shine again.',
      },
      { id: 'skytemple', kind: 'building', building: 'skytemple', x: 1060, y: 510, region: 1, reward: { eggs: [{ element: 'air' }] } },
      {
        id: 'windcatcher', kind: 'building', building: 'windmill', x: 1270, y: 590, region: 1, name: 'Wind Catcher', ruinName: 'Still Wind Catcher',
        levels: [
          { cost: { wood: 140, stone: 120, gold: 450 }, helper: 'air', unlock: 'Catches Wind Crystals by itself.', produce: { wind: 5, gold: 6 } },
          { cost: { wood: 230, stone: 200, gold: 900, wind: 50 }, unlock: 'Catches twice as many Wind Crystals.', produce: { wind: 10, gold: 12 } },
        ],
      },
      { id: 'sPlotC', kind: 'plot', x: 890, y: 520, region: 1 },
      { id: 'sPlotD', kind: 'plot', x: 1090, y: 660, region: 1 },
      { id: 'sNest2', kind: 'building', building: 'nest', x: 1210, y: 450, region: 1, reward: { eggs: [{ element: 'lightning' }] }, levels: [{ cost: { wood: 60, gold: 200, wind: 20 }, unlock: 'A Lightning egg!' }] },
      {
        id: 'rainbow2', kind: 'obstacle', name: 'Sleepy Rainbow', style: 'rainbow', x: 725, y: 405, region: 1, unlocks: 2, helper: 'water', span: [180, 80],
        cost: { gold: 350, wind: 35 }, reward: { bag: { crystals: 20 } },
        text: 'Every rainbow needs a little rain. A Water dragon can help this one wake up.',
      },
      {
        id: 'rainbow3', kind: 'obstacle', name: 'Highest Rainbow', style: 'rainbow', x: 1226, y: 322, region: 1, unlocks: 3, helper: 'air', span: [110, -130],
        cost: { gold: 400, wind: 50 }, reward: { bag: { crystals: 30 } },
        text: 'Clouds are hiding this rainbow. An Air dragon can blow them away.',
      },
      {
        id: 'thunderden', kind: 'cave', name: 'Thunder Den', x: 400, y: 320, region: 2, helper: 'lightning',
        reward: { eggs: [{ species: 'thundermane' }], bag: { wind: 40 } },
        text: 'Something purrs like thunder in there. A Lightning dragon could say hello.',
      },
      { id: 'sPlotE', kind: 'plot', x: 340, y: 450, region: 2 },
      { id: 'sPlotF', kind: 'plot', x: 560, y: 360, region: 2 },
      {
        id: 'skymonument', kind: 'building', building: 'monument', x: 1330, y: 200, region: 3, name: 'Crown Monument', ruinName: 'Cloudy Monument',
        levels: [{ cost: { stone: 300, gold: 1200, wind: 120, crystals: 50 }, needs: { skytemple: 2 }, helper: 'air', unlock: 'A Legendary egg!' }],
        reward: { eggs: [{ species: 'skycrown' }] },
      },
      { id: 'sPlotG', kind: 'plot', x: 1455, y: 245, region: 3 },
    ],
    paths: [
      ['sPlotA', 'skygarden'],
      ['sPlotA', 'sPlotB'],
      ['sPlotA', 'sNest'],
      ['skytemple', 'sPlotC'],
      ['skytemple', 'sPlotD'],
      ['skytemple', 'windcatcher'],
      ['skytemple', 'sNest2'],
      ['thunderden', 'sPlotE'],
      ['thunderden', 'sPlotF'],
      ['skymonument', 'sPlotG'],
    ],
  },
];

export const ISLAND_BY_ID = new Map(ISLANDS.map((i) => [i.id, i]));
export const islandById = (id: IslandId) => ISLAND_BY_ID.get(id)!;
export function siteById(island: IslandId, siteId: string): SiteDef | undefined {
  return islandById(island).sites.find((s) => s.id === siteId);
}
