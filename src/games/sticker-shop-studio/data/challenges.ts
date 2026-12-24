import type { Scene } from '../engine/scene';
import { STICKER_BY_ID } from './stickers';
import type { ShopId, StickerDef } from './types';

/** Optional decorating ideas. There is no timer and no wrong answer: the ticks just fill in. */
export interface Goal {
  text: string;
  /** How many are wanted. */
  need: number;
  /** A sticker that shows what to look for. */
  hint: string;
  /** Counts what is in the shop so far. */
  count: (stickers: readonly StickerDef[]) => number;
}
export interface Challenge {
  id: string;
  shop: ShopId;
  name: string;
  stars: 1 | 2 | 3;
  goals: Goal[];
}

const some = (need: number, text: string, hint: string, test: (d: StickerDef) => boolean): Goal => ({ text, need, hint, count: (all) => all.filter(test).length });
/** Like `some`, but copies of the same sticker count once. */
const kinds = (need: number, text: string, hint: string, test: (d: StickerDef) => boolean): Goal => ({ text, need, hint, count: (all) => new Set(all.filter(test).map((d) => d.id)).size });
const colours = (need: number): Goal => ({ text: `${need} different colours`, need, hint: 'balloons', count: (all) => new Set(all.map((d) => d.colors[0])).size });

const animals = (d: StickerDef) => d.cat === 'characters' || (d.cat === 'special' && d.tags.includes('welcome') && d.id !== 'balloon-arch');

export const CHALLENGES: readonly Challenge[] = [
  { id: 'burger-lunch', shop: 'burger', name: 'Lunch time!', stars: 1, goals: [kinds(4, '4 yummy meals', 'burger', (d) => d.tags.includes('meal')), some(3, '3 drinks', 'cola', (d) => d.cat === 'drinks')] },
  { id: 'burger-friends', shop: 'burger', name: 'Burger party', stars: 2, goals: [some(5, '5 animal friends', 'bear-chef', animals), some(4, '4 places to sit', 'diner-stool', (d) => d.tags.includes('seat')), some(3, '3 party things', 'bunting', (d) => d.tags.includes('party'))] },
  { id: 'burger-red', shop: 'burger', name: 'Red and yellow diner', stars: 3, goals: [some(12, '12 red things', 'burger-table', (d) => d.colors.includes('red')), some(8, '8 yellow things', 'diner-sofa', (d) => d.colors.includes('yellow')), some(4, '4 signs', 'sign-burgers', (d) => d.cat === 'signs')] },

  { id: 'bakery-fresh', shop: 'bakery', name: 'Fresh from the oven', stars: 1, goals: [kinds(9, '9 different bakes', 'croissant', (d) => d.tags.includes('baked')), some(1, '1 oven', 'oven', (d) => d.id === 'oven')] },
  { id: 'bakery-colour', shop: 'bakery', name: 'Colourful bakery', stars: 2, goals: [colours(7), kinds(6, '6 sweet treats', 'cupcake-pink', (d) => d.tags.includes('sweet')), some(3, '3 plants', 'tulips', (d) => d.cat === 'plants')] },
  { id: 'bakery-tea', shop: 'bakery', name: 'Tea party for friends', stars: 3, goals: [some(6, '6 animal friends', 'cat-baker', animals), some(4, '4 drinks', 'teacup', (d) => d.cat === 'drinks'), some(3, '3 tables', 'cafe-table', (d) => d.tags.includes('table')), some(4, '4 places to sit', 'cafe-chair', (d) => d.tags.includes('seat'))] },

  { id: 'candy-full', shop: 'candy', name: 'Full of sweets', stars: 1, goals: [some(12, '12 sweet things', 'jar-rainbow', (d) => d.tags.includes('sweet'))] },
  { id: 'candy-pink', shop: 'candy', name: 'Pink, pink, pink!', stars: 2, goals: [some(14, '14 pink things', 'lolly-pink', (d) => d.colors.includes('pink')), some(3, '3 decorations', 'curtains', (d) => d.cat === 'decor')] },
  { id: 'candy-rainbow', shop: 'candy', name: 'Rainbow sweet shop', stars: 3, goals: [colours(8), kinds(10, '10 different sweets', 'lolly-mint', (d) => d.tags.includes('sweet')), some(4, '4 animal friends', 'cat-keeper', animals)] },

  { id: 'fashion-show', shop: 'fashion', name: 'Fashion show', stars: 1, goals: [kinds(5, '5 different outfits', 'dress-pink', (d) => d.tags.includes('outfit')), some(3, '3 animal friends', 'cat-stylist', animals)] },
  { id: 'fashion-shine', shop: 'fashion', name: 'Bags and sparkle', stars: 2, goals: [kinds(7, '7 bags and bits', 'bag-pink', (d) => d.cat === 'accessories'), some(7, '7 displays', 'mirror', (d) => d.tags.includes('display'))] },
  { id: 'fashion-welcome', shop: 'fashion', name: 'A warm welcome', stars: 3, goals: [some(6, '6 welcoming things', 'welcome', (d) => d.tags.includes('welcome')), some(4, '4 plants', 'roses', (d) => d.cat === 'plants'), some(3, '3 places to sit', 'pouffe', (d) => d.tags.includes('seat')), some(7, '7 purple things', 'bag-grape', (d) => d.colors.includes('purple'))] },
];
export const challengeById = (id: string | null) => CHALLENGES.find((c) => c.id === id);
export const TOTAL_STARS = CHALLENGES.reduce((n, c) => n + c.stars, 0);

export interface Tick {
  goal: Goal;
  have: number;
  done: boolean;
}
export function check(challenge: Challenge, scene: Scene): { ticks: Tick[]; done: boolean } {
  const defs = scene.flatMap((s) => STICKER_BY_ID.get(s.id) ?? []);
  const ticks = challenge.goals.map((goal) => {
    const have = Math.min(goal.need, goal.count(defs));
    return { goal, have, done: have >= goal.need };
  });
  return { ticks, done: ticks.every((t) => t.done) };
}
