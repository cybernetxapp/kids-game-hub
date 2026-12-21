import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/deep-sea-catch/game.config';

/** Deep Sea Catch inside the real hub host: leaving, sharing a phone, and coming back. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const saved = (id: string) => {
  const raw = localStorage.getItem(`kgh.progress.${id}.deep-sea-catch`);
  return raw ? JSON.parse(raw).data : null;
};

describe('Deep Sea Catch in the hub', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
    const ctx = new Proxy({} as Record<string | symbol, unknown>, {
      get: (t, p) => (p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : typeof p === 'string' && p.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}),
      set: (t, p, v) => ((t[p] = v), true),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  const open = async (id: string) => {
    const onExit = vi.fn();
    const view = render(<GameHost game={game} player={player(id)} onExit={onExit} minLoadingMs={0} />);
    await waitFor(() => expect(screen.getByText(`Ahoy, ${id}!`, { exact: false })).toBeInTheDocument(), { timeout: 8000 });
    return { view, onExit };
  };
  const startDive = async () => {
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Let's fish/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Drop Line/ }));
    await screen.findByRole('button', { name: 'Steer left' });
  };

  it('keeps the dive when a child leaves through the pause menu', async () => {
    const { view, onExit } = await open('ann');
    await startDive();
    expect(saved('ann').dives).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    view.unmount();
    await act(async () => {});
    expect(saved('ann').dives).toBe(1);
    expect(saved('ann').coins).toBeGreaterThan(0);
  });

  it('keeps each child\'s progress apart', async () => {
    const first = await open('ann');
    await startDive();
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    first.view.unmount();
    await act(async () => {});
    const ann = JSON.stringify(saved('ann'));
    await open('ben');
    expect(screen.getByLabelText('0 Shell Coins')).toBeInTheDocument();
    await startDive();
    expect(saved('ben').dives).toBe(0);
    expect(JSON.stringify(saved('ann'))).toBe(ann);
  });
});
