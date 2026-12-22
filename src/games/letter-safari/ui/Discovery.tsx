import { useEffect, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { ANIMAL_BY_ID } from '../data/animals';
import { letter as getLetter } from '../data/letters';
import { ENV_BY_ID } from '../data/environments';
import { CAMP_ITEM_BY_ID } from '../data/rewards';
import { AnimalArt } from '../art/animals';
import { CampItemArt } from '../art/camp';
import { HidingBush } from '../art/sceneKit';
import type { RunOutcome } from '../engine/progress';
import type { ActiveRun } from '../engine/types';
import { Icon, RoundButton, Sparkles, Stars } from './kit';

/**
 * The animal discovery: a rustling bush, the animal popping out, then its page for the book.
 * This is the big reward moment of every mission, so it takes its time.
 */
export function Discovery({ animalId, audio, onDone }: { animalId: string; audio: SafariAudio; onDone: () => void }) {
  const a = ANIMAL_BY_ID[animalId];
  const l = getLetter(a.letter);
  const [phase, setPhase] = useState<'hidden' | 'reveal'>('hidden');
  const [fact, setFact] = useState(0);

  useEffect(() => {
    audio.sfx('rustle');
    void audio.say([line('listen-bush')]);
    const t = window.setTimeout(() => setPhase('reveal'), audio.audible ? 3200 : 1600);
    return () => window.clearTimeout(t);
  }, [audio]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    audio.stopVoice();
    audio.sfx('fanfare');
    const t = window.setTimeout(() => void audio.say([`found-${a.id}`, { pause: 500 }, `name-${l.id}`, { pause: 300 }, `snd-${l.sounds[0]}`, { pause: 300 }, `word-${a.id}`, { pause: 600 }, `fact-${a.id}-0`]), 700);
    return () => window.clearTimeout(t);
  }, [phase, audio, a.id, l]);

  if (phase === 'hidden') {
    return (
      <div className="ls-discover ls-discover--hidden">
        <button type="button" className="ls-bush" onClick={() => setPhase('reveal')} aria-label="Peek in the bush">
          <HidingBush />
        </button>
        <p className="ls-discover__hint">Something is hiding…</p>
      </div>
    );
  }

  return (
    <div className={`ls-discover ls-theme--${a.environment}`}>
      <Sparkles count={20} />
      <h2 className="ls-discover__title">You discovered {a.article === 'an' ? 'an' : 'a'} {a.name}!</h2>
      <div className="ls-discover__card">
        <div className="ls-discover__art">
          <AnimalArt id={a.id} behaviour="celebrate" title={a.name} />
        </div>
        <div className="ls-discover__info">
          <div className="ls-discover__letter" aria-label={`Letter ${l.upper}`}>
            {l.upper}
            {l.lower}
          </div>
          <button type="button" className="ls-pill ls-pill--name" onClick={() => void audio.say([`word-${a.id}`])}>
            <Icon name="speaker" size={22} /> {a.name}
          </button>
          <button type="button" className="ls-pill ls-pill--sound" onClick={() => void audio.say([`snd-${l.sounds[0]}`, { pause: 300 }, `word-${a.id}`])}>
            <Icon name="ear" size={22} /> {l.position === 'end' ? `…${l.lower}` : `${l.lower}…`}
          </button>
          <p className="ls-discover__habitat">
            <b>Home:</b> {a.habitat}
          </p>
          <button
            type="button"
            className="ls-fact"
            onClick={() => {
              const next = (fact + 1) % a.facts.length;
              setFact(next);
              void audio.say([`fact-${a.id}-${next}`]);
            }}
          >
            <Icon name="speaker" size={20} /> {a.facts[fact]}
          </button>
          <p className="ls-discover__sticker">
            <Icon name="star" size={20} /> New sticker in your Animal Book!
          </p>
        </div>
      </div>
      <RoundButton icon="next" label="Continue" tone="green" size="lg" onClick={onDone} pulse />
    </div>
  );
}

const DONE = {
  mission: { title: 'Mission complete!', says: 'mission-done' },
  trail: { title: 'Trail complete!', says: 'trail-done' },
  practice: { title: 'Patrol complete!', says: 'practice-done' },
} as const;

/**
 * The end of a run: stars, plus anything that opened up. When nothing did, it shows the next camp
 * treasure and how many stars it needs, so there is always something to look forward to.
 */
export function Results({ kind, outcome, treasure, audio, onDone }: { kind: ActiveRun['kind']; outcome: RunOutcome; treasure: { id: string; need: number } | null; audio: SafariAudio; onDone: () => void }) {
  const { title, says } = DONE[kind];
  useEffect(() => {
    audio.sfx(outcome.allFound ? 'fanfare' : 'star');
    const parts = [line(says)];
    if (outcome.starsGained > 0) parts.push(line('well-done-stars'));
    if (outcome.envUnlocked || outcome.trailOpened) parts.push(line('new-place'));
    if (outcome.newCampItems.length) parts.push(line('camp-new'));
    void audio.say(parts);
  }, [audio, outcome, says]);
  const news = outcome.allFound || outcome.envUnlocked || outcome.trailOpened || outcome.envCompleted || outcome.newCampItems.length > 0;

  const env = outcome.envUnlocked ? ENV_BY_ID[outcome.envUnlocked] : null;
  const finished = outcome.envCompleted ? ENV_BY_ID[outcome.envCompleted] : null;
  return (
    <div className="ls-results">
      <h2>{title}</h2>
      <Stars n={outcome.stars} size={64} animate />
      {outcome.starsGained > 0 && <p className="ls-results__gain">+{outcome.starsGained} safari {outcome.starsGained === 1 ? 'star' : 'stars'}</p>}
      {outcome.allFound && <Sparkles count={20} />}
      {outcome.allFound && <p className="ls-results__note ls-results__note--new">You found all 26 animals! You are a Safari Champion!</p>}
      {finished && <p className="ls-results__note">You found every animal in the {finished.name}!</p>}
      {env && (
        <p className="ls-results__note ls-results__note--new">
          <Icon name="map" size={22} /> {env.name} is open!
        </p>
      )}
      {outcome.trailOpened && (
        <p className="ls-results__note ls-results__note--new">
          <Icon name="trail" size={22} /> The Sound Trail is open!
        </p>
      )}
      {!news && treasure && (
        <div className="ls-results__next">
          <span className="ls-results__nextart" aria-hidden="true"><CampItemArt id={treasure.id} size={56} /></span>
          <span>
            <b>{treasure.need} more {treasure.need === 1 ? 'star' : 'stars'}</b> for a camp treasure!
          </span>
        </div>
      )}
      {outcome.newCampItems.length > 0 && (
        <div className="ls-results__items">
          {outcome.newCampItems.map((id) => (
            <div key={id} className="ls-results__item">
              <CampItemArt id={id} size={64} />
              <span>{CAMP_ITEM_BY_ID[id].name}</span>
            </div>
          ))}
        </div>
      )}
      <RoundButton icon="next" label="Continue" tone="green" size="lg" onClick={onDone} pulse />
    </div>
  );
}
