import { useEffect, useMemo, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { CAMP_ITEMS, CAMP_ITEM_BY_ID, CAMP_SPOTS } from '../data/rewards';
import { ENV_BY_ID } from '../data/environments';
import { AnimalArt } from '../art/animals';
import { CampItemArt } from '../art/camp';
import { Explorer } from '../art/explorer';
import { CampScene } from '../art/scenes';
import { campItemUnlocked, totalStars } from '../engine/progress';
import { PRESET_EXPLORERS } from '../data/rewards';
import type { SafariSave } from '../engine/types';
import { Icon } from './kit';
import { TopBar } from './Screens';

/**
 * The safari camp: place treasures on the camp spots, and see discovered animals wandering about.
 * Tap a treasure in the tray, then tap a spot. Tap a placed treasure (with nothing chosen) to put
 * it back in the tray. Nothing is ever spent or lost.
 */
export function Camp({ save, audio, onHome, onChange }: { save: SafariSave; audio: SafariAudio; onHome: () => void; onChange: (placed: Record<string, string>, seen: string[]) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const placed = save.camp.placed;
  const unlocked = CAMP_ITEMS.filter((c) => campItemUnlocked(save, c.id));
  const placedIds = new Set(Object.values(placed));
  const inTray = unlocked.filter((c) => !placedIds.has(c.id));
  const locked = CAMP_ITEMS.filter((c) => !campItemUnlocked(save, c.id));
  const newOnes = unlocked.filter((c) => !save.camp.seen.includes(c.id)).map((c) => c.id);

  useEffect(() => {
    void audio.say([line('camp'), ...(newOnes.length ? [{ pause: 300 }, line('camp-new')] : [])]);
    audio.setMusic(true);
    // Everything visible now counts as seen.
    if (newOnes.length) onChange(placed, [...save.camp.seen, ...newOnes]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Up to eight discovered animals wander around the camp.
  const visitors = useMemo(() => save.discovered.slice(-8), [save.discovered]);

  function tapSpot(i: number) {
    audio.unlock();
    const key = String(i);
    const here = placed[key];
    const next = { ...placed };
    if (selected) {
      // Move the chosen item here (from the tray or another spot). Anything already here goes back.
      for (const [k, v] of Object.entries(next)) if (v === selected) delete next[k];
      next[key] = selected;
      setSelected(null);
      audio.sfx('pop');
      onChange(next, save.camp.seen);
    } else if (here) {
      delete next[key];
      audio.sfx('whoosh');
      onChange(next, save.camp.seen);
    }
  }

  return (
    <div className="ls-camp">
      <div className="ls-bg"><CampScene /></div>
      <TopBar save={save} onHome={onHome} title="Safari Camp" />
      <div className="ls-camp__ground">
        {CAMP_SPOTS.map((s, i) => {
          const item = placed[String(i)];
          return (
            <button
              key={i}
              type="button"
              className={`ls-campspot${item ? ' has-item' : ''}${selected ? ' is-target' : ''}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, zIndex: Math.round(s.y) }}
              onClick={() => tapSpot(i)}
              aria-label={item ? `${CAMP_ITEM_BY_ID[item].name}. Tap to put it away.` : 'Empty spot'}
            >
              {item ? <CampItemArt id={item} size="100%" /> : <span className="ls-campspot__mark" aria-hidden="true" />}
            </button>
          );
        })}
        {visitors.map((id, i) => (
          <span key={id} className={`ls-visitor ls-visitor--${i % 4}`} style={{ top: `${62 + (i % 4) * 8}%`, ['--rest' as string]: `${6 + i * 11}%`, animationDelay: `${-i * 3.1}s`, zIndex: 62 + (i % 4) * 8 }} aria-hidden="true">
            <AnimalArt id={id} behaviour={i % 3 === 0 ? 'walk' : i % 3 === 1 ? 'play' : 'eat'} />
          </span>
        ))}
        <span className="ls-camp__me" aria-hidden="true">
          <Explorer look={save.explorer ?? PRESET_EXPLORERS[0]} size={70} wave />
        </span>
      </div>
      <div className="ls-tray" role="group" aria-label="Your treasures">
        {inTray.length === 0 && locked.length === 0 && <span className="ls-tray__empty">Every treasure is out!</span>}
        {inTray.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`ls-tray__item${selected === c.id ? ' is-on' : ''}${newOnes.includes(c.id) ? ' is-new' : ''}`}
            onClick={() => {
              audio.unlock();
              audio.sfx('tap');
              setSelected(selected === c.id ? null : c.id);
            }}
            aria-pressed={selected === c.id}
            aria-label={c.name}
          >
            <CampItemArt id={c.id} size={54} />
          </button>
        ))}
        {locked.slice(0, 4).map((c) => (
          <div key={c.id} className="ls-tray__item is-locked" aria-label={`${c.name}: locked`}>
            <span className="ls-tray__shadow"><CampItemArt id={c.id} size={54} /></span>
            <span className="ls-tray__need">
              {c.environment ? ENV_BY_ID[c.environment].short : <><Icon name="star" size={14} />{c.stars}</>}
            </span>
          </div>
        ))}
      </div>
      {selected && <p className="ls-camp__hint">Tap a spot to put it there</p>}
      <span className="ls-sr">{totalStars(save)} stars</span>
    </div>
  );
}
