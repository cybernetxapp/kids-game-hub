import { LETTERS } from '../data/letters';
import { PHONEMES } from '../data/phonemes';
import { WORDS } from '../data/words';
import { ANIMALS } from '../data/animals';

/**
 * Every spoken clip in the game, built from the content data.
 *
 * This list is the single source for BOTH the audio generator (tools/generate-audio.mjs, which
 * records each clip into audio/clips/<id>.mp3) and the game (which plays them by id).
 * Add a line here, run the generator, and the clip exists.
 *
 * Clip ids:
 *   name-<letter>      the letter's name ("bee", "zed")
 *   snd-<phoneme>      a pure letter sound, cut from a real word (never "buh")
 *   word-<word>        a word
 *   fact-<animal>-<n>  an animal fact
 *   found-<animal>     "You discovered a bear!"
 *   line-<key>         instructions and encouragement
 */

export type SpeechClip = {
  kind: 'speech';
  id: string;
  text: string;
  /** Spell the text out as letter names (used for single letters). */
  spell?: boolean;
  /** Speech rate, -10..10 (0 = engine default). */
  rate: number;
  /** What the engine must say (SAPI phones). Checked by the generator when given. */
  expect?: string[];
};

export type SoundClip = {
  kind: 'sound';
  id: string;
  phoneme: string;
};

export type Clip = SpeechClip | SoundClip;

/** Instructions and encouragement. Keys are used in code as `line-<key>`. */
export const LINES = {
  welcome: 'Hello, explorer! Let\'s go on a letter safari!',
  'choose-explorer': 'Choose your explorer!',
  map: 'Where shall we explore? Tap a place on the map.',
  'pick-mission': 'Tap a hiding place to look for an animal.',
  locked: 'Find more animals to open this place.',
  'this-is': 'This is the letter',
  'it-says': 'It makes the sound',
  'like-start': 'like at the start of',
  'like-end': 'like at the end of',
  'also-says': 'It can also make the sound',
  'as-in': 'as in',
  'vowel-name': 'Sometimes it says its name, too.',
  'q-friend': 'Q nearly always has a friend, the letter u. Together they make the sound',
  'x-end': 'X likes to hide at the end of words.',
  'name-not-sound': 'That is its name. Its sound is',
  'find-letter': 'Can you find the letter',
  'find-big': 'Can you find the big letter',
  'find-small': 'Can you find the small letter',
  'match-to-small': 'Find the small letter that goes with this big letter.',
  'match-to-big': 'Find the big letter that goes with this small letter.',
  'sound-match': 'Which letter makes this sound?',
  'what-start-a': 'What sound does',
  'what-start-b': 'start with?',
  'what-end-b': 'end with?',
  'find-object-start': 'Find something that starts with',
  'find-object-end': 'Find something that ends with',
  trace: 'Let\'s write it! Start at the green dot and follow the arrows.',
  'trace-tap-dot': 'Now tap the dot!',
  'trace-done': 'Beautiful writing!',
  'blend-intro': 'Tap each letter to hear its sound.',
  'blend-go': 'Now let\'s blend them together!',
  'blend-which': 'Which picture is it?',
  build: 'Can you build the word',
  'build-tap': 'Tap the letters in order.',
  rhyme: 'Which one rhymes with',
  middle: 'What sound is in the middle of',
  'try-1': 'Good try! Have another go.',
  'try-2': 'Listen again.',
  'try-3': 'Let\'s look together. Here it is!',
  'praise-1': 'Great job!',
  'praise-2': 'Brilliant!',
  'praise-3': 'You did it!',
  'praise-4': 'Wonderful!',
  'praise-5': 'Super listening!',
  'praise-6': 'Fantastic, explorer!',
  'mission-done': 'Mission complete!',
  'listen-bush': 'Listen! Something is hiding in the bushes...',
  'new-place': 'Hooray! A new place to explore has opened!',
  camp: 'Welcome to your safari camp! Tap a treasure, then tap where to put it.',
  'camp-new': 'You have a new treasure for your camp!',
  book: 'This is your safari animal book.',
  'book-hidden': 'This animal is still hiding. Go on a safari mission to find it!',
  letters: 'Tap a letter to learn about it.',
  review: 'Let\'s visit an old friend!',
  trail: 'Welcome to the Sound Trail! Let\'s blend sounds into words.',
  'trail-locked': 'Find six animals to open the Sound Trail.',
  'trail-done': 'You blended the words! Well done!',
  practice: 'Let\'s practise some letters!',
  'practice-done': 'Great practice!',
  'well-done-stars': 'You earned safari stars!',
  explore: 'Here is a letter. Tap the buttons to play!',
} as const;

export type LineKey = keyof typeof LINES;

function build(): Clip[] {
  const clips: Clip[] = [];
  for (const l of LETTERS) {
    clips.push({ kind: 'speech', id: `name-${l.id}`, text: l.nameSpeech.text, spell: l.nameSpeech.spell, rate: -1, expect: l.nameSpeech.sapi });
  }
  for (const p of PHONEMES) clips.push({ kind: 'sound', id: `snd-${p.id}`, phoneme: p.id });
  for (const w of WORDS) clips.push({ kind: 'speech', id: `word-${w.id}`, text: w.say ?? w.text, rate: -2 });
  for (const a of ANIMALS) {
    a.facts.forEach((f, i) => clips.push({ kind: 'speech', id: `fact-${a.id}-${i}`, text: f, rate: -1 }));
    const name = a.id === 'umbrellabird' ? 'umbrella bird' : a.name.toLowerCase();
    clips.push({ kind: 'speech', id: `found-${a.id}`, text: `You discovered ${a.article} ${name}!`, rate: -1 });
  }
  for (const [key, text] of Object.entries(LINES)) clips.push({ kind: 'speech', id: `line-${key}`, text, rate: -1 });
  return clips;
}

export const CLIPS: Clip[] = build();
