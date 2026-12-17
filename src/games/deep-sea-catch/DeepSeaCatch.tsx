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
  const [result, setResult] = useState<{ reward: Reward } | null>(null);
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
      engineRef.current?.setProgress(applied.save.bestDepth, applied.save.zones);
      setResult({ reward: applied.reward });
    },
    [commit],
  );
  const callbacks = useRef({ onLanded, onPrompt: setPrompt });
  callbacks.current = { onLanded, onPrompt: setPrompt };

  // ---- Create the engine once -----------------------------------------------------------------
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let engine: GameEngine;
    try {
      engine = new GameEngine(canvas, loadoutRef.current, lookFor(saveRef.current), {
        onLanded: (i) => callbacks.current.onLanded(i),
        onPrompt: (p) => callbacks.current.onPrompt(p),
      });
    } catch (error) {
      sdk.reportError(error);
      return;
    }
    engineRef.current = engine;
    engine.setProgress(saveRef.current.bestDepth, saveRef.current.zones);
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
    const offPause = sdk.lifecycle.onPause(() => engine.setPaused(true));
    const offResume = sdk.lifecycle.onResume(() => engine.setPaused(false));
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
  useEffect(() => engineRef.current?.setCovered(panel === 'tank'), [panel]);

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
  };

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

  // ---- Touch steering on the open water ------------------------------------------------------------
  const drag = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null);
  const onTouchDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    unlockAudio();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* not capturable (e.g. synthetic events) */
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  };
  const onTouchMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) d.moved = true;
    if (d.moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      engineRef.current?.setDragPx(e.clientX - rect.left);
    }
  };
  const onTouchUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    engineRef.current?.setDragPx(null);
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
          onSteer={(dir) => engineRef.current?.setSteer(dir)}
          onHook={() => engineRef.current?.strike()}
          onReel={() => engineRef.current?.reelIn()}
          onSonar={() => engineRef.current?.sonar()}
        />
      )}

      {result && !panel && (
        <ResultOverlay
          reward={result.reward}
          coins={save.coins}
          reducedMotion={hub.reducedMotion}
          onContinue={continueFishing}
          onBook={() => {
            tap();
            setBookFocus(result.reward.fish?.id ?? null);
            setPanel('book');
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
