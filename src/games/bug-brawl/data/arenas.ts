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
  {
    id: 'pond',
    name: 'Lily Pond',
    tier: 7,
    tagline: 'One giant lily pad in the middle of a sparkling pond. Watch out for waves!',
    sky: ['#7FD0F5', '#C2ECFA', '#F2FBE4'],
    ground: ['#74C257', '#4C9E46', '#A9E07E'],
    plants: ['#4C9E46', '#FF9CC8', '#FFFFFF'],
    light: 'rgba(255,250,220,0.0)',
    motes: 'pollen',
    props: [
      { type: 'flower', x: 7, y: 0.8, hue: 330 },
      { type: 'stone', x: 14, y: 1 },
      { type: 'flower', x: 16.5, y: 4.9, hue: 300 },
      { type: 'leaf', x: 4.5, y: 4.8, hue: 110 },
    ],
    music: { root: 65, scale: 'major', tempo: 126 },
  },
  {
    id: 'dunes',
    name: 'Sunny Dunes',
    tier: 8,
    tagline: 'Warm golden sand at sunset. Mind the slippery bits!',
    sky: ['#FF9E7A', '#FFC58A', '#FFE7B0'],
    ground: ['#F7C67C', '#E8A65C', '#FFE2A8'],
    plants: ['#B5713E', '#58A860', '#FF6FA4'],
    light: 'rgba(255,250,220,0.0)',
    motes: 'dust',
    props: [
      { type: 'stone', x: 7, y: 0.8 },
      { type: 'flower', x: 14, y: 1, hue: 340 },
      { type: 'stone', x: 16, y: 5 },
      { type: 'flower', x: 4, y: 4.9, hue: 20 },
    ],
    music: { root: 62, scale: 'pentatonic', tempo: 130 },
  },
  {
    id: 'moon',
    name: 'Moonlit Garden',
    tier: 9,
    tagline: 'The backyard where it all began, after bedtime. Everything glows!',
    sky: ['#141A4A', '#31417F', '#7A7FC0'],
    ground: ['#3C6E78', '#2A5264', '#6FB0A0'],
    plants: ['#2E5A6A', '#CFC4FF', '#FFFFFF'],
    light: 'rgba(255,250,220,0.0)',
    motes: 'fireflies',
    props: [
      { type: 'glowshroom', x: 7, y: 0.8, hue: 190 },
      { type: 'flower', x: 14, y: 1, hue: 265 },
      { type: 'glowshroom', x: 16.5, y: 4.8, hue: 280 },
      { type: 'mushroom', x: 4.2, y: 4.8, hue: 250 },
    ],
    music: { root: 60, scale: 'minor', tempo: 118 },
  },
];

/** Beanstalk Climb: every leaf looks the same, but the sky changes as you get higher. */
const STALK: ArenaDef = {
  id: 'beanstalk',
  name: 'The Beanstalk',
  tier: 1,
  tagline: 'One leaf at a time, all the way up to the stars.',
  sky: ['#5FB4F0', '#A8DCFA', '#E4F8E0'],
  ground: ['#8FD662', '#58AE45', '#C4F09A'],
  plants: ['#3E8A3A', '#8FD672', '#FFFFFF'],
  light: 'rgba(255,250,220,0.0)',
  motes: 'pollen',
  props: [],
  music: { root: 69, scale: 'major', tempo: 136 },
};
const STALK_SKIES: ArenaDef[] = [
  STALK,
  { ...STALK, sky: ['#3E9AEC', '#8CCBFA', '#F2FBFF'] },
  { ...STALK, sky: ['#6A5AC8', '#FF9E8A', '#FFE3A0'], ground: ['#A8C85A', '#6E9A44', '#E8E89A'], motes: 'dust' },
  { ...STALK, sky: ['#0E1238', '#2A2E72', '#6A6AC0'], ground: ['#4A8A6A', '#2E6258', '#8AD0A8'], motes: 'fireflies' },
];
/** The scenery at a leaf (1 = the first). A new sky every eight leaves. */
export const climbArena = (leaf: number): ArenaDef => STALK_SKIES[Math.min(STALK_SKIES.length - 1, Math.floor((leaf - 1) / 8))];

export const ARENA_BY_ID = new Map([...ARENAS, STALK].map((a) => [a.id, a]));
export const arenaById = (id: string) => ARENA_BY_ID.get(id) ?? ARENAS[0];
