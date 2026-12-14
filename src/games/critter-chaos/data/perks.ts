/** Special treats for beating a boss in the middle of a run: pick one of three, keep it for the run. */
export type PerkId = 'heart' | 'dip' | 'copy' | 'big' | 'nose' | 'breeze';

export interface PerkDef {
  id: PerkId;
  name: string;
  text: string;
  color: string;
}

export const PERK_VALUES = {
  /** Chance that your first power goes again straight away. */
  copy: 0.4,
  /** Cards to choose from with the Lucky Dip. */
  cards: 4,
  /** Big Friend: how far it bumps, how hard, and how much bigger you look. */
  bumpRange: 54,
  bumpPush: 420,
  bumpDmg: 14,
  grow: 1.32,
  /** Treasure Nose: coins and treats turn up this much more often, and chests hold more. */
  nose: 2.5,
  noseChest: 1.5,
  /** Calm Breeze: how fast creatures still go. */
  breeze: 0.83,
} as const;

export const PERKS: readonly PerkDef[] = [
  { id: 'heart', name: 'Extra Heart', text: 'One more second chance, and all your health back', color: '#FF7A9A' },
  { id: 'dip', name: 'Lucky Dip', text: 'Choose from 4 cards every time you level up', color: '#B98CFF' },
  { id: 'copy', name: 'Copycat', text: 'Your first power often goes twice!', color: '#FFC93C' },
  { id: 'big', name: 'Big Friend', text: 'You grow! Small critters get bumped away', color: '#7BCB5F' },
  { id: 'nose', name: 'Treasure Nose', text: 'Find many more acorns and treats', color: '#FF9C40' },
  { id: 'breeze', name: 'Calm Breeze', text: 'All the critters slow down a bit', color: '#6FD0F0' },
];
export const PERK_IDS: readonly PerkId[] = PERKS.map((p) => p.id);
const BY_ID = new Map(PERKS.map((p) => [p.id, p]));
export const perkById = (id: PerkId): PerkDef => BY_ID.get(id)!;
