/**
 * Combat classes. A class decides HOW an insect fights: its base stats, how it moves, what its
 * basic and heavy attacks look like, how it dodges, and its skill tree. Species (data/insects.ts)
 * pick a class and add their own abilities and small stat tweaks.
 *
 * To add a class: add its id to ClassId, an entry to CLASSES, and (if it needs a new kind of
 * basic attack or dodge) handle that `kind` in engine/battle.ts. Nothing else is hardcoded.
 */

export type ClassId = 'tank' | 'attacker' | 'scout' | 'support' | 'tactician' | 'ranged';

export interface Stats {
  /** Health points. */
  hp: number;
  /** Attack power. */
  atk: number;
  /** Defence: damage taken is multiplied by DEF_K / (DEF_K + def). */
  def: number;
  /** Top speed, arena units per second (the arena is 20 units wide). */
  speed: number;
  /** Basic attacks per second. */
  atkSpeed: number;
  /** Knockback resistance. 1 = normal, 3 = barely budges. */
  mass: number;
}

export type StatKey = keyof Stats;
export const DEF_K = 40;

export type BasicAnim = 'ram' | 'slash' | 'dart' | 'sting' | 'bite' | 'spit';

export interface BasicStyle {
  anim: BasicAnim;
  /** 'melee' hits in front, 'projectile' fires a shot. */
  kind: 'melee' | 'projectile';
  /** Reach in front of the body edge (melee) or projectile range. */
  reach: number;
  /** Damage multiplier of each hit in the combo chain; the last one is the finisher. */
  chain: number[];
  /** Knockback of normal hits and of the finisher. */
  knock: number;
  finisherKnock: number;
  finisherStun: number;
  /** Projectile speed (projectile basics). */
  shotSpeed?: number;
  shotColor?: string;
  /** Short forward lunge while attacking (units), which also helps small children connect. */
  lunge: number;
}

export interface HeavyStyle {
  kind: 'melee' | 'charge' | 'leap' | 'projectile' | 'slam';
  mult: number;
  reach: number;
  knock: number;
  stun: number;
  /** For charge/leap: distance. */
  distance?: number;
  /** Text shown in the move list. */
  name: string;
  description: string;
}

export interface DodgeStyle {
  /** guard = brace in place; dash/roll/backflip/hop = quick move with invulnerability. */
  kind: 'guard' | 'dash' | 'roll' | 'backflip' | 'hop';
  distance: number;
  duration: number;
  cooldown: number;
  /** guard only: damage multiplier while braced. */
  guardMult?: number;
  name: string;
  description: string;
}

export interface MovementStyle {
  /** Units/s² of acceleration. Heavy bugs take a moment to get going. */
  accel: number;
  /** Ground friction when no input (higher = stops sooner). Flyers glide. */
  friction: number;
  /** Hovers above the ground (drawn with a shadow, wings buzzing). */
  flying: boolean;
  /** Moves in springy hops (grasshoppers). */
  hop?: boolean;
  /** Hover height for flyers, units. */
  hover?: number;
}

/** A skill-tree effect. `flag`s are handled by the battle engine; mul/add patch an ability. */
export interface SkillEffect {
  target?: 'special1' | 'special2' | 'defense';
  mul?: Partial<Record<'power' | 'cooldown' | 'radius' | 'duration' | 'range' | 'count' | 'stun' | 'shield' | 'heal', number>>;
  add?: Partial<Record<'count' | 'stun' | 'shield' | 'heal', number>>;
  flag?: SkillFlag;
}

export type SkillFlag =
  | 'thickShell'
  | 'spikyShell'
  | 'unstoppable'
  | 'aftershock'
  | 'quickClaws'
  | 'critFocus'
  | 'finisherFrenzy'
  | 'bladeDance'
  | 'featherlight'
  | 'slippery'
  | 'windBlade'
  | 'surpriseStrike'
  | 'sweetNectar'
  | 'busyWings'
  | 'royalJelly'
  | 'stickyHoney'
  | 'biggerColony'
  | 'toughHelpers'
  | 'teamwork'
  | 'cleverTraps'
  | 'longShot'
  | 'stayBack'
  | 'doubleBurst'
  | 'stickyMist';

export interface SkillOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  effect: SkillEffect;
}

export interface SkillRow {
  level: number;
  title: string;
  options: [SkillOption, SkillOption];
}

export interface ClassDef {
  id: ClassId;
  name: string;
  /** Short role shown on cards. */
  role: string;
  tagline: string;
  description: string;
  color: string;
  dark: string;
  light: string;
  icon: string;
  base: Stats;
  movement: MovementStyle;
  basic: BasicStyle;
  heavy: HeavyStyle;
  dodge: DodgeStyle;
  strengths: string[];
  weaknesses: string[];
  tree: SkillRow[];
}

const power = (name: string, description: string, target: 'special1' | 'special2' = 'special1'): SkillOption => ({
  id: `${target}-power`,
  name,
  description,
  icon: 'power',
  effect: { target, mul: { power: 1.5 }, add: { stun: 0.3 } },
});
const quick = (name: string, description: string, target: 'special1' | 'special2' = 'special1'): SkillOption => ({
  id: `${target}-quick`,
  name,
  description,
  icon: 'clock',
  effect: { target, mul: { cooldown: 0.62 } },
});

export const CLASSES: Record<ClassId, ClassDef> = {
  tank: {
    id: 'tank',
    name: 'Tank',
    role: 'Armoured bruiser',
    tagline: 'Big, tough and very hard to push around.',
    description: 'Tanks have thick shells, huge health and heavy charges. They are slow to get moving, but almost nothing can knock them over. Brace with your shell to shrug off big hits.',
    color: '#C9702F',
    dark: '#7A3E12',
    light: '#FFE1C2',
    icon: 'shell',
    base: { hp: 1500, atk: 23, def: 28, speed: 2.8, atkSpeed: 0.9, mass: 3 },
    movement: { accel: 9, friction: 10, flying: false },
    basic: { anim: 'ram', kind: 'melee', reach: 0.75, chain: [1.15, 1.15, 1.9], knock: 2.4, finisherKnock: 6.5, finisherStun: 0.55, lunge: 0.35 },
    heavy: { kind: 'charge', mult: 2.4, reach: 0.6, knock: 8, stun: 0.7, distance: 3.2, name: 'Shell Bash', description: 'Hold attack, then let go to barge forward and toss the opponent.' },
    dodge: { kind: 'guard', distance: 0, duration: 0.9, cooldown: 1.2, guardMult: 0.2, name: 'Brace', description: 'Tuck into your shell: take hardly any damage and never get knocked back.' },
    strengths: ['Huge health and defence', 'Cannot be knocked around', 'Big, slow, powerful hits'],
    weaknesses: ['Slow to move', 'Easy to dodge', 'Short reach'],
    tree: [
      {
        level: 8,
        title: 'Shell training',
        options: [
          { id: 'thick-shell', name: 'Thick Shell', description: 'Take 15% less damage from everything.', icon: 'shell', effect: { flag: 'thickShell' } },
          { id: 'spiky-shell', name: 'Spiky Shell', description: 'Bugs that hit you up close take a quarter of the damage back.', icon: 'spikes', effect: { flag: 'spikyShell' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Mighty Impact', 'Your first special hits 50% harder and stuns for longer.'), quick('Quick Recharge', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'unstoppable', name: 'Unstoppable', description: 'Your second special also gives you a sturdy shield and stops all knockback.', icon: 'armor', effect: { flag: 'unstoppable' } },
          { id: 'aftershock', name: 'Aftershock', description: 'Heavy attacks send out a little tremor that wobbles nearby bugs.', icon: 'tremor', effect: { flag: 'aftershock' } },
        ],
      },
    ],
  },
  attacker: {
    id: 'attacker',
    name: 'Attacker',
    role: 'Fast striker',
    tagline: 'Lightning-quick claws and devastating combos.',
    description: 'Attackers strike fast and hit hard up close. Chain three quick strikes into a combo finisher, pounce from a distance, then slip away before the opponent hits back.',
    color: '#3DAE52',
    dark: '#1C6B2C',
    light: '#D8F5D5',
    icon: 'blade',
    base: { hp: 880, atk: 22, def: 11, speed: 4.3, atkSpeed: 1.7, mass: 1 },
    movement: { accel: 30, friction: 14, flying: false },
    basic: { anim: 'slash', kind: 'melee', reach: 1.0, chain: [0.8, 0.8, 0.9, 1.7], knock: 0.8, finisherKnock: 4.5, finisherStun: 0.4, lunge: 0.45 },
    heavy: { kind: 'melee', mult: 2.6, reach: 1.35, knock: 5, stun: 0.5, name: 'Scissor Slash', description: 'Hold attack, then let go for a huge two-claw slash.' },
    dodge: { kind: 'dash', distance: 2.3, duration: 0.2, cooldown: 0.75, name: 'Side Step', description: 'A quick step that dodges any attack.' },
    strengths: ['Fastest attacks', 'Big combo finishers', 'Quick on its feet'],
    weaknesses: ['Lower health', 'Low defence', 'Must get close'],
    tree: [
      {
        level: 8,
        title: 'Hunter training',
        options: [
          { id: 'quick-claws', name: 'Quick Claws', description: 'Attack 15% faster.', icon: 'blade', effect: { flag: 'quickClaws' } },
          { id: 'crit-focus', name: 'Sharp Focus', description: 'Some strikes become super strikes that do almost double damage.', icon: 'star', effect: { flag: 'critFocus' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Razor Edge', 'Your first special hits 50% harder and stuns for longer.'), quick('Hunter Speed', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'finisher-frenzy', name: 'Finisher Frenzy', description: 'Every combo finisher recharges your specials a little.', icon: 'combo', effect: { flag: 'finisherFrenzy' } },
          { id: 'blade-dance', name: 'Blade Dance', description: 'After a dodge, your next hits are 40% stronger for 2 seconds.', icon: 'dash', effect: { flag: 'bladeDance' } },
        ],
      },
    ],
  },
  scout: {
    id: 'scout',
    name: 'Scout',
    role: 'Agile flyer',
    tagline: 'So fast and slippery, nobody can catch it.',
    description: 'Scouts zip around the arena with long, speedy dashes. They dive in from above, strike and are gone again. Keep moving and the opponent will never land a hit.',
    color: '#2F8FE0',
    dark: '#17508A',
    light: '#D3EBFF',
    icon: 'wing',
    base: { hp: 860, atk: 20, def: 11, speed: 6.0, atkSpeed: 1.45, mass: 0.8 },
    movement: { accel: 40, friction: 4, flying: true, hover: 0.9 },
    basic: { anim: 'dart', kind: 'melee', reach: 0.9, chain: [0.95, 0.95, 1.6], knock: 1.2, finisherKnock: 4, finisherStun: 0.3, lunge: 0.8 },
    heavy: { kind: 'leap', mult: 2.4, reach: 1.2, knock: 4.5, stun: 0.6, distance: 5, name: 'Swoop', description: 'Hold attack, then let go to swoop down onto the nearest opponent.' },
    dodge: { kind: 'dash', distance: 3.8, duration: 0.24, cooldown: 0.55, name: 'Zip', description: 'A long, super-fast dash. Dodges everything.' },
    strengths: ['Fastest movement', 'Long dashes', 'Hits from far away'],
    weaknesses: ['Lowest health', 'Gets pushed around', 'Small hits'],
    tree: [
      {
        level: 8,
        title: 'Flight training',
        options: [
          { id: 'featherlight', name: 'Featherlight', description: 'Fly 15% faster.', icon: 'wing', effect: { flag: 'featherlight' } },
          { id: 'slippery', name: 'Slippery', description: 'Your dodge recharges a third faster.', icon: 'dash', effect: { flag: 'slippery' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Gale Force', 'Your first special hits 50% harder and stuns for longer.'), quick('Tailwind', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'wind-blade', name: 'Wind Blade', description: 'Dodging straight through an opponent bumps them with a gust.', icon: 'wind', effect: { flag: 'windBlade' } },
          { id: 'surprise-strike', name: 'Surprise Strike', description: 'Your first hit after a dodge is a super strike.', icon: 'star', effect: { flag: 'surpriseStrike' } },
        ],
      },
    ],
  },
  support: {
    id: 'support',
    name: 'Support',
    role: 'Healer & protector',
    tagline: 'Heals, shields and helps the whole team.',
    description: 'Supports are balanced fighters with sweet tricks: honey shields, healing nectar and pollen that slows opponents down. They outlast tougher bugs by never giving up.',
    color: '#F2B705',
    dark: '#9A6A00',
    light: '#FFF1BF',
    icon: 'heart',
    base: { hp: 1040, atk: 21, def: 16, speed: 4.0, atkSpeed: 1.2, mass: 1.2 },
    movement: { accel: 22, friction: 7, flying: true, hover: 0.7 },
    basic: { anim: 'sting', kind: 'melee', reach: 0.95, chain: [1, 1, 1.6], knock: 1.4, finisherKnock: 4, finisherStun: 0.35, lunge: 0.45 },
    heavy: { kind: 'slam', mult: 1.8, reach: 1.9, knock: 4.5, stun: 0.4, name: 'Pollen Puff', description: 'Hold attack, then let go to puff pollen all around you.' },
    dodge: { kind: 'dash', distance: 2.6, duration: 0.24, cooldown: 0.85, name: 'Buzz Away', description: 'A quick buzzing dodge.' },
    strengths: ['Heals and shields', 'Balanced stats', 'Slows opponents'],
    weaknesses: ['Medium damage', 'Takes longer to win', 'Needs to use abilities'],
    tree: [
      {
        level: 8,
        title: 'Hive training',
        options: [
          { id: 'sweet-nectar', name: 'Sweet Nectar', description: 'Slowly heal when you have not been hit for a few seconds.', icon: 'heart', effect: { flag: 'sweetNectar' } },
          { id: 'busy-wings', name: 'Busy Wings', description: 'All your abilities recharge 15% faster.', icon: 'clock', effect: { flag: 'busyWings' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Super Sting', 'Your first special hits 50% harder and stuns for longer.'), quick('Quick Nectar', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'royal-jelly', name: 'Royal Jelly', description: 'Healing also makes you 25% stronger for a few seconds.', icon: 'crown', effect: { flag: 'royalJelly' } },
          { id: 'sticky-honey', name: 'Sticky Honey', description: 'Your shields splash sticky honey that slows nearby bugs.', icon: 'honey', effect: { flag: 'stickyHoney' } },
        ],
      },
    ],
  },
  tactician: {
    id: 'tactician',
    name: 'Tactician',
    role: 'Team leader',
    tagline: 'Clever tricks and a whole colony of helpers.',
    description: 'Tacticians never fight alone. They call little helper ants, lay traps and use teamwork to wear opponents down. Sturdy and smart.',
    color: '#C2413B',
    dark: '#7A1E1A',
    light: '#FFD9D5',
    icon: 'ants',
    base: { hp: 1100, atk: 20, def: 20, speed: 3.6, atkSpeed: 1.15, mass: 1.4 },
    movement: { accel: 24, friction: 12, flying: false },
    basic: { anim: 'bite', kind: 'melee', reach: 0.8, chain: [1, 1, 1.75], knock: 1.6, finisherKnock: 4.5, finisherStun: 0.5, lunge: 0.35 },
    heavy: { kind: 'melee', mult: 2.4, reach: 1.0, knock: 3, stun: 1.0, name: 'Pincer Bite', description: 'Hold attack, then let go for a big bite that makes the opponent dizzy.' },
    dodge: { kind: 'roll', distance: 2.3, duration: 0.3, cooldown: 0.95, name: 'Tuck & Roll', description: 'Roll out of the way of an attack.' },
    strengths: ['Summons helpers', 'Traps and teamwork', 'Sturdy defence'],
    weaknesses: ['Small single hits', 'Helpers are fragile', 'Average speed'],
    tree: [
      {
        level: 8,
        title: 'Colony training',
        options: [
          { id: 'bigger-colony', name: 'Bigger Colony', description: 'Call one more helper every time.', icon: 'ants', effect: { flag: 'biggerColony' } },
          { id: 'tough-helpers', name: 'Tough Helpers', description: 'Helpers have lots more health and hit harder.', icon: 'shield', effect: { flag: 'toughHelpers' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Big Plan', 'Your first special is 50% stronger and stuns for longer.'), quick('Quick Thinking', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'teamwork', name: 'Teamwork', description: 'You hit 8% harder for every helper on your team.', icon: 'formation', effect: { flag: 'teamwork' } },
          { id: 'clever-traps', name: 'Clever Traps', description: 'Your stuns leave the opponent slowed for a while afterwards.', icon: 'trap', effect: { flag: 'cleverTraps' } },
        ],
      },
    ],
  },
  ranged: {
    id: 'ranged',
    name: 'Specialist',
    role: 'Ranged controller',
    tagline: 'Colourful sprays and sneaky tricks from a distance.',
    description: 'Specialists attack from far away with colourful sprays and mists. They slow opponents down, hop backwards out of trouble and burst back with a counterattack.',
    color: '#8A4FD8',
    dark: '#4E2690',
    light: '#EADCFF',
    icon: 'spray',
    base: { hp: 900, atk: 23, def: 13, speed: 3.9, atkSpeed: 1.1, mass: 1.1 },
    movement: { accel: 26, friction: 12, flying: false },
    basic: { anim: 'spit', kind: 'projectile', reach: 7.5, chain: [0.9, 0.9, 1.5], knock: 0.9, finisherKnock: 3.5, finisherStun: 0.3, shotSpeed: 12, lunge: 0 },
    heavy: { kind: 'projectile', mult: 2.3, reach: 9, knock: 5, stun: 0.6, name: 'Big Blob', description: 'Hold attack, then let go to fire a big colourful blob.' },
    dodge: { kind: 'backflip', distance: 3, duration: 0.32, cooldown: 0.9, name: 'Back Flip', description: 'Flip backwards, away from the opponent.' },
    strengths: ['Attacks from far away', 'Slows opponents', 'Area damage'],
    weaknesses: ['Weak up close', 'Medium health', 'Shots can miss'],
    tree: [
      {
        level: 8,
        title: 'Spray training',
        options: [
          { id: 'long-shot', name: 'Long Shot', description: 'Your shots fly further and faster.', icon: 'target', effect: { flag: 'longShot' } },
          { id: 'stay-back', name: 'Keep Away', description: 'Hit 20% harder when the opponent is far away.', icon: 'spray', effect: { flag: 'stayBack' } },
        ],
      },
      {
        level: 15,
        title: 'First special upgrade',
        options: [power('Mega Spray', 'Your first special hits 50% harder and stuns for longer.'), quick('Quick Mix', 'Your first special recharges much faster.')],
      },
      {
        level: 20,
        title: 'Elite power',
        options: [
          { id: 'double-burst', name: 'Double Burst', description: 'Your second special happens twice!', icon: 'combo', effect: { flag: 'doubleBurst' } },
          { id: 'sticky-mist', name: 'Sticky Mist', description: 'All your mists and clouds slow opponents much more.', icon: 'mist', effect: { flag: 'stickyMist' } },
        ],
      },
    ],
  },
};

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
export const classOf = (id: ClassId) => CLASSES[id];
