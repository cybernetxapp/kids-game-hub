/**
 * Words: every word the game says or shows, with its picture.
 *
 * `starts` is the word's first SOUND (a phoneme id), not its first letter: "giraffe" starts with
 * the letter g but the sound /j/. Activities only ever ask "what does X start with?" using a
 * word whose first sound really is the letter's main sound; the audio generator double-checks
 * each word against what the speech engine actually said (see audio/report.json).
 *
 * `parts` splits a word into graphemes (letters or letter teams) and the sound each makes, for
 * blending and word building. Only words with `parts` are used in phonics activities.
 */

export interface WordDef {
  id: string;
  text: string;
  /** First sound (phoneme id). */
  starts: string;
  /** Last sound, for words used in "ends with" activities. */
  ends?: string;
  /** Grapheme -> phoneme, for blending: [['c','k'], ['a','a'], ['t','t']]. */
  parts?: [string, string][];
  /** Rhyme family, e.g. "-at". Words with the same family rhyme. */
  rhyme?: string;
  /** Picture id in art/pictures (animals use their animal art). */
  picture: string;
  /** Override for the speech engine, when spelling alone could be misread. */
  say?: string;
}

const w = (id: string, starts: string, extra: Partial<WordDef> = {}): WordDef => ({
  id,
  text: extra.text ?? id,
  starts,
  picture: extra.picture ?? id,
  ...extra,
});

/** A word spelled one letter per sound (cat = c-a-t), with the sound each letter makes. */
const cvc = (id: string, sounds: string[], extra: Partial<WordDef> = {}): WordDef =>
  w(id, sounds[0], { parts: id.split('').map((g, i) => [g, sounds[i]]), ends: sounds[sounds.length - 1], ...extra });

export const WORDS: WordDef[] = [
  // ---- The 26 animals --------------------------------------------------------------------------
  w('ant', 'a', { parts: [['a', 'a'], ['n', 'n'], ['t', 't']], ends: 't' }),
  w('bear', 'b'),
  w('crocodile', 'k'),
  w('dolphin', 'd'),
  w('elephant', 'e'),
  w('frog', 'f', { rhyme: '-og' }),
  w('gorilla', 'g'),
  w('hippo', 'h'),
  w('iguana', 'i'),
  w('jellyfish', 'j'),
  w('kiwi', 'k'),
  w('lion', 'l'),
  w('monkey', 'm'),
  w('narwhal', 'n'),
  w('octopus', 'o'),
  w('penguin', 'p'),
  w('quokka', 'kw'),
  w('rabbit', 'r'),
  w('seal', 's'),
  w('tiger', 't'),
  w('umbrellabird', 'u', { text: 'umbrellabird', say: 'umbrella bird' }),
  w('vulture', 'v'),
  w('wolf', 'w'),
  cvc('fox', ['f', 'o', 'ks'], { parts: [['f', 'f'], ['o', 'o'], ['x', 'ks']] }),
  cvc('yak', ['y', 'a', 'k']),
  w('zebra', 'z'),

  // ---- Example words -----------------------------------------------------------------------
  w('apple', 'a'),
  w('anchor', 'a'),
  w('ball', 'b'),
  cvc('bus', ['b', 'u', 's']),
  cvc('cat', ['k', 'a', 't'], { rhyme: '-at' }),
  cvc('cup', ['k', 'u', 'p']),
  w('city', 's'),
  cvc('dog', ['d', 'o', 'g'], { rhyme: '-og' }),
  w('duck', 'd', { parts: [['d', 'd'], ['u', 'u'], ['ck', 'k']], ends: 'k' }),
  w('egg', 'e'),
  w('fish', 'f', { parts: [['f', 'f'], ['i', 'i'], ['sh', 'sh']], ends: 'sh' }),
  cvc('fan', ['f', 'a', 'n'], { rhyme: '-an' }),
  w('goat', 'g'),
  w('guitar', 'g'),
  w('giraffe', 'j'),
  cvc('hat', ['h', 'a', 't'], { rhyme: '-at' }),
  w('house', 'h'),
  w('igloo', 'i'),
  cvc('jam', ['j', 'a', 'm']),
  w('jug', 'j'),
  w('kite', 'k'),
  w('key', 'k'),
  w('leaf', 'l'),
  w('lemon', 'l'),
  w('moon', 'm'),
  cvc('map', ['m', 'a', 'p']),
  w('nest', 'n'),
  cvc('nut', ['n', 'u', 't']),
  w('otter', 'o'),
  w('ostrich', 'o'),
  cvc('pig', ['p', 'i', 'g']),
  cvc('pan', ['p', 'a', 'n'], { rhyme: '-an' }),
  w('queen', 'kw'),
  w('quilt', 'kw'),
  w('ring', 'r', { parts: [['r', 'r'], ['i', 'i'], ['ng', 'ng']], ends: 'ng' }),
  w('rocket', 'r'),
  cvc('sun', ['s', 'u', 'n']),
  w('sock', 's', { parts: [['s', 's'], ['o', 'o'], ['ck', 'k']], ends: 'k' }),
  w('tent', 't'),
  cvc('tap', ['t', 'a', 'p']),
  w('umbrella', 'u'),
  cvc('van', ['v', 'a', 'n'], { rhyme: '-an' }),
  w('volcano', 'v'),
  cvc('web', ['w', 'e', 'b']),
  w('worm', 'w'),
  cvc('box', ['b', 'o', 'ks'], { parts: [['b', 'b'], ['o', 'o'], ['x', 'ks']] }),
  w('yoyo', 'y', { text: 'yo-yo', say: 'yo-yo' }),
  cvc('zip', ['z', 'i', 'p']),

  // ---- Extra words for blending and rhyming ------------------------------------------------------
  cvc('pin', ['p', 'i', 'n'], { rhyme: '-in' }),
  cvc('tin', ['t', 'i', 'n'], { rhyme: '-in' }),
  cvc('mop', ['m', 'o', 'p']),
  cvc('pot', ['p', 'o', 't']),
  cvc('log', ['l', 'o', 'g'], { rhyme: '-og' }),
  cvc('bug', ['b', 'u', 'g'], { rhyme: '-ug' }),
  cvc('rug', ['r', 'u', 'g'], { rhyme: '-ug' }),
  cvc('bed', ['b', 'e', 'd']),
  cvc('hen', ['h', 'e', 'n'], { rhyme: '-en' }),
  cvc('pen', ['p', 'e', 'n'], { rhyme: '-en' }),
  cvc('net', ['n', 'e', 't']),
  cvc('leg', ['l', 'e', 'g']),
  w('ship', 'sh', { parts: [['sh', 'sh'], ['i', 'i'], ['p', 'p']], ends: 'p' }),
  w('chip', 'ch', { parts: [['ch', 'ch'], ['i', 'i'], ['p', 'p']], ends: 'p' }),
];

export const WORD_BY_ID: Record<string, WordDef> = Object.fromEntries(WORDS.map((x) => [x.id, x]));

export function word(id: string): WordDef {
  const x = WORD_BY_ID[id];
  if (!x) throw new Error(`Unknown word "${id}"`);
  return x;
}

/** The middle (vowel) sound of a three-sound word, for "middle sound" activities. */
export function middleSound(x: WordDef): string | null {
  return x.parts && x.parts.length === 3 ? x.parts[1][1] : null;
}
