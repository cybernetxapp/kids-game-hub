import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { line, type SafariAudio, type SayPart } from '../audio/voice';
import { letter as getLetter, LETTER_BY_ID } from '../data/letters';
import { PHONEME_BY_ID } from '../data/phonemes';
import { WORD_BY_ID, word as getWord } from '../data/words';
import { ANIMAL_BY_LETTER } from '../data/animals';
import { AnimalArt } from '../art/animals';
import { Picture } from '../art/pictures';
import type { Choice, Question } from '../engine/questions';
import type { Difficulty } from '../engine/types';
import { CARD_COLOURS, Icon, Replay, RoundButton, Sparkles, useAlive } from './kit';

/**
 * The letter activities. Every one follows the same gentle pattern:
 *  - The instruction is spoken on arrival and can be replayed at any time.
 *  - A wrong tap gets a soft sound and a spoken hint, never a buzzer or a lost reward.
 *  - The second wrong tap also makes one more wrong choice step aside. Once no wrong choice is left
 *    (or after the third miss), the answer is shown and the child taps it.
 *  - Finishing always succeeds. `onDone(firstTry)` reports whether help was needed.
 */

export interface ActivityProps<T extends Question['type']> {
  q: Extract<Question, { type: T }>;
  audio: SafariAudio;
  difficulty: Difficulty;
  onDone: (firstTry: boolean) => void;
  onWrong?: (chosenId: string) => void;
}

const PRAISE = ['praise-1', 'praise-2', 'praise-3', 'praise-4', 'praise-5', 'praise-6'] as const;
export const praiseLine = () => line(PRAISE[Math.floor(Math.random() * PRAISE.length)]);

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** The sound clip for a grapheme or letter's main sound. */
export const soundClip = (phonemeId: string) => `snd-${phonemeId}`;
/** A word that demonstrates a sound, for hints: the letter's first example, or the phoneme's keyword. */
function exampleFor(letterId: string | null, phonemeId: string): string | null {
  if (letterId && LETTER_BY_ID[letterId]) return LETTER_BY_ID[letterId].examples[0];
  const kw = PHONEME_BY_ID[phonemeId]?.keyword;
  return kw && WORD_BY_ID[kw] ? kw : null;
}

/** How much help to give after these misses: which choices step aside, and whether to show the answer. */
function helpFor(choices: Choice[], wrong: string[], difficulty: Difficulty): { removed: string[]; revealed: boolean } {
  if (!wrong.length) return { removed: [], revealed: false };
  const left = choices.filter((c) => !c.correct && !wrong.includes(c.id)).map((c) => c.id);
  const removed = wrong.length >= 2 ? left.slice(0, 1) : [];
  return { removed, revealed: wrong.length >= (difficulty === 'beginner' ? 2 : 3) || left.length === removed.length };
}

export function useChoiceFlow(opts: {
  choices: Choice[];
  audio: SafariAudio;
  difficulty: Difficulty;
  prompt: SayPart[];
  hint: SayPart[];
  onDone: (firstTry: boolean) => void;
  onWrong?: (id: string) => void;
  /** Spoken after the prompt on arrival (e.g. naming the pictures). */
  afterPrompt?: SayPart[];
  /** Extra parts said when the right answer is tapped (before the praise). */
  onCorrectSay?: SayPart[];
  /** Speak the prompt on arrival (default true). */
  autoPrompt?: boolean;
}) {
  const { choices, audio, difficulty } = opts;
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState<string | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const done = useRef(false);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const alive = useAlive();

  useEffect(() => {
    if (optsRef.current.autoPrompt !== false) void audio.say([...optsRef.current.prompt, ...(optsRef.current.afterPrompt ?? [])]);
    return () => audio.stopVoice();
  }, [audio]);

  const { removed, revealed } = useMemo(() => helpFor(choices, wrong, difficulty), [choices, wrong, difficulty]);

  async function pick(id: string) {
    if (solved || done.current) return;
    const c = choices.find((x) => x.id === id);
    if (!c || wrong.includes(id) || removed.includes(id)) return;
    audio.unlock();
    if (c.correct) {
      setSolved(id);
      done.current = true;
      audio.sfx('correct');
      const firstTry = wrong.length === 0;
      await audio.say([...(optsRef.current.onCorrectSay ?? []), praiseLine()]);
      await wait(audio.audible ? 250 : 900);
      if (alive.current) optsRef.current.onDone(firstTry);
      return;
    }
    audio.sfx('gentle');
    optsRef.current.onWrong?.(id);
    const next = [...wrong, id];
    setWrong(next);
    setShake(id);
    window.setTimeout(() => setShake(null), 600);
    const n = next.length;
    if (helpFor(choices, next, difficulty).revealed) void audio.say([line('try-3'), ...optsRef.current.hint]);
    else if (n === 1) void audio.say([line('try-1'), ...optsRef.current.hint]);
    else void audio.say([line('try-2'), ...optsRef.current.prompt]);
  }

  const stateOf = (c: Choice): 'solved' | 'wrong' | 'removed' | 'reveal' | 'idle' => {
    if (solved === c.id) return 'solved';
    if (wrong.includes(c.id) || removed.includes(c.id)) return wrong.includes(c.id) ? 'wrong' : 'removed';
    if (revealed && c.correct) return 'reveal';
    return 'idle';
  };

  return { pick, stateOf, shake, solved, revealed, wrongCount: wrong.length };
}

// ---- Layout pieces ------------------------------------------------------------------------------

export function Prompt({ audio, parts, children, label }: { audio: SafariAudio; parts: SayPart[]; children?: ReactNode; label: string }) {
  return (
    <div className="ls-prompt">
      <Replay audio={audio} parts={parts} />
      <p className="ls-prompt__text">{label}</p>
      {children}
    </div>
  );
}

function LetterCard({ text, colour, state, shake, onPick, label, big }: { text: string; colour: string; state: string; shake: boolean; onPick: () => void; label: string; big?: boolean }) {
  return (
    <button
      type="button"
      className={`ls-card ls-card--letter is-${state}${shake ? ' is-shaking' : ''}${big ? ' ls-card--big' : ''}`}
      style={{ ['--card' as string]: colour }}
      onClick={onPick}
      aria-label={label}
      disabled={state === 'wrong' || state === 'removed'}
    >
      <span className="ls-card__glyph">{text}</span>
      {state === 'solved' && <Sparkles count={10} />}
      {state === 'reveal' && <span className="ls-card__hand" aria-hidden="true"><Icon name="hand" size={40} /></span>}
    </button>
  );
}

function PictureCard({ id, state, shake, onPick, audio, speak }: { id: string; state: string; shake: boolean; onPick: () => void; audio: SafariAudio; speak: boolean }) {
  const w = getWord(id);
  return (
    <div className={`ls-piccard is-${state}${shake ? ' is-shaking' : ''}`}>
      <button type="button" className="ls-piccard__btn" onClick={onPick} aria-label={w.text} disabled={state === 'wrong' || state === 'removed'}>
        <Picture id={w.picture} />
        {state === 'solved' && <Sparkles count={10} />}
        {state === 'reveal' && <span className="ls-card__hand" aria-hidden="true"><Icon name="hand" size={40} /></span>}
      </button>
      {speak && (
        <button type="button" className="ls-piccard__say" aria-label={`Hear ${w.text}`} onClick={() => void audio.say([`word-${w.id}`])}>
          <Icon name="speaker" size={20} />
        </button>
      )}
    </div>
  );
}

function Grid({ children, count }: { children: ReactNode; count: number }) {
  return <div className={`ls-choices ls-choices--${count}`}>{children}</div>;
}

// ---- A: Find the letter -------------------------------------------------------------------------

export function FindLetter({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'find-letter'>) {
  const l = getLetter(q.letter);
  const prompt: SayPart[] = [line(q.letterCase === 'upper' ? 'find-big' : 'find-small'), `name-${l.id}`];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint: [`name-${l.id}`], onDone, onWrong });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={`Find the ${q.letterCase === 'upper' ? 'big' : 'small'} letter ${l.name}`} />
      <Grid count={q.choices.length}>
        {q.choices.map((c, i) => {
          const cl = getLetter(c.id);
          return (
            <LetterCard
              key={c.id}
              text={q.letterCase === 'upper' ? cl.upper : cl.lower}
              colour={CARD_COLOURS[(i * 3 + cl.id.charCodeAt(0)) % CARD_COLOURS.length]}
              state={flow.stateOf(c)}
              shake={flow.shake === c.id}
              onPick={() => void flow.pick(c.id)}
              label={`Letter ${q.letterCase === 'upper' ? cl.upper : cl.lower}`}
            />
          );
        })}
      </Grid>
    </div>
  );
}

// ---- B: Upper and lower case partners -----------------------------------------------------------

export function MatchCase({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'match-case'>) {
  const l = getLetter(q.letter);
  const toSmall = q.from === 'upper';
  const prompt: SayPart[] = [line(toSmall ? 'match-to-small' : 'match-to-big'), `name-${l.id}`];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint: [`name-${l.id}`], onDone, onWrong });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={toSmall ? 'Find the small partner' : 'Find the big partner'} />
      <div className="ls-match">
        <div className={`ls-card ls-card--letter ls-card--target${flow.solved ? ' is-paired' : ''}`} style={{ ['--card' as string]: '#FFE08A' }}>
          <span className="ls-card__glyph">{toSmall ? l.upper : l.lower}</span>
        </div>
        <span className="ls-match__arrow" aria-hidden="true">
          <Icon name="next" size={36} />
        </span>
        <Grid count={q.choices.length}>
          {q.choices.map((c, i) => {
            const cl = getLetter(c.id);
            const text = toSmall ? cl.lower : cl.upper;
            return (
              <LetterCard key={c.id} text={text} colour={CARD_COLOURS[(i + 2) % CARD_COLOURS.length]} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} label={`Letter ${text}`} />
            );
          })}
        </Grid>
      </div>
    </div>
  );
}

// ---- C: Which letter makes this sound? ----------------------------------------------------------

export function SoundMatch({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'sound-match'>) {
  const snd = soundClip(q.sound);
  const example = exampleFor(q.letter, q.sound);
  const prompt: SayPart[] = [line('sound-match'), { pause: 300 }, snd, { pause: 450 }, snd];
  const hint: SayPart[] = example ? [snd, line('as-in'), `word-${example}`] : [snd];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint, onDone, onWrong, onCorrectSay: [snd] });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label="Which letter makes this sound?" />
      <button type="button" className="ls-bigsound" onClick={() => void audio.say([snd])} aria-label="Hear the sound">
        <Icon name="ear" size={54} />
        <span>Listen</span>
      </button>
      <Grid count={q.choices.length}>
        {q.choices.map((c, i) => {
          const text = LETTER_BY_ID[c.id] ? LETTER_BY_ID[c.id].lower : c.id;
          return <LetterCard key={c.id} text={text} colour={CARD_COLOURS[(i * 2 + 1) % CARD_COLOURS.length]} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} label={`Letter ${text}`} />;
        })}
      </Grid>
    </div>
  );
}

// ---- D: What sound does it start (or end) with? -------------------------------------------------

export function FirstSound({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'first-sound'>) {
  const l = getLetter(q.letter);
  const w = getWord(q.word);
  const snd = soundClip(l.sounds[0]);
  const end = q.position === 'end';
  const prompt: SayPart[] = [line('what-start-a'), `word-${w.id}`, line(end ? 'what-end-b' : 'what-start-b')];
  const hint: SayPart[] = [`word-${w.id}`, { pause: 350 }, snd];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint, onDone, onWrong, onCorrectSay: [snd, `word-${w.id}`] });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={`What sound does ${w.text} ${end ? 'end' : 'start'} with?`} />
      <div className="ls-feature">
        <button type="button" className="ls-feature__pic" onClick={() => void audio.say([`word-${w.id}`])} aria-label={`Hear ${w.text}`}>
          <Picture id={w.picture} />
        </button>
        <div className={`ls-feature__word${flow.solved ? ' is-solved' : ''}`} aria-hidden="true">
          {flow.solved ? (
            end ? (
              <>{w.text.slice(0, -1)}<b>{w.text.slice(-1)}</b></>
            ) : (
              <><b>{w.text[0]}</b>{w.text.slice(1)}</>
            )
          ) : null}
        </div>
      </div>
      <Grid count={q.choices.length}>
        {q.choices.map((c, i) => {
          const cl = getLetter(c.id);
          return <LetterCard key={c.id} text={cl.lower} colour={CARD_COLOURS[(i * 3 + 2) % CARD_COLOURS.length]} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} label={`Letter ${cl.lower}`} />;
        })}
      </Grid>
    </div>
  );
}

// ---- F: Find something that starts with... -----------------------------------------------------

export function FindObject({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'find-object'>) {
  const l = getLetter(q.letter);
  const snd = soundClip(q.sound);
  const end = q.position === 'end';
  const prompt: SayPart[] = [line(end ? 'find-object-end' : 'find-object-start'), { pause: 200 }, snd, { pause: 400 }, snd];
  const animal = ANIMAL_BY_LETTER[l.id];
  const hint: SayPart[] = [snd, line('as-in'), `word-${animal?.id ?? l.examples[0]}`];
  // On Beginner the game names every picture, so not knowing a word never blocks a child.
  const naming: SayPart[] = difficulty === 'beginner' ? q.choices.flatMap((c) => [{ pause: 350 }, `word-${c.id}`]) : [];
  const answer = q.choices.find((c) => c.correct)!;
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint, onDone, onWrong, afterPrompt: naming, onCorrectSay: [`word-${answer.id}`] });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={`Find something that ${end ? 'ends' : 'starts'} with ${l.lower}`}>
        <span className="ls-prompt__chip">{end ? `…${l.lower}` : `${l.lower}…`}</span>
      </Prompt>
      <div className={`ls-choices ls-choices--pics ls-choices--${q.choices.length}`}>
        {q.choices.map((c) => (
          <PictureCard key={c.id} id={c.id} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} audio={audio} speak />
        ))}
      </div>
    </div>
  );
}

// ---- Rhyme --------------------------------------------------------------------------------------

export function Rhyme({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'rhyme'>) {
  const w = getWord(q.word);
  const prompt: SayPart[] = [line('rhyme'), `word-${w.id}`];
  const naming: SayPart[] = q.choices.flatMap((c) => [{ pause: 400 }, `word-${c.id}`]);
  const answer = q.choices.find((c) => c.correct)!;
  const hint: SayPart[] = [`word-${w.id}`, { pause: 300 }, `word-${answer.id}`];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint, onDone, onWrong, afterPrompt: naming, onCorrectSay: [`word-${w.id}`, `word-${answer.id}`] });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={`Which one rhymes with ${w.text}?`} />
      <div className="ls-feature ls-feature--small">
        <button type="button" className="ls-feature__pic" onClick={() => void audio.say([`word-${w.id}`])} aria-label={`Hear ${w.text}`}>
          <Picture id={w.picture} />
        </button>
        <div className="ls-feature__word">{w.text}</div>
      </div>
      <div className={`ls-choices ls-choices--pics ls-choices--${q.choices.length}`}>
        {q.choices.map((c) => (
          <PictureCard key={c.id} id={c.id} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} audio={audio} speak />
        ))}
      </div>
    </div>
  );
}

// ---- Middle sound -------------------------------------------------------------------------------

export function MiddleSound({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'middle-sound'>) {
  const w = getWord(q.word);
  const parts = w.parts!;
  const vowelSound = parts[1][1];
  const prompt: SayPart[] = [line('middle'), `word-${w.id}`];
  const hint: SayPart[] = [soundClip(parts[0][1]), { pause: 250 }, soundClip(vowelSound), { pause: 250 }, soundClip(parts[2][1])];
  const flow = useChoiceFlow({ choices: q.choices, audio, difficulty, prompt, hint, onDone, onWrong, onCorrectSay: [soundClip(vowelSound), `word-${w.id}`] });
  return (
    <div className="ls-act">
      <Prompt audio={audio} parts={prompt} label={`What sound is in the middle of ${w.text}?`} />
      <div className="ls-feature ls-feature--small">
        <button type="button" className="ls-feature__pic" onClick={() => void audio.say([`word-${w.id}`])} aria-label={`Hear ${w.text}`}>
          <Picture id={w.picture} />
        </button>
        <div className="ls-slots" aria-hidden="true">
          <span className="ls-slot is-filled">{parts[0][0]}</span>
          <span className={`ls-slot${flow.solved ? ' is-filled is-new' : ' is-empty'}`}>{flow.solved ? parts[1][0] : '?'}</span>
          <span className="ls-slot is-filled">{parts[2][0]}</span>
        </div>
      </div>
      <Grid count={q.choices.length}>
        {q.choices.map((c, i) => (
          <LetterCard key={c.id} text={c.id} colour={CARD_COLOURS[(i + 4) % CARD_COLOURS.length]} state={flow.stateOf(c)} shake={flow.shake === c.id} onPick={() => void flow.pick(c.id)} label={`Letter ${c.id}`} />
        ))}
      </Grid>
    </div>
  );
}

// ---- Meet the letter ----------------------------------------------------------------------------

/** What the guide says when meeting a letter: its name, its sound (never confused) and a word. */
export function meetParts(letterId: string): SayPart[] {
  const l = getLetter(letterId);
  const main = soundClip(l.sounds[0]);
  const animal = ANIMAL_BY_LETTER[l.id];
  const parts: SayPart[] = [line('this-is'), `name-${l.id}`, { pause: 500 }];
  // When a letter's name sounds nothing like its sound, say so plainly.
  if (l.id === 'w' || l.id === 'y' || l.id === 'h') parts.push(line('name-not-sound'));
  else if (l.id === 'q') parts.push(line('q-friend'));
  else if (l.id === 'x') parts.push(line('x-end'), { pause: 300 }, line('it-says'));
  else parts.push(line('it-says'));
  parts.push({ pause: 250 }, main, { pause: 450 }, main, { pause: 400 });
  parts.push(line(l.position === 'end' ? 'like-end' : 'like-start'), `word-${animal?.id ?? l.examples[0]}`);
  if ('aeiou'.includes(l.id)) parts.push({ pause: 400 }, line('vowel-name'));
  for (const other of l.otherExamples ?? []) {
    parts.push({ pause: 500 }, line('also-says'), { pause: 200 }, soundClip(other.sound), { pause: 300 }, line('as-in'), `word-${other.words[0]}`);
  }
  return parts;
}

export function MeetLetter({ q, audio, onDone }: ActivityProps<'meet'>) {
  const l = getLetter(q.letter);
  const animal = ANIMAL_BY_LETTER[l.id];
  const main = soundClip(l.sounds[0]);
  const [ready, setReady] = useState(false);
  const parts = useMemo(() => meetParts(l.id), [l.id]);

  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => alive && setReady(true), audio.audible ? 9000 : 1200);
    void audio.say(parts).then(() => alive && setReady(true));
    return () => {
      alive = false;
      window.clearTimeout(t);
      audio.stopVoice();
    };
  }, [audio, parts]);

  return (
    <div className="ls-act ls-meet">
      <div className="ls-meet__letters">
        <button type="button" className="ls-meet__glyph ls-meet__glyph--upper" onClick={() => void audio.say([`name-${l.id}`])} aria-label={`Big ${l.upper}. Hear its name`}>
          {l.upper}
        </button>
        <button type="button" className="ls-meet__glyph ls-meet__glyph--lower" onClick={() => void audio.say([`name-${l.id}`])} aria-label={`Small ${l.lower}. Hear its name`}>
          {l.lower}
        </button>
      </div>
      <div className="ls-meet__row">
        <button type="button" className="ls-pill ls-pill--name" onClick={() => void audio.say([`name-${l.id}`])}>
          <Icon name="speaker" size={24} /> Name
        </button>
        <button type="button" className="ls-pill ls-pill--sound" onClick={() => void audio.say([main, { pause: 350 }, main])}>
          <Icon name="ear" size={24} /> Sound
        </button>
        {animal && (
          <button type="button" className="ls-pill ls-pill--word" onClick={() => void audio.say([main, { pause: 300 }, `word-${l.position === 'end' ? l.examples[0] : animal.id}`])}>
            <span className="ls-pill__mini" aria-hidden="true">
              <Picture id={l.position === 'end' ? l.examples[1] ?? l.examples[0] : l.examples[1] ?? l.examples[0]} />
            </span>
            {l.position === 'end' ? `…${l.lower}` : `${l.lower}…`}
          </button>
        )}
      </div>
      {l.note && <p className="ls-meet__note">{l.note}</p>}
      <div className="ls-meet__peek" aria-hidden="true">
        {animal && <AnimalArt id={animal.id} silhouette behaviour="look" />}
      </div>
      <RoundButton icon="next" label="Next" tone="green" size="lg" onClick={() => onDone(true)} pulse={ready} />
    </div>
  );
}
