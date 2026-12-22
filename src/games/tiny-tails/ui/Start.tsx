import { useState } from 'react';
import { PERSONALITY_INFO, SPECIES, speciesById } from '../data/species';
import { foodById } from '../data/foods';
import type { CareMode, EyeStyle, Look, PatternId, TinySave } from '../engine/types';
import { Icon } from './icons';
import { Btn, PetPortrait, Screen } from './kit';

/**
 * Starting a new life: how the game works (Classic Mode explained), choosing a creature,
 * customising its colours, pattern and eyes, and naming it.
 */

export function IntroScreen({ mode, onContinue, onGrownUps }: { mode: CareMode; onContinue: () => void; onGrownUps: () => void }) {
  return (
    <div className="tt-intro">
      <div className="tt-card tt-intro__card">
        <h1 className="tt-logo">
          Tiny Tails <small>Virtual Pet Life</small>
        </h1>
        <div className="tt-intro__pets" aria-hidden="true">
          {['pip', 'bubbles', 'mochi'].map((id) => (
            <PetPortrait key={id} pet={{ species: id, stage: 'child', form: null, look: { palette: 0, pattern: 'none', eyes: 'round' }, wear: {} }} size={84} expr="happy" />
          ))}
        </div>
        <h2>Your pet lives in real time</h2>
        <ul className="tt-intro__list">
          <li>
            <Icon name="clock" /> <span>Its day keeps going even when the game is closed. It gets hungry, makes little messes, gets sleepy and grows up.</span>
          </li>
          <li>
            <Icon name="heart" /> <span>Feed it, play with it, clean up, give medicine when it's poorly and turn off the light at bedtime.</span>
          </li>
          {mode === 'classic' ? (
            <li>
              <Icon name="star" /> <span><b>Classic Mode is on.</b> If a pet is left without any care for a few days, it can get very poorly and pass away. Pets never pass away just from growing old.</span>
            </li>
          ) : (
            <li>
              <Icon name="star" /> <span><b>Gentle Mode is on.</b> Pets still get hungry, messy and poorly, but they always recover with care.</span>
            </li>
          )}
        </ul>
        <p className="tt-hint">A grown-up can switch between Classic and Gentle Mode in the Grown-ups settings.</p>
        <div className="tt-row">
          <Btn kind="ghost" icon="lock" onClick={onGrownUps}>
            Grown-ups
          </Btn>
          <Btn kind="go" icon="check" onClick={onContinue}>
            I understand
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function ChooseScreen({ save, calm, onBack, onPick, onOpen }: { save: TinySave; calm: boolean; onBack: (() => void) | null; onPick: (species: string) => void; onOpen: (screen: 'memories' | 'book' | 'settings') => void }) {
  const [focus, setFocus] = useState(save.unlocked[0] ?? 'pip');
  const sp = speciesById(focus);
  const locked = !save.unlocked.includes(focus);
  const content = (
    <div className="tt-choose">
      <div className="tt-choose__grid" role="list">
        {SPECIES.map((s) => {
          const lock = !save.unlocked.includes(s.id);
          return (
            <button key={s.id} type="button" role="listitem" className={`tt-choose__cell${focus === s.id ? ' is-focus' : ''}${lock ? ' is-locked' : ''}`} onClick={() => setFocus(s.id)} aria-label={`${s.name}${lock ? ' (locked)' : ''}`}>
              <PetPortrait pet={{ species: s.id, stage: 'child', form: null, look: { palette: 0, pattern: 'none', eyes: 'round' }, wear: {} }} size={72} silhouette={lock} still={lock} calm={calm} />
              <span>{s.name}</span>
              {lock && <Icon name="lock" size={16} className="tt-choose__lock" />}
            </button>
          );
        })}
      </div>
      <div className="tt-card tt-choose__info">
        <PetPortrait pet={{ species: sp.id, stage: 'teen', form: null, look: { palette: 0, pattern: 'none', eyes: 'round' }, wear: {} }} size={150} expr={locked ? 'normal' : 'happy'} silhouette={locked} calm={calm} />
        <h2>{sp.name}</h2>
        <p className="tt-tag">{PERSONALITY_INFO[sp.personality].label}</p>
        <p>{sp.blurb}</p>
        <p className="tt-small">
          <b>Loves:</b> {foodById(sp.favourite)?.name} · <b>Bedtime:</b> {hourText(sp.sleep.bed)}
        </p>
        {locked && sp.unlock.kind === 'milestone' ? (
          <p className="tt-locked">
            <Icon name="lock" size={16} /> {sp.unlock.label} to unlock.
          </p>
        ) : (
          <Btn kind="go" icon="heart" onClick={() => onPick(sp.id)}>
            Choose {sp.name}
          </Btn>
        )}
      </div>
    </div>
  );
  if (!onBack) {
    return (
      <div className="tt-screen">
        <header className="tt-screen__head">
          <div className="tt-screen__title">
            <h1>Choose your pet</h1>
            <p>Every pet is different. Tap one to meet it!</p>
          </div>
          {/* between pets there is no room menu, so the album and settings live here */}
          {save.memorial.length > 0 && (
            <button type="button" className="tt-iconbtn tt-iconbtn--big" onClick={() => onOpen('memories')} aria-label="Memories">
              <Icon name="album" size={24} />
            </button>
          )}
          <button type="button" className="tt-iconbtn tt-iconbtn--big" onClick={() => onOpen('book')} aria-label="Pet Book">
            <Icon name="book" size={24} />
          </button>
          <button type="button" className="tt-iconbtn tt-iconbtn--big" onClick={() => onOpen('settings')} aria-label="Settings">
            <Icon name="gear" size={24} />
          </button>
        </header>
        <div className="tt-screen__body">{content}</div>
      </div>
    );
  }
  return (
    <Screen title="Choose your pet" subtitle="Every pet is different. Tap one to meet it!" onBack={onBack}>
      {content}
    </Screen>
  );
}

function hourText(h: number) {
  const hh = Math.floor(h);
  const m = h % 1 ? ':30' : '';
  return `${hh > 12 ? hh - 12 : hh}${m}${hh >= 12 ? 'pm' : 'am'}`;
}

const PATTERNS: { id: PatternId; label: string }[] = [
  { id: 'none', label: 'Plain' },
  { id: 'spots', label: 'Spots' },
  { id: 'stripes', label: 'Stripes' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'stars', label: 'Stars' },
];
const EYES: { id: EyeStyle; label: string }[] = [
  { id: 'round', label: 'Round' },
  { id: 'sparkle', label: 'Sparkly' },
  { id: 'lashes', label: 'Lashes' },
  { id: 'button', label: 'Button' },
];

const NAME_IDEAS = ['Bean', 'Poppy', 'Biscuit', 'Pickle', 'Noodle', 'Button', 'Waffle', 'Sunny', 'Pudding', 'Twinkle', 'Maple', 'Peanut', 'Tofu', 'Jellybean', 'Squish', 'Bubba'];

export function CustomiseScreen({ species, calm, onBack, onDone }: { species: string; calm: boolean; onBack: () => void; onDone: (look: Look, name: string) => void }) {
  const sp = speciesById(species);
  const [look, setLook] = useState<Look>({ palette: 0, pattern: 'none', eyes: 'round' });
  const [name, setName] = useState(sp.name);
  const [step, setStep] = useState<'look' | 'name'>('look');
  const pet = { species, stage: 'teen' as const, form: null, look, wear: {} };
  return (
    <Screen title={step === 'look' ? `Make ${sp.name} yours` : 'Choose a name'} subtitle={step === 'look' ? 'Pick colours, a pattern and eyes.' : 'You can type one, or tap for an idea.'} onBack={step === 'look' ? onBack : () => setStep('look')}>
      <div className="tt-custom">
        <div className="tt-card tt-custom__preview">
          <PetPortrait pet={pet} size={170} expr="happy" calm={calm} />
          {step === 'name' && <p className="tt-custom__name">{name || sp.name}</p>}
        </div>
        {step === 'look' ? (
          <div className="tt-card tt-custom__opts">
            <h3>Colour</h3>
            <div className="tt-chips">
              {sp.palettes.map((p, i) => (
                <button key={p.name} type="button" className={`tt-swatch${look.palette === i ? ' is-on' : ''}`} onClick={() => setLook({ ...look, palette: i })} aria-label={p.name} aria-pressed={look.palette === i}>
                  <span style={{ background: `linear-gradient(135deg, ${p.body} 55%, ${p.accent} 55%)` }} />
                  <small>{p.name}</small>
                </button>
              ))}
            </div>
            <h3>Pattern</h3>
            <div className="tt-chips">
              {PATTERNS.map((p) => (
                <button key={p.id} type="button" className={`tt-chip${look.pattern === p.id ? ' is-on' : ''}`} aria-pressed={look.pattern === p.id} onClick={() => setLook({ ...look, pattern: p.id })}>
                  {p.label}
                </button>
              ))}
            </div>
            <h3>Eyes</h3>
            <div className="tt-chips">
              {EYES.map((e) => (
                <button key={e.id} type="button" className={`tt-chip${look.eyes === e.id ? ' is-on' : ''}`} aria-pressed={look.eyes === e.id} onClick={() => setLook({ ...look, eyes: e.id })}>
                  {e.label}
                </button>
              ))}
            </div>
            <Btn kind="go" icon="check" onClick={() => setStep('name')}>
              Next
            </Btn>
          </div>
        ) : (
          <div className="tt-card tt-custom__opts">
            <label className="tt-field">
              <span>Name</span>
              <input value={name} maxLength={14} onChange={(e) => setName(e.target.value.replace(/[^\p{L}\p{N} '-]/gu, ''))} aria-label="Pet name" autoComplete="off" />
            </label>
            <Btn kind="soft" icon="dice" onClick={() => setName(NAME_IDEAS[Math.floor(Math.random() * NAME_IDEAS.length)])}>
              Give me an idea
            </Btn>
            <Btn kind="go" icon="egg" onClick={() => onDone(look, name.trim() || sp.name)}>
              Start {name.trim() || sp.name}'s life!
            </Btn>
          </div>
        )}
      </div>
    </Screen>
  );
}
