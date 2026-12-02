/**
 * Phonemes: the speech sounds Letter Safari teaches.
 *
 * Letter NAMES live in letters.ts. This file is only about SOUNDS, which are taught as pure,
 * clipped sounds with no added vowel ("mmm", not "muh"; a crisp "t", not "tuh").
 *
 * Every sound's audio clip is cut out of a real spoken word by tools/generate-audio.mjs:
 * the speech engine reports exactly which phonemes it said and when, so the generator keeps
 * only the target phoneme (plus a few milliseconds of the next vowel for the quiet voiced stops,
 * so they can be heard at all). Continuous sounds are gently stretched so a child can hear them.
 */

export type PhonemeKind =
  /** Can be held: mmm, sss, fff, vowels. */
  | 'continuous'
  /** Short and clipped: p, t, k, b, d, g. Never "puh", "tuh"... */
  | 'stop'
  /** Glides and affricates: w, y, j, ch. Said briefly. */
  | 'brief';

export interface PhonemeDef {
  id: string;
  /** How the sound is written between slashes for grown-ups, e.g. "/æ/". */
  ipa: string;
  /** Child-facing label used in the UI, e.g. "a" (as in ant). */
  label: string;
  kind: PhonemeKind;
  /** A word that starts with (or clearly contains) the sound, used in hints: "/m/ as in moon". */
  keyword: string;
  /**
   * Where the clip is cut from. `word` is spoken by the speech engine and `take` lists the
   * phoneme positions to keep (0 = first phoneme). `sapi` is what the engine must report at
   * those positions, so a wrong cut can never ship silently.
   */
  source: { word: string; take: number[]; sapi: string[] };
  /** Speech-engine phonemes (SAPI US set) that count as this sound when auditing words. */
  matches: string[];
  /** Digraphs and long vowels are planned for later stages; they have data but no activities yet. */
  future?: boolean;
}

const P = (d: PhonemeDef) => d;

export const PHONEMES: PhonemeDef[] = [
  // ---- Short vowels -----------------------------------------------------------------------
  P({ id: 'a', ipa: '/æ/', label: 'a', kind: 'continuous', keyword: 'ant', source: { word: 'cat', take: [1], sapi: ['ae'] }, matches: ['ae'] }),
  P({ id: 'e', ipa: '/e/', label: 'e', kind: 'continuous', keyword: 'egg', source: { word: 'pet', take: [1], sapi: ['eh'] }, matches: ['eh'] }),
  P({ id: 'i', ipa: '/ɪ/', label: 'i', kind: 'continuous', keyword: 'insect', source: { word: 'tip', take: [1], sapi: ['ih'] }, matches: ['ih'] }),
  // The speech engine is American, which has no separate /ɒ/; its "aa"/"ao" is the closest vowel.
  P({ id: 'o', ipa: '/ɒ/', label: 'o', kind: 'continuous', keyword: 'octopus', source: { word: 'hot', take: [1], sapi: ['aa'] }, matches: ['aa', 'ao'] }),
  P({ id: 'u', ipa: '/ʌ/', label: 'u', kind: 'continuous', keyword: 'umbrella', source: { word: 'cup', take: [1], sapi: ['ah'] }, matches: ['ah'] }),

  // ---- Continuous consonants (can be held: no vowel needed) --------------------------------
  P({ id: 's', ipa: '/s/', label: 's', kind: 'continuous', keyword: 'sun', source: { word: 'sun', take: [0], sapi: ['s'] }, matches: ['s'] }),
  P({ id: 'm', ipa: '/m/', label: 'm', kind: 'continuous', keyword: 'moon', source: { word: 'moon', take: [0], sapi: ['m'] }, matches: ['m'] }),
  P({ id: 'n', ipa: '/n/', label: 'n', kind: 'continuous', keyword: 'nest', source: { word: 'nut', take: [0], sapi: ['n'] }, matches: ['n'] }),
  P({ id: 'f', ipa: '/f/', label: 'f', kind: 'continuous', keyword: 'fish', source: { word: 'fan', take: [0], sapi: ['f'] }, matches: ['f'] }),
  P({ id: 'v', ipa: '/v/', label: 'v', kind: 'continuous', keyword: 'van', source: { word: 'van', take: [0], sapi: ['v'] }, matches: ['v'] }),
  P({ id: 'z', ipa: '/z/', label: 'z', kind: 'continuous', keyword: 'zip', source: { word: 'zoo', take: [0], sapi: ['z'] }, matches: ['z'] }),
  P({ id: 'l', ipa: '/l/', label: 'l', kind: 'continuous', keyword: 'leaf', source: { word: 'leg', take: [0], sapi: ['l'] }, matches: ['l'] }),
  P({ id: 'r', ipa: '/r/', label: 'r', kind: 'continuous', keyword: 'rabbit', source: { word: 'red', take: [0], sapi: ['r'] }, matches: ['r'] }),
  P({ id: 'h', ipa: '/h/', label: 'h', kind: 'continuous', keyword: 'hat', source: { word: 'hat', take: [0], sapi: ['h'] }, matches: ['h'] }),

  // ---- Stops: short and clipped ------------------------------------------------------------
  P({ id: 'p', ipa: '/p/', label: 'p', kind: 'stop', keyword: 'pig', source: { word: 'pot', take: [0], sapi: ['p'] }, matches: ['p'] }),
  P({ id: 't', ipa: '/t/', label: 't', kind: 'stop', keyword: 'tent', source: { word: 'top', take: [0], sapi: ['t'] }, matches: ['t'] }),
  P({ id: 'k', ipa: '/k/', label: 'c', kind: 'stop', keyword: 'cat', source: { word: 'kit', take: [0], sapi: ['k'] }, matches: ['k'] }),
  P({ id: 'b', ipa: '/b/', label: 'b', kind: 'stop', keyword: 'ball', source: { word: 'bat', take: [0], sapi: ['b'] }, matches: ['b'] }),
  P({ id: 'd', ipa: '/d/', label: 'd', kind: 'stop', keyword: 'dog', source: { word: 'dig', take: [0], sapi: ['d'] }, matches: ['d'] }),
  P({ id: 'g', ipa: '/g/', label: 'g', kind: 'stop', keyword: 'goat', source: { word: 'gap', take: [0], sapi: ['g'] }, matches: ['g'] }),

  // ---- Brief sounds -------------------------------------------------------------------------
  P({ id: 'j', ipa: '/dʒ/', label: 'j', kind: 'brief', keyword: 'jam', source: { word: 'jam', take: [0], sapi: ['jh'] }, matches: ['jh'] }),
  P({ id: 'w', ipa: '/w/', label: 'w', kind: 'brief', keyword: 'web', source: { word: 'wit', take: [0], sapi: ['w'] }, matches: ['w'] }),
  P({ id: 'y', ipa: '/j/', label: 'y', kind: 'brief', keyword: 'yak', source: { word: 'yes', take: [0], sapi: ['y'] }, matches: ['y'] }),
  P({ id: 'ks', ipa: '/ks/', label: 'x', kind: 'continuous', keyword: 'box', source: { word: 'box', take: [2, 3], sapi: ['k', 's'] }, matches: ['k'] }),
  P({ id: 'kw', ipa: '/kw/', label: 'qu', kind: 'brief', keyword: 'queen', source: { word: 'quick', take: [0, 1], sapi: ['k', 'w'] }, matches: ['k'] }),

  // ---- Two letters, one sound (stage 6) -------------------------------------------------------
  P({ id: 'sh', ipa: '/ʃ/', label: 'sh', kind: 'continuous', keyword: 'ship', source: { word: 'shop', take: [0], sapi: ['sh'] }, matches: ['sh'] }),
  P({ id: 'ch', ipa: '/tʃ/', label: 'ch', kind: 'brief', keyword: 'chip', source: { word: 'chop', take: [0], sapi: ['ch'] }, matches: ['ch'] }),
  P({ id: 'th', ipa: '/θ/', label: 'th', kind: 'continuous', keyword: 'thumb', source: { word: 'thin', take: [0], sapi: ['th'] }, matches: ['th'] }),
  P({ id: 'ng', ipa: '/ŋ/', label: 'ng', kind: 'continuous', keyword: 'ring', source: { word: 'sing', take: [2], sapi: ['ng'] }, matches: ['ng'] }),

  // ---- Planned for a later release (data only) --------------------------------------------
  P({ id: 'oo', ipa: '/uː/', label: 'oo', kind: 'continuous', keyword: 'moon', source: { word: 'boot', take: [1], sapi: ['uw'] }, matches: ['uw'], future: true }),
  P({ id: 'ee', ipa: '/iː/', label: 'ee', kind: 'continuous', keyword: 'bee', source: { word: 'seat', take: [1], sapi: ['iy'] }, matches: ['iy'], future: true }),
  P({ id: 'ai', ipa: '/eɪ/', label: 'ai', kind: 'continuous', keyword: 'rain', source: { word: 'gate', take: [1], sapi: ['ey'] }, matches: ['ey'], future: true }),
];

export const PHONEME_BY_ID: Record<string, PhonemeDef> = Object.fromEntries(PHONEMES.map((p) => [p.id, p]));

export function phoneme(id: string): PhonemeDef {
  const p = PHONEME_BY_ID[id];
  if (!p) throw new Error(`Unknown phoneme "${id}"`);
  return p;
}
