/**
 * Ocean depth zones. The whole dive is built from this list: background colours, light,
 * darkness, which decorations and obstacles appear, how busy the water is, and the music.
 *
 * To add a zone, append an entry. Depths are in metres (shown to the player); `height` is
 * how tall the zone is in world units (how long it takes to sink through). Depth↔world
 * conversion is piecewise linear per zone, so deep zones feel huge without taking forever.
 */

export type ZoneId =
  | 'shallows'
  | 'coral'
  | 'kelp'
  | 'twilight'
  | 'midnight'
  | 'crystal'
  | 'trench'
  // Frozen Bay
  | 'snowy'
  | 'floes'
  | 'icecaves'
  | 'aurora'
  | 'midnightice'
  | 'glacier'
  | 'frostheart'
  // Sunken City
  | 'gardens'
  | 'market'
  | 'streets'
  | 'library'
  | 'palace'
  | 'vaults'
  | 'core';

export type PlaceId = 'ocean' | 'frozen' | 'city';

export type ObstacleKind = 'rock' | 'coral' | 'kelp' | 'debris' | 'jelly' | 'current' | 'crystal' | 'vent' | 'arch' | 'iceberg' | 'column';

export type DecorKind =
  | 'coral'
  | 'seaweed'
  | 'shells'
  | 'anemone'
  | 'kelp'
  | 'rocks'
  | 'cave'
  | 'glowPlant'
  | 'tubeWorms'
  | 'crystals'
  | 'vents'
  | 'glowMoss'
  | 'icicles'
  | 'snowLedge'
  | 'ruin'
  | 'urn'
  | 'lamp'
  | 'icePillar'
  | 'frostStar'
  | 'stall'
  | 'bookshelf'
  | 'books'
  | 'coins'
  | 'gears'
  | 'throne';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  /** Short line for the zone banner and depth scanner. */
  tagline: string;
  /** Depth range in metres. */
  top: number;
  bottom: number;
  /** World units tall. */
  height: number;
  /** Water colour at the top and bottom of the zone. */
  water: readonly [string, string];
  /** Colour of far-away rock silhouettes. */
  far: string;
  /** UI accent (chips, gauge). */
  accent: string;
  /** Sunlight 0..1: light rays and caustics. */
  light: number;
  /** 0..1 darkness overlay; the hook's lantern lights a circle around it. */
  darkness: number;
  /** Average fish per spawn band. */
  fishDensity: number;
  /** Chance of an obstacle per spawn band. */
  obstacleChance: number;
  obstacles: readonly ObstacleKind[];
  decor: readonly DecorKind[];
  particles: { snow: number; glow: number; bubbles: number; sparkle: number };
  /** Palette used to tint glowing particles. */
  glowColors: readonly string[];
  /** Shell Coins the first time a child reaches this zone. */
  firstVisitBonus: number;
  /** Music: MIDI root note and scale. */
  music: { root: number; scale: 'major' | 'pentatonic' | 'dorian' | 'minor' | 'lydian'; tempo: number };
}

export const ZONES: readonly ZoneDef[] = [
  {
    id: 'shallows',
    name: 'Sunny Shallows',
    tagline: 'Bright, warm and full of friendly fish',
    top: 0,
    bottom: 100,
    height: 34,
    water: ['#43D3F2', '#1BA3DC'],
    far: '#2A9CCB',
    accent: '#2EC4F0',
    light: 1,
    darkness: 0,
    fishDensity: 1.5,
    obstacleChance: 0.28,
    obstacles: ['coral', 'rock', 'debris'],
    decor: ['coral', 'seaweed', 'shells', 'anemone'],
    particles: { snow: 0.3, glow: 0, bubbles: 1, sparkle: 0 },
    glowColors: ['#ffffff'],
    firstVisitBonus: 0,
    music: { root: 67, scale: 'major', tempo: 92 },
  },
  {
    id: 'coral',
    name: 'Coral Kingdom',
    tagline: 'Rainbow reefs and bigger swimmers',
    top: 100,
    bottom: 300,
    height: 46,
    water: ['#1BA3DC', '#1477BF'],
    far: '#13689F',
    accent: '#FF7AA8',
    light: 0.75,
    darkness: 0,
    fishDensity: 1.55,
    obstacleChance: 0.36,
    obstacles: ['coral', 'rock', 'arch', 'current'],
    decor: ['coral', 'anemone', 'seaweed', 'shells', 'rocks'],
    particles: { snow: 0.5, glow: 0, bubbles: 0.7, sparkle: 0 },
    glowColors: ['#ffffff'],
    firstVisitBonus: 30,
    music: { root: 65, scale: 'pentatonic', tempo: 88 },
  },
  {
    id: 'kelp',
    name: 'Kelp Forest',
    tagline: 'Tall swaying kelp and hidden caves',
    top: 300,
    bottom: 600,
    height: 52,
    water: ['#13859A', '#0B566B'],
    far: '#0A4B5C',
    accent: '#58D06A',
    light: 0.45,
    darkness: 0.08,
    fishDensity: 1.45,
    obstacleChance: 0.42,
    obstacles: ['kelp', 'rock', 'arch', 'debris', 'current'],
    decor: ['kelp', 'rocks', 'cave', 'seaweed'],
    particles: { snow: 0.8, glow: 0, bubbles: 0.5, sparkle: 0 },
    glowColors: ['#d8ffe0'],
    firstVisitBonus: 80,
    music: { root: 62, scale: 'dorian', tempo: 82 },
  },
  {
    id: 'twilight',
    name: 'Twilight Zone',
    tagline: 'Where the sunlight fades and things start to glow',
    top: 600,
    bottom: 1200,
    height: 60,
    water: ['#0C4282', '#072656'],
    far: '#061E45',
    accent: '#5C8BFF',
    light: 0.12,
    darkness: 0.3,
    fishDensity: 1.4,
    obstacleChance: 0.4,
    obstacles: ['jelly', 'rock', 'current', 'arch'],
    decor: ['rocks', 'glowPlant', 'tubeWorms'],
    particles: { snow: 1, glow: 0.6, bubbles: 0.2, sparkle: 0 },
    glowColors: ['#7FE7FF', '#9DA8FF', '#6CFFD8'],
    firstVisitBonus: 200,
    music: { root: 60, scale: 'lydian', tempo: 76 },
  },
  {
    id: 'midnight',
    name: 'Midnight Zone',
    tagline: 'Pitch black, except for glowing deep-sea wonders',
    top: 1200,
    bottom: 3000,
    height: 70,
    water: ['#061B40', '#020A20'],
    far: '#020818',
    accent: '#3BE0D0',
    light: 0,
    darkness: 0.52,
    fishDensity: 1.35,
    obstacleChance: 0.38,
    obstacles: ['jelly', 'rock', 'vent', 'debris'],
    decor: ['rocks', 'glowPlant', 'tubeWorms', 'glowMoss'],
    particles: { snow: 1.2, glow: 1, bubbles: 0.1, sparkle: 0 },
    glowColors: ['#3BE0D0', '#5DA8FF', '#C27BFF', '#7DFF9E'],
    firstVisitBonus: 450,
    music: { root: 57, scale: 'minor', tempo: 70 },
  },
  {
    id: 'crystal',
    name: 'Crystal Abyss',
    tagline: 'Caves of shining crystals and strange creatures',
    top: 3000,
    bottom: 6000,
    height: 74,
    water: ['#15104A', '#1C0C3E'],
    far: '#0D0830',
    accent: '#C38BFF',
    light: 0,
    darkness: 0.3,
    fishDensity: 1.3,
    obstacleChance: 0.42,
    obstacles: ['crystal', 'rock', 'current', 'arch'],
    decor: ['crystals', 'cave', 'glowMoss', 'rocks'],
    particles: { snow: 0.6, glow: 0.8, bubbles: 0.1, sparkle: 1 },
    glowColors: ['#C38BFF', '#7FE7FF', '#FF9BE6', '#FFFFFF'],
    firstVisitBonus: 900,
    music: { root: 64, scale: 'lydian', tempo: 72 },
  },
  {
    id: 'trench',
    name: 'The Deep Trench',
    tagline: 'The deepest, darkest, most mysterious place of all',
    top: 6000,
    bottom: 10000,
    height: 80,
    water: ['#070617', '#010104'],
    far: '#030209',
    accent: '#FF8A5C',
    light: 0,
    darkness: 0.6,
    fishDensity: 1.25,
    obstacleChance: 0.38,
    obstacles: ['vent', 'rock', 'jelly', 'arch'],
    decor: ['vents', 'tubeWorms', 'glowMoss', 'rocks'],
    particles: { snow: 1, glow: 1.1, bubbles: 0.3, sparkle: 0.3 },
    glowColors: ['#FF8A5C', '#FFD15C', '#5CFFE1', '#E07BFF'],
    firstVisitBonus: 1800,
    music: { root: 55, scale: 'minor', tempo: 64 },
  },
];

/** Horizontal size of the ocean in world units. */
export const WORLD_W = 18;

/**
 * One place to fish: its zones stacked from the surface down, and the conversion between
 * metres and world units. The ocean is the first; see places.ts for the others.
 */
export class World {
  /** World-unit y of the top of each zone. */
  readonly tops: readonly number[];
  readonly bottomU: number;
  readonly maxM: number;

  constructor(
    readonly id: PlaceId,
    readonly zones: readonly ZoneDef[],
  ) {
    const tops: number[] = [];
    let y = 0;
    for (const z of zones) {
      tops.push(y);
      y += z.height;
    }
    this.tops = tops;
    this.bottomU = y;
    this.maxM = zones[zones.length - 1].bottom;
  }

  zoneIndexAtUnits(y: number): number {
    for (let i = this.zones.length - 1; i >= 0; i--) if (y >= this.tops[i]) return i;
    return 0;
  }

  zoneIndexAtMetres(m: number): number {
    for (let i = this.zones.length - 1; i >= 0; i--) if (m >= this.zones[i].top) return i;
    return 0;
  }

  unitsToMetres(y: number): number {
    if (y <= 0) return 0;
    const i = this.zoneIndexAtUnits(y);
    const z = this.zones[i];
    return z.top + Math.min(1, (y - this.tops[i]) / z.height) * (z.bottom - z.top);
  }

  metresToUnits(m: number): number {
    if (m <= 0) return 0;
    const i = this.zoneIndexAtMetres(m);
    const z = this.zones[i];
    return this.tops[i] + Math.min(1, (m - z.top) / (z.bottom - z.top)) * z.height;
  }
}

export const OCEAN = new World('ocean', ZONES);

/** Friendly depth text: "85 m", "1,250 m". */
export function formatDepth(m: number): string {
  return `${Math.round(m).toLocaleString('en-GB')} m`;
}

/** Zone name inside a sentence: "the Kelp Forest", "the Deep Trench". */
export const inZone = (z: ZoneDef): string => `the ${z.name.replace(/^The /, '')}`;
