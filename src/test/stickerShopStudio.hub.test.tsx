import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/sticker-shop-studio/game.config';
import type { StudioSave } from '../games/sticker-shop-studio/progress/save';

/** Sticker Shop Studio inside the real hub host: saves, shared devices and leaving at awkward moments. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const key = (id: string) => `kgh.progress.${id}.sticker-shop-studio`;
const saved = (id: string): StudioSave => JSON.parse(localStorage.getItem(key(id))!).data;
const open = async (id: string) => {
  const view = render(<GameHost game={game} player={player(id)} onExit={vi.fn()} minLoadingMs={0} />);
  await screen.findByText(new RegExp(`Hi ${id}!`), {}, { timeout: 5000 });
  return async () => {
    view.unmount();
    await act(async () => {});
  };
};
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const count = () => document.querySelectorAll('.sss-sticker').length;

describe('Sticker Shop Studio in the hub host', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('saves every change at once and brings the shop back exactly', async () => {
    const close = await open('ann');
    press('Decorate the Candy Shop');
    fireEvent.click(document.querySelector('.sss-item')!);
    press('Turn');
    press('Bigger');
    const before = saved('ann').shops.candy;
    const n = count();
    await close();
    await open('ann');
    press('Continue decorating');
    expect(count()).toBe(n);
    expect(saved('ann').shops.candy).toEqual(before);
    expect(before!.at(-1)!.r).toBe(15);
  });

  it('keeps each child’s shops, stars and creations separate', async () => {
    const close = await open('ann');
    press('Decorate the Bakery');
    press('Save to My Creations');
    await close();
    await open('bob');
    expect(screen.queryByRole('button', { name: 'Continue decorating' })).toBeNull();
    expect(screen.queryByRole('button', { name: /creation 1/ })).toBeNull();
    press('Decorate the Bakery');
    press('Start again');
    press('Empty shop');
    expect(saved('bob').shops.bakery).toEqual([]);
    expect(saved('ann').shops.bakery!.length).toBeGreaterThan(8);
    expect(saved('ann').album).toHaveLength(1);
  });

  it('keeps a sticker that is mid-drag when a child leaves through the hub', async () => {
    const close = await open('ann');
    press('Decorate the Bakery');
    fireEvent.click(document.querySelector('.sss-item')!);
    const start = saved('ann').shops.bakery!.at(-1)!;
    const stage = screen.getByRole('application');
    const fit = Math.min(360 / 948, 420 / 1100);
    const at = (x: number, y: number) => ({ pointerId: 1, button: 0, clientX: 180 + (x - 500) * fit, clientY: 210 + (y - 626) * fit });
    fireEvent.pointerDown(stage, at(start.x, start.y));
    fireEvent.pointerMove(stage, at(start.x + 100, start.y));
    press(/^pause/i);
    await close();
    expect(saved('ann').shops.bakery!.at(-1)!.x).toBeCloseTo(start.x + 100, 0);
  });
});
