import { useState } from 'react';
import { CRITTERS, type CritterId } from '../data/critters';
import { HATS, OUTFITS, WEARABLES, type HatId, type OutfitId } from '../data/outfits';
import { ACHIEVEMENTS } from '../progress/achievements';
import { critterUnlocked, type CritterSave, type Settings } from '../progress/save';
import { chest, star } from '../render/propArt';
import { Art, CoinIcon, CritterView, Recipe, WearableArt } from './art';
import { Btn, Coins, Icon, Meter, Pick, Screen, Sheet, Slider, Toggle, type IconName } from './kit';

/** Dressing up, awards, settings and how to play. */

export function Wardrobe({ save, onBack, onBuy, onWear, onTap }: { save: CritterSave; onBack: () => void; onBuy: (id: HatId | OutfitId, who: CritterId) => void; onWear: (who: CritterId, id: HatId | OutfitId) => void; onTap: () => void }) {
  const [who, setWho] = useState<CritterId>(save.last.critter);
  const [tab, setTab] = useState<'hat' | 'outfit'>('hat');
  const [trying, setTrying] = useState<HatId | OutfitId | null>(null);
  const rec = save.critters[who];
  const item = WEARABLES.find((w) => w.id === trying && !save.owned.includes(w.id));
  const hat = item?.slot === 'hat' ? (item.id as HatId) : rec.hat;
  const outfit = item?.slot === 'outfit' ? (item.id as OutfitId) : rec.outfit;
  const short = item ? Math.max(0, item.price - save.coins) : 0;
  const shelf = (t: typeof tab) => {
    onTap();
    setTab(t);
    setTrying(null);
  };
  return (
    <Screen title="Dress Up" onBack={onBack} className="cc-wardrobe" right={<Coins n={save.coins} />}>
      <div className="cc-wardrobe__me">
        <CritterView id={who} size={180} hat={hat} outfit={outfit} />
        <div className="cc-wardrobe__who" role="radiogroup" aria-label="Critter">
          {CRITTERS.filter((c) => critterUnlocked(save, c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={who === c.id}
              aria-label={c.name}
              className={who === c.id ? 'is-on' : ''}
              onClick={() => {
                onTap();
                setWho(c.id);
              }}
            >
              <CritterView id={c.id} size={46} still />
            </button>
          ))}
        </div>
      </div>
      <div className="cc-wardrobe__shelf">
        <div className="cc-tabs" role="tablist" aria-label="Shelves">
          <button type="button" role="tab" aria-selected={tab === 'hat'} onClick={() => shelf('hat')}>
            Hats
          </button>
          <button type="button" role="tab" aria-selected={tab === 'outfit'} onClick={() => shelf('outfit')}>
            Outfits
          </button>
        </div>
        <div className="cc-scroll">
          <div className="cc-tiles">
            {(tab === 'hat' ? HATS : OUTFITS).map((w) => {
              const has = save.owned.includes(w.id);
              const on = rec.hat === w.id || rec.outfit === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`cc-tile cc-tile--wear${on ? ' is-on' : ''}${trying === w.id ? ' is-try' : ''}`}
                  aria-label={`${w.name}${on ? ', wearing it' : has ? ', yours' : `, ${w.price} shiny acorns`}`}
                  onClick={() => {
                    if (has) {
                      setTrying(null);
                      onWear(who, w.id);
                    } else {
                      onTap();
                      setTrying(w.id);
                    }
                  }}
                >
                  <WearableArt id={w.id} slot={w.slot} size={62} />
                  {on ? (
                    <small className="cc-tile__on">
                      <Icon name="check" size={16} /> On
                    </small>
                  ) : has ? (
                    <small>Wear it</small>
                  ) : (
                    <small className={w.price > save.coins ? 'is-far' : ''}>
                      <CoinIcon size={17} /> {w.price}
                    </small>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {item && (
          <div className="cc-card cc-wardrobe__buy">
            <b>{item.name}</b>
            {short ? (
              <span>Earn {short} more shiny acorns by playing!</span>
            ) : (
              <Btn
                kind="gold"
                small
                label={`Get ${item.name} for ${item.price} shiny acorns`}
                onClick={() => {
                  onBuy(item.id, who);
                  setTrying(null);
                }}
              >
                Get it <CoinIcon size={20} /> {item.price}
              </Btn>
            )}
          </div>
        )}
      </div>
    </Screen>
  );
}

const AWARD_ICON: Record<(typeof ACHIEVEMENTS)[number]['icon'], IconName> = { star: 'star', pop: 'pop', boss: 'cup', evo: 'star', world: 'home', clock: 'clock', hat: 'hat', book: 'book', level: 'play' };

export function Achievements({ save, onBack }: { save: CritterSave; onBack: () => void }) {
  const done = (id: string) => save.achievements.includes(id);
  const list = [...ACHIEVEMENTS].sort((a, b) => Number(done(b.id)) - Number(done(a.id)));
  return (
    <Screen title="Awards" onBack={onBack} right={<span className="cc-count">{`${save.achievements.length} / ${ACHIEVEMENTS.length}`}</span>}>
      <div className="cc-scroll">
        <ul className="cc-awards">
          {list.map((a) => (
            <li key={a.id} className={done(a.id) ? 'is-done' : ''}>
              <span className="cc-awards__pic">
                <Icon name={AWARD_ICON[a.icon]} size={28} />
              </span>
              <div>
                <b>{a.name}</b>
                <small>{a.about}</small>
                {!done(a.id) && a.goal > 1 && <Meter k={a.progress(save) / a.goal} color="#8f7bff" />}
              </div>
              <span className="cc-awards__prize">
                {done(a.id) ? (
                  <Icon name="check" size={26} />
                ) : (
                  <>
                    <CoinIcon size={20} /> {a.coins}
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Screen>
  );
}

export function SettingsScreen({ save, onBack, onChange, hubSound, onHowTo }: { save: CritterSave; onBack: () => void; onChange: (p: Partial<Settings>) => void; hubSound: { sfx: boolean; music: boolean }; onHowTo: () => void }) {
  const s = save.settings;
  const off = 'Turned off in the hub settings';
  return (
    <Screen
      title="Settings"
      onBack={onBack}
      right={
        <Btn small icon="help" onClick={onHowTo}>
          How to play
        </Btn>
      }
    >
      <div className="cc-scroll">
        <div className="cc-card cc-settings">
          <Slider label="Music" value={s.music} onChange={(v) => onChange({ music: v })} disabled={!hubSound.music} hint={hubSound.music ? undefined : off} />
          <Slider label="Sounds" value={s.sfx} onChange={(v) => onChange({ sfx: v })} disabled={!hubSound.sfx} hint={hubSound.sfx ? undefined : off} />
          <Pick label="How to steer" value={s.control} onChange={(v) => onChange({ control: v })} options={[{ id: 'stick', name: 'Joystick' }, { id: 'touch', name: 'Follow my finger' }]} />
          <Pick label="Sparkles" hint="Pick Fewer if the game feels slow" value={s.quality} onChange={(v) => onChange({ quality: v })} options={[{ id: 'auto', name: 'Auto' }, { id: 'high', name: 'Lots' }, { id: 'low', name: 'Fewer' }]} />
          <Toggle label="Screen shake" on={s.shake} onChange={(v) => onChange({ shake: v })} />
          <Toggle label="Show numbers" hint="How hard each hit was" on={s.numbers} onChange={(v) => onChange({ numbers: v })} />
        </div>
      </div>
    </Screen>
  );
}

export function HowTo({ onClose, first }: { onClose: () => void; first?: boolean }) {
  return (
    <Sheet title="How to play" onClose={onClose} className="cc-sheet--how">
      <ol className="cc-how">
        <li>
          <span className="cc-how__pic">
            <CritterView id="nutty" size={84} run={1} />
          </span>
          <b>Run!</b>
          <small>Drag your finger anywhere. You attack all by yourself.</small>
        </li>
        <li>
          <span className="cc-how__pic">
            <Art id="howstar" size={72} r={24} draw={(c) => star(c, '#5ac8ff', true)} />
          </span>
          <b>Grab stars</b>
          <small>Fill up the bar, then pick a new power.</small>
        </li>
        <li>
          <span className="cc-how__pic">
            <Art id="howchest" size={76} r={30} draw={(c) => chest(c, 0)} />
          </span>
          <b>Find chests</b>
          <small>Golden critters and bosses drop them.</small>
        </li>
        <li>
          <span className="cc-how__pic">
            <Recipe id="acorn" known={false} hasPassive size={36} />
          </span>
          <b>Evolve!</b>
          <small>Full power + helper item + a chest = wow!</small>
        </li>
      </ol>
      <div className="cc-sheet__btns">
        <Btn kind="go" onClick={onClose}>
          {first ? "Let's go!" : 'Got it!'}
        </Btn>
      </div>
    </Sheet>
  );
}
