import { useCallback, useEffect, useRef, useState } from 'react';
import { artOf } from '../art';
import type { Sfx } from '../audio/Sound';
import { challengeById, CHALLENGES, check } from '../data/challenges';
import { setById } from '../data/sets';
import { shopById } from '../data/shops';
import { hangsOnWall, onLeftWall, startSize } from '../data/stickers';
import type { Category, ShopId, StickerDef } from '../data/types';
import type { Point } from '../engine/gesture';
import { commit, redo, undo, type History } from '../engine/history';
import { add, change, duplicate, find, MAX_STICKERS, remove, reorder, type Placed, type Scene } from '../engine/scene';
import { growFromFeet, snapper } from '../engine/snap';
import type { AlbumResult } from '../progress/save';
import { Icon } from './icons';
import { Btn, Dialog, Stars } from './kit';
import { Library, type Grab } from './Library';
import { Stage, type StageHandle } from './Stage';

/** The decorating screen: the shop, the tray of stickers and the tools for the picked sticker. */

interface Props {
  shop: ShopId;
  history: History;
  onHistory: (h: History) => void;
  stars: number;
  done: readonly string[];
  challengeId: string | null;
  beside: boolean;
  paused: boolean;
  /** The snap helper, on or off. */
  snap: boolean;
  onSnap: (on: boolean) => void;
  sfx: (s: Sfx) => void;
  onSave: () => AlbumResult['result'];
  onBack: () => void;
  onChallenge: (id: string | null) => void;
  onFinish: (id: string) => void;
  /** The shop's ready-made layout. */
  starter: () => Scene;
}

/** A sticker from the tray, held at a spot. Wall things face along the wall they are over. */
const held0 = (def: StickerDef, at: Point): Placed => ({ uid: -1, id: def.id, x: at.x, y: at.y, k: startSize(def.id), r: 0, f: hangsOnWall(def.id) && onLeftWall(at.x, at.y) });

const sizeOf = (id: string) => artOf(id);
const spotFor = (def: StickerDef, n: number): Point => {
  // Tapped stickers land somewhere sensible, each a little further along so they don't pile up.
  const step = n % 6;
  return hangsOnWall(def.id) || def.cat === 'decor' || def.cat === 'signs' ? { x: 600 + step * 38, y: 400 + step * 26 } : { x: 380 + step * 46, y: 900 + (step % 3) * 44 };
};

export function Decorate(p: Props) {
  const { shop, history, onHistory, stars, beside, paused, snap, sfx } = p;
  const scene = history.now;
  const [selected, setSelected] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [cat, setCat] = useState<Category>('characters');
  const [zoomed, setZoomed] = useState(false);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const [open, setOpen] = useState<'ideas' | 'fresh' | null>(null);
  const [flash, setFlash] = useState(0);
  const [held, setHeld] = useState<Grab | null>(null);
  const stage = useRef<StageHandle>(null);
  const ghost = useRef<HTMLImageElement>(null);
  const tapped = useRef(0);
  const latest = useRef({ history, onHistory });
  latest.current = { history, onHistory };

  const say = useCallback((text: string) => setToast((t) => ({ text, n: (t?.n ?? 0) + 1 })), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const apply = useCallback((next: Scene) => {
    const { history: h, onHistory: set } = latest.current;
    const after = commit(h, next);
    if (after !== h) {
      latest.current.history = after;
      set(after);
    }
    return after !== h;
  }, []);

  const pick = useCallback(
    (uid: number | null) => {
      setSelected(uid);
      if (uid !== null) sfx('tap');
    },
    [sfx],
  );
  const onChange = useCallback(
    (next: Scene) => {
      if (apply(next)) sfx('stick');
    },
    [apply, sfx],
  );

  const put = useCallback(
    (def: StickerDef, at: Point) => {
      const before = latest.current.history.now;
      const want = held0(def, at);
      const { uid: _, ...spot } = stage.current?.hover(want).spot ?? want;
      stage.current?.leave();
      const next = add(before, spot);
      if (next === before) {
        sfx('nope');
        say(`Wow, ${MAX_STICKERS} stickers! This shop is full.`);
        return;
      }
      apply(next);
      const { uid } = next[next.length - 1];
      setSelected(uid);
      setFresh(uid);
      sfx('stick');
    },
    [apply, say, sfx],
  );

  // ---- Pulling a sticker out of the tray ----
  const onGrab = useCallback(
    (g: Grab) => {
      setHeld(g);
      setSelected(null);
      sfx('peel');
    },
    [sfx],
  );
  useEffect(() => {
    if (!held) return;
    const { w, h } = artOf(held.def.id);
    const move = (x: number, y: number) => {
      const el = ghost.current;
      const s = (stage.current?.scale() ?? 0.4) * startSize(held.def.id);
      const at = stage.current?.toScene(x, y - lift);
      const over = at && stage.current?.hover(held0(held.def, at));
      if (!at) stage.current?.leave();
      const px = over ? over.px : { x, y: y - lift };
      if (el) el.style.transform = `translate(${px.x - w / 2}px, ${px.y - h / 2}px) scale(${over?.spot.f ? -s : s}, ${s})`;
    };
    // Touch: float the sticker just above the finger so it can be seen.
    const lift = 26;
    move(held.x, held.y);
    const onMove = (e: PointerEvent) => e.pointerId === held.pointerId && move(e.clientX, e.clientY);
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== held.pointerId) return;
      setHeld(null);
      const at = e.type === 'pointerup' ? stage.current?.toScene(e.clientX, e.clientY - lift) : null;
      if (at) put(held.def, at);
      else {
        stage.current?.leave();
        sfx('undo');
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [held, put, sfx]);

  useEffect(() => {
    if (!paused) return;
    setHeld(null);
    stage.current?.leave();
    stage.current?.finish();
  }, [paused]);

  const onAdd = useCallback(
    (def: StickerDef) => {
      const spot = spotFor(def, tapped.current++);
      const mid = stage.current?.middle();
      put(def, zoomed && mid ? mid : spot);
    },
    [put, zoomed],
  );
  const onLocked = useCallback(
    (def: StickerDef) => {
      sfx('nope');
      say(`Earn ${setById(def.set!).stars} stars from ideas to open ${setById(def.set!).name}!`);
    },
    [say, sfx],
  );

  // ---- Tools ----
  const picked = find(scene, selected);
  const tool = (sound: Sfx, fn: (s: NonNullable<typeof picked>) => Scene) => () => {
    if (!picked) return;
    if (apply(fn(picked))) sfx(sound);
    else sfx('nope');
  };
  const resize = (s: Placed, k: number) => change(scene, s.uid, snap ? growFromFeet(s, k) : { k });
  const bigger = tool('turn', (s) => resize(s, s.k * 1.18));
  const smaller = tool('turn', (s) => resize(s, s.k / 1.18));
  const turn = tool('turn', (s) => change(scene, s.uid, { r: s.r + 15 }));
  const flip = tool('turn', (s) => change(scene, s.uid, { f: !s.f }));
  const front = tool('tap', (s) => reorder(scene, s.uid, 1, sizeOf));
  const behind = tool('tap', (s) => reorder(scene, s.uid, -1, sizeOf));
  const copy = () => {
    if (!picked) return;
    let next = duplicate(scene, picked.uid);
    if (snap && next !== scene) {
      const made = next[next.length - 1];
      const { x, y, f } = snapper(shop, next, made)(made, 40);
      next = change(next, made.uid, { x, y, f });
    }
    if (!apply(next)) {
      sfx('nope');
      say(`Wow, ${MAX_STICKERS} stickers! This shop is full.`);
      return;
    }
    const { uid } = next[next.length - 1];
    setSelected(uid);
    setFresh(uid);
    sfx('copy');
  };
  const bin = () => {
    if (!picked) return;
    apply(remove(scene, picked.uid));
    setSelected(null);
    sfx('bin');
  };
  const step = (fn: typeof undo) => {
    stage.current?.finish();
    const { history: h } = latest.current;
    const after = fn(h);
    if (after === h) return;
    onHistory(after);
    if (!find(after.now, selected)) setSelected(null);
    sfx('undo');
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (open) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 'z') step(e.shiftKey ? redo : undo);
      else if (e.key.toLowerCase() === 'y') step(redo);
      else return;
      e.preventDefault();
      return;
    }
    const nudge = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    // Arrow keys belong to the tray while it has the focus.
    if (!picked || (nudge && (e.target as Element).closest('.sss-library'))) return;
    if (nudge) apply(change(scene, picked.uid, { x: picked.x + nudge[0], y: picked.y + nudge[1] }));
    else if (e.key === 'Delete' || e.key === 'Backspace') bin();
    else if (e.key === 'Escape') setSelected(null);
    else return;
    e.preventDefault();
  };

  const save = () => {
    stage.current?.finish();
    const result = p.onSave();
    if (result === 'saved') {
      setSelected(null);
      setFlash((n) => n + 1);
      sfx('photo');
      say('Saved in My Creations!');
    } else {
      sfx('tap');
      say(result === 'already' ? 'This one is already in My Creations.' : 'My Creations is full. Take one out to make room.');
    }
  };

  // ---- Challenge ----
  const challenge = challengeById(p.challengeId);
  const progress = challenge?.shop === shop ? check(challenge, scene) : null;
  const ticked = progress?.ticks.filter((t) => t.done).length ?? 0;
  const seen = useRef(ticked);
  useEffect(() => {
    if (ticked > seen.current) sfx('tick');
    seen.current = ticked;
  }, [ticked, sfx]);

  const startOver = (next: Scene) => {
    setOpen(null);
    setSelected(null);
    if (apply(next)) {
      sfx('bin');
      say('Changed your mind? Tap undo.');
    }
  };

  const ideas = CHALLENGES.filter((c) => c.shop === shop);
  return (
    <div className="sss-decorate" data-beside={beside || undefined} style={{ '--shop': shopById(shop).color, '--shop-soft': shopById(shop).soft } as React.CSSProperties} onKeyDown={onKeyDown} aria-label={shopById(shop).name}>
      <div className="sss-bar">
        <Btn icon="back" label="Back to all shops" onClick={() => { stage.current?.finish(); p.onBack(); }} />
        <Btn icon="undo" label="Undo" disabled={!history.past.length} onClick={() => step(undo)} />
        <Btn icon="redo" label="Redo" disabled={!history.future.length} onClick={() => step(redo)} />
        <Btn icon="save" label="Save to My Creations" kind="go" onClick={save} />
      </div>

      <div className="sss-middle">
        <Stage ref={stage} shop={shop} scene={scene} selected={selected} fresh={fresh} snap={snap} onSnap={() => sfx('snap')} onSelect={pick} onChange={onChange} onLift={() => sfx('peel')} onZoomed={setZoomed} />
        <button
          type="button"
          className="sss-btn sss-btn--round sss-corner sss-corner--snap"
          aria-label="Snap helper"
          aria-pressed={snap}
          title="Snap helper"
          onClick={() => {
            p.onSnap(!snap);
            sfx(snap ? 'undo' : 'snap');
            say(snap ? 'Snap is off. Stickers go anywhere!' : 'Snap is on. Stickers find their place!');
          }}
        >
          <Icon name="magnet" />
        </button>
        <Btn className="sss-corner sss-corner--fresh" icon="fresh" label="Start again" onClick={() => setOpen('fresh')} />
        <Btn className="sss-corner sss-corner--zoom" icon={zoomed ? 'unzoom' : 'zoom'} label={zoomed ? 'See the whole shop' : 'Look closer'} onClick={() => stage.current?.zoom()} />
        <button type="button" className={`sss-corner sss-idea ${progress?.done ? 'is-done' : ''}`} aria-label={progress ? `${challenge!.name}: ${ticked} of ${progress.ticks.length} done` : 'Decorating ideas'} onClick={() => setOpen('ideas')}>
          <Icon name={progress?.done ? 'tick' : 'star'} size={30} />
          {progress && <b>{ticked}/{progress.ticks.length}</b>}
        </button>
        {flash > 0 && <div key={flash} className="sss-flash" aria-hidden="true" />}
        <div className="sss-toast-spot" role="status">{toast && <p key={toast.n} className="sss-toast">{toast.text}</p>}</div>
      </div>

      <div className="sss-tools" role="toolbar" aria-label="Change the picked sticker">
        <Btn icon="smaller" label="Smaller" disabled={!picked} onClick={smaller} />
        <Btn icon="bigger" label="Bigger" disabled={!picked} onClick={bigger} />
        <Btn icon="turn" label="Turn" disabled={!picked} onClick={turn} />
        <Btn icon="flip" label="Flip" disabled={!picked} onClick={flip} />
        <Btn icon="copy" label="Copy" disabled={!picked} onClick={copy} />
        <Btn icon="front" label="Bring forward" disabled={!picked} onClick={front} />
        <Btn icon="behind" label="Send back" disabled={!picked} onClick={behind} />
        <Btn icon="bin" label="Bin" kind="pink" disabled={!picked} onClick={bin} />
      </div>

      <Library shop={shop} cat={cat} stars={stars} beside={beside} onCat={(c) => { setCat(c); sfx('tap'); }} onGrab={onGrab} onAdd={onAdd} onLocked={onLocked} />

      {held && <img ref={ghost} className="sss-ghost" data-testid="ghost" src={artOf(held.def.id).url} width={artOf(held.def.id).w} height={artOf(held.def.id).h} alt="" />}

      {open === 'fresh' && (
        <Dialog title="Start again?" onClose={() => setOpen(null)} actions={<><Btn kind="go" onClick={() => startOver(p.starter())}>Ready-made shop</Btn><Btn kind="pink" onClick={() => startOver([])}>Empty shop</Btn></>}>
          <p>Take all the stickers off and begin with…</p>
        </Dialog>
      )}
      {open === 'ideas' && progress && (
        <Dialog title={challenge!.name} onClose={() => setOpen(null)} actions={
          <>
            {progress.done && <Btn kind="go" icon="star" onClick={() => { setOpen(null); setSelected(null); p.onFinish(challenge!.id); }}>I’m finished!</Btn>}
            <Btn onClick={() => { setOpen(null); p.onChallenge(null); }}>Stop this idea</Btn>
          </>
        }>
          <Stars n={p.done.includes(challenge!.id) ? challenge!.stars : 0} of={challenge!.stars} />
          <ul className="sss-goals">
            {progress.ticks.map(({ goal, have, done }) => (
              <li key={goal.text} className={done ? 'is-done' : ''}>
                <img src={artOf(goal.hint).url} alt="" />
                <span>{goal.text}</span>
                {done ? <Icon name="tick" size={30} /> : <b>{have}/{goal.need}</b>}
              </li>
            ))}
          </ul>
        </Dialog>
      )}
      {open === 'ideas' && !progress && (
        <Dialog title="Try an idea?" onClose={() => setOpen(null)}>
          <ul className="sss-ideas">
            {ideas.map((c) => (
              <li key={c.id}>
                <button type="button" className="sss-idea-card" onClick={() => { p.onChallenge(c.id); sfx('open'); }}>
                  <img src={artOf(c.goals[0].hint).url} alt="" />
                  <span>{c.name}</span>
                  <Stars n={p.done.includes(c.id) ? c.stars : 0} of={c.stars} />
                </button>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  );
}
