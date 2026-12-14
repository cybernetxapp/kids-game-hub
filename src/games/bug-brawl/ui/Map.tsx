import { useState } from 'react';
import { BATTLES, TIERS, battlesInTier, recommendedLevel, type BattleDef } from '../data/campaign';
import { opponentById } from '../data/opponents';
import { battleOpen, currentTier, nextBattle, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Btn, Screen } from './kit';
import { MyBugSide, Stage, StageBugs, TopNav } from './Stage';

/**
 * Choosing a fight. Kept deliberately simple: one tier at a time, your bug facing the opponent,
 * one row of battles and one big Fight button. The next battle is already picked, so a child can
 * just tap Fight.
 */
export function MapScreen({ save, onBack, onFight, onChangeBug }: { save: BugSave; onBack: () => void; onFight: (b: BattleDef) => void; onChangeBug: () => void }) {
  const next = nextBattle(save);
  const [sel, setSel] = useState<string>(next?.id ?? BATTLES[BATTLES.length - 1].id);
  const def = BATTLES.find((b) => b.id === sel)!;
  const top = currentTier(save);
  const tier = TIERS[def.tier - 1];

  const showTier = (t: number) => () => {
    const battles = battlesInTier(t);
    setSel((battles.find((b) => b.id === next?.id) ?? battles[0]).id);
  };
  const locked = def.tier >= top && def.tier < TIERS.length;

  const foes = def.waves.flat();
  const main = opponentById(foes[foes.length - 1].opp);
  const tough = save.insects[save.selected].level < recommendedLevel(def) - 2;

  return (
    <Screen
      title="Championship"
      onBack={onBack}
      className="bb-setup"
      right={
        <TopNav label="Tiers" badge={tier.tier} color={tier.color} prevLabel="Tier before" nextLabel={locked ? 'Next tier (locked)' : 'Next tier'} nextLocked={locked} onPrev={def.tier > 1 ? showTier(def.tier - 1) : undefined} onNext={def.tier < top ? showTier(def.tier + 1) : undefined}>
          {tier.name}
        </TopNav>
      }
    >
      <div className="bb-setup__wrap" style={{ ['--tier' as string]: tier.color }}>
        <Stage arena={def.arena} boss={def.boss} mid="VS">
          <MyBugSide save={save} onChange={onChangeBug} />
          <div className="bb-duel__side">
            <StageBugs bugs={foes.slice(0, 3).map((f) => ({ species: opponentById(f.opp).species }))} flip />
            <b>{foes.length > 1 ? def.name : main.name}</b>
            <span className="bb-duel__note">{def.waves.length > 1 ? `${def.waves.length} rounds` : `Level ${foes[foes.length - 1].level}`}</span>
          </div>
        </Stage>

        {tough && <p className="bb-setup__tip is-tough">Tough fight! Try Training first, or turn on Easy Mode.</p>}

        <div className="bb-setup__foot">
          <div className="bb-setup__path" role="group" aria-label={`${tier.name} battles`}>
            {battlesInTier(def.tier).map((b) => {
              const open = battleOpen(save, b);
              const stars = save.cleared[b.id] ?? 0;
              const foe = opponentById(b.waves[b.waves.length - 1][0].opp);
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`bb-node${b.boss ? ' bb-node--boss' : ''}${sel === b.id ? ' is-selected' : ''}`}
                  onClick={() => setSel(b.id)}
                  disabled={!open}
                  aria-pressed={sel === b.id}
                  aria-label={`${b.name}${open ? '' : ' (locked)'}${stars ? `, ${stars} stars` : ''}`}
                >
                  {open ? <InsectPic species={foe.species} size={52} height={40} flip fit /> : <Icon name={b.boss ? 'crown' : 'lock'} size={20} />}
                  {stars > 0 && (
                    <span className="bb-node__stars" aria-hidden="true">
                      {[1, 2, 3].map((k) => (
                        <Icon key={k} name="star" size={12} className={k <= stars ? 'is-on' : ''} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Btn kind={def.boss ? 'gold' : 'go'} icon="play" onClick={() => onFight(def)} className="bb-fight">
            {save.cleared[def.id] ? 'Fight again' : 'Fight!'}
          </Btn>
        </div>
      </div>
    </Screen>
  );
}
