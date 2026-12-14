import type { Bag, FoodId } from './resources';

export type ElementId = 'fire' | 'water' | 'earth' | 'nature' | 'air' | 'ice' | 'lightning' | 'light' | 'shadow' | 'ancient';
export type HabitatType = 'fire' | 'water' | 'earth' | 'nature' | 'air' | 'ice' | 'lightning' | 'mystic';
export type ParticleKind = 'ember' | 'bubble' | 'pebble' | 'leaf' | 'feather' | 'snow' | 'spark' | 'glow' | 'star' | 'rune';

export interface ElementDef {
  id: ElementId;
  name: string;
  habitat: HabitatType;
  /** main, light, dark, glow */
  colors: { main: string; light: string; dark: string; glow: string };
  particle: ParticleKind;
  favourites: FoodId[];
  /** What a dragon of this element makes per minute in a habitat (baby, before bonuses). */
  produces: Bag;
  /** Shown in the dragon book and when a dragon helps restore something. */
  ability: string;
  special: string;
}

export const ELEMENTS: readonly ElementDef[] = [
  {
    id: 'fire',
    name: 'Fire',
    habitat: 'fire',
    colors: { main: '#F2552C', light: '#FFB13D', dark: '#9E2316', glow: '#FFD36B' },
    particle: 'ember',
    favourites: ['sunfruit', 'emberfig'],
    produces: { gold: 6, wood: 0.5, embers: 0.8 },
    ability: 'Burns away thorny vines and warms frozen things.',
    special: 'puffs a tiny, friendly flame',
  },
  {
    id: 'water',
    name: 'Water',
    habitat: 'water',
    colors: { main: '#2E9BE6', light: '#7FE0F2', dark: '#1A5C9E', glow: '#B8F4FF' },
    particle: 'bubble',
    favourites: ['dragonberry', 'moonberry'],
    produces: { dragonberry: 1.2, gold: 2 },
    ability: 'Cools lava and fills empty pools.',
    special: 'blows a stream of bubbles',
  },
  {
    id: 'earth',
    name: 'Earth',
    habitat: 'earth',
    colors: { main: '#A87A4A', light: '#D9B47A', dark: '#5E4127', glow: '#F2D38C' },
    particle: 'pebble',
    favourites: ['crystalapple', 'dragonberry'],
    produces: { stone: 4, gold: 1 },
    ability: 'Lifts heavy boulders and gathers stone.',
    special: 'juggles little pebbles',
  },
  {
    id: 'nature',
    name: 'Nature',
    habitat: 'nature',
    colors: { main: '#4FB648', light: '#A6E36A', dark: '#2A6E2E', glow: '#DFFF9C' },
    particle: 'leaf',
    favourites: ['sweetflower', 'dragonberry'],
    produces: { wood: 4, gold: 1 },
    ability: 'Grows plants and moves fallen logs.',
    special: 'makes flowers pop up',
  },
  {
    id: 'air',
    name: 'Air',
    habitat: 'air',
    colors: { main: '#8FD3F5', light: '#E6F7FF', dark: '#4C93C4', glow: '#FFFFFF' },
    particle: 'feather',
    favourites: ['dragonberry', 'sunfruit', 'cloudberry'],
    produces: { gold: 4, wood: 1.5, wind: 0.9 },
    ability: 'Blows away fog and spins windmills.',
    special: 'spins up a little whirlwind',
  },
  {
    id: 'ice',
    name: 'Ice',
    habitat: 'ice',
    colors: { main: '#8FD8F2', light: '#E9FBFF', dark: '#4A8FC2', glow: '#D6F7FF' },
    particle: 'snow',
    favourites: ['frostmelon', 'crystalapple'],
    produces: { frost: 1, crystals: 0.4, gold: 1 },
    ability: 'Freezes rivers into bridges.',
    special: 'sprinkles snowflakes',
  },
  {
    id: 'lightning',
    name: 'Lightning',
    habitat: 'lightning',
    colors: { main: '#FFD62E', light: '#FFF4A3', dark: '#7A4CD9', glow: '#FFF7B0' },
    particle: 'spark',
    favourites: ['sunfruit', 'goldenfruit'],
    produces: { crystals: 0.7, gold: 2, wind: 0.5 },
    ability: 'Powers old machines and lights crystal lamps.',
    special: 'crackles with harmless sparks',
  },
  {
    id: 'light',
    name: 'Light',
    habitat: 'mystic',
    colors: { main: '#FFE89A', light: '#FFFBEA', dark: '#E0A93A', glow: '#FFFFFF' },
    particle: 'glow',
    favourites: ['goldenfruit', 'sunfruit'],
    produces: { gold: 5, crystals: 0.3 },
    ability: 'Lights up dark caves.',
    special: 'glows like a little sun',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    habitat: 'mystic',
    colors: { main: '#5B3FA8', light: '#9C85F0', dark: '#2A1C5C', glow: '#C7A6FF' },
    particle: 'star',
    favourites: ['moonberry', 'goldenfruit'],
    produces: { crystals: 0.8, gold: 1 },
    ability: 'Finds secret paths in the dark.',
    special: 'twinkles with tiny stars',
  },
  {
    id: 'ancient',
    name: 'Ancient',
    habitat: 'mystic',
    colors: { main: '#3FC7B4', light: '#B8FFF0', dark: '#1D6E73', glow: '#FFE7A3' },
    particle: 'rune',
    favourites: ['goldenfruit', 'crystalapple'],
    produces: { gold: 4, crystals: 0.8, stone: 1 },
    ability: 'Wakes up ancient magic.',
    special: 'draws glowing runes in the air',
  },
];

export const ELEMENT_BY_ID = new Map(ELEMENTS.map((e) => [e.id, e]));
export const elementOf = (id: ElementId): ElementDef => ELEMENT_BY_ID.get(id)!;

export interface HabitatDef {
  type: HabitatType;
  name: string;
  /** Which dragon elements can live here. */
  elements: ElementId[];
  text: string;
}

export const HABITATS: readonly HabitatDef[] = [
  { type: 'fire', name: 'Fire Habitat', elements: ['fire'], text: 'Warm volcanic rocks with glowing ground.' },
  { type: 'water', name: 'Water Habitat', elements: ['water'], text: 'A sparkling pool with a little waterfall.' },
  { type: 'earth', name: 'Earth Habitat', elements: ['earth'], text: 'Rocks, crystals and cosy caves.' },
  { type: 'nature', name: 'Nature Habitat', elements: ['nature'], text: 'Flowers, vines, mushrooms and giant leaves.' },
  { type: 'air', name: 'Air Habitat', elements: ['air'], text: 'Floating platforms, clouds and a windmill.' },
  { type: 'ice', name: 'Ice Habitat', elements: ['ice'], text: 'Snow, frozen pools and ice crystals.' },
  { type: 'lightning', name: 'Storm Habitat', elements: ['lightning'], text: 'Glowing storm crystals that crackle.' },
  { type: 'mystic', name: 'Mystic Habitat', elements: ['light', 'shadow', 'ancient'], text: 'Ancient stones and glowing plants for Light, Shadow and Ancient dragons.' },
];

export const HABITAT_BY_TYPE = new Map(HABITATS.map((h) => [h.type, h]));
export const habitatFor = (el: ElementId): HabitatType => elementOf(el).habitat;
