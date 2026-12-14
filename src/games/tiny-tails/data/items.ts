import type { RoomSetup, WearSlot } from '../engine/types';

/**
 * Everything that can be owned: room decorations, toys and cosmetics. Cosmetics never change
 * needs, health, evolution or survival. Items are earned with Pet Coins, or by milestones
 * (`earn`), never with real money, and there are no random prizes.
 */

export type RoomSlot = 'wall' | 'floor' | 'bed' | 'rug' | 'lamp' | 'art' | 'furniture' | 'window';
export type ItemCategory = RoomSlot | 'toy' | WearSlot;

export interface ItemDef {
  id: string;
  name: string;
  cat: ItemCategory;
  price: number;
  /** Unlocked by a milestone instead of coins. */
  earn?: { achievement?: string; bond?: number; label: string };
  /** Main colours used by the renderer. */
  colors: string[];
}

const i = (id: string, name: string, cat: ItemCategory, price: number, colors: string[], earn?: ItemDef['earn']): ItemDef => ({ id, name, cat, price, colors, earn });

export const ITEMS: ItemDef[] = [
  // Wallpapers
  i('wall-cream', 'Cream Dots', 'wall', 0, ['#FFEFD8', '#FBD9C4']),
  i('wall-mint', 'Mint Stripes', 'wall', 15, ['#DDF6EA', '#BDEBD5']),
  i('wall-hearts', 'Pink Hearts', 'wall', 20, ['#FFE3EE', '#FFB8D2']),
  i('wall-sky', 'Fluffy Clouds', 'wall', 25, ['#D9EEFF', '#FFFFFF']),
  i('wall-stars', 'Lilac Stars', 'wall', 25, ['#E8E0FF', '#FFE27A']),
  i('wall-lemon', 'Sunny Lemon', 'wall', 15, ['#FFF6C2', '#FFE27A']),
  i('wall-waves', 'Ocean Waves', 'wall', 30, ['#CFF2F7', '#8ED8E6']),
  i('wall-leaves', 'Forest Leaves', 'wall', 30, ['#E4F5D6', '#9ED27E']),
  i('wall-ocean', 'Under the Sea', 'wall', 35, ['#8FDDE8', '#4FB6D2']),
  i('wall-space', 'Starry Space', 'wall', 35, ['#2C2A66', '#5A4AA6']),
  // Floors
  i('floor-wood', 'Honey Wood', 'floor', 0, ['#F0BE85', '#B97A48']),
  i('floor-check', 'Checkerboard', 'floor', 20, ['#FFFFFF', '#FFC1D6']),
  i('floor-tiles', 'Blue Tiles', 'floor', 20, ['#BFE3FF', '#9CCBF2']),
  i('floor-grass', 'Grassy Carpet', 'floor', 25, ['#9FDB7E', '#86C866']),
  i('floor-pink', 'Fluffy Pink', 'floor', 25, ['#FFC9DE', '#FFB0CD']),
  i('floor-stone', 'Pebble Stone', 'floor', 30, ['#D8D2C8', '#BDB4A6']),
  i('floor-sand', 'Soft Sand', 'floor', 25, ['#FBE9BF', '#D8B878']),
  i('floor-space', 'Space Deck', 'floor', 25, ['#9C98D6', '#57528F']),
  // Beds
  i('bed-basket', 'Cosy Heart Bed', 'bed', 0, ['#C98450', '#7FC4EE', '#FFE08A']),
  i('bed-cloud', 'Cloud Bed', 'bed', 40, ['#FFFFFF', '#BFDDFF', '#FFC1D6']),
  i('bed-star', 'Star Bed', 'bed', 45, ['#FFD34D', '#6C63C9', '#FFF3B0']),
  i('bed-mushroom', 'Mushroom Bed', 'bed', 45, ['#F25C5C', '#FFD9B8', '#F25C5C']),
  i('bed-shell', 'Seashell Bed', 'bed', 50, ['#FFB3A6', '#6FD3CF', '#FFF6E4']),
  i('bed-rocket', 'Rocket Bed', 'bed', 50, ['#ECEBFA', '#FF7A70', '#FFE08A']),
  // Rugs
  i('rug-round', 'Round Rug', 'rug', 0, ['#7FC4EE', '#FFF6E4']),
  i('rug-heart', 'Heart Rug', 'rug', 15, ['#FF9FC0', '#FF7AA8']),
  i('rug-rainbow', 'Rainbow Rug', 'rug', 25, ['#FF6F6F', '#FFD34D', '#7CD67C', '#6FB6FF', '#B78CFF']),
  i('rug-flower', 'Flower Rug', 'rug', 20, ['#FFE27A', '#FF9F6B']),
  i('rug-coral', 'Coral Rug', 'rug', 20, ['#FF9E8C', '#FFE9DA']),
  i('rug-sunny', 'Sunburst Rug', 'rug', 20, ['#FFC64B', '#FF8F6B']),
  i('rug-none', 'No Rug', 'rug', 0, []),
  // Lamps
  i('lamp-simple', 'Little Lamp', 'lamp', 0, ['#FFE9A8', '#8C7A66']),
  i('lamp-moon', 'Moon Lamp', 'lamp', 30, ['#FFF3B0', '#6C63C9']),
  i('lamp-mushroom', 'Mushroom Lamp', 'lamp', 30, ['#FF8F8F', '#FFF3E0']),
  i('lamp-fairy', 'Fairy Lights', 'lamp', 35, ['#FFD34D', '#FF9FCB', '#8EDBFF']),
  // Wall art
  i('art-sun', 'Sunny Picture', 'art', 0, ['#FFD34D', '#8ED0FF']),
  i('art-rainbow', 'Rainbow Picture', 'art', 15, ['#FF6F6F', '#FFD34D', '#6FB6FF']),
  i('art-clock', 'Cuckoo Clock', 'art', 25, ['#C98F58', '#FFF3E0']),
  i('art-shelf', 'Book Shelf', 'art', 0, ['#C98F58', '#6DBB5B']),
  i('art-portrait', 'Pet Portrait', 'art', 0, ['#FFD34D', '#FFFFFF'], { achievement: 'best-friends', label: 'Reach bond level 5' }),
  i('art-map', 'Treasure Map', 'art', 25, ['#F2DEB0', '#C24B4B']),
  i('art-none', 'Nothing', 'art', 0, []),
  // Furniture
  i('furn-none', 'Nothing', 'furniture', 0, []),
  i('furn-plant', 'Potted Plant', 'furniture', 15, ['#6DBB5B', '#D9774A']),
  i('furn-cushion', 'Big Cushion', 'furniture', 20, ['#B78CFF', '#FFE27A']),
  i('furn-books', 'Bookshelf', 'furniture', 30, ['#C98F58', '#FF6F6F', '#6FB6FF']),
  i('furn-fishbowl', 'Fish Bowl', 'furniture', 35, ['#BFE9FF', '#FF9F45']),
  i('furn-chest', 'Treasure Chest', 'furniture', 30, ['#CB8450', '#FFD36B']),
  i('furn-telescope', 'Telescope', 'furniture', 30, ['#62D2C3', '#FFE08A']),
  // Windows
  i('win-round', 'Round Window', 'window', 0, ['#FFFFFF']),
  i('win-arch', 'Arched Window', 'window', 0, ['#FFFFFF']),
  i('win-big', 'Big Window', 'window', 30, ['#FFFFFF']),
  i('win-porthole', 'Fishy Porthole', 'window', 35, ['#F5C66A']),
  i('win-space', 'Space Porthole', 'window', 35, ['#D9D7F2']),
  // Toys
  i('toy-ball', 'Bouncy Ball', 'toy', 0, ['#FF6F6F', '#FFFFFF']),
  i('toy-teddy', 'Teddy', 'toy', 20, ['#C98F58', '#F3D0A0']),
  i('toy-top', 'Spinning Top', 'toy', 15, ['#6FB6FF', '#FFD34D']),
  i('toy-blocks', 'Stacking Blocks', 'toy', 15, ['#FF6F6F', '#7CD67C', '#6FB6FF']),
  i('toy-duck', 'Rubber Duck', 'toy', 15, ['#FFD34D', '#FF9F45']),
  i('toy-yarn', 'Ball of Yarn', 'toy', 10, ['#FF9FCB', '#E07AAE']),
  i('toy-drum', 'Little Drum', 'toy', 25, ['#FF6F6F', '#FFF3E0']),
  i('toy-rocket', 'Toy Rocket', 'toy', 30, ['#E8E8F0', '#FF6F6F']),
  // Hats
  i('hat-party', 'Party Hat', 'hat', 12, ['#FF7AA8', '#FFD34D']),
  i('hat-bow', 'Big Bow', 'hat', 10, ['#FF6F91', '#FFB3C6']),
  i('hat-flowers', 'Flower Crown', 'hat', 18, ['#FFD34D', '#FF9FCB', '#6DBB5B']),
  i('hat-beanie', 'Bobble Beanie', 'hat', 15, ['#6FB6FF', '#FFFFFF']),
  i('hat-top', 'Top Hat', 'hat', 25, ['#3A3550', '#FF6F6F']),
  i('hat-cap', 'Sporty Cap', 'hat', 15, ['#FF6F6F', '#FFFFFF']),
  i('hat-chef', "Chef's Hat", 'hat', 20, ['#FFFFFF']),
  i('hat-pirate', 'Pirate Hat', 'hat', 22, ['#4A3F66', '#FFD34D']),
  i('hat-wizard', 'Wizard Hat', 'hat', 28, ['#6C5BD6', '#FFE27A']),
  i('hat-headphones', 'Headphones', 'hat', 25, ['#62D2C3', '#3F3A63']),
  i('hat-sunhat', 'Sun Hat', 'hat', 18, ['#FFE2A0', '#FF7AA8']),
  i('hat-crown', 'Golden Crown', 'hat', 0, ['#FFD34D', '#FF6F91'], { achievement: 'star-form', label: 'Raise a Star form' }),
  i('hat-leaf', 'Leaf Hat', 'hat', 0, ['#6DBB5B', '#4E9A3E'], { achievement: 'sprout-up', label: 'Raise a pet to Child' }),
  // Face
  i('face-round', 'Round Glasses', 'face', 15, ['#3A3550']),
  i('face-star', 'Star Glasses', 'face', 20, ['#FFD34D']),
  i('face-heart', 'Heart Glasses', 'face', 20, ['#FF6F91']),
  i('face-sun', 'Sunglasses', 'face', 18, ['#2A2A3A']),
  // Neck
  i('neck-bell', 'Bell Collar', 'neck', 12, ['#FF6F6F', '#FFD34D']),
  i('neck-scarf', 'Cosy Scarf', 'neck', 15, ['#6FB6FF', '#FFFFFF']),
  i('neck-bowtie', 'Bow Tie', 'neck', 12, ['#B78CFF']),
  i('neck-bandana', 'Bandana', 'neck', 12, ['#FF9F45', '#FFFFFF']),
  i('neck-heart', 'Heart Collar', 'neck', 0, ['#FF6F91', '#FFFFFF'], { bond: 3, label: 'Reach bond level 3' }),
  i('neck-lei', 'Flower Necklace', 'neck', 18, ['#FF9FCB', '#FFD34D']),
  // Outfits
  i('body-sweater', 'Stripy Jumper', 'body', 22, ['#FF6F6F', '#FFFFFF']),
  i('body-raincoat', 'Raincoat', 'body', 25, ['#FFD34D', '#E0B020']),
  i('body-sailor', 'Sailor Top', 'body', 25, ['#FFFFFF', '#3E6FD8']),
  i('body-dungarees', 'Dungarees', 'body', 25, ['#5B8EDB', '#FFD34D']),
  i('body-wings', 'Fairy Wings', 'body', 35, ['#E4DAFF', '#8E80D0']),
  i('body-cape', 'Hero Cape', 'body', 0, ['#FF4D6D', '#FFD34D'], { achievement: 'sporty-form', label: 'Raise a Sporty form' }),
  // Sleepwear (worn automatically while asleep)
  i('sleep-nightcap', 'Nightcap', 'sleep', 10, ['#8E9CFF', '#FFFFFF']),
  i('sleep-starcap', 'Starry Nightcap', 'sleep', 18, ['#4B4A9A', '#FFD34D']),
  i('sleep-mask', 'Sleep Mask', 'sleep', 12, ['#FF9FCB', '#FFFFFF']),
  i('sleep-pjs', 'Cosy Pyjamas', 'sleep', 0, ['#BFD8FF', '#FFFFFF'], { achievement: 'night-owl', label: 'Turn the lights off for 5 nights' }),
  // Special effects
  i('fx-sparkle', 'Sparkles', 'effect', 30, ['#FFE27A']),
  i('fx-hearts', 'Floating Hearts', 'effect', 30, ['#FF7AA8']),
  i('fx-bubbles', 'Bubbles', 'effect', 25, ['#BFEFFF']),
  i('fx-notes', 'Music Notes', 'effect', 25, ['#B78CFF']),
  i('fx-rainbow', 'Rainbow Glow', 'effect', 0, ['#FF6F6F', '#FFD34D', '#6FB6FF'], { achievement: 'all-forms-one', label: 'Discover all 4 forms of one pet' }),
];

export const ITEM_BY_ID = new Map(ITEMS.map((x) => [x.id, x]));

export function itemById(id: string | undefined): ItemDef | undefined {
  return id ? ITEM_BY_ID.get(id) : undefined;
}

export const FREE_ITEMS = ITEMS.filter((x) => x.price === 0 && !x.earn).map((x) => x.id);

export const DEFAULT_ROOM: RoomSetup = {
  wall: 'wall-cream',
  floor: 'floor-wood',
  bed: 'bed-basket',
  rug: 'rug-round',
  lamp: 'lamp-simple',
  art: 'art-shelf',
  furniture: 'furn-none',
  window: 'win-arch',
  toy1: 'toy-ball',
  toy2: '',
};

/** Matching room pieces. A set is a little cheaper than buying its pieces one by one. */
export interface RoomSet {
  id: string;
  name: string;
  text: string;
  room: Partial<RoomSetup>;
}

export const ROOM_SETS: RoomSet[] = [
  { id: 'ocean', name: 'Under the Sea', text: 'A porthole with fish swimming by, a seashell bed and a treasure chest.', room: { wall: 'wall-ocean', floor: 'floor-sand', bed: 'bed-shell', rug: 'rug-coral', furniture: 'furn-chest', window: 'win-porthole', art: 'art-none' } },
  { id: 'space', name: 'Space Station', text: 'Earth through the window, twinkling lights, a rocket bed and a telescope.', room: { wall: 'wall-space', floor: 'floor-space', bed: 'bed-rocket', rug: 'rug-sunny', furniture: 'furn-telescope', window: 'win-space', art: 'art-none' } },
];
export const ROOM_SET_BY_ID = new Map(ROOM_SETS.map((s) => [s.id, s]));

export const ROOM_SLOTS: { slot: keyof RoomSetup; cat: ItemCategory; label: string }[] = [
  { slot: 'wall', cat: 'wall', label: 'Wallpaper' },
  { slot: 'floor', cat: 'floor', label: 'Floor' },
  { slot: 'bed', cat: 'bed', label: 'Bed' },
  { slot: 'rug', cat: 'rug', label: 'Rug' },
  { slot: 'lamp', cat: 'lamp', label: 'Lamp' },
  { slot: 'art', cat: 'art', label: 'Wall art' },
  { slot: 'furniture', cat: 'furniture', label: 'Furniture' },
  { slot: 'window', cat: 'window', label: 'Window' },
  { slot: 'toy1', cat: 'toy', label: 'Toy 1' },
  { slot: 'toy2', cat: 'toy', label: 'Toy 2' },
];

export const WEAR_SLOTS: { slot: WearSlot; label: string }[] = [
  { slot: 'hat', label: 'Hats & bows' },
  { slot: 'face', label: 'Glasses' },
  { slot: 'neck', label: 'Collars & scarves' },
  { slot: 'body', label: 'Outfits' },
  { slot: 'sleep', label: 'Sleepwear' },
  { slot: 'effect', label: 'Sparkle effects' },
];
