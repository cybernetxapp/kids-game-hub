import { useEffect, useMemo, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import type { ActivityStep } from '../data/missions';
import { letter as getLetter, LETTER_BY_ID } from '../data/letters';
import { buildQuestion, seededRng, type Question } from '../engine/questions';
import type { ActiveRun, Difficulty, SafariSave } from '../engine/types';
import { FindLetter, FindObject, FirstSound, MatchCase, MeetLetter, MiddleSound, Rhyme, SoundMatch } from './activities';
import { Blend, BuildWord } from './Phonics';
import { Trace } from './Trace';
import { RoundButton } from './kit';

/**
 * Plays a run of activity steps (a mission, a Sound Trail stage, a practice trip or a single
 * activity from the Letters board). It turns each step into a question, shows the matching
 * activity, and reports every finished step so progress is saved straight away.
 */

export interface RunProps {
  kind: ActiveRun['kind'] | 'explore';
  title: string;
  steps: ActivityStep[];
  startStep: number;
  /** Seed for questions, so a resumed run asks the same question it was on. */
  seed: number;
  save: SafariSave;
  difficulty: Difficulty;
  audio: SafariAudio;
  theme?: string;
  onStep: (index: number, q: Question, firstTry: boolean, wrongPicks: string[]) => void;
  onComplete: () => void;
  onExit: () => void;
}

export function Run({ kind, title, steps, startStep, seed, save, difficulty, audio, theme, onStep, onComplete, onExit }: RunProps) {
  const [index, setIndex] = useState(startStep);
  /** The last step whose introduction has been said. */
  const [introduced, setIntroduced] = useState(-1);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const step = steps[index];

  const q = useMemo(() => {
    if (!step) return null;
    return buildQuestion(step, { save, difficulty, rng: seededRng(seed + index * 7919) }, seed + index);
    // The question is fixed for this step; later saves must not reshuffle it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, index, seed, difficulty]);

  // A review step is introduced ("an old friend") before its question appears. Ranger Patrol is
  // nothing but review steps, so it is introduced once, as a patrol, and then just plays.
  const patrol = kind === 'practice';
  const intro = !!step?.review && introduced !== index && (!patrol || index === startStep);
  useEffect(() => {
    if (!intro) return;
    let here = true;
    const look = new Promise((r) => window.setTimeout(r, 900));
    void Promise.all([audio.say([line(patrol ? 'practice' : 'review')]), look]).then(() => here && setIntroduced(index));
    return () => {
      here = false;
    };
  }, [intro, patrol, index, audio]);

  useEffect(() => {
    setWrongPicks([]);
  }, [index]);

  if (!step || !q) return null;

  function done(firstTry: boolean) {
    onStep(index, q!, firstTry, wrongPicks);
    if (index + 1 >= steps.length) onComplete();
    else setIndex(index + 1);
  }
  const onWrong = (id: string) => setWrongPicks((w) => [...w, id]);
  const common = { audio, difficulty, onDone: done, onWrong };

  let body: React.ReactNode;
  switch (q.type) {
    case 'meet':
      body = <MeetLetter q={q} {...common} />;
      break;
    case 'find-letter':
      body = <FindLetter q={q} {...common} />;
      break;
    case 'match-case':
      body = <MatchCase q={q} {...common} />;
      break;
    case 'sound-match':
      body = <SoundMatch q={q} {...common} />;
      break;
    case 'first-sound':
      body = <FirstSound q={q} {...common} />;
      break;
    case 'find-object':
      body = <FindObject q={q} {...common} />;
      break;
    case 'trace':
      body = <Trace q={q} {...common} />;
      break;
    case 'blend':
      body = <Blend q={q} {...common} />;
      break;
    case 'build-word':
      body = <BuildWord q={q} {...common} />;
      break;
    case 'rhyme':
      body = <Rhyme q={q} {...common} />;
      break;
    case 'middle-sound':
      body = <MiddleSound q={q} {...common} />;
      break;
  }

  const reviewLetter = step.review && LETTER_BY_ID[step.target] ? getLetter(step.target) : null;

  return (
    <div className={`ls-run ls-theme--${theme ?? 'savannah'}`}>
      <div className="ls-run__bar">
        <RoundButton icon="map" label="Back to the map" size="sm" onClick={onExit} />
        <div className="ls-run__title">{title}</div>
        <ol className="ls-run__steps" aria-label={`Step ${index + 1} of ${steps.length}`}>
          {steps.map((_, i) => (
            <li key={i} className={i < index ? 'is-done' : i === index ? 'is-now' : ''} />
          ))}
        </ol>
      </div>
      <div className="ls-run__stage" key={index}>
        {intro && reviewLetter ? (
          <div className="ls-review">
            <span className="ls-review__chip">{patrol ? 'Ranger Patrol!' : 'An old friend!'}</span>
            <span className="ls-review__glyph">
              {reviewLetter.upper}
              {reviewLetter.lower}
            </span>
          </div>
        ) : (
          body
        )}
      </div>
    </div>
  );
}
