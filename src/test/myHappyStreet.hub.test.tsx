import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/my-happy-street/game.config';

/** My Happy Street inside the real hub host: leaving in a hurry, sharing a phone, and coming back. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const saved = (id: string) => {
  const raw = localStorage.getItem(`kgh.progress.${id}.my-happy-street`);
  return raw ? JSON.parse(raw).data : null;
};

describe('My Happy Street in the hub', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });
  const open = async (id: string) => {
    const onExit = vi.fn();
    const view = render(<GameHost game={game} player={player(id)} onExit={onExit} minLoadingMs={0} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument(), { timeout: 8000 });
    return { view, onExit };
  };
  const toWinter = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: /Change the weather \(Sunny\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Change the weather \(Autumn\)/ }));
  };

  it('keeps the very last change when the phone\'s Back button closes the game', async () => {
    const { view } = await open('ann');
    toWinter();
    expect(saved('ann')).toBeNull(); // not saved yet: it waits a moment after each change
    view.unmount();
    await act(async () => {});
    expect(saved('ann').season).toBe('winter');
  });

  it('saves from the pause menu and opens again as it was left', async () => {
    const { view, onExit } = await open('ann');
    toWinter();
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    await waitFor(() => expect(saved('ann')?.season).toBe('winter'));
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    view.unmount();
    await act(async () => {});
    await open('ann');
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: /Change the weather \(Snowy\)/ })).toBeInTheDocument();
  });

  it('gives each child their own street', async () => {
    const first = await open('ann');
    toWinter();
    first.view.unmount();
    await act(async () => {});
    const ann = JSON.stringify(saved('ann'));
    await open('ben');
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: /Change the weather \(Sunny\)/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Change the weather/ }));
    cleanup();
    await act(async () => {});
    expect(saved('ben').season).toBe('autumn');
    expect(JSON.stringify(saved('ann'))).toBe(ann);
  });
});
