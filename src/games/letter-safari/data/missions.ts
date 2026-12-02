import { LETTERS, type LetterDef } from './letters';
import { envOfLetter } from './environments';

/**
 * Safari missions: one per letter, built from reusable activity types.
 *
 * Missions rotate between a few "recipes" so that neighbouring letters never feel like the same
 * quiz twice. Every mission starts by meeting the letter and ends with the animal discovery;
 * the game also slips in one gentle review question for a letter that is due for practice
 * (see engine/planner.ts), so earlier letters keep coming back.
 */

export type ActivityType =
  /** Meet the letter: big letter, name, sound, keyword picture. Not a question. */
  | 'meet'
  /** A: tap the target letter among several. */
  | 'find-letter'
  /** B: match uppercase to lowercase. */
  | 'match-case'
  /** C: hear a sound, choose the letter. */
  | 'sound-match'
  /** D: see and hear a word, choose its first (or last) letter. */
  | 'first-sound'
  /** E: trace the letter. */
  | 'trace'
  /** F: find the picture that starts with the letter's sound. */
  | 'find-object'
  // ---- Sound Trail (phonics) ----
  /** Hear each sound, blend, pick the picture. */
  | 'blend'
  /** Build a word from letter tiles. */
  | 'build-word'
  /** Which picture rhymes? */
  | 'rhyme'
  /** Which sound is in the middle? */
  | 'middle-sound';

export interface ActivityStep {
  type: ActivityType;
  /** The letter (or for phonics, the word) the step is about. */
  target: string;
  /** For tracing: which case. For matching: which way round. */
  variant?: 'upper' | 'lower';
  /** A review of an earlier letter, slipped in by the adaptive planner ("an old friend"). */
  review?: boolean;
}

export interface MissionDef {
  id: string;
  letter: string;
  environment: string;
  steps: ActivityStep[];
}

/** Recipes rotate so consecutive letters use different activity mixes and orders. */
const RECIPES: ((l: LetterDef) => ActivityStep[])[] = [
  (l) => [
    { type: 'meet', target: l.id },
    { type: 'find-letter', target: l.id, variant: 'upper' },
    { type: 'sound-match', target: l.id },
    { type: 'first-sound', target: l.id },
    { type: 'trace', target: l.id, variant: 'upper' },
  ],
  (l) => [
    { type: 'meet', target: l.id },
    { type: 'match-case', target: l.id, variant: 'upper' },
    { type: 'find-object', target: l.id },
    { type: 'trace', target: l.id, variant: 'lower' },
    { type: 'sound-match', target: l.id },
  ],
  (l) => [
    { type: 'meet', target: l.id },
    { type: 'trace', target: l.id, variant: 'upper' },
    { type: 'find-letter', target: l.id, variant: 'lower' },
    { type: 'first-sound', target: l.id },
    { type: 'find-object', target: l.id },
  ],
  (l) => [
    { type: 'meet', target: l.id },
    { type: 'sound-match', target: l.id },
    { type: 'match-case', target: l.id, variant: 'lower' },
    { type: 'find-object', target: l.id },
    { type: 'trace', target: l.id, variant: 'lower' },
  ],
];

export const MISSIONS: MissionDef[] = LETTERS.map((l, i) => {
  const steps = RECIPES[i % RECIPES.length](l);
  return { id: `mission-${l.id}`, letter: l.id, environment: envOfLetter(l.id).id, steps };
});

export const MISSION_BY_LETTER: Record<string, MissionDef> = Object.fromEntries(MISSIONS.map((m) => [m.letter, m]));
