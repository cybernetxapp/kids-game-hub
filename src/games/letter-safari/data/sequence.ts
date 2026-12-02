/**
 * The phonics learning sequence for the Sound Trail (the separate phonics progression).
 *
 * Stages follow a standard synthetic-phonics order: s a t p i n first, because those six sounds
 * already make many real words. Each stage introduces a few sounds and blends words made ONLY
 * from sounds introduced so far. A test checks that rule.
 *
 * To add a stage: list its new sound ids and the word ids (words.ts, with `parts`) it blends.
 */

export interface PhonicsStage {
  id: string;
  title: string;
  /** Phoneme ids introduced in this stage. */
  sounds: string[];
  /** Letter or team shown for each new sound, in the same order (e.g. 'c' for /k/). */
  graphemes: string[];
  /** Words to blend and build (must have `parts`). */
  words: string[];
  /** Planned stages have data but are not playable yet. */
  future?: boolean;
}

export const PHONICS_STAGES: PhonicsStage[] = [
  { id: 'satpin', title: 's a t p i n', sounds: ['s', 'a', 't', 'p', 'i', 'n'], graphemes: ['s', 'a', 't', 'p', 'i', 'n'], words: ['pin', 'pan', 'tap', 'tin', 'ant'] },
  { id: 'mdgo', title: 'm d g o', sounds: ['m', 'd', 'g', 'o'], graphemes: ['m', 'd', 'g', 'o'], words: ['map', 'mop', 'dog', 'pig', 'pot'] },
  { id: 'ckeur', title: 'c k e u r', sounds: ['k', 'e', 'u', 'r'], graphemes: ['c', 'e', 'u', 'r'], words: ['cat', 'cup', 'sun', 'net', 'pen', 'rug', 'nut'] },
  { id: 'hbfl', title: 'h b f l', sounds: ['h', 'b', 'f', 'l'], graphemes: ['h', 'b', 'f', 'l'], words: ['hat', 'hen', 'bed', 'bus', 'bug', 'fan', 'leg', 'log'] },
  { id: 'jvwxyz', title: 'j v w x y z qu', sounds: ['j', 'v', 'w', 'ks', 'y', 'z', 'kw'], graphemes: ['j', 'v', 'w', 'x', 'y', 'z', 'qu'], words: ['jam', 'van', 'web', 'box', 'fox', 'yak', 'zip'] },
  { id: 'teams', title: 'sh ch ng ck', sounds: ['sh', 'ch', 'ng'], graphemes: ['sh', 'ch', 'ng'], words: ['ship', 'fish', 'chip', 'ring', 'duck', 'sock'] },
  // Planned: long vowel teams. Phoneme data exists (phonemes.ts); activities come in a later release.
  { id: 'vowel-teams', title: 'oo ee ai', sounds: ['oo', 'ee', 'ai'], graphemes: ['oo', 'ee', 'ai'], words: [], future: true },
];

export const PLAYABLE_STAGES = PHONICS_STAGES.filter((s) => !s.future);

/** Every sound introduced up to and including stage `index`. */
export function soundsUpTo(index: number): Set<string> {
  const set = new Set<string>();
  PHONICS_STAGES.slice(0, index + 1).forEach((s) => s.sounds.forEach((x) => set.add(x)));
  return set;
}

/** Order in which letters are suggested for practice outside missions (the same phonics order). */
export const LETTER_TEACHING_ORDER = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o', 'c', 'k', 'e', 'u', 'r', 'h', 'b', 'f', 'l', 'j', 'v', 'w', 'x', 'y', 'z', 'q'];
