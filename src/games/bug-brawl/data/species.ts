import type { BasicStyle, ClassId, DodgeStyle, MovementStyle, Stats } from './classes';

/**
 * Every insect in the game: the ones children can collect and fight with, the opponents, and the
 * champions. Each species has original procedural artwork (render/insectArt.ts reads `art`), real
 * facts for the Bug Book, and — if it is playable — its abilities and how it is unlocked.
 *
 * To add a playable insect: add an entry with `playable`, pick a class, abilities from
 * data/abilities.ts and an unlock rule. Everything else (selection screen, bug book, saving,
 * battles) picks it up automatically.
 */

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_INFO: Record<Rarity, { name: string; color: string; ink: string }> = {
  common: { name: 'Common', color: '#8FA3B3', ink: '#fff' },
  uncommon: { name: 'Uncommon', color: '#3DB86B', ink: '#fff' },
  rare: { name: 'Rare', color: '#2F8FE0', ink: '#fff' },
  epic: { name: 'Epic', color: '#9B4DE0', ink: '#fff' },
  legendary: { name: 'Legendary', color: '#F2A300', ink: '#3A2600' },
};

export type BodyPlan = 'beetle' | 'mantis' | 'odonata' | 'bee' | 'ant' | 'hopper';

export interface ArtSpec {
  plan: BodyPlan;
  /** A drawing of its own (render/newInsects.ts) instead of the plan's; the plan still decides how cosmetics fit. */
  figure?: string;
  /** Main body colour. */
  body: string;
  /** Shell / wing-case / thorax colour. */
  shell: string;
  /** Second colour (stripes, spots, horn tips...). */
  accent: string;
  leg: string;
  eye: string;
  /** Wing membrane tint. */
  wing?: string;
  /** Overall length (1 = normal). */
  length?: number;
  /** Beetles: outline of the wing cases. */
  shape?: 'oval' | 'dome' | 'long' | 'shield' | 'broad' | 'round';
  /** Beetles: head weapon. */
  horn?: 'none' | 'rhino' | 'hercules' | 'atlas' | 'stag' | 'titan' | 'snout' | 'nub' | 'goliath' | 'tiger';
  pattern?: 'none' | 'spots' | 'stripes' | 'bands' | 'speckle' | 'glowtail' | 'veins' | 'tail';
  patternColor?: string;
  /** Shiny highlight on the shell. */
  metallic?: boolean;
  /** Fuzzy outline (bees). */
  fuzz?: boolean;
  /** Thin body (wasps, damselflies). */
  slim?: boolean;
  /** Mantis/katydid: leaf-shaped flaps. */
  leafy?: boolean;
  /** Mantis: petal-shaped leg flaps (orchid mantis). */
  petals?: boolean;
  /** Ants: big jaws. Hoppers: spiky legs. */
  bigJaw?: boolean;
  spiky?: boolean;
  /** Long thin antennae (crickets, katydids). */
  longAntennae?: boolean;
  /** Fan antennae (cockchafer). */
  fanAntennae?: boolean;
  /** Paddle legs (whirligig). */
  paddles?: boolean;
  /** Crest on the head (ghost mantis, devil's flower mantis). */
  crest?: boolean;
}

export type UnlockRule =
  | { type: 'start' }
  | { type: 'wins'; n: number }
  | { type: 'tier'; tier: number }
  | { type: 'boss'; boss: string }
  | { type: 'classWins'; cls: ClassId; n: number }
  | { type: 'tokensEarned'; n: number }
  | { type: 'trainerLevel'; n: number }
  | { type: 'achievements'; n: number }
  | { type: 'discover'; n: number };

export interface PlayableInfo {
  /** Multipliers on the class's base stats. */
  stats?: Partial<Record<keyof Stats, number>>;
  special1: string;
  defense: string;
  special2: string;
  unlock: UnlockRule;
  dodge?: Partial<DodgeStyle>;
  movement?: Partial<MovementStyle>;
  /** Changes to the class's basic attack (the stick insect has a very long reach). */
  basic?: Partial<BasicStyle>;
  /** The colour of this insect's attack effects. */
  fxColor: string;
}

export interface SpeciesDef {
  id: string;
  name: string;
  /** Scientific name of the real insect (or the real insect a champion is based on). */
  sci: string;
  /** Real-world type, e.g. "Scarab beetle". */
  kind: string;
  /** Scientific order. */
  order: string;
  cls: ClassId;
  rarity: Rarity;
  /** Size in the arena (1 = an ordinary playable insect). */
  size: number;
  art: ArtSpec;
  description: string;
  facts: string[];
  playable?: PlayableInfo;
  /** Champions (bosses) get their own page in the Bug Book. */
  champion?: boolean;
}

const BEETLES = 'Beetles (Coleoptera)';
const MANTISES = 'Mantises (Mantodea)';
const ODONATA = 'Dragonflies & damselflies (Odonata)';
const BEES = 'Bees, wasps & ants (Hymenoptera)';
const HOPPERS = 'Grasshoppers & crickets (Orthoptera)';
const BUGS = 'True bugs (Hemiptera)';
const BUTTERFLIES = 'Butterflies & moths (Lepidoptera)';
const STICKS = 'Stick & leaf insects (Phasmatodea)';
const LACEWINGS = 'Lacewings & antlions (Neuroptera)';

export const SPECIES: SpeciesDef[] = [
  // =========================================================================================
  // Playable insects
  // =========================================================================================
  {
    id: 'dung-beetle',
    name: 'Dung Beetle',
    sci: 'Scarabaeus sacer',
    kind: 'Scarab beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'common',
    size: 0.9,
    art: { plan: 'beetle', body: '#3B3A4A', shell: '#4A4860', accent: '#8A6A3E', leg: '#2A2936', eye: '#FFFFFF', shape: 'oval', horn: 'nub', metallic: true },
    description: 'A small but super-strong beetle that rolls balls of mud and never, ever gives up.',
    facts: [
      'Some dung beetles find their way at night by looking at the Milky Way!',
      'One kind of dung beetle can pull more than 1,000 times its own weight.',
      'Dung beetles keep fields clean and help make the soil healthy.',
    ],
    playable: { special1: 'ball-roll', defense: 'tough-shell', special2: 'ball-lob', unlock: { type: 'start' }, stats: { hp: 0.95, speed: 1.08 }, fxColor: '#A87B47' },
  },
  {
    id: 'meadow-grasshopper',
    name: 'Meadow Grasshopper',
    sci: 'Pseudochorthippus parallelus',
    kind: 'Grasshopper',
    order: HOPPERS,
    cls: 'scout',
    rarity: 'common',
    size: 0.95,
    art: { plan: 'hopper', body: '#7CC24A', shell: '#5FA236', accent: '#C9E86A', leg: '#4F8A2A', eye: '#FFFFFF', wing: 'rgba(200,230,160,0.5)' },
    description: 'A springy jumper that bounces around the arena and lands with a mighty kick.',
    facts: [
      'Grasshoppers hear with little "ears" on the sides of their tummy.',
      'They sing by rubbing their back legs against their wings.',
      'A grasshopper can jump about 20 times the length of its body!',
    ],
    playable: {
      special1: 'mega-jump',
      defense: 'lightning-reflexes',
      special2: 'kick-volley',
      unlock: { type: 'wins', n: 5 },
      stats: { hp: 1.2, def: 1.2, speed: 0.85, atk: 1.12 },
      dodge: { kind: 'hop', distance: 3.4, duration: 0.42, name: 'Spring Hop', description: 'A huge jump. While you are in the air, nothing can touch you.' },
      movement: { flying: false, hop: true, friction: 10, hover: 0 },
      fxColor: '#9BE04A',
    },
  },
  {
    id: 'honeybee',
    name: 'Honeybee',
    sci: 'Apis mellifera',
    kind: 'Honeybee',
    order: BEES,
    cls: 'support',
    rarity: 'common',
    size: 0.9,
    art: { plan: 'bee', body: '#F2B705', shell: '#5A3A12', accent: '#3A2A12', leg: '#3A2A12', eye: '#FFFFFF', wing: 'rgba(220,240,255,0.6)', fuzz: true, pattern: 'bands' },
    description: 'A friendly, fuzzy helper who stings, shields and heals with sweet honey.',
    facts: [
      'Honeybees do a "waggle dance" to tell their friends where the best flowers are.',
      'A honeybee beats its wings more than 200 times every second. That makes the buzz!',
      'Thousands of bees work together in a hive to make honey.',
    ],
    playable: { special1: 'rapid-sting', defense: 'honey-shield', special2: 'healing-nectar', unlock: { type: 'tier', tier: 2 }, fxColor: '#FFC21A' },
  },
  {
    id: 'bombardier-beetle',
    name: 'Bombardier Beetle',
    sci: 'Brachinus crepitans',
    kind: 'Ground beetle',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'uncommon',
    size: 0.9,
    art: { plan: 'beetle', body: '#E8762E', shell: '#2E5FAE', accent: '#F59A4A', leg: '#D9632A', eye: '#FFFFFF', shape: 'long', horn: 'none', metallic: true },
    description: 'A clever beetle that pops out bursts of colourful foam from its tail. Pop! Fizz!',
    facts: [
      'Bombardier beetles mix two chemicals inside their body to make a hot, popping spray.',
      'They can aim their spray in almost any direction, even over their own back.',
      'You can hear a tiny "pop" when one sprays. (In this game the spray is just harmless colourful foam!)',
    ],
    playable: { special1: 'burst-spray', defense: 'chemical-counter', special2: 'colour-mist', unlock: { type: 'tokensEarned', n: 400 }, fxColor: '#FF7AD9' },
  },
  {
    id: 'leafcutter-ant',
    name: 'Leafcutter Ant',
    sci: 'Atta cephalotes',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'uncommon',
    size: 0.85,
    art: { plan: 'ant', body: '#B5502E', shell: '#9A3F22', accent: '#6FBF4A', leg: '#8A3A1E', eye: '#FFFFFF', bigJaw: true, spiky: true },
    description: 'Carries a leaf like a shield and always brings its colony friends to help.',
    facts: [
      'Leafcutter ants don\'t eat leaves! They use them to grow a fungus garden to eat.',
      'They carry leaf pieces much heavier than themselves.',
      'One leafcutter colony can have millions of ants.',
    ],
    playable: { special1: 'call-reinforcements', defense: 'defensive-formation', special2: 'coordinated-assault', unlock: { type: 'discover', n: 6 }, fxColor: '#6FBF4A' },
  },
  {
    id: 'european-mantis',
    name: 'European Mantis',
    sci: 'Mantis religiosa',
    kind: 'Praying mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'uncommon',
    size: 1,
    art: { plan: 'mantis', body: '#79C24A', shell: '#66AE3C', accent: '#B8E07A', leg: '#5E9E36', eye: '#E4F6B0', wing: 'rgba(190,230,150,0.55)' },
    description: 'The classic praying mantis: lightning-fast claws and a blur of combo strikes.',
    facts: [
      'A mantis can turn its head to look right over its shoulder.',
      'Its spiky front legs are made for grabbing, not praying!',
      'It waits completely still, then strikes faster than you can blink.',
    ],
    playable: { special1: 'blade-flurry', defense: 'parry', special2: 'pounce', unlock: { type: 'wins', n: 10 }, fxColor: '#C8FF7A' },
  },
  {
    id: 'stag-beetle',
    name: 'Stag Beetle',
    sci: 'Lucanus cervus',
    kind: 'Stag beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.05,
    art: { plan: 'beetle', body: '#3A2418', shell: '#6E3A22', accent: '#9E4E2A', leg: '#2E1C12', eye: '#FFFFFF', shape: 'oval', horn: 'stag', metallic: true },
    description: 'A powerful wrestler with giant antler jaws that grabs and flips opponents.',
    facts: [
      'A male stag beetle\'s giant jaws look like a deer\'s antlers.',
      'Males use their jaws to wrestle each other, a bit like sumo!',
      'Stag beetle grubs live inside old rotting wood for several years before they become beetles.',
    ],
    playable: { special1: 'jaw-grapple', defense: 'iron-shell', special2: 'antler-toss', unlock: { type: 'boss', boss: 'great-stag' }, stats: { atk: 1.08, speed: 1.05, hp: 0.95 }, fxColor: '#D98A4A' },
  },
  {
    id: 'damselfly',
    name: 'Azure Damselfly',
    sci: 'Coenagrion puella',
    kind: 'Damselfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'uncommon',
    size: 0.9,
    art: { plan: 'odonata', body: '#3AA8F2', shell: '#2484C9', accent: '#1A2A44', leg: '#1A2A44', eye: '#5BC4FF', wing: 'rgba(220,240,255,0.5)', slim: true, pattern: 'bands', length: 1.05 },
    description: 'A slender, sky-blue flyer that zips straight through opponents on a gust of wind.',
    facts: [
      'Damselflies fold their wings along their body when resting. Dragonflies hold theirs out flat.',
      'A damselfly\'s eyes are spaced far apart, like a hammerhead.',
      'Baby damselflies live underwater before they can fly.',
    ],
    playable: { special1: 'wind-dash', defense: 'lightning-reflexes', special2: 'wing-gust', unlock: { type: 'tier', tier: 3 }, stats: { hp: 1.1, atk: 1.1, def: 1.1 }, fxColor: '#7FD8FF' },
  },
  {
    id: 'bumblebee',
    name: 'Bumblebee',
    sci: 'Bombus terrestris',
    kind: 'Bumblebee',
    order: BEES,
    cls: 'support',
    rarity: 'rare',
    size: 1.05,
    art: { plan: 'bee', body: '#F5C518', shell: '#222222', accent: '#FFFFFF', leg: '#222222', eye: '#FFFFFF', wing: 'rgba(220,235,255,0.55)', fuzz: true, pattern: 'tail', patternColor: '#F7F3E8', shape: 'round' },
    description: 'A big, round, extra-fuzzy bee who boosts the whole team with a happy buzz.',
    facts: [
      'Bumblebees shiver their flight muscles to warm up, so they can fly on chilly days.',
      'They shake flowers with a loud buzz to get the pollen out. It\'s called buzz pollination!',
      'Their fuzzy coat helps keep them warm.',
    ],
    playable: { special1: 'pollen-burst', defense: 'fuzzy-cushion', special2: 'buzz-boost', unlock: { type: 'classWins', cls: 'support', n: 3 }, stats: { hp: 1.1, speed: 0.92 }, fxColor: '#FFE14A' },
  },
  {
    id: 'rhinoceros-beetle',
    name: 'Rhinoceros Beetle',
    sci: 'Xylotrupes ulysses',
    kind: 'Rhinoceros beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.15,
    art: { plan: 'beetle', body: '#2A2A2E', shell: '#5A3A28', accent: '#7A5238', leg: '#1E1E22', eye: '#FFFFFF', shape: 'dome', horn: 'rhino', metallic: true },
    description: 'An absolute tank. A huge horn, an iron shell and a charge that nothing can stop.',
    facts: [
      'Rhinoceros beetles are some of the strongest animals for their size.',
      'Only the males grow the big horn, which they use to wrestle.',
      'Some rhinoceros beetles squeak by rubbing parts of their body together.',
    ],
    playable: { special1: 'horn-charge', defense: 'iron-shell', special2: 'ground-tremor', unlock: { type: 'trainerLevel', n: 8 }, stats: { hp: 1.08, def: 1.08, speed: 0.92 }, fxColor: '#FFB347' },
  },
  {
    id: 'orchid-mantis',
    name: 'Orchid Mantis',
    sci: 'Hymenopus coronatus',
    kind: 'Flower mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'rare',
    size: 0.95,
    art: { plan: 'mantis', body: '#FBE3EE', shell: '#F7C4DA', accent: '#F08DB8', leg: '#F5B5D0', eye: '#FF7FB0', wing: 'rgba(255,220,240,0.55)', petals: true },
    description: 'Disguised as a pink orchid flower, it springs out in a burst of petals.',
    facts: [
      'The orchid mantis looks just like a pink-and-white orchid flower.',
      'Other insects fly right up to it, thinking it\'s a real flower!',
      'Its legs have flaps shaped like flower petals.',
    ],
    playable: { special1: 'petal-pounce', defense: 'flower-disguise', special2: 'hunting-frenzy', unlock: { type: 'boss', boss: 'garden-mantis' }, stats: { speed: 1.05, def: 1.05 }, fxColor: '#FF9BD0' },
  },
  {
    id: 'weaver-ant',
    name: 'Weaver Ant',
    sci: 'Oecophylla smaragdina',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'rare',
    size: 0.85,
    art: { plan: 'ant', body: '#E89A3A', shell: '#D9822A', accent: '#7FD05A', leg: '#C9762A', eye: '#FFFFFF', slim: true },
    description: 'A clever builder who sets sticky silk traps and calls a squad of leaf-stitching friends.',
    facts: [
      'Weaver ants build their nests by stitching leaves together with silk.',
      'The silk comes from their babies (larvae), which the workers hold like tiny glue sticks!',
      'They make chains of ants to pull leaves together.',
    ],
    playable: { special1: 'silk-trap', defense: 'defensive-formation', special2: 'weaver-squad', unlock: { type: 'classWins', cls: 'tactician', n: 4 }, stats: { speed: 1.08, def: 0.95 }, fxColor: '#FFF2C2' },
  },
  {
    id: 'mason-bee',
    name: 'Mason Bee',
    sci: 'Osmia bicornis',
    kind: 'Solitary bee',
    order: BEES,
    cls: 'support',
    rarity: 'rare',
    size: 0.85,
    art: { plan: 'bee', body: '#C2662E', shell: '#2E2A3A', accent: '#3A2A20', leg: '#2E2A3A', eye: '#FFFFFF', wing: 'rgba(200,210,240,0.55)', fuzz: true, pattern: 'none', metallic: true },
    description: 'A tiny builder bee who flicks sticky mud pellets and builds a cosy healing nest.',
    facts: [
      'Mason bees build the walls of their nests out of mud, like tiny builders!',
      'Each mason bee mum builds her own nest. There is no hive.',
      'They are brilliant at pollinating fruit trees like apples.',
    ],
    playable: { special1: 'mud-pellet', defense: 'mud-nest', special2: 'pollen-burst', unlock: { type: 'achievements', n: 8 }, stats: { atk: 1.08, hp: 0.95 }, fxColor: '#B07A4A' },
  },
  {
    id: 'tiger-beetle',
    name: 'Tiger Beetle',
    sci: 'Cicindela campestris',
    kind: 'Tiger beetle',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'rare',
    size: 0.9,
    art: { plan: 'beetle', body: '#1E9E5A', shell: '#22B868', accent: '#F4E8B0', leg: '#8A5A3A', eye: '#FFFFFF', shape: 'long', horn: 'tiger', metallic: true, pattern: 'spots', patternColor: '#F4E8B0' },
    description: 'A super-sprinter that kicks up sand and dashes back and forth faster than the eye can follow.',
    facts: [
      'Tiger beetles are among the fastest-running insects in the world.',
      'They run so fast their eyes can\'t keep up, so they stop for a moment to look again!',
      'They have long legs and big curved jaws for hunting.',
    ],
    playable: {
      special1: 'sand-kick',
      defense: 'sprint-away',
      special2: 'speed-strike',
      unlock: { type: 'tokensEarned', n: 2000 },
      stats: { speed: 1.25, hp: 0.92 },
      dodge: { kind: 'dash', distance: 3.2, duration: 0.22, cooldown: 0.75, name: 'Sprint', description: 'A super-speedy sprint that dodges attacks.' },
      fxColor: '#F4D890',
    },
  },
  {
    id: 'whirligig-beetle',
    name: 'Whirligig Beetle',
    sci: 'Gyrinus substriatus',
    kind: 'Whirligig beetle',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'epic',
    size: 0.9,
    art: { plan: 'beetle', body: '#1E2A3A', shell: '#2A3E5A', accent: '#8AD0FF', leg: '#E0A040', eye: '#FFFFFF', shape: 'oval', horn: 'none', metallic: true, paddles: true },
    description: 'Spins in dizzy circles, sending out ripples and bubbles in every direction.',
    facts: [
      'Whirligig beetles zoom round in circles on top of the water.',
      'Their eyes are split in two: one half looks above the water and the other half looks under it!',
      'They swim with flat, paddle-shaped legs.',
    ],
    playable: { special1: 'ripple-ring', defense: 'smoke-screen', special2: 'spin-burst', unlock: { type: 'boss', boss: 'crimson-hornet' }, stats: { hp: 1.05, def: 1.1 }, fxColor: '#8AD0FF' },
  },
  {
    id: 'bulldog-ant',
    name: 'Bulldog Ant',
    sci: 'Myrmecia gulosa',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'epic',
    size: 1,
    art: { plan: 'ant', body: '#C2302A', shell: '#2A1A1A', accent: '#F2C230', leg: '#B22A22', eye: '#FFFFFF', bigJaw: true },
    description: 'A big, bold ant with huge jaws who powers up and leads the charge.',
    facts: [
      'Bulldog ants are big ants from Australia with huge eyes and long jaws.',
      'They have brilliant eyesight for an ant.',
      'Some kinds of bulldog ant can even jump!',
    ],
    playable: { special1: 'jaw-snap', defense: 'strength-boost', special2: 'coordinated-strike', unlock: { type: 'tier', tier: 5 }, stats: { atk: 1.12, hp: 1.05 }, fxColor: '#FFD04A' },
  },
  {
    id: 'emperor-dragonfly',
    name: 'Emperor Dragonfly',
    sci: 'Anax imperator',
    kind: 'Dragonfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'epic',
    size: 1.1,
    art: { plan: 'odonata', body: '#3FA0E8', shell: '#5CC45A', accent: '#1A2A44', leg: '#1A2A44', eye: '#4ACF7A', wing: 'rgba(215,240,255,0.5)', pattern: 'stripes', patternColor: '#1A2A44', length: 1.25 },
    description: 'The emperor of the skies. Almost impossible to catch, it dives from above in a flash.',
    facts: [
      'The emperor is one of the biggest dragonflies in Europe.',
      'Dragonflies can fly forwards, backwards, sideways and even hover in one spot.',
      'Their huge eyes can see almost all the way around them.',
    ],
    playable: { special1: 'aerial-dive', defense: 'lightning-reflexes', special2: 'sky-strike', unlock: { type: 'boss', boss: 'giant-dragonfly' }, stats: { atk: 1.08, hp: 1.05 }, fxColor: '#9AF0FF' },
  },
  {
    id: 'devils-flower-mantis',
    name: "Devil's Flower Mantis",
    sci: 'Idolomantis diabolica',
    kind: 'Flower mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'epic',
    size: 1.15,
    art: { plan: 'mantis', body: '#D8D0B0', shell: '#B8B08A', accent: '#E8403A', leg: '#A8A07A', eye: '#F2E8C0', wing: 'rgba(240,230,200,0.5)', crest: true, leafy: true, patternColor: '#3A5ADF' },
    description: 'One of the biggest mantises of all, with a dazzling display and perfect slashes.',
    facts: [
      'The devil\'s flower mantis is one of the largest mantises in the world.',
      'When it feels scared, it flashes bright red, blue and white colours on its front legs.',
      'It lives in East Africa and looks like a dried-up flower.',
    ],
    playable: { special1: 'precision-slash', defense: 'startle-display', special2: 'double-strike', unlock: { type: 'tier', tier: 6 }, stats: { atk: 1.1, hp: 1.05 }, fxColor: '#FF6A6A' },
  },
  {
    id: 'hercules-beetle',
    name: 'Hercules Beetle',
    sci: 'Dynastes hercules',
    kind: 'Rhinoceros beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'legendary',
    size: 1.3,
    art: { plan: 'beetle', body: '#1E1A1A', shell: '#C8B060', accent: '#2A2420', leg: '#1E1A1A', eye: '#FFFFFF', shape: 'dome', horn: 'hercules', metallic: true, pattern: 'speckle', patternColor: '#3A3020', length: 1.1 },
    description: 'A legendary giant with a pincer horn and a titan charge. The champion of champions.',
    facts: [
      'The Hercules beetle is one of the longest beetles in the world: up to 17 cm with its horn!',
      'Its olive wing cases can turn dark when the air is damp.',
      'Males use their pincer horn to lift and toss rival beetles.',
    ],
    playable: { special1: 'titan-charge', defense: 'iron-shell', special2: 'pincer-crush', unlock: { type: 'boss', boss: 'ancient-rhino' }, stats: { hp: 1.12, atk: 1.12, def: 1.08, speed: 0.95 }, fxColor: '#FFD86A' },
  },
  {
    id: 'swallowtail',
    name: 'Swallowtail Butterfly',
    sci: 'Papilio machaon',
    kind: 'Butterfly',
    order: BUTTERFLIES,
    cls: 'scout',
    rarity: 'rare',
    size: 1.05,
    art: { plan: 'bee', figure: 'swallowtail', body: '#2A2230', shell: '#FFE169', accent: '#4E8FF0', leg: '#2A2230', eye: '#FFFFFF', wing: '#FFE169' },
    description: 'A dazzling butterfly that leaves a wing-shaped decoy behind and flutters out of danger.',
    facts: [
      'Butterflies taste with their feet!',
      'A swallowtail caterpillar pops out a smelly orange horn to scare birds away.',
      'The little tails on its wings make birds peck at the wrong end, so the butterfly can escape.',
    ],
    playable: { special1: 'rainbow-scales', defense: 'wing-decoy', special2: 'flutter-ring', unlock: { type: 'wins', n: 15 }, stats: { hp: 1.08, atk: 1.04, speed: 0.96 }, fxColor: '#FFD84A' },
  },
  {
    id: 'stick-insect',
    name: 'Stick Insect',
    sci: 'Carausius morosus',
    kind: 'Stick insect',
    order: STICKS,
    cls: 'attacker',
    rarity: 'rare',
    size: 1.1,
    art: { plan: 'mantis', figure: 'stick', body: '#8FA35A', shell: '#7A6A3E', accent: '#B8C47A', leg: '#7A8A4A', eye: '#FFFFFF' },
    description: 'Stand still and it vanishes! Then its long, long arms poke from further away than anyone.',
    facts: [
      'There are more than 3,000 kinds of stick insect.',
      'The longest insect in the world is a stick insect from China. It is more than 60 cm long with its legs stretched out!',
      'Stick insects sway as they walk, so they look like a twig in the breeze.',
    ],
    playable: { special1: 'twig-poke', defense: 'vanish', special2: 'branch-sweep', unlock: { type: 'discover', n: 14 }, stats: { hp: 1.14, atkSpeed: 0.78, atk: 1.1, speed: 0.86 }, basic: { reach: 2.3, lunge: 0.15 }, fxColor: '#B8D86A' },
  },
  {
    id: 'pond-skater',
    name: 'Pond Skater',
    sci: 'Gerris lacustris',
    kind: 'Water strider',
    order: BUGS,
    cls: 'scout',
    rarity: 'epic',
    size: 0.95,
    art: { plan: 'beetle', figure: 'skater', body: '#5A4E46', shell: '#7A6A5C', accent: '#C8B49A', leg: '#3E342E', eye: '#FFFFFF' },
    description: 'Glides across the ground as if it were ice, and sends out ripples that trip others up.',
    facts: [
      'Tiny water-hating hairs on its feet let a pond skater stand on water without getting wet.',
      'It feels ripples with its legs to find out where things land on the water.',
      'A few kinds of water strider live far out on the open sea. Hardly any other insects do!',
    ],
    playable: { special1: 'ripple-trip', defense: 'surface-skim', special2: 'skate-dash', unlock: { type: 'tier', tier: 7 }, movement: { flying: false, hover: 0, friction: 2.6, accel: 34 }, dodge: { name: 'Glide', description: 'A long, smooth slide. Dodges everything.' }, stats: { hp: 1.16, atk: 1.12, speed: 0.98 }, fxColor: '#8AE0FF' },
  },
  {
    id: 'cicada',
    name: 'Cicada',
    sci: 'Cicadidae (a big family)',
    kind: 'Cicada',
    order: BUGS,
    cls: 'tactician',
    rarity: 'epic',
    size: 1.05,
    art: { plan: 'beetle', figure: 'cicada', body: '#3E7A4A', shell: '#2E5A3A', accent: '#E8C04A', leg: '#2E4A34', eye: '#E8503A', wing: 'rgba(225,245,235,0.6)' },
    description: 'Hold the button to build up its song, then blast everyone with a wave of sound!',
    facts: [
      'Cicadas are some of the loudest insects in the world.',
      'Some cicadas in North America live underground for 17 years before they come out.',
      'A young cicada climbs up a tree and wriggles out of its old skin, leaving an empty shell behind.',
    ],
    playable: { special1: 'summer-song', defense: 'old-skin', special2: 'cicada-chorus', unlock: { type: 'boss', boss: 'water-bug' }, stats: { hp: 1.04 }, fxColor: '#FFD24A' },
  },
  {
    id: 'mole-cricket',
    name: 'Mole Cricket',
    sci: 'Gryllotalpa gryllotalpa',
    kind: 'Cricket',
    order: HOPPERS,
    cls: 'tank',
    rarity: 'epic',
    size: 1.12,
    art: { plan: 'beetle', figure: 'mole', body: '#8A5A36', shell: '#6E4426', accent: '#D8A878', leg: '#9A683E', eye: '#FFFFFF' },
    description: 'A velvety digger who dives underground and pops up right under its opponent.',
    facts: [
      'A mole cricket\'s front legs are shaped like little shovels.',
      'It can dig, swim and fly!',
      'The male digs a burrow shaped like a trumpet to make his song louder.',
    ],
    playable: { special1: 'burrow-bop', defense: 'mud-armour', special2: 'tunnel-quake', unlock: { type: 'boss', boss: 'antlion' }, stats: { hp: 0.96, speed: 1.12, def: 0.94 }, fxColor: '#D8A060' },
  },
  {
    id: 'luna-moth',
    name: 'Luna Moth',
    sci: 'Actias luna',
    kind: 'Silk moth',
    order: BUTTERFLIES,
    cls: 'support',
    rarity: 'legendary',
    size: 1.15,
    art: { plan: 'bee', figure: 'luna', body: '#F4F0E4', shell: '#A5EBB4', accent: '#7A4A8A', leg: '#B06AA0', eye: '#FFFFFF', wing: '#A5EBB4', fuzz: true },
    description: 'A gentle moth as green as moonlight. Its swirling glow makes opponents miss.',
    facts: [
      'A grown-up luna moth has no working mouth. It never eats, and lives for only about a week.',
      'The long tails on its wings flutter as it flies and confuse hungry bats.',
      'Its feathery antennae can smell other luna moths from far away.',
    ],
    playable: { special1: 'moonlight-swirl', defense: 'moon-veil', special2: 'lullaby-dust', unlock: { type: 'tier', tier: 9 }, stats: { hp: 1.06, atk: 1.04 }, fxColor: '#B8F8D0' },
  },

  // =========================================================================================
  // Opponent species (discover them in battle)
  // =========================================================================================
  {
    id: 'garden-ant',
    name: 'Black Garden Ant',
    sci: 'Lasius niger',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'common',
    size: 0.7,
    art: { plan: 'ant', body: '#2E2A30', shell: '#3A3640', accent: '#6A6470', leg: '#26222A', eye: '#FFFFFF' },
    description: 'A busy little worker who rushes in with quick bites.',
    facts: ['Ants smell and talk to each other with their antennae.', 'A black garden ant queen can live for more than 20 years!', 'On warm summer days, winged ants fly out to start new colonies.'],
  },
  {
    id: 'ladybird',
    name: 'Seven-spot Ladybird',
    sci: 'Coccinella septempunctata',
    kind: 'Ladybird beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'common',
    size: 0.72,
    art: { plan: 'beetle', body: '#1E1E22', shell: '#E8302A', accent: '#FFFFFF', leg: '#1E1E22', eye: '#FFFFFF', shape: 'round', horn: 'none', pattern: 'spots', patternColor: '#1E1E22' },
    description: 'A round, spotty little beetle who tucks into its shell.',
    facts: ['Bright red and black tells birds: "I taste horrible!"', 'One ladybird can eat thousands of aphids in its life, which helps gardens.', 'When scared, ladybirds ooze a bad-tasting yellow liquid from their leg joints.'],
  },
  {
    id: 'field-cricket',
    name: 'Field Cricket',
    sci: 'Gryllus campestris',
    kind: 'Cricket',
    order: HOPPERS,
    cls: 'scout',
    rarity: 'common',
    size: 0.78,
    art: { plan: 'hopper', body: '#2A2420', shell: '#3A2E26', accent: '#E8B040', leg: '#3A2E26', eye: '#FFFFFF', longAntennae: true, wing: 'rgba(120,100,80,0.5)' },
    description: 'A chirpy, jumpy cricket that hops all over the place.',
    facts: ['Only male crickets chirp. They rub their wings together to do it.', 'A cricket\'s ears are on its front legs!', 'Crickets chirp faster when the weather is warmer.'],
  },
  {
    id: 'shield-bug',
    name: 'Green Shield Bug',
    sci: 'Palomena prasina',
    kind: 'Shield bug',
    order: BUGS,
    cls: 'ranged',
    rarity: 'common',
    size: 0.78,
    art: { plan: 'beetle', body: '#4E9A2E', shell: '#62B23A', accent: '#A8D86A', leg: '#3E7A22', eye: '#FFFFFF', shape: 'shield', horn: 'none', pattern: 'speckle', patternColor: '#4A8A2A' },
    description: 'A shield-shaped bug that puffs out smelly (but harmless) clouds.',
    facts: ['Shield bugs are named after their shape, like a knight\'s shield.', 'They make a smelly liquid to put off birds, so people call them stink bugs.', 'Green shield bugs turn bronze-brown in autumn.'],
  },
  {
    id: 'garden-chafer',
    name: 'Garden Chafer',
    sci: 'Phyllopertha horticola',
    kind: 'Scarab beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'common',
    size: 0.85,
    art: { plan: 'beetle', body: '#2E6A4A', shell: '#B8763A', accent: '#3A8A5A', leg: '#2E4A3A', eye: '#FFFFFF', shape: 'oval', horn: 'none', metallic: true },
    description: 'A sturdy little scarab with a shiny green head and a rumbling charge.',
    facts: ['Garden chafers have shiny green heads and brown wing cases.', 'Their grubs live underground and munch on grass roots.', 'They often fly on sunny days in early summer.'],
  },
  {
    id: 'common-wasp',
    name: 'Common Wasp',
    sci: 'Vespula vulgaris',
    kind: 'Wasp',
    order: BEES,
    cls: 'attacker',
    rarity: 'common',
    size: 0.82,
    art: { plan: 'bee', body: '#F7D21E', shell: '#1E1E22', accent: '#1E1E22', leg: '#F2C21E', eye: '#3A2A20', wing: 'rgba(210,220,240,0.55)', slim: true, pattern: 'bands' },
    description: 'A buzzy, zippy flyer that dives in to sting.',
    facts: ['Wasps make paper by chewing wood and mixing it with spit!', 'Wasps help gardeners by eating caterpillars and other pests.', 'Their nests are made of paper and can hold thousands of wasps.'],
  },
  {
    id: 'click-beetle',
    name: 'Click Beetle',
    sci: 'Agrypnus murinus',
    kind: 'Click beetle',
    order: BEETLES,
    cls: 'scout',
    rarity: 'uncommon',
    size: 0.85,
    art: { plan: 'beetle', body: '#5A4A3A', shell: '#7A6450', accent: '#A8927A', leg: '#4A3A2A', eye: '#FFFFFF', shape: 'long', horn: 'none', pattern: 'speckle', patternColor: '#9A8670' },
    description: 'CLICK! It flips into the air when you least expect it.',
    facts: ['When a click beetle is stuck on its back, it flips into the air with a loud CLICK.', 'It can flip itself many times its own body length.', 'It uses a special hinge between its body parts like a spring.'],
  },
  {
    id: 'acorn-weevil',
    name: 'Acorn Weevil',
    sci: 'Curculio glandium',
    kind: 'Weevil',
    order: BEETLES,
    cls: 'tank',
    rarity: 'uncommon',
    size: 0.85,
    art: { plan: 'beetle', body: '#8A6A4A', shell: '#A8845A', accent: '#C8A47A', leg: '#7A5A3A', eye: '#FFFFFF', shape: 'round', horn: 'snout', pattern: 'speckle', patternColor: '#7A5A3A' },
    description: 'A patient beetle with an enormously long snout for poking.',
    facts: ['An acorn weevil\'s snout can be as long as its whole body!', 'The mother drills a tiny hole into an acorn with her snout to lay an egg inside.', 'Weevils are a kind of beetle. There are many thousands of kinds.'],
  },
  {
    id: 'firefly',
    name: 'Firefly',
    sci: 'Lampyris noctiluca',
    kind: 'Firefly (glow-worm beetle)',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'uncommon',
    size: 0.85,
    art: { plan: 'beetle', body: '#3A3020', shell: '#5A4A2E', accent: '#E8402A', leg: '#2A2218', eye: '#FFFFFF', shape: 'long', horn: 'none', pattern: 'glowtail', patternColor: '#E8FF6A' },
    description: 'A glowing beetle that fires little sparks of light.',
    facts: ['Fireflies make their own cold light. It\'s called bioluminescence.', 'Each kind of firefly flashes its own pattern to find friends.', 'Fireflies are not flies at all: they are beetles!'],
  },
  {
    id: 'cockchafer',
    name: 'Cockchafer',
    sci: 'Melolontha melolontha',
    kind: 'Scarab beetle (May bug)',
    order: BEETLES,
    cls: 'tank',
    rarity: 'uncommon',
    size: 1.0,
    art: { plan: 'beetle', body: '#2A2420', shell: '#B87A3A', accent: '#F2E8D8', leg: '#8A5A2E', eye: '#FFFFFF', shape: 'oval', horn: 'none', fanAntennae: true, pattern: 'stripes', patternColor: '#F2E8D8' },
    description: 'A big, buzzing May bug with fan-shaped antennae and a heavy charge.',
    facts: ['Male cockchafers have fan-like antennae with seven little "leaves".', 'Their grubs spend three or four years underground before becoming beetles.', 'They are also called May bugs because they appear in late spring.'],
  },
  {
    id: 'wood-ant',
    name: 'Red Wood Ant',
    sci: 'Formica rufa',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'uncommon',
    size: 0.85,
    art: { plan: 'ant', body: '#B8482A', shell: '#2A2220', accent: '#E87A4A', leg: '#2A2220', eye: '#FFFFFF', bigJaw: true },
    description: 'A forest sergeant that calls in a whole squad of ant friends.',
    facts: ['Red wood ants build huge mounds out of pine needles.', 'They spray a sour liquid called formic acid to protect their nest.', 'Some wood ant nests hold hundreds of thousands of ants.'],
  },
  {
    id: 'katydid',
    name: 'Leaf Katydid',
    sci: 'Pterophylla camellifolia',
    kind: 'Katydid (bush cricket)',
    order: HOPPERS,
    cls: 'scout',
    rarity: 'uncommon',
    size: 0.95,
    art: { plan: 'hopper', body: '#5ABF4A', shell: '#4AAE3A', accent: '#8AD86A', leg: '#3E9A2E', eye: '#FFFFFF', longAntennae: true, leafy: true, wing: 'rgba(120,200,100,0.7)' },
    description: 'A leaf with legs! It hides in plain sight, then hops in to strike.',
    facts: ['Many katydids look exactly like leaves, veins and all!', 'Katydids are named after their song, which sounds like "katy-did".', 'Like crickets, they have ears on their front legs.'],
  },
  {
    id: 'common-darter',
    name: 'Common Darter',
    sci: 'Sympetrum striolatum',
    kind: 'Dragonfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'uncommon',
    size: 0.9,
    art: { plan: 'odonata', body: '#E8502A', shell: '#C8402A', accent: '#2A1A1A', leg: '#2A1A1A', eye: '#C84A2A', wing: 'rgba(255,230,210,0.45)', length: 1.0 },
    description: 'A red dragonfly that darts in and out faster than you can turn.',
    facts: ['Darters wait on a perch, then dart out to catch flying insects.', 'Male common darters turn bright red as they grow up.', 'You can see them flying late into autumn.'],
  },
  {
    id: 'red-tailed-bumblebee',
    name: 'Red-tailed Bumblebee',
    sci: 'Bombus lapidarius',
    kind: 'Bumblebee',
    order: BEES,
    cls: 'support',
    rarity: 'uncommon',
    size: 1.0,
    art: { plan: 'bee', body: '#1E1E22', shell: '#1E1E22', accent: '#FFFFFF', leg: '#1E1E22', eye: '#FFFFFF', wing: 'rgba(220,235,255,0.55)', fuzz: true, pattern: 'tail', patternColor: '#F26A2A', shape: 'round' },
    description: 'A big, velvet-black bee with a fiery tail who heals itself with nectar.',
    facts: ['Red-tailed bumblebee queens are black with a bright orange-red tail.', 'They love yellow flowers like dandelions and buttercups.', 'They nest underground or under stones.'],
  },
  {
    id: 'paper-wasp',
    name: 'Paper Wasp',
    sci: 'Polistes dominula',
    kind: 'Wasp',
    order: BEES,
    cls: 'attacker',
    rarity: 'uncommon',
    size: 0.95,
    art: { plan: 'bee', body: '#F2B81E', shell: '#1E1E22', accent: '#1E1E22', leg: '#F2A81E', eye: '#3A2A20', wing: 'rgba(230,200,150,0.5)', slim: true, pattern: 'bands', length: 1.1 },
    description: 'A long-legged wasp that strikes fast from the air.',
    facts: ['Paper wasps build open nests shaped like upside-down umbrellas.', 'Some paper wasps can recognise each other\'s faces!', 'They fly with their long legs dangling below them.'],
  },
  {
    id: 'rose-chafer',
    name: 'Rose Chafer',
    sci: 'Cetonia aurata',
    kind: 'Scarab beetle',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'uncommon',
    size: 0.9,
    art: { plan: 'beetle', body: '#2AA85A', shell: '#3ACB6A', accent: '#E8F8D8', leg: '#1E7A3E', eye: '#FFFFFF', shape: 'broad', horn: 'none', metallic: true, pattern: 'speckle', patternColor: '#E8F8D8' },
    description: 'A shimmering green beetle that flings pollen bombs from flower to flower.',
    facts: ['Rose chafers shine bright metallic green, like a jewel.', 'Unlike most beetles, they can fly with their hard wing cases closed.', 'They love to feed on roses and other flowers.'],
  },
  {
    id: 'ghost-mantis',
    name: 'Ghost Mantis',
    sci: 'Phyllocrania paradoxa',
    kind: 'Mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'rare',
    size: 0.95,
    art: { plan: 'mantis', body: '#8A6A3A', shell: '#7A5A2E', accent: '#B8945A', leg: '#6A4E28', eye: '#E8D8A8', wing: 'rgba(200,170,120,0.6)', leafy: true, crest: true },
    description: 'A spooky-looking mantis disguised as a crumpled dead leaf.',
    facts: ['The ghost mantis looks just like a crumpled, dried-up leaf.', 'It has a leaf-shaped crest on top of its head.', 'It sways gently, like a leaf blowing in the breeze.'],
  },
  {
    id: 'army-ant',
    name: 'Army Ant',
    sci: 'Eciton burchellii',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'rare',
    size: 1.0,
    art: { plan: 'ant', body: '#8A4A2A', shell: '#5A2E1A', accent: '#E8C89A', leg: '#7A3E22', eye: '#FFFFFF', bigJaw: true, spiky: true },
    description: 'The captain of a marching army. It never fights without its soldiers.',
    facts: ['Army ants don\'t build nests. They march through the forest in huge columns.', 'They link their bodies together to build living bridges!', 'Soldiers have giant hook-shaped jaws.'],
  },
  {
    id: 'helicopter-damselfly',
    name: 'Helicopter Damselfly',
    sci: 'Megaloprepus caerulatus',
    kind: 'Damselfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'rare',
    size: 1.1,
    art: { plan: 'odonata', body: '#2A3A6A', shell: '#3A4A8A', accent: '#FFFFFF', leg: '#1A2244', eye: '#3A5ADF', wing: 'rgba(230,240,255,0.5)', slim: true, pattern: 'bands', patternColor: '#FFFFFF', length: 1.4 },
    description: 'A giant jungle damselfly whose wings spin like helicopter blades.',
    facts: ['One of the biggest damselflies in the world: its wings can be 19 cm across!', 'It hovers like a helicopter in the rainforest.', 'Its wingtips have bright white and blue patches.'],
  },
  {
    id: 'goliath-beetle',
    name: 'Goliath Beetle',
    sci: 'Goliathus goliatus',
    kind: 'Scarab beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.25,
    art: { plan: 'beetle', body: '#1E1E1E', shell: '#F2F0E8', accent: '#1E1E1E', leg: '#2A2A2A', eye: '#FFFFFF', shape: 'broad', horn: 'goliath', pattern: 'stripes', patternColor: '#1E1E1E' },
    description: 'A jungle heavyweight with a striped back and a thundering charge.',
    facts: ['Goliath beetles are some of the heaviest insects in the world.', 'Their grubs can weigh as much as 100 grams, as heavy as a big apple!', 'Males have a Y-shaped horn on their head.'],
  },
  {
    id: 'jewel-beetle',
    name: 'Jewel Beetle',
    sci: 'Chrysochroa fulminans',
    kind: 'Jewel beetle',
    order: BEETLES,
    cls: 'ranged',
    rarity: 'rare',
    size: 1.0,
    art: { plan: 'beetle', body: '#2AC88A', shell: '#3A8AE8', accent: '#E84AC8', leg: '#2A6A8A', eye: '#FFFFFF', shape: 'long', horn: 'none', metallic: true, pattern: 'stripes', patternColor: '#E84AC8' },
    description: 'A shimmering, rainbow beetle that fires dazzling beams of reflected light.',
    facts: ['Jewel beetles shimmer because tiny layers in their shell bend the light.', 'Some jewel beetles can sense forest fires from far away.', 'People have used their shiny wing cases as jewellery for hundreds of years.'],
  },
  {
    id: 'giant-weta',
    name: 'Giant Weta',
    sci: 'Deinacrida heteracantha',
    kind: 'Weta',
    order: HOPPERS,
    cls: 'tank',
    rarity: 'rare',
    size: 1.2,
    art: { plan: 'hopper', body: '#8A5A2E', shell: '#6A4422', accent: '#C89A5A', leg: '#7A4E26', eye: '#FFFFFF', longAntennae: true, spiky: true, length: 1.1 },
    description: 'A spiky-legged giant from Aotearoa New Zealand. Heavy, tough and stubborn.',
    facts: ['Giant weta live only in New Zealand.', 'They are some of the heaviest insects in the world. Some weigh more than a sparrow!', 'Weta have been around since the time of the dinosaurs.'],
  },
  {
    id: 'atlas-beetle',
    name: 'Atlas Beetle',
    sci: 'Chalcosoma atlas',
    kind: 'Rhinoceros beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.2,
    art: { plan: 'beetle', body: '#1A2A22', shell: '#2A4A3A', accent: '#3A6A4A', leg: '#1A2218', eye: '#FFFFFF', shape: 'dome', horn: 'atlas', metallic: true },
    description: 'A three-horned giant with a shiny bronze-green shell. A real fortress.',
    facts: ['Male atlas beetles have three horns: two from their shoulders and one from the head.', 'They live in the rainforests of Southeast Asia.', 'Their shells shine with a metallic green-bronze colour.'],
  },
  {
    id: 'titan-beetle',
    name: 'Titan Beetle',
    sci: 'Titanus giganteus',
    kind: 'Longhorn beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'epic',
    size: 1.3,
    art: { plan: 'beetle', body: '#3A2418', shell: '#5A3420', accent: '#7A4A2A', leg: '#2A1A10', eye: '#FFFFFF', shape: 'long', horn: 'titan', metallic: true, longAntennae: true, length: 1.15 },
    description: 'One of the biggest beetles on Earth, with jaws strong enough to snap a pencil.',
    facts: ['The titan beetle is one of the largest beetles in the world, about 16 cm long.', 'Its jaws are said to be strong enough to snap a pencil in half.', 'When disturbed, it hisses to warn other animals away.'],
  },

  // =========================================================================================
  // Champions
  // =========================================================================================
  {
    id: 'great-stag',
    name: 'The Great Stag Beetle',
    sci: 'Lucanus cervus',
    kind: 'Champion stag beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'legendary',
    size: 1.7,
    champion: true,
    art: { plan: 'beetle', body: '#2A1A10', shell: '#8A3A1E', accent: '#E8B040', leg: '#22140C', eye: '#FFE8A0', shape: 'oval', horn: 'stag', metallic: true },
    description: 'Champion of the Backyard Garden. A giant wrestler with enormous golden-tipped antlers.',
    facts: ['Stag beetles are among the biggest beetles in Britain and Europe.', 'They can fly on warm summer evenings, buzzing like tiny helicopters.', 'Adult stag beetles live only a few weeks, but spend years growing as grubs.'],
  },
  {
    id: 'garden-mantis',
    name: 'The Garden Mantis',
    sci: 'Tenodera sinensis',
    kind: 'Champion mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'legendary',
    size: 1.8,
    champion: true,
    art: { plan: 'mantis', body: '#8AB84A', shell: '#6E9A36', accent: '#E8D86A', leg: '#5E8A2E', eye: '#F2F0A0', wing: 'rgba(200,220,150,0.6)', length: 1.1 },
    description: 'Champion of the Forest Floor. Patient, precise and blindingly fast.',
    facts: ['A praying mantis has just one ear, in the middle of its body, between its back legs.', 'Mantises can see in 3D, just like you.', 'Baby mantises hatch from a foamy egg case, hundreds at a time.'],
  },
  {
    id: 'crimson-hornet',
    name: 'The Crimson Hornet',
    sci: 'Vespa crabro',
    kind: 'Champion hornet',
    order: BEES,
    cls: 'attacker',
    rarity: 'legendary',
    size: 1.8,
    champion: true,
    art: { plan: 'bee', body: '#E8B020', shell: '#A8281E', accent: '#5A1A10', leg: '#A8281E', eye: '#3A1A10', wing: 'rgba(255,200,170,0.5)', slim: true, pattern: 'bands', length: 1.15 },
    description: 'Champion of the Flower Meadow. A huge red-and-gold hornet that rules the skies.',
    facts: ['The European hornet is the biggest wasp in Europe.', 'Unlike most wasps, hornets often fly at night too.', 'Hornets are usually calmer than smaller wasps, unless their nest is disturbed.'],
  },
  {
    id: 'giant-dragonfly',
    name: 'The Giant Dragonfly',
    sci: 'Meganeura monyi (an ancient relative)',
    kind: 'Champion dragonfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'legendary',
    size: 2.0,
    champion: true,
    art: { plan: 'odonata', body: '#2A8A7A', shell: '#3AB8A0', accent: '#F2D04A', leg: '#1A3A3A', eye: '#E84A3A', wing: 'rgba(200,255,240,0.45)', pattern: 'stripes', patternColor: '#F2D04A', length: 1.5 },
    description: 'Champion of the Jungle Clearing. A giant from long, long ago, with storm-fast wings.',
    facts: ['About 300 million years ago, giant dragonfly relatives had wings 70 cm across!', 'Dragonflies were around long before the dinosaurs.', 'A dragonfly catches most of the insects it chases.'],
  },
  {
    id: 'ancient-rhino',
    name: 'The Ancient Rhinoceros Beetle',
    sci: 'Megasoma actaeon',
    kind: 'Legendary champion',
    order: BEETLES,
    cls: 'tank',
    rarity: 'legendary',
    size: 2.3,
    champion: true,
    art: { plan: 'beetle', body: '#1A1A14', shell: '#3A3A2A', accent: '#6ACB5A', leg: '#14140E', eye: '#B8FF8A', shape: 'dome', horn: 'hercules', metallic: true, pattern: 'speckle', patternColor: '#5AAA4A', length: 1.15 },
    description: 'The legendary guardian of the Ancient Hollow, covered in moss and older than the oldest tree.',
    facts: ['Megasoma actaeon is one of the heaviest beetles in the world.', 'Rhinoceros beetle grubs can take years to grow before they become beetles.', 'Many rhinoceros beetles are active at night.'],
  },

  // ---- Lily Pond, Sunny Dunes and Moonlit Garden --------------------------------------------
  {
    id: 'diving-beetle',
    name: 'Great Diving Beetle',
    sci: 'Dytiscus marginalis',
    kind: 'Diving beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.2,
    art: { plan: 'beetle', body: '#2E3A22', shell: '#3E4A26', accent: '#E8B84A', leg: '#C88A3A', eye: '#FFFFFF', shape: 'oval', horn: 'none', metallic: true, paddles: true, pattern: 'stripes', patternColor: '#E8B84A' },
    description: 'A powerful swimmer with a golden edge. It charges like a torpedo.',
    facts: [
      'It carries a bubble of air under its wing cases, like a diver\'s air tank.',
      'Its back legs are fringed with hairs and work like oars.',
      'Its young are such fierce hunters that they are called water tigers.',
    ],
  },
  {
    id: 'broad-chaser',
    name: 'Broad-bodied Chaser',
    sci: 'Libellula depressa',
    kind: 'Dragonfly',
    order: ODONATA,
    cls: 'scout',
    rarity: 'uncommon',
    size: 1.05,
    art: { plan: 'odonata', body: '#8AB8E0', shell: '#6E4A2E', accent: '#F2D04A', leg: '#2A1E1A', eye: '#5A3A22', wing: 'rgba(225,240,250,0.5)', length: 0.9 },
    description: 'A chunky, powder-blue dragonfly that patrols the pond.',
    facts: [
      'The male has a powdery blue body. The female is golden brown.',
      'It is often one of the first dragonflies to find a brand-new pond.',
      'It likes to fly back to the same perch again and again.',
    ],
  },
  {
    id: 'water-boatman',
    name: 'Water Boatman',
    sci: 'Corixa punctata',
    kind: 'Water bug',
    order: BUGS,
    cls: 'ranged',
    rarity: 'uncommon',
    size: 0.95,
    art: { plan: 'beetle', body: '#6A5A3A', shell: '#A08A52', accent: '#E8D8A0', leg: '#C8A868', eye: '#E84A3A', shape: 'long', horn: 'none', paddles: true, pattern: 'speckle', patternColor: '#5A4A2A' },
    description: 'A splashy little rower that sends ripples across the pad.',
    facts: [
      'It rows through the water with its long back legs.',
      'Water boatmen carry a silvery bubble of air with them underwater.',
      'A tiny relative of this bug is one of the loudest animals in the world for its size.',
    ],
  },
  {
    id: 'desert-locust',
    name: 'Desert Locust',
    sci: 'Schistocerca gregaria',
    kind: 'Locust',
    order: HOPPERS,
    cls: 'attacker',
    rarity: 'uncommon',
    size: 1.15,
    art: { plan: 'hopper', body: '#E8B84A', shell: '#C88A36', accent: '#FF8A6A', leg: '#C8783A', eye: '#FFFFFF', spiky: true, wing: 'rgba(240,220,170,0.6)' },
    description: 'A long-distance jumper with super-springy legs.',
    facts: [
      'A desert locust can eat about its own weight in plants every day.',
      'On its own it is shy. In a crowd it changes colour and joins in.',
      'A swarm can fly more than 100 km in a single day.',
    ],
  },
  {
    id: 'sand-wasp',
    name: 'Red-banded Sand Wasp',
    sci: 'Ammophila sabulosa',
    kind: 'Digger wasp',
    order: BEES,
    cls: 'attacker',
    rarity: 'uncommon',
    size: 1.05,
    art: { plan: 'bee', body: '#1E1E26', shell: '#1E1E26', accent: '#F2703A', leg: '#1E1E26', eye: '#E8E8F0', wing: 'rgba(230,225,240,0.5)', slim: true, pattern: 'bands', length: 1.25 },
    description: 'A slim digger with a bright red band, quick as a flash.',
    facts: [
      'It digs a little burrow in the sand and closes the door with pebbles.',
      'Some sand wasps hold a tiny stone and use it like a hammer.',
      'It finds its burrow again by remembering what is around it.',
    ],
  },
  {
    id: 'fog-beetle',
    name: 'Fog-basking Beetle',
    sci: 'Onymacris unguicularis',
    kind: 'Darkling beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.15,
    art: { plan: 'beetle', body: '#2A2A34', shell: '#3E3E4E', accent: '#8A9AB8', leg: '#2A2A34', eye: '#FFFFFF', shape: 'dome', horn: 'none', metallic: true, pattern: 'stripes', patternColor: '#5A5A70' },
    description: 'A clever desert beetle that drinks the fog and makes the sand slide.',
    facts: [
      'It stands on its head on top of a sand dune so fog turns into water and runs down to its mouth.',
      'It lives in the Namib Desert in Africa, where it almost never rains.',
      'Long legs hold its body up above the hot sand.',
    ],
  },
  {
    id: 'silver-ant',
    name: 'Saharan Silver Ant',
    sci: 'Cataglyphis bombycina',
    kind: 'Ant',
    order: BEES,
    cls: 'tactician',
    rarity: 'rare',
    size: 0.95,
    art: { plan: 'ant', body: '#C8D0DC', shell: '#A8B4C8', accent: '#FFFFFF', leg: '#8A98B0', eye: '#FFFFFF', spiky: false },
    description: 'The fastest feet in the desert, with a squad to match.',
    facts: [
      'It is one of the fastest ants in the world: it runs nearly a metre every second!',
      'Shiny silver hairs bounce the sunshine away and keep it cool.',
      'It comes out at the very hottest time of day, when lizards are hiding.',
    ],
  },
  {
    id: 'green-bush-cricket',
    name: 'Great Green Bush-cricket',
    sci: 'Tettigonia viridissima',
    kind: 'Bush-cricket',
    order: HOPPERS,
    cls: 'attacker',
    rarity: 'rare',
    size: 1.2,
    art: { plan: 'hopper', body: '#4EBF5A', shell: '#3A9A48', accent: '#B8703A', leg: '#46AA50', eye: '#FFFFFF', longAntennae: true, wing: 'rgba(110,200,110,0.7)', length: 1.15 },
    description: 'The loudest singer in the night garden, with a mighty kick.',
    facts: [
      'Its ears are on its front legs!',
      'It is one of the biggest insects in Britain.',
      'It sings from the afternoon until late at night.',
    ],
  },
  {
    id: 'violet-ground-beetle',
    name: 'Violet Ground Beetle',
    sci: 'Carabus violaceus',
    kind: 'Ground beetle',
    order: BEETLES,
    cls: 'tank',
    rarity: 'rare',
    size: 1.2,
    art: { plan: 'beetle', body: '#1E1A2E', shell: '#2E2650', accent: '#9A5AF0', leg: '#1E1A26', eye: '#FFFFFF', shape: 'long', horn: 'tiger', metallic: true, pattern: 'stripes', patternColor: '#7A4AD8' },
    description: 'A midnight hunter with a shimmering purple edge.',
    facts: [
      'Gardeners love this beetle because it eats slugs.',
      'It hides under logs and stones all day and goes hunting at night.',
      'It runs instead of flying.',
    ],
  },
  {
    id: 'glow-worm',
    name: 'Glow-worm',
    sci: 'Lampyris noctiluca',
    kind: 'Firefly beetle',
    order: BEETLES,
    cls: 'support',
    rarity: 'rare',
    size: 1.05,
    art: { plan: 'beetle', body: '#4A3A2A', shell: '#6A5238', accent: '#F2A86A', leg: '#3A2E22', eye: '#FFFFFF', shape: 'long', horn: 'none', pattern: 'glowtail', patternColor: '#B8FF6A' },
    description: 'Lights up the dark with a sleepy green glow.',
    facts: [
      'A glow-worm is not a worm at all. It is a beetle!',
      'The female glows green at night to call to the flying males.',
      'Young glow-worms eat snails.',
    ],
  },
  {
    id: 'giant-mantis',
    name: 'Giant Asian Mantis',
    sci: 'Hierodula membranacea',
    kind: 'Praying mantis',
    order: MANTISES,
    cls: 'attacker',
    rarity: 'epic',
    size: 1.3,
    art: { plan: 'mantis', body: '#5AB84A', shell: '#3E9A3A', accent: '#F2E06A', leg: '#4AA840', eye: '#F4F8D0', wing: 'rgba(130,210,110,0.7)' },
    description: 'A tall, patient fighter who guards the moonlit path.',
    facts: [
      'A mantis can turn its head to look right over its shoulder.',
      'Most mantises have only one ear, in the middle of their chest.',
      'Their eyes turn dark at night to let in more light.',
    ],
  },
  {
    id: 'water-bug',
    name: 'The Giant Water Bug',
    sci: 'Lethocerus',
    kind: 'Champion water bug',
    order: BUGS,
    cls: 'tank',
    rarity: 'legendary',
    size: 2,
    champion: true,
    art: { plan: 'beetle', figure: 'waterbug', body: '#7A5A36', shell: '#9A7446', accent: '#E8C88A', leg: '#6A4A2A', eye: '#1E1A16' },
    description: 'Champion of the Lily Pond. It slaps the water and sends big waves rolling across the pad.',
    facts: [
      'The biggest giant water bugs are more than 10 cm long.',
      'It breathes through a short tube at its tail end, like a snorkel.',
      'In many kinds, the father looks after the eggs until they hatch.',
    ],
  },
  {
    id: 'antlion',
    name: 'The Antlion',
    sci: 'Myrmeleontidae',
    kind: 'Champion antlion',
    order: LACEWINGS,
    cls: 'attacker',
    rarity: 'legendary',
    size: 2,
    champion: true,
    art: { plan: 'beetle', figure: 'antlion', body: '#C89A62', shell: '#A87A46', accent: '#F2D8A8', leg: '#9A6E3E', eye: '#1E1A16' },
    description: 'Champion of the Sunny Dunes. It opens slippery sand pits and waits at the bottom.',
    facts: [
      'A young antlion digs a pit in the sand and waits at the bottom for ants to slide in.',
      'It flicks sand at them so they slip back down.',
      'When it grows up it gets long lacy wings and looks a bit like a damselfly.',
    ],
  },
  {
    id: 'atlas-moth',
    name: 'The Atlas Moth',
    sci: 'Attacus atlas',
    kind: 'Champion silk moth',
    order: BUTTERFLIES,
    cls: 'support',
    rarity: 'legendary',
    size: 1.9,
    champion: true,
    art: { plan: 'bee', figure: 'atlas', body: '#C8642E', shell: '#B8502A', accent: '#F2C88A', leg: '#8A3E1E', eye: '#FFFFFF', wing: '#B8502A', fuzz: true },
    description: 'Champion of the Moonlit Garden. Look closely at the tips of its wings... are those snakes?',
    facts: [
      'The atlas moth is one of the biggest moths in the world, with wings up to 24 cm across.',
      'Its wingtips look like snake heads, which scares birds away.',
      'The grown-up moth never eats. It lives on food it stored as a caterpillar.',
    ],
  },
];

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
export const PLAYABLE = SPECIES.filter((s) => s.playable);
export const PLAYABLE_IDS = PLAYABLE.map((s) => s.id);
export const STARTER_ID = 'dung-beetle';

export function speciesById(id: string): SpeciesDef {
  const s = SPECIES_BY_ID.get(id);
  if (!s) throw new Error(`Unknown insect ${id}`);
  return s;
}
