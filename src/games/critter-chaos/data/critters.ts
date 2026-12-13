import type { AbilityId } from './abilities';

export type CritterId = 'nutty' | 'bubbles' | 'flick' | 'pip';

export interface CritterDef {
  id: CritterId;
  name: string;
  animal: string;
  start: AbilityId;
  personality: string;
  bonus: string;
  color: string;
  unlock: string;
  hp: number;
  speed: number;
  /** Small gameplay advantages. */
  dmg?: number;
  haste?: number;
  armour?: number;
}

export const CRITTERS: readonly CritterDef[] = [
  { id: 'nutty', name: 'Nutty', animal: 'Squirrel', start: 'acorn', personality: 'Energetic and adventurous', bonus: 'Attacks hit 15% harder', color: '#E8803A', unlock: 'Ready to go!', hp: 100, speed: 152, dmg: 1.15 },
  { id: 'bubbles', name: 'Bubbles', animal: 'Bunny', start: 'bubble', personality: 'Friendly and playful', bonus: 'Runs 15% faster', color: '#F7A8C8', unlock: 'Survive for 4 minutes', hp: 100, speed: 175 },
  { id: 'flick', name: 'Flick', animal: 'Fox', start: 'firefly', personality: 'Clever and mischievous', bonus: 'Attacks 15% faster', color: '#FF7038', unlock: 'Beat 5 bosses', hp: 95, speed: 155, haste: 1.15 },
  { id: 'pip', name: 'Pip', animal: 'Hedgehog', start: 'leaf', personality: 'Shy but brave', bonus: 'More health, and bumps hurt less', color: '#A9805A', unlock: 'Discover 5 evolutions', hp: 125, speed: 148, armour: 2 },
];
export const CRITTER_IDS: readonly CritterId[] = CRITTERS.map((c) => c.id);
const BY_ID = new Map(CRITTERS.map((c) => [c.id, c]));
export const critterById = (id: CritterId): CritterDef => BY_ID.get(id)!;

/** Critters grow as you play them: each level makes them a tiny bit stronger. */
export const MAX_CRITTER_LEVEL = 10;
export const critterXpFor = (level: number) => 60 + (level - 1) * 55;
export const LEVEL_DMG = 0.03;
export const LEVEL_HP = 4;
