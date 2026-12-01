import { useState } from 'react';
import { abilityById } from '../data/abilities';
import { CLASSES } from '../data/classes';
import { OPPONENTS } from '../data/opponents';
import { PLAYABLE, SPECIES, SPECIES_BY_ID, type SpeciesDef } from '../data/species';
import { insectStats, opponentStats } from '../engine/rules';
import { unlockDescription, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { AbilityIcon, ClassBadge, RarityBadge, Screen, StatBars } from './kit';

type Tab = 'mine' | 'opponents' | 'champions';

const OPPONENT_SPECIES = SPECIES.filter((s) => !s.playable && !s.champion);
const CHAMPIONS = SPECIES.filter((s) => s.champion);

export function known(save: BugSave, sp: SpeciesDef): boolean {
  return sp.playable ? !!save.insects[sp.id] || save.seen.includes(sp.id) : save.seen.includes(sp.id);
}

export function BookScreen({ save, focus, onBack, calm }: { save: BugSave; focus: string | null; onBack: () => void; calm: boolean }) {
  const startTab: Tab = focus ? (SPECIES_BY_ID.get(focus)?.playable ? 'mine' : SPECIES_BY_ID.get(focus)?.champion ? 'champions' : 'opponents') : 'mine';
  const [tab, setTab] = useState<Tab>(startTab);
  const [open, setOpen] = useState<string | null>(focus);
  const list = tab === 'mine' ? PLAYABLE : tab === 'opponents' ? OPPONENT_SPECIES : CHAMPIONS;
  const total = SPECIES.length;
  const found = SPECIES.filter((s) => known(save, s)).length;
  const entry = open ? SPECIES_BY_ID.get(open) : null;
  return (
    <Screen title="Bug Book" subtitle={`${found} of ${total} bugs discovered`} onBack={onBack} className="bb-book">
      <div className="bb-tabs" role="tablist">
        {(['mine', 'opponents', 'champions'] as Tab[]).map((t) => {
          const l = t === 'mine' ? PLAYABLE : t === 'opponents' ? OPPONENT_SPECIES : CHAMPIONS;
          return (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={`bb-tab${tab === t ? ' is-on' : ''}`} onClick={() => setTab(t)}>
              {t === 'mine' ? 'Team bugs' : t === 'opponents' ? 'Opponents' : 'Champions'} <small>{l.filter((s) => known(save, s)).length}/{l.length}</small>
            </button>
          );
        })}
      </div>
      <div className="bb-book__grid">
        {list.map((sp) => {
          const k = known(save, sp);
          return (
            <button key={sp.id} type="button" className={`bb-bookcard${k ? '' : ' is-unknown'}${sp.champion ? ' is-champ' : ''}`} onClick={() => k && setOpen(sp.id)} aria-label={k ? sp.name : 'Undiscovered bug'} disabled={!k}>
              <InsectPic species={sp.id} size={110} height={70} silhouette={k ? undefined : '#3A3456'} />
              <span className="bb-bookcard__name">{k ? sp.name : '???'}</span>
              {k ? <RarityBadge rarity={sp.rarity} /> : <span className="bb-bookcard__hint">{sp.playable ? 'Unlock to discover' : 'Meet it in battle'}</span>}
            </button>
          );
        })}
      </div>
      {entry && known(save, entry) && <Entry sp={entry} save={save} calm={calm} onClose={() => setOpen(null)} />}
    </Screen>
  );
}

function Entry({ sp, save, calm, onClose }: { sp: SpeciesDef; save: BugSave; calm: boolean; onClose: () => void }) {
  const cls = CLASSES[sp.cls];
  const opp = OPPONENTS.find((o) => o.species === sp.id && o.personality !== 'dummy');
  const stats = sp.playable ? insectStats(sp, 1) : opp ? opponentStats(opp, sp, 1) : cls.base;
  const signature = sp.playable ? abilityById(sp.playable.special1) : opp?.abilities[0] ? abilityById(opp.abilities[opp.abilities.length > 1 ? 1 : 0]) : null;
  const rec = save.insects[sp.id];
  return (
    <div className="bb-modal bb-modal--entry" role="dialog" aria-modal="true" aria-label={sp.name}>
      <div className="bb-entry">
        <button type="button" className="bb-round bb-entry__close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
        <div className="bb-entry__left" style={{ ['--c' as string]: cls.light }}>
          <InsectPic species={sp.id} size={250} height={170} animate={!calm} look={rec?.look} />
          <div className="bb-entry__badges">
            <ClassBadge cls={sp.cls} small />
            <RarityBadge rarity={sp.rarity} />
          </div>
          <StatBars s={stats} />
          <small className="bb-note">{sp.playable ? 'Base stats at level 1' : 'Stats at level 1'}</small>
        </div>
        <div className="bb-entry__right">
          <h3 className="bb-entry__name">{sp.name}</h3>
          <p className="bb-entry__sci">
            <i>{sp.sci}</i> · {sp.kind}
          </p>
          <p className="bb-entry__order">{sp.order}</p>
          <p className="bb-entry__desc">{sp.description}</p>
          {signature && (
            <div className="bb-entry__sig">
              <AbilityIcon icon={signature.icon} color={sp.playable?.fxColor ?? cls.color} size={36} />
              <span>
                <b>Signature move: {signature.name}</b>
                <small>{signature.description}</small>
              </span>
            </div>
          )}
          {sp.playable && (
            <p className="bb-entry__unlock">
              <Icon name={rec ? 'check' : 'lock'} size={16} /> {rec ? 'On your team!' : unlockDescription(sp.playable.unlock)} {rec && <span className="bb-note">How it joined: {unlockDescription(sp.playable.unlock)}</span>}
            </p>
          )}
          <h4 className="bb-entry__facts">
            <Icon name="sparkle" size={18} /> Real bug facts
          </h4>
          <ul className="bb-facts">
            {sp.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
