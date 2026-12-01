import { useEffect, useRef, useState } from 'react';
import { arenaById } from '../data/arenas';
import { BATTLES, TIERS, battlesInTier, recommendedLevel, type BattleDef } from '../data/campaign';
import { opponentById, opponentSpecies } from '../data/opponents';
import { SPECIES_BY_ID } from '../data/species';
import { battleOpen, currentTier, nextBattle, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Btn, ClassBadge, Screen } from './kit';

export function MapScreen({ save, onBack, onFight, onChangeBug }: { save: BugSave; onBack: () => void; onFight: (b: BattleDef) => void; onChangeBug: () => void }) {
  const next = nextBattle(save);
  const [sel, setSel] = useState<string>(next?.id ?? BATTLES[BATTLES.length - 1].id);
  const tier = currentTier(save);
  const def = BATTLES.find((b) => b.id === sel)!;
  const ins = save.insects[save.selected];
  const sp = SPECIES_BY_ID.get(save.selected)!;
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // scroll only the tier list (never the whole screen, which would hide the Fight button on phones)
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('.is-current');
    if (!list || !el || list.scrollHeight <= list.clientHeight) return;
    const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    list.scrollTop = Math.max(0, top - list.clientHeight / 2 + el.offsetHeight / 2);
  }, []);
  return (
    <Screen
      title="Championship"
      subtitle={`Tier ${tier}: ${TIERS[tier - 1].name}`}
      onBack={onBack}
      className="bb-map"
      right={
        <button type="button" className="bb-chip" onClick={onChangeBug} aria-label={`Fighting with ${sp.name}, level ${ins.level}. Change bug`}>
          <InsectPic species={sp.id} size={54} height={40} look={ins.look} />
          <span>
            <b>{sp.name}</b>
            <small>Lv {ins.level} · Change</small>
          </span>
        </button>
      }
    >
      <div className="bb-map__wrap">
        <div className="bb-map__tiers" ref={listRef}>
          {TIERS.map((t) => {
            const open = t.tier <= tier;
            const list = battlesInTier(t.tier);
            const done = list.filter((b) => save.cleared[b.id]).length;
            return (
              <section key={t.tier} className={`bb-tier${open ? '' : ' is-locked'}`} style={{ ['--tier' as string]: t.color }} aria-label={`Tier ${t.tier}: ${t.name}${open ? '' : ' (locked)'}`}>
                <header className="bb-tier__head">
                  <span className="bb-tier__num">{t.tier}</span>
                  <div>
                    <h3>{t.name}</h3>
                    <p>{open ? `${t.subtitle} · ${done}/${list.length} beaten` : `Beat every battle in Tier ${t.tier - 1} to open`}</p>
                  </div>
                  {!open && <Icon name="lock" size={22} />}
                </header>
                <div className="bb-tier__path">
                  {list.map((b, i) => {
                    const o = battleOpen(save, b);
                    const stars = save.cleared[b.id] ?? 0;
                    const foe = opponentById(b.waves[b.waves.length - 1][0].opp);
                    return (
                      <div className="bb-node-wrap" key={b.id}>
                        {i > 0 && <span className={`bb-node-link${o ? ' is-open' : ''}`} />}
                        <button
                          type="button"
                          className={`bb-node${b.boss ? ' bb-node--boss' : ''}${sel === b.id ? ' is-selected' : ''}${next?.id === b.id ? ' is-current' : ''}${o ? '' : ' is-locked'}`}
                          onClick={() => setSel(b.id)}
                          aria-pressed={sel === b.id}
                          aria-label={`${b.name}${o ? '' : ' (locked)'}${stars ? `, ${stars} stars` : ''}`}
                        >
                          <span className="bb-node__pic">
                            {o || stars ? <InsectPic species={foe.species} size={b.boss ? 64 : 52} height={b.boss ? 50 : 40} flip /> : <Icon name="lock" size={20} />}
                          </span>
                          <span className="bb-node__stars" aria-hidden="true">
                            {[1, 2, 3].map((k) => (
                              <Icon key={k} name="star" size={12} className={k <= stars ? 'is-on' : ''} />
                            ))}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        <BattleCard save={save} def={def} onFight={() => onFight(def)} />
      </div>
    </Screen>
  );
}

function BattleCard({ save, def, onFight }: { save: BugSave; def: BattleDef; onFight: () => void }) {
  const open = battleOpen(save, def);
  const arena = arenaById(def.arena);
  const rec = recommendedLevel(def);
  const lvl = save.insects[save.selected].level;
  const foes = def.waves.flat();
  const stars = save.cleared[def.id] ?? 0;
  const main = opponentById(foes[foes.length - 1].opp);
  const mainSp = opponentSpecies(main);
  return (
    <aside className={`bb-bcard${def.boss ? ' bb-bcard--boss' : ''}`} style={{ ['--arena' as string]: arena.ground[0], ['--sky' as string]: arena.sky[1] }}>
      <div className="bb-bcard__scene">
        <div className="bb-bcard__foes">
          {foes.slice(0, 3).map((f, i) => {
            const o = opponentById(f.opp);
            const known = save.seen.includes(o.species) || open;
            return <InsectPic key={i} species={o.species} size={def.boss ? 190 : foes.length > 1 ? 110 : 150} height={def.boss ? 130 : foes.length > 1 ? 80 : 104} flip silhouette={known ? undefined : '#2A2440'} animate={false} />;
          })}
        </div>
        <span className="bb-bcard__arena">{arena.name}</span>
      </div>
      <div className="bb-bcard__info">
        <h3>{def.name}</h3>
        {open ? (
          <>
            <p className="bb-bcard__vs">
              {def.waves.length > 1 ? `${def.waves.length} rounds in a row!` : foes.map((f) => `${opponentById(f.opp).name} (Lv ${f.level})`).join(' + ')}
            </p>
            {!def.boss && <ClassBadge cls={mainSp.cls} small />}
            {def.boss && <p className="bb-bcard__intro">“{main.intro}”</p>}
            {def.hint && <p className="bb-bcard__hint">{def.hint}</p>}
            <p className={`bb-bcard__rec${lvl < rec - 2 ? ' is-hard' : ''}`}>
              Suggested level {rec} · Your bug: {lvl}
              {lvl < rec - 2 && ' — tough fight! Try Training, or turn on Easy Mode.'}
            </p>
            <div className="bb-bcard__stars" aria-label={`${stars} of 3 stars`}>
              {[1, 2, 3].map((k) => (
                <Icon key={k} name="star" size={22} className={k <= stars ? 'is-on' : ''} />
              ))}
            </div>
          </>
        ) : (
          <p className="bb-bcard__locked">
            <Icon name="lock" size={18} /> Beat the battle before this one to unlock it.
          </p>
        )}
      </div>
      {open && (
        <div className="bb-bcard__go">
          <Btn kind={def.boss ? 'gold' : 'go'} icon="play" onClick={onFight} className="bb-fight">
            {stars ? 'Fight again' : 'Fight!'}
          </Btn>
        </div>
      )}
    </aside>
  );
}
