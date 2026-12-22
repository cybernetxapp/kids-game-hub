import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { Sound } from './audio/Sound';
import { GameContext, type Game, type Screen } from './state/context';
import type { World } from './state/types';
import { loadWorld } from './state/world';
import { ExteriorEditor } from './ui/ExteriorEditor';
import { Menu, PickResident } from './ui/Menu';
import { Room } from './ui/Room';
import { Street } from './ui/Street';
import { Studio } from './ui/Studio';

const SAVE_DELAY = 400;
const RETRY_DELAY = 5000;
/** With nobody touching the screen for this long, little idle animations stop to save battery. */
const REST_AFTER = 60_000;

/**
 * My Happy Street — root component.
 *
 * Owns the child's World (loaded from and saved to sdk.progress, so every profile has its
 * own street), the synthesized Sound engine, and which screen is showing. Saves shortly after
 * every change, and immediately when the hub pauses or closes the game.
 */
export function MyHappyStreet({ sdk }: GameProps) {
  const [world, setWorld] = useState<World>(() => loadWorld(sdk.progress.load()));
  const worldRef = useRef(world);
  worldRef.current = world;
  const [screen, setScreen] = useState<Screen>({ name: 'menu' });
  const [hub, setHub] = useState(sdk.settings.get);
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  const sound = useMemo(() => new Sound(), []);
  const dirty = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flushRef = useRef(() => {});
  const flush = useCallback(() => {
    clearTimeout(saveTimer.current);
    if (!dirty.current) return;
    if (sdk.progress.save(worldRef.current)) dirty.current = false;
    else {
      // Storage full or blocked: keep the change marked as unsaved and try again.
      console.warn('[my-happy-street] could not save');
      saveTimer.current = setTimeout(() => flushRef.current(), RETRY_DELAY);
    }
  }, [sdk]);
  flushRef.current = flush;

  const update = useCallback((fn: (w: World) => World) => setWorld(fn), []);

  // Save shortly after every committed change (debounced), so nothing is lost.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    dirty.current = true;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_DELAY);
  }, [world, flush]);

  // Hub settings, pause and close.
  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => {
    const offP = sdk.lifecycle.onPause(() => {
      setPaused(true);
      flush();
    });
    const offR = sdk.lifecycle.onResume(() => setPaused(false));
    return () => {
      offP();
      offR();
    };
  }, [sdk, flush]);
  useEffect(
    () => () => {
      if (dirty.current) sdk.progress.save(worldRef.current);
      clearTimeout(saveTimer.current);
      sound.dispose();
    },
    [sdk, sound],
  );
  useEffect(() => {
    const save = () => flush();
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
    };
  }, [flush]);

  // Sound follows the hub's settings AND the in-game toggles (which can only turn things off).
  useEffect(() => sound.setEnabled(hub.soundEnabled && world.prefs.sound, hub.musicEnabled && world.prefs.music), [sound, hub.soundEnabled, hub.musicEnabled, world.prefs.sound, world.prefs.music]);
  useEffect(() => sound.setPaused(paused), [sound, paused]);

  // Resting: a phone left on the sofa shouldn't keep animating forever.
  const [resting, setResting] = useState(false);
  const restTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stir = useCallback(() => {
    clearTimeout(restTimer.current);
    setResting(false);
    restTimer.current = setTimeout(() => setResting(true), REST_AFTER);
  }, []);
  useEffect(() => {
    stir();
    return () => clearTimeout(restTimer.current);
  }, [stir]);

  const go = useCallback((s: Screen) => setScreen(s), []);

  const game: Game = useMemo(
    () => ({ sdk, world, update, sfx: (s) => sound.play(s), go, calm: hub.reducedMotion, paused, resting }),
    [sdk, world, update, sound, go, hub.reducedMotion, paused, resting],
  );

  let content;
  switch (screen.name) {
    case 'menu':
      content = <Menu />;
      break;
    case 'street':
      content = <Street key={`street-${screen.focusX ?? ''}-${screen.celebrate ?? ''}`} focusX={screen.focusX} celebrate={screen.celebrate} />;
      break;
    case 'studio':
      content = <Studio key={screen.residentId ?? 'new'} residentId={screen.residentId} initialTab={screen.tab} back={screen.back} />;
      break;
    case 'house':
      content = <Room key={screen.houseId} houseId={screen.houseId} room={screen.room} />;
      break;
    case 'exterior':
      content = <ExteriorEditor houseId={screen.houseId} back={screen.back} />;
      break;
    case 'pick-resident':
      content = <PickResident purpose={screen.purpose} />;
      break;
  }

  return (
    <GameContext.Provider value={game}>
      <div className={`mhs${paused || resting ? ' mhs-paused' : ''}${hub.reducedMotion ? ' mhs-calm' : ''}`} onPointerDownCapture={() => {
          sound.unlock();
          stir();
        }}>
        {content}
      </div>
    </GameContext.Provider>
  );
}
