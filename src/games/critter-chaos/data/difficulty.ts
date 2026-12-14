export type DifficultyId = 'easy' | 'normal' | 'challenge';

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  about: string;
  stars: number;
  color: string;
  enemyHp: number;
  enemyDmg: number;
  enemySpeed: number;
  density: number;
  /** How quickly creatures toughen up during a run, and how quickly the critter levels up. */
  growth: number;
  xp: number;
  /** Extra player health. */
  hp: number;
  /** Times a critter bounces back up after being bonked out. */
  revives: number;
  coins: number;
}

export const DIFFICULTIES: readonly DifficultyDef[] = [
  { id: 'easy', name: 'Easy', about: 'Fewer, softer critters. 2 second chances!', stars: 1, color: '#43C46B', enemyHp: 0.7, enemyDmg: 0.5, enemySpeed: 0.86, density: 0.78, growth: 1, xp: 1, hp: 30, revives: 2, coins: 1 },
  { id: 'normal', name: 'Normal', about: 'A proper adventure. 1 second chance.', stars: 2, color: '#3F9BF0', enemyHp: 1, enemyDmg: 1, enemySpeed: 1, density: 1, growth: 1, xp: 1, hp: 0, revives: 1, coins: 1.3 },
  { id: 'challenge', name: 'Challenge', about: 'Tough critters and huge crowds. Good luck!', stars: 3, color: '#F0586A', enemyHp: 1.2, enemyDmg: 1.2, enemySpeed: 1.1, density: 1.55, growth: 1.1, xp: 1.3, hp: 0, revives: 0, coins: 1.7 },
];
const BY_ID = new Map(DIFFICULTIES.map((d) => [d.id, d]));
export const difficultyById = (id: DifficultyId): DifficultyDef => BY_ID.get(id)!;
