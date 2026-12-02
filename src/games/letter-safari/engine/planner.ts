import { LETTERS, letter as getLetter } from '../data/letters';
import { MISSION_BY_LETTER, type ActivityStep, type ActivityType } from '../data/missions';
import { PHONICS_STAGES } from '../data/sequence';
import { WORDS, word as getWord } from '../data/words';
import { introducedLetters, weakestSkill, weakness } from './mastery';
import { pick, shuffle, type Rng } from './questions';
import type { Difficulty, SafariSave, SkillId } from './types';

/**
 * The adaptive planner: decides which letters come back for review, and how.
 *
 * - Every mission slips in ONE "old friend" question about another letter the child has met,
 *   chosen by need: letters with recent misses, low boxes, or overdue reviews come first.
 *   It is asked through whichever skill is weakest (e.g. D's sound, not D's shape, if the
 *   sound is what keeps slipping), and through a different kind of activity each time.
 * - Practice trips are made entirely of such review questions.
 * - Letters the child is confident with still come back, just rarely (when their long review
 *   interval runs out), which is what spaced review means.
 */

/** Activities that can practise each skill (a review picks one that differs from the last). */
const SKILL_ACTIVITIES: Record<SkillId, { type: ActivityType; variant?: 'upper' | 'lower' }[]> = {
  upper: [{ type: 'find-letter', variant: 'upper' }, { type: 'match-case', variant: 'lower' }],
  lower: [{ type: 'find-letter', variant: 'lower' }, { type: 'match-case', variant: 'upper' }],
  name: [{ type: 'find-letter', variant: 'upper' }, { type: 'find-letter', variant: 'lower' }],
  sound: [{ type: 'sound-match' }],
  firstSound: [{ type: 'first-sound' }, { type: 'find-object' }],
  // Tracing is slow; as a quick review, matching the shapes exercises the same knowledge.
  trace: [{ type: 'match-case', variant: 'upper' }],
};

/** Letters ranked by how much they need practice now (most first). Only letters already met. */
export function reviewCandidates(save: SafariSave, now: number, exclude: string[] = []): { letter: string; score: number }[] {
  return introducedLetters(save)
    .filter((l) => !exclude.includes(l))
    .map((l) => ({ letter: l, score: weakness(save, l, now) }))
    .sort((a, b) => b.score - a.score);
}

/** One review step for a letter, through its weakest skill. */
export function reviewStep(save: SafariSave, letterId: string, now: number, rng: Rng, avoid?: ActivityType): ActivityStep {
  const skill = weakestSkill(save, letterId, now, ['upper', 'lower', 'name', 'sound', 'firstSound']);
  const options = SKILL_ACTIVITIES[skill].filter((o) => o.type !== avoid);
  const chosen = pick(options.length ? options : SKILL_ACTIVITIES[skill], rng);
  return { type: chosen.type, target: letterId, variant: chosen.variant, review: true };
}

/**
 * Chooses a review letter with a little randomness among the neediest few, so the same letter
 * doesn't appear in every single mission.
 */
export function chooseReviewLetter(save: SafariSave, now: number, rng: Rng, exclude: string[]): string | null {
  const ranked = reviewCandidates(save, now, exclude);
  if (!ranked.length) return null;
  const top = ranked.slice(0, Math.min(3, ranked.length));
  // Weighted pick: the neediest letter is most likely, but not certain.
  const weights = top.map((c, i) => c.score + 0.25 / (i + 1));
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < top.length; i++) {
    r -= weights[i];
    if (r <= 0) return top[i].letter;
  }
  return top[0].letter;
}

/** A CVC word (with picture) that uses this letter, for the Challenge spelling step. */
export function spellingWordFor(letterId: string): string | null {
  const l = getLetter(letterId);
  const found = WORDS.find((w) => w.parts && w.parts.length === 3 && w.parts.every(([g]) => g.length === 1) && w.parts.some(([g]) => g === l.lower));
  return found?.id ?? null;
}

/** The steps for a letter mission, adapted to the child. */
export function buildMissionSteps(save: SafariSave, letterId: string, difficulty: Difficulty, now: number, rng: Rng): ActivityStep[] {
  const steps = [...MISSION_BY_LETTER[letterId].steps];
  if (difficulty === 'challenge') {
    const w = spellingWordFor(letterId);
    if (w) steps.push({ type: 'build-word', target: w });
  }
  const reviewLetter = chooseReviewLetter(save, now, rng, [letterId]);
  if (reviewLetter) {
    // Before the last step, so the mission still ends on the new letter.
    const at = steps.length - 1;
    steps.splice(at, 0, reviewStep(save, reviewLetter, now, rng, steps[at - 1]?.type));
  }
  return steps;
}

/** A practice trip: review questions for the letters that need them most, in varied activities. */
export function buildPracticeSteps(save: SafariSave, now: number, rng: Rng, count = 6): ActivityStep[] {
  const ranked = reviewCandidates(save, now);
  if (!ranked.length) return [];
  const letters: string[] = [];
  // Neediest letters first; a weak letter may appear twice (spaced apart), confident ones fill in.
  for (let i = 0; letters.length < count && i < count * 3; i++) {
    const pool = ranked.slice(0, Math.max(2, Math.ceil(ranked.length / 2)));
    const c = pool[i % pool.length];
    if (letters[letters.length - 1] !== c.letter) letters.push(c.letter);
    if (ranked.length === 1 && letters.length >= 2) break;
  }
  const steps: ActivityStep[] = [];
  for (const l of letters) steps.push(reviewStep(save, l, now, rng, steps[steps.length - 1]?.type));
  return steps;
}

/** Are there enough letters to make a practice trip worth it? */
export function canPractise(save: SafariSave): boolean {
  return introducedLetters(save).length >= 2;
}

/** The steps for a Sound Trail stage. */
export function buildTrailSteps(stageIndex: number, difficulty: Difficulty, rng: Rng): ActivityStep[] {
  const stage = PHONICS_STAGES[stageIndex];
  const steps: ActivityStep[] = [];
  // 1. Listen and match two of the stage's new sounds.
  for (const g of shuffle(stage.graphemes, rng).slice(0, 2)) steps.push({ type: 'sound-match', target: g });
  // 2. Blend three words.
  const words = shuffle(stage.words, rng);
  for (const w of words.slice(0, 3)) steps.push({ type: 'blend', target: w });
  // 3. Build a word (all letters of it are known by now).
  const buildable = words.filter((w) => (getWord(w).parts ?? []).every(([g]) => g.length === 1));
  if (buildable.length) steps.push({ type: 'build-word', target: buildable[buildable.length - 1] });
  // 4. From stage 2: listen for the middle sound, or a rhyme.
  if (stageIndex >= 1) {
    const middle = words.filter((w) => (getWord(w).parts ?? []).length === 3 && 'aeiou'.includes(getWord(w).parts![1][0]));
    const rhymes = words.filter((w) => getWord(w).rhyme && WORDS.filter((x) => x.rhyme === getWord(w).rhyme).length >= 2);
    if (stageIndex % 2 === 1 && rhymes.length) steps.push({ type: 'rhyme', target: pick(rhymes, rng) });
    else if (middle.length) steps.push({ type: 'middle-sound', target: pick(middle, rng) });
    else if (rhymes.length) steps.push({ type: 'rhyme', target: pick(rhymes, rng) });
  }
  // Challenge adds one more blend for extra reading practice.
  if (difficulty === 'challenge' && words.length > 3) steps.splice(steps.length - 1, 0, { type: 'blend', target: words[3] });
  return steps;
}

/** For the progress screen: letters in the order the planner would like to practise them. */
export function lettersNeedingPractice(save: SafariSave, now: number, n = 5): string[] {
  return reviewCandidates(save, now)
    .filter((c) => c.score > 0.25)
    .slice(0, n)
    .map((c) => c.letter);
}

export const ALL_LETTER_IDS = LETTERS.map((l) => l.id);
