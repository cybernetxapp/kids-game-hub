import type { PassiveId } from './passives';

export type AbilityId = 'acorn' | 'leaf' | 'rainbow' | 'fairy' | 'bubble' | 'star' | 'berry' | 'firefly' | 'mushroom' | 'mine'
  | 'snowball' | 'banana' | 'puddle' | 'thunder' | 'drum' | 'sunflower';

/** Numbers one ability uses at one level. What each means depends a little on the ability. */
export interface AbilityStats {
  /** Damage per hit. */
  dmg: number;
  /** Seconds between uses. */
  cd: number;
  /** How many acorns / fairies / stars... */
  count: number;
  /** Radius of the effect. */
  area: number;
  /** Projectile speed. */
  speed: number;
  /** Extra creatures a shot passes through. */
  pierce: number;
  /** Extra bounces. */
  bounce: number;
  /** How long it lasts (or, for the bubble, seconds to grow back). */
  dur: number;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  color: string;
  /** Levels 1 to 6, as changes on top of the level before. */
  levels: { text: string; set: Partial<AbilityStats> }[];
  evo: { name: string; about: string; needs: PassiveId; color: string; stats: Partial<AbilityStats> };
  /** How to unlock it, when it isn't there from the start. */
  locked?: string;
}

const ZERO: AbilityStats = { dmg: 0, cd: 1, count: 1, area: 0, speed: 0, pierce: 0, bounce: 0, dur: 0 };

export const ABILITIES: readonly AbilityDef[] = [
  {
    id: 'acorn',
    name: 'Acorn Toss',
    color: '#E09A3E',
    levels: [
      { text: 'Throws acorns at the closest critters', set: { dmg: 10, cd: 0.8, count: 1, area: 10, speed: 400, dur: 1.1 } },
      { text: '+1 acorn', set: { count: 2 } },
      { text: 'Stronger acorns', set: { dmg: 13 } },
      { text: 'Faster and stronger', set: { dmg: 15, cd: 0.68 } },
      { text: '+1 acorn, and they fly right through', set: { count: 3, pierce: 1 } },
      { text: '+1 acorn, much stronger', set: { count: 4, dmg: 21, cd: 0.6 } },
    ],
    evo: { name: 'Acorn Storm', about: 'Golden acorns whirl out in every direction and bounce!', needs: 'power', color: '#FFC93C', stats: { dmg: 25, cd: 0.36, count: 8, pierce: 0, bounce: 2, area: 13, speed: 440, dur: 1.3 } },
  },
  {
    id: 'leaf',
    name: 'Leaf Tornado',
    color: '#58C05A',
    levels: [
      { text: 'Magic leaves spin around you', set: { dmg: 6, cd: 0.45, count: 5, area: 80 } },
      { text: 'Bigger circle', set: { area: 92, count: 6 } },
      { text: 'Stronger leaves', set: { dmg: 9, count: 7 } },
      { text: 'Even bigger circle', set: { area: 104, count: 8 } },
      { text: 'Faster and stronger', set: { dmg: 11, cd: 0.38, count: 9 } },
      { text: 'Much stronger and bigger', set: { dmg: 15, cd: 0.36, area: 124, count: 11 } },
    ],
    evo: { name: 'Mega Cyclone', about: 'Three giant tornadoes race around and suck critters in!', needs: 'wind', color: '#4FE3B0', stats: { dmg: 23, cd: 0.28, count: 16, area: 142 } },
  },
  {
    id: 'rainbow',
    name: 'Rainbow Burst',
    color: '#FF6FB1',
    levels: [
      { text: 'A big rainbow boom all around you', set: { dmg: 18, cd: 3, area: 130 } },
      { text: 'Bigger boom', set: { area: 152 } },
      { text: 'Stronger boom', set: { dmg: 25 } },
      { text: 'Booms more often', set: { cd: 2.4 } },
      { text: 'Bigger boom', set: { area: 190 } },
      { text: 'Much stronger and faster', set: { dmg: 40, cd: 1.9 } },
    ],
    evo: { name: 'Supernova Rainbow', about: 'Double rainbows that fill the whole screen!', needs: 'stardust', color: '#FF8AE2', stats: { dmg: 66, cd: 1.5, area: 350, count: 2 } },
  },
  {
    id: 'fairy',
    name: 'Fairy Friend',
    color: '#B98CFF',
    levels: [
      { text: 'A fairy floats along and zaps critters', set: { dmg: 10, cd: 0.75, count: 1, area: 9, speed: 430, dur: 1.2 } },
      { text: 'Stronger sparkles', set: { dmg: 13 } },
      { text: '+1 fairy', set: { count: 2 } },
      { text: 'Stronger sparkles', set: { dmg: 16 } },
      { text: 'Zaps faster', set: { cd: 0.55 } },
      { text: '+1 fairy, stronger sparkles', set: { count: 3, dmg: 20 } },
    ],
    evo: { name: 'Fairy Squad', about: 'Six fairies shower everyone with exploding sparkles!', needs: 'crown', color: '#E0B0FF', stats: { dmg: 24, cd: 0.3, count: 6, area: 42, speed: 520, dur: 1.4 } },
    locked: 'Beat your first boss',
  },
  {
    id: 'bubble',
    name: 'Bubble Shield',
    color: '#5AC8F5',
    levels: [
      { text: 'Blocks a bump, and floats bubbles at critters', set: { dmg: 12, cd: 0.95, count: 1, area: 66, speed: 190, pierce: 1, dur: 9 } },
      { text: 'Bigger shield that grows back faster', set: { dur: 7.5, area: 73 } },
      { text: 'Stronger bubbles', set: { dmg: 15 } },
      { text: '+1 bubble', set: { count: 2 } },
      { text: 'Bigger, faster shield', set: { dur: 5.8, area: 86, pierce: 2 } },
      { text: '+1 bubble, much stronger', set: { count: 3, dmg: 23, dur: 4.5 } },
    ],
    evo: { name: 'Bubble Fortress', about: 'A giant triple shield that traps critters in bubbles!', needs: 'pearl', color: '#8BE8FF', stats: { dmg: 28, cd: 0.7, count: 9, area: 132, speed: 210, pierce: 4, dur: 2.2 } },
  },
  {
    id: 'star',
    name: 'Star Shower',
    color: '#FFD84A',
    levels: [
      { text: 'Stars fall from the sky onto critters', set: { dmg: 22, cd: 1.35, count: 1, area: 52 } },
      { text: '+1 star', set: { count: 2 } },
      { text: 'Bigger, stronger stars', set: { dmg: 29, area: 60 } },
      { text: '+1 star', set: { count: 3 } },
      { text: '+1 star', set: { count: 4 } },
      { text: '+1 star, and they fall faster', set: { count: 5, dmg: 40, cd: 1.05 } },
    ],
    evo: { name: 'Galactic Starfall', about: 'The whole sky rains giant stars!', needs: 'moon', color: '#FFE98A', stats: { dmg: 50, cd: 0.34, count: 5, area: 80 } },
  },
  {
    id: 'berry',
    name: 'Berry Blaster',
    color: '#F0527A',
    levels: [
      { text: 'Bouncy berries hop from critter to critter', set: { dmg: 11, cd: 0.95, count: 1, bounce: 2, area: 11, speed: 360, dur: 2.2 } },
      { text: '+2 bounces', set: { bounce: 4 } },
      { text: '+1 berry', set: { count: 2 } },
      { text: 'Stronger berries', set: { dmg: 14 } },
      { text: '+1 bounce, stronger', set: { bounce: 5, dmg: 17 } },
      { text: '+1 berry, faster', set: { count: 3, cd: 0.75 } },
    ],
    evo: { name: 'Berry Barrage', about: 'A fruit-salad cannon with splashy berries!', needs: 'basket', color: '#FF7BA5', stats: { dmg: 22, cd: 0.55, count: 9, bounce: 6, area: 14, speed: 430, dur: 2.6 } },
  },
  {
    id: 'firefly',
    name: 'Firefly Swarm',
    color: '#C8F04A',
    levels: [
      { text: 'Glowing fireflies whizz around you', set: { dmg: 10, cd: 1.4, count: 2, area: 92, speed: 3.6, dur: 4.5 } },
      { text: '+1 firefly', set: { count: 3 } },
      { text: 'Bigger circle, stronger', set: { dmg: 13, area: 106 } },
      { text: '+1 firefly', set: { count: 4 } },
      { text: '+1 firefly, stronger', set: { count: 5, dmg: 16 } },
      { text: 'Stronger, and they hardly ever rest', set: { dmg: 22, cd: 0.7, dur: 6.5, area: 116 } },
    ],
    evo: { name: 'Firefly Frenzy', about: 'A never-ending swarm that zips out and zaps!', needs: 'glow', color: '#E6FF6A', stats: { dmg: 28, cd: 0, count: 12, area: 128, speed: 4.4, dur: 999 } },
    locked: 'Survive for 3 minutes',
  },
  {
    id: 'mushroom',
    name: 'Mushroom Bounce',
    color: '#FF7A59',
    levels: [
      { text: 'Boing! Magic mushrooms bounce on critters', set: { dmg: 20, cd: 1.9, count: 1, bounce: 3, area: 56, speed: 150 } },
      { text: '+2 bounces', set: { bounce: 5 } },
      { text: 'Stronger bounces', set: { dmg: 25 } },
      { text: '+1 mushroom', set: { count: 2 } },
      { text: 'Bigger, stronger bounces', set: { area: 70, dmg: 29 } },
      { text: '+1 mushroom, more often', set: { count: 3, cd: 1.5 } },
    ],
    evo: { name: 'Mushroom Mayhem', about: 'Giant mushrooms that pop out baby mushrooms!', needs: 'boots', color: '#FF9A5A', stats: { dmg: 48, cd: 1.35, count: 4, bounce: 7, area: 98, speed: 165 } },
    locked: 'Beat the Mushroom King',
  },
  {
    id: 'mine',
    name: 'Acorn Minefield',
    color: '#C77B4A',
    levels: [
      { text: 'Drops surprise acorns that go pop', set: { dmg: 28, cd: 1.35, count: 1, area: 66, dur: 10 } },
      { text: 'Bigger pops', set: { area: 80 } },
      { text: 'Stronger pops', set: { dmg: 36 } },
      { text: '+1 acorn', set: { count: 2 } },
      { text: 'Much stronger', set: { dmg: 46 } },
      { text: '+1 acorn, even bigger pops', set: { count: 3, area: 94, cd: 1.1 } },
    ],
    evo: { name: 'Acorn Apocalypse', about: 'Pop-pop-pop! Each acorn bursts into more acorns!', needs: 'sap', color: '#FF8C42', stats: { dmg: 64, cd: 0.75, count: 5, area: 112, dur: 12 } },
    locked: 'Pop 600 critters',
  },
  {
    id: 'snowball',
    name: 'Snowball Roll',
    color: '#8FD3FF',
    levels: [
      { text: 'Rolls the way you run and grows as it goes', set: { dmg: 17, cd: 2.6, count: 1, area: 26, speed: 200, dur: 2.1 } },
      { text: 'Bigger snowball', set: { area: 33 } },
      { text: 'Stronger snowball', set: { dmg: 22 } },
      { text: '+1 snowball', set: { count: 2 } },
      { text: 'Bigger, and rolls further', set: { area: 40, dur: 2.6 } },
      { text: '+1 snowball, much stronger', set: { count: 3, dmg: 30, cd: 2.1 } },
    ],
    evo: { name: 'Avalanche', about: 'Giant snowballs roll out every way and burst into ice!', needs: 'scarf', color: '#BFE9FF', stats: { dmg: 36, cd: 1.9, count: 5, area: 56, speed: 220, dur: 2.6 } },
  },
  {
    id: 'banana',
    name: 'Boomerang Banana',
    color: '#FFD23F',
    levels: [
      { text: 'Flies out, then comes back to you', set: { dmg: 12, cd: 1.5, count: 1, area: 15, speed: 420, dur: 0.62 } },
      { text: 'Stronger banana', set: { dmg: 16 } },
      { text: '+1 banana', set: { count: 2 } },
      { text: 'Bigger, and flies further', set: { dur: 0.75, area: 18 } },
      { text: 'Faster and stronger', set: { cd: 1.2, dmg: 20 } },
      { text: '+1 banana, much stronger', set: { count: 3, dmg: 27 } },
    ],
    evo: { name: 'Banana Split', about: 'Every banana splits into three on its way back!', needs: 'twig', color: '#FFE873', stats: { dmg: 44, cd: 1, count: 4, area: 25, speed: 460, dur: 0.8 } },
  },
  {
    id: 'puddle',
    name: 'Puddle Splash',
    color: '#4FB3FF',
    levels: [
      { text: 'Splashy puddles that slow critters down', set: { dmg: 6, cd: 2.4, count: 1, area: 54, dur: 4 } },
      { text: 'Bigger puddles', set: { area: 66 } },
      { text: '+1 puddle', set: { count: 2 } },
      { text: 'Stronger splashes', set: { dmg: 10 } },
      { text: 'Bigger, and they last longer', set: { area: 78, dur: 5 } },
      { text: '+1 puddle, much stronger', set: { count: 3, dmg: 15, cd: 2 } },
    ],
    evo: { name: 'Tidal Wave', about: 'A giant wave sweeps everybody away!', needs: 'cloud', color: '#7FD4FF', stats: { dmg: 20, cd: 1.8, count: 4, area: 92, dur: 5 } },
    locked: 'Win an Adventure Run',
  },
  {
    id: 'thunder',
    name: 'Thunder Puff',
    color: '#8C9BFF',
    levels: [
      { text: 'A little cloud that zaps from critter to critter', set: { dmg: 14, cd: 1.2, count: 1, area: 230, bounce: 1 } },
      { text: 'Zaps 1 more critter', set: { bounce: 2 } },
      { text: 'Stronger zaps', set: { dmg: 20 } },
      { text: 'Zaps faster', set: { cd: 0.95 } },
      { text: '+1 cloud', set: { count: 2 } },
      { text: 'Stronger, and zaps 2 more critters', set: { bounce: 4, dmg: 28 } },
    ],
    evo: { name: 'Thunder Party', about: 'Three party clouds zap whole crowds at once!', needs: 'jar', color: '#C3A8FF', stats: { dmg: 34, cd: 0.66, count: 3, area: 280, bounce: 6 } },
    locked: 'Win in Sugarland',
  },
  {
    id: 'drum',
    name: 'Drum Beat',
    color: '#FF8552',
    levels: [
      { text: 'Boom boom boom BOOM! Beats push critters back', set: { dmg: 9, cd: 1.15, area: 105 } },
      { text: 'Louder: reaches further', set: { area: 122 } },
      { text: 'Stronger beats', set: { dmg: 14 } },
      { text: 'Faster beats', set: { cd: 0.95 } },
      { text: 'Louder and stronger', set: { area: 142, dmg: 17 } },
      { text: 'Much stronger and faster', set: { dmg: 25, cd: 0.85 } },
    ],
    evo: { name: 'Rock Concert', about: 'The music is so good that everybody stops to dance!', needs: 'drumstick', color: '#FF9AE0', stats: { dmg: 42, cd: 0.7, area: 215 } },
    locked: 'Beat 10 bosses',
  },
  {
    id: 'sunflower',
    name: 'Sunflower Buddy',
    color: '#FFB92E',
    levels: [
      { text: 'Plants a flower that shoots seeds', set: { dmg: 11, cd: 4.6, count: 1, area: 230, speed: 400, dur: 7 } },
      { text: 'Stronger seeds', set: { dmg: 15 } },
      { text: '+1 flower', set: { count: 2 } },
      { text: 'Stronger, and shoots further', set: { area: 265, dmg: 18 } },
      { text: 'Seeds fly right through', set: { pierce: 1 } },
      { text: '+1 flower, stronger seeds', set: { count: 3, dmg: 24 } },
    ],
    evo: { name: 'Sunflower Garden', about: 'A ring of giant flowers that shoot sunbeams!', needs: 'can', color: '#FFE04A', stats: { dmg: 26, cd: 5, count: 6, area: 290, speed: 460, pierce: 3, dur: 8 } },
    locked: 'Reach level 25 in one run',
  },
];

export const ABILITY_IDS: readonly AbilityId[] = ABILITIES.map((a) => a.id);
const BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));
export const abilityById = (id: AbilityId): AbilityDef => BY_ID.get(id)!;
export const MAX_ABILITY_LEVEL = 6;

/** Plain numbers for a level (1-6), or for the evolved form, before any passive items. */
export function baseStats(def: AbilityDef, level: number, evolved: boolean): AbilityStats {
  const s: AbilityStats = { ...ZERO };
  for (let i = 0; i < level && i < def.levels.length; i++) Object.assign(s, def.levels[i].set);
  if (evolved) Object.assign(s, def.evo.stats);
  return s;
}
