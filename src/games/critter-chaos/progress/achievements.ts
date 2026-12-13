import { ABILITIES } from '../data/abilities';
import { BOSSES, CREATURE_IDS } from '../data/creatures';
import { CRITTER_IDS } from '../data/critters';
import { WORLD_IDS } from '../data/worlds';
import type { CritterSave } from './save';

/** Things to aim for. Each pays out shiny acorns once; progress is worked out from the save. */
export interface Achievement {
  id: string;
  name: string;
  about: string;
  icon: 'star' | 'pop' | 'boss' | 'evo' | 'world' | 'clock' | 'hat' | 'book' | 'level';
  goal: number;
  coins: number;
  progress: (s: CritterSave) => number;
}

const beaten = (s: CritterSave) => BOSSES.filter((b) => (s.book[b.id] ?? 0) > 0).length;
const worldsWon = (s: CritterSave, hard = false) => WORLD_IDS.filter((w) => (hard ? s.wins[w]?.challenge : Object.keys(s.wins[w] ?? {}).length)).length;

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-run', name: 'Off We Go!', about: 'Play your first run.', icon: 'star', goal: 1, coins: 20, progress: (s) => s.stats.runs },
  { id: 'pops-100', name: 'Pop Pop Pop', about: 'Pop 100 critters.', icon: 'pop', goal: 100, coins: 20, progress: (s) => s.stats.pops },
  { id: 'pops-2500', name: 'Popcorn Machine', about: 'Pop 2,500 critters.', icon: 'pop', goal: 2500, coins: 50, progress: (s) => s.stats.pops },
  { id: 'pops-25000', name: 'Master of Pops', about: 'Pop 25,000 critters.', icon: 'pop', goal: 25000, coins: 150, progress: (s) => s.stats.pops },
  { id: 'boss-1', name: 'Big Bonk', about: 'Beat a boss.', icon: 'boss', goal: 1, coins: 30, progress: (s) => s.stats.bosses },
  { id: 'boss-25', name: 'Boss of Bosses', about: 'Beat 25 bosses.', icon: 'boss', goal: 25, coins: 100, progress: (s) => s.stats.bosses },
  { id: 'boss-all', name: 'Met Them All', about: 'Beat every different boss.', icon: 'boss', goal: BOSSES.length, coins: 150, progress: beaten },
  { id: 'evo-1', name: 'Something Amazing', about: 'Discover your first evolution.', icon: 'evo', goal: 1, coins: 40, progress: (s) => s.evolutions.length },
  { id: 'evo-5', name: 'Mad Scientist', about: 'Discover 5 evolutions.', icon: 'evo', goal: 5, coins: 80, progress: (s) => s.evolutions.length },
  { id: 'evo-all', name: 'Evolution Genius', about: 'Discover every evolution.', icon: 'evo', goal: ABILITIES.length, coins: 200, progress: (s) => s.evolutions.length },
  { id: 'evo-run', name: 'Total Chaos', about: 'Make 3 evolutions in one run.', icon: 'evo', goal: 3, coins: 80, progress: (s) => s.stats.mostEvolutions },
  { id: 'win-1', name: 'Hooray!', about: 'Win an Adventure Run.', icon: 'world', goal: 1, coins: 50, progress: (s) => s.stats.wins },
  { id: 'win-worlds', name: 'World Traveller', about: 'Win in all four worlds.', icon: 'world', goal: WORLD_IDS.length, coins: 150, progress: (s) => worldsWon(s) },
  { id: 'win-hard', name: 'Super Star', about: 'Win a run on Challenge.', icon: 'world', goal: 1, coins: 100, progress: (s) => worldsWon(s, true) },
  { id: 'long-5', name: 'Still Standing', about: 'Keep going for 5 minutes.', icon: 'clock', goal: 300, coins: 40, progress: (s) => s.stats.longest },
  { id: 'endless-10', name: 'Unstoppable', about: 'Last 10 minutes in Endless Chaos.', icon: 'clock', goal: 600, coins: 120, progress: (s) => Math.max(0, ...Object.values(s.endless)) },
  { id: 'level-30', name: 'Power Up', about: 'Reach level 30 in one run.', icon: 'level', goal: 30, coins: 60, progress: (s) => s.stats.level },
  { id: 'critters', name: 'Best Friends', about: 'Play a run with all four critters.', icon: 'star', goal: CRITTER_IDS.length, coins: 80, progress: (s) => CRITTER_IDS.filter((c) => s.critters[c].runs > 0).length },
  { id: 'hats-5', name: 'Dressed to Impress', about: 'Collect 5 hats or outfits.', icon: 'hat', goal: 5, coins: 60, progress: (s) => s.owned.length },
  { id: 'book-all', name: 'Critter Expert', about: 'Meet every creature in the book.', icon: 'book', goal: CREATURE_IDS.length, coins: 200, progress: (s) => Object.keys(s.book).length },
];
