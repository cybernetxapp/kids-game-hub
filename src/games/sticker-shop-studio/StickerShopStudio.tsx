import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { artOf } from './art';
import { Sound, type Sfx } from './audio/Sound';
import { challengeById } from './data/challenges';
import { newlyOpen, type StickerSet } from './data/sets';
import { shopById } from './data/shops';
import { starterScene } from './data/starters';
import { STICKERS } from './data/stickers';
import type { ShopId } from './data/types';
import { commit, start, type History } from './engine/history';
import type { Scene } from './engine/scene';
import { deleteCreation, finishChallenge, keepScene, readSave, saveCreation, starsOf, type Creation, type StudioSave } from './progress/save';
import { Decorate } from './ui/Decorate';
import { Home } from './ui/Home';
import { Ideas } from './ui/Ideas';
import { Btn, Confetti, Dialog, Stars } from './ui/kit';

/**
 * Sticker Shop Studio: decorate four little shops with stickers.
 *
 * This component owns the child's save. Every finished change is saved through `sdk.progress` straight
 * away, so there is nothing to lose by leaving at any moment.
 */
type Screen = { name: 'home' | 'ideas' } | { name: 'decorate'; shop: ShopId };

/** Is there more room beside the shop than under it? */
const isBeside = () => window.innerWidth > window.innerHeight;

export function StickerShopStudio({ sdk }: GameProps) {
  const [save, setSave] = useState<StudioSave>(() => readSave(sdk.progress.load()));
  const saveRef = useRef(save);
  const [unsaved, setUnsaved] = useState(false);
  const update = useCallback(
    (fn: (s: StudioSave) => StudioSave) => {
      const next = fn(saveRef.current);
      if (next === saveRef.current) return;
      saveRef.current = next;
      setSave(next);
      setUnsaved(!sdk.progress.save(next));
    },
    [sdk],
  );

  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  // Undo history lasts for the visit, per shop.
  const [histories, setHistories] = useState<Partial<Record<ShopId, History>>>({});
  const [won, setWon] = useState<{ id: string; first: boolean; sets: StickerSet[] } | null>(null);
  const [replace, setReplace] = useState<Creation | null>(null);

  // ---- Hub: sound, motion, pause, turning the phone ----
  const [settings, setSettings] = useState(() => sdk.settings.get());
  const [paused, setPaused] = useState(() => sdk.lifecycle.isPaused());
  const [beside, setBeside] = useState(isBeside);
  const sound = useMemo(() => new Sound(), []);
  const sfx = useCallback((s: Sfx) => sound.play(s), [sound]);
  useEffect(() => {
    sound.open();
    return () => sound.close();
  }, [sound]);
  useEffect(() => sdk.settings.subscribe(setSettings), [sdk]);
  useEffect(() => sound.setHub(settings.soundEnabled, settings.musicEnabled), [sound, settings]);
  useEffect(() => sound.setPaused(paused), [sound, paused]);
  useEffect(() => {
    const off = [sdk.lifecycle.onPause(() => setPaused(true)), sdk.lifecycle.onResume(() => setPaused(false))];
    return () => off.forEach((f) => f());
  }, [sdk]);
  useEffect(() => {
    const on = () => setBeside(isBeside());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // ---- Shops ----
  const starters = useMemo(() => {
    const made = new Map<ShopId, Scene>();
    return (shop: ShopId) => made.get(shop) ?? made.set(shop, starterScene(shop)).get(shop)!;
  }, []);
  const sceneOf = useCallback((shop: ShopId): Scene => save.shops[shop] ?? starters(shop), [save.shops, starters]);

  const onHistory = useCallback(
    (shop: ShopId, h: History) => {
      setHistories((all) => ({ ...all, [shop]: h }));
      update((s) => keepScene(s, shop, h.now));
    },
    [update],
  );
  const openShop = (shop: ShopId) => {
    sound.play('open');
    onHistory(shop, histories[shop] ?? start(sceneOf(shop)));
    setScreen({ name: 'decorate', shop });
  };
  const go = (name: 'home' | 'ideas') => {
    sound.play('tap');
    setScreen({ name });
  };

  // ---- Album ----
  const onSave = (shop: ShopId) => {
    const { save: next, result } = saveCreation(saveRef.current, shop, Date.now());
    update(() => next);
    return result;
  };
  const reuse = (c: Creation) => {
    onHistory(c.shop, commit(histories[c.shop] ?? start(sceneOf(c.shop)), c.stickers));
    setReplace(null);
    sound.play('open');
    setScreen({ name: 'decorate', shop: c.shop });
  };
  /** Before a creation goes back in its shop, whatever is there now is put in the album. */
  const askReuse = (c: Creation) => {
    const current = saveRef.current.shops[c.shop];
    if (current?.length && onSave(c.shop) === 'full') setReplace(c);
    else reuse(c);
  };

  // ---- Challenges ----
  const setChallenge = (id: string | null) => update((s) => ({ ...s, challenge: id }));
  const finish = (id: string) => {
    const before = starsOf(saveRef.current);
    const first = !saveRef.current.done.includes(id);
    update((s) => finishChallenge(s, id));
    setWon({ id, first, sets: newlyOpen(before, starsOf(saveRef.current)) });
    sound.play('star');
  };

  const history = screen.name === 'decorate' ? histories[screen.shop] : undefined;
  return (
    <div className={`sticker-shop-studio ${settings.reducedMotion ? 'is-calm' : ''}`} onPointerDown={() => sound.unlock()} onPointerUp={() => sound.unlock()} onKeyDown={() => sound.unlock()}>
      {screen.name === 'home' && (
        <Home save={save} nickname={sdk.player.nickname} sceneOf={sceneOf} onOpen={openShop} onIdeas={() => go('ideas')} onReuse={askReuse} onDelete={(id) => { sound.play('bin'); update((s) => deleteCreation(s, id)); }} />
      )}
      {screen.name === 'ideas' && (
        <Ideas save={save} onBack={() => go('home')} onStart={(id) => { setChallenge(id); openShop(challengeById(id)!.shop); }} />
      )}
      {screen.name === 'decorate' && history && (
        <Decorate
          key={screen.shop}
          shop={screen.shop}
          history={history}
          onHistory={(h) => onHistory(screen.shop, h)}
          stars={starsOf(save)}
          done={save.done}
          challengeId={save.challenge}
          beside={beside}
          paused={paused}
          snap={save.snap}
          onSnap={(snap) => update((s) => ({ ...s, snap }))}
          sfx={sfx}
          onSave={() => onSave(screen.shop)}
          onBack={() => go('home')}
          onChallenge={setChallenge}
          onFinish={finish}
          starter={() => starters(screen.shop)}
        />
      )}

      {unsaved && <p className="sss-warning" role="alert">This phone has no room to save. Ask a grown-up to help.</p>}

      {replace && (
        <Dialog title="Swap your shop?" onClose={() => setReplace(null)} actions={<><Btn onClick={() => setReplace(null)}>Keep my shop</Btn><Btn kind="pink" onClick={() => reuse(replace)}>Swap it</Btn></>}>
          <p>My Creations is full, so the {shopById(replace.shop).name} you have now can’t be kept.</p>
        </Dialog>
      )}

      {won && (
        <>
          {!settings.reducedMotion && <Confetti />}
          <Dialog title="Beautiful!" className="sss-dialog--won" onClose={() => setWon(null)} actions={<Btn kind="go" onClick={() => setWon(null)}>Hooray!</Btn>}>
            <Stars n={challengeById(won.id)!.stars} of={challengeById(won.id)!.stars} />
            <p>{won.first ? `You finished “${challengeById(won.id)!.name}”.` : `You finished “${challengeById(won.id)!.name}” again!`}</p>
            {won.sets.map((s) => (
              <div key={s.id} className="sss-prize">
                <b>New stickers: {s.name}!</b>
                <span>{STICKERS.filter((d) => d.set === s.id).map((d) => <img key={d.id} src={artOf(d.id).url} alt={d.name} />)}</span>
              </div>
            ))}
          </Dialog>
        </>
      )}
    </div>
  );
}
