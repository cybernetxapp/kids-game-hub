import { useEffect, useRef, useState } from 'react';
import { line, type SayPart } from '../audio/voice';
import { word as getWord } from '../data/words';
import { Picture } from '../art/pictures';
import { praiseLine, Prompt, soundClip, useChoiceFlow, type ActivityProps } from './activities';
import { Icon, RoundButton, Sparkles, useAlive } from './kit';

/**
 * Sound Trail activities: blending and word building.
 *
 * Blending always uses letter SOUNDS, never letter names: /k/ - /a/ - /t/, then the sounds slide
 * closer together, then the child chooses the picture. The whole word is only spoken after
 * they answer (or as a hint), so the child does the blending themselves.
 */

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export function Blend({ q, audio, difficulty, onDone, onWrong }: ActivityProps<'blend'>) {
  const w = getWord(q.word);
  const parts = w.parts!;
  const [heard, setHeard] = useState<boolean[]>(() => parts.map(() => false));
  const [lit, setLit] = useState<number | null>(null);
  const [phase, setPhase] = useState<'tap' | 'blending' | 'choose'>('tap');
  const busy = useRef(false);
  const alive = useAlive();

  const sounds = parts.map(([, p]) => soundClip(p));
  /** Says the sounds with a gap, lighting each tile as it plays. */
  async function sayRun(gap: number) {
    const seq: SayPart[] = [];
    sounds.forEach((s, i) => {
      seq.push(s);
      if (i < sounds.length - 1) seq.push({ pause: gap });
    });
    const tileAt = (partIndex: number) => Math.floor(partIndex / 2);
    await audio.say(seq, { onPart: (i) => setLit(tileAt(i)) });
    setLit(null);
  }

  async function blendNow() {
    if (busy.current || !alive.current) return;
    busy.current = true;
    setPhase('blending');
    await audio.say([line('blend-go')]);
    // Slowly first, then closer together (and once more, joined up, on Beginner).
    for (const gap of difficulty === 'beginner' ? [500, 120, 0] : [500, 120]) {
      if (!alive.current) return;
      await sayRun(gap);
      await wait(300);
    }
    if (!alive.current) return;
    setPhase('choose');
    busy.current = false;
    void audio.say([line('blend-which')]);
  }

  useEffect(() => {
    void audio.say([line('blend-intro')]);
    return () => audio.stopVoice();
  }, [audio]);

  function tapTile(i: number) {
    audio.unlock();
    if (phase === 'blending') return;
    setLit(i);
    void audio.say([sounds[i]]).then(() => setLit((x) => (x === i ? null : x)));
    const next = heard.map((h, j) => h || j === i);
    setHeard(next);
    if (phase === 'tap' && next.every(Boolean)) window.setTimeout(() => void blendNow(), 700);
  }

  const flow = useChoiceFlow({
    choices: q.choices,
    audio,
    difficulty,
    prompt: [],
    hint: [...sounds.flatMap((s, i) => (i ? [{ pause: 150 }, s] : [s])), { pause: 300 }, `word-${w.id}`],
    onDone,
    onWrong,
    onCorrectSay: [`word-${w.id}`],
    autoPrompt: false,
  });

  return (
    <div className="ls-act ls-blend">
      <Prompt audio={audio} parts={phase === 'choose' ? [line('blend-which')] : [line('blend-intro')]} label={phase === 'choose' ? 'Which picture is it?' : 'Tap each letter to hear its sound'} />
      <div className="ls-tiles" role="group" aria-label="Letters to blend">
        {parts.map(([g], i) => (
          <button key={i} type="button" className={`ls-tile${heard[i] ? ' is-heard' : ''}${lit === i ? ' is-lit' : ''}`} onClick={() => tapTile(i)} aria-label={`Sound ${i + 1}: ${g}`}>
            {g}
            <span className="ls-tile__dot" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="ls-blend__slide" aria-hidden="true">
        <span className={`ls-blend__arrow${phase === 'blending' ? ' is-sliding' : ''}`} />
      </div>
      {phase === 'tap' && (
        <RoundButton icon="play" label="Blend the sounds" tone="green" onClick={() => void blendNow()} pulse={heard.every(Boolean)} />
      )}
      {phase === 'choose' && (
        <>
          <button type="button" className="ls-pill ls-pill--sound" onClick={() => void sayRun(200)}>
            <Icon name="ear" size={22} /> Sounds again
          </button>
          <div className={`ls-choices ls-choices--pics ls-choices--${q.choices.length}`}>
            {q.choices.map((c) => {
              const cw = getWord(c.id);
              const st = flow.stateOf(c);
              return (
                <div key={c.id} className={`ls-piccard is-${st}${flow.shake === c.id ? ' is-shaking' : ''}`}>
                  <button type="button" className="ls-piccard__btn" onClick={() => void flow.pick(c.id)} aria-label={cw.text} disabled={st === 'wrong' || st === 'removed'}>
                    <Picture id={cw.picture} />
                    {st === 'solved' && <Sparkles count={10} />}
                    {st === 'reveal' && <span className="ls-card__hand" aria-hidden="true"><Icon name="hand" size={40} /></span>}
                  </button>
                  {st === 'solved' && <span className="ls-piccard__label">{cw.text}</span>}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function BuildWord({ q, audio, difficulty, onDone }: ActivityProps<'build-word'>) {
  const w = getWord(q.word);
  const parts = w.parts!;
  const [filled, setFilled] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const alive = useAlive();
  const prompt: SayPart[] = [line('build'), `word-${w.id}`];

  useEffect(() => {
    void audio.say([...prompt, { pause: 300 }, line('build-tap')]);
    return () => audio.stopVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  async function tap(tileIndex: number) {
    if (done || used.includes(tileIndex)) return;
    audio.unlock();
    const g = q.tiles[tileIndex];
    const need = parts[filled];
    if (g === need[0]) {
      const nextFilled = filled + 1;
      setUsed([...used, tileIndex]);
      setFilled(nextFilled);
      audio.sfx('pop');
      if (nextFilled === parts.length) {
        setDone(true);
        audio.sfx('sparkle');
        await audio.say([...parts.flatMap(([, p], i) => (i ? [{ pause: 120 }, soundClip(p)] : [soundClip(p)])), { pause: 250 }, `word-${w.id}`, praiseLine()]);
        await wait(audio.audible ? 200 : 900);
        if (alive.current) onDone(misses === 0);
      } else {
        void audio.say([soundClip(need[1])]);
      }
      return;
    }
    // Not that one: say the sound we are looking for.
    audio.sfx('gentle');
    setMisses((m) => m + 1);
    setShake(tileIndex);
    window.setTimeout(() => setShake(null), 600);
    void audio.say([line('try-2'), soundClip(need[1])]);
  }

  // After two misses, the next correct tile glows.
  const helpTile = misses >= (difficulty === 'beginner' ? 1 : 2) && !done ? q.tiles.findIndex((t, i) => !used.includes(i) && t === parts[filled]?.[0]) : -1;

  return (
    <div className="ls-act ls-build">
      <Prompt audio={audio} parts={prompt} label={`Build the word ${w.text}`} />
      <div className="ls-feature ls-feature--small">
        <button type="button" className="ls-feature__pic" onClick={() => void audio.say([`word-${w.id}`])} aria-label={`Hear ${w.text}`}>
          <Picture id={w.picture} />
        </button>
        <div className="ls-slots">
          {parts.map(([g], i) => (
            <span key={i} className={`ls-slot${i < filled ? ' is-filled' : ''}${i === filled ? ' is-next' : ''}`}>
              {i < filled ? g : difficulty === 'beginner' ? <span className="ls-slot__ghost">{g}</span> : ''}
            </span>
          ))}
        </div>
        {done && <Sparkles count={14} />}
      </div>
      <div className="ls-tiles ls-tiles--pool">
        {q.tiles.map((g, i) => (
          <button
            key={i}
            type="button"
            className={`ls-tile${used.includes(i) ? ' is-used' : ''}${shake === i ? ' is-shaking' : ''}${helpTile === i ? ' is-help' : ''}`}
            onClick={() => void tap(i)}
            disabled={used.includes(i)}
            aria-label={`Letter ${g}`}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}
