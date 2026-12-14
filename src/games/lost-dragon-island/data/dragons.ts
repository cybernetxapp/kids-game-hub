import type { ElementId } from './elements';

/**
 * Dragon species. Every species is drawn procedurally from its `art` description by
 * render/dragonArt.ts, so adding a species is just adding an entry here.
 *
 * How each species is found (`source`):
 *  - starter:  the very first egg
 *  - wild:     element eggs from the Hatchery's "Find an egg", nests and quests. A new egg always
 *              prefers species the child hasn't hatched yet, so the collection fills steadily.
 *  - cave:     found by exploring a cave with the right dragon (also from Rare eggs later)
 *  - monument: the island's legendary, woken by restoring its ancient monument
 */

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type Personality = 'playful' | 'sleepy' | 'curious' | 'brave' | 'shy' | 'mischievous' | 'friendly';
export type Stage = 0 | 1 | 2; // baby, young, adult
export type SpeciesSource = 'starter' | 'wild' | 'cave' | 'monument';

export const STAGE_NAMES = ['Baby', 'Young', 'Adult'] as const;

export interface RarityDef {
  id: Rarity;
  label: string;
  color: string;
  /** Growth needed scales a little with rarity. */
  growth: number;
  /** Production bonus. */
  power: number;
  /** One-off reward the first time a dragon of this species hatches. */
  discovery: number;
  stars: number;
}

export const RARITIES: readonly RarityDef[] = [
  { id: 'common', label: 'Common', color: '#7CC46B', growth: 1, power: 1, discovery: 20, stars: 1 },
  { id: 'uncommon', label: 'Uncommon', color: '#3FA9F5', growth: 1.15, power: 1.2, discovery: 35, stars: 2 },
  { id: 'rare', label: 'Rare', color: '#A066FF', growth: 1.3, power: 1.45, discovery: 60, stars: 3 },
  { id: 'epic', label: 'Epic', color: '#FF6FB5', growth: 1.45, power: 1.75, discovery: 100, stars: 4 },
  { id: 'legendary', label: 'Legendary', color: '#FFB300', growth: 1.6, power: 2.2, discovery: 160, stars: 5 },
];
export const RARITY = Object.fromEntries(RARITIES.map((r) => [r.id, r])) as Record<Rarity, RarityDef>;

export const PERSONALITIES: Record<Personality, { label: string; text: string }> = {
  playful: { label: 'Playful', text: 'Loves games, jumping and chasing butterflies.' },
  sleepy: { label: 'Sleepy', text: 'Naps a lot and yawns the cutest yawns.' },
  curious: { label: 'Curious', text: 'Looks at everything and sniffs every flower.' },
  brave: { label: 'Brave', text: 'Stands tall and loves to fly high.' },
  shy: { label: 'Shy', text: 'A little timid, but very sweet once you say hello.' },
  mischievous: { label: 'Mischievous', text: 'Full of cheeky tricks and silly faces.' },
  friendly: { label: 'Friendly', text: 'Greets every dragon and loves cuddles.' },
};

export type BodyShape = 'round' | 'long' | 'stocky' | 'serpent' | 'sleek' | 'fluffy';
export type HeadShape = 'round' | 'long' | 'blunt' | 'beak' | 'cat';
export type HornShape = 'none' | 'nubs' | 'curved' | 'swept' | 'antlers' | 'crystal' | 'unicorn' | 'crown' | 'ram' | 'coral';
export type EarShape = 'none' | 'fin' | 'pointy' | 'floppy' | 'feather' | 'leaf';
export type WingShape = 'none' | 'bat' | 'feather' | 'fin' | 'leaf' | 'butterfly' | 'crystal' | 'cloud' | 'petal' | 'tiny' | 'flame';
export type TailShape = 'spade' | 'flame' | 'fin' | 'leaf' | 'puff' | 'bolt' | 'star' | 'feather' | 'crystal' | 'curl' | 'fluke' | 'club';
export type BackShape = 'none' | 'spikes' | 'moss' | 'fins' | 'crystals' | 'mane' | 'flames' | 'leaves' | 'plates' | 'cloud';
export type PatternShape = 'none' | 'spots' | 'stripes' | 'scales' | 'stars' | 'swirls' | 'zigzag' | 'cracks';
export type Extra =
  | 'whiskers'
  | 'cheeks'
  | 'aura'
  | 'mask'
  | 'freckles'
  | 'beard'
  | 'glowEyes'
  | 'halo'
  | 'flowerCrown'
  | 'snowCap'
  | 'gem'
  | 'moonMark'
  | 'fangs'
  | 'tuft';

export interface DragonArt {
  body: BodyShape;
  head: HeadShape;
  horns: HornShape;
  ears: EarShape;
  wings: WingShape;
  tail: TailShape;
  back: BackShape;
  pattern: PatternShape;
  legs: 0 | 2 | 4;
  extras: Extra[];
  colors: {
    body: string;
    belly: string;
    accent: string;
    wing: string;
    wing2?: string;
    horn: string;
    eye: string;
  };
}

export interface SpeciesDef {
  id: string;
  name: string;
  element: ElementId;
  rarity: Rarity;
  source: SpeciesSource;
  /** Island whose eggs can contain this species. */
  island: 'lost' | 'emberfall' | 'frostmoon' | 'skyhaven';
  personalities: Personality[];
  /** Relative size of the adult (1 = normal). */
  size: number;
  /** Can it fly around (babies only flutter)? */
  flies: boolean;
  art: DragonArt;
  text: string;
  /** Cute name ideas offered on the naming screen. */
  names: string[];
}

const C = (body: string, belly: string, accent: string, wing: string, horn: string, eye = '#2A1A33', wing2?: string) => ({ body, belly, accent, wing, horn, eye, wing2 });

export const SPECIES: readonly SpeciesDef[] = [
  // ---- Fire -----------------------------------------------------------------------------
  {
    id: 'emberwing', name: 'Emberwing', element: 'fire', rarity: 'common', source: 'starter', island: 'lost',
    personalities: ['brave', 'playful', 'friendly'], size: 1, flies: true,
    art: { body: 'round', head: 'round', horns: 'nubs', ears: 'pointy', wings: 'bat', tail: 'flame', back: 'spikes', pattern: 'none', legs: 4, extras: ['cheeks'], colors: C('#F2552C', '#FFD36B', '#FFB13D', '#D9362A', '#FFE6A8') },
    text: 'A warm-hearted little dragon whose tail tip flickers like a candle. The first dragon to return home.',
    names: ['Ember', 'Sparky', 'Toasty', 'Blaze', 'Pip'],
  },
  {
    id: 'flamecrest', name: 'Flamecrest', element: 'fire', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['brave', 'mischievous'], size: 1.08, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'swept', ears: 'none', wings: 'bat', tail: 'spade', back: 'flames', pattern: 'stripes', legs: 4, extras: ['fangs'], colors: C('#E8402A', '#FFC56B', '#FFE14D', '#FF8A2E', '#5A1E14') },
    text: 'A crest of dancing flames runs down its back. It loves racing the wind.',
    names: ['Crest', 'Flare', 'Rusty', 'Zippo', 'Chilli'],
  },
  {
    id: 'cinderpuff', name: 'Cinderpuff', element: 'fire', rarity: 'rare', source: 'wild', island: 'emberfall',
    personalities: ['sleepy', 'friendly'], size: 0.9, flies: false,
    art: { body: 'fluffy', head: 'round', horns: 'nubs', ears: 'floppy', wings: 'tiny', tail: 'puff', back: 'none', pattern: 'spots', legs: 4, extras: ['cheeks', 'tuft'], colors: C('#5B4A52', '#8E7A80', '#FF7A2E', '#4A3A40', '#FFB13D', '#FFCF6B') },
    text: 'Soft as ash and warm as toast. Its glowing spots twinkle when it naps.',
    names: ['Cinder', 'Smudge', 'Coco', 'Puff', 'Sooty'],
  },
  {
    id: 'lavaloop', name: 'Lavaloop', element: 'fire', rarity: 'epic', source: 'cave', island: 'emberfall',
    personalities: ['brave', 'curious'], size: 1.2, flies: false,
    art: { body: 'stocky', head: 'blunt', horns: 'ram', ears: 'none', wings: 'tiny', tail: 'club', back: 'plates', pattern: 'cracks', legs: 4, extras: ['glowEyes'], colors: C('#4A2626', '#7A3B2A', '#FF7A1F', '#3A1C1C', '#2A1414', '#FFCF4A') },
    text: 'Rivers of gentle lava glow between its rocky scales. It loves warm baths.',
    names: ['Magma', 'Rocky', 'Loopy', 'Bubba', 'Ash'],
  },
  {
    id: 'blazeheart', name: 'Blazeheart', element: 'fire', rarity: 'legendary', source: 'monument', island: 'emberfall',
    personalities: ['brave', 'friendly'], size: 1.3, flies: true,
    art: { body: 'sleek', head: 'beak', horns: 'crown', ears: 'feather', wings: 'flame', tail: 'feather', back: 'flames', pattern: 'swirls', legs: 2, extras: ['aura', 'gem'], colors: C('#FF5A2A', '#FFE08A', '#FFD23F', '#FF7A1F', '#FFE9A8', '#3A1A12', '#FFD23F') },
    text: 'The legendary guardian of Emberfall. Its feathers shine like a sunrise.',
    names: ['Phoebe', 'Solar', 'Aurum', 'Blaze', 'Rio'],
  },
  // ---- Water ----------------------------------------------------------------------------
  {
    id: 'bubblefin', name: 'Bubblefin', element: 'water', rarity: 'common', source: 'wild', island: 'lost',
    personalities: ['playful', 'friendly'], size: 0.95, flies: false,
    art: { body: 'round', head: 'round', horns: 'none', ears: 'fin', wings: 'fin', tail: 'fluke', back: 'fins', pattern: 'spots', legs: 4, extras: ['cheeks'], colors: C('#2E9BE6', '#BDF3FF', '#7FE0F2', '#5CC4F0', '#BDF3FF') },
    text: 'A splashy little dragon that blows bubbles when it giggles.',
    names: ['Bubbles', 'Splash', 'Finn', 'Wavey', 'Drip'],
  },
  {
    id: 'tideglider', name: 'Tideglider', element: 'water', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['curious', 'shy'], size: 1.1, flies: false,
    art: { body: 'serpent', head: 'long', horns: 'swept', ears: 'fin', wings: 'none', tail: 'fin', back: 'fins', pattern: 'scales', legs: 0, extras: ['whiskers'], colors: C('#1FA8A0', '#C8FFF2', '#6FE3D2', '#38C9B8', '#E0FFF8') },
    text: 'A long, graceful sea dragon that rides the waves like a ribbon.',
    names: ['Tide', 'Ripple', 'Marina', 'Swish', 'Kelp'],
  },
  {
    id: 'coralcrown', name: 'Coralcrown', element: 'water', rarity: 'rare', source: 'cave', island: 'lost',
    personalities: ['friendly', 'curious'], size: 1.05, flies: false,
    art: { body: 'stocky', head: 'round', horns: 'coral', ears: 'fin', wings: 'fin', tail: 'fluke', back: 'fins', pattern: 'spots', legs: 4, extras: ['freckles'], colors: C('#3BB6C9', '#FFE3EC', '#FF8FB1', '#FF8FB1', '#FF6F9C') },
    text: 'Wears a crown of pink coral that grows a little every year.',
    names: ['Coral', 'Reef', 'Pearl', 'Shelly', 'Nemo'],
  },
  // ---- Earth ----------------------------------------------------------------------------
  {
    id: 'pebblehorn', name: 'Pebblehorn', element: 'earth', rarity: 'common', source: 'wild', island: 'lost',
    personalities: ['brave', 'sleepy'], size: 1, flies: false,
    art: { body: 'stocky', head: 'blunt', horns: 'ram', ears: 'none', wings: 'tiny', tail: 'club', back: 'plates', pattern: 'spots', legs: 4, extras: [], colors: C('#A87A4A', '#E6CFA3', '#7E8C99', '#8A6440', '#E8E2D4') },
    text: 'Sturdy and steady. It can carry a whole pile of stones on its back.',
    names: ['Pebble', 'Rocco', 'Boulder', 'Gravel', 'Nugget'],
  },
  {
    id: 'boulderbump', name: 'Boulderbump', element: 'earth', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['sleepy', 'friendly'], size: 1.12, flies: false,
    art: { body: 'round', head: 'round', horns: 'nubs', ears: 'floppy', wings: 'none', tail: 'club', back: 'moss', pattern: 'scales', legs: 4, extras: ['freckles'], colors: C('#8C8F99', '#D9D3C4', '#6FAE4A', '#6E717A', '#B9B4A8') },
    text: 'A round, mossy rock of a dragon. It rolls down hills for fun.',
    names: ['Bumpy', 'Tumble', 'Mossy', 'Roly', 'Pudding'],
  },
  {
    id: 'crystalhorn', name: 'Crystalhorn', element: 'earth', rarity: 'rare', source: 'cave', island: 'lost',
    personalities: ['curious', 'shy'], size: 1.05, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'unicorn', ears: 'pointy', wings: 'crystal', tail: 'crystal', back: 'crystals', pattern: 'none', legs: 4, extras: ['gem'], colors: C('#7D6A8C', '#E9DDF2', '#B98CFF', '#C9A8FF', '#C9A8FF') },
    text: 'Its crystal horn hums a little song when it finds treasure.',
    names: ['Gemma', 'Prism', 'Quartz', 'Shine', 'Amity'],
  },
  // ---- Nature ---------------------------------------------------------------------------
  {
    id: 'mossback', name: 'Mossback', element: 'nature', rarity: 'common', source: 'wild', island: 'lost',
    personalities: ['sleepy', 'friendly'], size: 1, flies: false,
    art: { body: 'stocky', head: 'round', horns: 'nubs', ears: 'leaf', wings: 'leaf', tail: 'leaf', back: 'moss', pattern: 'none', legs: 4, extras: ['cheeks'], colors: C('#6BAA4A', '#E3F2B8', '#3F7A2E', '#8CCB5A', '#F2E3B8') },
    text: 'Tiny flowers grow on its mossy back wherever it naps.',
    names: ['Moss', 'Sprout', 'Basil', 'Clover', 'Fern'],
  },
  {
    id: 'leafwhisper', name: 'Leafwhisper', element: 'nature', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['shy', 'curious'], size: 1, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'antlers', ears: 'leaf', wings: 'leaf', tail: 'leaf', back: 'leaves', pattern: 'stripes', legs: 4, extras: ['flowerCrown'], colors: C('#4FB648', '#E8FFC9', '#FF8FD0', '#7BD35A', '#8A6440') },
    text: 'Whispers to trees and helps them grow. Its antlers sprout little leaves.',
    names: ['Willow', 'Leafy', 'Ivy', 'Hazel', 'Petal'],
  },
  {
    id: 'thornscale', name: 'Thornscale', element: 'nature', rarity: 'rare', source: 'wild', island: 'lost',
    personalities: ['brave', 'mischievous'], size: 1.1, flies: true,
    art: { body: 'long', head: 'long', horns: 'curved', ears: 'leaf', wings: 'bat', tail: 'spade', back: 'spikes', pattern: 'stripes', legs: 4, extras: ['flowerCrown'], colors: C('#2F7A45', '#C9F2B0', '#FF5C7A', '#3E9A58', '#F2E3B8') },
    text: 'Covered in soft rose-thorns. It guards the island’s flower gardens.',
    names: ['Rosie', 'Thorn', 'Bramble', 'Briar', 'Holly'],
  },
  // ---- Air --------------------------------------------------------------------------------
  {
    id: 'cloudhopper', name: 'Cloudhopper', element: 'air', rarity: 'common', source: 'wild', island: 'lost',
    personalities: ['playful', 'curious'], size: 0.95, flies: true,
    art: { body: 'fluffy', head: 'round', horns: 'none', ears: 'floppy', wings: 'cloud', tail: 'puff', back: 'cloud', pattern: 'none', legs: 4, extras: ['cheeks'], colors: C('#E6F7FF', '#FFFFFF', '#8FD3F5', '#FFFFFF', '#BDE6FA') },
    text: 'As light as a cloud. It hops from breeze to breeze.',
    names: ['Cloudy', 'Puffin', 'Nimbus', 'Fluff', 'Skye'],
  },
  {
    id: 'featherdrift', name: 'Featherdrift', element: 'air', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['brave', 'playful'], size: 1.05, flies: true,
    art: { body: 'sleek', head: 'beak', horns: 'none', ears: 'feather', wings: 'feather', tail: 'feather', back: 'none', pattern: 'none', legs: 2, extras: ['tuft'], colors: C('#7FC4F0', '#F2FBFF', '#FFD86B', '#A6DBFF', '#FFD86B') },
    text: 'Half dragon, half bird, all whoosh! It loves loop-the-loops.',
    names: ['Feather', 'Zephyr', 'Swoop', 'Kite', 'Breezy'],
  },
  // ---- Ice ---------------------------------------------------------------------------------
  {
    id: 'snowberry', name: 'Snowberry', element: 'ice', rarity: 'common', source: 'wild', island: 'frostmoon',
    personalities: ['playful', 'friendly'], size: 0.9, flies: false,
    art: { body: 'fluffy', head: 'round', horns: 'nubs', ears: 'floppy', wings: 'tiny', tail: 'puff', back: 'none', pattern: 'spots', legs: 4, extras: ['snowCap', 'cheeks'], colors: C('#EAF8FF', '#FFFFFF', '#E8366B', '#CFEFFF', '#BFE8FF') },
    text: 'A snowball with legs! Its cheeks go berry-red in the cold.',
    names: ['Snowy', 'Berry', 'Frosty', 'Mitten', 'Flurry'],
  },
  {
    id: 'frostpetal', name: 'Frostpetal', element: 'ice', rarity: 'uncommon', source: 'wild', island: 'frostmoon',
    personalities: ['shy', 'curious'], size: 1, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'crystal', ears: 'pointy', wings: 'petal', tail: 'crystal', back: 'crystals', pattern: 'none', legs: 4, extras: [], colors: C('#A9DDF5', '#F2FCFF', '#E1F7FF', '#D6F2FF', '#FFFFFF', '#1E4A73', '#B8E3FF') },
    text: 'Its wings are made of frosty petals that never melt.',
    names: ['Petal', 'Crystal', 'Elsa', 'Frost', 'Lily'],
  },
  {
    id: 'glacieron', name: 'Glacieron', element: 'ice', rarity: 'epic', source: 'cave', island: 'frostmoon',
    personalities: ['brave', 'sleepy'], size: 1.25, flies: false,
    art: { body: 'stocky', head: 'blunt', horns: 'ram', ears: 'none', wings: 'tiny', tail: 'crystal', back: 'crystals', pattern: 'scales', legs: 4, extras: ['beard'], colors: C('#7FB8DE', '#E6F6FF', '#C9F0FF', '#6FA8D0', '#F2FBFF', '#1E3A5C') },
    text: 'An old soul of the glaciers with a frosty beard. Gentle as snowfall.',
    names: ['Glacier', 'Yeti', 'Iceberg', 'Chill', 'Grandpa'],
  },
  {
    id: 'auroraveil', name: 'Auroraveil', element: 'ice', rarity: 'legendary', source: 'monument', island: 'frostmoon',
    personalities: ['shy', 'friendly'], size: 1.3, flies: true,
    art: { body: 'serpent', head: 'long', horns: 'crystal', ears: 'feather', wings: 'butterfly', tail: 'feather', back: 'mane', pattern: 'stars', legs: 2, extras: ['halo', 'aura'], colors: C('#9FE6E0', '#F2FFFC', '#C9A6FF', '#7CF2C9', '#FFFFFF', '#2A2A66', '#C9A6FF') },
    text: 'The legendary spirit of Frostmoon. The northern lights dance in its wings.',
    names: ['Aurora', 'Luna', 'Nova', 'Shimmer', 'Veil'],
  },
  // ---- Lightning ---------------------------------------------------------------------------
  {
    id: 'sparkletail', name: 'Sparkletail', element: 'lightning', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['playful', 'mischievous'], size: 0.95, flies: true,
    art: { body: 'sleek', head: 'round', horns: 'swept', ears: 'pointy', wings: 'bat', tail: 'bolt', back: 'spikes', pattern: 'zigzag', legs: 4, extras: ['cheeks'], colors: C('#FFD62E', '#FFF6C2', '#7A4CD9', '#9A6BFF', '#7A4CD9') },
    text: 'Zips around so fast it leaves sparkles behind.',
    names: ['Zap', 'Sparkle', 'Volt', 'Ziggy', 'Bolt'],
  },
  {
    id: 'stormpuff', name: 'Stormpuff', element: 'lightning', rarity: 'rare', source: 'cave', island: 'lost',
    personalities: ['mischievous', 'sleepy'], size: 1, flies: true,
    art: { body: 'fluffy', head: 'round', horns: 'nubs', ears: 'floppy', wings: 'cloud', tail: 'bolt', back: 'cloud', pattern: 'none', legs: 4, extras: ['glowEyes'], colors: C('#8C86B8', '#D6D2F2', '#FFE14D', '#B5B0DE', '#FFE14D', '#FFF27A') },
    text: 'A grumbly little thundercloud with a heart of gold.',
    names: ['Thunder', 'Rumble', 'Stormy', 'Grumble', 'Cumulus'],
  },
  // ---- Light ---------------------------------------------------------------------------------
  {
    id: 'sunwhisker', name: 'Sunwhisker', element: 'light', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['friendly', 'brave'], size: 1.05, flies: true,
    art: { body: 'sleek', head: 'cat', horns: 'nubs', ears: 'pointy', wings: 'feather', tail: 'puff', back: 'mane', pattern: 'none', legs: 4, extras: ['whiskers'], colors: C('#FFD98A', '#FFF7E0', '#FF9E3D', '#FFF2C9', '#FFF2C9') },
    text: 'A sunny lion-like dragon with golden whiskers that glow at dawn.',
    names: ['Sunny', 'Goldie', 'Leo', 'Honey', 'Dawn'],
  },
  {
    id: 'glowtail', name: 'Glowtail', element: 'light', rarity: 'rare', source: 'wild', island: 'lost',
    personalities: ['shy', 'friendly'], size: 0.95, flies: true,
    art: { body: 'long', head: 'round', horns: 'none', ears: 'feather', wings: 'butterfly', tail: 'star', back: 'none', pattern: 'spots', legs: 4, extras: ['aura'], colors: C('#FFF0D6', '#FFFFFF', '#FFD24A', '#FFE7A8', '#FFE7A8', '#5A3A1A', '#FFB8D9') },
    text: 'Its tail glows like a lantern to guide lost travellers home.',
    names: ['Glow', 'Lumi', 'Twinkle', 'Firefly', 'Wisp'],
  },
  {
    id: 'starflare', name: 'Starflare', element: 'light', rarity: 'epic', source: 'cave', island: 'lost',
    personalities: ['brave', 'curious'], size: 1.15, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'crown', ears: 'pointy', wings: 'crystal', tail: 'star', back: 'crystals', pattern: 'stars', legs: 4, extras: ['aura', 'gem'], colors: C('#FFF2C9', '#FFFFFF', '#FFC83D', '#FFF7D6', '#FFD24A', '#3A2A66', '#B8E3FF') },
    text: 'Born from a falling star. Its crown of light never dims.',
    names: ['Star', 'Comet', 'Stella', 'Nova', 'Astra'],
  },
  // ---- Shadow --------------------------------------------------------------------------------
  {
    id: 'moonshadow', name: 'Moonshadow', element: 'shadow', rarity: 'rare', source: 'wild', island: 'lost',
    personalities: ['shy', 'curious'], size: 1.05, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'swept', ears: 'pointy', wings: 'bat', tail: 'spade', back: 'spikes', pattern: 'stars', legs: 4, extras: ['glowEyes', 'moonMark'], colors: C('#3E2D7A', '#8C78D9', '#C7A6FF', '#5B3FA8', '#C7A6FF', '#9BF2FF') },
    text: 'A gentle night dragon with a crescent moon on its forehead.',
    names: ['Luna', 'Midnight', 'Shadow', 'Dusk', 'Moony'],
  },
  {
    id: 'dreamwing', name: 'Dreamwing', element: 'shadow', rarity: 'epic', source: 'cave', island: 'lost',
    personalities: ['sleepy', 'shy'], size: 1.1, flies: true,
    art: { body: 'long', head: 'round', horns: 'antlers', ears: 'feather', wings: 'butterfly', tail: 'curl', back: 'none', pattern: 'swirls', legs: 4, extras: ['halo', 'glowEyes'], colors: C('#6A4FC2', '#D9CCFF', '#FF9EE0', '#8C6BFF', '#E6DAFF', '#FFE7FF', '#FF9EE0') },
    text: 'Flutters into dreams and fills them with stars and candy clouds.',
    names: ['Dreamy', 'Snooze', 'Lullaby', 'Mira', 'Velvet'],
  },
  // ---- Ancient -------------------------------------------------------------------------------
  {
    id: 'dawndragon', name: 'Ancient Dawn Dragon', element: 'ancient', rarity: 'legendary', source: 'monument', island: 'lost',
    personalities: ['friendly', 'brave'], size: 1.35, flies: true,
    art: { body: 'long', head: 'long', horns: 'antlers', ears: 'feather', wings: 'feather', tail: 'feather', back: 'mane', pattern: 'swirls', legs: 4, extras: ['aura', 'beard', 'gem'], colors: C('#3FC7B4', '#F2FFF6', '#FFD86B', '#7FE8D4', '#FFD86B', '#1D3A4A', '#FFD86B') },
    text: 'The oldest dragon of all, who remembers when the island first bloomed.',
    names: ['Dawn', 'Elder', 'Sage', 'Aurelia', 'Ozzie'],
  },
  {
    id: 'emberling', name: 'Emberling', element: 'fire', rarity: 'common', source: 'wild', island: 'emberfall',
    personalities: ['playful', 'mischievous'], size: 0.9, flies: true,
    art: { body: 'round', head: 'round', horns: 'curved', ears: 'pointy', wings: 'bat', tail: 'flame', back: 'none', pattern: 'spots', legs: 4, extras: ['freckles'], colors: C('#FF8A3D', '#FFE0A8', '#FF4A2E', '#FF6A2E', '#FFF0C9') },
    text: 'A cheeky spark of a dragon that hiccups little smoke rings.',
    names: ['Hiccup', 'Pepper', 'Ginger', 'Matchy', 'Sizzle'],
  },
  {
    id: 'shiverling', name: 'Shiverling', element: 'ice', rarity: 'rare', source: 'wild', island: 'frostmoon',
    personalities: ['mischievous', 'playful'], size: 0.95, flies: true,
    art: { body: 'round', head: 'round', horns: 'crystal', ears: 'pointy', wings: 'crystal', tail: 'spade', back: 'spikes', pattern: 'stripes', legs: 4, extras: ['mask'], colors: C('#5FA8E0', '#E9FBFF', '#2E5C9E', '#BFEAFF', '#FFFFFF', '#14284A') },
    text: 'A frosty little trickster that skates across frozen lakes.',
    names: ['Shiver', 'Skate', 'Blizz', 'Icicle', 'Pip'],
  },
  // ---- The second flock: new friends on the main island and on Skyhaven --------------------
  {
    id: 'honeyhum', name: 'Honeyhum', element: 'nature', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['curious', 'friendly'], size: 0.9, flies: true,
    art: { body: 'fluffy', head: 'round', horns: 'curved', ears: 'floppy', wings: 'butterfly', tail: 'spade', back: 'none', pattern: 'stripes', legs: 4, extras: ['cheeks'], colors: C('#FFC23D', '#FFF1C2', '#6B4320', '#E9F7FF', '#6B4320', '#2A1A33', '#FFE7A8') },
    text: 'Buzzes from flower to flower and hums a tune while it works.',
    names: ['Honey', 'Buzz', 'Bumble', 'Nectar', 'Daisy'],
  },
  {
    id: 'dunehopper', name: 'Dunehopper', element: 'earth', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['curious', 'playful'], size: 0.95, flies: false,
    art: { body: 'sleek', head: 'cat', horns: 'none', ears: 'pointy', wings: 'tiny', tail: 'curl', back: 'spikes', pattern: 'spots', legs: 4, extras: ['whiskers', 'freckles'], colors: C('#E9B872', '#FFF3DC', '#C9703D', '#D99A5B', '#FFF3DC') },
    text: 'Huge ears, tiny wings. Can hear a treasure chest from three hills away.',
    names: ['Sandy', 'Hopper', 'Dusty', 'Biscuit', 'Sahara'],
  },
  {
    id: 'nightbloom', name: 'Nightbloom', element: 'shadow', rarity: 'uncommon', source: 'wild', island: 'lost',
    personalities: ['shy', 'sleepy'], size: 1, flies: true,
    art: { body: 'sleek', head: 'long', horns: 'antlers', ears: 'leaf', wings: 'petal', tail: 'leaf', back: 'leaves', pattern: 'stars', legs: 4, extras: ['flowerCrown'], colors: C('#4B3B8F', '#D9CCFF', '#FF8FD0', '#B06BE0', '#8C78D9', '#2A1A33', '#FF9EE0') },
    text: 'Dozes all day and wakes up to play when the lanterns are lit.',
    names: ['Bloom', 'Violet', 'Jasmine', 'Dusky', 'Orchid'],
  },
  {
    id: 'sorbetta', name: 'Sorbetta', element: 'air', rarity: 'rare', source: 'wild', island: 'skyhaven',
    personalities: ['sleepy', 'friendly'], size: 0.95, flies: true,
    art: { body: 'fluffy', head: 'round', horns: 'unicorn', ears: 'floppy', wings: 'cloud', tail: 'puff', back: 'none', pattern: 'spots', legs: 4, extras: ['cheeks', 'tuft'], colors: C('#FFC4DD', '#FFFFFF', '#7FE0C8', '#FFFFFF', '#FFE08A') },
    text: 'Naps on sunset clouds until it turns the same colour as them.',
    names: ['Sorbet', 'Candy', 'Sundae', 'Peaches', 'Mallow'],
  },
  {
    id: 'runeback', name: 'Runeback', element: 'ancient', rarity: 'rare', source: 'wild', island: 'lost',
    personalities: ['brave', 'sleepy'], size: 1.12, flies: false,
    art: { body: 'stocky', head: 'blunt', horns: 'ram', ears: 'none', wings: 'none', tail: 'club', back: 'plates', pattern: 'swirls', legs: 4, extras: ['beard', 'glowEyes'], colors: C('#4F8F8A', '#E6F5E6', '#FFD86B', '#4F8F8A', '#E8DCC2', '#FFE7A3') },
    text: 'Remembers every story ever told on the island, and some that were not.',
    names: ['Rune', 'Tome', 'Merlin', 'Fable', 'Tortle'],
  },
  {
    id: 'jellydrift', name: 'Jellydrift', element: 'water', rarity: 'epic', source: 'cave', island: 'lost',
    personalities: ['shy', 'curious'], size: 1.1, flies: true,
    art: { body: 'serpent', head: 'round', horns: 'none', ears: 'fin', wings: 'butterfly', tail: 'feather', back: 'fins', pattern: 'stars', legs: 0, extras: ['aura', 'cheeks'], colors: C('#C79BF2', '#FFF0FB', '#7FE8F2', '#FFA6D9', '#FFF0FB', '#2A1A33', '#9BE8F7') },
    text: 'Floats through the air as if it were water. Glows when it is happy.',
    names: ['Jelly', 'Drift', 'Wobble', 'Lagoona', 'Bloop'],
  },
  {
    id: 'thundermane', name: 'Thundermane', element: 'lightning', rarity: 'epic', source: 'cave', island: 'skyhaven',
    personalities: ['brave', 'friendly'], size: 1.15, flies: true,
    art: { body: 'stocky', head: 'cat', horns: 'swept', ears: 'pointy', wings: 'bat', tail: 'bolt', back: 'mane', pattern: 'zigzag', legs: 4, extras: ['fangs'], colors: C('#35509E', '#CFE0FF', '#FFD62E', '#5B7BE0', '#FFE98A') },
    text: 'A big voice and a bigger heart. Purrs like distant thunder.',
    names: ['Roary', 'Storm', 'Rumble', 'Boomer', 'Jolt'],
  },
  {
    id: 'skycrown', name: 'Skycrown', element: 'air', rarity: 'legendary', source: 'monument', island: 'skyhaven',
    personalities: ['brave', 'friendly'], size: 1.3, flies: true,
    art: { body: 'long', head: 'long', horns: 'crown', ears: 'feather', wings: 'feather', tail: 'feather', back: 'mane', pattern: 'none', legs: 4, extras: ['aura', 'gem'], colors: C('#F7FBFF', '#FFE9B8', '#FFC23D', '#8FD0FF', '#FFC23D', '#1D3A6A', '#FFFFFF') },
    text: 'The legendary keeper of Skyhaven. The wind waits for its permission.',
    names: ['Skye', 'Regal', 'Halo', 'Majesty', 'Cirrus'],
  },
];

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
export const speciesById = (id: string) => SPECIES_BY_ID.get(id);

/** Growth points needed to reach the next stage (index = current stage). */
export function growthNeeded(species: SpeciesDef, stage: Stage): number {
  if (stage >= 2) return 0;
  const base = stage === 0 ? 55 : 120;
  return Math.round(base * RARITY[species.rarity].growth);
}
