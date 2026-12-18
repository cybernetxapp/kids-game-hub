import { CHARACTERS } from './characters';
import { TOYS } from './toys';

/**
 * Everything in the Toy Shop. Prices are in stars earned by playing: there is no real money,
 * no adverts and nothing random for sale. Some items can't be bought: an award unlocks them.
 */

export type ShopCategory = 'character' | 'dice' | 'hat' | 'effect' | 'toy';

export type Source = { kind: 'free' } | { kind: 'shop'; price: number } | { kind: 'award'; achievement: string };

export interface CosmeticDef {
  id: string;
  name: string;
  category: 'dice' | 'hat' | 'effect';
  blurb: string;
  source: Source;
  /** Dice: face colour, dots colour, edge colour. Effects: particle colours. */
  colors: string[];
}

export const DICE: readonly CosmeticDef[] = [
  { id: 'dice-classic', name: 'Classic Dice', category: 'dice', blurb: 'Crisp white with friendly dots.', source: { kind: 'free' }, colors: ['#FFFFFF', '#3B2A5A', '#D9D2EE'] },
  { id: 'dice-candy', name: 'Candy Dice', category: 'dice', blurb: 'Pink and sweet as a lollipop.', source: { kind: 'shop', price: 20 }, colors: ['#FF9ACB', '#FFFFFF', '#E0569A'] },
  { id: 'dice-wooden', name: 'Wooden Block', category: 'dice', blurb: 'Like a real toy building block.', source: { kind: 'shop', price: 25 }, colors: ['#E9B776', '#6B3E1E', '#B9814A'] },
  { id: 'dice-jelly', name: 'Jelly Dice', category: 'dice', blurb: 'Wibbly wobbly lime jelly.', source: { kind: 'shop', price: 30 }, colors: ['#9BE36A', '#1F6B2E', '#5DB93D'] },
  { id: 'dice-starry', name: 'Starry Night', category: 'dice', blurb: 'Deep blue with glowing stars.', source: { kind: 'shop', price: 35 }, colors: ['#2C3E8C', '#FFE066', '#1B2760'] },
  { id: 'dice-rainbow', name: 'Rainbow Dice', category: 'dice', blurb: 'Every colour at once!', source: { kind: 'award', achievement: 'champion-collector' }, colors: ['#FFFFFF', '#6C4DF6', '#FF8A3D'] },
  { id: 'dice-gold', name: 'Golden Dice', category: 'dice', blurb: 'For true Toybox legends.', source: { kind: 'award', achievement: 'big-winner' }, colors: ['#FFCF3F', '#8A5A00', '#E0A400'] },
];

export const HATS: readonly CosmeticDef[] = [
  { id: 'hat-party', name: 'Party Hat', category: 'hat', blurb: 'Every turn is a party!', source: { kind: 'shop', price: 15 }, colors: ['#FF6FB5', '#FFD447'] },
  { id: 'hat-bow', name: 'Big Bow', category: 'hat', blurb: 'A bow as big as a smile.', source: { kind: 'shop', price: 15 }, colors: ['#FF5A7A', '#FFFFFF'] },
  { id: 'hat-shades', name: 'Cool Shades', category: 'hat', blurb: 'Too cool for the toybox.', source: { kind: 'shop', price: 20 }, colors: ['#2C2C44', '#7FD3FF'] },
  { id: 'hat-propeller', name: 'Propeller Cap', category: 'hat', blurb: 'Whirr! Almost flying.', source: { kind: 'shop', price: 25 }, colors: ['#3E7FE0', '#FFD447', '#E8434A'] },
  { id: 'hat-pirate', name: 'Pirate Hat', category: 'hat', blurb: 'Arr! Treasure ahoy!', source: { kind: 'shop', price: 25 }, colors: ['#2C2C44', '#FFFFFF'] },
  { id: 'hat-crown', name: 'Champion Crown', category: 'hat', blurb: 'Only for Toybox Champions.', source: { kind: 'award', achievement: 'toybox-champion' }, colors: ['#FFCF3F', '#E8434A'] },
];

export const EFFECTS: readonly CosmeticDef[] = [
  { id: 'fx-confetti', name: 'Confetti', category: 'effect', blurb: 'A happy burst of paper confetti.', source: { kind: 'free' }, colors: ['#FF6FB5', '#FFD447', '#5EA8E8', '#5FC46A', '#9B6CF0'] },
  { id: 'fx-balloons', name: 'Balloons', category: 'effect', blurb: 'Balloons float up to the ceiling.', source: { kind: 'shop', price: 20 }, colors: ['#E8434A', '#FFD447', '#3E7FE0', '#5FC46A'] },
  { id: 'fx-bubbles', name: 'Bubbles', category: 'effect', blurb: 'Shimmering soap bubbles.', source: { kind: 'shop', price: 20 }, colors: ['#BDE8FF', '#E9D4FF', '#FFFFFF'] },
  { id: 'fx-stars', name: 'Star Shower', category: 'effect', blurb: 'Golden stars rain down.', source: { kind: 'shop', price: 30 }, colors: ['#FFD447', '#FFB01F', '#FFF3B0'] },
  { id: 'fx-fireworks', name: 'Fireworks', category: 'effect', blurb: 'Whizz, pop, sparkle!', source: { kind: 'award', achievement: 'hard-hero' }, colors: ['#FF6FB5', '#FFD447', '#7FD3FF', '#B58BFF'] },
];

export const COSMETICS: readonly CosmeticDef[] = [...DICE, ...HATS, ...EFFECTS];
export const COSMETIC_BY_ID = new Map(COSMETICS.map((c) => [c.id, c]));

export const DEFAULT_DICE = 'dice-classic';
export const DEFAULT_EFFECT = 'fx-confetti';

export interface ShopEntry {
  id: string;
  category: ShopCategory;
  name: string;
  price: number | null;
  /** Award that unlocks it instead of a price. */
  award?: string;
}

/** Every item listed in the shop, in display order. Free starter items aren't listed. */
export const SHOP: readonly ShopEntry[] = [
  ...CHARACTERS.filter((c) => c.unlock.kind !== 'starter').map((c) => ({
    id: c.id,
    category: 'character' as const,
    name: c.name,
    price: c.unlock.kind === 'shop' ? c.unlock.price : null,
    award: c.unlock.kind === 'award' ? c.unlock.achievement : undefined,
  })),
  ...COSMETICS.filter((c) => c.source.kind !== 'free').map((c) => ({
    id: c.id,
    category: c.category,
    name: c.name,
    price: c.source.kind === 'shop' ? c.source.price : null,
    award: c.source.kind === 'award' ? c.source.achievement : undefined,
  })),
  ...TOYS.filter((t) => t.source.kind === 'shop').map((t) => ({
    id: t.id,
    category: 'toy' as const,
    name: t.name,
    price: t.source.kind === 'shop' ? t.source.price : null,
  })),
];

export const SHOP_BY_ID = new Map(SHOP.map((s) => [s.id, s]));
