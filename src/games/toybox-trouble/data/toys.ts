/**
 * Collectible toys. "find" toys turn up in Treasure Chests and Mystery Gifts (one you don't have
 * yet, every time); "shop" toys are bought with stars. They are cosmetic keepsakes.
 */

export type ToyKind = 'car' | 'robot' | 'teddy' | 'duck' | 'rocket' | 'dino' | 'top' | 'yoyo' | 'ball' | 'drum' | 'boat' | 'blocks';

export interface ToyDef {
  id: string;
  name: string;
  kind: ToyKind;
  color: string;
  color2: string;
  blurb: string;
  source: { kind: 'find' } | { kind: 'shop'; price: number };
}

export const TOYS: readonly ToyDef[] = [
  { id: 'red-racer', name: 'Red Racer', kind: 'car', color: '#E8434A', color2: '#FFD447', blurb: 'Vroom! The fastest car on the rug.', source: { kind: 'find' } },
  { id: 'mini-bot', name: 'Mini Bot', kind: 'robot', color: '#7FB6F0', color2: '#FF8A3D', blurb: 'A pocket-size robot pal.', source: { kind: 'find' } },
  { id: 'tiny-teddy', name: 'Tiny Teddy', kind: 'teddy', color: '#D69A5C', color2: '#F7D9B5', blurb: 'Small enough to fit in a matchbox.', source: { kind: 'find' } },
  { id: 'bath-duck', name: 'Bath Duck', kind: 'duck', color: '#FFD23F', color2: '#FF8A3D', blurb: 'Squeaks at bath time.', source: { kind: 'find' } },
  { id: 'moon-rocket', name: 'Moon Rocket', kind: 'rocket', color: '#F2F4FA', color2: '#E8434A', blurb: 'Next stop: the moon!', source: { kind: 'find' } },
  { id: 'stompy-rex', name: 'Stompy Rex', kind: 'dino', color: '#59C26A', color2: '#FFE07A', blurb: 'Stomp, stomp, ROAR!', source: { kind: 'find' } },
  { id: 'spin-top', name: 'Spinning Top', kind: 'top', color: '#9B6CF0', color2: '#FFD447', blurb: 'Round and round it goes.', source: { kind: 'find' } },
  { id: 'yo-yo', name: 'Zip Yo-Yo', kind: 'yoyo', color: '#2FB7A8', color2: '#FFFFFF', blurb: 'Up and down, up and down.', source: { kind: 'find' } },
  { id: 'beach-ball', name: 'Beach Ball', kind: 'ball', color: '#FF6F8E', color2: '#5EA8E8', blurb: 'Bounces the highest.', source: { kind: 'find' } },
  { id: 'drum', name: 'Rat-a-tat Drum', kind: 'drum', color: '#E8434A', color2: '#FFFFFF', blurb: 'Bang the drum for every win!', source: { kind: 'find' } },
  { id: 'paper-boat', name: 'Bath Boat', kind: 'boat', color: '#5EA8E8', color2: '#FFFFFF', blurb: 'Sails across the bubbles.', source: { kind: 'find' } },
  { id: 'abc-blocks', name: 'ABC Blocks', kind: 'blocks', color: '#FFB547', color2: '#5FC46A', blurb: 'Stack them up, knock them down.', source: { kind: 'find' } },
  { id: 'blue-truck', name: 'Blue Truck', kind: 'car', color: '#3E7FE0', color2: '#FFFFFF', blurb: 'Beep beep! Coming through.', source: { kind: 'find' } },
  { id: 'dino-baby', name: 'Baby Dino', kind: 'dino', color: '#FF9ACB', color2: '#FFFFFF', blurb: 'Only just hatched.', source: { kind: 'find' } },
  { id: 'gold-duck', name: 'Golden Duck', kind: 'duck', color: '#FFC21A', color2: '#FFFFFF', blurb: 'The shiniest duck in the toybox.', source: { kind: 'shop', price: 25 } },
  { id: 'star-rocket', name: 'Star Rocket', kind: 'rocket', color: '#6C4DF6', color2: '#FFD447', blurb: 'Painted with real-ish stars.', source: { kind: 'shop', price: 20 } },
  { id: 'robo-dog', name: 'Robo Pup', kind: 'robot', color: '#C9CED8', color2: '#FF6FB5', blurb: 'Wags its metal tail.', source: { kind: 'shop', price: 20 } },
  { id: 'big-teddy', name: 'Snuggle Bear', kind: 'teddy', color: '#F6A6C8', color2: '#FFFFFF', blurb: 'The softest bear of all.', source: { kind: 'shop', price: 25 } },
];

export const TOY_BY_ID = new Map(TOYS.map((t) => [t.id, t]));
export const FIND_TOYS = TOYS.filter((t) => t.source.kind === 'find').map((t) => t.id);
