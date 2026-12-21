import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { GameDefinition, GameSettings, Orientation, PlayerInfo } from './types';
import { createGameSession, type GameSession } from './createGameSession';
import { defaultStore, type KeyValueStore } from '../storage/keyValueStore';
import { settingsStore as defaultSettingsStore, isReducedMotion, type Settings } from '../settings/settingsStore';
import type { PersistentStore } from '../storage/createStore';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { uiSounds } from '../launcher/uiSounds';

export interface GameHostProps {
  game: GameDefinition;
  player: PlayerInfo;
  onExit: () => void;
  kv?: KeyValueStore;
  settings?: PersistentStore<Settings>;
  /** Minimum time the loading screen is shown, for a calm, consistent transition. */
  minLoadingMs?: number;
}

type Phase = 'loading' | 'running' | 'error';
type PauseReason = 'menu' | 'hidden' | 'orientation';

// Browser noise that should never be treated as a game crash.
const IGNORED_ERRORS = [/ResizeObserver loop/i, /^Script error\.?$/i];

function currentOrientation(): Orientation {
  return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
}

function subscribeResize(cb: () => void) {
  window.addEventListener('resize', cb);
  window.addEventListener('orientationchange', cb);
  return () => {
    window.removeEventListener('resize', cb);
    window.removeEventListener('orientationchange', cb);
  };
}

function toGameSettings(s: Settings): GameSettings {
  return { soundEnabled: s.soundEnabled, musicEnabled: s.musicEnabled, reducedMotion: isReducedMotion(s) };
}

type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void };

/**
 * Runs one game: lazy-loads it, mounts it into an isolated container, hands it the SDK,
 * and keeps the launcher safe if the game fails to load or crashes.
 */
export function GameHost({
  game,
  player,
  onExit,
  kv = defaultStore,
  settings = defaultSettingsStore,
  minLoadingMs,
}: GameHostProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<GameSession | null>(null);
  const teardownRef = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [pauseReasons, setPauseReasons] = useState<ReadonlySet<PauseReason>>(new Set());
  const orientation = useSyncExternalStore(subscribeResize, currentOrientation);
  const preferred = game.orientation ?? 'any';
  const wrongWay = phase === 'running' && preferred !== 'any' && orientation !== preferred;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  const setReason = useCallback((reason: PauseReason, on: boolean) => {
    setPauseReasons((prev) => {
      if (prev.has(reason) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(reason);
      else next.delete(reason);
      return next;
    });
  }, []);

  const fail = useCallback((err: unknown) => {
    console.error(`[games] "${game.id}" stopped with an error`, err);
    teardownRef.current?.();
    teardownRef.current = null;
    setError(err);
    setPhase('error');
  }, [game.id]);

  // Load + mount the game. Re-runs when "Try again" bumps `attempt`.
  useEffect(() => {
    const stage = containerRef.current;
    if (!stage) return;
    // Each launch gets a fresh element, so a retry never shares DOM with a previous attempt.
    const container = document.createElement('div');
    container.className = 'game-mount';
    stage.append(container);
    let cancelled = false;
    let gameCleanup: (() => void) | undefined;
    setPhase('loading');
    setError(null);

    const session = createGameSession({
      game,
      player,
      kv,
      getSettings: () => toGameSettings(settings.get()),
      subscribeSettings: settings.subscribe,
      onExit: () => onExitRef.current(),
      onError: (e) => fail(e),
    });
    sessionRef.current = session;

    const teardown = (options?: { finalSave: boolean }) => {
      cancelled = true;
      try {
        gameCleanup?.();
      } catch (e) {
        console.error(`[games] "${game.id}" cleanup failed`, e);
      }
      gameCleanup = undefined;
      session.dispose(options);
      container.remove();
    };
    teardownRef.current = teardown;

    const minDelay = minLoadingMs ?? (isReducedMotion(settings.get()) ? 150 : 700);
    const wait = new Promise((r) => setTimeout(r, minDelay));

    (async () => {
      try {
        const [mod] = await Promise.all([game.load(), wait]);
        if (cancelled) return;
        const gameModule = mod?.default;
        if (!gameModule || typeof gameModule.mount !== 'function') {
          throw new Error(`"${game.id}" entry must default-export a GameModule (use defineReactGame).`);
        }
        const result = await gameModule.mount(container, session.sdk);
        if (cancelled) {
          if (typeof result === 'function') result();
          return;
        }
        if (typeof result === 'function') gameCleanup = result;
        setPhase('running');
      } catch (e) {
        if (!cancelled) fail(e);
      }
    })();

    const onWindowError = (event: ErrorEvent) => {
      const message = event.message ?? '';
      if (IGNORED_ERRORS.some((re) => re.test(message))) return;
      fail(event.error ?? new Error(message));
    };
    window.addEventListener('error', onWindowError);

    return () => {
      window.removeEventListener('error', onWindowError);
      if (teardownRef.current === teardown) teardownRef.current = null;
      // Closed normally: let the game save as it unmounts. (A crash has already closed the session.)
      teardown({ finalSave: true });
      sessionRef.current = null;
    };
    // `player` is intentionally captured once per launch: a game keeps the profile it started with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, attempt, kv, settings, fail, minLoadingMs]);

  // Pause when the app is hidden (home button, phone locked, call, ...).
  useEffect(() => {
    const onVisibility = () => setReason('hidden', document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [setReason]);

  useEffect(() => setReason('orientation', wrongWay), [wrongWay, setReason]);

  // Forward pause state to the game.
  const paused = pauseReasons.size > 0;
  useEffect(() => {
    if (phase !== 'running') return;
    if (paused) sessionRef.current?.pause();
    else sessionRef.current?.resume();
  }, [paused, phase]);

  // Try to lock orientation where the browser allows it (usually Android when installed/full screen).
  useEffect(() => {
    if (preferred === 'any') return;
    const so = screen.orientation as LockableOrientation | undefined;
    so?.lock?.(preferred).catch(() => {
      /* not supported — the "turn your phone" prompt covers it */
    });
    return () => {
      try {
        so?.unlock?.();
      } catch {
        /* ignore */
      }
    };
  }, [preferred]);

  const theme = useMemo(
    () => ({
      '--game-bg': game.theme?.background ?? '#6C4DF6',
      '--game-accent': game.theme?.accent ?? '#FFC83D',
    }) as CSSProperties,
    [game.theme],
  );

  const menuOpen = pauseReasons.has('menu');
  const exit = () => {
    uiSounds.back();
    onExit();
  };

  return (
    <div className="game-host" style={theme} data-phase={phase}>
      <div
        ref={containerRef}
        className="game-stage"
        aria-hidden={phase !== 'running' || menuOpen}
        onContextMenu={(e) => e.preventDefault()}
      />

      {phase === 'loading' && (
        <div className="game-loading" role="status" aria-live="polite">
          <img className="game-loading__art" src={game.thumbnail} alt="" draggable={false} />
          <p className="game-loading__title">{game.title}</p>
          <span className="loading-dots" aria-label="Loading">
            <i />
            <i />
            <i />
          </span>
        </div>
      )}

      {phase === 'error' && (
        <div className="game-error" role="alert">
          <div className="game-error__emoji" aria-hidden="true">
            🙈
          </div>
          <h1 className="game-error__title">Oops! This game got stuck.</h1>
          <p className="game-error__text">Let's try again, or pick another game.</p>
          <div className="game-error__actions">
            <Button variant="success" size="lg" icon="refresh" onClick={() => setAttempt((a) => a + 1)}>
              Try again
            </Button>
            <Button variant="secondary" size="lg" icon="home" onClick={exit}>
              Back to games
            </Button>
          </div>
          <details className="game-error__details">
            <summary>Details for grown-ups</summary>
            <code>{error instanceof Error ? error.message : String(error)}</code>
          </details>
        </div>
      )}

      {phase === 'running' && wrongWay && (
        <div className="rotate-prompt" role="alert">
          <div className={`rotate-prompt__phone rotate-prompt__phone--to-${preferred}`} aria-hidden="true" />
          <p>Turn your phone {preferred === 'landscape' ? 'sideways' : 'upright'} to play!</p>
        </div>
      )}

      {phase !== 'error' && (
        <button
          type="button"
          className="game-home-btn"
          aria-label="Pause and menu"
          onClick={() => {
            uiSounds.tap();
            setReason('menu', true);
          }}
        >
          <Icon name="pause" size={26} />
        </button>
      )}

      <Sheet open={menuOpen} title="Paused" onClose={() => setReason('menu', false)} className="pause-menu">
        <div className="pause-menu__game">
          <img src={game.thumbnail} alt="" />
          <div>
            <p className="pause-menu__title">{game.title}</p>
            <p className="pause-menu__player">
              <span aria-hidden="true">{player.avatar.emoji}</span> Playing as {player.nickname}
            </p>
          </div>
        </div>
        <Button variant="success" size="lg" block icon="play" onClick={() => setReason('menu', false)}>
          Keep playing
        </Button>
        <Button variant="secondary" size="lg" block icon="home" onClick={exit}>
          Back to games
        </Button>
      </Sheet>
    </div>
  );
}
