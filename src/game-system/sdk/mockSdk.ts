import { createGameSession } from '../createGameSession';
import { createMemoryStore } from '../../storage/keyValueStore';
import type { GameDefinition, GameSDK, GameSettings, PlayerInfo } from '../types';

export interface MockSdk {
  sdk: GameSDK;
  /** Number of times the game asked to exit. */
  readonly exitCalls: number;
  /** Errors the game reported. */
  readonly errors: unknown[];
  pause(): void;
  resume(): void;
  setSettings(patch: Partial<GameSettings>): void;
  dispose(): void;
}

/**
 * A real SDK backed by in-memory storage, for testing a game on its own
 * (unit tests, Storybook-style sandboxes) without the launcher.
 */
export function createMockSdk(options: {
  gameId?: string;
  version?: string;
  player?: Partial<PlayerInfo>;
  settings?: Partial<GameSettings>;
} = {}): MockSdk {
  let settings: GameSettings = { soundEnabled: false, musicEnabled: false, reducedMotion: true, ...options.settings };
  const listeners = new Set<() => void>();
  let exitCalls = 0;
  const errors: unknown[] = [];
  const game = {
    id: options.gameId ?? 'test-game',
    version: options.version ?? '0.0.0',
    orientation: 'any',
  } as GameDefinition;

  const session = createGameSession({
    game,
    player: {
      id: 'test-player',
      nickname: 'Tester',
      avatar: { id: 'robot', emoji: '🤖', color: '#C9C4FF', label: 'Robot' },
      ...options.player,
    },
    kv: createMemoryStore(),
    getSettings: () => settings,
    subscribeSettings: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    onExit: () => {
      exitCalls++;
    },
    onError: (e) => {
      errors.push(e);
    },
  });

  return {
    sdk: session.sdk,
    get exitCalls() {
      return exitCalls;
    },
    errors,
    pause: session.pause,
    resume: session.resume,
    dispose: session.dispose,
    setSettings(patch) {
      settings = { ...settings, ...patch };
      listeners.forEach((l) => l());
    },
  };
}
