import { useState } from 'react';
import { OPPONENTS, opponentById } from '../data/opponents';
import { openArenas, type BugSave } from '../progress/save';
import { Btn, Screen } from './kit';
import { BugStrip, MyBugSide, PlaceNav, Stage, StageBugs } from './Stage';

export interface TrainingPick {
  arena: string;
  opp: string;
  level: number;
}

const TOUGH = [
  [-3, 'Easier'],
  [0, 'Same'],
  [2, 'Harder'],
] as const;

/**
 * Training: practise against any opponent you've met, at your own level (or easier/harder),
 * in any arena you've reached. Gives a little XP and a few tokens, and never counts as a loss
 * against the championship.
 */
export function TrainingScreen({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: TrainingPick) => void; onChangeBug: () => void }) {
  const arenas = openArenas(save);
  const [arena, setArena] = useState(arenas[arenas.length - 1]?.id ?? 'garden');
  // the practice partner (who never hits back) comes first
  const partners = OPPONENTS.filter((o) => o.personality === 'dummy' || (save.seen.includes(o.species) && (!o.phases || save.bosses.includes(o.id)))).sort((a, b) => Number(b.personality === 'dummy') - Number(a.personality === 'dummy'));
  const [opp, setOpp] = useState('training-dummy');
  const [diff, setDiff] = useState<-3 | 0 | 2>(0);
  const level = Math.max(1, save.insects[save.selected].level + diff);
  const foe = opponentById(opp);
  return (
    <Screen title="Training" onBack={onBack} className="bb-setup" right={<PlaceNav arenas={arenas} value={arena} onPick={setArena} />}>
      <div className="bb-setup__wrap">
        <Stage arena={arena} mid="VS">
          <MyBugSide save={save} onChange={onChangeBug} />
          <div className="bb-duel__side">
            <StageBugs bugs={[{ species: foe.species }]} flip />
            <b>{foe.name}</b>
            <div className="bb-seg" role="radiogroup" aria-label="How tough?">
              {TOUGH.map(([d, label]) => (
                <button key={d} type="button" role="radio" aria-checked={diff === d} className={diff === d ? 'is-on' : ''} onClick={() => setDiff(d)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Stage>
        <div className="bb-setup__foot">
          <BugStrip items={partners.map((o) => ({ id: o.id, species: o.species, name: o.name }))} value={opp} onPick={setOpp} label="Training partners" />
          <Btn kind="go" icon="play" onClick={() => onStart({ arena, opp, level })} className="bb-fight">
            Start training
          </Btn>
        </div>
      </div>
    </Screen>
  );
}
