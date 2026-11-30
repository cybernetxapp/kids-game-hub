import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from './GameHost';
import { createMemoryStore } from '../storage/keyValueStore';
import { createSettingsStore } from '../settings/settingsStore';
import { loadProgress } from './progress';
import { makeGame, testModule } from '../test/fixtures';
import type { GameModule, PlayerInfo } from './types';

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
