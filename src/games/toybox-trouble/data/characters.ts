/**
 * The twelve toy heroes. Characters are cosmetic only: every one moves and rolls exactly the same.
 */

export type Unlock =
  | { kind: 'starter' }
  | { kind: 'shop'; price: number }
  | { kind: 'award'; achievement: string };

export interface CharacterDef {
  id: string;
  name: string;
  /** What kind of toy they are. */
  toy: string;
  /** One line of personality, shown in the picker and collection. */
  about: string;
  /** Main body colour (also their token ring and colour-coding in the standings). */
  color: string;
  /** Second colour. */
  accent: string;
  unlock: Unlock;
}

export const CHARACTERS: readonly CharacterDef[] = [
  { id: 'teddy', name: 'Teddy', toy: 'Plush teddy bear', about: 'Gives the best hugs and never gives up.', color: '#C98A4B', accent: '#F4D2A6', unlock: { kind: 'starter' } },
  { id: 'bolt', name: 'Bolt', toy: 'Wind-up robot', about: 'Beeps when happy. Beeps a LOT.', color: '#5EA8E8', accent: '#FFD447', unlock: { kind: 'starter' } },
  { id: 'dino', name: 'Dino', toy: 'Toy dinosaur', about: 'A tiny roar with a giant heart.', color: '#5FC46A', accent: '#FFB84D', unlock: { kind: 'starter' } },
  { id: 'bubbles', name: 'Bubbles', toy: 'Toy bunny', about: 'Hops first and asks questions later.', color: '#F6A6C8', accent: '#FFFFFF', unlock: { kind: 'shop', price: 30 } },
  { id: 'rocky', name: 'Rocky', toy: 'Wooden rocking horse', about: 'Rocks and rolls all the way to the top.', color: '#D9774A', accent: '#FFE6A8', unlock: { kind: 'shop', price: 40 } },
  { id: 'chug', name: 'Chug', toy: 'Toy train conductor', about: 'Always on time. Choo choo!', color: '#E8534A', accent: '#2F5FB3', unlock: { kind: 'shop', price: 50 } },
  { id: 'giggles', name: 'Giggles', toy: 'Colourful clown toy', about: 'Can\u2019t stop laughing, even at slides.', color: '#9B6CF0', accent: '#FFCF3F', unlock: { kind: 'shop', price: 50 } },
  { id: 'zoom', name: 'Captain Zoom', toy: 'Toy astronaut', about: 'Has been to the moon (the ceiling lamp).', color: '#F2F4FA', accent: '#FF7B3A', unlock: { kind: 'shop', price: 70 } },
  { id: 'duck', name: 'Pirate Duck', toy: 'Rubber duck pirate', about: 'Sniffs out treasure. Quack-ahoy!', color: '#FFD23F', accent: '#2C2C44', unlock: { kind: 'award', achievement: 'treasure-hunter' } },
  { id: 'soldier', name: 'Tin Soldier', toy: 'Toy soldier', about: 'Marches bravely, left-right, left-right.', color: '#D8343F', accent: '#2B3E8C', unlock: { kind: 'award', achievement: 'toybox-champion' } },
  { id: 'starlight', name: 'Starlight', toy: 'Plush unicorn', about: 'Leaves a trail of sparkles everywhere.', color: '#FFFFFF', accent: '#B58BFF', unlock: { kind: 'award', achievement: 'toy-collector' } },
  { id: 'zippy', name: 'Zippy', toy: 'Friendly alien toy', about: 'Came from a cereal box. Loves surprises.', color: '#7BE3C9', accent: '#FF6FB5', unlock: { kind: 'award', achievement: 'event-explorer' } },
];

export const CHARACTER_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
export const STARTERS = CHARACTERS.filter((c) => c.unlock.kind === 'starter').map((c) => c.id);
