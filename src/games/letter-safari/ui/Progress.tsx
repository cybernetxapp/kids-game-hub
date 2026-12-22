import { checkGateAnswer, createGateQuestion, GATE_LENGTH } from '@game-sdk';
import { useEffect, useMemo, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { ANIMALS } from '../data/animals';
import { LETTERS } from '../data/letters';
import { PHONEMES } from '../data/phonemes';
import { WORDS } from '../data/words';
import { AnimalArt } from '../art/animals';
import { letterState, skillState } from '../engine/mastery';
import { lettersNeedingPractice } from '../engine/planner';
import { totalStars } from '../engine/progress';
import { SKILLS, type Difficulty, type SafariSave, type SkillId } from '../engine/types';
import { Icon, RoundButton } from './kit';
import { Growth, TopBar } from './Screens';

/**
 * Progress: an encouraging view for the child (a growing letter garden and their animals) and,
 * behind a grown-ups question, a plain overview with settings. It reports what the child has
 * practised in this game only; it makes no claims about reading ability.
 */

export function Progress({ save, audio, nickname, onHome, onSettings, onReset }: { save: SafariSave; audio: SafariAudio; nickname: string; onHome: () => void; onSettings: (patch: Partial<Pick<SafariSave, 'difficulty' | 'slow' | 'openAll'>>) => void; onReset: () => void }) {
  const [grownUps, setGrownUps] = useState<'closed' | 'gate' | 'open'>('closed');
  const states = useMemo(() => LETTERS.map((l) => letterState(save, l.id)), [save]);
  const confident = states.filter((s) => s === 'confident').length;
  const growing = states.filter((s) => s === 'learning' || s === 'practising').length;

  const stars = totalStars(save);
  useEffect(() => {
    if (stars > 0) void audio.say([line('well-done-stars')]);
  }, [audio, stars]);

  if (grownUps === 'gate') return <GrownUpGate onPass={() => setGrownUps('open')} onCancel={() => setGrownUps('closed')} />;
  if (grownUps === 'open') return <GrownUps save={save} audio={audio} nickname={nickname} onBack={() => setGrownUps('closed')} onSettings={onSettings} onReset={onReset} />;

  return (
    <div className="ls-progress">
      <TopBar save={save} onHome={onHome} title="My Safari">
        <RoundButton icon="grownups" label="Grown-ups" size="sm" onClick={() => setGrownUps('gate')} />
      </TopBar>
      <div className="ls-progress__body">
        <section className="ls-progress__garden" aria-label="Letter garden">
          <h2>My letter garden</h2>
          <p className="ls-progress__big">
            {confident > 0 ? `${confident} ${confident === 1 ? 'letter' : 'letters'} in full bloom!` : growing > 0 ? `${growing} ${growing === 1 ? 'letter is' : 'letters are'} growing!` : 'Plant your first letter on a safari mission!'}
          </p>
          <div className="ls-garden">
            {LETTERS.map((l, i) => (
              <span key={l.id} className={`ls-garden__plant is-${states[i]}`}>
                <Growth state={states[i]} />
                <b>{l.lower}</b>
              </span>
            ))}
          </div>
        </section>
        <section className="ls-progress__animals" aria-label="Animals">
          <h2>{save.discovered.length} {save.discovered.length === 1 ? 'animal' : 'animals'} found</h2>
          <div className="ls-progress__row">
            {save.discovered.slice(-8).map((id) => (
              <span key={id} className="ls-progress__animal"><AnimalArt id={id} behaviour="idle" /></span>
            ))}
            {save.discovered.length === 0 && <p>Your animals will appear here.</p>}
          </div>
          <p className="ls-progress__stars"><Icon name="star" size={26} /> {stars} safari {stars === 1 ? 'star' : 'stars'}</p>
        </section>
      </div>
    </div>
  );
}

// ---- Grown-ups gate -----------------------------------------------------------------------------

function GrownUpGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [q, setQ] = useState(() => createGateQuestion());
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  function press(d: string) {
    const next = typed + d;
    setTyped(next);
    setWrong(false);
    if (next.length === GATE_LENGTH) {
      if (checkGateAnswer(q, next)) onPass();
      else {
        setWrong(true);
        setTyped('');
        setQ(createGateQuestion());
      }
    }
  }
  return (
    <div className="ls-gate" role="dialog" aria-modal="true" aria-label="Grown-ups only">
      <div className="ls-gate__card">
        <h2>Grown-ups only</h2>
        <p>Type these numbers:</p>
        <p className="ls-gate__q" aria-live="polite">{q.text}</p>
        <output className={`ls-gate__out${wrong ? ' is-wrong' : ''}`} aria-label="Your answer">{typed || ' '}</output>
        {wrong && <p role="alert">Not quite. Here's a new one.</p>}
        <div className="ls-gate__keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
            <button key={d} type="button" onClick={() => press(d)}>{d}</button>
          ))}
        </div>
        <button type="button" className="ls-gate__cancel" onClick={onCancel}>Back</button>
      </div>
    </div>
  );
}

// ---- Grown-ups overview and settings ------------------------------------------------------------

const SKILL_NAMES: Record<SkillId, string> = {
  upper: 'Capital',
  lower: 'Small',
  name: 'Name',
  sound: 'Sound',
  firstSound: 'In words',
  trace: 'Writing',
};
const STATE_TEXT = { 'not-introduced': 'Not started', learning: 'Learning', practising: 'Practising', confident: 'Confident' } as const;

const DIFFICULTY_INFO: Record<Difficulty, { name: string; text: string }> = {
  beginner: { name: 'Beginner', text: 'Two choices, every picture named aloud, more demonstrations. No look-alike letters.' },
  standard: { name: 'Standard', text: 'Three or four choices. Look-alike letters (b/d, p/q) appear once a letter is going well.' },
  challenge: { name: 'Challenge', text: 'Four choices, look-alike letters, sound-alike pictures and a word-building step in every mission.' },
};

function GrownUps({ save, audio, nickname, onBack, onSettings, onReset }: { save: SafariSave; audio: SafariAudio; nickname: string; onBack: () => void; onSettings: (patch: Partial<Pick<SafariSave, 'difficulty' | 'slow' | 'openAll'>>) => void; onReset: () => void }) {
  const [confirm, setConfirm] = useState(0);
  const now = Date.now();
  const states = LETTERS.map((l) => letterState(save, l.id));
  const count = (s: string) => states.filter((x) => x === s).length;
  const sounds = LETTERS.filter((l) => ['practising', 'confident'].includes(skillState(save.skills[l.id]?.sound))).map((l) => l.lower);
  const blended = WORDS.filter((w) => (save.words[w.id]?.blended ?? 0) > 0 || (save.words[w.id]?.built ?? 0) > 0).map((w) => w.text);
  const practiseNext = lettersNeedingPractice(save, now);
  const rate = save.totalAnswers ? Math.round((save.firstTryAnswers / save.totalAnswers) * 100) : null;

  return (
    <div className="ls-grown">
      <div className="ls-grown__bar">
        <RoundButton icon="back" label="Back" size="sm" onClick={onBack} />
        <h1>Letter Safari: {nickname}'s progress</h1>
      </div>
      <div className="ls-grown__body">
        <section className="ls-grown__summary">
          <div><b>{count('confident')}</b> letters confident</div>
          <div><b>{count('practising')}</b> practising</div>
          <div><b>{count('learning')}</b> learning</div>
          <div><b>{sounds.length}</b> letter sounds recognised</div>
          <div><b>{save.discovered.length}</b> / {ANIMALS.length} animals</div>
          <div><b>{blended.length}</b> words blended</div>
        </section>
        <p className="ls-grown__note">
          This shows what {nickname} has practised in Letter Safari on this device. "Confident" means a skill has been answered correctly the first time on several
          separate occasions, spaced out over days. It is a guide to practice, not an assessment of reading.
          {rate !== null && ` Answers right first time so far: ${rate}%.`}
        </p>
        {practiseNext.length > 0 && (
          <p className="ls-grown__next">
            <b>Coming back for extra practice:</b> {practiseNext.map((l) => l.toUpperCase()).join(', ')}. The game mixes these into missions and Ranger Patrol automatically.
          </p>
        )}
        {blended.length > 0 && (
          <p className="ls-grown__next">
            <b>Words blended or built:</b> {blended.join(', ')}
          </p>
        )}

        <section aria-label="Letters in detail">
          <h2>Letters in detail</h2>
          <div className="ls-grown__table" role="table">
            <div className="ls-grown__tr ls-grown__th" role="row">
              <span role="columnheader">Letter</span>
              {SKILLS.map((s) => <span key={s} role="columnheader">{SKILL_NAMES[s]}</span>)}
            </div>
            {LETTERS.map((l, i) => (
              <div key={l.id} className="ls-grown__tr" role="row">
                <span role="cell" className="ls-grown__letter">
                  {l.upper}{l.lower} <Growth state={states[i]} />
                </span>
                {SKILLS.map((s) => {
                  const st = skillState(save.skills[l.id]?.[s]);
                  return <span key={s} role="cell" className={`ls-dot is-${st}`} title={STATE_TEXT[st]} aria-label={`${SKILL_NAMES[s]}: ${STATE_TEXT[st]}`} />;
                })}
              </div>
            ))}
          </div>
          <div className="ls-grown__legend">
            {(['not-introduced', 'learning', 'practising', 'confident'] as const).map((s) => (
              <span key={s}><i className={`ls-dot is-${s}`} /> {STATE_TEXT[s]}</span>
            ))}
          </div>
        </section>

        <section aria-label="Settings">
          <h2>Difficulty</h2>
          <div className="ls-grown__diff">
            {(Object.keys(DIFFICULTY_INFO) as Difficulty[]).map((d) => (
              <button key={d} type="button" className={save.difficulty === d ? 'is-on' : ''} aria-pressed={save.difficulty === d} onClick={() => onSettings({ difficulty: d })}>
                <b>{DIFFICULTY_INFO[d].name}</b>
                <span>{DIFFICULTY_INFO[d].text}</span>
              </button>
            ))}
          </div>
          <p className="ls-grown__note">No setting ever locks anything away. There are no timers and no lives.</p>
          <label className="ls-grown__toggle">
            <input type="checkbox" checked={save.slow} onChange={(e) => onSettings({ slow: e.target.checked })} />
            Slower animations and longer pauses between sounds
          </label>
          <label className="ls-grown__toggle">
            <input type="checkbox" checked={save.openAll} onChange={(e) => onSettings({ openAll: e.target.checked })} />
            Open every place on the map now (instead of after a few missions)
          </label>
          <p className="ls-grown__note">Sound, music and calm motion follow the Kids Game Hub settings.</p>
        </section>

        <section aria-label="Sound check">
          <h2>Sound check</h2>
          <p className="ls-grown__note">
            Every letter sound, as the game teaches it: pure sounds with no added "uh". They are cut from recordings of real words. The voice is a built-in
            computer voice with an American accent, so a few vowels differ slightly from New Zealand speech (for example the short o).
          </p>
          <div className="ls-soundcheck">
            {PHONEMES.filter((p) => !p.future).map((p) => (
              <button key={p.id} type="button" onClick={() => void audio.say([`snd-${p.id}`, { pause: 300 }, `snd-${p.id}`])}>
                <b>{p.label}</b> <small>{p.ipa}</small>
              </button>
            ))}
          </div>
          <div className="ls-soundcheck">
            {LETTERS.map((l) => (
              <button key={l.id} type="button" onClick={() => void audio.say([`name-${l.id}`])}>
                <b>{l.upper}</b> <small>name</small>
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Reset">
          <h2>Start again</h2>
          {confirm === 0 && <button type="button" className="ls-grown__danger" onClick={() => setConfirm(1)}>Clear {nickname}'s Letter Safari progress…</button>}
          {confirm === 1 && (
            <div className="ls-grown__confirm">
              <p>This removes all of {nickname}'s letters, animals, stars and camp in Letter Safari. Other children and other games are not affected. It cannot be undone.</p>
              <button type="button" className="ls-grown__danger" onClick={() => { setConfirm(0); onReset(); }}>Yes, clear it</button>
              <button type="button" onClick={() => setConfirm(0)}>Keep it</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
