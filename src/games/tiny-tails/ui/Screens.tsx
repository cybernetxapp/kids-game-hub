import { useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import { foodById } from '../data/foods';
import { PERSONALITY_INFO, SPECIES, speciesById } from '../data/species';
import { lifetimeText } from '../engine/actions';
import { formatClock } from '../engine/clock';
import { FORM_HINTS } from '../engine/evolution';
import { awayText, type AwayReport } from '../engine/save';
import { FORMS, type CareMode, type FormId, type LifePace, type MemorialEntry, type PetState, type Stage, type TinySave } from '../engine/types';
import { Icon } from './icons';
import { Btn, Coins, PetPortrait, Screen, Toggle } from './kit';
import { stageLabel } from './Room';

// ---- Pet Book ---------------------------------------------------------------------------------

export function BookScreen({ save, calm, onBack }: { save: TinySave; calm: boolean; onBack: () => void }) {
  const [focus, setFocus] = useState<string | null>(null);
  const seen = (k: string) => save.discovered.includes(k);
  const formsFound = save.discovered.filter((d) => /:(star|sporty|dreamy|scamp)$/.test(d)).length;
  if (focus) {
    const sp = speciesById(focus);
    const pet = (stage: Stage, form: FormId | null = null) => ({ species: sp.id, stage, form, look: { palette: 0, pattern: 'none' as const, eyes: 'round' as const }, wear: {} });
    return (
      <Screen title={sp.name} subtitle={PERSONALITY_INFO[sp.personality].label} onBack={() => setFocus(null)}>
        <div className="tt-card tt-bookpage">
          <p>{sp.blurb}</p>
          <dl className="tt-status__facts">
            <dt>Personality</dt>
            <dd>{PERSONALITY_INFO[sp.personality].text}</dd>
            <dt>Favourite food</dt>
            <dd>{foodById(sp.favourite)?.name}</dd>
            <dt>Bedtime</dt>
            <dd>
              {formatClock(sp.sleep.bed)} to {formatClock(sp.sleep.wake)}
            </dd>
            <dt>Fun fact</dt>
            <dd>{sp.trait}</dd>
          </dl>
          <h3 className="tt-sub">Growing up</h3>
          <div className="tt-bookrow">
            {(['baby', 'child', 'teen'] as const).map((st) => (
              <figure key={st} className="tt-bookfig">
                <PetPortrait pet={pet(st)} size={84} silhouette={!seen(`${sp.id}:${st}`)} still={!seen(`${sp.id}:${st}`)} calm={calm} />
                <figcaption>{seen(`${sp.id}:${st}`) ? st[0].toUpperCase() + st.slice(1) : '???'}</figcaption>
              </figure>
            ))}
          </div>
          <h3 className="tt-sub">Grown-up forms</h3>
          <div className="tt-bookrow">
            {FORMS.map((f) => {
              const got = seen(`${sp.id}:${f}`);
              return (
                <figure key={f} className="tt-bookfig tt-bookfig--form">
                  <PetPortrait pet={pet('adult', f)} size={96} silhouette={!got} still={!got} calm={calm} expr={got ? 'happy' : 'normal'} />
                  <figcaption>
                    <b>{got ? sp.forms[f].name : '???'}</b>
                    <small>{got ? sp.forms[f].blurb : FORM_HINTS[f]}</small>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </Screen>
    );
  }
  return (
    <Screen title="Pet Book" subtitle={`${formsFound} of ${SPECIES.length * 4} grown-up forms discovered`} onBack={onBack}>
      <div className="tt-bookgrid">
        {SPECIES.map((sp) => {
          const unlocked = save.unlocked.includes(sp.id);
          const found = FORMS.filter((f) => seen(`${sp.id}:${f}`)).length;
          return (
            <button key={sp.id} type="button" className={`tt-bookcard${unlocked ? '' : ' is-locked'}`} onClick={() => setFocus(sp.id)} aria-label={`${sp.name}, ${found} of 4 forms`}>
              <PetPortrait pet={{ species: sp.id, stage: 'child', form: null, look: { palette: 0, pattern: 'none', eyes: 'round' }, wear: {} }} size={76} silhouette={!unlocked} still={!unlocked} calm={calm} />
              <b>{sp.name}</b>
              <small>
                {Array.from({ length: 4 }, (_, i) => (
                  <Icon key={i} name="star" size={13} className={i < found ? 'tt-on' : 'tt-off'} />
                ))}
              </small>
              {!unlocked && sp.unlock.kind === 'milestone' && <small className="tt-locked">{sp.unlock.label}</small>}
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

// ---- Memories ---------------------------------------------------------------------------------

export function MemoriesScreen({ save, calm, onBack }: { save: TinySave; calm: boolean; onBack: () => void }) {
  const [open, setOpen] = useState<MemorialEntry | null>(null);
  if (open) return <MemorialCard entry={open} calm={calm} onBack={() => setOpen(null)} />;
  return (
    <Screen title="Memories" subtitle="Every pet you've looked after" onBack={onBack}>
      {save.memorial.length === 0 ? (
        <div className="tt-card tt-empty">
          <Icon name="album" size={40} />
          <p>Your memory album is empty. Pets who retire to the Sunny Meadow, or who are no longer with us, are remembered here.</p>
        </div>
      ) : (
        <div className="tt-bookgrid">
          {save.memorial.map((m) => (
            <button key={m.id} type="button" className="tt-bookcard tt-memcard" onClick={() => setOpen(m)}>
              <PetPortrait pet={{ species: m.species, stage: m.stage === 'egg' ? 'baby' : m.stage, form: m.form, look: m.look, wear: m.wear }} size={76} still calm={calm} expr="happy" />
              <b>{m.name}</b>
              <small>{m.ending === 'retired' ? 'Sunny Meadow' : 'Remembered'} · {lifetimeText(m.ageMs)}</small>
            </button>
          ))}
        </div>
      )}
    </Screen>
  );
}

export function MemorialCard({ entry, calm, onBack, onNewPet }: { entry: MemorialEntry; calm: boolean; onBack: () => void; onNewPet?: () => void }) {
  const sp = speciesById(entry.species);
  const t = entry.totals;
  const formName = entry.form ? sp.forms[entry.form].name : null;
  const born = new Date(entry.bornAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
  const ended = new Date(entry.endedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
  return (
    <Screen title={entry.name} subtitle={entry.ending === 'retired' ? 'Living happily in the Sunny Meadow' : 'In loving memory'} onBack={onBack} className="tt-memorial">
      <div className="tt-card tt-memorial__card">
        <div className="tt-memorial__pic">
          <PetPortrait pet={{ species: entry.species, stage: entry.stage === 'egg' ? 'baby' : entry.stage, form: entry.form, look: entry.look, wear: entry.wear }} size={160} expr="happy" calm={calm} still={calm} />
        </div>
        <p className="tt-big">
          {entry.name} the {formName ?? sp.name}
        </p>
        <dl className="tt-status__facts">
          <dt>Lifetime</dt>
          <dd>
            {lifetimeText(entry.ageMs)} ({born} – {ended})
          </dd>
          <dt>Grew into</dt>
          <dd>{stageLabel(entry)}</dd>
          <dt>Friendship</dt>
          <dd>
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="heart" size={16} className={i < entry.bondLevel ? 'tt-heart-on' : 'tt-off'} />
            ))}
          </dd>
        </dl>
        <h3 className="tt-sub">Happy memories</h3>
        <ul className="tt-memlist">
          {t.meals + t.snacks > 0 && (
            <li>
              Shared {t.meals} meal{t.meals === 1 ? '' : 's'}
              {t.snacks > 0 && ` and ${t.snacks} snack${t.snacks === 1 ? '' : 's'}`}
            </li>
          )}
          {t.plays > 0 && <li>Played together {t.plays} time{t.plays === 1 ? '' : 's'}</li>}
          {t.cures > 0 && <li>Felt better with medicine {t.cures} time{t.cures === 1 ? '' : 's'}</li>}
          {t.pets > 0 && <li>Had {t.pets} cuddle{t.pets === 1 ? '' : 's'}</li>}
          {t.nightsLightsOff > 0 && <li>Slept soundly for {t.nightsLightsOff} night{t.nightsLightsOff === 1 ? '' : 's'}</li>}
          {entry.history
            .filter((h) => h.stage !== 'egg')
            .map((h) => (
              <li key={h.stage}>
                {h.stage === 'baby' ? 'Hatched' : `Became a ${h.stage === 'adult' && h.form ? sp.forms[h.form].name : h.stage}`} on {new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
              </li>
            ))}
        </ul>
        {onNewPet && (
          <Btn kind="go" icon="egg" onClick={onNewPet}>
            Start a new life
          </Btn>
        )}
      </div>
    </Screen>
  );
}

/** Shown when a Classic Mode pet has passed away. Calm, gentle and factual; never blames anyone. */
export function Farewell({ pet, calm, onContinue }: { pet: PetState; calm: boolean; onContinue: () => void }) {
  const [step, setStep] = useState(0);
  const sp = speciesById(pet.species);
  return (
    <div className="tt-farewell" role="dialog" aria-modal="true" aria-label={`Goodbye, ${pet.name}`}>
      <div className={`tt-farewell__sky${calm ? ' is-calm' : ''}`} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="tt-farewell__twinkle" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 70}%`, animationDelay: `${(i % 5) * 0.6}s` }} />
        ))}
      </div>
      <div className={`tt-farewell__pet${calm ? ' is-calm' : ''}`}>
        <PetPortrait pet={{ species: pet.species, stage: pet.stage, form: pet.form, look: pet.look, wear: pet.wear }} size={150} expr="asleep" asleep calm={calm} still={calm} />
        <span className="tt-farewell__star" aria-hidden="true">
          <Icon name="star" size={34} />
        </span>
      </div>
      <div className="tt-card tt-farewell__card">
        {step === 0 ? (
          <>
            <h2>Goodbye, {pet.name}</h2>
            <p>
              {pet.name} became very poorly after a long time without care, and has passed away peacefully. {pet.name} will always be a little star in your memory album.
            </p>
            <p className="tt-small">
              {pet.name} the {pet.form ? sp.forms[pet.form].name : sp.name} lived for {lifetimeText(pet.ageMs)}.
            </p>
            <Btn kind="go" icon="heart" onClick={() => setStep(1)}>
              Remember {pet.name}
            </Btn>
          </>
        ) : (
          <>
            <h2>Thank you for caring</h2>
            <p>Pets need food, cleaning, medicine and play every day. Whenever you're ready, a new egg is waiting.</p>
            <Btn kind="go" icon="album" onClick={onContinue}>
              See {pet.name}'s memories
            </Btn>
          </>
        )}
      </div>
    </div>
  );
}

// ---- Awards -----------------------------------------------------------------------------------

export function AwardsScreen({ save, onBack }: { save: TinySave; onBack: () => void }) {
  return (
    <Screen title="Awards" subtitle={`${save.achievements.length} of ${ACHIEVEMENTS.length} earned`} onBack={onBack} right={<Coins n={save.coins} />}>
      <div className="tt-awards">
        {ACHIEVEMENTS.map((a) => {
          const got = save.achievements.includes(a.id);
          return (
            <div key={a.id} className={`tt-award${got ? ' is-got' : ''}`}>
              <span className="tt-award__icon">
                <Icon name={got ? 'award' : 'lock'} size={26} />
              </span>
              <span>
                <b>{a.name}</b>
                <small>{a.text}</small>
              </span>
              <small className="tt-award__prize">
                <Icon name="coin" size={14} /> {a.coins}
              </small>
            </div>
          );
        })}
      </div>
    </Screen>
  );
}

// ---- Overlays ---------------------------------------------------------------------------------

export function AwayCard({ report, pet, calm, onClose }: { report: AwayReport; pet: PetState; calm: boolean; onClose: () => void }) {
  return (
    <div className="tt-sheet-back">
      <div className="tt-sheet tt-away" role="dialog" aria-modal="true" aria-label="While you were away">
        <PetPortrait pet={{ species: pet.species, stage: pet.stage === 'egg' ? 'baby' : pet.stage, form: pet.form, look: pet.look, wear: pet.wear }} size={110} expr={pet.asleep ? 'asleep' : pet.sick ? 'sick' : pet.needs.happy < 30 ? 'sad' : 'happy'} asleep={pet.asleep} calm={calm} egg={pet.stage === 'egg'} />
        <h2>While you were away</h2>
        <p className="tt-small">You were away for {awayText(report.awayMs)}.</p>
        <ul className="tt-awaylist">
          {report.lines.map((l, i) => (
            <li key={i}>
              <Icon name={l.icon as Parameters<typeof Icon>[0]['name']} size={20} />
              {l.text}
            </li>
          ))}
        </ul>
        <Btn kind="go" icon="heart" onClick={onClose}>
          {pet.passed ? 'Continue' : `Hello, ${pet.name}!`}
        </Btn>
      </div>
    </div>
  );
}

export function GrowCard({ pet, stage, why, calm, onClose }: { pet: PetState; stage: Stage; why?: string; calm: boolean; onClose: () => void }) {
  const sp = speciesById(pet.species);
  const form = stage === 'adult' ? pet.form : null;
  const title = stage === 'baby' ? `${pet.name} hatched!` : stage === 'adult' && form ? `${pet.name} became ${sp.forms[form].name}!` : stage === 'senior' ? `${pet.name} is now a wise Senior` : `${pet.name} grew into a ${stage}!`;
  return (
    <div className="tt-sheet-back">
      <div className={`tt-sheet tt-grow${calm ? ' is-calm' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="tt-grow__rays" aria-hidden="true" />
        <PetPortrait pet={{ species: pet.species, stage, form, look: pet.look, wear: pet.wear }} size={180} expr="love" calm={calm} />
        <h2>{title}</h2>
        {form && <p className="tt-big">{sp.forms[form].blurb}</p>}
        {why && <p>{why}</p>}
        {stage === 'baby' && <p>Babies need lots of care: feed it, keep it clean and let it nap. Tap it to say hello!</p>}
        {stage === 'senior' && <p>Seniors move a little slower and love calm days. They don't pass away from age: keep caring for {pet.name} as long as you like.</p>}
        <Btn kind="go" icon="star" onClick={onClose}>
          Hooray!
        </Btn>
      </div>
    </div>
  );
}

export function RetireCard({ pet, calm, onYes, onNo }: { pet: PetState; calm: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div className="tt-sheet-back" onClick={onNo}>
      <div className="tt-sheet tt-confirm" role="dialog" aria-modal="true" aria-label="Sunny Meadow" onClick={(e) => e.stopPropagation()}>
        <PetPortrait pet={{ species: pet.species, stage: pet.stage, form: pet.form, look: pet.look, wear: pet.wear }} size={120} expr="happy" calm={calm} />
        <h2>Retire to the Sunny Meadow?</h2>
        <p>
          {pet.name} has had a wonderful long life. In the Sunny Meadow, wise old pets relax in the sunshine with friends forever. {pet.name} will go into your memory album, and you can start a new egg.
        </p>
        <p className="tt-small">You don't have to: seniors can stay with you as long as you like.</p>
        <div className="tt-row">
          <Btn kind="ghost" onClick={onNo}>
            Stay with me
          </Btn>
          <Btn kind="go" icon="sun" onClick={onYes}>
            Off to the meadow!
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ---- Settings and the Grown-ups gate ---------------------------------------------------------

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** The same grown-up check the hub uses: a spelled-out multiplication question on a keypad. */
export function GrownUpGate({ onPass, onCancel, random = Math.random }: { onPass: () => void; onCancel: () => void; random?: () => number }) {
  const make = () => {
    const a = 6 + Math.floor(random() * 7);
    const b = 6 + Math.floor(random() * 7);
    return { text: `What is ${WORDS[a]} times ${WORDS[b]}?`, answer: a * b };
  };
  const [q, setQ] = useState(make);
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);
  const press = (k: string) => {
    setWrong(false);
    if (k === 'C') setInput('');
    else if (k === '<') setInput((v) => v.slice(0, -1));
    else setInput((v) => (v.length >= 3 ? v : v + k));
  };
  const submit = () => {
    if (input !== '' && Number(input) === q.answer) onPass();
    else {
      setWrong(true);
      setInput('');
      setQ(make());
    }
  };
  return (
    <div className="tt-sheet-back">
      <div className="tt-sheet tt-gate" role="dialog" aria-modal="true" aria-label="Grown-ups only">
        <span className="tt-gate__badge">
          <Icon name="lock" size={30} />
        </span>
        <h2>Grown-ups only</h2>
        <p className="tt-gate__q" aria-live="polite">
          {q.text}
        </p>
        <output className={`tt-gate__display${wrong ? ' is-wrong' : ''}`} aria-label="Your answer">
          {input || '?'}
        </output>
        {wrong && <p role="alert">Not quite. Here's a new one.</p>}
        <div className="tt-keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<'].map((k) => (
            <button key={k} type="button" onClick={() => press(k)} aria-label={k === '<' ? 'Delete' : k === 'C' ? 'Clear' : k}>
              {k === '<' ? '⌫' : k}
            </button>
          ))}
        </div>
        <div className="tt-row">
          <Btn kind="ghost" onClick={onCancel}>
            Cancel
          </Btn>
          <Btn kind="go" icon="check" onClick={submit} disabled={!input}>
            Enter
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function SettingsScreen({ save, hubMusic, hubSound, calm, onBack, onMusic, onSound, onGrownUps }: { save: TinySave; hubMusic: boolean; hubSound: boolean; calm: boolean; onBack: () => void; onMusic: (v: boolean) => void; onSound: (v: boolean) => void; onGrownUps: () => void }) {
  return (
    <Screen title="Settings" onBack={onBack}>
      <div className="tt-card tt-settings">
        <Toggle label="Music" on={save.settings.musicOn && hubMusic} disabled={!hubMusic} onChange={onMusic} hint={hubMusic ? 'Cheerful tunes by day, a lullaby at night' : 'Turned off by a grown-up'} />
        <Toggle label="Sounds" on={save.settings.soundOn && hubSound} disabled={!hubSound} onChange={onSound} hint={hubSound ? 'Your pet\'s voice and care sounds' : 'Turned off by a grown-up'} />
        <p className="tt-hint">{calm ? 'Calm motion is on (set by a grown-up).' : 'A grown-up can turn on calm motion in the hub\'s Grown-ups area.'}</p>
        <div className="tt-settings__mode">
          <span>
            <b>Care mode: {save.mode === 'classic' ? 'Classic' : 'Gentle'}</b>
            <small>{save.mode === 'classic' ? 'Pets can pass away after a long time without care.' : 'Pets always recover with care.'}</small>
          </span>
          <Btn kind="soft" icon="lock" onClick={onGrownUps}>
            Grown-ups
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

export function GrownUpsPanel({ save, onClose, onMode, onPace }: { save: TinySave; onClose: () => void; onMode: (m: CareMode) => void; onPace: (p: LifePace) => void }) {
  const [pending, setPending] = useState<CareMode | null>(null);
  return (
    <div className="tt-sheet-back">
      <div className="tt-sheet tt-sheet--wide tt-grownups" role="dialog" aria-modal="true" aria-label="Grown-ups settings">
        <div className="tt-sheet__head">
          <h2>Grown-ups settings</h2>
          <button type="button" className="tt-iconbtn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="tt-sheet__body">
          <h3 className="tt-sub">Care mode</h3>
          <div className="tt-modes">
            <button type="button" className={`tt-mode${save.mode === 'classic' ? ' is-on' : ''}`} onClick={() => save.mode !== 'classic' && setPending('classic')} aria-pressed={save.mode === 'classic'}>
              <b>Classic Mode</b>
              <small>The original virtual pet experience. Needs keep changing while the game is closed. A pet left with no care for roughly two to three days, or with untreated illness, can pass away permanently. It is shown gently, with a memory album, and never blames the child. Pets never pass away from age alone.</small>
            </button>
            <button type="button" className={`tt-mode${save.mode === 'gentle' ? ' is-on' : ''}`} onClick={() => save.mode !== 'gentle' && setPending('gentle')} aria-pressed={save.mode === 'gentle'}>
              <b>Gentle Mode</b>
              <small>All the same care: hunger, messes, sickness, medicine and sleep. But a neglected pet never passes away: it rests until it is cared for, then recovers. Good for younger children.</small>
            </button>
          </div>
          <h3 className="tt-sub">Life pace</h3>
          <div className="tt-modes">
            <button type="button" className={`tt-mode${save.pace === 'normal' ? ' is-on' : ''}`} onClick={() => onPace('normal')} aria-pressed={save.pace === 'normal'}>
              <b>Normal</b>
              <small>Hatches in a minute; child after 2 hours, teen after a day, adult after 3 days, senior after about 10 days.</small>
            </button>
            <button type="button" className={`tt-mode${save.pace === 'relaxed' ? ' is-on' : ''}`} onClick={() => onPace('relaxed')} aria-pressed={save.pace === 'relaxed'}>
              <b>Relaxed</b>
              <small>Each life stage lasts twice as long, for more time to enjoy every stage. Needs change at the same speed.</small>
            </button>
          </div>
          <p className="tt-small">These settings are saved for this child only. Notifications, ads, purchases and daily streaks are never used.</p>
        </div>
        {pending && (
          <div className="tt-sheet-back">
            <div className="tt-sheet tt-confirm" role="dialog" aria-modal="true" aria-label="Change care mode?">
              <h2>Switch to {pending === 'classic' ? 'Classic' : 'Gentle'} Mode?</h2>
              <p>{pending === 'classic' ? 'From now on, a pet left without care for a few days can pass away permanently.' : 'From now on, pets will rest and recover instead of passing away.'} This applies to the current pet and future pets, and the child will see the new mode in Settings.</p>
              <div className="tt-row">
                <Btn kind="ghost" onClick={() => setPending(null)}>
                  Cancel
                </Btn>
                <Btn
                  kind="go"
                  icon="check"
                  onClick={() => {
                    onMode(pending);
                    setPending(null);
                  }}
                >
                  Switch mode
                </Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
