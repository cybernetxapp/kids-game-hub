import { useState } from 'react';
import { SPECIES_BY_ID, type Stage } from '../data/dragons';
import { elementOf } from '../data/elements';
import { resourceName, type FoodId } from '../data/resources';
import * as L from '../engine/logic';
import type { LdiSave } from '../engine/state';
import { DragonPic, ResIcon } from './art';
import { Icon } from './icons';
import { Btn, DragonChip, Panel } from './kit';

/** What a wish is about, in a few words (also used for the little card on the island). */
export function wishText(save: LdiSave): string {
  const w = save.wish;
  if (!w) return '';
  const name = L.dragonById(save, w.dragon)?.name ?? 'A dragon';
  switch (w.kind) {
    case 'snack':
      return `${name} wishes for some ${resourceName(w.food!)}`;
    case 'splash':
      return `${name} wishes for a splash`;
    case 'friend':
      return `${name} wishes for a friend to play with`;
    case 'song':
      return `${name} wishes for a song`;
    case 'cuddle':
      return `${name} wishes for a cuddle`;
  }
}

const NOTE_COLORS = ['#FF8FB1', '#FFB300', '#7A4CD9'];

/** Three soft notes to sing. `sung` says which have been sung already. */
export function Notes({ sung, onNote }: { sung: boolean[]; onNote: (i: number) => void }) {
  return (
    <div className="ldi-notes" role="group" aria-label="Sing three notes">
      {sung.map((done, i) => (
        <button key={i} type="button" className={`ldi-note-btn${done ? ' is-sung' : ''}`} style={{ background: NOTE_COLORS[i] }} onClick={() => onNote(i)} aria-label={`Note ${i + 1}${done ? ', sung' : ''}`}>
          <Icon name="music" size={34} />
        </button>
      ))}
    </div>
  );
}

const SPLASHES = 5;
const CUDDLES = 3;

export function WishPanel({
  save,
  calm,
  onClose,
  onFeed,
  onGrant,
  onLater,
  onNote,
  onTap,
}: {
  save: LdiSave;
  calm: boolean;
  onClose: () => void;
  onFeed: (dragon: string, food: FoodId) => void;
  /** Everything the wish asked for has been done. */
  onGrant: (friend?: string) => void;
  onLater: () => void;
  onNote: (i: number) => void;
  onTap: (kind: 'splash' | 'cuddle') => void;
}) {
  const [count, setCount] = useState(0);
  const [sung, setSung] = useState([false, false, false]);
  const w = save.wish;
  const d = w ? L.dragonById(save, w.dragon) : undefined;
  if (!w || !d) return null;
  const sp = SPECIES_BY_ID.get(d.species)!;
  const el = elementOf(sp.element);

  const tap = (kind: 'splash' | 'cuddle', goal: number) => {
    onTap(kind);
    if (count + 1 >= goal) onGrant();
    else setCount(count + 1);
  };
  const sing = (i: number) => {
    onNote(i);
    const next = sung.map((s, j) => s || j === i);
    setSung(next);
    if (next.every(Boolean)) onGrant();
  };
  const dots = (goal: number) => (
    <div className="ldi-dots" aria-label={`${count} of ${goal}`}>
      {Array.from({ length: goal }, (_, i) => (
        <span key={i} className={i < count ? 'is-on' : ''} />
      ))}
    </div>
  );

  return (
    <Panel title="A dragon wish" subtitle={wishText(save)} onClose={onClose}>
      <div className="ldi-portrait" style={{ background: `radial-gradient(circle at 50% 70%, ${el.colors.light}, ${el.colors.main})` }}>
        <DragonPic species={d.species} stage={d.stage as Stage} size={190} animate={!calm} pose={(t) => ({ happy: count || sung.some(Boolean) ? 1 : 0, look: 0.4, blink: t % 4 > 3.85 })} />
      </div>
      <div className="ldi-box ldi-wish">
        {w.kind === 'snack' &&
          (save.res[w.food!] > 0 ? (
            <Btn kind="gold" onClick={() => onFeed(d.id, w.food!)}>
              <ResIcon id={w.food!} size={30} /> Give {d.name} some {resourceName(w.food!)}
            </Btn>
          ) : (
            <p className="ldi-box__text">
              <ResIcon id={w.food!} size={24} /> You can grow {resourceName(w.food!)} on a farm. {d.name} will wait for you!
            </p>
          ))}
        {w.kind === 'splash' && (
          <>
            <p className="ldi-box__text">Off to the Water Habitat together!</p>
            <button type="button" className="ldi-bigtap ldi-bigtap--splash" onClick={() => tap('splash', SPLASHES)}>
              Splash!
            </button>
            {dots(SPLASHES)}
          </>
        )}
        {w.kind === 'cuddle' && (
          <>
            <button type="button" className="ldi-bigtap ldi-bigtap--cuddle" onClick={() => tap('cuddle', CUDDLES)}>
              <Icon name="heart" size={40} /> Cuddle
            </button>
            {dots(CUDDLES)}
          </>
        )}
        {w.kind === 'song' && (
          <>
            <p className="ldi-box__text">Tap the notes to sing.</p>
            <Notes sung={sung} onNote={sing} />
          </>
        )}
        {w.kind === 'friend' && (
          <>
            <p className="ldi-box__text">Who should come over to play?</p>
            <div className="ldi-helpers__list">
              {save.dragons
                .filter((x) => x.id !== d.id)
                .slice(0, 12)
                .map((x) => (
                  <DragonChip key={x.id} d={x} size={56} onClick={() => onGrant(x.id)} />
                ))}
            </div>
          </>
        )}
      </div>
      <p className="ldi-hint">Granting a wish helps {d.stage < 2 ? `${d.name} grow` : 'the island'} and earns a little gold.</p>
      <Btn kind="soft" small onClick={onLater}>
        Maybe later
      </Btn>
    </Panel>
  );
}
