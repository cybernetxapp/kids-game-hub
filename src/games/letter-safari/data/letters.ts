/**
 * The alphabet: one structured record per letter, A to Z.
 *
 * Nothing in the game engine knows about individual letters; everything is driven from here.
 * To add examples, change a sound or adjust a tracing path, edit this file only.
 *
 * Conventions (New Zealand / British English):
 * - Z is "zed".
 * - Each letter's FIRST sound in `sounds` is the one taught first. Other sounds (soft c, soft g,
 *   the long vowel "name" sounds) are listed so the game can mention them honestly
 *   ("c can also say /s/ as in city") without ever testing them as the main sound.
 * - X is taught as /ks/ at the END of words (fox, box), because almost no everyday words start
 *   with that sound.
 */

/** A tracing segment in a 100 x 140 box: cap height y=10, x-height y=50, baseline y=100, descender y=135. */
export type TraceSeg =
  /** Straight line from (x1,y1) to (x2,y2). */
  | ['L', number, number, number, number]
  /**
   * Arc around (cx,cy) with radius r, from angle a0 to a1 in degrees. Angles are measured on
   * screen (y down): 0 = right, 90 = bottom, 180 = left, 270/-90 = top. Increasing = clockwise.
   */
  | ['A', number, number, number, number, number]
  /** A dot to tap (the dot on i and j). */
  | ['D', number, number];

/** One pen stroke (finger stays down). A letter is a list of strokes, traced in order. */
export type TraceStroke = TraceSeg[];

export interface LetterDef {
  /** Lowercase id: 'a'...'z'. */
  id: string;
  upper: string;
  lower: string;
  /** The letter's NAME as it should be spoken ("zed" for Z). */
  name: string;
  /** Text given to the speech engine for the letter name, and what it must say (audit). */
  nameSpeech: { text: string; spell: boolean; sapi: string[] };
  /** Phoneme ids, main sound first (see phonemes.ts). */
  sounds: string[];
  /**
   * Where the main sound sits in the example words. Almost always 'start'; X is 'end'.
   * Activities ask "starts with" or "ends with" accordingly.
   */
  position: 'start' | 'end';
  /** Word ids (words.ts) that demonstrate the MAIN sound, best example first. The animal comes first. */
  examples: string[];
  /** Words for the letter's other sounds, e.g. city for soft c. Shown, never tested as the main sound. */
  otherExamples?: { sound: string; words: string[] }[];
  /** The letter's animal (animals.ts). */
  animal: string;
  /** Letters easily muddled with this one. Used as distractors only once a child is ready. */
  confusable: string[];
  /** A short spoken/written note for letters with something special to know. */
  note?: string;
  trace: { upper: TraceStroke[]; lower: TraceStroke[] };
}

// Small helpers keep the tracing paths readable.
const L = (x1: number, y1: number, x2: number, y2: number): TraceSeg => ['L', x1, y1, x2, y2];
const A = (cx: number, cy: number, r: number, a0: number, a1: number): TraceSeg => ['A', cx, cy, r, a0, a1];
const D = (x: number, y: number): TraceSeg => ['D', x, y];

/** Lowercase "a"-style round: anticlockwise from the top right, all the way round. */
const ROUND = A(50, 75, 25, -40, -400);

export const LETTERS: LetterDef[] = [
  {
    id: 'a', upper: 'A', lower: 'a', name: 'A',
    nameSpeech: { text: 'A', spell: true, sapi: ['ey'] },
    sounds: ['a'], position: 'start',
    examples: ['ant', 'apple', 'anchor'],
    animal: 'ant', confusable: ['e', 'o', 'u'],
    note: 'A can also say its name, like in acorn, but first we learn /a/ as in ant.',
    trace: {
      upper: [[L(50, 10, 15, 100)], [L(50, 10, 85, 100)], [L(28, 66, 72, 66)]],
      lower: [[ROUND], [L(75, 50, 75, 100)]],
    },
  },
  {
    id: 'b', upper: 'B', lower: 'b', name: 'B',
    nameSpeech: { text: 'B', spell: true, sapi: ['b', 'iy'] },
    sounds: ['b'], position: 'start',
    examples: ['bear', 'ball', 'bus'],
    animal: 'bear', confusable: ['d', 'p', 'q'],
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(24, 10, 54, 10), A(54, 32.5, 22.5, -90, 90), L(54, 55, 24, 55)], [L(24, 55, 58, 55), A(58, 77.5, 22.5, -90, 90), L(58, 100, 24, 100)]],
      lower: [[L(25, 10, 25, 100)], [A(50, 75, 25, 180, 540)]],
    },
  },
  {
    id: 'c', upper: 'C', lower: 'c', name: 'C',
    nameSpeech: { text: 'C', spell: true, sapi: ['s', 'iy'] },
    sounds: ['k', 's'], position: 'start',
    examples: ['crocodile', 'cat', 'cup'],
    otherExamples: [{ sound: 's', words: ['city'] }],
    animal: 'crocodile', confusable: ['o', 'k', 's', 'g'],
    note: 'C usually says /k/ like in cat. Sometimes it says /s/, like in city.',
    trace: {
      upper: [[A(55, 55, 42, -45, -315)]],
      lower: [[A(52, 75, 25, -40, -320)]],
    },
  },
  {
    id: 'd', upper: 'D', lower: 'd', name: 'D',
    nameSpeech: { text: 'D', spell: true, sapi: ['d', 'iy'] },
    sounds: ['d'], position: 'start',
    examples: ['dolphin', 'dog', 'duck'],
    animal: 'dolphin', confusable: ['b', 'p', 'q'],
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(24, 10, 40, 10), A(40, 55, 45, -90, 90), L(40, 100, 24, 100)]],
      lower: [[ROUND], [L(75, 10, 75, 100)]],
    },
  },
  {
    id: 'e', upper: 'E', lower: 'e', name: 'E',
    nameSpeech: { text: 'E', spell: true, sapi: ['iy'] },
    sounds: ['e'], position: 'start',
    examples: ['elephant', 'egg'],
    animal: 'elephant', confusable: ['a', 'i'],
    note: 'E can also say its name, like in me, but first we learn /e/ as in egg.',
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(24, 10, 78, 10)], [L(24, 55, 70, 55)], [L(24, 100, 78, 100)]],
      lower: [[L(27, 75, 75, 75), A(51, 75, 24, 0, -320)]],
    },
  },
  {
    id: 'f', upper: 'F', lower: 'f', name: 'F',
    nameSpeech: { text: 'F', spell: true, sapi: ['eh', 'f'] },
    sounds: ['f'], position: 'start',
    examples: ['frog', 'fish', 'fan'],
    animal: 'frog', confusable: ['t', 'v'],
    trace: {
      upper: [[L(26, 10, 26, 100)], [L(26, 10, 78, 10)], [L(26, 55, 70, 55)]],
      lower: [[A(57, 26, 16, -20, -180), L(41, 26, 41, 100)], [L(24, 52, 64, 52)]],
    },
  },
  {
    id: 'g', upper: 'G', lower: 'g', name: 'G',
    nameSpeech: { text: 'G', spell: true, sapi: ['jh', 'iy'] },
    sounds: ['g', 'j'], position: 'start',
    examples: ['gorilla', 'goat', 'guitar'],
    otherExamples: [{ sound: 'j', words: ['giraffe'] }],
    animal: 'gorilla', confusable: ['q', 'c', 'j'],
    note: 'G usually says /g/ like in goat. Sometimes it says /j/, like in giraffe.',
    trace: {
      upper: [[A(55, 55, 42, -45, -360), L(97, 55, 62, 55)]],
      lower: [[ROUND], [L(75, 50, 75, 118), A(55, 118, 20, 0, 160)]],
    },
  },
  {
    id: 'h', upper: 'H', lower: 'h', name: 'H',
    nameSpeech: { text: 'H', spell: true, sapi: ['ey', 'ch'] },
    sounds: ['h'], position: 'start',
    examples: ['hippo', 'hat', 'house'],
    animal: 'hippo', confusable: ['n'],
    trace: {
      upper: [[L(22, 10, 22, 100)], [L(78, 10, 78, 100)], [L(22, 55, 78, 55)]],
      lower: [[L(25, 10, 25, 100)], [A(50, 74, 25, 180, 360), L(75, 74, 75, 100)]],
    },
  },
  {
    id: 'i', upper: 'I', lower: 'i', name: 'I',
    nameSpeech: { text: 'I', spell: true, sapi: ['ay'] },
    sounds: ['i'], position: 'start',
    examples: ['iguana', 'igloo'],
    animal: 'iguana', confusable: ['l', 'j', 'e'],
    note: 'I can also say its name, like in ice, but first we learn /i/ as in igloo.',
    trace: {
      upper: [[L(50, 10, 50, 100)]],
      lower: [[L(50, 50, 50, 100)], [D(50, 30)]],
    },
  },
  {
    id: 'j', upper: 'J', lower: 'j', name: 'J',
    nameSpeech: { text: 'J', spell: true, sapi: ['jh', 'ey'] },
    sounds: ['j'], position: 'start',
    examples: ['jellyfish', 'jam', 'jug'],
    animal: 'jellyfish', confusable: ['g', 'i'],
    trace: {
      upper: [[L(66, 10, 66, 74), A(43, 74, 23, 0, 170)]],
      lower: [[L(56, 50, 56, 118), A(39, 118, 17, 0, 170)], [D(56, 30)]],
    },
  },
  {
    id: 'k', upper: 'K', lower: 'k', name: 'K',
    nameSpeech: { text: 'K', spell: true, sapi: ['k', 'ey'] },
    sounds: ['k'], position: 'start',
    examples: ['kiwi', 'kite', 'key'],
    animal: 'kiwi', confusable: ['c', 'x'],
    note: 'K and C can make the same /k/ sound.',
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(78, 10, 24, 62)], [L(42, 46, 80, 100)]],
      lower: [[L(26, 10, 26, 100)], [L(70, 50, 26, 80)], [L(42, 70, 72, 100)]],
    },
  },
  {
    id: 'l', upper: 'L', lower: 'l', name: 'L',
    nameSpeech: { text: 'L', spell: true, sapi: ['eh', 'l'] },
    sounds: ['l'], position: 'start',
    examples: ['lion', 'leaf', 'lemon'],
    animal: 'lion', confusable: ['i', 't'],
    trace: {
      upper: [[L(26, 10, 26, 100), L(26, 100, 78, 100)]],
      lower: [[L(50, 10, 50, 100)]],
    },
  },
  {
    id: 'm', upper: 'M', lower: 'm', name: 'M',
    nameSpeech: { text: 'M', spell: true, sapi: ['eh', 'm'] },
    sounds: ['m'], position: 'start',
    examples: ['monkey', 'moon', 'map'],
    animal: 'monkey', confusable: ['n', 'w'],
    trace: {
      upper: [[L(14, 100, 14, 10), L(14, 10, 50, 68), L(50, 68, 86, 10), L(86, 10, 86, 100)]],
      lower: [[L(18, 50, 18, 100)], [A(34, 68, 16, 180, 360), L(50, 68, 50, 100)], [A(66, 68, 16, 180, 360), L(82, 68, 82, 100)]],
    },
  },
  {
    id: 'n', upper: 'N', lower: 'n', name: 'N',
    nameSpeech: { text: 'N', spell: true, sapi: ['eh', 'n'] },
    sounds: ['n'], position: 'start',
    examples: ['narwhal', 'nest', 'nut'],
    animal: 'narwhal', confusable: ['m', 'h', 'u'],
    trace: {
      upper: [[L(20, 100, 20, 10), L(20, 10, 80, 100), L(80, 100, 80, 10)]],
      lower: [[L(25, 50, 25, 100)], [A(50, 74, 25, 180, 360), L(75, 74, 75, 100)]],
    },
  },
  {
    id: 'o', upper: 'O', lower: 'o', name: 'O',
    nameSpeech: { text: 'O', spell: true, sapi: ['ow'] },
    sounds: ['o'], position: 'start',
    examples: ['octopus', 'otter', 'ostrich'],
    animal: 'octopus', confusable: ['a', 'c', 'u'],
    note: 'O can also say its name, like in go, but first we learn /o/ as in octopus.',
    trace: {
      upper: [[A(50, 55, 42, -90, -450)]],
      lower: [[A(50, 75, 25, -90, -450)]],
    },
  },
  {
    id: 'p', upper: 'P', lower: 'p', name: 'P',
    nameSpeech: { text: 'P', spell: true, sapi: ['p', 'iy'] },
    sounds: ['p'], position: 'start',
    examples: ['penguin', 'pig', 'pan'],
    animal: 'penguin', confusable: ['q', 'b', 'd'],
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(24, 10, 52, 10), A(52, 32.5, 22.5, -90, 90), L(52, 55, 24, 55)]],
      lower: [[L(25, 50, 25, 135)], [A(50, 75, 25, 180, 540)]],
    },
  },
  {
    id: 'q', upper: 'Q', lower: 'q', name: 'Q',
    nameSpeech: { text: 'Q', spell: true, sapi: ['k', 'y', 'uw'] },
    sounds: ['kw'], position: 'start',
    examples: ['quokka', 'queen', 'quilt'],
    animal: 'quokka', confusable: ['p', 'g', 'o'],
    note: 'Q nearly always has a friend: u. Together, qu says /kw/ like in queen.',
    trace: {
      upper: [[A(50, 55, 42, -90, -450)], [L(60, 76, 88, 104)]],
      lower: [[ROUND], [L(75, 50, 75, 135)]],
    },
  },
  {
    id: 'r', upper: 'R', lower: 'r', name: 'R',
    nameSpeech: { text: 'R', spell: true, sapi: ['aa', 'r'] },
    sounds: ['r'], position: 'start',
    examples: ['rabbit', 'ring', 'rocket'],
    animal: 'rabbit', confusable: ['n'],
    trace: {
      upper: [[L(24, 10, 24, 100)], [L(24, 10, 52, 10), A(52, 32.5, 22.5, -90, 90), L(52, 55, 24, 55)], [L(44, 55, 80, 100)]],
      lower: [[L(32, 50, 32, 100)], [A(52, 72, 20, 180, 310)]],
    },
  },
  {
    id: 's', upper: 'S', lower: 's', name: 'S',
    nameSpeech: { text: 'S', spell: true, sapi: ['eh', 's'] },
    sounds: ['s'], position: 'start',
    examples: ['seal', 'sun', 'sock'],
    animal: 'seal', confusable: ['z', 'c'],
    trace: {
      upper: [[A(50, 32, 22, -30, -270), A(50, 77, 23, -90, 150)]],
      lower: [[A(50, 62.5, 12.5, -30, -270), A(50, 87.5, 12.5, -90, 150)]],
    },
  },
  {
    id: 't', upper: 'T', lower: 't', name: 'T',
    nameSpeech: { text: 'T', spell: true, sapi: ['t', 'iy'] },
    sounds: ['t'], position: 'start',
    examples: ['tiger', 'tent', 'tap'],
    animal: 'tiger', confusable: ['f', 'l'],
    trace: {
      upper: [[L(50, 10, 50, 100)], [L(16, 10, 84, 10)]],
      lower: [[L(45, 22, 45, 88), A(58, 88, 13, 180, 70)], [L(28, 50, 66, 50)]],
    },
  },
  {
    id: 'u', upper: 'U', lower: 'u', name: 'U',
    nameSpeech: { text: 'U', spell: true, sapi: ['y', 'uw'] },
    sounds: ['u'], position: 'start',
    examples: ['umbrellabird', 'umbrella'],
    animal: 'umbrellabird', confusable: ['n', 'v', 'o'],
    note: 'U can also say its name, like in unicorn, but first we learn /u/ as in umbrella.',
    trace: {
      upper: [[L(20, 10, 20, 66), A(50, 66, 30, 180, 0), L(80, 66, 80, 10)]],
      lower: [[L(25, 50, 25, 75), A(50, 75, 25, 180, 0), L(75, 75, 75, 50)], [L(75, 50, 75, 100)]],
    },
  },
  {
    id: 'v', upper: 'V', lower: 'v', name: 'V',
    nameSpeech: { text: 'V', spell: true, sapi: ['v', 'iy'] },
    sounds: ['v'], position: 'start',
    examples: ['vulture', 'van', 'volcano'],
    animal: 'vulture', confusable: ['u', 'w', 'f'],
    trace: {
      upper: [[L(14, 10, 50, 100), L(50, 100, 86, 10)]],
      lower: [[L(22, 50, 50, 100), L(50, 100, 78, 50)]],
    },
  },
  {
    id: 'w', upper: 'W', lower: 'w', name: 'W',
    nameSpeech: { text: 'W', spell: true, sapi: ['d', 'ah', 'b', 'ax', 'l', 'y', 'uw'] },
    sounds: ['w'], position: 'start',
    examples: ['wolf', 'web', 'worm'],
    animal: 'wolf', confusable: ['m', 'v', 'y'],
    note: 'The name of W is "double-u", but its sound is /w/, like in web.',
    trace: {
      upper: [[L(6, 10, 27, 100), L(27, 100, 50, 34), L(50, 34, 73, 100), L(73, 100, 94, 10)]],
      lower: [[L(10, 50, 30, 100), L(30, 100, 50, 60), L(50, 60, 70, 100), L(70, 100, 90, 50)]],
    },
  },
  {
    id: 'x', upper: 'X', lower: 'x', name: 'X',
    nameSpeech: { text: 'X', spell: true, sapi: ['eh', 'k', 's'] },
    sounds: ['ks'], position: 'end',
    examples: ['fox', 'box'],
    animal: 'fox', confusable: ['k', 'y'],
    note: 'X likes to hide at the end of words. In fox and box it says /ks/.',
    trace: {
      upper: [[L(18, 10, 82, 100)], [L(82, 10, 18, 100)]],
      lower: [[L(25, 50, 75, 100)], [L(75, 50, 25, 100)]],
    },
  },
  {
    id: 'y', upper: 'Y', lower: 'y', name: 'Y',
    nameSpeech: { text: 'Y', spell: true, sapi: ['w', 'ay'] },
    sounds: ['y'], position: 'start',
    examples: ['yak', 'yoyo'],
    animal: 'yak', confusable: ['v', 'w', 'x'],
    note: 'The name of Y sounds like "why", but at the start of a word its sound is /y/, like in yak.',
    trace: {
      upper: [[L(15, 10, 50, 55)], [L(85, 10, 50, 55), L(50, 55, 50, 100)]],
      lower: [[L(24, 50, 50, 100)], [L(76, 50, 36, 135)]],
    },
  },
  {
    id: 'z', upper: 'Z', lower: 'z', name: 'Zed',
    nameSpeech: { text: 'zed', spell: false, sapi: ['z', 'eh', 'd'] },
    sounds: ['z'], position: 'start',
    examples: ['zebra', 'zip'],
    animal: 'zebra', confusable: ['s', 'n'],
    trace: {
      upper: [[L(18, 10, 82, 10), L(82, 10, 18, 100), L(18, 100, 82, 100)]],
      lower: [[L(26, 50, 74, 50), L(74, 50, 26, 100), L(26, 100, 74, 100)]],
    },
  },
];

export const LETTER_BY_ID: Record<string, LetterDef> = Object.fromEntries(LETTERS.map((l) => [l.id, l]));
export const LETTER_IDS = LETTERS.map((l) => l.id);

export function letter(id: string): LetterDef {
  const l = LETTER_BY_ID[id];
  if (!l) throw new Error(`Unknown letter "${id}"`);
  return l;
}
