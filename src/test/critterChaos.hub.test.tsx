import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/critter-chaos/game.config';
import type { Runner } from '../games/critter-chaos/render/Runner';

/** Critter Chaos inside the real hub host: leaving every way a child can, and sharing a phone. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const saved = (id: string) => {
  const raw = localStorage.getItem(`kgh.progress.${id}.critter-chaos`);
  return raw ? JSON.parse(raw).data : null;
};
class StubPath {}
for (const k of ['addPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo']) (StubPath.prototype as Record<string, unknown>)[k] = () => {};
const runner = () => (window as unknown as { __critter?: Runner }).__critter;

describe('Critter Chaos in the hub', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
    vi.stubGlobal('Path2D', StubPath);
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
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Critter Chaos' })).toBeInTheDocument(), { timeout: 8000 });
    return { view, onExit };
  };
  /** Starts a run and pops five critters. */
  const play = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: /^Play as/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Whispering Woods/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Start/ }));
    fireEvent.click(screen.getByRole('button', { name: "Let's go!" }));
    const r = runner()!;
    act(() => {
      r.sim.director.update = () => {};
      for (let i = 0; i < 90; i++) r.update(1 / 60);
      for (let i = 0; i < 5; i++) r.sim.hit(r.sim.spawnEnemy('slime', 900, 0, false)!, 1e6, 0, 0, 'acorn');
    });
  };

  it('keeps the run when a child leaves through the pause menu', async () => {
    const { view, onExit } = await open('ann');
    await play();
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    view.unmount();
    await act(async () => {});
    expect(saved('ann').stats).toMatchObject({ runs: 1, pops: 5 });
    expect(runner()).toBeUndefined();
  });

  it('keeps the run when a child leaves with the Back button, without a pause first', async () => {
    const { view } = await open('ann');
    await play();
    expect(saved('ann').stats.pops).toBe(0);
    view.unmount();
    await act(async () => {});
    expect(saved('ann').stats).toMatchObject({ runs: 1, pops: 5 });
    // and it is all still there next time
    await open('ann');
    fireEvent.click(await screen.findByRole('button', { name: /^Critter Book/ }));
    expect(screen.getByRole('button', { name: 'Bouncy Slime' })).toBeEnabled();
  });

  it('keeps each child’s progress apart', async () => {
    const first = await open('ann');
    await play();
    first.view.unmount();
    await act(async () => {});
    const ann = JSON.stringify(saved('ann'));
    const second = await open('ben');
    expect(screen.getByRole('button', { name: /^Critter Book, 0 of/ })).toBeInTheDocument();
    await play();
    second.view.unmount();
    await act(async () => {});
    expect(saved('ben').stats.pops).toBe(5);
    expect(JSON.stringify(saved('ann'))).toBe(ann);
  });
});
