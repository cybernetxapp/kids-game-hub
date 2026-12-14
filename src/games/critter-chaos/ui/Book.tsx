import { useState } from 'react';
import { abilityById, ABILITIES, type AbilityId } from '../data/abilities';
import { BOSSES, bossById, CREATURE_IDS, ENEMIES, enemyById, isBossId, type CreatureId } from '../data/creatures';
import { passiveById } from '../data/passives';
import { WORLDS } from '../data/worlds';
import { abilityUnlocked, type CritterSave } from '../progress/save';
import { AbilityIcon, CreatureArt, Recipe } from './art';
import { Icon, Screen, Sheet } from './kit';

const nameOf = (id: CreatureId) => (isBossId(id) ? bossById(id).name : enemyById(id).name);
/** Where it lives. Somebody who only hatches lives wherever the egg does. */
const homesOf = (id: CreatureId) => {
  const who = ENEMIES.find((e) => e.hatch?.into === id)?.id ?? id;
  return WORLDS.filter((w) => w.bosses.some((b) => b.id === who) || w.waves.some((v) => v.mix.some(([m]) => m === who))).map((w) => w.name);
};

/** The Critter Book: everyone you've met, and the evolution recipes. */
export function Book({ save, onBack, onTap }: { save: CritterSave; onBack: () => void; onTap: () => void }) {
  const [tab, setTab] = useState<'critters' | 'evolutions'>('critters');
  const [open, setOpen] = useState<CreatureId | null>(null);
  const turn = (t: typeof tab) => {
    onTap();
    setTab(t);
  };
  const tile = (id: CreatureId) => {
    const met = save.book[id] !== undefined;
    const boss = isBossId(id);
    return (
      <button
        key={id}
        type="button"
        className={`cc-tile${met ? '' : ' is-dark'}${boss ? ' is-boss' : ''}`}
        aria-label={met ? nameOf(id) : 'Not found yet'}
        disabled={!met}
        onClick={() => {
          onTap();
          setOpen(id);
        }}
      >
        <CreatureArt id={id} size={boss ? 84 : 66} dark={!met} />
        <small>{met ? nameOf(id) : '???'}</small>
      </button>
    );
  };
  return (
    <Screen
      title="Critter Book"
      onBack={onBack}
      className="cc-book"
      right={
        <div className="cc-tabs" role="tablist" aria-label="Pages">
          <button type="button" role="tab" aria-selected={tab === 'critters'} onClick={() => turn('critters')}>
            Critters {Object.keys(save.book).length}/{CREATURE_IDS.length}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'evolutions'} onClick={() => turn('evolutions')}>
            Evolutions {save.evolutions.length}/{ABILITIES.length}
          </button>
        </div>
      }
    >
      {tab === 'critters' ? (
        <div className="cc-scroll">
          <div className="cc-tiles">{ENEMIES.map((e) => tile(e.id))}</div>
          <h3>Bosses</h3>
          <div className="cc-tiles cc-tiles--boss">{BOSSES.map((b) => tile(b.id))}</div>
        </div>
      ) : (
        <div className="cc-scroll">
          <p className="cc-book__tip">Fill a power right up, find its helper item, then open a chest!</p>
          <div className="cc-recipes">
            {ABILITIES.map((a) => (
              <RecipeRow key={a.id} id={a.id} save={save} />
            ))}
          </div>
        </div>
      )}
      {open && (
        <Sheet title={nameOf(open)} onClose={() => setOpen(null)} className="cc-sheet--entry">
          <div className="cc-entry">
            <CreatureArt id={open} size={160} />
            <div>
              {isBossId(open) && <b className="cc-entry__title">{bossById(open).title}</b>}
              <p>{isBossId(open) ? bossById(open).about : enemyById(open).about}</p>
              <p>
                <b>Lives in:</b> {homesOf(open).join(', ')}
              </p>
              <p>
                <b>Popped:</b> {(save.book[open] ?? 0).toLocaleString('en')}
              </p>
            </div>
          </div>
        </Sheet>
      )}
    </Screen>
  );
}

function RecipeRow({ id, save }: { id: AbilityId; save: CritterSave }) {
  const a = abilityById(id);
  const known = save.evolutions.includes(id);
  const open = known || abilityUnlocked(save, id);
  return (
    <div className={`cc-reciperow${known ? ' is-known' : ''}`}>
      {open ? (
        <Recipe id={id} known={known} hasPassive size={42} />
      ) : (
        <span className="cc-reciperow__locked">
          <AbilityIcon id={id} size={42} dark />
          <Icon name="lock" size={22} />
        </span>
      )}
      <div>
        <b>{known ? a.evo.name : open ? `${a.name} + ${passiveById(a.evo.needs).name}` : 'Secret power'}</b>
        <small>{known ? a.evo.about : open ? 'What will it turn into?' : a.locked}</small>
      </div>
    </div>
  );
}
