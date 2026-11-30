import type { Rarity } from './rarity';
import type { ZoneId } from './zones';

/**
 * Every species in the game, as data. The engine, spawner, renderer and collection book
 * all read from this list, so adding a fish is just adding an entry here.
 *
 * `art` describes how the fish is drawn (see render/fishArt.ts). Generic fish (`form: 'fish'`)
 * are built from a body shape, tail, fins, pattern and extras; special forms (seahorse, ray,
 * eel, jelly...) have their own drawing code.
 */

export type Behaviour =
  /** Steady swim with a gentle bob. */
  | 'cruise'
  /** Travels in a little group. */
  | 'school'
  /** Quick bursts then glides. */
  | 'dart'
  /** Slow, bobbing up and down (seahorses). */
  | 'bob'
  /** Wide, slow, wavy glide (rays, turtles). */
  | 'glide'
  /** Snake-like swim. */
  | 'wiggle'
  /** Pulses up and drifts down (jellies). */
  | 'pulse'
  /** Squirts forward in jets. */
  | 'jet'
  /** Barely moves. */
  | 'drift';

export type Form =
  | 'fish'
  | 'seahorse'
  | 'ray'
  | 'eel'
  | 'jelly'
  | 'squid'
  | 'octopus'
  | 'turtle'
  | 'puffer'
  | 'seadragon'
  | 'mola'
  | 'whale'
  | 'kraken';

export type BodyShape = 'oval' | 'round' | 'slim' | 'disc' | 'tall' | 'torpedo' | 'box' | 'diamond' | 'blob' | 'tadpole' | 'arrow';
export type TailShape = 'fan' | 'fork' | 'round' | 'lyre' | 'pointy' | 'flowing' | 'crescent' | 'none';
export type DorsalShape = 'none' | 'small' | 'sail' | 'tall' | 'spiky' | 'frill' | 'long';
export type Pattern =
  | 'none'
  | 'bands'
  | 'stripes'
  | 'spots'
  | 'dots'
  | 'scales'
  | 'rainbow'
  | 'facets'
  | 'swirl'
  | 'eyespot'
  | 'speckle'
  | 'zigzag'
  | 'mask';
export type Extra =
  | 'lure'
  | 'fangs'
  | 'whiskers'
  | 'crown'
  | 'beak'
  | 'glowDots'
  | 'bigLips'
  | 'horn'
  | 'spines'
  | 'barbel'
  | 'tubeEyes'
  | 'glassHead'
  | 'cheeks'
  | 'bigMouth'
  | 'antenna'
  | 'crest'
  | 'frills'
  | 'leafy';

export interface FishArt {
  form: Form;
  /** Generic fish only. */
  body?: BodyShape;
  /** Height multiplier for the body (1 = shape default). */
  h?: number;
  tail?: TailShape;
  dorsal?: DorsalShape;
  pattern?: Pattern;
  extras?: readonly Extra[];
  eye?: 'cute' | 'big' | 'sleepy' | 'glow' | 'tiny';
  /** body, belly, fins, pattern/accent. */
  colors: { body: string; belly: string; fin: string; accent: string };
  /** Bioluminescent colour: these fish shine through the dark. */
  glow?: string;
  /** See-through body. */
  translucent?: boolean;
  /** Free-form variant for special forms (e.g. eel heads). */
  variant?: string;
}

export interface FishDef {
  id: string;
  name: string;
  rarity: Rarity;
  zone: ZoneId;
  /** Metres where it swims. */
  min: number;
  max: number;
  /** Base Shell Coin value. */
  value: number;
  /** 1 small · 2 medium · 3 large · 4 huge. Bigger fish need a stronger rod. */
  size: 1 | 2 | 3 | 4;
  /** Body length in world units. */
  length: number;
  /** Swim speed in world units per second. */
  speed: number;
  behaviour: Behaviour;
  /** Group size for schooling fish. */
  school?: readonly [number, number];
  /** Swims away from the hook a little: you have to sneak up on it. */
  shy?: boolean;
  /** Fun fact for the fish book. */
  fact: string;
  art: FishArt;
}

export const FISH: readonly FishDef[] = [
  // ---------------------------------------------------------------- Sunny Shallows
  {
    id: 'sunny-sardine',
    name: 'Sunny Sardine',
    rarity: 'common',
    zone: 'shallows',
    min: 0,
    max: 100,
    value: 5,
    size: 1,
    length: 0.8,
    speed: 2.2,
    behaviour: 'school',
    school: [3, 5],
    fact: 'Sardines swim in big shiny groups so they all look like one giant fish!',
    art: { form: 'fish', body: 'torpedo', tail: 'fork', dorsal: 'small', pattern: 'stripes', eye: 'cute', colors: { body: '#7FB8E6', belly: '#EAF6FF', fin: '#A9D3F5', accent: '#4E87C2' } },
  },
  {
    id: 'clownfish',
    name: 'Clownfish',
    rarity: 'common',
    zone: 'shallows',
    min: 4,
    max: 95,
    value: 6,
    size: 1,
    length: 0.95,
    speed: 1.4,
    behaviour: 'cruise',
    fact: 'Clownfish live safely inside wiggly sea anemones.',
    art: { form: 'fish', body: 'oval', tail: 'round', dorsal: 'frill', pattern: 'bands', eye: 'cute', extras: ['cheeks'], colors: { body: '#FF7A1A', belly: '#FFA552', fin: '#FF8E2E', accent: '#FFFFFF' } },
  },
  {
    id: 'blue-tang',
    name: 'Blue Tang',
    rarity: 'common',
    zone: 'shallows',
    min: 10,
    max: 120,
    value: 8,
    size: 1,
    length: 1.15,
    speed: 1.7,
    behaviour: 'cruise',
    fact: 'Blue tangs have a bright yellow tail like a little flag.',
    art: { form: 'fish', body: 'oval', h: 1.1, tail: 'crescent', dorsal: 'long', pattern: 'mask', eye: 'big', colors: { body: '#2A6BFF', belly: '#5C93FF', fin: '#FFD43B', accent: '#14256B' } },
  },
  {
    id: 'butterflyfish',
    name: 'Butterflyfish',
    rarity: 'common',
    zone: 'shallows',
    min: 15,
    max: 130,
    value: 9,
    size: 1,
    length: 1,
    speed: 1.3,
    behaviour: 'cruise',
    fact: 'The spot near its tail looks like an eye, to trick hungry fish.',
    art: { form: 'fish', body: 'disc', tail: 'fan', dorsal: 'sail', pattern: 'eyespot', eye: 'cute', colors: { body: '#FFE14D', belly: '#FFF6B8', fin: '#FFC21A', accent: '#2B2B3F' } },
  },
  {
    id: 'pufferfish',
    name: 'Pufferfish',
    rarity: 'uncommon',
    zone: 'shallows',
    min: 20,
    max: 140,
    value: 18,
    size: 1,
    length: 1,
    speed: 0.9,
    behaviour: 'drift',
    fact: 'When surprised, a pufferfish gulps water and blows up like a ball!',
    art: { form: 'puffer', eye: 'big', pattern: 'spots', colors: { body: '#F2D16B', belly: '#FFF4C9', fin: '#E0B84A', accent: '#8A6A2A' } },
  },
  {
    id: 'angelfish',
    name: 'Angelfish',
    rarity: 'uncommon',
    zone: 'shallows',
    min: 30,
    max: 150,
    value: 22,
    size: 1,
    length: 1.2,
    speed: 1.1,
    behaviour: 'cruise',
    fact: 'Angelfish have long trailing fins that float like ribbons.',
    art: { form: 'fish', body: 'tall', tail: 'lyre', dorsal: 'tall', pattern: 'bands', eye: 'cute', colors: { body: '#B48CFF', belly: '#E6D7FF', fin: '#FFC93C', accent: '#6A3FD0' } },
  },
  {
    id: 'seahorse',
    name: 'Seahorse',
    rarity: 'rare',
    zone: 'shallows',
    min: 40,
    max: 140,
    value: 45,
    size: 1,
    length: 1.1,
    speed: 0.45,
    behaviour: 'bob',
    fact: 'Seahorse dads carry the babies in a special pouch!',
    art: { form: 'seahorse', eye: 'cute', colors: { body: '#FF9F45', belly: '#FFD29A', fin: '#FFE7A6', accent: '#E06A1F' } },
  },
  {
    id: 'lionfish',
    name: 'Lionfish',
    rarity: 'rare',
    zone: 'shallows',
    min: 50,
    max: 160,
    value: 55,
    size: 1,
    length: 1.3,
    speed: 0.8,
    behaviour: 'drift',
    fact: 'Lionfish fan out their stripy fins like a lion’s mane.',
    art: { form: 'fish', body: 'oval', tail: 'fan', dorsal: 'spiky', pattern: 'bands', eye: 'big', extras: ['spines'], colors: { body: '#E8553B', belly: '#FFD8C9', fin: '#FFB49E', accent: '#FFF1E8' } },
  },
  {
    id: 'golden-guppy',
    name: 'Golden Guppy',
    rarity: 'epic',
    zone: 'shallows',
    min: 60,
    max: 110,
    value: 120,
    size: 1,
    length: 0.95,
    speed: 1.6,
    behaviour: 'dart',
    shy: true,
    fact: 'A shimmering guppy with a tail like a golden veil. Hardly anyone has seen one!',
    art: { form: 'fish', body: 'tadpole', tail: 'flowing', dorsal: 'sail', pattern: 'scales', eye: 'big', colors: { body: '#FFC83A', belly: '#FFF0A8', fin: '#FF9A1F', accent: '#FFF7D6' } },
  },

  // ---------------------------------------------------------------- Coral Kingdom
  {
    id: 'parrotfish',
    name: 'Parrotfish',
    rarity: 'common',
    zone: 'coral',
    min: 90,
    max: 310,
    value: 14,
    size: 1,
    length: 1.4,
    speed: 1.3,
    behaviour: 'cruise',
    fact: 'Parrotfish have beaky teeth and munch on coral. They make sand!',
    art: { form: 'fish', body: 'oval', tail: 'crescent', dorsal: 'long', pattern: 'scales', eye: 'cute', extras: ['beak'], colors: { body: '#2FD0A8', belly: '#9FF0D9', fin: '#FF7AC6', accent: '#1A9E7E' } },
  },
  {
    id: 'rainbow-wrasse',
    name: 'Rainbow Wrasse',
    rarity: 'common',
    zone: 'coral',
    min: 100,
    max: 320,
    value: 13,
    size: 1,
    length: 1.2,
    speed: 2,
    behaviour: 'school',
    school: [2, 4],
    fact: 'Wrasses are the reef’s cleaners: they nibble bits off bigger fish.',
    art: { form: 'fish', body: 'slim', tail: 'round', dorsal: 'long', pattern: 'rainbow', eye: 'cute', colors: { body: '#4FC3FF', belly: '#FFE27A', fin: '#FF6FA8', accent: '#7A5CFF' } },
  },
  {
    id: 'boxfish',
    name: 'Spotty Boxfish',
    rarity: 'uncommon',
    zone: 'coral',
    min: 110,
    max: 300,
    value: 28,
    size: 1,
    length: 0.95,
    speed: 0.8,
    behaviour: 'drift',
    fact: 'Boxfish have a hard, square body like a little treasure box.',
    art: { form: 'fish', body: 'box', tail: 'round', dorsal: 'none', pattern: 'dots', eye: 'big', extras: ['bigLips'], colors: { body: '#FFD21F', belly: '#FFEA85', fin: '#FFB81F', accent: '#2A2A40' } },
  },
  {
    id: 'triggerfish',
    name: 'Polka Triggerfish',
    rarity: 'uncommon',
    zone: 'coral',
    min: 130,
    max: 320,
    value: 30,
    size: 1,
    length: 1.3,
    speed: 1.2,
    behaviour: 'cruise',
    fact: 'Triggerfish can lock their back spine up to wedge into rocks.',
    art: { form: 'fish', body: 'diamond', tail: 'fan', dorsal: 'spiky', pattern: 'spots', eye: 'cute', extras: ['bigLips'], colors: { body: '#283A66', belly: '#FFFFFF', fin: '#3D5799', accent: '#FFE04D' } },
  },
  {
    id: 'stingray',
    name: 'Stingray',
    rarity: 'uncommon',
    zone: 'coral',
    min: 140,
    max: 330,
    value: 34,
    size: 2,
    length: 1.9,
    speed: 0.9,
    behaviour: 'glide',
    fact: 'Stingrays flap their flat wing-fins to fly through the water.',
    art: { form: 'ray', pattern: 'spots', eye: 'cute', colors: { body: '#7E8FA8', belly: '#E9EEF5', fin: '#93A3BA', accent: '#4E5E77' } },
  },
  {
    id: 'moray-eel',
    name: 'Moray Eel',
    rarity: 'rare',
    zone: 'coral',
    min: 160,
    max: 340,
    value: 70,
    size: 2,
    length: 2.4,
    speed: 0.9,
    behaviour: 'wiggle',
    fact: 'Morays open and close their mouths to breathe. They aren’t grumpy, honest!',
    art: { form: 'eel', variant: 'moray', pattern: 'speckle', eye: 'cute', colors: { body: '#5BB23A', belly: '#C8EA8A', fin: '#7BC94F', accent: '#2F6E1C' } },
  },
  {
    id: 'sea-turtle',
    name: 'Sea Turtle',
    rarity: 'rare',
    zone: 'coral',
    min: 150,
    max: 320,
    value: 90,
    size: 3,
    length: 1.9,
    speed: 0.75,
    behaviour: 'glide',
    fact: 'Sea turtles can live for over 80 years and swim all around the world.',
    art: { form: 'turtle', eye: 'cute', colors: { body: '#7CC46B', belly: '#E8E0A6', fin: '#8ED67D', accent: '#5A7A2E' } },
  },
  {
    id: 'sunset-mandarin',
    name: 'Sunset Mandarin',
    rarity: 'epic',
    zone: 'coral',
    min: 180,
    max: 300,
    value: 190,
    size: 1,
    length: 0.9,
    speed: 0.9,
    behaviour: 'dart',
    shy: true,
    fact: 'Covered in swirly sunset colours, it only comes out when the reef is calm.',
    art: { form: 'fish', body: 'blob', tail: 'round', dorsal: 'sail', pattern: 'swirl', eye: 'big', colors: { body: '#FF6A2B', belly: '#FFB26B', fin: '#3FB6FF', accent: '#2E64FF' } },
  },

  // ---------------------------------------------------------------- Kelp Forest
  {
    id: 'kelp-bass',
    name: 'Kelp Bass',
    rarity: 'common',
    zone: 'kelp',
    min: 290,
    max: 620,
    value: 24,
    size: 1,
    length: 1.5,
    speed: 1.4,
    behaviour: 'cruise',
    fact: 'Kelp bass hide among the tall kelp and pounce on snacks.',
    art: { form: 'fish', body: 'oval', tail: 'fan', dorsal: 'spiky', pattern: 'speckle', eye: 'cute', colors: { body: '#7D8F4A', belly: '#D9DDA8', fin: '#9AAA5E', accent: '#4E5A25' } },
  },
  {
    id: 'garibaldi',
    name: 'Garibaldi',
    rarity: 'common',
    zone: 'kelp',
    min: 300,
    max: 600,
    value: 22,
    size: 1,
    length: 1.05,
    speed: 1.2,
    behaviour: 'cruise',
    fact: 'This bright orange fish guards its little garden of seaweed.',
    art: { form: 'fish', body: 'round', tail: 'crescent', dorsal: 'long', pattern: 'none', eye: 'sleepy', extras: ['cheeks'], colors: { body: '#FF8A1F', belly: '#FFB45C', fin: '#FF7410', accent: '#C55100' } },
  },
  {
    id: 'barracuda',
    name: 'Barracuda',
    rarity: 'uncommon',
    zone: 'kelp',
    min: 320,
    max: 640,
    value: 50,
    size: 2,
    length: 2.2,
    speed: 2.2,
    behaviour: 'dart',
    fact: 'Barracudas are super speedy and shine like silver arrows.',
    art: { form: 'fish', body: 'arrow', tail: 'fork', dorsal: 'small', pattern: 'zigzag', eye: 'cute', extras: ['fangs'], colors: { body: '#A9BBC9', belly: '#F2F7FB', fin: '#7C93A6', accent: '#56697A' } },
  },
  {
    id: 'whiskered-rockfish',
    name: 'Whiskered Rockfish',
    rarity: 'uncommon',
    zone: 'kelp',
    min: 330,
    max: 620,
    value: 46,
    size: 1,
    length: 1.3,
    speed: 0.9,
    behaviour: 'drift',
    fact: 'It sits so still on rocks that you’d think it was a rock too.',
    art: { form: 'fish', body: 'blob', tail: 'fan', dorsal: 'spiky', pattern: 'speckle', eye: 'big', extras: ['whiskers'], colors: { body: '#D9463B', belly: '#FFB3A0', fin: '#F06A55', accent: '#8A1F1A' } },
  },
  {
    id: 'leafy-seadragon',
    name: 'Leafy Seadragon',
    rarity: 'rare',
    zone: 'kelp',
    min: 360,
    max: 600,
    value: 120,
    size: 1,
    length: 1.6,
    speed: 0.45,
    behaviour: 'bob',
    fact: 'Its leafy frills make it look exactly like floating seaweed.',
    art: { form: 'seadragon', eye: 'cute', colors: { body: '#E7B53D', belly: '#FFE08A', fin: '#7BC64A', accent: '#C9761F' } },
  },
  {
    id: 'giant-grouper',
    name: 'Giant Grouper',
    rarity: 'rare',
    zone: 'kelp',
    min: 380,
    max: 640,
    value: 140,
    size: 3,
    length: 2.6,
    speed: 0.7,
    behaviour: 'cruise',
    fact: 'Groupers can grow as big as a sofa and gulp food with a big WHOOMP!',
    art: { form: 'fish', body: 'round', h: 0.95, tail: 'round', dorsal: 'long', pattern: 'spots', eye: 'sleepy', extras: ['bigLips'], colors: { body: '#8A7A5A', belly: '#D8CDA8', fin: '#6F6347', accent: '#4E4430' } },
  },
  {
    id: 'ocean-sunfish',
    name: 'Ocean Sunfish',
    rarity: 'epic',
    zone: 'kelp',
    min: 400,
    max: 650,
    value: 300,
    size: 3,
    length: 2.4,
    speed: 0.5,
    behaviour: 'drift',
    fact: 'The sunfish is a giant, gentle, swimming head. It loves sunbathing!',
    art: { form: 'mola', eye: 'sleepy', colors: { body: '#B9C6D3', belly: '#EEF3F8', fin: '#9AAABA', accent: '#6E7F92' } },
  },
  {
    id: 'kelp-king',
    name: 'Kelp King',
    rarity: 'legendary',
    zone: 'kelp',
    min: 450,
    max: 600,
    value: 600,
    size: 2,
    length: 1.8,
    speed: 1,
    behaviour: 'cruise',
    shy: true,
    fact: 'The ruler of the kelp forest wears a golden crown and a cape of leaves.',
    art: { form: 'fish', body: 'oval', h: 1.05, tail: 'flowing', dorsal: 'frill', pattern: 'scales', eye: 'big', extras: ['crown', 'leafy'], colors: { body: '#2FA35A', belly: '#BDF2A2', fin: '#FFC93C', accent: '#FFE680' } },
  },

  // ---------------------------------------------------------------- Twilight Zone
  {
    id: 'lanternfish',
    name: 'Lanternfish',
    rarity: 'common',
    zone: 'twilight',
    min: 580,
    max: 1250,
    value: 45,
    size: 1,
    length: 0.85,
    speed: 1.8,
    behaviour: 'school',
    school: [3, 5],
    fact: 'Lanternfish have tiny lights along their tummies, like a string of fairy lights.',
    art: { form: 'fish', body: 'torpedo', tail: 'fork', dorsal: 'small', pattern: 'none', eye: 'big', extras: ['glowDots'], glow: '#7FE7FF', colors: { body: '#4B5E86', belly: '#8FA3C8', fin: '#6176A0', accent: '#7FE7FF' } },
  },
  {
    id: 'hatchetfish',
    name: 'Hatchetfish',
    rarity: 'common',
    zone: 'twilight',
    min: 600,
    max: 1200,
    value: 50,
    size: 1,
    length: 0.8,
    speed: 1.1,
    behaviour: 'cruise',
    fact: 'Shaped like a little silver axe, with big eyes that look upwards.',
    art: { form: 'fish', body: 'tall', h: 1.15, tail: 'fork', dorsal: 'small', pattern: 'none', eye: 'big', extras: ['tubeEyes', 'glowDots'], glow: '#9DD8FF', colors: { body: '#BFD3E6', belly: '#EAF3FB', fin: '#9FB7CC', accent: '#9DD8FF' } },
  },
  {
    id: 'moon-jelly',
    name: 'Moon Jelly',
    rarity: 'uncommon',
    zone: 'twilight',
    min: 620,
    max: 1250,
    value: 90,
    size: 1,
    length: 1.2,
    speed: 0.5,
    behaviour: 'pulse',
    fact: 'Moon jellies glow softly and have no brain at all. They just float and pulse!',
    art: { form: 'jelly', glow: '#B8A8FF', translucent: true, colors: { body: '#C9BEFF', belly: '#F0ECFF', fin: '#A894FF', accent: '#FFFFFF' } },
  },
  {
    id: 'viperfish',
    name: 'Viperfish',
    rarity: 'uncommon',
    zone: 'twilight',
    min: 650,
    max: 1250,
    value: 110,
    size: 1,
    length: 1.4,
    speed: 1.2,
    behaviour: 'dart',
    fact: 'Viperfish have teeth so long they don’t even fit inside their mouth!',
    art: { form: 'fish', body: 'slim', tail: 'pointy', dorsal: 'long', pattern: 'none', eye: 'glow', extras: ['fangs', 'glowDots'], glow: '#6CFFD8', colors: { body: '#2E5E6E', belly: '#5E8E9C', fin: '#3E7484', accent: '#6CFFD8' } },
  },
  {
    id: 'dragonfish',
    name: 'Dragonfish',
    rarity: 'rare',
    zone: 'twilight',
    min: 700,
    max: 1250,
    value: 220,
    size: 2,
    length: 2,
    speed: 1,
    behaviour: 'wiggle',
    shy: true,
    fact: 'A dark dragon with a glowing chin whisker that dangles like a lamp.',
    art: { form: 'fish', body: 'slim', h: 0.85, tail: 'pointy', dorsal: 'small', pattern: 'scales', eye: 'glow', extras: ['barbel', 'fangs'], glow: '#FF6BD6', colors: { body: '#2A2440', belly: '#463C66', fin: '#3A3158', accent: '#FF6BD6' } },
  },
  {
    id: 'barreleye',
    name: 'Barreleye',
    rarity: 'rare',
    zone: 'twilight',
    min: 750,
    max: 1200,
    value: 260,
    size: 1,
    length: 1.3,
    speed: 0.6,
    behaviour: 'drift',
    fact: 'Its head is see-through like a bubble, so it can look straight up!',
    art: { form: 'fish', body: 'torpedo', tail: 'fan', dorsal: 'small', pattern: 'none', eye: 'big', extras: ['glassHead'], glow: '#7DFFB0', colors: { body: '#5B6C7A', belly: '#9AA9B5', fin: '#7A8B99', accent: '#7DFFB0' } },
  },
  {
    id: 'comet-squid',
    name: 'Comet Squid',
    rarity: 'epic',
    zone: 'twilight',
    min: 800,
    max: 1250,
    value: 450,
    size: 2,
    length: 1.6,
    speed: 1.6,
    behaviour: 'jet',
    shy: true,
    fact: 'It zooms through the dark leaving a sparkly trail like a comet.',
    art: { form: 'squid', glow: '#7FE7FF', colors: { body: '#4FA8FF', belly: '#B5DEFF', fin: '#3C7FD6', accent: '#7FE7FF' } },
  },

  // ---------------------------------------------------------------- Midnight Zone
  {
    id: 'bristlemouth',
    name: 'Bristlemouth',
    rarity: 'common',
    zone: 'midnight',
    min: 1150,
    max: 3100,
    value: 90,
    size: 1,
    length: 0.9,
    speed: 1.6,
    behaviour: 'school',
    school: [3, 4],
    fact: 'There may be more bristlemouths than any other fish on Earth!',
    art: { form: 'fish', body: 'slim', tail: 'fork', dorsal: 'small', pattern: 'none', eye: 'tiny', extras: ['glowDots', 'bigMouth'], glow: '#5DA8FF', colors: { body: '#3B3F55', belly: '#5A5F7A', fin: '#4A4F69', accent: '#5DA8FF' } },
  },
  {
    id: 'anglerfish',
    name: 'Anglerfish',
    rarity: 'uncommon',
    zone: 'midnight',
    min: 1250,
    max: 3000,
    value: 180,
    size: 1,
    length: 1.3,
    speed: 0.6,
    behaviour: 'drift',
    fact: 'The anglerfish carries its own glowing lantern to find snacks in the dark.',
    art: { form: 'fish', body: 'blob', h: 1.05, tail: 'round', dorsal: 'none', pattern: 'speckle', eye: 'tiny', extras: ['lure', 'fangs', 'bigMouth'], glow: '#FFF07A', colors: { body: '#5A4A6E', belly: '#7D6C93', fin: '#4C3E60', accent: '#FFF07A' } },
  },
  {
    id: 'vampire-squid',
    name: 'Vampire Squid',
    rarity: 'rare',
    zone: 'midnight',
    min: 1300,
    max: 3000,
    value: 400,
    size: 2,
    length: 1.4,
    speed: 0.7,
    behaviour: 'pulse',
    fact: 'Not a real vampire! It wraps its cape around itself and glows blue.',
    art: { form: 'octopus', variant: 'cape', glow: '#5DA8FF', eye: 'big', colors: { body: '#B0303F', belly: '#D9606C', fin: '#8A2030', accent: '#5DA8FF' } },
  },
  {
    id: 'gulper-eel',
    name: 'Gulper Eel',
    rarity: 'rare',
    zone: 'midnight',
    min: 1400,
    max: 3100,
    value: 420,
    size: 3,
    length: 2.8,
    speed: 0.8,
    behaviour: 'wiggle',
    fact: 'Its mouth opens up like a giant umbrella to gulp its dinner.',
    art: { form: 'eel', variant: 'gulper', glow: '#FF6B8A', eye: 'tiny', colors: { body: '#262035', belly: '#3E3552', fin: '#322A45', accent: '#FF6B8A' } },
  },
  {
    id: 'dumbo-octopus',
    name: 'Dumbo Octopus',
    rarity: 'epic',
    zone: 'midnight',
    min: 1500,
    max: 3000,
    value: 700,
    size: 1,
    length: 1.2,
    speed: 0.6,
    behaviour: 'pulse',
    fact: 'It flaps two ear-shaped fins to fly through the deep, just like an elephant!',
    art: { form: 'octopus', variant: 'dumbo', eye: 'big', glow: '#FFB0D9', colors: { body: '#FF9EC7', belly: '#FFD3E6', fin: '#FF7FB4', accent: '#FFFFFF' } },
  },
  {
    id: 'ghost-shark',
    name: 'Ghost Shark',
    rarity: 'epic',
    zone: 'midnight',
    min: 1600,
    max: 3100,
    value: 800,
    size: 3,
    length: 2.4,
    speed: 0.9,
    behaviour: 'glide',
    shy: true,
    fact: 'A pale, smooth fish with huge wing fins and a long whippy tail.',
    art: { form: 'fish', body: 'tadpole', h: 0.9, tail: 'pointy', dorsal: 'sail', pattern: 'none', eye: 'glow', extras: ['antenna'], glow: '#CFE8FF', colors: { body: '#C9D6E6', belly: '#EEF4FB', fin: '#AFC0D6', accent: '#CFE8FF' } },
  },
  {
    id: 'oarfish',
    name: 'Royal Oarfish',
    rarity: 'legendary',
    zone: 'midnight',
    min: 1800,
    max: 3000,
    value: 1300,
    size: 4,
    length: 4.6,
    speed: 0.7,
    behaviour: 'wiggle',
    shy: true,
    fact: 'The longest bony fish in the sea, with a bright red crest like a crown.',
    art: { form: 'eel', variant: 'oarfish', glow: '#FF8A8A', eye: 'big', colors: { body: '#D7E2EE', belly: '#F4F8FC', fin: '#FF4F5E', accent: '#7FA8D6' } },
  },

  // ---------------------------------------------------------------- Crystal Abyss
  {
    id: 'glass-fish',
    name: 'Glass Fish',
    rarity: 'common',
    zone: 'crystal',
    min: 2900,
    max: 6100,
    value: 200,
    size: 1,
    length: 1,
    speed: 1.4,
    behaviour: 'school',
    school: [2, 4],
    fact: 'So see-through you can spot its tiny bones and heart!',
    art: { form: 'fish', body: 'oval', tail: 'fork', dorsal: 'sail', pattern: 'none', eye: 'big', translucent: true, glow: '#BFEFFF', colors: { body: '#BFEFFF', belly: '#EAFBFF', fin: '#9FE3FF', accent: '#FFFFFF' } },
  },
  {
    id: 'crystal-fish',
    name: 'Crystal Fish',
    rarity: 'uncommon',
    zone: 'crystal',
    min: 3000,
    max: 6000,
    value: 320,
    size: 1,
    length: 1.2,
    speed: 1.1,
    behaviour: 'cruise',
    fact: 'Its scales are shaped like gems and sparkle in every colour.',
    art: { form: 'fish', body: 'diamond', tail: 'crescent', dorsal: 'tall', pattern: 'facets', eye: 'big', glow: '#C38BFF', colors: { body: '#9C7BFF', belly: '#E3D8FF', fin: '#7FE7FF', accent: '#FFFFFF' } },
  },
  {
    id: 'glow-eel',
    name: 'Neon Glow Eel',
    rarity: 'rare',
    zone: 'crystal',
    min: 3200,
    max: 6100,
    value: 700,
    size: 2,
    length: 2.6,
    speed: 1,
    behaviour: 'wiggle',
    fact: 'Rings of neon light ripple down its body as it swims.',
    art: { form: 'eel', variant: 'neon', glow: '#5CFFE1', eye: 'glow', colors: { body: '#1E2B5A', belly: '#2E3F7A', fin: '#5CFFE1', accent: '#5CFFE1' } },
  },
  {
    id: 'prism-ray',
    name: 'Prism Ray',
    rarity: 'rare',
    zone: 'crystal',
    min: 3300,
    max: 6000,
    value: 650,
    size: 3,
    length: 2.4,
    speed: 0.9,
    behaviour: 'glide',
    fact: 'Light bends through its wings and makes little rainbows.',
    art: { form: 'ray', variant: 'prism', pattern: 'facets', glow: '#FF9BE6', eye: 'cute', translucent: true, colors: { body: '#C9A8FF', belly: '#F3EAFF', fin: '#FF9BE6', accent: '#7FE7FF' } },
  },
  {
    id: 'geode-puffer',
    name: 'Geode Puffer',
    rarity: 'epic',
    zone: 'crystal',
    min: 3500,
    max: 6000,
    value: 1100,
    size: 2,
    length: 1.4,
    speed: 0.6,
    behaviour: 'drift',
    shy: true,
    fact: 'A rocky little puffer with sparkling crystals growing on its back.',
    art: { form: 'puffer', variant: 'geode', pattern: 'facets', eye: 'big', glow: '#C38BFF', colors: { body: '#6E6280', belly: '#B9A9D0', fin: '#8A7AA0', accent: '#C38BFF' } },
  },
  {
    id: 'aurora-serpent',
    name: 'Aurora Serpent',
    rarity: 'legendary',
    zone: 'crystal',
    min: 3800,
    max: 6000,
    value: 2100,
    size: 4,
    length: 4.4,
    speed: 1,
    behaviour: 'wiggle',
    shy: true,
    fact: 'A gentle sea serpent that shimmers with the colours of the northern lights.',
    art: { form: 'eel', variant: 'serpent', glow: '#7DFFB0', eye: 'big', colors: { body: '#3FD6A8', belly: '#B9FFE2', fin: '#B067FF', accent: '#7FE7FF' } },
  },
  {
    id: 'starhorn',
    name: 'Starhorn',
    rarity: 'mythical',
    zone: 'crystal',
    min: 4500,
    max: 6000,
    value: 4000,
    size: 2,
    length: 1.9,
    speed: 1.3,
    behaviour: 'dart',
    shy: true,
    fact: 'A legend of the abyss: a rainbow fish with a glittering crystal horn.',
    art: { form: 'fish', body: 'torpedo', h: 1.1, tail: 'flowing', dorsal: 'frill', pattern: 'rainbow', eye: 'big', extras: ['horn'], glow: '#FFFFFF', colors: { body: '#FF9BE6', belly: '#FFF0FB', fin: '#9C7BFF', accent: '#FFFFFF' } },
  },

  // ---------------------------------------------------------------- The Deep Trench
  {
    id: 'snailfish',
    name: 'Trench Snailfish',
    rarity: 'common',
    zone: 'trench',
    min: 5900,
    max: 10000,
    value: 400,
    size: 1,
    length: 1.2,
    speed: 0.9,
    behaviour: 'cruise',
    fact: 'A squishy pink fish that lives deeper than almost anything else!',
    art: { form: 'fish', body: 'tadpole', tail: 'flowing', dorsal: 'long', pattern: 'none', eye: 'tiny', translucent: true, extras: ['cheeks'], glow: '#FFC2D9', colors: { body: '#FFB8D0', belly: '#FFE3ED', fin: '#FF9EC0', accent: '#FFFFFF' } },
  },
  {
    id: 'star-eater',
    name: 'Star Eater',
    rarity: 'uncommon',
    zone: 'trench',
    min: 6000,
    max: 10000,
    value: 600,
    size: 1,
    length: 1.3,
    speed: 1.2,
    behaviour: 'cruise',
    fact: 'It gobbles up glowing plankton, so its tummy twinkles like the night sky.',
    art: { form: 'fish', body: 'round', tail: 'fan', dorsal: 'small', pattern: 'dots', eye: 'glow', extras: ['bigMouth', 'glowDots'], glow: '#FFD15C', colors: { body: '#1C1A3A', belly: '#2E2B5A', fin: '#2A2750', accent: '#FFD15C' } },
  },
  {
    id: 'ember-jelly',
    name: 'Ember Jelly',
    rarity: 'rare',
    zone: 'trench',
    min: 6200,
    max: 10000,
    value: 900,
    size: 1,
    length: 1.3,
    speed: 0.5,
    behaviour: 'pulse',
    fact: 'It glows warm orange like a tiny campfire floating in the deep.',
    art: { form: 'jelly', variant: 'ember', glow: '#FF8A5C', translucent: true, colors: { body: '#FF9A5C', belly: '#FFD1A6', fin: '#FF6A3D', accent: '#FFE07A' } },
  },
  {
    id: 'tiny-kraken',
    name: 'Tiny Kraken',
    rarity: 'epic',
    zone: 'trench',
    min: 6500,
    max: 10000,
    value: 1800,
    size: 3,
    length: 1.9,
    speed: 0.8,
    behaviour: 'jet',
    shy: true,
    fact: 'Sailors told tales of a giant kraken. This one is small and very friendly!',
    art: { form: 'kraken', glow: '#E07BFF', eye: 'big', colors: { body: '#7A3FC4', belly: '#B98AF0', fin: '#5C2A9E', accent: '#E07BFF' } },
  },
  {
    id: 'lumen-whale',
    name: 'Lumen Whale',
    rarity: 'legendary',
    zone: 'trench',
    min: 7000,
    max: 10000,
    value: 3300,
    size: 4,
    length: 4.2,
    speed: 0.6,
    behaviour: 'glide',
    shy: true,
    fact: 'A mysterious little whale covered in glowing freckles. It sings in the dark.',
    art: { form: 'whale', glow: '#5CFFE1', eye: 'sleepy', colors: { body: '#2B3E6B', belly: '#5C7AB0', fin: '#22325A', accent: '#5CFFE1' } },
  },
  {
    id: 'moonfin',
    name: 'Moonfin',
    rarity: 'mythical',
    zone: 'trench',
    min: 7500,
    max: 10000,
    value: 5500,
    size: 2,
    length: 1.7,
    speed: 1.2,
    behaviour: 'dart',
    shy: true,
    fact: 'Some say it is a piece of the moon that fell into the sea and learned to swim.',
    art: { form: 'fish', body: 'disc', h: 1.05, tail: 'lyre', dorsal: 'tall', pattern: 'swirl', eye: 'glow', extras: ['crest'], glow: '#FFF6C2', colors: { body: '#F3F0FF', belly: '#FFFFFF', fin: '#C9C2FF', accent: '#B9C7FF' } },
  },
  {
    id: 'deep-dragon',
    name: 'Abyss Dragon',
    rarity: 'mythical',
    zone: 'trench',
    min: 8500,
    max: 10000,
    value: 8000,
    size: 4,
    length: 4.8,
    speed: 1,
    behaviour: 'wiggle',
    shy: true,
    fact: 'The rarest creature in the whole ocean: a glowing, kind-hearted sea dragon.',
    art: { form: 'eel', variant: 'dragon', glow: '#FFB04F', eye: 'big', colors: { body: '#E0532F', belly: '#FFC07A', fin: '#FFD15C', accent: '#FFE9A8' } },
  },
];

export const FISH_BY_ID: ReadonlyMap<string, FishDef> = new Map(FISH.map((f) => [f.id, f]));

export const fishById = (id: string): FishDef | undefined => FISH_BY_ID.get(id);
