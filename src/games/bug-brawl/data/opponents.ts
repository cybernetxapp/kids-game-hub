import type { SpeciesDef } from './species';
import { SPECIES_BY_ID } from './species';

/**
 * AI opponents. Each one is a real species (for its art, class and Bug Book page) with a fighting
 * personality and its own set of abilities. Champions add phases: as their health drops they
 * switch to new attacks and get faster, and they always telegraph big moves.
 */

export type Personality =
  /** Rushes in and keeps attacking. */
  | 'aggressive'
  /** Waits, blocks, counters. */
  | 'defensive'
  /** Hit and run; dodges a lot. */
  | 'evasive'
  /** Slow, big telegraphed charges and slams. */
  | 'heavy'
  /** Keeps its distance and shoots. */
  | 'ranged'
  /** Heals, shields and calls helpers. */
  | 'support'
  /** Training only: wanders and never attacks. */
  | 'dummy';

export interface BossPhase {
  /** Starts when health falls to this fraction. */
  at: number;
  abilities: string[];
  /** Movement and attack speed multiplier. */
  speed: number;
  /** Ability cooldown multiplier (lower = more often). */
  cooldown: number;
  /** Shown as a banner when the phase starts. */
  message: string;
}

export interface OpponentDef {
  id: string;
  species: string;
  /** Display name (champions use their own). */
  name: string;
  personality: Personality;
  abilities: string[];
  /** Health and attack multipliers on top of the class/level formula. */
  hp?: number;
  atk?: number;
  /** A friendly line shown before the fight. */
  intro: string;
  phases?: BossPhase[];
  /** Helpers summoned by this opponent look like this species. */
  helper?: string;
}

export const OPPONENTS: OpponentDef[] = [
  // Tier 1: Backyard Garden
  { id: 'garden-ant', species: 'garden-ant', name: 'Busy Worker Ant', personality: 'aggressive', abilities: ['ant-bite'], hp: 0.7, atk: 0.8, intro: 'Out of my way! I have crumbs to carry!' },
  { id: 'ladybird', species: 'ladybird', name: 'Seven-spot Ladybird', personality: 'defensive', abilities: ['spot-shell'], hp: 0.7, atk: 0.8, intro: 'My spots say: don\'t mess with me!' },
  { id: 'field-cricket', species: 'field-cricket', name: 'Chirpy Cricket', personality: 'evasive', abilities: ['cricket-hop'], hp: 0.8, atk: 0.85, intro: 'Chirp chirp! Catch me if you can!' },
  { id: 'shield-bug', species: 'shield-bug', name: 'Green Shield Bug', personality: 'ranged', abilities: ['stink-puff'], hp: 0.85, atk: 0.85, intro: 'Phew! Hold your nose!' },
  { id: 'garden-chafer', species: 'garden-chafer', name: 'Garden Chafer', personality: 'heavy', abilities: ['chafer-charge'], hp: 0.9, atk: 0.85, intro: 'Rumble rumble... here I come!' },
  // Tier 2
  { id: 'common-wasp', species: 'common-wasp', name: 'Buzzy Wasp', personality: 'aggressive', abilities: ['wasp-dive'], hp: 0.85, atk: 0.9, intro: 'Bzzzz! This garden is MY picnic!' },
  { id: 'click-beetle', species: 'click-beetle', name: 'Click Beetle', personality: 'evasive', abilities: ['click-flip'], hp: 0.9, atk: 0.9, intro: 'Click! Clack! Boing!' },
  { id: 'acorn-weevil', species: 'acorn-weevil', name: 'Acorn Weevil', personality: 'defensive', abilities: ['snout-poke', 'spot-shell'], hp: 0.95, atk: 0.9, intro: 'My snout is longer than your whole body!' },
  // Tier 3: Forest Floor
  { id: 'firefly', species: 'firefly', name: 'Flashy Firefly', personality: 'ranged', abilities: ['firefly-flash'], hp: 0.9, atk: 0.9, intro: 'Watch the light show!' },
  { id: 'cockchafer', species: 'cockchafer', name: 'Cockchafer', personality: 'heavy', abilities: ['chafer-charge', 'royal-slam'], hp: 0.95, atk: 0.9, intro: 'Buzz-thump! I am the May bug!' },
  { id: 'wood-ant', species: 'wood-ant', name: 'Wood Ant Sergeant', personality: 'support', abilities: ['army-call', 'ant-bite'], hp: 0.95, atk: 0.85, intro: 'Squad, fall in! Hup two three four!' },
  { id: 'katydid', species: 'katydid', name: 'Leaf Katydid', personality: 'evasive', abilities: ['leaf-hide', 'cricket-hop'], hp: 0.9, atk: 0.9, intro: 'Katy-did! Katy-didn\'t! Where am I?' },
  // Tier 4: Flower Meadow
  { id: 'common-darter', species: 'common-darter', name: 'Common Darter', personality: 'evasive', abilities: ['wind-dash'], hp: 0.85, atk: 0.9, intro: 'Zip! Zap! Too slow!' },
  { id: 'red-tailed-bumblebee', species: 'red-tailed-bumblebee', name: 'Red-tailed Bumblebee', personality: 'support', abilities: ['nectar-sip', 'pollen-burst', 'fuzzy-cushion'], hp: 1, atk: 0.85, intro: 'Bumble bumble! I can keep going all day!' },
  { id: 'paper-wasp', species: 'paper-wasp', name: 'Paper Wasp', personality: 'aggressive', abilities: ['wasp-dive', 'rapid-sting'], hp: 0.9, atk: 0.95, intro: 'I built my nest out of paper. And I built these muscles too!' },
  { id: 'rose-chafer', species: 'rose-chafer', name: 'Rose Chafer', personality: 'ranged', abilities: ['burst-spray', 'colour-mist'], hp: 0.95, atk: 0.9, intro: 'Shiny AND strong. Pollen bombs away!' },
  // Tier 5: Jungle Clearing
  { id: 'ghost-mantis', species: 'ghost-mantis', name: 'Ghost Mantis', personality: 'aggressive', abilities: ['blade-flurry', 'leaf-hide', 'pounce'], hp: 0.9, atk: 0.95, intro: 'Ooooh... am I a leaf? Or a mantis?' },
  { id: 'army-ant', species: 'army-ant', name: 'Army Ant Captain', personality: 'support', abilities: ['army-call', 'jaw-snap', 'defensive-formation'], hp: 1, atk: 0.9, intro: 'Forward, march! Left, right, left!' },
  { id: 'helicopter-damselfly', species: 'helicopter-damselfly', name: 'Helicopter Damselfly', personality: 'evasive', abilities: ['wind-dash', 'wing-gust'], hp: 0.9, atk: 0.95, intro: 'Whup-whup-whup! Here comes the helicopter!' },
  { id: 'goliath-beetle', species: 'goliath-beetle', name: 'Goliath Beetle', personality: 'heavy', abilities: ['chafer-charge', 'ground-tremor', 'iron-shell'], hp: 1.05, atk: 0.95, intro: 'I am HEAVY. Very, very heavy.' },
  // Tier 6: Ancient Hollow
  { id: 'jewel-beetle', species: 'jewel-beetle', name: 'Jewel Beetle', personality: 'ranged', abilities: ['jewel-beam', 'smoke-screen'], hp: 1, atk: 0.95, intro: 'Dazzling, aren\'t I? Try not to look!' },
  { id: 'giant-weta', species: 'giant-weta', name: 'Giant Weta', personality: 'aggressive', abilities: ['kick-volley', 'cricket-hop', 'strength-boost'], hp: 1.05, atk: 0.95, intro: 'Kia ora! Ready for some spiky kicks?' },
  { id: 'atlas-beetle', species: 'atlas-beetle', name: 'Atlas Beetle', personality: 'defensive', abilities: ['horn-charge', 'iron-shell', 'ground-tremor'], hp: 1.1, atk: 0.95, intro: 'Three horns are better than one!' },
  { id: 'titan-beetle', species: 'titan-beetle', name: 'Titan Beetle', personality: 'heavy', abilities: ['jaw-grapple', 'royal-slam', 'iron-shell'], hp: 1.1, atk: 1, intro: 'HISSSS! I could snap a pencil with these jaws!' },
  // Tier 7: Lily Pond
  { id: 'water-boatman', species: 'water-boatman', name: 'Water Boatman', personality: 'ranged', abilities: ['ripple-trip', 'surface-skim'], hp: 1, atk: 0.95, intro: 'Row, row, row! Make way for my ripples!' },
  { id: 'broad-chaser', species: 'broad-chaser', name: 'Broad-bodied Chaser', personality: 'evasive', abilities: ['wind-dash', 'aerial-dive'], hp: 1.15, atk: 0.95, intro: 'This is my perch, and that one, and that one too!' },
  { id: 'diving-beetle', species: 'diving-beetle', name: 'Great Diving Beetle', personality: 'heavy', abilities: ['water-grab', 'iron-shell'], hp: 0.85, atk: 0.95, intro: 'Deep breath... and DIVE!' },
  // Tier 8: Sunny Dunes
  { id: 'desert-locust', species: 'desert-locust', name: 'Desert Locust', personality: 'evasive', abilities: ['mega-jump', 'kick-volley'], hp: 1.2, atk: 0.95, intro: 'Boing! I have hopped a long way to meet you!' },
  { id: 'sand-wasp', species: 'sand-wasp', name: 'Red-banded Sand Wasp', personality: 'aggressive', abilities: ['wasp-dive', 'sand-shower'], hp: 1.3, atk: 0.95, intro: 'Careful! I just swept this sand!' },
  { id: 'fog-beetle', species: 'fog-beetle', name: 'Fog-basking Beetle', personality: 'defensive', abilities: ['sand-pit', 'tough-shell', 'sand-shower'], hp: 0.8, atk: 0.95, intro: 'Patience. Even a desert has a drink in it somewhere.' },
  { id: 'silver-ant', species: 'silver-ant', name: 'Silver Ant Runner', personality: 'support', abilities: ['army-call', 'jaw-snap', 'lightning-reflexes'], hp: 1, atk: 0.9, intro: 'Hot, hot, hot! Quick march, everyone!' },
  // Tier 9: Moonlit Garden
  { id: 'glow-worm', species: 'glow-worm', name: 'Glow-worm', personality: 'support', abilities: ['lullaby-dust', 'firefly-flash', 'nectar-sip'], hp: 1.1, atk: 0.9, intro: 'Shall I leave the light on for you?' },
  { id: 'green-bush-cricket', species: 'green-bush-cricket', name: 'Great Green Bush-cricket', personality: 'aggressive', abilities: ['mega-jump', 'kick-volley', 'summer-song'], hp: 1.4, atk: 0.95, intro: 'Shhh... listen. No, really. LISTEN!' },
  { id: 'violet-ground-beetle', species: 'violet-ground-beetle', name: 'Violet Ground Beetle', personality: 'heavy', abilities: ['giant-chomp', 'speed-strike', 'iron-shell'], hp: 0.9, atk: 0.95, intro: 'I only come out after bedtime.' },
  { id: 'giant-mantis', species: 'giant-mantis', name: 'Giant Asian Mantis', personality: 'defensive', abilities: ['precision-slash', 'blade-flurry', 'parry'], hp: 1.5, atk: 0.95, intro: 'The moon is up. So are my claws.' },

  // Champions
  {
    id: 'great-stag',
    species: 'great-stag',
    name: 'The Great Stag Beetle',
    personality: 'heavy',
    abilities: ['jaw-grapple', 'antler-toss'],
    hp: 2.0,
    atk: 0.95,
    intro: 'So, a little challenger! Let\'s wrestle!',
    phases: [
      { at: 0.66, abilities: ['jaw-grapple', 'antler-toss', 'boss-guard'], speed: 1.12, cooldown: 0.85, message: 'The Great Stag Beetle polishes its antlers!' },
      { at: 0.33, abilities: ['jaw-grapple', 'antler-toss', 'royal-slam', 'boss-guard'], speed: 1.2, cooldown: 0.75, message: 'The Great Stag Beetle is getting serious!' },
    ],
  },
  {
    id: 'garden-mantis',
    species: 'garden-mantis',
    name: 'The Garden Mantis',
    personality: 'aggressive',
    abilities: ['blade-flurry', 'pounce'],
    hp: 2.1,
    atk: 0.9,
    intro: 'I have been waiting very, very still... for YOU.',
    phases: [
      { at: 0.66, abilities: ['blade-flurry', 'pounce', 'parry'], speed: 1.1, cooldown: 0.85, message: 'The Garden Mantis raises its claws!' },
      { at: 0.33, abilities: ['blade-flurry', 'pounce', 'double-strike', 'hunting-frenzy'], speed: 1.18, cooldown: 0.75, message: 'The Garden Mantis goes into a hunting frenzy!' },
    ],
  },
  {
    id: 'crimson-hornet',
    species: 'crimson-hornet',
    name: 'The Crimson Hornet',
    personality: 'aggressive',
    abilities: ['hornet-dive', 'rapid-sting'],
    hp: 2.2,
    atk: 0.92,
    helper: 'common-wasp',
    intro: 'BZZZZZ! The meadow sky belongs to me!',
    phases: [
      { at: 0.66, abilities: ['hornet-dive', 'rapid-sting', 'hornet-volley'], speed: 1.1, cooldown: 0.85, message: 'The Crimson Hornet fires stinger darts!' },
      { at: 0.33, abilities: ['hornet-dive', 'hornet-volley', 'wasp-call', 'rapid-sting'], speed: 1.18, cooldown: 0.75, message: 'The Crimson Hornet calls its wasp friends!' },
    ],
  },
  {
    id: 'giant-dragonfly',
    species: 'giant-dragonfly',
    name: 'The Giant Dragonfly',
    personality: 'evasive',
    abilities: ['aerial-dive', 'giant-gust'],
    hp: 2.3,
    atk: 0.92,
    intro: 'I have flown since before the dinosaurs. Can you keep up?',
    phases: [
      { at: 0.66, abilities: ['aerial-dive', 'giant-gust', 'storm-dash'], speed: 1.1, cooldown: 0.85, message: 'The Giant Dragonfly whips up a storm!' },
      { at: 0.33, abilities: ['aerial-dive', 'giant-gust', 'storm-dash', 'lightning-reflexes'], speed: 1.2, cooldown: 0.72, message: 'The Giant Dragonfly moves like lightning!' },
    ],
  },
  {
    id: 'ancient-rhino',
    species: 'ancient-rhino',
    name: 'The Ancient Rhinoceros Beetle',
    personality: 'heavy',
    abilities: ['ancient-charge', 'ancient-quake'],
    hp: 2.15,
    atk: 0.95,
    intro: 'Little one... I have guarded this hollow for a thousand summers. Show me your strength!',
    phases: [
      { at: 0.66, abilities: ['ancient-charge', 'ancient-quake', 'boss-guard', 'ball-lob'], speed: 1.1, cooldown: 0.85, message: 'The Ancient Rhinoceros Beetle wakes up properly!' },
      { at: 0.33, abilities: ['ancient-charge', 'ancient-quake', 'titan-charge', 'boss-guard', 'ball-lob'], speed: 1.22, cooldown: 0.72, message: 'The whole hollow is shaking!' },
    ],
  },
  {
    id: 'water-bug',
    species: 'water-bug',
    name: 'The Giant Water Bug',
    personality: 'heavy',
    abilities: ['rolling-wave', 'water-grab'],
    hp: 1.8,
    atk: 0.92,
    intro: 'Splish, splash! This is MY pond!',
    phases: [
      { at: 0.66, abilities: ['rolling-wave', 'water-grab', 'belly-flop'], speed: 1.1, cooldown: 0.85, message: 'The Giant Water Bug makes waves!' },
      { at: 0.33, abilities: ['double-wave', 'water-grab', 'belly-flop', 'boss-guard'], speed: 1.2, cooldown: 0.72, message: 'The Giant Water Bug goes for a big splash!' },
    ],
  },
  {
    id: 'antlion',
    species: 'antlion',
    name: 'The Antlion',
    personality: 'heavy',
    abilities: ['sand-pit', 'giant-chomp'],
    hp: 2.9,
    atk: 0.88,
    intro: 'Mind your step. The sand is slippery!',
    phases: [
      { at: 0.66, abilities: ['sand-pit', 'giant-chomp', 'sand-shower'], speed: 1.1, cooldown: 0.85, message: 'The Antlion digs in!' },
      { at: 0.33, abilities: ['sand-pits', 'giant-chomp', 'sand-shower', 'burrow-bop'], speed: 1.2, cooldown: 0.72, message: 'The Antlion flings sand everywhere!' },
    ],
  },
  {
    id: 'atlas-moth',
    species: 'atlas-moth',
    name: 'The Atlas Moth',
    personality: 'aggressive',
    abilities: ['moth-gale', 'snake-surprise'],
    hp: 2.7,
    atk: 0.92,
    intro: 'Welcome to the midnight garden, little one.',
    phases: [
      { at: 0.66, abilities: ['snake-surprise', 'wing-slam', 'dream-dust', 'moth-gale'], speed: 1.1, cooldown: 0.85, message: 'The Atlas Moth opens its great wings!' },
      { at: 0.33, abilities: ['snake-surprise', 'snake-startle', 'wing-slam', 'moth-gale', 'dream-dust'], speed: 1.2, cooldown: 0.72, message: 'The Atlas Moth stirs up the moonlight!' },
    ],
  },
  // Training partner
  { id: 'training-dummy', species: 'garden-ant', name: 'Practice Partner', personality: 'dummy', abilities: [], hp: 1, atk: 0, intro: 'Practise as much as you like! I won\'t hit back.' },
];

export const OPPONENT_BY_ID = new Map(OPPONENTS.map((o) => [o.id, o]));
export function opponentById(id: string): OpponentDef {
  const o = OPPONENT_BY_ID.get(id);
  if (!o) throw new Error(`Unknown opponent ${id}`);
  return o;
}
export const opponentSpecies = (o: OpponentDef): SpeciesDef => SPECIES_BY_ID.get(o.species)!;
export const isBoss = (o: OpponentDef) => !!o.phases;
