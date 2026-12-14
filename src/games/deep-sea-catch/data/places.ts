import { FISH, type FishDef } from './fish';
import { OCEAN, World, type PlaceId, type ZoneDef, type ZoneId } from './zones';

/**
 * Places to sail to. Each has its own World (zones, depths, scenery and music) and its own
 * fish, plus a few visitors from the open ocean so the water is never empty. New places open
 * by finding map pieces on dives.
 */

const FROZEN_ZONES: readonly ZoneDef[] = [
  {
    id: 'snowy',
    name: 'Snowy Shallows',
    tagline: 'Icebergs, snowflakes and speedy penguins',
    top: 0,
    bottom: 200,
    height: 40,
    water: ['#92DEF0', '#4FAAD6'],
    far: '#7FC3E2',
    accent: '#7FD6F5',
    light: 1,
    darkness: 0,
    fishDensity: 1.5,
    obstacleChance: 0.32,
    obstacles: ['iceberg', 'iceberg', 'current'],
    decor: ['snowLedge', 'icicles', 'shells'],
    particles: { snow: 1.4, glow: 0, bubbles: 0.8, sparkle: 0.4 },
    glowColors: ['#FFFFFF'],
    firstVisitBonus: 60,
    music: { root: 72, scale: 'major', tempo: 84 },
  },
  {
    id: 'icecaves',
    name: 'Blue Ice Caves',
    tagline: 'Glittering caves where yeti crabs dance',
    top: 200,
    bottom: 700,
    height: 52,
    water: ['#4FAAD6', '#22659E'],
    far: '#2F79B0',
    accent: '#5CA8FF',
    light: 0.5,
    darkness: 0.05,
    fishDensity: 1.45,
    obstacleChance: 0.4,
    obstacles: ['iceberg', 'iceberg', 'arch', 'current'],
    decor: ['icicles', 'icicles', 'snowLedge', 'cave'],
    particles: { snow: 1, glow: 0.2, bubbles: 0.4, sparkle: 0.8 },
    glowColors: ['#BFF2FF', '#FFFFFF'],
    firstVisitBonus: 140,
    music: { root: 67, scale: 'lydian', tempo: 78 },
  },
  {
    id: 'midnightice',
    name: 'Midnight Ice',
    tagline: 'Deep under the ice, a unicorn is singing',
    top: 700,
    bottom: 1500,
    height: 58,
    water: ['#22659E', '#0D2B5E'],
    far: '#123F78',
    accent: '#B79BFF',
    light: 0.1,
    darkness: 0.24,
    fishDensity: 1.4,
    obstacleChance: 0.4,
    obstacles: ['iceberg', 'jelly', 'crystal', 'current'],
    decor: ['icicles', 'glowPlant', 'snowLedge', 'crystals'],
    particles: { snow: 1, glow: 0.8, bubbles: 0.2, sparkle: 0.8 },
    glowColors: ['#7FFFD8', '#9DD8FF', '#C79BFF'],
    firstVisitBonus: 300,
    music: { root: 64, scale: 'dorian', tempo: 70 },
  },
];

const CITY_ZONES: readonly ZoneDef[] = [
  {
    id: 'gardens',
    name: 'Sunken Gardens',
    tagline: 'Broken columns, ivy and fish like coins',
    top: 0,
    bottom: 300,
    height: 44,
    water: ['#45BDB8', '#1E8794'],
    far: '#2A939B',
    accent: '#FFC25C',
    light: 0.9,
    darkness: 0,
    fishDensity: 1.5,
    obstacleChance: 0.34,
    obstacles: ['column', 'debris', 'coral'],
    decor: ['ruin', 'urn', 'seaweed', 'anemone'],
    particles: { snow: 0.7, glow: 0, bubbles: 0.8, sparkle: 0.2 },
    glowColors: ['#FFF6CF'],
    firstVisitBonus: 120,
    music: { root: 65, scale: 'dorian', tempo: 82 },
  },
  {
    id: 'streets',
    name: 'Lantern Streets',
    tagline: 'The lamps are still lit. Who lights them?',
    top: 300,
    bottom: 1200,
    height: 56,
    water: ['#1E8794', '#115064'],
    far: '#166577',
    accent: '#FF9A5C',
    light: 0.4,
    darkness: 0.14,
    fishDensity: 1.45,
    obstacleChance: 0.4,
    obstacles: ['column', 'arch', 'debris', 'current'],
    decor: ['lamp', 'ruin', 'urn', 'lamp'],
    particles: { snow: 0.8, glow: 0.4, bubbles: 0.4, sparkle: 0.2 },
    glowColors: ['#FFE28A', '#FFC25C'],
    firstVisitBonus: 260,
    music: { root: 62, scale: 'minor', tempo: 76 },
  },
  {
    id: 'palace',
    name: 'The Lost Palace',
    tagline: 'Something in here is ticking',
    top: 1200,
    bottom: 3000,
    height: 64,
    water: ['#115064', '#08243A'],
    far: '#0D3B50',
    accent: '#F7C85A',
    light: 0.05,
    darkness: 0.3,
    fishDensity: 1.4,
    obstacleChance: 0.4,
    obstacles: ['column', 'jelly', 'arch', 'crystal'],
    decor: ['ruin', 'lamp', 'glowMoss', 'urn'],
    particles: { snow: 0.8, glow: 1, bubbles: 0.2, sparkle: 0.6 },
    glowColors: ['#FFE28A', '#7FE7FF', '#FFC25C'],
    firstVisitBonus: 500,
    music: { root: 57, scale: 'lydian', tempo: 68 },
  },
];

export interface PlaceDef {
  id: PlaceId;
  name: string;
  tagline: string;
  world: World;
  /** Map pieces (in total) needed before you can sail here. */
  pieces: number;
  /** Ocean fish that also live here, with their depths in this place. */
  visitors: Readonly<Record<string, readonly [number, number]>>;
}

export const PIECES_PER_MAP = 4;

export const PLACES: readonly PlaceDef[] = [
  { id: 'ocean', name: 'Open Ocean', tagline: 'Seven zones, all the way down to the Trench', world: OCEAN, pieces: 0, visitors: {} },
  {
    id: 'frozen',
    name: 'Frozen Bay',
    tagline: 'Icebergs, northern lights and a baby narwhal',
    world: new World('frozen', FROZEN_ZONES),
    pieces: PIECES_PER_MAP,
    visitors: {
      'sunny-sardine': [0, 300],
      'sea-turtle': [60, 450],
      'moon-jelly': [350, 1500],
      'giant-grouper': [250, 900],
      lanternfish: [650, 1500],
      'comet-squid': [750, 1500],
      'ocean-sunfish': [300, 900],
    },
  },
  {
    id: 'city',
    name: 'Sunken City',
    tagline: 'A lost city where the windows still glow',
    world: new World('city', CITY_ZONES),
    pieces: PIECES_PER_MAP * 2,
    visitors: {
      'rainbow-wrasse': [40, 700],
      angelfish: [30, 400],
      seahorse: [60, 600],
      'moray-eel': [200, 1300],
      cuttlefish: [150, 900],
      nautilus: [350, 2200],
      lanternfish: [900, 3000],
      'dumbo-octopus': [700, 3000],
      'vampire-squid': [1300, 3000],
      'kelp-king': [400, 1200],
    },
  },
];

export const MAX_PIECES = PLACES[PLACES.length - 1].pieces;
export const ALL_ZONES: readonly ZoneDef[] = PLACES.flatMap((p) => p.world.zones);

export const placeById = (id: string): PlaceDef => PLACES.find((p) => p.id === id) ?? PLACES[0];
export const zoneById = (id: string): ZoneDef | undefined => ALL_ZONES.find((z) => z.id === id);
export const placeOfZone = (id: ZoneId): PlaceDef => PLACES.find((p) => p.world.zones.some((z) => z.id === id)) ?? PLACES[0];
export const placesOpen = (pieces: number): PlaceDef[] => PLACES.filter((p) => pieces >= p.pieces);

export interface Resident {
  def: FishDef;
  min: number;
  max: number;
}

/** Who lives where: each place's own fish plus its visitors, with depths for that place. */
const RESIDENTS: Record<PlaceId, Resident[]> = Object.fromEntries(
  PLACES.map((p) => [
    p.id,
    FISH.flatMap((def): Resident[] => {
      if (p.world.zones.some((z) => z.id === def.zone)) return [{ def, min: def.min, max: def.max }];
      const v = p.visitors[def.id];
      return v ? [{ def, min: v[0], max: v[1] }] : [];
    }),
  ]),
) as Record<PlaceId, Resident[]>;

export const residents = (place: PlaceId): readonly Resident[] => RESIDENTS[place];
