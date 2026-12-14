import { useEffect, useRef, useState } from 'react';
import type { Sound } from '../audio/Sound';
import { abilityById, MAX_ABILITY_LEVEL, type AbilityId } from '../data/abilities';
import { maxPassiveLevel, passiveById } from '../data/passives';
import { perkById, type PerkId } from '../data/perks';
import { abilityForPassive, passiveLevel, type Build, type Card, type ChestReward } from '../engine/build';
import type { Settings } from '../progress/save';
import { drawEvolution } from '../render/evolutionArt';
import { chest, coinsIcon, snackIcon } from '../render/propArt';
import { AbilityIcon, Art, CoinIcon, PassiveIcon, PerkIcon, Recipe } from './art';
import { Btn, Icon, Pips, Sheet, Slider } from './kit';

/** Panels that pop up during a run: pick a power, open a chest, watch an evolution, check your stuff. */

const cardName = (c: Card) => (c.kind === 'ability' ? abilityById(c.id).name : c.kind === 'passive' ? passiveById(c.id).name : c.kind === 'snack' ? 'Yummy Snack' : 'Shiny Acorns');
const cardText = (c: Card) => (c.kind === 'ability' ? abilityById(c.id).levels[c.level - 1].text : c.kind === 'passive' ? passiveById(c.id).text : c.kind === 'snack' ? 'Get lots of health back' : '+15 shiny acorns to spend');
const cardColor = (c: Card) => (c.kind === 'ability' ? abilityById(c.id).color : c.kind === 'passive' ? passiveById(c.id).color : c.kind === 'snack' ? '#ff7a9a' : '#ffc93c');
const cardIcon = (c: Card, size: number) => {
  if (c.kind === 'ability') return <AbilityIcon id={c.id} size={size} />;
  if (c.kind === 'passive') return <PassiveIcon id={c.id} size={size} />;
  return <Art id={c.kind} size={size} r={31} draw={c.kind === 'snack' ? snackIcon : coinsIcon} />;
};

/**
 * One choice out of `n`, by tap or number key. The panel can appear under a thumb that is busy
 * steering, so taps are ignored for a moment, and only the first one counts.
 */
function useCarefulPick(n: number, frozen: boolean, onPick: (i: number) => void) {
  const [live, setLive] = useState(false);
  const picked = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => setLive(true), 450);
    return () => clearTimeout(t);
  }, []);
  const pick = (i: number) => {
    if (!live || frozen || picked.current || i < 0 || i >= n) return;
    picked.current = true;
    onPick(i);
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useEffect(() => {
    const key = (e: KeyboardEvent) => pickRef.current(['1', '2', '3', '4'].indexOf(e.key));
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return { live, pick };
}

/** After a boss: one special perk for the rest of the run. */
export function PerkPanel({ perks, frozen, onPick }: { perks: readonly PerkId[]; frozen: boolean; onPick: (i: number) => void }) {
  const { live, pick } = useCarefulPick(perks.length, frozen, onPick);
  return (
    <div className="cc-scrim cc-scrim--perk">
      <div className={`cc-level${live ? ' is-live' : ''}`} role="dialog" aria-modal="true" aria-label="Boss beaten! Pick a perk">
        <h2>
          <span>Boss beaten!</span> Pick a perk
        </h2>
        <div className="cc-cards">
          {perks.map((id, i) => {
            const p = perkById(id);
            return (
              <button key={id} type="button" className="cc-upcard cc-upcard--perk" style={{ ['--c' as string]: p.color, animationDelay: `${i * 70}ms` }} onClick={() => pick(i)} aria-label={`${p.name}. ${p.text}`}>
                <span className="cc-upcard__pic">
                  <PerkIcon id={id} size={88} />
                </span>
                <b>{p.name}</b>
                <span className="cc-upcard__text">{p.text}</span>
                <small className="cc-upcard__run">Lasts the whole run</small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function LevelUpPanel({ level, cards, build, known, shuffles, frozen, onPick, onShuffle }: { level: number; cards: Card[]; build: Build; known: readonly AbilityId[]; shuffles: number; frozen: boolean; onPick: (i: number) => void; onShuffle: () => void }) {
  const { live, pick } = useCarefulPick(cards.length, frozen, onPick);
  return (
    <div className="cc-scrim cc-scrim--level">
      <div className={`cc-level${live ? ' is-live' : ''}`} role="dialog" aria-modal="true" aria-label={`Level ${level}! Pick one`}>
        <h2>
          <span>Level {level}!</span> Pick one
        </h2>
        <div className={`cc-cards${cards.length > 3 ? ' cc-cards--four' : ''}`}>
          {cards.map((c, i) => {
            const partner = c.kind === 'passive' ? abilityForPassive(c.id) : undefined;
            const recipe = c.kind === 'ability' ? c.id : partner && build.abilities.some((a) => a.id === partner && !a.evolved) ? partner : undefined;
            const isNew = 'isNew' in c && c.isNew;
            return (
              <button
                key={i}
                type="button"
                className={`cc-upcard${'combo' in c && c.combo ? ' is-combo' : ''}`}
                style={{ ['--c' as string]: cardColor(c), animationDelay: `${i * 70}ms` }}
                onClick={() => pick(i)}
                aria-label={`${cardName(c)}. ${isNew ? 'New! ' : 'level' in c ? `Level ${c.level}. ` : ''}${cardText(c)}`}
              >
                {isNew && <span className="cc-upcard__new">New!</span>}
                <span className="cc-upcard__pic">{cardIcon(c, 78)}</span>
                <b>{cardName(c)}</b>
                {'level' in c && <Pips n={c.level} of={c.kind === 'ability' ? MAX_ABILITY_LEVEL : maxPassiveLevel(c.id)} />}
                <span className="cc-upcard__text">{cardText(c)}</span>
                {recipe && (
                  <span className="cc-upcard__recipe">
                    <Recipe id={recipe} known={known.includes(recipe)} hasPassive={c.kind === 'passive' || passiveLevel(build, abilityById(recipe).evo.needs) > 0} size={26} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {shuffles > 0 && (
          <Btn small icon="shuffle" onClick={() => live && !frozen && onShuffle()} label={`Shuffle the cards. ${shuffles} left`}>
            Shuffle ({shuffles})
          </Btn>
        )}
      </div>
    </div>
  );
}

// ---- Chests ----------------------------------------------------------------------------------------------

export function ChestPanel({ reward, tier, sound, calm, onDone }: { reward: ChestReward; tier: number; sound: Sound; calm: boolean; onDone: () => void }) {
  const [stage, setStage] = useState<'shake' | 'open' | 'evolve'>('shake');
  const done = useRef(false);
  useEffect(() => {
    sound.play('chestShake');
    const t = setTimeout(() => {
      if (reward.evolve) setStage('evolve');
      else {
        sound.play('chestOpen');
        setStage('open');
      }
    }, 750);
    return () => clearTimeout(t);
  }, [reward, sound]);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    sound.play('tap');
    onDone();
  };
  if (stage === 'evolve' && reward.evolve) return <EvolvePanel id={reward.evolve} sound={sound} calm={calm} onDone={finish} />;
  return (
    <div className="cc-scrim">
      <div className={`cc-chest is-${stage}`} role="dialog" aria-modal="true" aria-label="Treasure chest">
        <div className="cc-rays" aria-hidden="true" />
        <Art key={stage} id={stage} size={stage === 'open' ? 110 : 170} r={30} oy={4} className="cc-chest__box" draw={(c) => chest(c, stage === 'open' ? 1 : 0, tier > 0)} />
        {stage === 'open' && (
          <>
            <h2>{reward.cards.length > 1 ? `${reward.cards.length} power-ups!` : reward.cards.length ? 'Power-up!' : 'Shiny acorns!'}</h2>
            <div className="cc-chest__cards">
              {reward.cards.map((c, i) => (
                <div key={i} className="cc-prize" style={{ ['--c' as string]: cardColor(c), animationDelay: `${0.12 + i * 0.16}s` }}>
                  {cardIcon(c, 56)}
                  <b>{cardName(c)}</b>
                  <small>{cardText(c)}</small>
                </div>
              ))}
              <div className="cc-prize cc-prize--coins" style={{ animationDelay: `${0.12 + reward.cards.length * 0.16}s` }}>
                <CoinIcon size={46} />
                <b>+{reward.coins}</b>
              </div>
            </div>
            <Btn kind="go" onClick={finish}>
              Yay!
            </Btn>
          </>
        )}
      </div>
    </div>
  );
}

const CHARGE = 1.55;

/** The big moment: the ability and its helper spin together, flash, and become something amazing. */
function EvolvePanel({ id, sound, calm, onDone }: { id: AbilityId; sound: Sound; calm: boolean; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(false);
  const a = abilityById(id);
  useEffect(() => {
    sound.play('evoCharge');
    const t = setTimeout(() => {
      sound.play('evolve');
      setShown(true);
    }, CHARGE * 1000);
    const cv = ref.current;
    const c = cv?.getContext('2d');
    let raf = 0;
    if (cv && c) {
      const start = performance.now();
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const k = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(1, Math.round(cv.clientWidth * k));
        const h = Math.max(1, Math.round(cv.clientHeight * k));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, w, h);
        drawEvolution(c, w, h, id, Math.max(0, now - start) / 1000, CHARGE, calm);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [id, sound, calm]);
  return (
    <div className="cc-scrim cc-scrim--evolve">
      <canvas ref={ref} className="cc-evolve__fx" aria-hidden="true" />
      <div className="cc-evolve" role="dialog" aria-modal="true" aria-label={shown ? `Evolution! ${a.evo.name}` : 'Evolving'}>
        {shown && (
          <>
            <span className="cc-evolve__tag">Evolution!</span>
            <h2 style={{ ['--c' as string]: a.evo.color }}>{a.evo.name}</h2>
            <p>{a.evo.about}</p>
            <Btn kind="gold" onClick={onDone}>
              Wow!
            </Btn>
          </>
        )}
      </div>
    </div>
  );
}

// ---- My stuff (the run's own pause menu) ---------------------------------------------------------------------

export function RunPanel({ build, perks, ready, known, settings, hubSound, onSettings, onClose, onQuit }: { build: Build; perks: readonly PerkId[]; /** A chest would evolve something right now. */ ready: boolean; known: readonly AbilityId[]; settings: Settings; hubSound: { sfx: boolean; music: boolean }; onSettings: (p: Partial<Settings>) => void; onClose: () => void; onQuit: () => void }) {
  const [sure, setSure] = useState(false);
  if (sure)
    return (
      <Sheet key="sure" title="Finish this run?" onClose={() => setSure(false)} className="cc-sheet--small">
        <p>You keep everything you found: acorns, pops and discoveries.</p>
        <div className="cc-sheet__btns">
          <Btn kind="go" onClick={() => setSure(false)}>
            Keep playing
          </Btn>
          <Btn onClick={onQuit}>Finish run</Btn>
        </div>
      </Sheet>
    );
  return (
    <Sheet key="stuff" title="My stuff" onClose={onClose} className="cc-sheet--run">
      <div className="cc-run">
        <div>
          <h3>Powers</h3>
          <ul className="cc-run__list">
            {build.abilities.map((a) => {
              const def = abilityById(a.id);
              const has = passiveLevel(build, def.evo.needs) > 0;
              const full = a.level >= MAX_ABILITY_LEVEL;
              return (
                <li key={a.id} className={a.evolved ? 'is-evo' : ''}>
                  <AbilityIcon id={a.id} evolved={a.evolved} size={42} />
                  <div>
                    <b>{a.evolved ? def.evo.name : def.name}</b>
                    {a.evolved ? <small>Evolved!</small> : <Pips n={a.level} of={MAX_ABILITY_LEVEL} />}
                    {!a.evolved && full && <small>{has ? (ready ? 'Ready! Open a chest!' : 'Nearly ready...') : `Find ${passiveById(def.evo.needs).name}`}</small>}
                  </div>
                  {!a.evolved && <Recipe id={a.id} known={known.includes(a.id)} hasPassive={has} size={28} />}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3>Helper items</h3>
          {build.passives.length ? (
            <ul className="cc-run__items">
              {build.passives.map((p) => (
                <li key={p.id}>
                  <PassiveIcon id={p.id} size={36} />
                  <b>{passiveById(p.id).name}</b>
                  <Pips n={p.level} of={maxPassiveLevel(p.id)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="cc-run__none">None yet. They show up when you level up.</p>
          )}
          {perks.length > 0 && (
            <>
              <h3>Boss perks</h3>
              <ul className="cc-run__items">
                {perks.map((id) => (
                  <li key={id}>
                    <PerkIcon id={id} size={36} />
                    <div>
                      <b>{perkById(id).name}</b>
                      <small>{perkById(id).text}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="cc-run__tip">
            <Icon name="star" size={18} /> Full power + its helper item + a chest = evolution!
          </p>
          <Slider label="Music" value={settings.music} onChange={(v) => onSettings({ music: v })} disabled={!hubSound.music} />
          <Slider label="Sounds" value={settings.sfx} onChange={(v) => onSettings({ sfx: v })} disabled={!hubSound.sfx} />
        </div>
      </div>
      <div className="cc-sheet__btns">
        <Btn kind="go" icon="play" onClick={onClose}>
          Keep playing
        </Btn>
        <Btn onClick={() => setSure(true)}>Finish run</Btn>
      </div>
    </Sheet>
  );
}
