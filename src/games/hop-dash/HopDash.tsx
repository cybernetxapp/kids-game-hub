import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { GameProps } from '@game-sdk';
import { GameEngine, type CompleteInfo, type DeathInfo } from './engine/GameEngine';
import { LEVELS } from './levels';
import { buildEndless } from './levels/endless';
import { CHARACTERS, HATS, characterById, characterPortrait, type Skin } from './render/character';
import {
  activeCharacter,
  activeHat,
  characterForLevel,
  isHatUnlocked,
  isPerfect,
  isUnlocked,
  loadSave,
  nextLevelIndex,
  record,
  recordAttempt,
  recordCompletion,
  recordEndless,
  recordProgress,
  totalStars,
  writeSave,
  type HopDashSave,
} from './progress/progress';
import { CompleteOverlay, EndlessOverlay, FailOverlay, FriendsScreen, LevelSelect, MainMenu, SettingsSheet, type Reward } from './ui/screens';

/** Crashes in a row on one level before Easy Mode is offered. */
const OFFER_EASY_AFTER = 3;

type Screen = 'menu' | 'levels' | 'friends' | 'play';

/** Dev only: `__hopDash.autoplay(true)` makes the next runs play themselves using the solver. */
async function installDevTools(engine: GameEngine) {
  const [{ solveLevel }, { NORMAL_RULES, EASY_RULES }] = await Promise.all([import('./engine/solver'), import('./engine/constants')]);
  if (engine.isDestroyed) return;
  (window as unknown as Record<string, unknown>).__hopDash = {
    engine,
    autoplay(on: boolean, easy = false, allStars = true) {
      if (!on) return engine.setAutopilot(null);
      const level = engine.currentLevel;
      if (!level) return 'start a level first';
      const result = solveLevel(level, easy ? EASY_RULES : NORMAL_RULES, { requireStars: allStars ? 7 : 0 });
      engine.setAutopilot(result);
      return result.ok;
    },
  };
}

type Overlay =
  | { kind: 'fail'; percent: number; best: number; canCheckpoint: boolean; offerEasy: boolean }
  | {
      kind: 'complete';
      runStars: number;
      previousBest: number;
      newBest: boolean;
      unlockedNext: boolean;
      allDone: boolean;
      newFriendId: string | null;
      newHatId: string | null;
    }
  | { kind: 'endless'; distance: number; best: number };

/** Reads the CSS safe-area insets (notches, home bars) so the canvas HUD can avoid them. */
function readSafeArea(probe: HTMLElement | null) {
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}

export function HopDash({ sdk }: GameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [save, setSave] = useState<HopDashSave>(() => loadSave(sdk));
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<Screen>('menu');
  const [levelIndex, setLevelIndex] = useState(0);
  const levelIndexRef = useRef(0);
  const endlessRef = useRef(false);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hub, setHub] = useState(sdk.settings.get);
  const [thumbnails, setThumbnails] = useState<Array<string | null>>([]);
  const character = activeCharacter(save, CHARACTERS);
  const hat = activeHat(save, LEVELS, HATS);
  // Pictures for the menus, drawn the first time each one is needed.
  const pictures = useRef(new Map<string, string | null>());
  const portrait = (skin: Skin, hatId = '') => {
    const key = `${skin.id}:${hatId}`;
    if (!pictures.current.has(key)) pictures.current.set(key, characterPortrait(skin, 120, hatId));
    return pictures.current.get(key) ?? null;
  };
  /** The result to show once the crash or finish animation is over. */
  const pendingOverlay = useRef<Overlay | null>(null);
  /** The records to beat when this run started. (Pausing saves progress, which can move them.) */
  const runBest = useRef({ percent: 0, distance: 0 });
  const failsInARow = useRef(0);

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);

  const commit = useCallback(
    (next: HopDashSave) => {
      saveRef.current = next;
      setSave(next);
      writeSave(sdk, next);
    },
    [sdk],
  );

  // ---- Engine callbacks (read the latest state through refs) -------------------------
  // Results are saved the moment a run ends; the panel follows after the animation.
  const endEndless = useCallback(
    (distance: number) => {
      pendingOverlay.current = { kind: 'endless', distance, best: runBest.current.distance };
      commit(recordEndless(saveRef.current, distance));
    },
    [commit],
  );

  const onDeath = useCallback(
    (info: DeathInfo) => {
      if (endlessRef.current) return endEndless(info.distance);
      const level = LEVELS[levelIndexRef.current];
      const percent = Math.floor(info.progress * 100);
      commit(recordAttempt(saveRef.current, level.id, percent));
      failsInARow.current++;
      pendingOverlay.current = {
        kind: 'fail',
        percent,
        best: runBest.current.percent,
        canCheckpoint: info.hasCheckpoint,
        offerEasy: !saveRef.current.easyMode && failsInARow.current >= OFFER_EASY_AFTER,
      };
      runBest.current.percent = Math.max(runBest.current.percent, percent);
    },
    [commit, endEndless],
  );

  const onComplete = useCallback(
    ({ stars, distance }: CompleteInfo) => {
      if (endlessRef.current) return endEndless(distance);
      const idx = levelIndexRef.current;
      const level = LEVELS[idx];
      const wasUnlocked = isUnlocked(saveRef.current, LEVELS, idx + 1);
      const starsBefore = totalStars(saveRef.current, LEVELS);
      const result = recordCompletion(saveRef.current, level.id, stars);
      commit(result.save);
      const allDone = LEVELS.every((l) => record(result.save, l.id).completed) && result.firstClear;
      failsInARow.current = 0;
      pendingOverlay.current = {
        kind: 'complete',
        runStars: stars,
        previousBest: result.previous.bestRunStars,
        newBest: result.newBest && result.previous.completed,
        unlockedNext: idx + 1 < LEVELS.length && !wasUnlocked,
        allDone,
        newFriendId: result.firstClear ? (characterForLevel(CHARACTERS, level.id)?.id ?? null) : null,
        // The fanciest hat this run unlocked, if any.
        newHatId: HATS.filter((h) => !isHatUnlocked(starsBefore, h) && isHatUnlocked(totalStars(result.save, LEVELS), h)).pop()?.id ?? null,
      };
    },
    [commit, endEndless],
  );

  const onSettled = useCallback(() => setOverlay(pendingOverlay.current), []);

  /** Keep how far an unfinished run got. Called on pause and on leaving, as the app may close next. */
  const bankRun = useCallback(() => {
    const run = engineRef.current?.runProgress;
    if (!run) return;
    const save = saveRef.current;
    const next = endlessRef.current
      ? recordEndless(save, run.distance)
      : recordProgress(save, LEVELS[levelIndexRef.current].id, run.progress * 100);
    if (next !== save) commit(next);
  }, [commit]);

  const callbacksRef = useRef({ onDeath, onComplete, onSettled });
  callbacksRef.current = { onDeath, onComplete, onSettled };

  // ---- Create the engine once -----------------------------------------------------------
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let engine: GameEngine;
    try {
      engine = new GameEngine(canvas, {
        onDeath: (i) => callbacksRef.current.onDeath(i),
        onComplete: (i) => callbacksRef.current.onComplete(i),
        onSettled: () => callbacksRef.current.onSettled(),
      });
    } catch (error) {
      sdk.reportError(error);
      return;
    }
    engineRef.current = engine;
    const fit = () => {
      const rect = root.getBoundingClientRect();
      engine.resize(rect.width, rect.height, window.devicePixelRatio || 1, readSafeArea(probeRef.current));
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(root);
    window.addEventListener('resize', fit);
    engine.setCharacter(activeCharacter(saveRef.current, CHARACTERS));
    engine.setHat(activeHat(saveRef.current, LEVELS, HATS));
    engine.showMenu('sunny');
    if (sdk.lifecycle.isPaused()) engine.setPaused(true);
    const offPause = sdk.lifecycle.onPause(() => {
      engine.setPaused(true);
      bankRun();
    });
    const offResume = sdk.lifecycle.onResume(() => engine.setPaused(false));
    if (import.meta.env.DEV) void installDevTools(engine);
    return () => {
      bankRun();
      offPause();
      offResume();
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      engine.destroy();
      engineRef.current = null;
    };
  }, [sdk, bankRun]);

  // Level card pictures, drawn by the game's own renderer: one per frame, the first time the level
  // screen opens, so neither starting the game nor opening the screen has to wait for all of them.
  const thumbsStarted = useRef(false);
  useEffect(() => {
    if (screen !== 'levels' || thumbsStarted.current) return;
    thumbsStarted.current = true;
    const first = nextLevelIndex(saveRef.current, LEVELS);
    const order = LEVELS.map((_, i) => i).sort((a, b) => Math.abs(a - first) - Math.abs(b - first));
    const paint = () => {
      const engine = engineRef.current;
      const i = order.shift();
      if (i === undefined || !engine) return;
      const picture = engine.thumbnail(LEVELS[i], 360, 210);
      setThumbnails((all) => LEVELS.map((_, k) => (k === i ? picture : (all[k] ?? null))));
      requestAnimationFrame(paint);
    };
    requestAnimationFrame(paint);
  }, [screen]);

  // ---- Settings → engine ------------------------------------------------------------------
  useEffect(() => {
    engineRef.current?.setAudio(hub.soundEnabled && save.soundOn, hub.musicEnabled && save.musicOn);
  }, [hub.soundEnabled, hub.musicEnabled, save.soundOn, save.musicOn]);

  useEffect(() => {
    engineRef.current?.setCharacter(character);
  }, [character]);

  useEffect(() => {
    engineRef.current?.setHat(hat);
  }, [hat]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(hub.reducedMotion);
  }, [hub.reducedMotion]);

  // ---- Navigation -----------------------------------------------------------------------------
  const tap = () => engineRef.current?.audio.tap();

  const startLevel = (index: number) => {
    const level = LEVELS[index];
    const engine = engineRef.current;
    endlessRef.current = false;
    if (index !== levelIndexRef.current) failsInARow.current = 0;
    levelIndexRef.current = index;
    const before = record(saveRef.current, level.id);
    runBest.current = { percent: before.bestPercent, distance: 0 };
    setLevelIndex(index);
    setOverlay(null);
    setSettingsOpen(false);
    setScreen('play');
    engine?.unlockAudio();
    engine?.startLevel(level, { easy: saveRef.current.easyMode, ghostStars: before.stars, teachTap: index === 0 && !before.completed });
  };

  const startEndless = () => {
    const engine = engineRef.current;
    endlessRef.current = true;
    runBest.current = { percent: 0, distance: saveRef.current.endlessBest };
    setOverlay(null);
    setScreen('play');
    engine?.unlockAudio();
    engine?.startLevel(buildEndless(Math.floor(Math.random() * 1e9) + 1), {
      easy: saveRef.current.easyMode,
      ghostStars: 0,
      best: saveRef.current.endlessBest,
    });
  };

  const goLevels = () => {
    tap();
    setOverlay(null);
    setScreen('levels');
    engineRef.current?.showMenu(LEVELS[levelIndexRef.current].theme);
  };

  const goMenu = () => {
    tap();
    setScreen('menu');
    engineRef.current?.showMenu('sunny');
  };

  const goFriends = () => {
    tap();
    setScreen('friends');
  };

  const pickCharacter = (id: string) => {
    const skin = characterById(id);
    if (saveRef.current.character !== id) commit({ ...saveRef.current, character: id });
    engineRef.current?.setCharacter(skin, true);
  };

  const pickHat = (id: string) => {
    if (saveRef.current.hat !== id) commit({ ...saveRef.current, hat: id });
    engineRef.current?.setHat(id, true);
  };

  const retry = (fromCheckpoint: boolean) => {
    setOverlay(null);
    engineRef.current?.unlockAudio();
    engineRef.current?.retry(fromCheckpoint);
  };

  const makeEasier = () => {
    commit({ ...saveRef.current, easyMode: true });
    startLevel(levelIndexRef.current);
  };

  /** The big Play button: the next level, or Endless Hop once there is nothing left to earn. */
  const perfect = isPerfect(save, LEVELS);
  const playNext = () => (perfect ? startEndless() : startLevel(nextLevelIndex(saveRef.current, LEVELS)));

  // ---- Play-area input ------------------------------------------------------------------------
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button > 0) return;
    engineRef.current?.press(e.pointerId);
  };
  const onPointerUp = (e: ReactPointerEvent) => engineRef.current?.release(e.pointerId);

  const level = LEVELS[levelIndex];
  const nextIndex = levelIndex + 1;

  const rewards: Reward[] = [];
  if (overlay?.kind === 'complete') {
    const { newFriendId, newHatId } = overlay;
    if (newFriendId) {
      const friend = characterById(newFriendId);
      rewards.push({
        id: friend.id,
        kind: 'friend',
        name: `${friend.name} ${friend.species}`,
        portrait: portrait(friend),
        active: character.id === friend.id,
        onUse: () => pickCharacter(friend.id),
      });
    }
    const newHat = HATS.find((h) => h.id === newHatId);
    if (newHat)
      rewards.push({
        id: newHat.id,
        kind: 'hat',
        name: newHat.name,
        portrait: portrait(character, newHat.id),
        active: hat === newHat.id,
        onUse: () => pickHat(newHat.id),
      });
  }

  return (
    <div
      ref={rootRef}
      className="hop-dash"
      data-screen={screen}
      data-calm={hub.reducedMotion || undefined}
      onPointerDownCapture={() => engineRef.current?.unlockAudio()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} className="hd-canvas" aria-hidden="true" />
      <div ref={probeRef} className="hd-safe-probe" aria-hidden="true" />

      {screen === 'play' && (
        <div
          className="hd-touch"
          role="application"
          aria-label={`${endlessRef.current ? 'Endless Hop' : level.name}. Tap, click or press space to jump.`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
        />
      )}

      {screen === 'menu' && (
        <MainMenu
          save={save}
          levels={LEVELS}
          nickname={sdk.player.nickname}
          emoji={sdk.player.avatar.emoji}
          onPlay={playNext}
          character={character}
          characterPortrait={portrait(character, hat)}
          onLevels={goLevels}
          onFriends={goFriends}
          onSettings={() => {
            tap();
            setSettingsOpen(true);
          }}
        />
      )}

      {screen === 'levels' && (
        <LevelSelect
          save={save}
          levels={LEVELS}
          thumbnails={thumbnails}
          onPick={startLevel}
          onBack={goMenu}
          onEndless={startEndless}
          onFocusLevel={(i) => engineRef.current?.setMenuTheme(LEVELS[i].theme)}
        />
      )}

      {screen === 'friends' && (
        <FriendsScreen
          save={save}
          characters={CHARACTERS}
          levels={LEVELS}
          portraitOf={portrait}
          activeId={character.id}
          hats={HATS}
          hatId={hat}
          onPick={pickCharacter}
          onPickHat={pickHat}
          onBack={goMenu}
        />
      )}

      {screen === 'play' && overlay?.kind === 'fail' && (
        <FailOverlay
          percent={overlay.percent}
          best={overlay.best}
          canCheckpoint={overlay.canCheckpoint}
          onRetry={retry}
          onEasier={overlay.offerEasy ? makeEasier : null}
          onLevels={goLevels}
        />
      )}

      {screen === 'play' && overlay?.kind === 'endless' && (
        <EndlessOverlay distance={overlay.distance} best={overlay.best} nickname={sdk.player.nickname} onRetry={startEndless} onLevels={goLevels} />
      )}

      {screen === 'play' && overlay?.kind === 'complete' && (
        <CompleteOverlay
          level={level}
          nickname={sdk.player.nickname}
          runStars={overlay.runStars}
          previousBest={overlay.previousBest}
          newBest={overlay.newBest}
          unlockedNext={overlay.unlockedNext ? LEVELS[nextIndex] : null}
          rewards={rewards}
          hasNext={nextIndex < LEVELS.length}
          allDone={overlay.allDone}
          reducedMotion={hub.reducedMotion}
          onStarShown={(i) => engineRef.current?.audio.starReveal(i)}
          onReplay={() => startLevel(levelIndex)}
          onNext={() => startLevel(nextIndex)}
          onLevels={goLevels}
          onExit={() => sdk.exitToLauncher()}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          easyMode={save.easyMode}
          musicOn={save.musicOn}
          soundOn={save.soundOn}
          hubMusic={hub.musicEnabled}
          hubSound={hub.soundEnabled}
          onEasy={(v) => commit({ ...saveRef.current, easyMode: v })}
          onMusic={(v) => commit({ ...saveRef.current, musicOn: v })}
          onSound={(v) => commit({ ...saveRef.current, soundOn: v })}
          onClose={() => {
            tap();
            setSettingsOpen(false);
          }}
        />
      )}
    </div>
  );
}
