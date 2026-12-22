import { useEffect, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { ANIMALS, ANIMAL_BY_ID, ANIMAL_BY_LETTER } from '../data/animals';
import { ENVIRONMENTS, ENV_BY_ID, type EnvironmentDef } from '../data/environments';
import { LETTERS, letter as getLetter } from '../data/letters';
import { MISSION_BY_LETTER } from '../data/missions';
import { ACCESSORIES, HAIR_COLOURS, HAIR_STYLES, HATS, OUTFIT_COLOURS, PRESET_EXPLORERS, SKIN_TONES, type ExplorerLook } from '../data/rewards';
import { PHONICS_STAGES } from '../data/sequence';
import { AnimalArt, type AnimalBehaviour } from '../art/animals';
import { Explorer } from '../art/explorer';
import { Picture } from '../art/pictures';
import { HidingBush } from '../art/sceneKit';
import { MapScene, SavannahScene, SCENES } from '../art/scenes';
import { letterState } from '../engine/mastery';
import { envUnlocked, missionsDoneIn, stageUnlocked, totalStars, trailUnlocked, TRAIL_UNLOCK_ANIMALS } from '../engine/progress';
import type { SafariSave } from '../engine/types';
import { Icon, RoundButton, StarCount, Stars } from './kit';

/** The game's screens outside of activities. */

export function TopBar({ save, onHome, title, children }: { save: SafariSave; onHome?: () => void; title?: string; children?: React.ReactNode }) {
  return (
    <div className="ls-topbar">
      <div className="ls-topbar__left">{onHome && <RoundButton icon="home" label="Home" size="sm" onClick={onHome} />}</div>
      {title && <h1 className="ls-topbar__title">{title}</h1>}
      <div className="ls-topbar__right">
        {children}
        <StarCount n={totalStars(save)} />
      </div>
    </div>
  );
}

// ---- Title -------------------------------------------------------------------------------------

export function Title({ save, audio, onPlay, onLetters, onBook, onCamp, onProgress, onExplorer }: { save: SafariSave; audio: SafariAudio; onPlay: () => void; onLetters: () => void; onBook: () => void; onCamp: () => void; onProgress: () => void; onExplorer: () => void }) {
  useEffect(() => {
    audio.setMusic(true);
  }, [audio]);
  const look = save.explorer ?? PRESET_EXPLORERS[0];
  return (
    <div className="ls-title">
      <div className="ls-bg">
        <SavannahScene jeep={false} />
      </div>
      <div className="ls-title__animals" aria-hidden="true">
        <span className="ls-walker ls-walker--1"><AnimalArt id="elephant" behaviour="walk" /></span>
        <span className="ls-walker ls-walker--2"><AnimalArt id="zebra" behaviour="eat" /></span>
        <span className="ls-walker ls-walker--3"><AnimalArt id="lion" behaviour="look" /></span>
      </div>
      <div className="ls-title__main">
        <h1 className="ls-logo" aria-label="Letter Safari">
          <span className="ls-logo__letter">Letter</span>
          <span className="ls-logo__safari">Safari</span>
        </h1>
        <button type="button" className="ls-play" onClick={() => { audio.unlock(); onPlay(); }}>
          <Icon name="play" size={44} />
          <span>{save.active ? 'Continue' : 'Play'}</span>
        </button>
        <div className="ls-title__menu">
          <button type="button" className="ls-menu-btn" onClick={onLetters}><Icon name="letters" size={30} /><span>Letters</span></button>
          <button type="button" className="ls-menu-btn" onClick={onBook}>
            <Icon name="book" size={30} />
            <span>Animal Book</span>
            {save.unseenAnimals.length > 0 && <span className="ls-badge">{save.unseenAnimals.length}</span>}
          </button>
          <button type="button" className="ls-menu-btn" onClick={onCamp}><Icon name="tent" size={30} /><span>Camp</span></button>
          <button type="button" className="ls-menu-btn" onClick={onProgress}><Icon name="star" size={30} /><span>Progress</span></button>
        </div>
      </div>
      <button type="button" className="ls-title__explorer" onClick={onExplorer} aria-label="Change your explorer">
        <Explorer look={look} size={110} wave />
        <span className="ls-title__edit"><Icon name="pencil" size={18} /></span>
      </button>
    </div>
  );
}

// ---- Explorer maker -----------------------------------------------------------------------------

interface PickRow<T> {
  label: string;
  values: T[];
  value: T;
  onPick: (value: T) => void;
}

function Swatches({ label, values, value, onPick }: PickRow<string>) {
  return (
    <div className="ls-maker__row" role="group" aria-label={label}>
      <span className="ls-maker__label">{label}</span>
      {values.map((v, i) => (
        <button key={v} type="button" className={`ls-swatch${value === v ? ' is-on' : ''}`} style={{ background: v }} onClick={() => onPick(v)} aria-label={`${label} ${i + 1}`} aria-pressed={value === v} />
      ))}
    </div>
  );
}

function Options<T extends string>({ label, values, value, onPick }: PickRow<T>) {
  return (
    <div className="ls-maker__row" role="group" aria-label={label}>
      <span className="ls-maker__label">{label}</span>
      {values.map((v) => (
        <button key={v} type="button" className={`ls-chip${value === v ? ' is-on' : ''}`} onClick={() => onPick(v)} aria-pressed={value === v}>
          {v}
        </button>
      ))}
    </div>
  );
}

export function ExplorerMaker({ initial, audio, onDone }: { initial: ExplorerLook | null; audio: SafariAudio; onDone: (look: ExplorerLook) => void }) {
  const [look, setLook] = useState<ExplorerLook>(initial ?? PRESET_EXPLORERS[0]);
  const [tab, setTab] = useState<'pick' | 'style'>('pick');
  useEffect(() => {
    void audio.say([line('choose-explorer')]);
  }, [audio]);

  return (
    <div className="ls-maker">
      <h1 className="ls-maker__title">Choose your explorer!</h1>
      <div className="ls-maker__body">
        <div className="ls-maker__preview">
          <Explorer look={look} size={170} wave />
        </div>
        <div className="ls-maker__panel">
          <div className="ls-tabs">
            <button type="button" className={tab === 'pick' ? 'is-on' : ''} onClick={() => setTab('pick')}>Explorers</button>
            <button type="button" className={tab === 'style' ? 'is-on' : ''} onClick={() => setTab('style')}>Dress up</button>
          </div>
          {tab === 'pick' ? (
            <div className="ls-maker__presets">
              {PRESET_EXPLORERS.map((p, i) => (
                <button key={i} type="button" className={`ls-maker__preset${JSON.stringify(p) === JSON.stringify(look) ? ' is-on' : ''}`} onClick={() => setLook(p)} aria-label={`Explorer ${i + 1}`}>
                  <Explorer look={p} size={70} />
                </button>
              ))}
            </div>
          ) : (
            <div className="ls-maker__options">
              <Swatches label="Skin" values={SKIN_TONES} value={look.skin} onPick={(skin) => setLook({ ...look, skin })} />
              <Swatches label="Hair" values={HAIR_COLOURS} value={look.hair} onPick={(hair) => setLook({ ...look, hair })} />
              <Options label="Hair style" values={HAIR_STYLES} value={look.hairStyle} onPick={(hairStyle) => setLook({ ...look, hairStyle })} />
              <Swatches label="Shirt" values={OUTFIT_COLOURS} value={look.shirt} onPick={(shirt) => setLook({ ...look, shirt })} />
              <Options label="Hat" values={HATS} value={look.hat} onPick={(hat) => setLook({ ...look, hat })} />
              <Swatches label="Hat colour" values={['#C9A063', ...OUTFIT_COLOURS.slice(0, 5)]} value={look.hatColor} onPick={(hatColor) => setLook({ ...look, hatColor })} />
              <Swatches label="Backpack" values={OUTFIT_COLOURS} value={look.backpack} onPick={(backpack) => setLook({ ...look, backpack })} />
              <Options label="Gadget" values={ACCESSORIES} value={look.accessory} onPick={(accessory) => setLook({ ...look, accessory })} />
            </div>
          )}
        </div>
      </div>
      <RoundButton icon="check" label="Done" tone="green" size="lg" onClick={() => onDone(look)} pulse />
    </div>
  );
}

// ---- World map ------------------------------------------------------------------------------

export function WorldMap({ save, audio, welcome = false, onHome, onEnv, onCamp, onTrail, onPractice, onBook, canPractise }: { save: SafariSave; audio: SafariAudio; welcome?: boolean; onHome: () => void; onEnv: (id: string) => void; onCamp: () => void; onTrail: () => void; onPractice: () => void; onBook: () => void; canPractise: boolean }) {
  useEffect(() => {
    void audio.say(welcome ? [line('welcome'), { pause: 250 }, line('map')] : [line('map')]);
  }, [audio, welcome]);
  const trailOpen = trailUnlocked(save);
  return (
    <div className="ls-map">
      <div className="ls-bg">
        <MapScene />
      </div>
      <TopBar save={save} onHome={onHome} title="Safari Map">
        <RoundButton icon="book" label="Animal Book" size="sm" onClick={onBook} badge={save.unseenAnimals.length || undefined} />
      </TopBar>
      {ENVIRONMENTS.map((env) => {
        const open = envUnlocked(save, env.id);
        const done = missionsDoneIn(save, env);
        const found = env.letters.filter((l) => save.discovered.includes(ANIMAL_BY_LETTER[l].id));
        return (
          <button
            key={env.id}
            type="button"
            className={`ls-marker ls-marker--${env.id}${open ? '' : ' is-locked'}`}
            style={{ left: `${env.map.x}%`, top: `${env.map.y}%` }}
            onClick={() => {
              audio.unlock();
              if (open) onEnv(env.id);
              else {
                audio.sfx('gentle');
                void audio.say([line('locked')]);
              }
            }}
            aria-label={`${env.name}${open ? '' : ' (locked)'}: ${done} of ${env.letters.length} animals found`}
          >
            <span className="ls-marker__badge">{open ? <AnimalArt id={ANIMAL_BY_LETTER[env.letters[0]].id} behaviour="still" /> : <Icon name="lock" size={34} />}</span>
            <span className="ls-marker__name">{env.name}</span>
            <span className="ls-marker__dots" aria-hidden="true">
              {env.letters.map((l) => (
                <i key={l} className={found.includes(l) ? 'is-on' : ''} />
              ))}
            </span>
          </button>
        );
      })}
      <button type="button" className="ls-marker ls-marker--camp" style={{ left: '50%', top: '50%' }} onClick={onCamp} aria-label="Safari camp">
        <span className="ls-marker__badge"><Icon name="tent" size={36} /></span>
        <span className="ls-marker__name">Camp</span>
      </button>
      <button
        type="button"
        className={`ls-marker ls-marker--trail${trailOpen ? '' : ' is-locked'}`}
        style={{ left: '50%', top: '85%' }}
        onClick={() => {
          if (trailOpen) onTrail();
          else void audio.say([line('trail-locked')]);
        }}
        aria-label={trailOpen ? 'Sound Trail' : `Sound Trail (find ${TRAIL_UNLOCK_ANIMALS} animals to open)`}
      >
        <span className="ls-marker__badge">{trailOpen ? <Icon name="trail" size={34} /> : <Icon name="lock" size={30} />}</span>
        <span className="ls-marker__name">Sound Trail</span>
      </button>
      {canPractise && (
        <button type="button" className="ls-marker ls-marker--patrol" style={{ left: '50%', top: '17%' }} onClick={onPractice} aria-label="Ranger patrol: practise letters">
          <span className="ls-marker__badge"><Icon name="binoculars" size={34} /></span>
          <span className="ls-marker__name">Ranger Patrol</span>
        </button>
      )}
    </div>
  );
}

// ---- Environment ------------------------------------------------------------------------------

/** Hiding places in each scene (percent), one per letter in order. */
const SPOTS: Record<string, { x: number; y: number }[]> = {
  savannah: [{ x: 16, y: 62 }, { x: 36, y: 74 }, { x: 58, y: 64 }, { x: 80, y: 70 }, { x: 26, y: 88 }, { x: 70, y: 88 }],
  jungle: [{ x: 14, y: 70 }, { x: 32, y: 62 }, { x: 50, y: 74 }, { x: 68, y: 64 }, { x: 86, y: 76 }, { x: 24, y: 88 }, { x: 62, y: 90 }],
  ocean: [{ x: 14, y: 50 }, { x: 34, y: 66 }, { x: 54, y: 52 }, { x: 74, y: 62 }, { x: 88, y: 44 }, { x: 24, y: 86 }, { x: 66, y: 86 }],
  woodland: [{ x: 16, y: 66 }, { x: 36, y: 74 }, { x: 58, y: 66 }, { x: 80, y: 72 }, { x: 28, y: 90 }, { x: 70, y: 90 }],
};
const BEHAVIOURS: AnimalBehaviour[] = ['walk', 'eat', 'play', 'look', 'idle'];

export function Environment({ env, save, audio, onBack, onMission }: { env: EnvironmentDef; save: SafariSave; audio: SafariAudio; onBack: () => void; onMission: (letter: string) => void }) {
  const [card, setCard] = useState<string | null>(null);
  useEffect(() => {
    void audio.say([line('pick-mission')]);
    audio.setMusic(true);
  }, [audio, env.id]);
  const Scene = SCENES[env.id];
  const next = env.letters.find((l) => !save.missions[l]);
  return (
    <div className={`ls-env ls-theme--${env.id}`}>
      <div className="ls-bg">
        <Scene />
      </div>
      <TopBar save={save} onHome={onBack} title={env.name} />
      {env.letters.map((letterId, i) => {
        const spot = SPOTS[env.id][i] ?? { x: 50, y: 70 };
        const animal = ANIMAL_BY_LETTER[letterId];
        const found = save.discovered.includes(animal.id);
        const l = getLetter(letterId);
        return (
          <button
            key={letterId}
            type="button"
            className={`ls-spot${found ? ' is-found' : ''}${letterId === next ? ' is-next' : ''}`}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            onClick={() => {
              audio.unlock();
              if (found) {
                setCard(letterId);
                void audio.say([`word-${animal.id}`, { pause: 300 }, `fact-${animal.id}-${Math.floor(Math.random() * animal.facts.length)}`]);
              } else onMission(letterId);
            }}
            aria-label={found ? `${animal.name}, letter ${l.upper}` : `Hiding place, letter ${l.upper}`}
          >
            {found ? (
              <span className="ls-spot__animal">
                <AnimalArt id={animal.id} behaviour={BEHAVIOURS[i % BEHAVIOURS.length]} />
              </span>
            ) : (
              <span className="ls-spot__bush" aria-hidden="true">
                <HidingBush />
              </span>
            )}
            <span className="ls-spot__sign">
              {l.upper}
              {l.lower}
              {save.missions[letterId] && <span className="ls-spot__stars"><Stars n={save.missions[letterId].best} size={12} /></span>}
            </span>
          </button>
        );
      })}
      {card && (
        <div className="ls-popcard" role="dialog" aria-label={ANIMAL_BY_LETTER[card].name}>
          <button type="button" className="ls-popcard__close" onClick={() => setCard(null)} aria-label="Close"><Icon name="close" size={22} /></button>
          <div className="ls-popcard__art"><AnimalArt id={ANIMAL_BY_LETTER[card].id} behaviour="celebrate" /></div>
          <div className="ls-popcard__name">{ANIMAL_BY_LETTER[card].name}</div>
          <div className="ls-popcard__row">
            <button type="button" className="ls-pill ls-pill--word" onClick={() => { setCard(null); onMission(card); }}>
              <Icon name="play" size={22} /> Play again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Letters board ------------------------------------------------------------------------------

const STATE_LABEL = { 'not-introduced': 'New', learning: 'Learning', practising: 'Practising', confident: 'Confident' } as const;

export function LetterBoard({ save, audio, onHome, onLetter }: { save: SafariSave; audio: SafariAudio; onHome: () => void; onLetter: (id: string) => void }) {
  useEffect(() => {
    void audio.say([line('letters')]);
  }, [audio]);
  return (
    <div className="ls-board">
      <TopBar save={save} onHome={onHome} title="Letters" />
      <div className="ls-board__grid">
        {LETTERS.map((l, i) => {
          const st = letterState(save, l.id);
          return (
            <button
              key={l.id}
              type="button"
              className={`ls-board__tile is-${st}`}
              style={{ ['--card' as string]: ['#FF8A65', '#4FC3F7', '#81C784', '#FFB13D', '#BA68C8', '#F06292'][i % 6] }}
              onClick={() => onLetter(l.id)}
              aria-label={`${l.upper} ${l.lower}: ${STATE_LABEL[st]}`}
            >
              <span className="ls-board__glyph">
                {l.upper}
                <small>{l.lower}</small>
              </span>
              <Growth state={st} />
            </button>
          );
        })}
      </div>
      <div className="ls-board__key" aria-hidden="true">
        {(['learning', 'practising', 'confident'] as const).map((s) => (
          <span key={s}><Growth state={s} /> {STATE_LABEL[s]}</span>
        ))}
      </div>
    </div>
  );
}

/** Seed, sprout, bud, flower: how a letter is growing. Friendlier than a score. */
export function Growth({ state }: { state: keyof typeof STATE_LABEL }) {
  return (
    <svg viewBox="0 0 24 24" className="ls-growth" aria-hidden="true" width={22} height={22}>
      {state === 'not-introduced' && <ellipse cx={12} cy={18} rx={4} ry={3} fill="#A1887F" />}
      {state !== 'not-introduced' && <path d="M12 22 V12" stroke="#43A047" strokeWidth={2.4} strokeLinecap="round" />}
      {state === 'learning' && <path d="M12 14 Q6 12 6 7 Q12 8 12 14 Z" fill="#66BB6A" />}
      {state === 'practising' && (
        <>
          <path d="M12 15 Q6 13 6 9 Q12 10 12 15 Z M12 13 Q18 11 18 6 Q12 7 12 13 Z" fill="#66BB6A" />
          <circle cx={12} cy={8} r={3} fill="#FFB74D" />
        </>
      )}
      {state === 'confident' && (
        <>
          <path d="M12 18 Q6 16 7 12 Q12 13 12 18 Z" fill="#66BB6A" />
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={12} cy={4.5} rx={2.4} ry={3.5} fill="#F06292" transform={`rotate(${a} 12 8)`} />)}
          <circle cx={12} cy={8} r={2.4} fill="#FFEB3B" />
        </>
      )}
    </svg>
  );
}

export function LetterDetail({ letterId, praise = false, save, audio, onBack, onActivity }: { letterId: string; praise?: boolean; save: SafariSave; audio: SafariAudio; onBack: () => void; onActivity: (type: 'trace-upper' | 'trace-lower' | 'find' | 'sound' | 'object' | 'meet') => void }) {
  const l = getLetter(letterId);
  const animal = ANIMAL_BY_LETTER[l.id];
  const found = save.discovered.includes(animal.id);
  const snd = `snd-${l.sounds[0]}`;
  useEffect(() => {
    void audio.say(praise ? [line('practice-done')] : [`name-${l.id}`, { pause: 400 }, line('explore')]);
  }, [audio, praise, l.id]);
  return (
    <div className="ls-detail">
      <TopBar save={save} onHome={onBack} title={`${l.upper} ${l.lower}`} />
      <div className="ls-detail__body">
        <div className="ls-detail__hero">
          <button type="button" className="ls-detail__glyph" onClick={() => void audio.say([`name-${l.id}`])} aria-label={`Hear the name ${l.name}`}>
            {l.upper}
            {l.lower}
          </button>
          <div className="ls-detail__btns">
            <button type="button" className="ls-pill ls-pill--name" onClick={() => void audio.say([`name-${l.id}`])}><Icon name="speaker" size={22} /> Name</button>
            <button type="button" className="ls-pill ls-pill--sound" onClick={() => void audio.say([snd, { pause: 350 }, snd])}><Icon name="ear" size={22} /> Sound</button>
          </div>
        </div>
        <div className="ls-detail__words">
          {l.examples.map((w) => (
            <button key={w} type="button" className="ls-wordcard" onClick={() => void audio.say([`word-${w}`])}>
              {w === animal.id && !found ? <AnimalArt id={animal.id} silhouette behaviour="still" /> : <Picture id={w} />}
              <span>{w === animal.id && !found ? '?' : w}</span>
            </button>
          ))}
          {(l.otherExamples ?? []).map((o) => o.words.map((w) => (
            <button key={w} type="button" className="ls-wordcard ls-wordcard--other" onClick={() => void audio.say([`snd-${o.sound}`, { pause: 300 }, `word-${w}`])}>
              <Picture id={w} />
              <span>{w}</span>
            </button>
          )))}
        </div>
        {l.note && <p className="ls-detail__note">{l.note}</p>}
        <div className="ls-detail__acts">
          <button type="button" className="ls-actbtn" onClick={() => onActivity('meet')}><Icon name="ear" /> Meet</button>
          <button type="button" className="ls-actbtn" onClick={() => onActivity('trace-upper')}><Icon name="pencil" /> Write {l.upper}</button>
          <button type="button" className="ls-actbtn" onClick={() => onActivity('trace-lower')}><Icon name="pencil" /> Write {l.lower}</button>
          <button type="button" className="ls-actbtn" onClick={() => onActivity('find')}><Icon name="hand" /> Find</button>
          <button type="button" className="ls-actbtn" onClick={() => onActivity('sound')}><Icon name="speaker" /> Listen</button>
          <button type="button" className="ls-actbtn" onClick={() => onActivity('object')}><Icon name="binoculars" /> Spot it</button>
        </div>
      </div>
    </div>
  );
}

// ---- Animal book ------------------------------------------------------------------------------

export function AnimalBook({ save, audio, onHome, onSeen }: { save: SafariSave; audio: SafariAudio; onHome: () => void; onSeen: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [fact, setFact] = useState(0);
  useEffect(() => {
    void audio.say([line('book')]);
  }, [audio]);
  const a = open ? ANIMAL_BY_ID[open] : null;
  return (
    <div className={`ls-book${a ? ' is-reading' : ''}`}>
      <TopBar save={save} onHome={onHome} title="My Safari Animal Book">
        <span className="ls-book__count">{save.discovered.length} / {ANIMALS.length}</span>
      </TopBar>
      <div className="ls-book__grid">
        {ANIMALS.map((x) => {
          const found = save.discovered.includes(x.id);
          const l = getLetter(x.letter);
          return (
            <button
              key={x.id}
              type="button"
              className={`ls-sticker${found ? ' is-found' : ''}${save.unseenAnimals.includes(x.id) ? ' is-new' : ''} ls-theme--${x.environment}`}
              onClick={() => {
                audio.unlock();
                if (!found) {
                  void audio.say([`name-${l.id}`, { pause: 300 }, line('book-hidden')]);
                  return;
                }
                setOpen(x.id);
                setFact(0);
                onSeen(x.id);
                void audio.say([`word-${x.id}`]);
              }}
              aria-label={found ? x.name : `Letter ${l.upper}: not found yet`}
            >
              <span className="ls-sticker__letter">{l.upper}{l.lower}</span>
              <span className="ls-sticker__art"><AnimalArt id={x.id} silhouette={!found} behaviour={found ? 'idle' : 'still'} /></span>
              <span className="ls-sticker__name">{found ? x.name : '?'}</span>
            </button>
          );
        })}
      </div>
      {a && (
        <div className="ls-page" role="dialog" aria-label={a.name} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className={`ls-page__card ls-theme--${a.environment}`}>
            <button type="button" className="ls-popcard__close" onClick={() => setOpen(null)} aria-label="Close"><Icon name="close" size={24} /></button>
            <div className="ls-page__art"><AnimalArt id={a.id} behaviour="play" title={a.name} /></div>
            <div className="ls-page__info">
              <h2>{a.name}</h2>
              <div className="ls-page__letter">{getLetter(a.letter).upper}{getLetter(a.letter).lower}</div>
              <div className="ls-page__btns">
                <button type="button" className="ls-pill ls-pill--name" onClick={() => void audio.say([`word-${a.id}`])}><Icon name="speaker" size={22} /> Name</button>
                <button type="button" className="ls-pill ls-pill--sound" onClick={() => void audio.say([`snd-${getLetter(a.letter).sounds[0]}`, { pause: 300 }, `word-${a.id}`])}><Icon name="ear" size={22} /> Sound</button>
              </div>
              <p className="ls-page__habitat"><b>Home:</b> {a.habitat}{a.visitor ? ` (${a.visitor.toLowerCase()})` : ''}</p>
              <p className="ls-page__env"><b>Found in:</b> {ENV_BY_ID[a.environment].name}</p>
              {a.facts.map((f, i) => (
                <button key={i} type="button" className={`ls-fact${fact === i ? ' is-on' : ''}`} onClick={() => { setFact(i); void audio.say([`fact-${a.id}-${i}`]); }}>
                  <Icon name="speaker" size={20} /> {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Sound Trail -------------------------------------------------------------------------------

export function TrailMap({ save, audio, onBack, onStage }: { save: SafariSave; audio: SafariAudio; onBack: () => void; onStage: (index: number) => void }) {
  useEffect(() => {
    void audio.say([line('trail')]);
  }, [audio]);
  return (
    <div className="ls-trail ls-theme--savannah">
      <div className="ls-bg"><SavannahScene jeep={false} /></div>
      <TopBar save={save} onHome={onBack} title="Sound Trail" />
      <div className="ls-trail__path">
        {PHONICS_STAGES.map((s, i) => {
          const open = stageUnlocked(save, i);
          const best = save.trail[s.id]?.best ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              className={`ls-stone${open ? '' : ' is-locked'}${s.future ? ' is-future' : ''}${best ? ' is-done' : ''}`}
              disabled={s.future}
              onClick={() => {
                if (open) onStage(i);
                else audio.sfx('gentle');
              }}
              aria-label={s.future ? `${s.title}: coming soon` : `Stage ${i + 1}: ${s.title}${open ? '' : ' (locked)'}`}
            >
              <span className="ls-stone__num">{i + 1}</span>
              <span className="ls-stone__title">{s.title}</span>
              {s.future ? <span className="ls-stone__soon">Soon</span> : open ? <Stars n={best} size={16} /> : <Icon name="lock" size={22} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { MISSION_BY_LETTER };
