import { createGameSession } from './createGameSession';
import { createMemoryStore } from '../storage/keyValueStore';
import { makeGame } from '../test/fixtures';
import type { GameSettings } from './types';

function setup(playerId = 'p1') {
  const kv = createMemoryStore();
  let settings: GameSettings = { soundEnabled: true, musicEnabled: true, reducedMotion: false };
  const listeners = new Set<() => void>();
  const onExit = vi.fn();
  const onError = vi.fn();
  const make = (id: string) =>
    createGameSession({
      game: makeGame(),
      player: { id, nickname: id, avatar: { id: 'fox', emoji: '🦊', color: '#f90', label: 'Fox' } },
      kv,
      getSettings: () => settings,
      subscribeSettings: (l) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
      onExit,
      onError,
    });
  return {
    kv,
    session: make(playerId),
    make,
    onExit,
    onError,
    listeners,
    setSettings(patch: Partial<GameSettings>) {
      settings = { ...settings, ...patch };
      listeners.forEach((l) => l());
    },
  };
}

describe('createGameSession', () => {
  it('keeps progress separate for each player', () => {
    const { session, make } = setup('anna');
    session.sdk.progress.save({ level: 3 });
    const ben = make('ben');
    expect(ben.sdk.progress.load()).toBeNull();
    expect(make('anna').sdk.progress.load()).toEqual({ level: 3 });
  });

  it('clears progress', () => {
    const { session } = setup();
    session.sdk.progress.save({ a: 1 });
    session.sdk.progress.clear();
    expect(session.sdk.progress.load()).toBeNull();
  });

  it('forwards settings changes to the game', () => {
    const { session, setSettings } = setup();
    const listener = vi.fn();
    session.sdk.settings.subscribe(listener);
    setSettings({ soundEnabled: false });
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ soundEnabled: false }));
    expect(session.sdk.settings.get().soundEnabled).toBe(false);
  });

  it('notifies pause and resume once each', () => {
    const { session } = setup();
    const onPause = vi.fn();
    const onResume = vi.fn();
    session.sdk.lifecycle.onPause(onPause);
    session.sdk.lifecycle.onResume(onResume);
    session.pause();
    session.pause();
    expect(session.sdk.lifecycle.isPaused()).toBe(true);
    session.resume();
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('routes exit and errors to the launcher, and ignores them after dispose', () => {
    const { session, onExit, onError, listeners } = setup();
    session.sdk.exitToLauncher();
    session.sdk.reportError(new Error('x'));
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);

    session.sdk.settings.subscribe(() => {});
    session.dispose();
    session.sdk.exitToLauncher();
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(session.sdk.progress.save({})).toBe(false);
    expect(listeners.size).toBe(0);
  });

  it('can stay open for one final save, while everything else stops at once', async () => {
    const { session, onExit, listeners } = setup();
    session.sdk.settings.subscribe(() => {});
    session.dispose({ finalSave: true });
    expect(listeners.size).toBe(0);
    session.sdk.exitToLauncher();
    expect(onExit).not.toHaveBeenCalled();
    expect(session.sdk.progress.save({ a: 1 })).toBe(true);
    await Promise.resolve();
    expect(session.sdk.progress.save({ a: 2 })).toBe(false);
    expect(session.sdk.progress.load()).toEqual({ a: 1 });
  });

  it('a closed session cannot be opened again, and closing again ends the final save', () => {
    const closed = setup().session;
    closed.dispose();
    closed.dispose({ finalSave: true });
    expect(closed.sdk.progress.save({})).toBe(false);

    const closing = setup().session;
    closing.dispose({ finalSave: true });
    closing.dispose();
    expect(closing.sdk.progress.save({})).toBe(false);
  });

  it('turns errors thrown by game listeners into reported errors', () => {
    const { session, onError } = setup();
    session.sdk.lifecycle.onPause(() => {
      throw new Error('listener failed');
    });
    session.pause();
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('exposes a read-only SDK', () => {
    const { session } = setup();
    expect(Object.isFrozen(session.sdk)).toBe(true);
    expect(Object.isFrozen(session.sdk.player)).toBe(true);
  });
});
