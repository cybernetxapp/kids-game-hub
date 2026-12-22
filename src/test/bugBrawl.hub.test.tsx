import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/bug-brawl/game.config';
import { defaultSave, type BugSave } from '../games/bug-brawl/progress/save';
import type { BattleRunner } from '../games/bug-brawl/render/BattleRunner';

/** Bug Brawl inside the real hub host: leaving at awkward moments, sharing a device, and crashes. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const key = (id: string) => `kgh.progress.${id}.bug-brawl`;
const saved = (id: string): BugSave => JSON.parse(localStorage.getItem(key(id))!).data;
const give = (id: string, s: Partial<BugSave>) => localStorage.setItem(key(id), JSON.stringify({ gameVersion: '2.1.0', updatedAt: 1, data: { ...defaultSave(), tutorialDone: true, ...s } }));
const runner = () => (window as unknown as { __bugBattle: BattleRunner }).__bugBattle;

const open = async (id: string) => {
  const onExit = vi.fn();
  const view = render(<GameHost game={game} player={player(id)} onExit={onExit} minLoadingMs={0} />);
  await screen.findByRole('button', { name: /^Play/ });
  return { view, onExit };
};
const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** Knock out everyone on the other side, then let `seconds` go by. */
const win = (seconds: number) =>
  act(() => {
    const r = runner();
    for (let i = 0; i < 600 && r.battle.phase !== 'fight'; i++) r.update(1 / 60);
    for (const f of r.battle.opponents) if (f.alive) r.battle.dealHit(r.battle.player, f, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
    for (let i = 0; i < seconds * 60; i++) r.update(1 / 60);
  });

describe('Bug Brawl in the hub', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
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

  it('keeps a win when the game is closed during the victory pose', async () => {
    give('ann', {});
    const { view } = await open('ann');
    press(/^Play/);
    press(/^Fight!/);
    win(0.5);
    expect(screen.queryByRole('heading', { name: 'Victory!' })).toBeNull();
    view.unmount();
    await act(async () => {});
    expect(saved('ann').stats.wins).toBe(1);
    expect(saved('ann').cleared['t1-1']).toBeGreaterThan(0);
  });

  it('keeps the leaves climbed when leaving through the pause menu', async () => {
    give('ann', {});
    const { view, onExit } = await open('ann');
    press(/Ways to Play/);
    press(/Beanstalk Climb/);
    win(2);
    win(2);
    expect(runner().battle.wave).toBe(2);
    expect(saved('ann').climbBest).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Pause and menu' }));
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    view.unmount();
    await act(async () => {});
    expect(saved('ann').climbBest).toBe(3);
    expect(saved('ann').stats.climbs).toBe(1);
  });

  it("keeps each child's bugs apart on one device", async () => {
    give('ann', { tokens: 77, lifetimeTokens: 77 });
    const first = await open('ann');
    press(/^Play/);
    press(/^Fight!/);
    win(0.5);
    first.view.unmount();
    await act(async () => {});
    const ann = localStorage.getItem(key('ann'));
    await open('ben');
    expect(screen.getByLabelText('0 Battle Tokens')).toBeInTheDocument();
    press(/Settings/);
    fireEvent.click(screen.getByRole('switch', { name: 'Easy Mode' }));
    expect(saved('ben').easy).toBe(true);
    expect(localStorage.getItem(key('ann'))).toBe(ann);
  });

  it('offers to start again if a battle breaks for good, and saves nothing from it', async () => {
    give('ann', {});
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    await open('ann');
    const before = localStorage.getItem(key('ann'));
    press(/Ways to Play/);
    press(/Beanstalk Climb/);
    win(2);
    runner().battle.step = () => {
      throw new Error('broken');
    };
    expect(await screen.findByText(/This game got stuck/, {}, { timeout: 4000 })).toBeInTheDocument();
    await act(async () => {});
    expect(localStorage.getItem(key('ann'))).toBe(before);
    expect(errors.mock.calls.length).toBeLessThan(6); // not once per frame
  });
});
