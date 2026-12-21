import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { GameProps } from '@game-sdk';
import { itemById } from './data/equipment';
import { GameEngine, type LandedInfo, type PromptState } from './engine/GameEngine';
import { computeLoadout } from './engine/loadout';
import type { PlaceId } from './data/zones';
import { applyDive, buy, equip, gearOf, loadSave, sailTo, tapTankItem, toggleTankFish, writeSave, type DeepSeaSave, type Reward } from './progress/save';
import type { BoatLook } from './render/boat';
import { AquariumPanel } from './ui/Aquarium';
import { MapPanel, WishPanel } from './ui/voyage';
import { BookPanel, BoatScreen, DiveControls, MainMenu, ResultOverlay, SettingsPanel, ShopPanel, TipsCard } from './ui/screens';

type Screen = 'menu' | 'boat' | 'dive';
type Panel = null | 'shop' | 'gear' | 'book' | 'settings' | 'tips' | 'map' | 'wishes' | 'tank';

/** Panels that cover the whole screen. */
const FULL_SCREEN: readonly Panel[] = ['shop', 'gear', 'book', 'map', 'tank'];

function readSafeArea(probe: HTMLElement | null) {
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}

function lookFor(save: DeepSeaSave): BoatLook {
  const boat = itemById(save.equipped.boat);
  const rod = itemById(gearOf(save).rod);
  return {
    hull: boat?.color ?? '#F2554B',
    trim: boat?.color2 ?? '#FFFFFF',
    deco: save.equipped.deco,
    hat: save.equipped.hat,
    rod: rod?.color ?? '#D9A066',
    rod2: rod?.color2,
    pearls: save.pearlsFound,
  };
}

const INITIAL_PROMPT: PromptState = { mode: 'menu', phase: 'ready', target: null, sonarLeft: 0, atBottom: false };

export function DeepSeaCatch({ sdk }: GameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [save, setSave] = useState<DeepSeaSave>(() => loadSave(sdk));
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<Screen>('menu');
  const [panel, setPanel] = useState<Panel>(null);
  const [bookFocus, setBookFocus] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<PromptState>(INITIAL_PROMPT);
  const [result, setResult] = useState<{ reward: Reward; seen: boolean } | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [hub, setHub] = useState(sdk.settings.get);
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  const loadout = useMemo(() => computeLoadout(save), [save]);
  const loadoutRef = useRef(loadout);
  loadoutRef.current = loadout;
  const look = useMemo(() => lookFor(save), [save]);

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => {
    const off = [sdk.lifecycle.onPause(() => setPaused(true)), sdk.lifecycle.onResume(() => setPaused(false))];
    return () => off.forEach((f) => f());
  }, [sdk]);

  const commit = useCallback(
    (next: DeepSeaSave) => {
      saveRef.current = next;
      setSave(next);
      writeSave(sdk, next);
    },
    [sdk],
  );

  // ---- Engine callbacks --------------------------------------------------------------------
  const onLanded = useCallback(
    (info: LandedInfo) => {
      const applied = applyDive(saveRef.current, info.result, loadoutRef.current.coinBonus);
      if (!applied) return;
      commit(applied.save);
      setResult({ reward: applied.reward, seen: false });
    },
    [commit],
  );
  /**
   * Keeps the dive in progress safe if the app is closed, refreshed or left before the line is
   * up. This only writes to storage: the dive still pays out from `saveRef` when it really
   * lands, under the same dive id, so nothing is ever counted twice.
   */
  const checkpoint = useCallback(() => {
    const pending = engineRef.current?.abortResult();
    const applied = pending && applyDive(saveRef.current, pending, loadoutRef.current.coinBonus);
    if (applied) writeSave(sdk, applied.save);
  }, [sdk]);
  const callbacks = useRef({ onLanded, checkpoint });
  callbacks.current = { onLanded, checkpoint };

  // ---- Create the engine once -----------------------------------------------------------------
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let engine: GameEngine;
    try {
      engine = new GameEngine(canvas, loadoutRef.current, lookFor(saveRef.current), {
        onLanded: (i) => callbacks.current.onLanded(i),
        onPrompt: setPrompt,
        onCheckpoint: () => callbacks.current.checkpoint(),
      });
    } catch (error) {
      sdk.reportError(error);
      return;
    }
    engineRef.current = engine;
    const fit = () => {
      const rect = root.getBoundingClientRect();
      const safe = readSafeArea(probeRef.current);
      engine.resize(rect.width, rect.height, window.devicePixelRatio || 1, safe, Math.min(140, rect.height * 0.28) + safe.bottom);
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(root);
    window.addEventListener('resize', fit);
    engine.showMenu();
    if (sdk.lifecycle.isPaused()) engine.setPaused(true);
    const offPause = sdk.lifecycle.onPause(() => {
      engine.setPaused(true);
      callbacks.current.checkpoint();
    });
    const offResume = sdk.lifecycle.onResume(() => engine.setPaused(false));
    // Closing or refreshing the page can be too quick for the hub's pause to arrive.
    const onPageHide = () => callbacks.current.checkpoint();
    window.addEventListener('pagehide', onPageHide);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__deepSea = { engine, bot: (on: boolean) => engine.setBot(on), give: (patch: Partial<DeepSeaSave>) => commit({ ...saveRef.current, ...patch }) };
    return () => {
      // Closing mid-dive: still reward what was reached (and any fish on the hook).
      const pending = engine.abortResult();
      if (pending) {
        const applied = applyDive(saveRef.current, pending, loadoutRef.current.coinBonus);
        if (applied) {
          saveRef.current = applied.save;
          writeSave(sdk, applied.save);
        }
      }
      offPause();
      offResume();
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('pagehide', onPageHide);
      engine.destroy();
      engineRef.current = null;
    };
  }, [sdk]);

  // ---- Keep the engine in sync ------------------------------------------------------------------
  useEffect(() => {
    engineRef.current?.setAudio(hub.soundEnabled && save.soundOn, hub.musicEnabled && save.musicOn);
  }, [hub.soundEnabled, hub.musicEnabled, save.soundOn, save.musicOn]);
  useEffect(() => engineRef.current?.setReducedMotion(hub.reducedMotion), [hub.reducedMotion]);
  useEffect(() => engineRef.current?.setLoadout(loadout), [loadout]);
  useEffect(() => engineRef.current?.setLook(look), [look]);
  useEffect(() => engineRef.current?.setProgress(save.placeBest[save.place], save.zones), [save]);
  // Full-screen panels hide the sea, so don't spend battery drawing it.
  useEffect(() => engineRef.current?.setCovered(panel !== null && FULL_SCREEN.includes(panel)), [panel]);

  // ---- Actions ------------------------------------------------------------------------------------
  const sfx = (name: Parameters<GameEngine['sound']['play']>[0]) => engineRef.current?.sound.play(name);
  const tap = () => sfx('tap');
  const unlockAudio = () => engineRef.current?.sound.unlock();

  const goBoat = () => {
    tap();
    setPanel(null);
    setResult(null);
    setScreen('boat');
    engineRef.current?.toBoat();
    if (!saveRef.current.tutorialDone) setPanel('tips');
  };

  const goMenu = () => {
    tap();
    setPanel(null);
    setScreen('menu');
    engineRef.current?.showMenu();
  };

  const drop = () => {
    const engine = engineRef.current;
    if (!engine) return;
    unlockAudio();
    fingers.current.clear();
    steerFinger.current = null;
    if (engine.drop()) {
      setPanel(null);
      setScreen('dive');
    }
  };

  const continueFishing = () => {
    tap();
    setResult(null);
    setScreen('boat');
    engineRef.current?.toBoat();
  };

  const openPanel = (p: Panel) => {
    tap();
    if (p === 'book') setBookFocus(null);
    setPanel(p);
    markSeen();
  };
  /** Coming back to a catch from a panel shouldn't play its fanfare again. */
  const markSeen = () => setResult((r) => r && { ...r, seen: true });

  const onBuy = (id: string) => {
    const res = buy(saveRef.current, id);
    if (!res.ok) {
      sfx('nope');
      return;
    }
    commit(res.save);
    sfx('buy');
    setFlashId(id);
    window.setTimeout(() => setFlashId((f) => (f === id ? null : f)), 900);
  };

  const onEquip = (id: string) => {
    const next = equip(saveRef.current, id);
    if (next !== saveRef.current) {
      commit(next);
      tap();
    }
  };

  const sail = (id: PlaceId) => {
    const next = sailTo(saveRef.current, id);
    if (next !== saveRef.current) {
      commit(next);
      engineRef.current?.sail(computeLoadout(next));
      sfx('zone');
    }
    setPanel(null);
    setResult(null);
    setScreen('boat');
    engineRef.current?.toBoat();
  };

  const onTankItem = (id: string) => {
    const next = tapTankItem(saveRef.current, id);
    if (next === saveRef.current) return sfx('nope');
    const bought = next.tank.owned.length > saveRef.current.tank.owned.length;
    commit(next);
    sfx(bought ? 'buy' : 'tap');
  };

  const closeTips = () => {
    tap();
    setPanel(null);
    if (!saveRef.current.tutorialDone) commit({ ...saveRef.current, tutorialDone: true });
  };

  // Escape closes whatever is open (keyboards on tablets and laptops).
  const escape = useRef<() => void>(() => {});
  escape.current = () => {
    if (paused || !panel) return;
    if (panel === 'tips') return closeTips();
    tap();
    setPanel(null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') escape.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- Touch steering on the open water ------------------------------------------------------------
  // One finger can steer while another taps to hook, so each is followed separately.
  const fingers = useRef(new Map<number, { x: number; y: number; t: number; moved: boolean }>());
  const steerFinger = useRef<number | null>(null);
  const onTouchDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    unlockAudio();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* not capturable (e.g. synthetic events) */
    }
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: false });
  };
  const onTouchMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = fingers.current.get(e.pointerId);
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) d.moved = true;
    if (d.moved && steerFinger.current === null) steerFinger.current = e.pointerId;
    if (steerFinger.current === e.pointerId) {
      const rect = e.currentTarget.getBoundingClientRect();
      engineRef.current?.setDragPx(e.clientX - rect.left);
    }
  };
  const onTouchUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = fingers.current.get(e.pointerId);
    if (!d) return;
    fingers.current.delete(e.pointerId);
    if (steerFinger.current === e.pointerId) {
      steerFinger.current = null;
      engineRef.current?.setDragPx(null);
    }
    // A quick tap (not a drag) hooks the fish in range.
    if (!d.moved && performance.now() - d.t < 350) engineRef.current?.strike();
  };

  const diving = screen === 'dive';

  return (
    <div
      ref={rootRef}
      className="deep-sea-catch"
      data-screen={screen}
      data-calm={hub.reducedMotion ? 'true' : undefined}
      onPointerDownCapture={unlockAudio}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} className="dsc-canvas" aria-hidden="true" />
      <div ref={probeRef} className="dsc-safe-probe" aria-hidden="true" />

      {diving && !result && (
        <div
          className="dsc-touch"
          role="application"
          aria-label="Ocean. Drag or use the arrows to steer the hook. Tap to hook a fish."
          onPointerDown={onTouchDown}
          onPointerMove={onTouchMove}
          onPointerUp={onTouchUp}
          onPointerCancel={onTouchUp}
        />
      )}

      {screen === 'menu' && !panel && (
        <MainMenu
          save={save}
          nickname={sdk.player.nickname}
          emoji={sdk.player.avatar.emoji}
          onPlay={goBoat}
          onShop={() => openPanel('shop')}
          onBook={() => openPanel('book')}
          onGear={() => openPanel('gear')}
          onTank={() => openPanel('tank')}
          onSettings={() => openPanel('settings')}
        />
      )}

      {screen === 'boat' && !panel && !result && (
        <BoatScreen
          save={save}
          loadout={loadout}
          onDrop={drop}
          onMenu={goMenu}
          onShop={() => openPanel('shop')}
          onBook={() => openPanel('book')}
          onGear={() => openPanel('gear')}
          onMap={() => openPanel('map')}
          onWishes={() => openPanel('wishes')}
          onTank={() => openPanel('tank')}
          onClue={(id) => {
            tap();
            setBookFocus(id);
            setPanel('book');
          }}
        />
      )}

      {diving && !result && (
        <DiveControls
          prompt={prompt}
          hasSonar={loadout.sonarUses > 0}
          onSteer={(dir, down) => engineRef.current?.pressSteer(dir, down)}
          onHook={() => engineRef.current?.strike()}
          onReel={() => engineRef.current?.reelIn()}
          onSonar={() => engineRef.current?.sonar()}
        />
      )}

      {result && !panel && (
        <ResultOverlay
          reward={result.reward}
          seen={result.seen}
          coins={save.coins}
          reducedMotion={hub.reducedMotion}
          onContinue={continueFishing}
          onBook={() => {
            tap();
            setBookFocus(result.reward.fish?.id ?? null);
            setPanel('book');
            markSeen();
          }}
          onMap={() => openPanel('map')}
          onCoins={() => sfx('coins')}
          onDiscover={() => sfx('discover')}
        />
      )}

      {(panel === 'shop' || panel === 'gear') && (
        <ShopPanel
          save={save}
          mode={panel}
          loadout={loadout}
          onBuy={onBuy}
          onEquip={onEquip}
          flashId={flashId}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'book' && (
        <BookPanel
          save={save}
          focus={bookFocus}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'settings' && (
        <SettingsPanel
          save={save}
          hubMusic={hub.musicEnabled}
          hubSound={hub.soundEnabled}
          onEasy={(v) => commit({ ...saveRef.current, easyMode: v })}
          onMusic={(v) => commit({ ...saveRef.current, musicOn: v })}
          onSound={(v) => commit({ ...saveRef.current, soundOn: v })}
          onTips={() => openPanel('tips')}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'map' && (
        <MapPanel
          save={save}
          onSail={sail}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'wishes' && (
        <WishPanel
          save={save}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'tank' && (
        <AquariumPanel
          save={save}
          paused={paused}
          calm={hub.reducedMotion}
          onFish={(id) => {
            commit(toggleTankFish(saveRef.current, id));
            sfx('bubble');
          }}
          onItem={onTankItem}
          onTrick={() => sfx('trick')}
          onClose={() => {
            tap();
            setPanel(null);
          }}
        />
      )}
      {panel === 'tips' && <TipsCard onClose={closeTips} />}
    </div>
  );
}
