import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/lost-dragon-island/game.config';

/** Lost Dragon Island inside the real hub host: leaving, sharing a phone, and coming back. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const key = (id: string) => `kgh.progress.${id}.lost-dragon-island`;
const saved = (id: string) => {
  const raw = localStorage.getItem(key(id));
  return raw ? JSON.parse(raw).data : null;
};

describe('Lost Dragon Island in the hub', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
    vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} ellipse() {} });
    const ctx = new Proxy({} as Record<string | symbol, unknown>, {
      get: (t, p) => (p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : typeof p === 'string' && p.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}),
      set: (t, p, v) => ((t[p] = v), true),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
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
    await screen.findByLabelText('Your resources', undefined, { timeout: 8000 });
    const story = screen.queryByRole('button', { name: /Okay/ });
    if (story) fireEvent.click(story);
    return { view, onExit };
  };
  const close = async (view: { unmount(): void }) => {
    view.unmount();
    await act(async () => {});
  };

  it('keeps egg progress that has not been written yet when a child leaves mid-hold', async () => {
    const { view, onExit } = await open('ann');
    fireEvent.click(screen.getByRole('button', { name: 'Eggs' }));
    // still holding the egg: this is saved a moment later, or as the game closes
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Hold the egg to warm it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    await close(view);
    expect(saved('ann').nests[0].warmth).toBeGreaterThan(0);
    // and it's there when they come back
    await open('ann');
    expect(saved('ann').stories).toContain('intro');
    expect(saved('ann').nests[0].warmth).toBeGreaterThan(0);
  });

  it("keeps each child's islands apart", async () => {
    const ann = await open('ann');
    await close(ann.view);
    const before = localStorage.getItem(key('ann'))!;
    const ben = await open('ben');
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Evenings' }));
    await close(ben.view);
    expect(saved('ben').evenings).toBe(false);
    expect(localStorage.getItem(key('ann'))).toBe(before);
  });
});
