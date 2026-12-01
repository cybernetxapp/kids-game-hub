import { useState } from 'react';
import { OPPONENTS } from '../data/opponents';
import { SPECIES_BY_ID } from '../data/species';
import { openArenas, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Btn, ClassBadge, Screen } from './kit';

export interface TrainingPick {
  arena: string;
  opp: string;
  level: number;
}

/**
 * Training: practise against any opponent you've met, at your own level (or easier/harder),
 * in any arena you've reached. Gives a little XP and a few tokens, and never counts as a loss
 * against the championship.
 */
export function TrainingScreen({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: TrainingPick) => void; onChangeBug: () => void }) {
  const arenas = openArenas(save);
  const [arena, setArena] = useState(arenas[arenas.length - 1]?.id ?? 'garden');
  const partners = OPPONENTS.filter((o) => o.personality === 'dummy' || (save.seen.includes(o.species) && (!o.phases || save.bosses.includes(o.id))));
  const [opp, setOpp] = useState('training-dummy');
  const [diff, setDiff] = useState<-3 | 0 | 2>(0);
  const ins = save.insects[save.selected];
  const sp = SPECIES_BY_ID.get(save.selected)!;
  const level = Math.max(1, ins.level + diff);
  return (
    <Screen
      title="Training"
      subtitle="Practise moves and earn a little XP. No pressure!"
      onBack={onBack}
      className="bb-training"
      right={
        <button type="button" className="bb-chip" onClick={onChangeBug} aria-label={`Training with ${sp.name}. Change bug`}>
          <InsectPic species={sp.id} size={54} height={40} look={ins.look} />
          <span>
            <b>{sp.name}</b>
            <small>Lv {ins.level} · Change</small>
          </span>
        </button>
      }
    >
      <h3 className="bb-h3">1. Pick a place</h3>
      <div className="bb-arenas">
        {arenas.map((a) => (
          <button key={a.id} type="button" className={`bb-arena${arena === a.id ? ' is-on' : ''}`} aria-pressed={arena === a.id} onClick={() => setArena(a.id)} style={{ background: `linear-gradient(180deg, ${a.sky[0]}, ${a.sky[2]} 55%, ${a.ground[0]} 56%, ${a.ground[1]})` }}>
            <span>{a.name}</span>
          </button>
        ))}
      </div>
      <h3 className="bb-h3">2. Pick a sparring partner</h3>
      <div className="bb-partners">
        {partners.map((o) => {
          const s = SPECIES_BY_ID.get(o.species)!;
          return (
            <button key={o.id} type="button" className={`bb-partner${opp === o.id ? ' is-on' : ''}`} aria-pressed={opp === o.id} onClick={() => setOpp(o.id)}>
              <InsectPic species={o.species} size={84} height={56} flip />
              <span>{o.name}</span>
              {o.personality === 'dummy' ? <small>Never hits back</small> : <ClassBadge cls={s.cls} small />}
            </button>
          );
        })}
      </div>
      <h3 className="bb-h3">3. How tough?</h3>
      <div className="bb-diff" role="radiogroup" aria-label="Difficulty">
        {([[-3, 'Easier'], [0, 'Same level'], [2, 'Harder']] as const).map(([d, label]) => (
          <button key={d} type="button" role="radio" aria-checked={diff === d} className={`bb-filter${diff === d ? ' is-on' : ''}`} onClick={() => setDiff(d)}>
            {label}
          </button>
        ))}
        <span className="bb-note">Opponent level {level}</span>
      </div>
      <Btn kind="go" icon="play" onClick={() => onStart({ arena, opp, level })} className="bb-fight">
        Start training
      </Btn>
      <p className="bb-note">
        <Icon name="help" size={14} /> Meet new opponents in the Championship to train against them here.
      </p>
    </Screen>
  );
}
