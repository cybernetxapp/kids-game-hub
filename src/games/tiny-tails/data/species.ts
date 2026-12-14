import type { FormId, Personality } from '../engine/types';

/**
 * The fifteen original Tiny Tails creatures.
 *
 * Every creature has its own body shape (drawn in render/petArt.ts), personality, voice, sleep
 * schedule, favourite food and four possible grown-up forms. Personalities change behaviour
 * and reactions a little, never how hard a pet is to keep well.
 */

export interface Palette {
  name: string;
  body: string;
  belly: string;
  accent: string;
  /** Outline / dark details. */
  line: string;
  cheek: string;
}

export interface SpeciesDef {
  id: string;
  name: string;
  personality: Personality;
  /** One sentence for the selection screen. */
  blurb: string;
  /** A fun fact for the Pet Book. */
  trait: string;
  favourite: string;
  /** Local hours (24h clock, fractional allowed) when a child/teen/adult goes to bed and wakes. */
  sleep: { bed: number; wake: number };
  palettes: [Palette, Palette, Palette];
  forms: Record<FormId, { name: string; blurb: string }>;
  /** Voice: base MIDI note, waveform and call style for the synthesiser. */
  voice: { base: number; wave: OscillatorType; style: 'chirp' | 'squeak' | 'boop' | 'trill' | 'bubble' | 'buzz' | 'hum' | 'coo' };
  /** How to unlock it. Starters are open from the beginning. */
  unlock: { kind: 'starter' } | { kind: 'milestone'; need: 'teen' | 'adult' | 'forms4' | 'senior' | 'friends' | 'harvest'; label: string };
}

const p = (name: string, body: string, belly: string, accent: string, line: string, cheek = '#FF9FB2'): Palette => ({ name, body, belly, accent, line, cheek });

export const SPECIES: SpeciesDef[] = [
  {
    id: 'pip',
    name: 'Pip',
    personality: 'affectionate',
    blurb: 'A fluffy round puff with giant listening ears. Loves cuddles more than anything.',
    trait: 'Pip can hear a cookie jar open from across the room.',
    favourite: 'pancakes',
    sleep: { bed: 20, wake: 7 },
    palettes: [p('Toffee', '#F4C58E', '#FFF1DC', '#E58E5A', '#8A5630'), p('Snow', '#F2F0F7', '#FFFFFF', '#B9A8E8', '#6E6488'), p('Peach', '#FFB59E', '#FFE6DA', '#F2795E', '#8E4A3B')],
    forms: {
      star: { name: 'Pipstar', blurb: 'Glowing ears and a golden tuft. So well looked after!' },
      sporty: { name: 'Zippip', blurb: 'Tall pointy ears and quick little feet.' },
      dreamy: { name: 'Dozepip', blurb: 'Soft floppy ears perfect for napping.' },
      scamp: { name: 'Scruffpip', blurb: 'Tufty fur and one bent ear. A cheeky little scamp.' },
    },
    voice: { base: 76, wave: 'sine', style: 'coo' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'bubbles',
    name: 'Bubbles',
    personality: 'playful',
    blurb: 'A tiny water-drop friend with frilly gills. Blows bubbles when happy.',
    trait: 'Bubbles hums little songs that come out as bubbles.',
    favourite: 'seaweed-salad',
    sleep: { bed: 20.5, wake: 7 },
    palettes: [p('Lagoon', '#7FD6E8', '#D9F7FC', '#FF8FB1', '#2E6E80'), p('Coral', '#FFA8B8', '#FFE3EA', '#FF6F91', '#8E3E52'), p('Mint', '#9BE8C4', '#E2FBEF', '#5DB8F0', '#2F7A5B')],
    forms: {
      star: { name: 'Bubblequeen', blurb: 'A crown of golden frills and shimmering scales.' },
      sporty: { name: 'Splashfin', blurb: 'Big strong fins for zooming through water.' },
      dreamy: { name: 'Veilbubble', blurb: 'Long flowing fins like a floaty dream.' },
      scamp: { name: 'Squirt', blurb: 'Small fins and a splashy, cheeky grin.' },
    },
    voice: { base: 79, wave: 'sine', style: 'bubble' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'mochi',
    name: 'Mochi',
    personality: 'sleepy',
    blurb: 'A squishy dumpling who could nap anywhere, any time.',
    trait: 'Mochi goes extra squishy when it is very relaxed.',
    favourite: 'rice-ball',
    sleep: { bed: 19, wake: 8 },
    palettes: [p('Milk', '#FFF4EC', '#FFFFFF', '#F9A8C0', '#9A7C70'), p('Matcha', '#C6E5A8', '#EEF8E2', '#7BB661', '#55703F'), p('Sakura', '#FFD3E0', '#FFF0F5', '#F57FA4', '#9C5B70')],
    forms: {
      star: { name: 'Blossomochi', blurb: 'A flower blooms on top. Perfectly cared for!' },
      sporty: { name: 'Boingmochi', blurb: 'Bouncy and tall, always ready to hop.' },
      dreamy: { name: 'Moonmochi', blurb: 'Super squishy and dreamy, with a little moon mark.' },
      scamp: { name: 'Lumpmochi', blurb: 'A bit lopsided and very proud of it.' },
    },
    voice: { base: 64, wave: 'sine', style: 'hum' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'sprout',
    name: 'Sprout',
    personality: 'curious',
    blurb: 'A little forest bulb with leaves on top. Investigates every new thing.',
    trait: 'Sprout turns its leaves towards the window to catch the sunshine.',
    favourite: 'sunny-salad',
    sleep: { bed: 20, wake: 6.5 },
    palettes: [p('Turnip', '#F3E7FF', '#FFFFFF', '#7CC46A', '#6B5A86'), p('Radish', '#FF9FB0', '#FFE0E6', '#6DBB5B', '#8A3F4D'), p('Acorn', '#E8C27A', '#FFF0CC', '#5FA84E', '#7A5A24')],
    forms: {
      star: { name: 'Bloomsprout', blurb: 'A big happy flower bloomed on top!' },
      sporty: { name: 'Vinesprout', blurb: 'Tall and leafy, stretching up to the sun.' },
      dreamy: { name: 'Glowsprout', blurb: 'Its petals glow softly at night.' },
      scamp: { name: 'Twigsprout', blurb: 'One wiggly leaf and lots of personality.' },
    },
    voice: { base: 72, wave: 'triangle', style: 'chirp' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'fizz',
    name: 'Fizz',
    personality: 'energetic',
    blurb: 'A bouncy soda-bubble with springy antennae. Never stops moving!',
    trait: 'Fizz bounces higher when it hears music.',
    favourite: 'fizzy-berries',
    sleep: { bed: 21, wake: 7 },
    palettes: [p('Lemon', '#FFE36B', '#FFF7C9', '#FF7BAC', '#8C6B00'), p('Grape', '#C9A4FF', '#EFE4FF', '#FFD34D', '#5A3E8C'), p('Lime', '#B8F06C', '#ECFFD2', '#FF9F45', '#4F7A12')],
    forms: {
      star: { name: 'Sparkfizz', blurb: 'Fizzing with golden happy bubbles.' },
      sporty: { name: 'Zoomfizz', blurb: 'Super springy antennae for super bounces.' },
      dreamy: { name: 'Driftfizz', blurb: 'Floats gently with slow, sleepy bubbles.' },
      scamp: { name: 'Flatfizz', blurb: 'A little bit flat, but still bubbly.' },
    },
    voice: { base: 81, wave: 'square', style: 'squeak' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'pebble',
    name: 'Pebble',
    personality: 'shy',
    blurb: 'A small armoured friend who tucks into its shell when it feels shy.',
    trait: 'Pebble peeks out of its shell when it hears a friendly voice.',
    favourite: 'apple',
    sleep: { bed: 20, wake: 7.5 },
    palettes: [p('Slate', '#A9B8C9', '#E3EAF2', '#7E93AD', '#46566B'), p('Sandstone', '#E3BE8F', '#F8E6CC', '#C08F58', '#6E4E2A'), p('Jade', '#8FCDB2', '#DDF3E9', '#5EA88A', '#2E6650')],
    forms: {
      star: { name: 'Gempebble', blurb: 'A sparkling gem on top of a shiny shell.' },
      sporty: { name: 'Rollpebble', blurb: 'A ridged shell made for rolling.' },
      dreamy: { name: 'Mosspebble', blurb: 'A cosy mossy shell with a tiny flower.' },
      scamp: { name: 'Chippebble', blurb: 'A little chip in its shell from all its adventures.' },
    },
    voice: { base: 67, wave: 'triangle', style: 'boop' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'luna',
    name: 'Luna',
    personality: 'calm',
    blurb: 'A floating moon-glow creature with crescent ears. Stays up late.',
    trait: 'Luna glows a little brighter on clear nights.',
    favourite: 'star-jelly',
    sleep: { bed: 22, wake: 9 },
    palettes: [p('Moonbeam', '#DCE3FF', '#F7F8FF', '#FFE27A', '#5B6699', '#C9B6FF'), p('Twilight', '#B8A6F0', '#E8E0FF', '#FFD86B', '#4A3D85', '#FFB3D9'), p('Dawn', '#FFD7C2', '#FFF2EA', '#FFC14D', '#8A5E4E')],
    forms: {
      star: { name: 'Fullmoon Luna', blurb: 'Glowing round and bright like a full moon.' },
      sporty: { name: 'Comet Luna', blurb: 'Zips about with a sparkly comet tail.' },
      dreamy: { name: 'Crescent Luna', blurb: 'Wrapped in a starry veil of dreams.' },
      scamp: { name: 'Dimmy Luna', blurb: 'A soft little glow that flickers cheekily.' },
    },
    voice: { base: 84, wave: 'sine', style: 'trill' },
    unlock: { kind: 'milestone', need: 'teen', label: 'Raise any pet to a Teen' },
  },
  {
    id: 'nibbles',
    name: 'Nibbles',
    personality: 'mischievous',
    blurb: 'A furry little snacker with enormous cheeks. Hides treats everywhere!',
    trait: 'Nibbles can fit three whole seeds in each cheek.',
    favourite: 'sunflower-seeds',
    sleep: { bed: 21, wake: 7.5 },
    palettes: [p('Honey', '#F7C873', '#FFF0CF', '#E8945A', '#7E5418'), p('Cocoa', '#B98A6B', '#F1DCCB', '#7A5038', '#4E3020'), p('Cream', '#FFF2D6', '#FFFFFF', '#F2B57E', '#8C7350')],
    forms: {
      star: { name: 'Goldnibbles', blurb: 'Shiny golden fur and very tidy cheeks.' },
      sporty: { name: 'Dashnibbles', blurb: 'Speedy legs and a stripe down its back.' },
      dreamy: { name: 'Snugnibbles', blurb: 'Fluffy, round and always sleepy after snacks.' },
      scamp: { name: 'Stuffnibbles', blurb: 'Cheeks always stuffed. Where did the cookies go?' },
    },
    voice: { base: 83, wave: 'triangle', style: 'squeak' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'wiggles',
    name: 'Wiggles',
    personality: 'playful',
    blurb: 'A long, bendy, giggly worm-friend made of round squishy segments.',
    trait: 'Wiggles can tie itself in a bow (and untie itself, usually).',
    favourite: 'noodles',
    sleep: { bed: 20.5, wake: 7 },
    palettes: [p('Bubblegum', '#FFA3C7', '#FFE0EC', '#8EDB7B', '#8C3E5E'), p('Sky', '#9CCBFF', '#E0F0FF', '#FFC94D', '#355E8C'), p('Sunset', '#FFB86B', '#FFE7C7', '#FF6F7D', '#8C5520')],
    forms: {
      star: { name: 'Flutterwiggle', blurb: 'Grew tiny butterfly wings from all that love.' },
      sporty: { name: 'Zoomwiggle', blurb: 'Extra long with lots of speedy feet.' },
      dreamy: { name: 'Cosywiggle', blurb: 'Wears its own soft cocoon scarf.' },
      scamp: { name: 'Stubwiggle', blurb: 'Short, round and extra giggly.' },
    },
    voice: { base: 74, wave: 'sine', style: 'chirp' },
    unlock: { kind: 'milestone', need: 'adult', label: 'Raise any pet to an Adult' },
  },
  {
    id: 'clover',
    name: 'Clover',
    personality: 'curious',
    blurb: 'A gentle woodland fawn with leafy ears and a lucky clover mark.',
    trait: 'Clover always finds the one four-leaf clover in a field.',
    favourite: 'carrot',
    sleep: { bed: 20, wake: 7 },
    palettes: [p('Fawn', '#D9A877', '#FBEBD8', '#6FC16A', '#6E4A28'), p('Fern', '#9FD39A', '#E6F7E3', '#F7A6C1', '#3E6E3A'), p('Bluebell', '#B6C6F5', '#EEF2FF', '#7FD07A', '#45518A')],
    forms: {
      star: { name: 'Luckyclover', blurb: 'A crown of lucky clovers.' },
      sporty: { name: 'Leapclover', blurb: 'Little antlers and long leaping legs.' },
      dreamy: { name: 'Bloomclover', blurb: 'Flowers tucked behind its ears.' },
      scamp: { name: 'Burrclover', blurb: 'A few burrs stuck in its fur from exploring.' },
    },
    voice: { base: 77, wave: 'triangle', style: 'coo' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'spark',
    name: 'Spark',
    personality: 'energetic',
    blurb: 'A tiny crackly fluffball with a zig-zag tail. Pop! Fizz! Zap!',
    trait: 'Spark makes harmless tickly sparkles when it giggles.',
    favourite: 'ice-lolly',
    sleep: { bed: 21.5, wake: 7.5 },
    palettes: [p('Volt', '#FFE15A', '#FFF7C4', '#59C8FF', '#8A6A00'), p('Plasma', '#8FE3FF', '#E0F8FF', '#FF7BE3', '#2C6C8A'), p('Ember', '#FFAF6E', '#FFE6D1', '#FFE15A', '#8A4A16')],
    forms: {
      star: { name: 'Starspark', blurb: 'A shining star tail and golden crackles.' },
      sporty: { name: 'Boltspark', blurb: 'Lightning-fast with a big bolt tail.' },
      dreamy: { name: 'Glimmerspark', blurb: 'Soft twinkly glow, like fairy lights.' },
      scamp: { name: 'Staticspark', blurb: 'Fluffy static hair that sticks up everywhere.' },
    },
    voice: { base: 86, wave: 'square', style: 'buzz' },
    unlock: { kind: 'milestone', need: 'forms4', label: 'Discover 4 grown-up forms' },
  },
  {
    id: 'marshmallow',
    name: 'Marshmallow',
    personality: 'affectionate',
    blurb: 'A fluffy little cloud who loves hugs and makes rainbows when happy.',
    trait: 'Marshmallow makes a tiny drizzle when it is sad, and a rainbow when it is happy.',
    favourite: 'berry-porridge',
    sleep: { bed: 19.5, wake: 7.5 },
    palettes: [p('Cloud', '#FFFFFF', '#F3F6FF', '#9CC8FF', '#7D8AA8'), p('Candy', '#FFE1F0', '#FFF5FA', '#FF9FCB', '#A06A86'), p('Lemon', '#FFF6C7', '#FFFDF0', '#FFC94D', '#998A50')],
    forms: {
      star: { name: 'Rainbowmallow', blurb: 'A rainbow arches over its fluffy head.' },
      sporty: { name: 'Gustmallow', blurb: 'Breezy and quick, with little wind wings.' },
      dreamy: { name: 'Dreamallow', blurb: 'Extra puffy and sleepy, with a starry nightlight.' },
      scamp: { name: 'Drizzmallow', blurb: 'A small cheeky cloud with a sprinkle of rain.' },
    },
    voice: { base: 71, wave: 'sine', style: 'coo' },
    unlock: { kind: 'milestone', need: 'senior', label: 'Care for a pet until it is a Senior' },
  },
  {
    id: 'swirl',
    name: 'Swirl',
    personality: 'calm',
    blurb: 'A gentle snail whose shell looks like a tower of ice cream. Never in a hurry.',
    trait: 'Swirl leaves a trail that smells faintly of vanilla.',
    favourite: 'star-jelly',
    sleep: { bed: 19.5, wake: 7 },
    palettes: [p('Sundae', '#FFE3B8', '#FFF6E2', '#FF8FB4', '#8A5560'), p('Mint', '#E6F3D2', '#FAFFF0', '#62CDB0', '#3F7266'), p('Blueberry', '#E9E0FF', '#FBF8FF', '#7E8CF0', '#4D4A86')],
    forms: {
      star: { name: 'Sundaeswirl', blurb: 'A golden star on top of a perfect swirl.' },
      sporty: { name: 'Turboswirl', blurb: 'A racing flag and a need for (slow) speed.' },
      dreamy: { name: 'Moonswirl', blurb: 'A lavender shell with a sleepy little moon.' },
      scamp: { name: 'Meltswirl', blurb: 'Two wobbly scoops, dripping everywhere.' },
    },
    voice: { base: 66, wave: 'sine', style: 'coo' },
    unlock: { kind: 'starter' },
  },
  {
    id: 'ember',
    name: 'Ember',
    personality: 'mischievous',
    blurb: 'A baby dragon with a candle-flame tail. Its wings flutter when it is excited.',
    trait: 'Ember warms its own blanket before bed.',
    favourite: 'noodles',
    sleep: { bed: 20.5, wake: 7 },
    palettes: [p('Coral', '#FF9A7B', '#FFE9CC', '#FFC64B', '#8C3F38'), p('Fern', '#8FD08A', '#EEF9D8', '#FFB648', '#36663E'), p('Dusk', '#A993EA', '#EFE6FF', '#FF9FC4', '#4B3A84')],
    forms: {
      star: { name: 'Sunember', blurb: 'A golden crest and a warm, steady flame.' },
      sporty: { name: 'Swoopember', blurb: 'Big wide wings, always ready to swoop.' },
      dreamy: { name: 'Glowember', blurb: 'A soft blue night-light of a flame.' },
      scamp: { name: 'Smokember', blurb: 'One bent horn and little puffs of smoke.' },
    },
    voice: { base: 70, wave: 'triangle', style: 'trill' },
    unlock: { kind: 'milestone', need: 'friends', label: 'Reach bond level 3 with any pet' },
  },
  {
    id: 'flap',
    name: 'Flap',
    personality: 'shy',
    blurb: 'A round little owl that hugs itself with its wings, and throws them open when it feels safe.',
    trait: 'Flap counts fireflies instead of sheep.',
    favourite: 'berry-porridge',
    sleep: { bed: 21.5, wake: 8 },
    palettes: [p('Dusk', '#8C9BD9', '#EEF0FF', '#FFC25C', '#3F4780'), p('Barn', '#D9A874', '#FFF3DF', '#FF9466', '#70472B'), p('Rose', '#F2A6BE', '#FFF0F4', '#FFCB6B', '#86445E')],
    forms: {
      star: { name: 'Starflap', blurb: 'Golden ear tips and a star on its tummy.' },
      sporty: { name: 'Gustflap', blurb: 'Long swift wings and tall, windswept ears.' },
      dreamy: { name: 'Moonflap', blurb: 'A crescent moon glows on its forehead.' },
      scamp: { name: 'Ruffleflap', blurb: 'Feathers sticking out every which way.' },
    },
    voice: { base: 69, wave: 'triangle', style: 'hum' },
    unlock: { kind: 'milestone', need: 'harvest', label: 'Pick 5 crops in the garden' },
  },
];

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
export const STARTERS = SPECIES.filter((s) => s.unlock.kind === 'starter').map((s) => s.id);

export function speciesById(id: string): SpeciesDef {
  return SPECIES_BY_ID.get(id) ?? SPECIES[0];
}

export const PERSONALITY_INFO: Record<Personality, { label: string; text: string }> = {
  playful: { label: 'Playful', text: 'Loves games and gets bored a bit quicker. Playing makes it extra happy.' },
  sleepy: { label: 'Sleepy', text: 'Needs a little more rest and goes to bed early. Naps make it very happy.' },
  curious: { label: 'Curious', text: 'Investigates toys and the window. New toys and games delight it.' },
  shy: { label: 'Shy', text: 'Hides in its shell at first. Gentle petting builds its trust.' },
  mischievous: { label: 'Mischievous', text: 'Sometimes gets cheeky and needs gentle teaching.' },
  affectionate: { label: 'Affectionate', text: 'Adores cuddles and petting. Asks for attention more often.' },
  energetic: { label: 'Energetic', text: 'Bouncy and full of beans. Loves play, and gets a bit bored when it sits still.' },
  calm: { label: 'Calm', text: 'Relaxed and patient. Rarely gets cheeky.' },
};

/** Gentle personality modifiers. Balanced so no pet is harder to keep well than another. */
export interface PersonalityMods {
  hungerRate: number;
  boredRate: number;
  tireRate: number;
  restRate: number;
  playJoy: number;
  petJoy: number;
  bondRate: number;
  attentionEvery: [number, number];
  mischiefEvery: [number, number];
}

export function personalityMods(p: Personality): PersonalityMods {
  const base: PersonalityMods = { hungerRate: 1, boredRate: 1, tireRate: 1, restRate: 1, playJoy: 1, petJoy: 1, bondRate: 1, attentionEvery: [3, 6], mischiefEvery: [5, 10] };
  switch (p) {
    case 'playful':
      return { ...base, boredRate: 1.1, playJoy: 1.3 };
    case 'sleepy':
      return { ...base, tireRate: 1.2, restRate: 1.25 };
    case 'curious':
      return { ...base, playJoy: 1.15, attentionEvery: [3, 5.5] };
    case 'shy':
      return { ...base, petJoy: 1.2, attentionEvery: [4, 7], mischiefEvery: [6, 12] };
    case 'mischievous':
      return { ...base, mischiefEvery: [3, 7] };
    case 'affectionate':
      return { ...base, petJoy: 1.4, bondRate: 1.3, attentionEvery: [2, 4.5] };
    case 'energetic':
      return { ...base, boredRate: 1.15, tireRate: 1.1, playJoy: 1.35 };
    case 'calm':
      return { ...base, boredRate: 0.85, mischiefEvery: [7, 13] };
  }
}
