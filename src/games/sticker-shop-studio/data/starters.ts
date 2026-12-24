import { artOf } from '../art';
import { add, type Scene } from '../engine/scene';
import type { ShopId } from './types';

/**
 * How each shop looks the first time it is opened: a few big pieces to decorate around. They are
 * ordinary stickers, so they can all be moved, copied or peeled off.
 * [sticker, middle x, where its base stands, size, mirrored]
 */
type Spot = [id: string, x: number, base: number, k: number, flip?: 1];

const LAYOUT: Record<ShopId, Spot[]> = {
  burger: [
    ['menu-burger', 640, 560, 1.15],
    ['food-warmer', 418, 792, 1.15, 1],
    ['grill', 296, 868, 1.15, 1],
    ['bear-chef', 452, 842, 1.2],
    ['burger-counter', 470, 1000, 1.3],
    ['cola', 420, 830, 0.55],
    ['burger-tray', 560, 905, 0.72],
    ['burger-table', 730, 838, 1.05],
    ['fries', 724, 756, 0.6],
    ['dog-fries', 846, 838, 1.15],
    ['diner-stool', 700, 976, 1.15],
    ['cat-diner', 296, 962, 1.2],
    ['plant-leafy', 598, 716, 1],
  ],
  bakery: [
    ['oven', 588, 806, 1.1],
    ['loaf', 806, 588, 0.72],
    ['croissant', 838, 684, 0.72],
    ['baguettes', 842, 778, 0.66],
    ['cake-cabinet', 350, 868, 1.15, 1],
    ['cat-baker', 492, 852, 1.2],
    ['bakery-counter', 560, 1010, 1.25],
    ['cake-strawberry', 500, 862, 0.8],
    ['cupcake-mint', 594, 906, 0.72],
    ['cafe-table', 322, 1002, 1],
    ['teacup', 322, 926, 0.62],
    ['rabbit-cupcake', 800, 884, 1.15],
    ['tulips', 206, 890, 1],
  ],
  candy: [
    ['jar-shelf', 660, 540, 1.15],
    ['sweet-tower', 500, 796, 1.15],
    ['rug-heart', 500, 1040, 1.5],
    ['lolly-shelf', 806, 650, 1.1],
    ['cat-keeper', 764, 806, 1.15],
    ['candy-counter', 700, 930, 1.25],
    ['cash-register', 640, 804, 0.8],
    ['gumball', 292, 850, 1.2],
    ['barrel-orange', 384, 878, 0.95],
    ['rabbit-lolly', 520, 1020, 1.2],
    ['balloons', 206, 890, 1.05],
  ],
  fashion: [
    ['clothes-rack', 318, 860, 1.2, 1],
    ['mannequin', 500, 800, 1.35],
    ['bag-shelf', 640, 580, 1.1],
    ['mirror', 650, 786, 1.25],
    ['cat-stylist', 716, 874, 1.2],
    ['boutique-counter', 690, 976, 1.2],
    ['jewellery-stand', 626, 824, 0.7],
    ['pouffe', 372, 968, 1.2],
    ['rabbit-dress', 486, 1046, 1.2],
    ['roses', 762, 872, 0.75],
    ['plant-leafy', 212, 892, 1],
  ],
};

export function starterScene(shop: ShopId): Scene {
  return LAYOUT[shop].reduce<Scene>((scene, [id, x, base, k, flip]) => add(scene, { id, x, y: base - (artOf(id).h / 2) * k, k, r: 0, f: !!flip }), []);
}
