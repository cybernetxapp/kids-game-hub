import type { Rarity } from './rarity';
import type { PlaceId } from './zones';

/**
 * Everything sold in the Tackle Shop, as data. Prices are in Shell Coins.
 *
 * Upgrades change how fishing works (see engine/loadout.ts); cosmetics only change looks
 * and are never needed to progress. Items with `levels` are bought once per level
 * (gadgets); everything else is owned or not, and one item per slot is equipped.
 */

export type Slot = 'rod' | 'line' | 'sinker' | 'hook' | 'bait' | 'boat' | 'lineColor' | 'deco' | 'hat';
export type Category = Slot | 'gadget';

export interface CategoryInfo {
  id: Category;
  label: string;
  blurb: string;
  cosmetic: boolean;
}

export const CATEGORIES: readonly CategoryInfo[] = [
  { id: 'line', label: 'Lines', blurb: 'A longer line lets you dive deeper.', cosmetic: false },
  { id: 'rod', label: 'Rods', blurb: 'Stronger rods land bigger fish and earn more coins.', cosmetic: false },
  { id: 'sinker', label: 'Sinkers', blurb: 'Heavier sinkers dive faster but are harder to steer.', cosmetic: false },
  { id: 'hook', label: 'Hooks', blurb: 'Bigger hooks catch fish from further away.', cosmetic: false },
  { id: 'bait', label: 'Bait', blurb: 'Special bait attracts rarer fish.', cosmetic: false },
  { id: 'gadget', label: 'Gadgets', blurb: 'Clever helpers for your dives.', cosmetic: false },
  { id: 'boat', label: 'Boat Paint', blurb: 'Just for fun!', cosmetic: true },
  { id: 'lineColor', label: 'Line Colour', blurb: 'Just for fun!', cosmetic: true },
  { id: 'deco', label: 'Boat Decor', blurb: 'Just for fun!', cosmetic: true },
  { id: 'hat', label: 'Hats', blurb: 'Just for fun!', cosmetic: true },
];

export type HookLook = 'plain' | 'wide' | 'magnet' | 'star' | 'key';

export interface ItemDef {
  id: string;
  category: Category;
  name: string;
  description: string;
  /** One-line summary of what it changes, shown in the shop. */
  effect: string;
  /** Price of the item (or of level 1 for gadgets). 0 = starter item. */
  price: number;
  /** Gadgets: the price of each level, in order. */
  levels?: readonly number[];
  /** Effect text per level for gadgets. */
  levelEffects?: readonly string[];
  /** Gear for one place only (Frozen Bay, Sunken City). Ocean gear and all cosmetics leave it out. */
  place?: PlaceId;
  /** Main colour for artwork. */
  color: string;
  color2?: string;
  // ---- stats (only the relevant ones are set) ----
  /** Line: deepest metres. */
  depth?: number;
  /** Rod: biggest fish size it can land, and coin bonus. */
  maxSize?: number;
  coinBonus?: number;
  reel?: number;
  /** Sinker: descent speed multiplier. */
  sink?: number;
  /** Hook: catch radius in world units. */
  radius?: number;
  /** Hook: nearby fish drift towards it. */
  magnet?: boolean;
  /** Hook: how it is drawn in the water. Left out = a plain hook. */
  look?: HookLook;
  /** Hook: glows, and lights up more of the dark. */
  glow?: boolean;
  /** Sinker: leaves a trail of bubbles. */
  trail?: boolean;
  /** Rod: sparkles as you fish. */
  sparkle?: boolean;
  /** Bait: rarity weight multipliers inside the given zone indexes. */
  boost?: { zones: readonly number[]; mult: Partial<Record<Rarity, number>> };
}

export const ITEMS: readonly ItemDef[] = [
  // ---- Lines ---------------------------------------------------------------------------
  { id: 'line-basic', category: 'line', name: 'Basic Line', description: 'A short, trusty fishing line.', effect: 'Reaches 100 m', price: 0, color: '#F4F1E8', depth: 100 },
  { id: 'line-strong', category: 'line', name: 'Strong Line', description: 'Long enough to reach the coral reefs.', effect: 'Reaches 300 m · Coral Kingdom', price: 80, color: '#9EE07A', depth: 300 },
  { id: 'line-deepwater', category: 'line', name: 'Deepwater Line', description: 'Down through the swaying kelp forest.', effect: 'Reaches 600 m · Kelp Forest', price: 240, color: '#5CC7E0', depth: 600 },
  { id: 'line-reinforced', category: 'line', name: 'Reinforced Line', description: 'Tough enough for the glowing Twilight Zone.', effect: 'Reaches 1,200 m · Twilight Zone', price: 600, color: '#6C8BFF', depth: 1200 },
  { id: 'line-abyss', category: 'line', name: 'Abyss Line', description: 'Into the inky Midnight Zone.', effect: 'Reaches 3,000 m · Midnight Zone', price: 1400, color: '#3BE0D0', depth: 3000 },
  { id: 'line-crystal', category: 'line', name: 'Crystal Line', description: 'Spun with crystal thread for the Crystal Abyss.', effect: 'Reaches 6,000 m · Crystal Abyss', price: 3200, color: '#C38BFF', depth: 6000 },
  { id: 'line-trench', category: 'line', name: 'Trench Line', description: 'The longest line ever made. All the way to the bottom!', effect: 'Reaches 10,000 m · The Deep Trench', price: 7000, color: '#FF8A5C', depth: 10000 },

  // ---- Rods -----------------------------------------------------------------------------
  { id: 'rod-starter', category: 'rod', name: 'Starter Rod', description: 'Your very first rod.', effect: 'Lands small & medium fish', price: 0, color: '#D9A066', maxSize: 2, coinBonus: 0, reel: 1 },
  { id: 'rod-wooden', category: 'rod', name: 'Wooden Rod', description: 'Smooth polished wood, reels a bit quicker.', effect: '+10% coins · faster reel', price: 60, color: '#A86B3C', maxSize: 2, coinBonus: 0.1, reel: 1.15 },
  { id: 'rod-reef', category: 'rod', name: 'Reef Rod', description: 'Strong enough for turtles and big groupers.', effect: 'Lands LARGE fish · +20% coins', price: 300, color: '#FF7AA8', color2: '#FFD43B', maxSize: 3, coinBonus: 0.2, reel: 1.2 },
  { id: 'rod-deep', category: 'rod', name: 'Deep Sea Rod', description: 'Built for the dark and the deep.', effect: 'Lands large fish · +35% coins', price: 900, color: '#2E64FF', color2: '#7FE7FF', maxSize: 3, coinBonus: 0.35, reel: 1.3 },
  { id: 'rod-crystal', category: 'rod', name: 'Crystal Rod', description: 'Glittering and super strong.', effect: 'Lands HUGE fish · +50% coins', price: 2600, color: '#C38BFF', color2: '#FFFFFF', maxSize: 4, coinBonus: 0.5, reel: 1.4 },
  { id: 'rod-abyss', category: 'rod', name: 'Legendary Abyss Rod', description: 'The rod of legends. It sparkles as you fish.', effect: 'Lands huge fish · +80% coins', price: 6500, color: '#FFB21E', color2: '#FF4FB0', maxSize: 4, coinBonus: 0.8, reel: 1.55, sparkle: true },

  // ---- Sinkers --------------------------------------------------------------------------
  { id: 'sinker-pebble', category: 'sinker', name: 'Pebble Sinker', description: 'Light and easy to steer.', effect: 'Normal speed · easiest steering', price: 0, color: '#A3A9B3', sink: 1 },
  { id: 'sinker-lead', category: 'sinker', name: 'Round Sinker', description: 'A bit heavier for quicker dives.', effect: '30% faster dives', price: 120, color: '#6F7A8C', sink: 1.3 },
  { id: 'sinker-torpedo', category: 'sinker', name: 'Torpedo Sinker', description: 'Zooms down, but steers a little wider.', effect: '65% faster dives · harder steering', price: 700, color: '#E0532F', sink: 1.65 },
  { id: 'sinker-comet', category: 'sinker', name: 'Comet Sinker', description: 'Super fast! Leaves a trail of bubbles.', effect: 'Twice as fast · hardest steering', price: 2400, color: '#FFB21E', sink: 2, trail: true },

  // ---- Hooks ----------------------------------------------------------------------------
  { id: 'hook-basic', category: 'hook', name: 'Basic Hook', description: 'A simple silver hook.', effect: 'Normal catch range', price: 0, color: '#C9D3DD', radius: 0.95 },
  { id: 'hook-sharp', category: 'hook', name: 'Sharp Hook', description: 'Shiny and sharp.', effect: 'Slightly bigger catch range', price: 90, color: '#7FE7FF', radius: 1.1 },
  { id: 'hook-wide', category: 'hook', name: 'Wide Catch Hook', description: 'Extra wide so fish are easier to catch.', effect: 'Much bigger catch range', price: 450, color: '#3CCB73', radius: 1.3, look: 'wide' },
  { id: 'hook-magnet', category: 'hook', name: 'Magnet Hook', description: 'Fish feel curious and swim a little closer.', effect: 'Big range · fish drift closer', price: 1600, color: '#FF4F5E', radius: 1.4, magnet: true, look: 'magnet' },
  { id: 'hook-star', category: 'hook', name: 'Starlight Hook', description: 'A glowing star hook that lights up the deep.', effect: 'Biggest range · fish drift closer · glows', price: 4500, color: '#FFE04D', radius: 1.6, magnet: true, look: 'star', glow: true },

  // ---- Bait -----------------------------------------------------------------------------
  { id: 'bait-basic', category: 'bait', name: 'Basic Bait', description: 'A tasty wiggly worm.', effect: 'No bonus', price: 0, color: '#E58BA0', boost: { zones: [], mult: {} } },
  {
    id: 'bait-tropical',
    category: 'bait',
    name: 'Tropical Bait',
    description: 'Fruity bait loved by reef fish.',
    effect: 'More rare fish in Shallows & Coral',
    price: 50,
    color: '#FFB020',
    boost: { zones: [0, 1], mult: { common: 0.8, uncommon: 1.4, rare: 1.9, epic: 2.2 } },
  },
  {
    id: 'bait-shimmer',
    category: 'bait',
    name: 'Shimmer Bait',
    description: 'Sparkly bait that catches the eye in dim water.',
    effect: 'More rare fish in Kelp & Twilight',
    price: 400,
    color: '#7FE7FF',
    boost: { zones: [2, 3], mult: { common: 0.8, uncommon: 1.3, rare: 1.8, epic: 2.1, legendary: 2.2 } },
  },
  {
    id: 'bait-deep',
    category: 'bait',
    name: 'Deep Sea Bait',
    description: 'Glowing bait for the darkest depths.',
    effect: 'More rare fish from Midnight down',
    price: 1800,
    color: '#3BE0D0',
    boost: { zones: [4, 5, 6], mult: { common: 0.8, uncommon: 1.3, rare: 1.7, epic: 2.1, legendary: 2.3, mythical: 2 } },
  },
  {
    id: 'bait-legendary',
    category: 'bait',
    name: 'Legendary Bait',
    description: 'Golden bait that legendary fish can’t resist.',
    effect: 'More rare fish everywhere',
    price: 6000,
    color: '#FFD15C',
    color2: '#FF4FB0',
    boost: { zones: [0, 1, 2, 3, 4, 5, 6], mult: { common: 0.7, uncommon: 1.3, rare: 1.7, epic: 2.3, legendary: 2.8, mythical: 3 } },
  },

  // ---- Frozen Bay gear: only used there ---------------------------------------
  { id: 'fz-line-0', category: 'line', place: 'frozen', name: 'Frost Line', description: 'A frosty white line for the snowy shallows.', effect: 'Reaches 100 m', price: 0, color: '#EAF6FF', depth: 100 },
  { id: 'fz-line-1', category: 'line', place: 'frozen', name: 'Snowdrift Line', description: 'Long enough to reach the walrus rocks.', effect: 'Reaches 300 m · Walrus Rocks', price: 100, color: '#BFE6FF', depth: 300 },
  { id: 'fz-line-2', category: 'line', place: 'frozen', name: 'Icicle Line', description: 'Down into the glittering blue ice caves.', effect: 'Reaches 600 m · Blue Ice Caves', price: 300, color: '#7FD6F5', depth: 600 },
  { id: 'fz-line-3', category: 'line', place: 'frozen', name: 'Aurora Line', description: 'It shimmers green under the northern lights.', effect: 'Reaches 1,200 m · Aurora Waters', price: 750, color: '#7CFFB2', depth: 1200 },
  { id: 'fz-line-4', category: 'line', place: 'frozen', name: 'Midnight Ice Line', description: 'Tough enough for the dark under the ice.', effect: 'Reaches 3,000 m · Midnight Ice', price: 1750, color: '#B79BFF', depth: 3000 },
  { id: 'fz-line-5', category: 'line', place: 'frozen', name: 'Glacier Line', description: 'Reaches the roots of the great glacier.', effect: 'Reaches 6,000 m · Glacier Roots', price: 4000, color: '#5CA8FF', depth: 6000 },
  { id: 'fz-line-6', category: 'line', place: 'frozen', name: 'Frost Heart Line', description: 'All the way down to the glowing Frost Heart!', effect: 'Reaches 10,000 m · The Frost Heart', price: 8800, color: '#FFFFFF', depth: 10000 },
  { id: 'fz-rod-0', category: 'rod', place: 'frozen', name: 'Driftwood Rod', description: 'A rod carved from wood washed up on the ice.', effect: 'Lands small & medium fish', price: 0, color: '#C9A27A', maxSize: 2, coinBonus: 0, reel: 1 },
  { id: 'fz-rod-1', category: 'rod', place: 'frozen', name: 'Sled Rod', description: 'Made from an old red sledge. Whee!', effect: '+10% coins · faster reel', price: 75, color: '#E0533F', color2: '#FFFFFF', maxSize: 2, coinBonus: 0.1, reel: 1.15 },
  { id: 'fz-rod-2', category: 'rod', place: 'frozen', name: 'Walrus Tusk Rod', description: 'Strong as a walrus tusk, for big catches.', effect: 'Lands LARGE fish · +20% coins', price: 380, color: '#FFF6E6', color2: '#C9A27A', maxSize: 3, coinBonus: 0.2, reel: 1.2 },
  { id: 'fz-rod-3', category: 'rod', place: 'frozen', name: 'Icebreaker Rod', description: 'Built to crack through the thickest ice.', effect: 'Lands large fish · +35% coins', price: 1100, color: '#5CA8FF', color2: '#FFFFFF', maxSize: 3, coinBonus: 0.35, reel: 1.3 },
  { id: 'fz-rod-4', category: 'rod', place: 'frozen', name: 'Aurora Rod', description: 'It glows with the northern lights.', effect: 'Lands HUGE fish · +50% coins', price: 3200, color: '#7CFFB2', color2: '#C79BFF', maxSize: 4, coinBonus: 0.5, reel: 1.4 },
  { id: 'fz-rod-5', category: 'rod', place: 'frozen', name: 'Frost Queen Rod', description: 'Fit for the queen of Frozen Bay.', effect: 'Lands huge fish · +80% coins', price: 8000, color: '#DDEBFF', color2: '#7FA6FF', maxSize: 4, coinBonus: 0.8, reel: 1.55, sparkle: true },
  { id: 'fz-sinker-0', category: 'sinker', place: 'frozen', name: 'Snowball Sinker', description: 'A tight little snowball. Easy to steer.', effect: 'Normal speed · easiest steering', price: 0, color: '#FFFFFF', sink: 1 },
  { id: 'fz-sinker-1', category: 'sinker', place: 'frozen', name: 'Ice Cube Sinker', description: 'A heavy ice cube for quicker dives.', effect: '30% faster dives', price: 150, color: '#BFE6FF', sink: 1.3 },
  { id: 'fz-sinker-2', category: 'sinker', place: 'frozen', name: 'Icicle Sinker', description: 'A sharp icicle that zooms down.', effect: '65% faster dives · harder steering', price: 850, color: '#7FD6F5', sink: 1.65 },
  { id: 'fz-sinker-3', category: 'sinker', place: 'frozen', name: 'Avalanche Sinker', description: 'Whoosh! As fast as an avalanche.', effect: 'Twice as fast · hardest steering', price: 3000, color: '#5CA8FF', sink: 2, trail: true },
  { id: 'fz-hook-0', category: 'hook', place: 'frozen', name: 'Fishbone Hook', description: 'A hook carved from an old fishbone.', effect: 'Normal catch range', price: 0, color: '#F4EEE0', radius: 0.95 },
  { id: 'fz-hook-1', category: 'hook', place: 'frozen', name: 'Frost Hook', description: 'Cold and shiny.', effect: 'Slightly bigger catch range', price: 110, color: '#BFE6FF', radius: 1.1 },
  { id: 'fz-hook-2', category: 'hook', place: 'frozen', name: 'Snowflake Hook', description: 'Shaped like a snowflake, with lots of points to catch with.', effect: 'Much bigger catch range', price: 550, color: '#FFFFFF', radius: 1.3, look: 'wide' },
  { id: 'fz-hook-3', category: 'hook', place: 'frozen', name: 'Polar Magnet Hook', description: 'A polar magnet that pulls curious fish closer.', effect: 'Big range · fish drift closer', price: 2000, color: '#E0533F', radius: 1.4, magnet: true, look: 'magnet' },
  { id: 'fz-hook-4', category: 'hook', place: 'frozen', name: 'Northern Star Hook', description: 'Glows like the North Star.', effect: 'Biggest range · fish drift closer · glows', price: 5600, color: '#7CFFB2', radius: 1.6, magnet: true, look: 'star', glow: true },
  { id: 'fz-bait-0', category: 'bait', place: 'frozen', name: 'Krill Bait', description: 'Tiny pink krill. Everyone in Frozen Bay loves them.', effect: 'No bonus', price: 0, color: '#FF8A7A', boost: { zones: [], mult: {} } },
  { id: 'fz-bait-1', category: 'bait', place: 'frozen', name: 'Snow Shrimp Bait', description: 'Little snow shrimp for the top of the bay.', effect: 'More rare fish in Snowy Shallows & Walrus Rocks', price: 60, color: '#FFC2B8', boost: { zones: [0, 1], mult: { common: 0.8, uncommon: 1.4, rare: 1.9, epic: 2.2 } } },
  { id: 'fz-bait-2', category: 'bait', place: 'frozen', name: 'Glow Plankton Bait', description: 'Glowing plankton for the caves and the aurora.', effect: 'More rare fish in Ice Caves & Aurora Waters', price: 500, color: '#7CFFB2', boost: { zones: [2, 3], mult: { common: 0.8, uncommon: 1.3, rare: 1.8, epic: 2.1, legendary: 2.2 } } },
  { id: 'fz-bait-3', category: 'bait', place: 'frozen', name: 'Ice Crystal Bait', description: 'Sparkly ice crystals for the deep cold.', effect: 'More rare fish from Midnight Ice down', price: 2200, color: '#BFF2FF', boost: { zones: [4, 5, 6], mult: { common: 0.8, uncommon: 1.3, rare: 1.7, epic: 2.1, legendary: 2.3, mythical: 2 } } },
  { id: 'fz-bait-4', category: 'bait', place: 'frozen', name: 'Aurora Bait', description: 'Bait that shines with the northern lights.', effect: 'More rare fish everywhere in Frozen Bay', price: 7500, color: '#7CFFB2', color2: '#C79BFF', boost: { zones: [0, 1, 2, 3, 4, 5, 6], mult: { common: 0.7, uncommon: 1.3, rare: 1.7, epic: 2.3, legendary: 2.8, mythical: 3 } } },

  // ---- Sunken City gear: only used there ---------------------------------------
  { id: 'ct-line-0', category: 'line', place: 'city', name: 'Garden Twine', description: 'Garden string, just right for the sunken gardens.', effect: 'Reaches 100 m', price: 0, color: '#8FB85A', depth: 100 },
  { id: 'ct-line-1', category: 'line', place: 'city', name: 'Market Rope', description: 'A strong rope from the old market.', effect: 'Reaches 300 m · Market Square', price: 120, color: '#C9874A', depth: 300 },
  { id: 'ct-line-2', category: 'line', place: 'city', name: 'Lantern Wire', description: 'Wire from the lamp posts, down to the lantern streets.', effect: 'Reaches 600 m · Lantern Streets', price: 360, color: '#FFB04D', depth: 600 },
  { id: 'ct-line-3', category: 'line', place: 'city', name: 'Bookmark Ribbon', description: 'A long silk bookmark, all the way to the library.', effect: 'Reaches 1,200 m · The Great Library', price: 900, color: '#B067FF', depth: 1200 },
  { id: 'ct-line-4', category: 'line', place: 'city', name: 'Royal Silk', description: 'Royal silk for the Lost Palace.', effect: 'Reaches 3,000 m · The Lost Palace', price: 2100, color: '#E0333F', depth: 3000 },
  { id: 'ct-line-5', category: 'line', place: 'city', name: 'Vault Chain', description: 'A golden chain from the royal vaults.', effect: 'Reaches 6,000 m · Royal Vaults', price: 4800, color: '#FFD15C', depth: 6000 },
  { id: 'ct-line-6', category: 'line', place: 'city', name: 'Clockwork Cable', description: 'Clockwork cable down to the city’s ticking heart!', effect: 'Reaches 10,000 m · The Clockwork Core', price: 10500, color: '#B8733A', depth: 10000 },
  { id: 'ct-rod-0', category: 'rod', place: 'city', name: 'Garden Cane Rod', description: 'A bamboo cane from the sunken gardens.', effect: 'Lands small & medium fish', price: 0, color: '#C9B47A', maxSize: 2, coinBonus: 0, reel: 1 },
  { id: 'ct-rod-1', category: 'rod', place: 'city', name: 'Market Rod', description: 'Bought from a market stall long ago.', effect: '+10% coins · faster reel', price: 90, color: '#FF8A5C', color2: '#FFD15C', maxSize: 2, coinBonus: 0.1, reel: 1.15 },
  { id: 'ct-rod-2', category: 'rod', place: 'city', name: 'Lamp-post Rod', description: 'A little lamp post, strong enough for big fish.', effect: 'Lands LARGE fish · +20% coins', price: 450, color: '#2F4A5C', color2: '#FFE28A', maxSize: 3, coinBonus: 0.2, reel: 1.2 },
  { id: 'ct-rod-3', category: 'rod', place: 'city', name: 'Scholar’s Quill Rod', description: 'A giant feather quill from the library.', effect: 'Lands large fish · +35% coins', price: 1350, color: '#FFFBF0', color2: '#3F6AB8', maxSize: 3, coinBonus: 0.35, reel: 1.3 },
  { id: 'ct-rod-4', category: 'rod', place: 'city', name: 'Royal Sceptre Rod', description: 'The king’s own sceptre!', effect: 'Lands HUGE fish · +50% coins', price: 3900, color: '#FFD15C', color2: '#E0333F', maxSize: 4, coinBonus: 0.5, reel: 1.4 },
  { id: 'ct-rod-5', category: 'rod', place: 'city', name: 'Golden Clockwork Rod', description: 'Tick, tock! A golden rod full of tiny gears.', effect: 'Lands huge fish · +80% coins', price: 9750, color: '#FFB04D', color2: '#FFFFFF', maxSize: 4, coinBonus: 0.8, reel: 1.55, sparkle: true },
  { id: 'ct-sinker-0', category: 'sinker', place: 'city', name: 'Marble Sinker', description: 'A shiny glass marble. Easy to steer.', effect: 'Normal speed · easiest steering', price: 0, color: '#3FA2C8', sink: 1 },
  { id: 'ct-sinker-1', category: 'sinker', place: 'city', name: 'Bell Sinker', description: 'A brass bell that rings as it sinks.', effect: '30% faster dives', price: 180, color: '#FFD15C', sink: 1.3 },
  { id: 'ct-sinker-2', category: 'sinker', place: 'city', name: 'Cannonball Sinker', description: 'An old cannonball for speedy dives.', effect: '65% faster dives · harder steering', price: 1050, color: '#3A3F4A', sink: 1.65 },
  { id: 'ct-sinker-3', category: 'sinker', place: 'city', name: 'Anvil Sinker', description: 'A heavy anvil. Down it goes!', effect: 'Twice as fast · hardest steering', price: 3600, color: '#6F7A8C', sink: 2, trail: true },
  { id: 'ct-hook-0', category: 'hook', place: 'city', name: 'Old Key Hook', description: 'An old key, bent into a hook.', effect: 'Normal catch range', price: 0, color: '#A8803A', radius: 0.95, look: 'key' },
  { id: 'ct-hook-1', category: 'hook', place: 'city', name: 'Silver Key Hook', description: 'A shiny silver key.', effect: 'Slightly bigger catch range', price: 135, color: '#C9D3DD', radius: 1.1, look: 'key' },
  { id: 'ct-hook-2', category: 'hook', place: 'city', name: 'Crown Hook', description: 'A hook with a tiny crown on top.', effect: 'Much bigger catch range', price: 675, color: '#FFD15C', radius: 1.3, look: 'wide' },
  { id: 'ct-hook-3', category: 'hook', place: 'city', name: 'Lantern Magnet Hook', description: 'A lantern magnet that pulls curious fish closer.', effect: 'Big range · fish drift closer', price: 2400, color: '#FFB04D', radius: 1.4, magnet: true, look: 'magnet' },
  { id: 'ct-hook-4', category: 'hook', place: 'city', name: 'Golden Key Hook', description: 'The golden key to the city. It glows!', effect: 'Biggest range · fish drift closer · glows', price: 6750, color: '#FFE28A', radius: 1.6, magnet: true, look: 'key', glow: true },
  { id: 'ct-bait-0', category: 'bait', place: 'city', name: 'Breadcrumb Bait', description: 'Breadcrumbs, the oldest bait there is.', effect: 'No bonus', price: 0, color: '#E0B87A', boost: { zones: [], mult: {} } },
  { id: 'ct-bait-1', category: 'bait', place: 'city', name: 'Honey Cake Bait', description: 'Sticky honey cake for the gardens and market.', effect: 'More rare fish in the Gardens & Market', price: 75, color: '#FFB020', boost: { zones: [0, 1], mult: { common: 0.8, uncommon: 1.4, rare: 1.9, epic: 2.2 } } },
  { id: 'ct-bait-2', category: 'bait', place: 'city', name: 'Lamp Glow Bait', description: 'Bait that glows like a street lamp.', effect: 'More rare fish in the Streets & Library', price: 600, color: '#FFE28A', boost: { zones: [2, 3], mult: { common: 0.8, uncommon: 1.3, rare: 1.8, epic: 2.1, legendary: 2.2 } } },
  { id: 'ct-bait-3', category: 'bait', place: 'city', name: 'Royal Jelly Bait', description: 'Royal jelly for the palace and deeper.', effect: 'More rare fish from the Palace down', price: 2700, color: '#FF5F8E', boost: { zones: [4, 5, 6], mult: { common: 0.8, uncommon: 1.3, rare: 1.7, epic: 2.1, legendary: 2.3, mythical: 2 } } },
  { id: 'ct-bait-4', category: 'bait', place: 'city', name: 'Golden Feast Bait', description: 'A golden feast for every fish in the city.', effect: 'More rare fish everywhere in the city', price: 9000, color: '#FFD15C', color2: '#FF5F8E', boost: { zones: [0, 1, 2, 3, 4, 5, 6], mult: { common: 0.7, uncommon: 1.3, rare: 1.7, epic: 2.3, legendary: 2.8, mythical: 3 } } },

  // ---- Gadgets (bought in levels, always active once owned) --------------------------------
  {
    id: 'gadget-fins',
    category: 'gadget',
    name: 'Steering Fins',
    description: 'Little fins on your sinker for nimble steering.',
    effect: 'Steer faster',
    price: 150,
    levels: [150, 500, 1500],
    levelEffects: ['Steering +25%', 'Steering +50%', 'Steering +80%'],
    color: '#3FA2FF',
  },
  {
    id: 'gadget-shield',
    category: 'gadget',
    name: 'Bubble Shield',
    description: 'A bubble that pops instead of bumping into things.',
    effect: 'Ignore bumps on each dive',
    price: 200,
    levels: [200, 900],
    levelEffects: ['1 free bump per dive', '2 free bumps per dive'],
    color: '#7FE7FF',
  },
  {
    id: 'gadget-sonar',
    category: 'gadget',
    name: 'Sonar',
    description: 'PING! Shows where rare fish are hiding.',
    effect: 'Reveal nearby fish',
    price: 350,
    levels: [350, 1200],
    levelEffects: ['1 ping per dive', '3 pings per dive'],
    color: '#3CCB73',
  },
  {
    id: 'gadget-scanner',
    category: 'gadget',
    name: 'Depth Scanner',
    description: 'Shows the next zone and warns you when something special is below.',
    effect: 'See what’s coming',
    price: 500,
    levels: [500],
    levelEffects: ['Next zone & special fish alerts'],
    color: '#B067FF',
  },
  {
    id: 'gadget-reel',
    category: 'gadget',
    name: 'Advanced Reel',
    description: 'A whirring reel that brings fish up faster.',
    effect: 'Faster reeling',
    price: 120,
    levels: [120, 450, 1500],
    levelEffects: ['Reel 30% faster', 'Reel 70% faster', 'Reel 2× faster'],
    color: '#FFB21E',
  },

  // ---- Cosmetics --------------------------------------------------------------------------
  { id: 'boat-red', category: 'boat', name: 'Cherry Red', description: 'A classic red boat.', effect: 'Boat colour', price: 0, color: '#F2554B', color2: '#FFFFFF' },
  { id: 'boat-blue', category: 'boat', name: 'Ocean Blue', description: 'Blue as the sea.', effect: 'Boat colour', price: 40, color: '#3D86F5', color2: '#FFFFFF' },
  { id: 'boat-mint', category: 'boat', name: 'Minty Green', description: 'Fresh and minty.', effect: 'Boat colour', price: 60, color: '#3CCB98', color2: '#FFF6D6' },
  { id: 'boat-lilac', category: 'boat', name: 'Lilac Dream', description: 'Soft and purple.', effect: 'Boat colour', price: 80, color: '#B48CFF', color2: '#FFE8F6' },
  { id: 'boat-sunny', category: 'boat', name: 'Sunshine Yellow', description: 'Bright and happy.', effect: 'Boat colour', price: 120, color: '#FFC83A', color2: '#FF7A1A' },
  { id: 'boat-gold', category: 'boat', name: 'Golden Boat', description: 'Shiny gold for champion fishers.', effect: 'Boat colour', price: 900, color: '#FFD15C', color2: '#C77800' },

  { id: 'linec-white', category: 'lineColor', name: 'White Line', description: 'Classic.', effect: 'Line colour', price: 0, color: '#FFFFFF' },
  { id: 'linec-pink', category: 'lineColor', name: 'Bubblegum Pink', description: 'Pretty in pink.', effect: 'Line colour', price: 30, color: '#FF8AC8' },
  { id: 'linec-lime', category: 'lineColor', name: 'Zesty Lime', description: 'Easy to spot.', effect: 'Line colour', price: 30, color: '#B6F25C' },
  { id: 'linec-orange', category: 'lineColor', name: 'Tangerine', description: 'Bright orange.', effect: 'Line colour', price: 50, color: '#FF9A3C' },
  { id: 'linec-glow', category: 'lineColor', name: 'Glow Line', description: 'Glows softly in the dark.', effect: 'Line colour · glows', price: 250, color: '#6CFFF0' },
  { id: 'linec-rainbow', category: 'lineColor', name: 'Rainbow Line', description: 'Every colour at once!', effect: 'Line colour · rainbow', price: 800, color: '#FF4FB0', color2: '#3FA2FF' },

  { id: 'deco-none', category: 'deco', name: 'Plain Deck', description: 'Nice and tidy.', effect: 'Boat decoration', price: 0, color: '#C9D3DD' },
  { id: 'deco-flag', category: 'deco', name: 'Happy Flag', description: 'A flag that flaps in the wind.', effect: 'Boat decoration', price: 50, color: '#FF4F5E' },
  { id: 'deco-flowers', category: 'deco', name: 'Flower Pots', description: 'A little garden on deck.', effect: 'Boat decoration', price: 80, color: '#FF8AC8' },
  { id: 'deco-buoy', category: 'deco', name: 'Life Ring', description: 'Safety first!', effect: 'Boat decoration', price: 100, color: '#FF7A1A' },
  { id: 'deco-lantern', category: 'deco', name: 'Lantern', description: 'A warm glowing lantern.', effect: 'Boat decoration', price: 150, color: '#FFC83A' },
  { id: 'deco-lights', category: 'deco', name: 'Party Lights', description: 'Twinkly string lights.', effect: 'Boat decoration', price: 450, color: '#B067FF' },

  { id: 'hat-cap', category: 'hat', name: 'Captain Cap', description: 'Every captain needs one.', effect: 'Hat for Captain Pip', price: 0, color: '#2B3E6B' },
  { id: 'hat-sun', category: 'hat', name: 'Sun Hat', description: 'Keeps the sun off.', effect: 'Hat for Captain Pip', price: 60, color: '#F2D16B' },
  { id: 'hat-beanie', category: 'hat', name: 'Cosy Beanie', description: 'Warm and woolly.', effect: 'Hat for Captain Pip', price: 60, color: '#3CCB73' },
  { id: 'hat-pirate', category: 'hat', name: 'Pirate Hat', description: 'Arr! A friendly pirate.', effect: 'Hat for Captain Pip', price: 200, color: '#2A2A40' },
  { id: 'hat-diver', category: 'hat', name: 'Diving Helmet', description: 'Ready for the deep.', effect: 'Hat for Captain Pip', price: 600, color: '#D99A3A' },
  { id: 'hat-crown', category: 'hat', name: 'Royal Crown', description: 'For the ruler of the waves.', effect: 'Hat for Captain Pip', price: 1000, color: '#FFD15C' },
];

export const ITEMS_BY_ID: ReadonlyMap<string, ItemDef> = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string): ItemDef | undefined => ITEMS_BY_ID.get(id);
export const itemsIn = (category: Category): ItemDef[] => ITEMS.filter((i) => i.category === category);

/** The free starting kit every new player owns and has equipped. */
export const STARTER_KIT: Readonly<Record<Slot, string>> = {
  rod: 'rod-starter',
  line: 'line-basic',
  sinker: 'sinker-pebble',
  hook: 'hook-basic',
  bait: 'bait-basic',
  boat: 'boat-red',
  lineColor: 'linec-white',
  deco: 'deco-none',
  hat: 'hat-cap',
};

export const SLOTS = Object.keys(STARTER_KIT) as Slot[];

/** Slots whose gear belongs to one place: each place has its own rods, lines, sinkers, hooks and bait. */
export type GearSlot = 'rod' | 'line' | 'sinker' | 'hook' | 'bait';
export const GEAR_SLOTS: readonly GearSlot[] = ['rod', 'line', 'sinker', 'hook', 'bait'];
export const isGearSlot = (c: Category): c is GearSlot => (GEAR_SLOTS as readonly string[]).includes(c);
export const itemPlace = (item: ItemDef): PlaceId => item.place ?? 'ocean';

/** Free starter gear in each place. */
export const STARTER_GEAR: Readonly<Record<PlaceId, Readonly<Record<GearSlot, string>>>> = {
  ocean: { rod: 'rod-starter', line: 'line-basic', sinker: 'sinker-pebble', hook: 'hook-basic', bait: 'bait-basic' },
  frozen: { rod: 'fz-rod-0', line: 'fz-line-0', sinker: 'fz-sinker-0', hook: 'fz-hook-0', bait: 'fz-bait-0' },
  city: { rod: 'ct-rod-0', line: 'ct-line-0', sinker: 'ct-sinker-0', hook: 'ct-hook-0', bait: 'ct-bait-0' },
};

/** Items in a category that can be used in a place: that place's gear, or shared gadgets and cosmetics. */
export const itemsFor = (category: Category, place: PlaceId): ItemDef[] =>
  ITEMS.filter((i) => i.category === category && (!isGearSlot(category) || itemPlace(i) === place));
export const isCosmetic = (item: ItemDef) => CATEGORIES.find((c) => c.id === item.category)?.cosmetic ?? false;
export const maxLevel = (item: ItemDef) => item.levels?.length ?? 1;
/** Price of the next level of an item the player already owns `owned` levels of. */
export const priceForLevel = (item: ItemDef, level: number) => (item.levels ? item.levels[level - 1] : item.price);
