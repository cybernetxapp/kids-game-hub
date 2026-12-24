import { useEffect, useState } from 'react';
import { ToyCharacter } from '../art/Characters';
import { LockIcon, ToyIcon } from '../art/Icons';
import { ACHIEVEMENT_BY_ID } from '../data/achievements';
import { CHARACTERS, type CharacterDef } from '../data/characters';
import { TOYS, type ToyDef } from '../data/toys';
import { achievementProgress, type ToySave } from '../progress/save';
import { Btn, Dialog, Progress, Screen, Stars } from './kit';

/** The toy collection: every character and collectible, found or not, and how to get it. */

export function characterUnlockText(c: CharacterDef): string {
  switch (c.unlock.kind) {
    case 'starter':
      return 'A starter toy: yours from the beginning.';
    case 'shop':
      return `Buy it in the Toy Shop for ${c.unlock.price} stars.`;
    case 'award': {
      const a = ACHIEVEMENT_BY_ID.get(c.unlock.achievement);
      return `Earn the ${a?.name} award: ${a?.description}`;
    }
  }
}

export function toyUnlockText(t: ToyDef): string {
  return t.source.kind === 'find' ? 'Find it in a Treasure Chest or Mystery Gift during a match.' : `Buy it in the Toy Shop for ${t.source.price} stars.`;
}

interface Props {
  save: ToySave;
  onBack: () => void;
  onSeen: (ids: string[]) => void;
  onPlayAs: (id: string) => void;
}

export function Collection({ save, onBack, onSeen, onPlayAs }: Props) {
  const [tab, setTab] = useState<'characters' | 'toys'>('characters');
  const [info, setInfo] = useState<{ kind: 'character'; def: CharacterDef } | { kind: 'toy'; def: ToyDef } | null>(null);

  useEffect(() => {
    const ids = tab === 'characters' ? CHARACTERS.map((c) => c.id) : TOYS.map((t) => t.id);
    if (ids.some((id) => save.fresh.includes(id))) {
      const h = setTimeout(() => onSeen(ids), 2500);
      return () => clearTimeout(h);
    }
  }, [tab, save.fresh, onSeen]);

  const award = (id: string) => {
    const p = achievementProgress(save, id);
    return p;
  };

  return (
    <Screen title="My Collection" onBack={onBack} right={<Stars n={save.stars} />} className="tt-collection">
      <div className="tt-tabs" role="tablist" aria-label="Collection sections">
        <button type="button" role="tab" aria-selected={tab === 'characters'} className={`tt-tab${tab === 'characters' ? ' tt-tab--on' : ''}`} onClick={() => setTab('characters')}>
          Characters {save.characters.length}/{CHARACTERS.length}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'toys'} className={`tt-tab${tab === 'toys' ? ' tt-tab--on' : ''}`} onClick={() => setTab('toys')}>
          Toys {save.toys.length}/{TOYS.length}
        </button>
      </div>
      <Progress
        value={tab === 'characters' ? save.characters.length : save.toys.length}
        goal={tab === 'characters' ? CHARACTERS.length : TOYS.length}
        label={tab === 'characters' ? 'Characters collected' : 'Toys collected'}
      />
      <ul className="tt-coll__grid" role="tabpanel">
        {tab === 'characters'
          ? CHARACTERS.map((c) => {
              const have = save.characters.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" className={`tt-coll__item${have ? '' : ' tt-coll__item--locked'}`} onClick={() => setInfo({ kind: 'character', def: c })} aria-label={`${c.name}${have ? '' : ' (locked)'}`}>
                    {save.fresh.includes(c.id) && <span className="tt-new">New!</span>}
                    <ToyCharacter id={c.id} size={72} locked={!have} anim={have ? 'idle' : 'none'} />
                    <b>{have ? c.name : '???'}</b>
                    {!have && (
                      <span className="tt-coll__lock">
                        <LockIcon size={20} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          : TOYS.map((t) => {
              const have = save.toys.includes(t.id);
              return (
                <li key={t.id}>
                  <button type="button" className={`tt-coll__item${have ? '' : ' tt-coll__item--locked'}`} onClick={() => setInfo({ kind: 'toy', def: t })} aria-label={`${t.name}${have ? '' : ' (not found yet)'}`}>
                    {save.fresh.includes(t.id) && <span className="tt-new">New!</span>}
                    <ToyIcon id={t.id} size={64} locked={!have} />
                    <b>{have ? t.name : '???'}</b>
                  </button>
                </li>
              );
            })}
      </ul>

      {info && (
        <Dialog
          title={info.kind === 'character' ? (save.characters.includes(info.def.id) ? info.def.name : `${info.def.name} (locked)`) : save.toys.includes(info.def.id) ? info.def.name : `${info.def.name} (not found yet)`}
          onClose={() => setInfo(null)}
          actions={
            <>
              <Btn kind="go" onClick={() => setInfo(null)}>
                OK
              </Btn>
              {info.kind === 'character' && save.characters.includes(info.def.id) && save.equipped.character !== info.def.id && (
                <Btn
                  kind="blue"
                  onClick={() => {
                    onPlayAs(info.def.id);
                    setInfo(null);
                  }}
                >
                  Play as {info.def.name}
                </Btn>
              )}
            </>
          }
        >
          <div className="tt-confirm">
            {info.kind === 'character' ? <ToyCharacter id={info.def.id} size={110} anim="happy" expression="happy" locked={!save.characters.includes(info.def.id)} /> : <ToyIcon id={info.def.id} size={100} locked={!save.toys.includes(info.def.id)} />}
            {info.kind === 'character' ? (
              <>
                <p>
                  <b>{info.def.toy}.</b> {info.def.about}
                </p>
                {!save.characters.includes(info.def.id) && <p className="tt-unlock-how">{characterUnlockText(info.def)}</p>}
                {info.def.unlock.kind === 'award' && !save.characters.includes(info.def.id) && (
                  <Progress {...award(info.def.unlock.achievement)} label="Award progress" />
                )}
              </>
            ) : (
              <>
                <p>{info.def.blurb}</p>
                {!save.toys.includes(info.def.id) && <p className="tt-unlock-how">{toyUnlockText(info.def)}</p>}
              </>
            )}
          </div>
        </Dialog>
      )}
    </Screen>
  );
}
