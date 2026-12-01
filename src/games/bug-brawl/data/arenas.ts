/**
 * Battle arenas, inspired by real places insects live. The floor is 20 units wide and 6 deep.
 * Props are optional fun: mushrooms bounce you up (dodging everything), flowers puff healing
 * pollen when hit, leaves get knocked around, logs and stones block shots, vines are sticky.
 */

export type PropType = 'mushroom' | 'flower' | 'leaf' | 'log' | 'stone' | 'vine' | 'glowshroom' | 'puddle';

export interface PropDef {
  type: PropType;
  x: number;
  y: number;
  /** Colour variation. */
  hue?: number;
  size?: number;
}

export interface ArenaDef {
  id: string;
  name: string;
  tier: number;
  tagline: string;
  /** Sky / backdrop gradient, top to bottom. */
  sky: [string, string, string];
  /** Ground colours: far, near, and specks. */
  ground: [string, string, string];
  /** Main backdrop plant colours. */
  plants: [string, string, string];
  /** Light tint over everything (time of day). */
  light: string;
  /** Floating particles in the air. */
  motes: 'pollen' | 'dust' | 'spores' | 'fireflies' | 'drips';
  props: PropDef[];
  music: { root: number; scale: 'major' | 'mixolydian' | 'dorian' | 'minor' | 'pentatonic'; tempo: number };
}

export const ARENA_W = 20;
export const ARENA_D = 6;

export const ARENAS: ArenaDef[] = [
  {
    id: 'garden',
    name: 'Backyard Garden',
    tier: 1,
    tagline: 'Grass, daisies and a few pebbles. Where every champion starts!',
    sky: ['#8FD8FF', '#C9F0FF', '#EFFBE0'],
    ground: ['#7CC45A', '#5FAE40', '#A8DC7A'],
    plants: ['#4FA83A', '#6CC24A', '#FFFFFF'],
    light: 'rgba(255,250,220,0.0)',
    motes: 'pollen',
    props: [
      { type: 'leaf', x: 6.5, y: 1.4, hue: 100 },
      { type: 'stone', x: 14.5, y: 1.2 },
      { type: 'flower', x: 10, y: 0.6, hue: 50 },
      { type: 'leaf', x: 13, y: 4.9, hue: 80 },
    ],
    music: { root: 67, scale: 'major', tempo: 128 },
  },
  {
    id: 'forest',
    name: 'Forest Floor',
    tier: 2,
    tagline: 'Fallen logs, toadstools and crunchy leaf litter under tall trees.',
    sky: ['#2E5A3A', '#5A8A4A', '#A8C47A'],
    ground: ['#8A6A3E', '#6E5230', '#B8925A'],
    plants: ['#3A6A2E', '#5A3A22', '#E8C080'],
    light: 'rgba(255,220,150,0.08)',
    motes: 'dust',
    props: [
      { type: 'mushroom', x: 4.5, y: 4.4, hue: 0 },
      { type: 'log', x: 10, y: 0.9 },
      { type: 'leaf', x: 15.5, y: 4.6, hue: 30 },
      { type: 'mushroom', x: 16, y: 1.3, hue: 20 },
    ],
    music: { root: 62, scale: 'dorian', tempo: 122 },
  },
  {
    id: 'meadow',
    name: 'Flower Meadow',
    tier: 4,
    tagline: 'Tall flowers, buzzing wings and pollen everywhere. Watch the sky!',
    sky: ['#6EC8FF', '#B8E8FF', '#FFF2C8'],
    ground: ['#9AD06A', '#7ABF4E', '#E8F2A0'],
    plants: ['#5AAE3E', '#FF7AB0', '#FFD84A'],
    light: 'rgba(255,240,200,0.06)',
    motes: 'pollen',
    props: [
      { type: 'flower', x: 4.5, y: 1.0, hue: 330 },
      { type: 'flower', x: 15.5, y: 4.8, hue: 45 },
      { type: 'flower', x: 11, y: 0.5, hue: 270 },
      { type: 'stone', x: 7.5, y: 5.0 },
    ],
    music: { root: 65, scale: 'mixolydian', tempo: 134 },
  },
  {
    id: 'jungle',
    name: 'Jungle Clearing',
    tier: 5,
    tagline: 'Giant leaves, twisting vines and sticky ground. Only elite bugs fight here.',
    sky: ['#1E6A4A', '#3A9A5A', '#9AD87A'],
    ground: ['#5A7A2E', '#45631F', '#8AB04A'],
    plants: ['#1E7A3A', '#2EA84A', '#E8F04A'],
    light: 'rgba(200,255,200,0.05)',
    motes: 'drips',
    props: [
      { type: 'vine', x: 6, y: 3.2 },
      { type: 'vine', x: 14, y: 2.6 },
      { type: 'mushroom', x: 10, y: 5.1, hue: 280 },
      { type: 'log', x: 3.5, y: 0.8 },
      { type: 'leaf', x: 17, y: 4.2, hue: 120 },
    ],
    music: { root: 60, scale: 'pentatonic', tempo: 138 },
  },
  {
    id: 'hollow',
    name: 'Ancient Hollow',
    tier: 6,
    tagline: 'Huge old roots, dark soil and glowing mushrooms. Home of the champions.',
    sky: ['#1A1830', '#2E2A4A', '#4A3A5A'],
    ground: ['#3A2E2A', '#2A201E', '#5A4A3E'],
    plants: ['#2A3A2A', '#5A4030', '#8AF0FF'],
    light: 'rgba(120,200,255,0.05)',
    motes: 'fireflies',
    props: [
      { type: 'glowshroom', x: 4, y: 1.2, hue: 190 },
      { type: 'glowshroom', x: 16.5, y: 4.6, hue: 280 },
      { type: 'stone', x: 10, y: 0.7 },
      { type: 'glowshroom', x: 9, y: 5.2, hue: 140 },
    ],
    music: { root: 57, scale: 'minor', tempo: 126 },
  },
];

export const ARENA_BY_ID = new Map(ARENAS.map((a) => [a.id, a]));
export const arenaById = (id: string) => ARENA_BY_ID.get(id) ?? ARENAS[0];
