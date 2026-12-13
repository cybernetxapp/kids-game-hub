import { useState } from 'react';
import { abilityById } from '../data/abilities';
import { bossById } from '../data/creatures';
import { CRITTERS, critterById, MAX_CRITTER_LEVEL, type CritterId } from '../data/critters';
import { DIFFICULTIES, type DifficultyId } from '../data/difficulty';
import { WORLDS, worldById, type WorldId } from '../data/worlds';
import type { RunMode } from '../engine/sim';
import { clock, critterLevel, critterProgress, critterUnlocked, endlessUnlocked, worldStars, worldUnlocked, type CritterSave } from '../progress/save';
import { AbilityIcon, CreatureArt, CritterView, WorldPic } from './art';
import { Btn, Icon, Meter, Screen, Stars } from './kit';

/** Choosing a critter, then a world, then how hard. One decision per screen. */

export function CritterSelect({ save, onBack, onPick, onTap }: { save: CritterSave; onBack: () => void; onPick: (id: CritterId) => void; onTap: () => void }) {
  const [id, setId] = useState<CritterId>(save.last.critter);
  const def = critterById(id);
  const open = critterUnlocked(save, id);
  const lv = critterLevel(save.critters[id].xp);
  const ab = abilityById(def.start);
  const prog = critterProgress(save, id);
  return (
    <Screen title="Pick your critter" onBack={onBack} className="cc-critters">
      <div className="cc-critters__row" role="radiogroup" aria-label="Critters">
        {CRITTERS.map((c) => {
          const ok = critterUnlocked(save, c.id);
          const r = save.critters[c.id];
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={id === c.id}
              aria-label={ok ? `${c.name} the ${c.animal}` : `Locked critter. ${c.unlock}`}
              className={`cc-critter${id === c.id ? ' is-on' : ''}${ok ? '' : ' is-locked'}`}
              style={{ ['--c' as string]: c.color }}
              onClick={() => {
                onTap();
                setId(c.id);
              }}
            >
              <CritterView id={c.id} size={104} hat={r.hat} outfit={r.outfit} dark={!ok} still={id !== c.id} win={id === c.id && ok} />
              <b>{ok ? c.name : '???'}</b>
              {!ok && (
                <span className="cc-critter__lock">
                  <Icon name="lock" size={18} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="cc-card cc-critters__info">
        {open ? (
          <>
            <div className="cc-critters__who">
              <h3>
                {def.name} <small>the {def.animal}</small>
              </h3>
              <p>{def.personality}</p>
              <div className="cc-critters__lv">
                <b>Level {lv.level}</b>
                <Meter k={lv.into / lv.need} color="#ffc93c" />
                {lv.level >= MAX_CRITTER_LEVEL && <small>Max!</small>}
              </div>
            </div>
            <div className="cc-critters__start">
              <AbilityIcon id={def.start} size={52} />
              <div>
                <b>{ab.name}</b>
                <small>{ab.levels[0].text}</small>
              </div>
            </div>
            <div className="cc-critters__bonus">
              <Icon name="star" size={22} />
              <b>{def.bonus}</b>
            </div>
            <Btn kind="go" onClick={() => onPick(id)} label={`Play as ${def.name}`}>
              Let's go!
            </Btn>
          </>
        ) : (
          <>
            <div className="cc-critters__who">
              <h3>A new friend is waiting</h3>
              <p>To unlock: {def.unlock.toLowerCase()}.</p>
            </div>
            <div className="cc-critters__goal">
              <Meter k={prog.now / prog.goal} color="#6bd46a" />
              <b>{prog.label}</b>
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}

export function WorldSelect({ save, onBack, onPick }: { save: CritterSave; onBack: () => void; onPick: (id: WorldId) => void }) {
  return (
    <Screen title="Where to?" onBack={onBack} className="cc-worlds">
      <div className="cc-worlds__row">
        {WORLDS.map((w) => {
          const open = worldUnlocked(save, w.id);
          return (
            <button key={w.id} type="button" className={`cc-world${open ? '' : ' is-locked'}`} disabled={!open} aria-label={open ? w.name : `${w.name} (locked). ${w.unlock}`} onClick={() => onPick(w.id)} style={{ ['--c' as string]: w.colors.accent }}>
              <span className="cc-world__pic">
                <WorldPic id={w.id} w={220} h={150} />
                <span className="cc-world__boss">
                  <CreatureArt id={w.bosses[w.bosses.length - 1].id} size={84} dark={!(save.book[w.bosses[w.bosses.length - 1].id] !== undefined)} />
                </span>
                {!open && (
                  <span className="cc-world__lock">
                    <Icon name="lock" size={34} />
                  </span>
                )}
              </span>
              <b>{w.name}</b>
              <small>{open ? w.about : w.unlock}</small>
              {open && <Stars n={worldStars(save, w.id)} size={20} />}
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

export function DifficultySelect({ save, world, onBack, onStart, onTap }: { save: CritterSave; world: WorldId; onBack: () => void; onStart: (d: DifficultyId, m: RunMode) => void; onTap: () => void }) {
  const [diff, setDiff] = useState<DifficultyId>(save.last.difficulty);
  const endlessOpen = endlessUnlocked(save);
  const [mode, setMode] = useState<RunMode>(endlessOpen ? save.last.mode : 'adventure');
  const w = worldById(world);
  const best = save.endless[world];
  return (
    <Screen title={w.name} onBack={onBack} className="cc-diff">
      <div className="cc-diff__modes" role="radiogroup" aria-label="Kind of run">
        <button type="button" role="radio" aria-checked={mode === 'adventure'} className={`cc-mode${mode === 'adventure' ? ' is-on' : ''}`} onClick={() => (onTap(), setMode('adventure'))}>
          <span className="cc-mode__faces">
            {w.bosses.map((b) => (
              <CreatureArt key={b.id} id={b.id} size={46} dark={save.book[b.id] === undefined} />
            ))}
          </span>
          <b>Adventure Run</b>
          <small>
            About {Math.round(w.minutes)} minutes. Beat {save.book[w.bosses[w.bosses.length - 1].id] !== undefined ? bossById(w.bosses[w.bosses.length - 1].id).name.replace(/^The /, 'the ') : 'the big boss'} to win!
          </small>
        </button>
        <button type="button" role="radio" aria-checked={mode === 'endless'} className={`cc-mode cc-mode--endless${mode === 'endless' ? ' is-on' : ''}`} disabled={!endlessOpen} onClick={() => (onTap(), setMode('endless'))} aria-label={endlessOpen ? 'Endless Chaos' : 'Endless Chaos (locked). Win an Adventure Run'}>
          <span className="cc-mode__big">{endlessOpen ? '∞' : <Icon name="lock" size={34} />}</span>
          <b>Endless Chaos</b>
          <small>{!endlessOpen ? 'Win an Adventure Run to unlock' : best ? `How long can you last? Best: ${clock(best)}` : 'How long can you last?'}</small>
        </button>
      </div>
      <div className="cc-diff__row" role="radiogroup" aria-label="Difficulty">
        {DIFFICULTIES.map((d) => (
          <button key={d.id} type="button" role="radio" aria-checked={diff === d.id} aria-label={`${d.name}. ${d.about}`} className={`cc-diffbtn${diff === d.id ? ' is-on' : ''}`} style={{ ['--c' as string]: d.color }} onClick={() => (onTap(), setDiff(d.id))}>
            <Stars n={d.stars} size={22} />
            <b>{d.name}</b>
            <small>{d.about}</small>
            {(save.wins[world]?.[d.id] ?? 0) > 0 && (
              <span className="cc-diffbtn__won" aria-label="Won">
                <Icon name="check" size={18} />
              </span>
            )}
          </button>
        ))}
      </div>
      <Btn kind="go" icon="play" className="cc-diff__go" onClick={() => onStart(diff, mode)}>
        Start!
      </Btn>
    </Screen>
  );
}
