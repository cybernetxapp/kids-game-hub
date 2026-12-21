import type { GameDefinition, GameSDK, GameSettings, Orientation, PlayerInfo, Unsubscribe } from './types';
import type { KeyValueStore } from '../storage/keyValueStore';
import { clearProgress, loadProgress, saveProgress } from './progress';

export interface SessionDeps {
  game: GameDefinition;
  player: PlayerInfo;
  kv: KeyValueStore;
  getSettings(): GameSettings;
  subscribeSettings(listener: () => void): Unsubscribe;
  onExit(): void;
  onError(error: unknown): void;
}

/** Launcher-side handle for a running game: the SDK plus controls the game cannot see. */
export interface GameSession {
  sdk: GameSDK;
  pause(): void;
  resume(): void;
  /**
   * Stop audio, drop every listener and refuse further saves. Safe to call more than once.
   *
   * `finalSave` keeps saving (and nothing else) open for the microtasks already waiting,
   * because React games unmount in a microtask (see defineReactGame) and may save as they do. Call it
   * after the game's cleanup. Leave it off after a crash, so a broken state is never saved.
   */
  dispose(options?: { finalSave?: boolean }): void;
}

function currentOrientation(): Orientation {
  if (typeof window === 'undefined') return 'portrait';
  return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
}

export function createGameSession(deps: SessionDeps): GameSession {
  const { game, player, kv } = deps;
  let paused = false;
  let disposed = false;
  let canSave = true;
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const cleanups: Unsubscribe[] = [];

  const safeCall = (fn: () => void) => {
    try {
      fn();
    } catch (error) {
      deps.onError(error);
    }
  };

  // ---- Audio ---------------------------------------------------------------
  let music: HTMLAudioElement | null = null;
  let musicVolume = 1;
  const activeEffects = new Set<HTMLAudioElement>();

  const syncMusic = () => {
    if (!music) return;
    if (deps.getSettings().musicEnabled && !paused && !disposed) {
      music.volume = musicVolume;
      void music.play().catch(() => {
        /* autoplay can be blocked until the next tap; ignore */
      });
    } else {
      music.pause();
    }
  };

  cleanups.push(deps.subscribeSettings(syncMusic));

  const audio: GameSDK['audio'] = {
    playEffect(src, options) {
      if (disposed || paused || !deps.getSettings().soundEnabled) return;
      try {
        const el = new Audio(src);
        el.volume = Math.min(1, Math.max(0, options?.volume ?? 1));
        activeEffects.add(el);
        el.addEventListener('ended', () => activeEffects.delete(el), { once: true });
        void el.play().catch(() => activeEffects.delete(el));
      } catch {
        /* audio unsupported */
      }
    },
    playMusic(src, options) {
      if (disposed) return;
      audio.stopMusic();
      try {
        music = new Audio(src);
        music.loop = options?.loop ?? true;
        musicVolume = Math.min(1, Math.max(0, options?.volume ?? 0.6));
        syncMusic();
      } catch {
        music = null;
      }
    },
    stopMusic() {
      if (music) {
        music.pause();
        music.removeAttribute('src');
        music = null;
      }
    },
  };

  // ---- Settings ------------------------------------------------------------
  const settings: GameSDK['settings'] = {
    get: () => deps.getSettings(),
    subscribe(listener) {
      const unsub = deps.subscribeSettings(() => safeCall(() => listener(deps.getSettings())));
      cleanups.push(unsub);
      return unsub;
    },
  };

  // ---- Screen --------------------------------------------------------------
  const screen: GameSDK['screen'] = {
    preferredOrientation: game.orientation ?? 'any',
    getOrientation: currentOrientation,
    subscribe(listener) {
      let last = currentOrientation();
      const handler = () => {
        const next = currentOrientation();
        if (next !== last) {
          last = next;
          safeCall(() => listener(next));
        }
      };
      window.addEventListener('resize', handler);
      const unsub = () => window.removeEventListener('resize', handler);
      cleanups.push(unsub);
      return unsub;
    },
  };

  // ---- Lifecycle -----------------------------------------------------------
  const addListener = (set: Set<() => void>, listener: () => void): Unsubscribe => {
    set.add(listener);
    return () => set.delete(listener);
  };

  const sdk: GameSDK = Object.freeze({
    gameId: game.id,
    player: Object.freeze({ ...player, avatar: Object.freeze({ ...player.avatar }) }),
    exitToLauncher: () => {
      if (!disposed) deps.onExit();
    },
    progress: Object.freeze({
      load: <T,>() => loadProgress<T>(kv, player.id, game.id)?.data ?? null,
      save: <T,>(data: T) => (canSave ? saveProgress(kv, player.id, game.id, game.version, data) : false),
      clear: () => clearProgress(kv, player.id, game.id),
    }),
    settings: Object.freeze(settings),
    audio: Object.freeze(audio),
    screen: Object.freeze(screen),
    lifecycle: Object.freeze({
      onPause: (l: () => void) => addListener(pauseListeners, l),
      onResume: (l: () => void) => addListener(resumeListeners, l),
      isPaused: () => paused,
    }),
    reportError: (error: unknown) => {
      if (!disposed) deps.onError(error);
    },
  });

  return {
    sdk,
    pause() {
      if (paused || disposed) return;
      paused = true;
      music?.pause();
      activeEffects.forEach((e) => e.pause());
      activeEffects.clear();
      pauseListeners.forEach((l) => safeCall(l));
    },
    resume() {
      if (!paused || disposed) return;
      paused = false;
      syncMusic();
      resumeListeners.forEach((l) => safeCall(l));
    },
    dispose({ finalSave = false } = {}) {
      if (!finalSave) canSave = false;
      if (disposed) return;
      disposed = true;
      // Microtasks run in order, so this follows the unmount that the game's cleanup queued.
      if (finalSave) queueMicrotask(() => (canSave = false));
      audio.stopMusic();
      activeEffects.forEach((e) => e.pause());
      activeEffects.clear();
      cleanups.forEach((c) => c());
      pauseListeners.clear();
      resumeListeners.clear();
    },
  };
}
