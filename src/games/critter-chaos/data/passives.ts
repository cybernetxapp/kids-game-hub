export type PassiveId = 'power' | 'wind' | 'clover' | 'crown' | 'pearl' | 'moon' | 'basket' | 'boots' | 'glow' | 'golden' | 'stardust' | 'sap'
  | 'scarf' | 'twig' | 'cloud' | 'jar' | 'drumstick' | 'can';

export interface PassiveDef {
  id: PassiveId;
  name: string;
  /** Text for one level of this item. */
  text: string;
  color: string;
  /** Highest level, when it isn't 3. */
  max?: number;
}

export const MAX_PASSIVE_LEVEL = 3;

/** Numbers per level. `engine/build.ts` turns them into the critter's stats. */
export const PASSIVE_VALUES = {
  power: 0.2, // damage
  wind: 0.13, // attack speed
  clover: 0.45, // star collection radius
  crown: 0.35, // fairy and firefly power
  pearlArmour: 2, // bump protection
  pearlHp: 20, // extra health
  moon: 0.15, // size of area effects
  basket: 1, // extra projectiles
  boots: 0.1, // running speed
  glow: 0.3, // how long things last
  golden: 0.15, // experience
  stardust: 0.12, // chance of a double-damage sparkle hit
  sap: 0.22, // explosion size and damage
  scarfBase: 0.1, // how much a hit slows a creature...
  scarf: 0.1, // ...and more for each level
  twig: 0.15, // how far and fast shots fly
  cloud: 0.18, // size of ground magic
  jar: 0.12, // chance that a hit jumps to somebody else
  drumstick: 0.3, // how far hits push
  can: 0.7, // health back each second
} as const;

export const PASSIVES: readonly PassiveDef[] = [
  { id: 'power', name: 'Power Seeds', text: 'All your attacks are 20% stronger', color: '#FF8A4A' },
  { id: 'wind', name: 'Wind Charm', text: 'Attack 13% faster', color: '#7FE0C8' },
  { id: 'clover', name: 'Lucky Clover', text: 'Pull in stars from much further away', color: '#5CCB5F' },
  { id: 'crown', name: 'Fairy Crown', text: 'Fairies and fireflies are 35% stronger', color: '#FFB3E6' },
  { id: 'pearl', name: 'Ocean Pearl', text: 'More health, and bumps hurt less', color: '#7CC8FF' },
  { id: 'moon', name: 'Moon Crystal', text: 'Big attacks get 15% bigger', color: '#A99BFF' },
  { id: 'basket', name: 'Berry Basket', text: 'Throw 1 more of everything', color: '#F0648C', max: 2 },
  { id: 'boots', name: 'Spring Boots', text: 'Run 10% faster', color: '#FFCB3D' },
  { id: 'glow', name: 'Glowstone', text: 'Magic lasts 30% longer', color: '#D8F26A' },
  { id: 'golden', name: 'Golden Acorn', text: 'Level up 15% faster', color: '#FFD24A' },
  { id: 'stardust', name: 'Star Dust', text: 'Lucky sparkle hits do double!', color: '#FFF09A' },
  { id: 'sap', name: 'Explosive Sap', text: 'Booms are 22% bigger and stronger', color: '#FF9C40' },
  { id: 'scarf', name: 'Woolly Scarf', text: 'Your hits slow critters down', color: '#8FD3FF' },
  { id: 'twig', name: 'Bendy Twig', text: 'Shots fly 15% further and faster', color: '#C99A5B' },
  { id: 'cloud', name: 'Rain Cloud', text: 'Magic on the ground is 18% bigger', color: '#8FB4F0' },
  { id: 'jar', name: 'Lightning Jar', text: 'Hits sometimes jump to another critter', color: '#B79BFF' },
  { id: 'drumstick', name: 'Little Drum', text: 'Push critters back 30% harder', color: '#FF8552' },
  { id: 'can', name: 'Watering Can', text: 'Slowly get your health back', color: '#63CFA0' },
];

export const PASSIVE_IDS: readonly PassiveId[] = PASSIVES.map((p) => p.id);
const BY_ID = new Map(PASSIVES.map((p) => [p.id, p]));
export const maxPassiveLevel = (id: PassiveId): number => BY_ID.get(id)!.max ?? MAX_PASSIVE_LEVEL;
export const passiveById = (id: PassiveId): PassiveDef => BY_ID.get(id)!;
