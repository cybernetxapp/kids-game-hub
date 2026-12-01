import { useState } from 'react';
import { abilityById } from '../data/abilities';
import { CLASSES, CLASS_IDS, type ClassId } from '../data/classes';
import { PLAYABLE, SPECIES_BY_ID } from '../data/species';
import { insectStats, loadoutFor, MAX_LEVEL, MILESTONES, UNLOCK_LEVEL, xpToNext, powerScore } from '../engine/rules';
import { unlockDescription, unlockProgress, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { AbilityIcon, Bar, Btn, ClassBadge, RarityBadge, Screen, StatBars } from './kit';

export function BugsScreen({ save, onBack, onOpen, onChoose }: { save: BugSave; onBack: () => void; onOpen: (id: string) => void; onChoose: (id: string) => void }) {
  const [filter, setFilter] = useState<ClassId | 'all'>('all');
  const [lockedInfo, setLockedInfo] = useState<string | null>(null);
  const list = PLAYABLE.filter((p) => filter === 'all' || p.cls === filter);
  const info = lockedInfo ? SPECIES_BY_ID.get(lockedInfo) : null;
  return (
    <Screen title="My Bugs" subtitle={`${Object.keys(save.insects).length} of ${PLAYABLE.length} collected`} onBack={onBack} className="bb-bugs">
      <div className="bb-filters" role="tablist" aria-label="Filter by class">
        <button type="button" role="tab" aria-selected={filter === 'all'} className={`bb-filter${filter === 'all' ? ' is-on' : ''}`} onClick={() => setFilter('all')}>
          All
        </button>
        {CLASS_IDS.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={filter === c} className={`bb-filter${filter === c ? ' is-on' : ''}`} style={{ ['--f' as string]: CLASSES[c].color }} onClick={() => setFilter(c)}>
            <Icon name={CLASSES[c].icon} size={16} /> {CLASSES[c].name}
          </button>
        ))}
      </div>
      <div className="bb-grid">
        {list.map((sp) => {
          const rec = save.insects[sp.id];
          if (!rec) {
            const [have, need] = unlockProgress(save, sp.playable!.unlock);
            return (
              <button key={sp.id} type="button" className="bb-card is-locked" onClick={() => setLockedInfo(sp.id)} aria-label={`Locked bug. ${unlockDescription(sp.playable!.unlock)}`}>
                <InsectPic species={sp.id} size={120} height={78} silhouette="#3A3456" />
                <span className="bb-card__name">???</span>
                <ClassBadge cls={sp.cls} small />
                <span className="bb-card__unlock">{unlockDescription(sp.playable!.unlock)}</span>
                {need > 1 && <Bar value={have} max={need} color="#FFC23A" thin label="Unlock progress" />}
              </button>
            );
          }
          const sel = save.selected === sp.id;
          return (
            <div key={sp.id} className={`bb-card${sel ? ' is-selected' : ''}`} style={{ ['--c' as string]: CLASSES[sp.cls].light }}>
              <button type="button" className="bb-card__open" onClick={() => onOpen(sp.id)} aria-label={`${sp.name}, level ${rec.level}. See details`}>
                <InsectPic species={sp.id} size={120} height={78} look={rec.look} />
                <span className="bb-card__name">{sp.name}</span>
                <span className="bb-card__row">
                  <ClassBadge cls={sp.cls} small />
                  <span className="bb-card__lvl">Lv {rec.level}</span>
                </span>
                <RarityBadge rarity={sp.rarity} />
                {save.fresh.includes(sp.id) && <span className="bb-new">New!</span>}
              </button>
              <Btn small kind={sel ? 'soft' : 'go'} icon={sel ? 'check' : 'play'} disabled={sel} onClick={() => onChoose(sp.id)} label={sel ? `${sp.name} is chosen` : `Choose ${sp.name}`}>
                {sel ? 'Chosen' : 'Choose'}
              </Btn>
            </div>
          );
        })}
      </div>
      {info && (
        <div className="bb-modal" role="dialog" aria-modal="true" aria-label="Locked bug">
          <div className="bb-modal__card">
            <InsectPic species={info.id} size={200} height={120} silhouette="#3A3456" />
            <h3 className="bb-modal__title">A mystery {CLASSES[info.cls].name.toLowerCase()} bug!</h3>
            <p className="bb-modal__body">
              <b>How to unlock:</b> {unlockDescription(info.playable!.unlock)}
            </p>
            {(() => {
              const [have, need] = unlockProgress(save, info.playable!.unlock);
              return need > 1 ? (
                <div className="bb-modal__body">
                  <Bar value={have} max={need} color="#FFC23A" label="Unlock progress" />
                  <small>
                    {have} / {need}
                  </small>
                </div>
              ) : null;
            })()}
            <div className="bb-modal__actions">
              <Btn kind="go" onClick={() => setLockedInfo(null)}>
                OK!
              </Btn>
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}

type Tab = 'stats' | 'moves' | 'skills' | 'record';

export function BugDetail({
  save,
  id,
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
  const [tab, setTab] = useState<Tab>('stats');
  const [demo, setDemo] = useState<{ kind: 'attack' | 'heavy' | 'windup' | 'victory'; at: number } | null>(null);
  if (!rec) return null;
  const cls = CLASSES[sp.cls];
  const stats = insectStats(sp, rec.level, rec.tree);
  const nextStats = rec.level < MAX_LEVEL ? insectStats(sp, rec.level + 1, rec.tree) : undefined;
  const lo = loadoutFor(sp, rec.level, rec.tree);
  const sel = save.selected === id;
  const start = performance.now();
  void start;
  const play = (kind: 'attack' | 'heavy' | 'windup' | 'victory') => setDemo({ kind, at: performance.now() });
  const pose = (t: number) => {
    if (!demo) return {};
    const dt = (performance.now() - demo.at) / 1000;
    if (dt > 1.6) return {};
    if (demo.kind === 'windup') return { windup: Math.min(1, dt * 2) * (dt < 1.2 ? 1 : 0) };
    if (demo.kind === 'victory') return { victory: dt };
    const k = (dt % 0.5) / 0.5;
    return { attack: dt < 1.5 ? k : 0, heavy: demo.kind === 'heavy' };
    void t;
  };
  return (
    <Screen title={sp.name} subtitle={`${sp.kind} · ${sp.sci}`} onBack={onBack} className="bb-detail" right={<RarityBadge rarity={sp.rarity} />}>
      <div className="bb-detail__wrap">
        <div className="bb-detail__left" style={{ ['--c' as string]: cls.light }}>
          <button type="button" className="bb-detail__pic" onClick={() => play(Math.random() < 0.5 ? 'attack' : 'heavy')} aria-label={`${sp.name}. Tap to see it attack`}>
            <InsectPic species={id} size={260} height={180} animate={!calm || !!demo} look={rec.look} pose={pose} />
          </button>
          <div className="bb-detail__demo">
            <Btn small kind="soft" onClick={() => play('attack')}>
              Attack
            </Btn>
            <Btn small kind="soft" onClick={() => play('heavy')}>
              Heavy
            </Btn>
            <Btn small kind="soft" onClick={() => play('victory')}>
              Cheer
            </Btn>
          </div>
          <div className="bb-detail__lvl">
            <span className="bb-lvlnum">Lv {rec.level}</span>
            <div>
              <Bar value={rec.level >= MAX_LEVEL ? 1 : rec.xp} max={rec.level >= MAX_LEVEL ? 1 : xpToNext(rec.level)} color="#8A5AE0" label="Experience" />
              <small>{rec.level >= MAX_LEVEL ? 'Max level! A true champion.' : `${rec.xp} / ${xpToNext(rec.level)} XP to level ${rec.level + 1}`}</small>
            </div>
          </div>
          <div className="bb-detail__actions">
            <Btn kind={sel ? 'soft' : 'go'} icon={sel ? 'check' : 'play'} disabled={sel} onClick={onChoose}>
              {sel ? 'Chosen for battle' : 'Choose for battle'}
            </Btn>
            <Btn kind="plain" icon="hat" onClick={onDressUp}>
              Dress up
            </Btn>
            <Btn kind="plain" icon="book" onClick={onBook}>
              Facts
            </Btn>
          </div>
        </div>
        <div className="bb-detail__right">
          <div className="bb-tabs" role="tablist">
            {(['stats', 'moves', 'skills', 'record'] as Tab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={`bb-tab${tab === t ? ' is-on' : ''}`} onClick={() => setTab(t)}>
                {t === 'stats' ? 'Stats' : t === 'moves' ? 'Moves' : t === 'skills' ? 'Skills' : 'Record'}
                {t === 'skills' && cls.tree.some((r) => rec.level >= r.level && rec.tree[r.level] === undefined) && <span className="bb-dot" aria-label="Skill to choose" />}
              </button>
            ))}
          </div>
          {tab === 'stats' && (
            <div className="bb-panel">
              <div className="bb-detail__class">
                <ClassBadge cls={sp.cls} />
                <span>
                  <b>{cls.role}.</b> {cls.tagline}
                </span>
              </div>
              <StatBars s={stats} compare={nextStats} />
              <p className="bb-note">
                Power {powerScore(stats)}
                {nextStats && <> · Next level: green shows how much stronger you'll get</>}
              </p>
              <div className="bb-sw">
                <div>
                  <h4>Great at</h4>
                  <ul>{cls.strengths.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
                <div>
                  <h4>Watch out</h4>
                  <ul>{cls.weaknesses.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              </div>
              <h4>Level rewards</h4>
              <ul className="bb-milestones">
                {MILESTONES.map((m) => (
                  <li key={m.level} className={rec.level >= m.level ? 'is-done' : ''}>
                    <span>Lv {m.level}</span> {m.text}
                    {rec.level >= m.level && <Icon name="check" size={16} />}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {tab === 'moves' && (
            <div className="bb-panel bb-moves">
              <Move icon="power" color={cls.color} name={`Attack (${cls.basic.chain.length}-hit combo)`} text={`Tap to ${cls.basic.anim === 'spit' ? 'spray' : cls.basic.anim === 'ram' ? 'ram' : cls.basic.anim === 'slash' ? 'slash' : cls.basic.anim === 'dart' ? 'dart in' : cls.basic.anim === 'sting' ? 'sting' : 'bite'}. Keep tapping for a combo; the last hit is a big finisher!`} />
              <Move icon="combo" color={cls.color} name={`Heavy: ${cls.heavy.name}`} text={cls.heavy.description} />
              <Move icon="dash" color={cls.color} name={`Dodge: ${sp.playable!.dodge?.name ?? cls.dodge.name}`} text={sp.playable!.dodge?.description ?? cls.dodge.description} />
              {(['special1', 'defense', 'special2'] as const).map((slot) => {
                const ab = lo[slot] ?? abilityById(sp.playable![slot]);
                const locked = rec.level < UNLOCK_LEVEL[slot];
                return <Move key={slot} icon={ab.icon} color={sp.playable!.fxColor} locked={locked} name={`${slot === 'defense' ? 'Defence' : slot === 'special1' ? 'Special 1' : 'Special 2'}: ${ab.name}`} text={locked ? `Unlocks at level ${UNLOCK_LEVEL[slot]}. ${ab.description}` : `${ab.description} Recharges in ${Math.round(ab.cooldown * 10) / 10}s.`} />;
              })}
            </div>
          )}
          {tab === 'skills' && (
            <div className="bb-panel bb-skills">
              <p className="bb-note">Pick one skill in each row. You can change your mind any time, for free!</p>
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
              <Btn small kind="soft" icon="retry" onClick={onResetSkills} disabled={Object.keys(rec.tree).length === 0}>
                Reset skills (free)
              </Btn>
            </div>
          )}
          {tab === 'record' && (
            <div className="bb-panel">
              <div className="bb-record">
                <div>
                  <b>{rec.wins}</b>
                  <small>Wins</small>
                </div>
                <div>
                  <b>{rec.losses}</b>
                  <small>Nice tries</small>
                </div>
                <div>
                  <b>{rec.bossWins}</b>
                  <small>Champions beaten</small>
                </div>
              </div>
              <h4>Recent battles</h4>
              {rec.history.length === 0 && <p className="bb-note">No battles yet. Time to fight!</p>}
              <ul className="bb-history">
                {[...rec.history].reverse().map((h, i) => (
                  <li key={i} className={h.win ? 'is-win' : ''}>
                    <Icon name={h.win ? 'trophy' : 'retry'} size={16} /> {h.win ? 'Beat' : 'Tried'} {h.vs} <small>{h.battle}</small>
                  </li>
                ))}
              </ul>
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
