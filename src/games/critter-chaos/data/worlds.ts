import type { BossId, EnemyId } from './creatures';

export type WorldId = 'woods' | 'sugar' | 'bay' | 'starfall';

export interface Wave {
  /** Minutes into the run. */
  at: number;
  /** Creature and how common it is. */
  mix: [EnemyId, number][];
}

export interface WorldDef {
  id: WorldId;
  name: string;
  about: string;
  unlock: string;
  /** Minutes until the last boss arrives. */
  minutes: number;
  bosses: { at: number; id: BossId }[];
  waves: Wave[];
  /** Multiplies creature health and damage. */
  hp: number;
  dmg: number;
  /** A helpful thing hidden on the ground. */
  feature: { kind: 'boost' | 'river' | 'heal' | 'magnet'; name: string; about: string };
  colors: { ground: string; ground2: string; accent: string; sky: string };
  music: { root: number; scale: 'major' | 'mixolydian' | 'lydian' | 'dorian'; tempo: number };
}

export const WORLDS: readonly WorldDef[] = [
  {
    id: 'woods',
    name: 'Whispering Woods',
    about: 'Giggling trees and naughty mushrooms',
    unlock: 'Ready to explore!',
    minutes: 6,
    bosses: [
      { at: 2, id: 'giantslime' },
      { at: 4, id: 'mushking' },
      { at: 6, id: 'greatacorn' },
    ],
    waves: [
      { at: 0, mix: [['slime', 1]] },
      { at: 0.6, mix: [['slime', 5], ['mushling', 3]] },
      { at: 1.2, mix: [['slime', 4], ['mushling', 3], ['acornling', 2], ['frog', 1]] },
      { at: 2, mix: [['mushling', 4], ['acornling', 2], ['beetle', 2], ['snail', 1], ['stump', 1], ['frog', 1]] },
      { at: 2.8, mix: [['bee', 3], ['slime', 3], ['beetle', 2], ['goblin', 1], ['owl', 1.5], ['frog', 1]] },
      { at: 3.6, mix: [['acornling', 2], ['goblin', 2], ['mushling', 4], ['snail', 1], ['shadow', 1], ['stump', 1.5]] },
      { at: 4.4, mix: [['bee', 4], ['shadow', 2], ['beetle', 3], ['goblin', 1], ['frog', 2], ['owl', 1]] },
      { at: 5.2, mix: [['bee', 3], ['acornling', 2], ['shadow', 2], ['beetle', 3], ['mushling', 3], ['goblin', 1], ['stump', 1], ['owl', 1], ['frog', 1]] },
    ],
    hp: 1,
    dmg: 1,
    feature: { kind: 'boost', name: 'Springy mushrooms', about: 'Run over one for a burst of speed!' },
    colors: { ground: '#8BCF68', ground2: '#7CC25A', accent: '#3E9B4F', sky: '#BFF0A8' },
    music: { root: 67, scale: 'major', tempo: 124 },
  },
  {
    id: 'sugar',
    name: 'Sugarland',
    about: 'Chocolate rivers and very cross cupcakes',
    unlock: 'Win in Whispering Woods',
    minutes: 6.5,
    bosses: [
      { at: 3, id: 'queenbee' },
      { at: 6.5, id: 'gummygoliath' },
    ],
    waves: [
      { at: 0, mix: [['gummy', 1]] },
      { at: 0.6, mix: [['gummy', 4], ['jellybean', 2]] },
      { at: 1.4, mix: [['gummy', 3], ['jellybean', 2], ['choco', 2], ['ginger', 1]] },
      { at: 2.2, mix: [['choco', 3], ['cupcake', 1.5], ['lolly', 2], ['gummy', 2], ['sheep', 1.5]] },
      { at: 3.2, mix: [['jellybean', 3], ['peppermint', 2], ['cupcake', 2], ['gummy', 3], ['fizz', 1.5]] },
      { at: 4.2, mix: [['lolly', 3], ['choco', 3], ['bee', 3], ['cupcake', 1], ['sheep', 1.5], ['ginger', 1]] },
      { at: 5.3, mix: [['peppermint', 3], ['jellybean', 3], ['cupcake', 3], ['lolly', 2], ['choco', 2], ['fizz', 1], ['sheep', 1], ['ginger', 1]] },
    ],
    hp: 1.12,
    dmg: 1.08,
    feature: { kind: 'river', name: 'Chocolate rivers', about: 'Critters get stuck in the sticky chocolate!' },
    colors: { ground: '#FFCBE0', ground2: '#FFB8D2', accent: '#E0579A', sky: '#FFE3F0' },
    music: { root: 65, scale: 'mixolydian', tempo: 130 },
  },
  {
    id: 'bay',
    name: 'Bubble Bay',
    about: 'Wobbly jellies under the sparkling sea',
    unlock: 'Win in Sugarland',
    minutes: 7,
    bosses: [
      { at: 3.2, id: 'captainpinch' },
      { at: 7, id: 'grandpuffer' },
    ],
    waves: [
      { at: 0, mix: [['fish', 1]] },
      { at: 0.6, mix: [['fish', 4], ['jelly', 3]] },
      { at: 1.4, mix: [['jelly', 3], ['shrimp', 2], ['fish', 3], ['hermit', 1]] },
      { at: 2.3, mix: [['crab', 2], ['fish', 3], ['puffer', 1], ['shrimp', 1], ['turtle', 0.7], ['octo', 0.7]] },
      { at: 3.4, mix: [['seahorse', 2], ['jelly', 3], ['shrimp', 3], ['puffer', 1], ['hermit', 1]] },
      { at: 4.6, mix: [['crab', 3], ['puffer', 1], ['fish', 5], ['octo', 0.8], ['turtle', 0.7]] },
      { at: 5.8, mix: [['shrimp', 3], ['seahorse', 2], ['crab', 3], ['puffer', 2], ['jelly', 3], ['hermit', 0.7], ['octo', 0.7], ['turtle', 0.6]] },
    ],
    hp: 1.2,
    dmg: 1.15,
    feature: { kind: 'heal', name: 'Bubble clams', about: 'Visit a glowing clam to get some health back!' },
    colors: { ground: '#4DB8D2', ground2: '#43A9C6', accent: '#1C7BA8', sky: '#9BE8F0' },
    music: { root: 62, scale: 'lydian', tempo: 120 },
  },
  {
    id: 'starfall',
    name: 'Starfall Valley',
    about: 'Glowing crystals and giggling aliens',
    unlock: 'Win in Bubble Bay',
    minutes: 7.5,
    bosses: [
      { at: 3.5, id: 'cosmicjelly' },
      { at: 7.5, id: 'grumpymoon' },
    ],
    waves: [
      { at: 0, mix: [['spaceblob', 1]] },
      { at: 0.6, mix: [['spaceblob', 4], ['moonmouse', 2]] },
      { at: 1.4, mix: [['spaceblob', 3], ['ufo', 2], ['moonmouse', 2], ['bot', 1]] },
      { at: 2.4, mix: [['sprout', 2], ['rocky', 2], ['spaceblob', 4], ['star', 1.5]] },
      { at: 3.6, mix: [['comet', 2], ['moonmouse', 3], ['ufo', 2], ['rocky', 1], ['egg', 1]] },
      { at: 4.8, mix: [['rocky', 3], ['sprout', 2], ['spaceblob', 4], ['comet', 2], ['bot', 1.5], ['star', 1]] },
      { at: 6, mix: [['moonmouse', 3], ['ufo', 3], ['rocky', 3], ['comet', 3], ['sprout', 2], ['bot', 1], ['star', 1], ['egg', 1]] },
    ],
    hp: 1.3,
    dmg: 1.2,
    feature: { kind: 'magnet', name: 'Star magnets', about: 'Step on one to pull in every star nearby!' },
    colors: { ground: '#4A3F92', ground2: '#423782', accent: '#8F7BFF', sky: '#6B5AC8' },
    music: { root: 64, scale: 'dorian', tempo: 126 },
  },
];
export const WORLD_IDS: readonly WorldId[] = WORLDS.map((w) => w.id);
const BY_ID = new Map(WORLDS.map((w) => [w.id, w]));
export const worldById = (id: WorldId): WorldDef => BY_ID.get(id)!;

// ---- Ground features -----------------------------------------------------------------------

/** Chocolate river: a wiggly band that repeats down the map. Distance from its middle line. */
export const RIVER_GAP = 1100;
export const RIVER_HALF = 46;
export function riverCentre(x: number): number {
  return Math.sin(x / 310) * 120 + Math.sin(x / 127) * 24;
}
export function inRiver(x: number, y: number): boolean {
  const off = y - 420 - riverCentre(x);
  const d = ((off % RIVER_GAP) + RIVER_GAP) % RIVER_GAP;
  return d < RIVER_HALF || d > RIVER_GAP - RIVER_HALF;
}
