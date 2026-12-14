import { useState } from 'react';
import { CLASSES } from '../data/classes';
import { PLAYABLE, SPECIES, SPECIES_BY_ID, type SpeciesDef } from '../data/species';
import type { BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Screen } from './kit';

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
              <InsectPic species={sp.id} size={120} height={84} silhouette={k ? undefined : '#3A3456'} fit />
              <span className="bb-bookcard__name">{k ? sp.name : '???'}</span>
            </button>
          );
        })}
      </div>
      {entry && known(save, entry) && <Entry sp={entry} save={save} calm={calm} onClose={() => setOpen(null)} />}
    </Screen>
  );
}

function Entry({ sp, save, calm, onClose }: { sp: SpeciesDef; save: BugSave; calm: boolean; onClose: () => void }) {
  return (
    <div className="bb-modal bb-modal--entry" role="dialog" aria-modal="true" aria-label={sp.name}>
      <div className="bb-entry">
        <button type="button" className="bb-round bb-entry__close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
        <div className="bb-entry__left" style={{ ['--c' as string]: CLASSES[sp.cls].light }}>
          <InsectPic species={sp.id} size={300} height={220} animate={!calm} look={save.insects[sp.id]?.look} fit />
        </div>
        <div className="bb-entry__right">
          <h3 className="bb-entry__name">{sp.name}</h3>
          <p className="bb-entry__sci">
            <i>{sp.sci}</i>
          </p>
          <p>{sp.description}</p>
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
