import type { BodyPlan } from './species';

/**
 * Cosmetics: purely visual. They never change any combat number (a test checks that the
 * battle engine never reads them). Each insect wears its own set; owned items are shared
 * between all of a child's insects.
 *
 * `plans` limits an item to body shapes where it fits without hiding important features
 * (wing patterns only for winged insects, shell stickers only for shelled ones, and so on).
 */

export type CosmeticSlot = 'paint' | 'wings' | 'pattern' | 'head' | 'back' | 'neck' | 'trail' | 'hits' | 'victory' | 'entrance' | 'banner' | 'nameplate';

export const SLOTS: { id: CosmeticSlot; name: string; group: 'Colours' | 'Accessories' | 'Effects' | 'Battle style' }[] = [
  { id: 'paint', name: 'Body colour', group: 'Colours' },
  { id: 'wings', name: 'Wing colour', group: 'Colours' },
  { id: 'pattern', name: 'Pattern', group: 'Colours' },
  { id: 'head', name: 'Hats & headwear', group: 'Accessories' },
  { id: 'neck', name: 'Collars & medals', group: 'Accessories' },
  { id: 'back', name: 'Armour & capes', group: 'Accessories' },
  { id: 'trail', name: 'Trails', group: 'Effects' },
  { id: 'hits', name: 'Attack sparkles', group: 'Effects' },
  { id: 'victory', name: 'Victory pose', group: 'Battle style' },
  { id: 'entrance', name: 'Entrance', group: 'Battle style' },
  { id: 'banner', name: 'Battle banner', group: 'Battle style' },
  { id: 'nameplate', name: 'Nameplate', group: 'Battle style' },
];

export type CosmeticUnlock =
  | { type: 'shop'; price: number }
  | { type: 'level'; level: number }
  | { type: 'boss'; boss: string }
  | { type: 'tier'; tier: number }
  | { type: 'achievement'; id: string };

export interface CosmeticDef {
  id: string;
  name: string;
  slot: CosmeticSlot;
  unlock: CosmeticUnlock;
  /** Body plans it fits. Omitted = every insect. */
  plans?: BodyPlan[];
  /** Colours used to draw it. */
  colors: string[];
  /** Art variant inside the slot (e.g. which hat). */
  art: string;
}

const WINGED: BodyPlan[] = ['odonata', 'bee', 'mantis', 'hopper'];
const SHELLED: BodyPlan[] = ['beetle', 'ant'];
const CAPED: BodyPlan[] = ['beetle', 'ant', 'mantis', 'hopper'];
const shop = (price: number): CosmeticUnlock => ({ type: 'shop', price });

export const COSMETICS: CosmeticDef[] = [
  // ---- Body colours (recolour the shell/body) ----------------------------------------------
  { id: 'paint-sunset', name: 'Sunset Orange', slot: 'paint', unlock: shop(60), colors: ['#FF8A3A', '#C9501E'], art: 'paint' },
  { id: 'paint-ocean', name: 'Ocean Blue', slot: 'paint', unlock: shop(60), colors: ['#3A8AE8', '#1E4E9A'], art: 'paint' },
  { id: 'paint-bubblegum', name: 'Bubblegum Pink', slot: 'paint', unlock: shop(80), colors: ['#FF8AC8', '#D94A98'], art: 'paint' },
  { id: 'paint-mint', name: 'Minty Fresh', slot: 'paint', unlock: shop(80), colors: ['#6AE8C0', '#2EAA84'], art: 'paint' },
  { id: 'paint-midnight', name: 'Midnight Purple', slot: 'paint', unlock: shop(120), colors: ['#6A4AD8', '#2E1E7A'], art: 'paint' },
  { id: 'paint-snow', name: 'Snowy White', slot: 'paint', unlock: shop(120), colors: ['#F4F6FA', '#B8C4D8'], art: 'paint' },
  { id: 'paint-ruby', name: 'Ruby Red', slot: 'paint', unlock: { type: 'boss', boss: 'great-stag' }, colors: ['#E8303A', '#8A1420'], art: 'paint' },
  { id: 'paint-lava', name: 'Lava Glow', slot: 'paint', unlock: { type: 'boss', boss: 'crimson-hornet' }, colors: ['#FF5A1E', '#5A1A0A'], art: 'paint' },
  { id: 'paint-golden', name: 'Golden Glory', slot: 'paint', unlock: { type: 'level', level: 25 }, colors: ['#FFD24A', '#C8901E'], art: 'paint' },
  { id: 'paint-lagoon', name: 'Lagoon Shimmer', slot: 'paint', unlock: { type: 'boss', boss: 'water-bug' }, colors: ['#2EC8C0', '#12707A'], art: 'paint' },
  { id: 'paint-sandstone', name: 'Desert Sunset', slot: 'paint', unlock: { type: 'boss', boss: 'antlion' }, colors: ['#FFA85A', '#B8502E'], art: 'paint' },
  // ---- Wing colours -----------------------------------------------------------------------
  { id: 'wings-rainbow', name: 'Rainbow Wings', slot: 'wings', plans: WINGED, unlock: shop(150), colors: ['#FF6A6A', '#FFD84A', '#6AE86A', '#6AC8FF', '#B86AFF'], art: 'rainbow' },
  { id: 'wings-sunset', name: 'Sunset Wings', slot: 'wings', plans: WINGED, unlock: shop(90), colors: ['#FFB86A', '#FF6A8A'], art: 'gradient' },
  { id: 'wings-fairy', name: 'Fairy Pink Wings', slot: 'wings', plans: WINGED, unlock: shop(90), colors: ['#FFC8F0', '#FF8AD8'], art: 'gradient' },
  { id: 'wings-butterfly', name: 'Butterfly Spots', slot: 'wings', plans: WINGED, unlock: shop(120), colors: ['#FFE6A8', '#3A2A20', '#FF8A3A'], art: 'eyespots' },
  { id: 'wings-starlight', name: 'Starlight Wings', slot: 'wings', plans: WINGED, unlock: { type: 'tier', tier: 5 }, colors: ['#3A4AA8', '#FFFFFF'], art: 'stars' },
  { id: 'wings-moonbeam', name: 'Moonbeam Wings', slot: 'wings', plans: WINGED, unlock: { type: 'boss', boss: 'atlas-moth' }, colors: ['#B8F8D0', '#6A7AE8'], art: 'gradient' },
  // ---- Patterns ---------------------------------------------------------------------------
  { id: 'pattern-spots', name: 'Polka Spots', slot: 'pattern', unlock: shop(50), colors: ['#FFFFFF'], art: 'spots' },
  { id: 'pattern-stripes', name: 'Racing Stripes', slot: 'pattern', unlock: shop(70), colors: ['#FFFFFF'], art: 'stripe' },
  { id: 'pattern-tiger', name: 'Tiger Stripes', slot: 'pattern', unlock: shop(90), colors: ['#1E1E22'], art: 'tiger' },
  { id: 'pattern-metal', name: 'Metallic Shine', slot: 'pattern', unlock: shop(110), colors: ['#FFFFFF'], art: 'metal' },
  { id: 'pattern-gradient', name: 'Sunrise Fade', slot: 'pattern', unlock: shop(110), colors: ['#FFD84A', '#FF6AA8'], art: 'gradient' },
  { id: 'pattern-hearts', name: 'Little Hearts', slot: 'pattern', unlock: shop(90), colors: ['#FF5A8A'], art: 'hearts' },
  { id: 'pattern-stars', name: 'Star Sprinkles', slot: 'pattern', unlock: shop(100), colors: ['#FFE04A'], art: 'stars' },
  { id: 'pattern-zigzag', name: 'Lightning Zigzag', slot: 'pattern', unlock: { type: 'tier', tier: 3 }, colors: ['#FFE04A'], art: 'zigzag' },
  { id: 'pattern-galaxy', name: 'Galaxy Swirl', slot: 'pattern', unlock: { type: 'boss', boss: 'giant-dragonfly' }, colors: ['#2A1A6A', '#B86AFF', '#FFFFFF'], art: 'galaxy' },
  // ---- Head -------------------------------------------------------------------------------
  { id: 'head-party', name: 'Party Hat', slot: 'head', unlock: shop(40), colors: ['#FF6AA8', '#FFE04A'], art: 'party' },
  { id: 'head-sweatband', name: 'Sporty Headband', slot: 'head', unlock: shop(50), colors: ['#E8303A', '#FFFFFF'], art: 'headband' },
  { id: 'head-ninja', name: 'Ninja Headband', slot: 'head', unlock: shop(80), colors: ['#2A2A3A', '#E8303A'], art: 'ninja' },
  { id: 'head-goggles', name: 'Flying Goggles', slot: 'head', unlock: shop(90), colors: ['#8A5A2E', '#8AE0FF'], art: 'goggles' },
  { id: 'head-flower', name: 'Flower Crown', slot: 'head', unlock: shop(90), colors: ['#FF8AC8', '#FFE04A', '#6ACB5A'], art: 'flowers' },
  { id: 'head-acorn', name: 'Acorn Cap', slot: 'head', unlock: shop(60), colors: ['#8A5A2E', '#C8925A'], art: 'acorn' },
  { id: 'head-tophat', name: 'Fancy Top Hat', slot: 'head', unlock: shop(130), colors: ['#2A2A3A', '#E8303A'], art: 'tophat' },
  { id: 'head-cowboy', name: 'Cowbug Hat', slot: 'head', unlock: shop(120), colors: ['#C8925A', '#8A5A2E'], art: 'cowboy' },
  { id: 'head-wizard', name: 'Wizard Hat', slot: 'head', unlock: shop(160), colors: ['#5A4AD8', '#FFE04A'], art: 'wizard' },
  { id: 'head-viking', name: 'Viking Helmet', slot: 'head', unlock: { type: 'tier', tier: 4 }, colors: ['#B8C4D0', '#F4E8C8'], art: 'viking' },
  { id: 'head-crown', name: 'Tiny Crown', slot: 'head', unlock: { type: 'boss', boss: 'garden-mantis' }, colors: ['#FFD24A', '#E8303A'], art: 'crown' },
  { id: 'head-royal', name: 'Champion Crown', slot: 'head', unlock: { type: 'boss', boss: 'ancient-rhino' }, colors: ['#FFD24A', '#6AC8FF', '#FF5A8A'], art: 'royal' },
  { id: 'head-laurel', name: 'Winner\'s Laurel', slot: 'head', unlock: { type: 'achievement', id: 'wins-50' }, colors: ['#6ACB5A', '#FFD24A'], art: 'laurel' },
  { id: 'head-legend', name: 'Moonlight Crown', slot: 'head', unlock: { type: 'boss', boss: 'atlas-moth' }, colors: ['#DCE4FF', '#8A6AF0', '#B8F8D0'], art: 'royal' },
  // ---- Neck -------------------------------------------------------------------------------
  { id: 'neck-bowtie', name: 'Bow Tie', slot: 'neck', unlock: shop(40), colors: ['#E8303A'], art: 'bowtie' },
  { id: 'neck-scarf', name: 'Cosy Scarf', slot: 'neck', unlock: shop(60), colors: ['#3A8AE8', '#FFFFFF'], art: 'scarf' },
  { id: 'neck-bandana', name: 'Bandana', slot: 'neck', unlock: shop(60), colors: ['#E8303A', '#FFFFFF'], art: 'bandana' },
  { id: 'neck-flowers', name: 'Flower Collar', slot: 'neck', plans: ['bee', 'mantis', 'odonata', 'hopper', 'ant', 'beetle'], unlock: shop(80), colors: ['#FFFFFF', '#FFD84A'], art: 'flowers' },
  { id: 'neck-pearls', name: 'Dewdrop Necklace', slot: 'neck', unlock: shop(100), colors: ['#E8F6FF', '#8AD0FF'], art: 'pearls' },
  { id: 'neck-medal', name: 'Gold Medal', slot: 'neck', unlock: { type: 'achievement', id: 'first-champion' }, colors: ['#FFD24A', '#3A8AE8'], art: 'medal' },
  // ---- Back -------------------------------------------------------------------------------
  { id: 'back-stickers', name: 'Star Stickers', slot: 'back', plans: SHELLED, unlock: shop(50), colors: ['#FFE04A', '#FF6AA8', '#6AC8FF'], art: 'stickers' },
  { id: 'back-number', name: 'Racing Number', slot: 'back', plans: SHELLED, unlock: shop(60), colors: ['#FFFFFF', '#E8303A'], art: 'number' },
  { id: 'back-armour', name: 'Tiny Knight Armour', slot: 'back', plans: SHELLED, unlock: shop(140), colors: ['#C8D0D8', '#8A96A8'], art: 'armour' },
  { id: 'back-spikes', name: 'Spiky Shoulder Pads', slot: 'back', plans: ['beetle', 'ant', 'mantis', 'hopper'], unlock: shop(110), colors: ['#5A5A6A', '#C8D0D8'], art: 'pads' },
  { id: 'back-cape', name: 'Super Cape', slot: 'back', plans: CAPED, unlock: shop(120), colors: ['#E8303A', '#FFE04A'], art: 'cape' },
  { id: 'back-backpack', name: 'Acorn Backpack', slot: 'back', plans: ['beetle', 'ant', 'hopper'], unlock: shop(90), colors: ['#C8925A', '#6A4A2A'], art: 'backpack' },
  { id: 'back-royalcape', name: 'Royal Cape', slot: 'back', plans: CAPED, unlock: { type: 'tier', tier: 6 }, colors: ['#7A3AD8', '#FFD24A'], art: 'cape' },
  { id: 'back-nightcape', name: 'Midnight Cape', slot: 'back', plans: CAPED, unlock: { type: 'tier', tier: 9 }, colors: ['#2A2E7A', '#DCE4FF'], art: 'cape' },
  // ---- Trails -----------------------------------------------------------------------------
  { id: 'trail-sparkle', name: 'Sparkle Trail', slot: 'trail', unlock: shop(80), colors: ['#FFFFFF', '#FFE04A'], art: 'sparkle' },
  { id: 'trail-leaf', name: 'Leaf Trail', slot: 'trail', unlock: shop(70), colors: ['#6ACB5A', '#3A8A2E'], art: 'leaf' },
  { id: 'trail-pollen', name: 'Pollen Trail', slot: 'trail', unlock: shop(70), colors: ['#FFE04A', '#FFB82E'], art: 'pollen' },
  { id: 'trail-bubbles', name: 'Bubble Trail', slot: 'trail', unlock: shop(90), colors: ['#BFEAFF', '#FFFFFF'], art: 'bubble' },
  { id: 'trail-firefly', name: 'Firefly Glow', slot: 'trail', unlock: { type: 'tier', tier: 3 }, colors: ['#E8FF6A', '#FFFFFF'], art: 'glow' },
  { id: 'trail-petals', name: 'Petal Trail', slot: 'trail', unlock: shop(110), colors: ['#FF9BD0', '#FFFFFF'], art: 'petal' },
  { id: 'trail-rainbow', name: 'Rainbow Trail', slot: 'trail', unlock: shop(200), colors: ['#FF6A6A', '#FFD84A', '#6AE86A', '#6AC8FF', '#B86AFF'], art: 'rainbow' },
  { id: 'trail-champion', name: 'Champion Aura', slot: 'trail', unlock: { type: 'level', level: 30 }, colors: ['#FFD24A', '#FFFFFF'], art: 'aura' },
  { id: 'trail-splash', name: 'Splashy Trail', slot: 'trail', unlock: { type: 'tier', tier: 8 }, colors: ['#8AE0FF', '#E8FAFF'], art: 'bubble' },
  { id: 'trail-starlight', name: 'Starlight Trail', slot: 'trail', unlock: { type: 'level', level: 35 }, colors: ['#8AB0FF', '#FFFFFF'], art: 'sparkle' },
  { id: 'trail-moonbeam', name: 'Moonbeam Aura', slot: 'trail', unlock: { type: 'level', level: 40 }, colors: ['#B8F8D0', '#DCC8FF'], art: 'aura' },
  // ---- Attack sparkles --------------------------------------------------------------------
  { id: 'hits-rainbow', name: 'Rainbow Hits', slot: 'hits', unlock: shop(120), colors: ['#FF6A6A', '#FFD84A', '#6AE86A', '#6AC8FF', '#B86AFF'], art: 'rainbow' },
  { id: 'hits-candy', name: 'Candy Hits', slot: 'hits', unlock: shop(80), colors: ['#FF8AC8', '#FFFFFF'], art: 'candy' },
  { id: 'hits-electric', name: 'Electric Hits', slot: 'hits', unlock: shop(100), colors: ['#6AE0FF', '#FFFFFF'], art: 'electric' },
  { id: 'hits-golden', name: 'Golden Hits', slot: 'hits', unlock: { type: 'achievement', id: 'combo-master' }, colors: ['#FFD24A', '#FFFFFF'], art: 'golden' },
  { id: 'hits-leafy', name: 'Leafy Hits', slot: 'hits', unlock: shop(80), colors: ['#6ACB5A', '#C8F08A'], art: 'leafy' },
  // ---- Victory poses ----------------------------------------------------------------------
  { id: 'victory-dance', name: 'Happy Dance', slot: 'victory', unlock: shop(60), colors: ['#FFE04A'], art: 'dance' },
  { id: 'victory-flip', name: 'Back Flip', slot: 'victory', unlock: shop(90), colors: ['#6AC8FF'], art: 'flip' },
  { id: 'victory-spin', name: 'Super Spin', slot: 'victory', unlock: shop(90), colors: ['#FF8AC8'], art: 'spin' },
  { id: 'victory-flex', name: 'Mighty Flex', slot: 'victory', unlock: shop(80), colors: ['#FF8A3A'], art: 'flex' },
  { id: 'victory-fireworks', name: 'Fireworks', slot: 'victory', unlock: { type: 'boss', boss: 'great-stag' }, colors: ['#FF6A6A', '#FFD84A', '#6AC8FF'], art: 'fireworks' },
  // ---- Entrances --------------------------------------------------------------------------
  { id: 'entrance-drop', name: 'Drop In', slot: 'entrance', unlock: shop(50), colors: ['#FFFFFF'], art: 'drop' },
  { id: 'entrance-dig', name: 'Dig Up', slot: 'entrance', unlock: shop(70), colors: ['#8A6A3E'], art: 'dig' },
  { id: 'entrance-leaf', name: 'Leaf Parachute', slot: 'entrance', unlock: shop(90), colors: ['#6ACB5A'], art: 'leaf' },
  { id: 'entrance-sparkle', name: 'Sparkle Pop', slot: 'entrance', unlock: { type: 'tier', tier: 2 }, colors: ['#FFE04A', '#FF8AC8'], art: 'sparkle' },
  // ---- Banners ----------------------------------------------------------------------------
  { id: 'banner-leaf', name: 'Leaf Banner', slot: 'banner', unlock: shop(40), colors: ['#5FAE40', '#E8F8D8'], art: 'leaf' },
  { id: 'banner-sun', name: 'Sunshine Banner', slot: 'banner', unlock: shop(50), colors: ['#FFB82E', '#FFF4C8'], art: 'sun' },
  { id: 'banner-moon', name: 'Moon Banner', slot: 'banner', unlock: shop(60), colors: ['#3A3A8A', '#E8E8FF'], art: 'moon' },
  { id: 'banner-bolt', name: 'Lightning Banner', slot: 'banner', unlock: shop(60), colors: ['#2E8FE0', '#FFE04A'], art: 'bolt' },
  { id: 'banner-heart', name: 'Heart Banner', slot: 'banner', unlock: shop(50), colors: ['#FF5A8A', '#FFE8F0'], art: 'heart' },
  { id: 'banner-crown', name: 'Champion Banner', slot: 'banner', unlock: { type: 'level', level: 30 }, colors: ['#7A3AD8', '#FFD24A'], art: 'crown' },
  // ---- Nameplates -------------------------------------------------------------------------
  { id: 'plate-wood', name: 'Wooden Sign', slot: 'nameplate', unlock: shop(30), colors: ['#C8925A', '#6A4A2A'], art: 'wood' },
  { id: 'plate-leaf', name: 'Leafy Sign', slot: 'nameplate', unlock: shop(40), colors: ['#6ACB5A', '#2E6A22'], art: 'leaf' },
  { id: 'plate-bubble', name: 'Bubble Sign', slot: 'nameplate', unlock: shop(50), colors: ['#BFEAFF', '#2E7AB8'], art: 'bubble' },
  { id: 'plate-gold', name: 'Golden Sign', slot: 'nameplate', unlock: { type: 'achievement', id: 'all-champions' }, colors: ['#FFD24A', '#8A5A00'], art: 'gold' },
  { id: 'plate-rainbow', name: 'Rainbow Sign', slot: 'nameplate', unlock: shop(150), colors: ['#FF6A6A', '#FFD84A', '#6AE86A', '#6AC8FF', '#B86AFF'], art: 'rainbow' },
];

export const COSMETIC_BY_ID = new Map(COSMETICS.map((c) => [c.id, c]));
export const cosmeticById = (id: string | undefined) => (id ? COSMETIC_BY_ID.get(id) : undefined);

export function fitsPlan(c: CosmeticDef, plan: BodyPlan): boolean {
  return !c.plans || c.plans.includes(plan);
}

export function unlockText(u: CosmeticUnlock): string {
  switch (u.type) {
    case 'shop':
      return `${u.price} Battle Tokens`;
    case 'level':
      return `Get any insect to level ${u.level}`;
    case 'boss':
      return 'Beat a champion';
    case 'tier':
      return `Reach Tier ${u.tier}`;
    case 'achievement':
      return 'Earn an award';
  }
}

/** What an insect is wearing: slot → cosmetic id. */
export type Look = Partial<Record<CosmeticSlot, string>>;
