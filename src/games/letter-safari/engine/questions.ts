import { LETTERS, LETTER_BY_ID, letter as getLetter, type LetterDef } from '../data/letters';
import { WORDS, WORD_BY_ID, word as getWord, type WordDef } from '../data/words';
import type { ActivityStep } from '../data/missions';
import { getSkill } from './mastery';
import type { Difficulty, SafariSave, SkillId } from './types';

/**
 * Turns an activity step ("sound-match for b") into a concrete question with answer choices.
 *
 * The rules that keep questions fair and accurate live here:
 * - Distractors never share the target's sound (c and k both say /k/, so they are never offered
 *   together when the question is about that sound; g and j share /j/; x hides an /s/).
 * - "Find something that starts with..." never offers a decoy whose first LETTER is the target
 *   (city is never a decoy for c, even though it starts with /s/).
 * - Look-alike letters (b/d, p/q, m/n...) are only used as distractors once a child is ready:
 *   never on Beginner, on Standard once that skill is "practising", always on Challenge.
 *   Letters the child has actually muddled before are preferred, so they get practised.
 */

export type Rng = () => number;

/** Mulberry32: tiny seeded random generator, so tests and replays are repeatable. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = <T>(list: T[], rng: Rng): T => list[Math.floor(rng() * list.length)];

export interface Choice {
  /** Letter id, grapheme, or word id depending on the question. */
  id: string;
  correct: boolean;
}

export type Question =
  | { type: 'meet'; letter: string }
  | { type: 'find-letter'; letter: string; letterCase: 'upper' | 'lower'; choices: Choice[] }
  | { type: 'match-case'; letter: string; from: 'upper' | 'lower'; choices: Choice[] }
  | { type: 'sound-match'; grapheme: string; sound: string; letter: string | null; choices: Choice[] }
  | { type: 'first-sound'; letter: string; word: string; position: 'start' | 'end'; choices: Choice[] }
  | { type: 'find-object'; letter: string; sound: string; position: 'start' | 'end'; choices: Choice[] }
  | { type: 'trace'; letter: string; letterCase: 'upper' | 'lower' }
  | { type: 'blend'; word: string; choices: Choice[] }
  | { type: 'build-word'; word: string; tiles: string[] }
  | { type: 'rhyme'; word: string; choices: Choice[] }
  | { type: 'middle-sound'; word: string; choices: Choice[] };

// ---- Sounds and conflicts ---------------------------------------------------------------------

/** Letter teams taught in the Sound Trail, and the sound each makes. */
const TEAMS: Record<string, string> = { sh: 'sh', ch: 'ch', ng: 'ng', ck: 'k', qu: 'kw', th: 'th' };

/** The sound a grapheme (a letter or letter team) stands for in phonics activities. */
export function soundOfGrapheme(g: string): string {
  if (TEAMS[g]) return TEAMS[g];
  const l = LETTER_BY_ID[g];
  if (!l) throw new Error(`Unknown grapheme "${g}"`);
  return l.sounds[0];
}

/** Sound "keys" used to spot clashes: /ks/ contains /k/ and /s/; /kw/ contains /k/ and /w/. */
function keys(sound: string): string[] {
  if (sound === 'ks') return ['k', 's'];
  if (sound === 'kw') return ['k', 'w'];
  if (sound === 'ch') return ['ch', 't'];
  return [sound];
}

/** True when two sounds could be confused as "the same sound" in a question. */
export function soundsClash(a: string, b: string): boolean {
  const ka = keys(a);
  return keys(b).some((k) => ka.includes(k));
}

/** True when two letters share any sound (c/k, g/j, c/s, x/s...). */
export function lettersClash(a: string, b: string): boolean {
  const la = getLetter(a);
  const lb = getLetter(b);
  return la.sounds.some((s) => lb.sounds.some((t) => soundsClash(s, t)));
}

/** Words with pictures that are safe to show as choices. */
const PICTURE_WORDS = WORDS;

// ---- Distractors ------------------------------------------------------------------------------

export interface Ctx {
  save: SafariSave;
  difficulty: Difficulty;
  rng: Rng;
}

export function choiceCount(difficulty: Difficulty, kind: 'letters' | 'pictures' = 'letters'): number {
  if (difficulty === 'beginner') return 2;
  if (difficulty === 'challenge') return 4;
  return kind === 'letters' ? 4 : 3;
}

/** May look-alike letters be used as distractors for this letter and skill yet? */
export function lookAlikesAllowed(ctx: Ctx, letterId: string, skill: SkillId): boolean {
  if (ctx.difficulty === 'beginner') return false;
  if (ctx.difficulty === 'challenge') return true;
  return getSkill(ctx.save, letterId, skill).box >= 2;
}

function distractorLetters(ctx: Ctx, target: string, skill: SkillId, count: number, avoidClash: boolean): string[] {
  const t = getLetter(target);
  const ready = lookAlikesAllowed(ctx, target, skill);
  const allowed = LETTERS.filter((l) => {
    if (l.id === target) return false;
    if (avoidClash && lettersClash(l.id, target)) return false;
    if (!ready && (t.confusable.includes(l.id) || l.confusable.includes(target))) return false;
    return true;
  }).map((l) => l.id);

  const chosen: string[] = [];
  if (ready) {
    // Letters this child has muddled with the target come first, then classic look-alikes.
    const muddled = Object.entries(ctx.save.confusions)
      .filter(([k]) => k.startsWith(`${target}>`))
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k.split('>')[1])
      .filter((id) => allowed.includes(id));
    const lookAlike = shuffle(t.confusable.filter((id) => allowed.includes(id)), ctx.rng);
    for (const id of [...muddled, ...lookAlike]) {
      if (chosen.length >= Math.ceil(count / 2)) break;
      if (!chosen.includes(id)) chosen.push(id);
    }
  }
  for (const id of shuffle(allowed, ctx.rng)) {
    if (chosen.length >= count) break;
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen;
}

function asChoices(target: string, others: string[], rng: Rng): Choice[] {
  return shuffle([{ id: target, correct: true }, ...others.map((id) => ({ id, correct: false }))], rng);
}

/** Words that clearly do NOT start (or end) with the sound and do not start with the letter. */
function decoyWords(target: LetterDef, sound: string, position: 'start' | 'end', exclude: string[]): WordDef[] {
  return PICTURE_WORDS.filter((w) => {
    if (exclude.includes(w.id)) return false;
    if (w.text.startsWith(target.lower)) return false;
    if (soundsClash(w.starts, sound)) return false;
    if (position === 'end' && (w.ends && soundsClash(w.ends, sound))) return false;
    if (position === 'end' && w.text.endsWith(target.lower)) return false;
    return true;
  });
}

// ---- Builders ---------------------------------------------------------------------------------

/** Builds the question for one step. `seq` varies the example word between visits. */
export function buildQuestion(step: ActivityStep, ctx: Ctx, seq = 0): Question {
  const { rng, difficulty } = ctx;
  switch (step.type) {
    case 'meet':
      return { type: 'meet', letter: step.target };

    case 'find-letter': {
      const letterCase = step.variant ?? 'upper';
      const others = distractorLetters(ctx, step.target, letterCase, choiceCount(difficulty) - 1, false);
      return { type: 'find-letter', letter: step.target, letterCase, choices: asChoices(step.target, others, rng) };
    }

    case 'match-case': {
      const from = step.variant ?? 'upper';
      const others = distractorLetters(ctx, step.target, from === 'upper' ? 'lower' : 'upper', choiceCount(difficulty) - 1, false);
      return { type: 'match-case', letter: step.target, from, choices: asChoices(step.target, others, rng) };
    }

    case 'sound-match': {
      const grapheme = step.target;
      const sound = soundOfGrapheme(grapheme);
      const isLetter = !!LETTER_BY_ID[grapheme];
      if (isLetter) {
        const others = distractorLetters(ctx, grapheme, 'sound', choiceCount(difficulty) - 1, true);
        return { type: 'sound-match', grapheme, sound, letter: grapheme, choices: asChoices(grapheme, others, rng) };
      }
      // A letter team (sh, ch...): decoys are other teams and single letters with different sounds.
      const pool = [...Object.keys(TEAMS).filter((g) => g !== 'ck' && g !== 'qu' && g !== 'th'), ...'satpinmdgo'.split('')];
      const others = shuffle(pool.filter((g) => g !== grapheme && !soundsClash(soundOfGrapheme(g), sound)), rng).slice(0, choiceCount(difficulty) - 1);
      return { type: 'sound-match', grapheme, sound, letter: null, choices: asChoices(grapheme, others, rng) };
    }

    case 'first-sound': {
      const l = getLetter(step.target);
      const word = l.examples[seq % l.examples.length];
      const others = distractorLetters(ctx, l.id, 'firstSound', choiceCount(difficulty) - 1, true)
        // never offer another letter that is actually in a short word (fox: no o or f for "ends with")
        .filter((id) => l.position === 'start' || !getWord(word).text.includes(id));
      while (others.length < choiceCount(difficulty) - 1) {
        const extra = LETTERS.find((x) => x.id !== l.id && !others.includes(x.id) && !lettersClash(x.id, l.id) && !getWord(word).text.includes(x.id));
        if (!extra) break;
        others.push(extra.id);
      }
      return { type: 'first-sound', letter: l.id, word, position: l.position, choices: asChoices(l.id, others, rng) };
    }

    case 'find-object': {
      const l = getLetter(step.target);
      const sound = l.sounds[0];
      // The animal is the star of the mission, so objects other than the animal come first.
      const options = l.examples.length > 1 ? l.examples.slice(1) : l.examples;
      const answer = options[seq % options.length];
      const decoys = shuffle(decoyWords(l, sound, l.position, [answer]), rng).slice(0, choiceCount(difficulty, 'pictures') - 1);
      return { type: 'find-object', letter: l.id, sound, position: l.position, choices: asChoices(answer, decoys.map((w) => w.id), rng) };
    }

    case 'trace':
      return { type: 'trace', letter: step.target, letterCase: step.variant ?? 'upper' };

    case 'blend': {
      const w = getWord(step.target);
      const pool = blendableWords().filter((x) => x.id !== w.id);
      // On Challenge the decoys sound alike (same start or same rhyme), so every sound matters.
      const near = pool.filter((x) => x.starts === w.starts || (x.rhyme && x.rhyme === w.rhyme) || x.ends === w.ends);
      const base = difficulty === 'challenge' && near.length >= 3 ? near : pool.filter((x) => x.starts !== w.starts);
      const decoys = shuffle(base, rng).slice(0, choiceCount(difficulty, 'pictures') - 1);
      return { type: 'blend', word: w.id, choices: asChoices(w.id, decoys.map((x) => x.id), rng) };
    }

    case 'build-word': {
      const w = getWord(step.target);
      const graphemes = (w.parts ?? []).map(([g]) => g);
      const extraCount = difficulty === 'beginner' ? 0 : difficulty === 'standard' ? 1 : 2;
      const spare = shuffle('satpinmdgoceurhbfl'.split('').filter((g) => !graphemes.includes(g)), rng).slice(0, extraCount);
      return { type: 'build-word', word: w.id, tiles: shuffle([...graphemes, ...spare], rng) };
    }

    case 'rhyme': {
      const w = getWord(step.target);
      const partners = WORDS.filter((x) => x.rhyme && x.rhyme === w.rhyme && x.id !== w.id);
      const answer = pick(partners, rng);
      const decoyPool = WORDS.filter((x) => x.rhyme !== w.rhyme && x.parts && x.id !== w.id);
      // Challenge decoys start with the same sound as the target, which is the classic trap.
      const tricky = decoyPool.filter((x) => x.starts === w.starts);
      const decoys = shuffle(difficulty === 'challenge' && tricky.length ? [...tricky, ...decoyPool] : decoyPool, rng)
        .filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i)
        .slice(0, choiceCount(difficulty, 'pictures') - 1);
      return { type: 'rhyme', word: w.id, choices: asChoices(answer.id, decoys.map((x) => x.id), rng) };
    }

    case 'middle-sound': {
      const w = getWord(step.target);
      const vowel = (w.parts ?? [])[1][0];
      const n = difficulty === 'beginner' ? 2 : difficulty === 'standard' ? 3 : 5;
      const others = shuffle(['a', 'e', 'i', 'o', 'u'].filter((v) => v !== vowel), rng).slice(0, n - 1);
      return { type: 'middle-sound', word: w.id, choices: asChoices(vowel, others, rng) };
    }
  }
}

/** Words that can be blended (split into sounds) and have a picture. */
export function blendableWords(): WordDef[] {
  return WORDS.filter((w) => w.parts && w.parts.length >= 2);
}

/** The letter skills a question exercises, so answers update mastery. */
export function skillsFor(q: Question): { letter: string; skill: SkillId }[] {
  switch (q.type) {
    case 'find-letter':
      return [{ letter: q.letter, skill: q.letterCase }, { letter: q.letter, skill: 'name' }];
    case 'match-case':
      return [{ letter: q.letter, skill: 'upper' }, { letter: q.letter, skill: 'lower' }];
    case 'sound-match':
      return q.letter ? [{ letter: q.letter, skill: 'sound' }] : [];
    case 'first-sound':
    case 'find-object':
      return [{ letter: q.letter, skill: 'firstSound' }];
    case 'trace':
      return [{ letter: q.letter, skill: 'trace' }];
    default:
      return [];
  }
}

export { WORD_BY_ID };
