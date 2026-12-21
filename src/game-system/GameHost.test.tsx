import { useEffect, useLayoutEffect, useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from './GameHost';
import { createMemoryStore } from '../storage/keyValueStore';
import { createSettingsStore } from '../settings/settingsStore';
import { loadProgress } from './progress';
import { defineReactGame, type GameProps } from './sdk/defineReactGame';
import { makeGame, testModule } from '../test/fixtures';
import type { GameModule, GameSDK, PlayerInfo } from './types';

const player: PlayerInfo = { id: 'p1', nickname: 'Robin', avatar: { id: 'fox', emoji: '🦊', color: '#f90', label: 'Fox' } };

function renderHost(game = makeGame(), onExit = vi.fn()) {
  const kv = createMemoryStore();
  const settings = createSettingsStore(createMemoryStore());
  const utils = render(<GameHost game={game} player={player} onExit={onExit} kv={kv} settings={settings} minLoadingMs={0} />);
  return { ...utils, kv, settings, onExit };
}

describe('GameHost', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it('lazy-loads a registered test module, passes the player, and saves progress', async () => {
    const load = vi.fn(async () => ({ default: testModule }));
    const { kv } = renderHost(makeGame({ load }));

    expect(screen.getByRole('status')).toHaveTextContent('Test Game');
    expect(await screen.findByText('Test module for Robin')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Save'));
    expect(loadProgress(kv, 'p1', 'test-game')).toMatchObject({ gameVersion: '1.2.3', data: { count: 1 } });
  });

  it('returns to the launcher when the game asks to exit', async () => {
    const { onExit } = renderHost();
    fireEvent.click(await screen.findByText('Exit test module'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('unmounts the game when the host closes', async () => {
    const { unmount } = renderHost();
    await screen.findByTestId('test-game');
    unmount();
    expect(screen.queryByTestId('test-game')).not.toBeInTheDocument();
  });

  it('shows a friendly error if the game fails to load, and can retry', async () => {
    let fail = true;
    const load = vi.fn(async () => {
      if (fail) throw new Error('offline');
      return { default: testModule };
    });
    renderHost(makeGame({ load }));

    expect(await screen.findByText(/this game got stuck/i)).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByTestId('test-game')).toBeInTheDocument();
  });

  it('rejects an entry that is not a GameModule', async () => {
    renderHost(makeGame({ load: async () => ({ default: {} as GameModule }) }));
    expect(await screen.findByText(/this game got stuck/i)).toBeInTheDocument();
    expect(screen.getByText(/must default-export a GameModule/)).toBeInTheDocument();
  });

  it('survives a game that throws while mounting', async () => {
    const broken: GameModule = {
      mount() {
        throw new Error('bad mount');
      },
    };
    renderHost(makeGame({ load: async () => ({ default: broken }) }));
    expect(await screen.findByText(/this game got stuck/i)).toBeInTheDocument();
  });

  it('removes a crashed game and offers the way home', async () => {
    const { onExit } = renderHost();
    fireEvent.click(await screen.findByText('Crash'));
    expect(await screen.findByText(/this game got stuck/i)).toBeInTheDocument();
    expect(screen.queryByTestId('test-game')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to games/i }));
    expect(onExit).toHaveBeenCalled();
  });

  it('pauses the game while the pause menu is open', async () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    const module: GameModule = {
      mount(_c, sdk) {
        sdk.lifecycle.onPause(onPause);
        sdk.lifecycle.onResume(onResume);
      },
    };
    const { onExit } = renderHost(makeGame({ load: async () => ({ default: module }) }));
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /pause and menu/i }));
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    expect(onPause).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /keep playing/i }));
    expect(onResume).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /pause and menu/i }));
    fireEvent.click(screen.getByRole('button', { name: /back to games/i }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('asks to rotate the phone when the game needs the other orientation', async () => {
    // jsdom's default window is 1024x768 (landscape)
    renderHost(makeGame({ orientation: 'portrait' }));
    expect(await screen.findByText(/turn your phone upright/i)).toBeInTheDocument();

    act(() => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 400 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.queryByText(/turn your phone/i)).not.toBeInTheDocument();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
  });
});

describe('saving when a React game closes', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  /** Saves only when React cleans it up, like games that flush unsaved changes on close. */
  function setup() {
    const sdks: GameSDK[] = [];
    const results: Record<string, boolean> = {};
    function Game({ sdk }: GameProps) {
      const [crash, setCrash] = useState(false);
      useEffect(() => {
        if (!sdks.includes(sdk)) sdks.push(sdk);
        const name = `attempt ${sdks.length}`;
        return () => {
          results.effect = sdk.progress.save({ ...sdk.progress.load<object>(), effect: name });
        };
      }, [sdk]);
      useLayoutEffect(
        () => () => {
          results.layout = sdk.progress.save({ ...sdk.progress.load<object>(), layout: true });
        },
        [sdk],
      );
      if (crash) throw new Error('boom');
      return <button onClick={() => setCrash(true)}>Crash game</button>;
    }
    const view = renderHost(makeGame({ load: async () => ({ default: defineReactGame(Game) }) }));
    const ready = async () => {
      await screen.findByText('Crash game');
      // StrictMode runs effects twice in development: start each check from an empty save.
      view.kv.remove('kgh.progress.p1.test-game');
    };
    return { ...view, sdks, results, ready, saved: () => loadProgress(view.kv, 'p1', 'test-game')?.data };
  }

  it('keeps what a game saves in its cleanup when the host closes without pausing', async () => {
    const { ready, results, saved, sdks, unmount } = setup();
    await ready();
    unmount();
    await act(async () => {});
    expect(results).toEqual({ effect: true, layout: true });
    expect(saved()).toEqual({ effect: 'attempt 1', layout: true });

    // ...and then the door closes for good.
    expect(sdks[0].progress.save({ late: true })).toBe(false);
    expect(saved()).toEqual({ effect: 'attempt 1', layout: true });
  });

  it('never lets a crashed attempt save over the retry', async () => {
    const { ready, saved, sdks } = setup();
    await ready();
    fireEvent.click(screen.getByText('Crash game'));
    expect(await screen.findByText(/this game got stuck/i)).toBeInTheDocument();
    expect(sdks[0].progress.save({ late: true })).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    // Closing the old attempt a second time must not open it again.
    expect(sdks[0].progress.save({ late: true })).toBe(false);
    await ready();
    expect(sdks).toHaveLength(2);
    sdks[1].progress.save({ level: 5 });
    expect(sdks[0].progress.save({ late: true })).toBe(false);
    expect(saved()).toEqual({ level: 5 });
  });
});
