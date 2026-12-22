import type { EnvironmentId } from './animals';

/**
 * The four safari environments. Each holds a group of letter missions (in the order they are
 * suggested) and has its own palette; the scenery itself is drawn in art/scenes.tsx.
 *
 * A new environment needs: an entry here, a scene in art/scenes.tsx, and animals whose
 * `environment` matches its id.
 */

export interface EnvironmentDef {
  id: EnvironmentId;
  name: string;
  /** One word, for small labels. */
  short: string;
  /** Spoken when the child arrives. */
  welcome: string;
  /** Letter ids, in suggested order. Together the environments cover A-Z exactly once. */
  letters: string[];
  /** Missions completed in the PREVIOUS environment needed to open this one. 0 = open from the start. */
  unlockAfter: number;
  palette: { sky: string; ground: string; accent: string; ink: string };
  /** Position of the environment's marker on the world map (0-100 in both directions). */
  map: { x: number; y: number };
}

export const ENVIRONMENTS: EnvironmentDef[] = [
  {
    id: 'savannah',
    name: 'Sunny Savannah',
    short: 'Savannah',
    welcome: 'Welcome to the Sunny Savannah! Animals are hiding in the long grass.',
    letters: ['a', 'h', 'l', 'e', 'z', 'v'],
    unlockAfter: 0,
    palette: { sky: '#FFD889', ground: '#E8B85A', accent: '#F07B2B', ink: '#5A3410' },
    map: { x: 24, y: 70 },
  },
  {
    id: 'jungle',
    name: 'Jungle Adventure',
    short: 'Jungle',
    welcome: 'Welcome to the Jungle! Listen... who is hiding in the trees?',
    letters: ['m', 't', 'f', 'g', 'c', 'i', 'u'],
    unlockAfter: 4,
    palette: { sky: '#9EE6B8', ground: '#3FA35B', accent: '#FF5FA2', ink: '#12452A' },
    map: { x: 70, y: 66 },
  },
  {
    id: 'ocean',
    name: 'Ocean Explorer',
    short: 'Ocean',
    welcome: 'Welcome to the Ocean! Let\'s dive down and find some sea friends.',
    letters: ['s', 'p', 'd', 'o', 'n', 'j', 'q'],
    unlockAfter: 4,
    palette: { sky: '#7FD3F7', ground: '#1E7FC2', accent: '#FFC83D', ink: '#0B3558' },
    map: { x: 74, y: 26 },
  },
  {
    id: 'woodland',
    name: 'Woodland Discovery',
    short: 'Woodland',
    welcome: 'Welcome to the Woodland! Tiptoe quietly through the trees.',
    letters: ['b', 'r', 'k', 'w', 'y', 'x'],
    unlockAfter: 4,
    palette: { sky: '#CDE8C2', ground: '#7B9E4B', accent: '#C9772E', ink: '#3A2A14' },
    map: { x: 26, y: 28 },
  },
];

export const ENV_BY_ID: Record<string, EnvironmentDef> = Object.fromEntries(ENVIRONMENTS.map((e) => [e.id, e]));

/** Which environment a letter's mission lives in. */
export function envOfLetter(letterId: string): EnvironmentDef {
  const env = ENVIRONMENTS.find((e) => e.letters.includes(letterId));
  if (!env) throw new Error(`Letter "${letterId}" is not in any environment`);
  return env;
}
