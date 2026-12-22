import { useState } from 'react';
import { abilityById } from '../data/abilities';
import { CLASSES } from '../data/classes';
import { PLAYABLE, SPECIES_BY_ID } from '../data/species';
import { insectStats, loadoutFor, MAX_LEVEL, MILESTONES, UNLOCK_LEVEL, xpToNext } from '../engine/rules';
import { skillWaiting, unlockDescription, unlockProgress, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { AbilityIcon, Bar, Btn, Screen, StatBars } from './kit';

/** My Bugs: one big bug to look at, and a tile for every other one. Tap a tile to see it big. */
export function BugsScreen({ save, onBack, onOpen, onChoose }: { save: BugSave; onBack: () => void; onOpen: (id: string) => void; onChoose: (id: string) => void }) {
  const [focus, setFocus] = useState(save.selected);
  const sp = SPECIES_BY_ID.get(focus)!;
  const rec = save.insects[focus];
  const chosen = save.selected === focus;
  const unlock = sp.playable!.unlock;
  const [have, need] = unlockProgress(save, unlock);
  return (
    <Screen title="My Bugs" subtitle={`${Object.keys(save.insects).length} of ${PLAYABLE.length} collected`} onBack={onBack} className="bb-bugs">
      <div className="bb-two">
        <div className="bb-two__left" style={{ ['--c' as string]: rec ? CLASSES[sp.cls].light : '#dfe3ee' }}>
          <span className="bb-fitpic" data-count={1}>
            <InsectPic species={focus} size={380} height={270} look={rec?.look} silhouette={rec ? undefined : '#3A3456'} fit />
          </span>
          {rec ? (
            <>
              <h3 className="bb-two__name">
                {sp.name} <span className="bb-lvlnum bb-lvlnum--small">Lv {rec.level}</span>
              </h3>
              <div className="bb-two__actions">
                <Btn kind={chosen ? 'soft' : 'go'} icon={chosen ? 'check' : 'play'} disabled={chosen} onClick={() => onChoose(focus)} label={chosen ? `${sp.name} is chosen` : `Choose ${sp.name}`}>
                  {chosen ? 'Chosen' : 'Choose'}
                </Btn>
                <Btn kind="plain" icon="power" onClick={() => onOpen(focus)} label={`${sp.name}, level ${rec.level}. See details${skillWaiting(save, focus) ? ' and choose a skill' : ''}`}>
                  Moves
                  {skillWaiting(save, focus) && <span className="bb-dot" aria-hidden />}
                </Btn>
              </div>
            </>
          ) : (
            <>
              <h3 className="bb-two__name">Mystery bug!</h3>
              <p className="bb-two__how">{unlockDescription(unlock)}</p>
              {need > 1 && <Bar value={have} max={need} color="#FFC23A" label={`Unlock progress: ${have} of ${need}`} />}
            </>
          )}
        </div>
        <div className="bb-two__right">
          <div className="bb-grid">
            {PLAYABLE.map((p) => {
              const r = save.insects[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`bb-card${r ? '' : ' is-locked'}${focus === p.id ? ' is-selected' : ''}`}
                  aria-pressed={focus === p.id}
                  aria-label={r ? `${p.name}, level ${r.level}` : `Locked bug. ${unlockDescription(p.playable!.unlock)}`}
                  onClick={() => setFocus(p.id)}
                >
                  <InsectPic species={p.id} size={104} height={72} look={r?.look} silhouette={r ? undefined : '#3A3456'} fit />
                  <span className="bb-card__name">{r ? p.name : '???'}</span>
                  {save.selected === p.id && <Icon name="check" size={18} className="bb-card__check" />}
                  {save.fresh.includes(p.id) && <span className="bb-new">New!</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Screen>
  );
}

export type BugTab = 'moves' | 'skills' | 'stats';
const TAB_NAMES: Record<BugTab, string> = { moves: 'Moves', skills: 'Skills', stats: 'Strength' };

export function BugDetail({
  save,
  id,
  startTab = 'moves',
  calm,
  onBack,
  onChoose,
  onSkill,
  onResetSkills,
  onDressUp,
  onBook,
}: {
  save: BugSave;
  id: string;
  startTab?: BugTab;
  calm: boolean;
  onBack: () => void;
  onChoose: () => void;
  onSkill: (row: number, opt: 0 | 1) => void;
  onResetSkills: () => void;
  onDressUp: () => void;
  onBook: () => void;
}) {
  const sp = SPECIES_BY_ID.get(id)!;
  const rec = save.insects[id];
  const [tab, setTab] = useState<BugTab>(startTab);
  const [demo, setDemo] = useState<{ heavy: boolean; at: number } | null>(null);
  if (!rec) return null;
  const cls = CLASSES[sp.cls];
  const reward = MILESTONES.find((m) => m.level > rec.level);
  const lo = loadoutFor(sp, rec.level, rec.tree);
  const sel = save.selected === id;
  const pose = () => {
    const dt = demo ? (performance.now() - demo.at) / 1000 : 9;
    return dt < 1.5 ? { attack: (dt % 0.5) / 0.5, heavy: demo!.heavy } : {};
  };
  return (
    <Screen title={sp.name} onBack={onBack} className="bb-detail">
      <div className="bb-two">
        <div className="bb-two__left" style={{ ['--c' as string]: cls.light }}>
          <button type="button" className="bb-fitpic" data-count={1} onClick={() => setDemo({ heavy: !demo?.heavy, at: performance.now() })} aria-label={`${sp.name}. Tap to see it attack`}>
            <InsectPic species={id} size={380} height={270} animate={!calm || !!demo} look={rec.look} pose={pose} fit />
          </button>
          <div className="bb-detail__lvl">
            <span className="bb-lvlnum">Lv {rec.level}</span>
            <Bar value={rec.level >= MAX_LEVEL ? 1 : rec.xp} max={rec.level >= MAX_LEVEL ? 1 : xpToNext(rec.level)} color="#8A5AE0" label="Experience" />
          </div>
          <div className="bb-two__actions">
            {!sel && (
              <Btn kind="go" icon="play" onClick={onChoose}>
                Choose
              </Btn>
            )}
            <Btn kind="plain" icon="hat" onClick={onDressUp}>
              Dress up
            </Btn>
            <Btn kind="plain" icon="book" onClick={onBook}>
              Facts
            </Btn>
          </div>
        </div>
        <div className="bb-two__right">
          <div className="bb-tabs" role="tablist">
            {(['moves', 'skills', 'stats'] as BugTab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={`bb-tab${tab === t ? ' is-on' : ''}`} onClick={() => setTab(t)}>
                {TAB_NAMES[t]}
                {t === 'skills' && skillWaiting(save, id) && <span className="bb-dot" aria-label="Skill to choose" />}
              </button>
            ))}
          </div>
          {tab === 'stats' && (
            <div className="bb-panel">
              <p className="bb-detail__role">{cls.tagline}</p>
              <StatBars s={insectStats(sp, rec.level, rec.tree)} />
              <div className="bb-record">
                <div>
                  <b>{rec.wins}</b>
                  <small>{rec.wins === 1 ? 'Win' : 'Wins'}</small>
                </div>
                <div>
                  <b>{rec.bossWins}</b>
                  <small>Champions beaten</small>
                </div>
              </div>
              {reward && (
                <p className="bb-detail__next">
                  <span className="bb-lvlnum bb-lvlnum--small">Lv {reward.level}</span> {reward.text}
                </p>
              )}
            </div>
          )}
          {tab === 'moves' && (
            <div className="bb-panel bb-moves">
              <Move icon="power" color={cls.color} name="Attack" text={`Tap to ${cls.basic.anim === 'spit' ? 'spray' : cls.basic.anim === 'ram' ? 'ram' : cls.basic.anim === 'slash' ? 'slash' : cls.basic.anim === 'dart' ? 'dart in' : cls.basic.anim === 'sting' ? 'sting' : 'bite'}. Keep tapping for a combo!`} />
              <Move icon="combo" color={cls.color} name={cls.heavy.name} text={cls.heavy.description} />
              <Move icon="dash" color={cls.color} name={sp.playable!.dodge?.name ?? cls.dodge.name} text={sp.playable!.dodge?.description ?? cls.dodge.description} />
              {(['special1', 'defense', 'special2'] as const).map((slot) => {
                const ab = lo[slot] ?? abilityById(sp.playable![slot]);
                const locked = rec.level < UNLOCK_LEVEL[slot];
                return <Move key={slot} icon={ab.icon} color={sp.playable!.fxColor} locked={locked} name={ab.name} text={locked ? `Unlocks at level ${UNLOCK_LEVEL[slot]}.` : ab.description} />;
              })}
            </div>
          )}
          {tab === 'skills' && (
            <div className="bb-panel bb-skills">
              <p className="bb-note">Pick one in each row. You can swap any time!</p>
              {cls.tree.map((row) => {
                const locked = rec.level < row.level;
                return (
                  <div key={row.level} className={`bb-skillrow${locked ? ' is-locked' : ''}`}>
                    <div className="bb-skillrow__head">
                      <span className="bb-lvlnum bb-lvlnum--small">Lv {row.level}</span>
                      <b>{row.title}</b>
                      {locked && <Icon name="lock" size={16} />}
                    </div>
                    <div className="bb-skillrow__opts">
                      {row.options.map((o, i) => {
                        const on = rec.tree[row.level] === i;
                        return (
                          <button key={o.id} type="button" className={`bb-skill${on ? ' is-on' : ''}`} disabled={locked} aria-pressed={on} onClick={() => onSkill(row.level, i as 0 | 1)}>
                            <AbilityIcon icon={o.icon} color={cls.color} size={36} locked={locked} />
                            <span>
                              <b>{o.name}</b>
                              <small>{o.description}</small>
                            </span>
                            {on && <Icon name="check" size={18} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {Object.keys(rec.tree).length > 0 && (
                <Btn small kind="soft" icon="retry" onClick={onResetSkills}>
                  Start again
                </Btn>
              )}
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}

function Move({ icon, color, name, text, locked }: { icon: string; color: string; name: string; text: string; locked?: boolean }) {
  return (
    <div className={`bb-move${locked ? ' is-locked' : ''}`}>
      <AbilityIcon icon={icon} color={color} size={40} locked={locked} />
      <div>
        <b>{name}</b>
        <p>{text}</p>
      </div>
    </div>
  );
}
