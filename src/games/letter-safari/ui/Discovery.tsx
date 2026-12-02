import { useEffect, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { ANIMAL_BY_ID } from '../data/animals';
import { letter as getLetter } from '../data/letters';
import { ENV_BY_ID } from '../data/environments';
import { CAMP_ITEM_BY_ID } from '../data/rewards';
import { AnimalArt } from '../art/animals';
import { CampItemArt } from '../art/camp';
import type { RunOutcome } from '../engine/progress';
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
    audio.sfx('fanfare');
    const t = window.setTimeout(() => void audio.say([`found-${a.id}`, { pause: 500 }, `name-${l.id}`, { pause: 300 }, `snd-${l.sounds[0]}`, { pause: 300 }, `word-${a.id}`, { pause: 600 }, `fact-${a.id}-0`]), 700);
    return () => window.clearTimeout(t);
  }, [phase, audio, a.id, l]);

  if (phase === 'hidden') {
    return (
      <div className="ls-discover ls-discover--hidden">
        <button type="button" className="ls-bush" onClick={() => setPhase('reveal')} aria-label="Peek in the bush">
          <svg viewBox="0 0 200 150" aria-hidden="true">
            <circle cx={60} cy={95} r={50} fill="#3E9550" />
            <circle cx={140} cy={95} r={50} fill="#3E9550" />
            <circle cx={100} cy={65} r={55} fill="#4FAE5F" />
            <circle cx={70} cy={60} r={6} fill="#FF7096" />
            <circle cx={128} cy={84} r={6} fill="#FFD54F" />
            <circle cx={104} cy={40} r={6} fill="#FF7096" />
          </svg>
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

/** The end of a run: stars, plus anything that opened up. */
export function Results({ title, outcome, audio, onDone }: { title: string; outcome: RunOutcome; audio: SafariAudio; onDone: () => void }) {
  useEffect(() => {
    audio.sfx('star');
    const parts = [line('mission-done'), line('well-done-stars')];
    if (outcome.envUnlocked) parts.push(line('new-place'));
    if (outcome.newCampItems.length) parts.push(line('camp-new'));
    void audio.say(parts);
  }, [audio, outcome]);

  const env = outcome.envUnlocked ? ENV_BY_ID[outcome.envUnlocked] : null;
  const finished = outcome.envCompleted ? ENV_BY_ID[outcome.envCompleted] : null;
  return (
    <div className="ls-results">
      <h2>{title}</h2>
      <Stars n={outcome.stars} size={64} animate />
      {outcome.starsGained > 0 && <p className="ls-results__gain">+{outcome.starsGained} safari stars</p>}
      {finished && <p className="ls-results__note">You found every animal in the {finished.name}!</p>}
      {env && (
        <p className="ls-results__note ls-results__note--new">
          <Icon name="map" size={22} /> {env.name} is open!
        </p>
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
