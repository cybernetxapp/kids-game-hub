import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import { createMatch } from '../games/toybox-trouble/engine/match';
import { seeded } from '../games/toybox-trouble/engine/rng';
import game from '../games/toybox-trouble/game.config';
import { defaultSave, type ToySave } from '../games/toybox-trouble/progress/save';

/** Toybox Trouble inside the real hub host: leaving at awkward moments, old saves and shared devices. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const key = (id: string) => `kgh.progress.${id}.toybox-trouble`;
const saved = (id: string): ToySave => JSON.parse(localStorage.getItem(key(id))!).data;
const give = (id: string, data: unknown) => localStorage.setItem(key(id), JSON.stringify({ gameVersion: '1.0.0', updatedAt: 1, data }));
const open = async (id: string) => {
  const onExit = vi.fn();
  const view = render(<GameHost game={game} player={player(id)} onExit={onExit} minLoadingMs={0} />);
  await screen.findByText(new RegExp(`Hi ${id}!`), {}, { timeout: 5000 });
  return { view, onExit };
};
const close = async (view: { unmount(): void }) => {
  view.unmount();
  await act(async () => {});
};
const near = (pos: number) => {
  const m = createMatch({ mode: 'ai', difficulty: 'easy', rand: seeded(3), players: [{ name: 'ann', character: 'teddy', kind: 'human', home: true }, { name: 'Bolt', character: 'bolt', kind: 'ai' }] });
  m.order = [0, 1];
  m.players[0].pos = pos;
  return m;
};
const rollA = (v: number) =>
  vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((a: Uint32Array) => {
    a[0] = Math.floor(((v - 0.5) / 6) * 4294967296);
    return a;
  }) as typeof crypto.getRandomValues);

describe('Toybox Trouble in the hub host', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps a win, paid once, when the game is closed the moment the winning dice is rolled', async () => {
    give('ann', { ...defaultSave(), match: near(99) });
    const { view } = await open('ann');
    rollA(1);
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Roll! \(/ }));
    await close(view);
    expect(saved('ann').stats.wins).toBe(1);
    const stars = saved('ann').stars;
    expect(stars).toBeGreaterThanOrEqual(12);
    const again = await open('ann');
    await close(again.view);
    expect(saved('ann').stars).toBe(stars);
    expect(saved('ann').match).toBeNull();
  });

  it('leaving through the hub mid-turn keeps the match, and it carries on from there', async () => {
    give('ann', { ...defaultSave(), match: near(11) });
    const { view, onExit } = await open('ann');
    rollA(1);
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Roll! \(/ }));
    const pos = saved('ann').match!.players[0].pos;
    expect(pos).not.toBe(11);
    fireEvent.click(screen.getByRole('button', { name: /^pause/i }));
    fireEvent.click(await screen.findByRole('button', { name: /back to games/i }));
    expect(onExit).toHaveBeenCalled();
    await close(view);
    await open('ann');
    expect(screen.getByRole('button', { name: 'Continue match' })).toHaveTextContent(`square ${pos}`);
  });

  it('a 1.0 save keeps its stars, toys, awards, stats and settings', async () => {
    const old = { ...defaultSave(), stars: 88, characters: ['teddy', 'bolt', 'dino', 'duck'], toys: ['yo-yo'], owned: ['dice-classic', 'fx-confetti', 'hat-party'], achievements: ['first-game', 'treasure-hunter'], fresh: [], settings: { music: 0.2, sfx: 0.4, muted: true, motion: 'calm' as const } };
    old.stats = { ...old.stats, matches: 9, wins: 4, starsEarned: 120 };
    give('ann', old);
    const { view } = await open('ann');
    fireEvent.click(screen.getByRole('button', { name: /My Collection/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Pirate Duck' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play as Pirate Duck' })); // forces a save
    await close(view);
    expect(saved('ann')).toEqual({ ...old, equipped: { ...old.equipped, character: 'duck' } });
  });

  it("keeps each child's progress apart on one device", async () => {
    give('ann', { ...defaultSave(), stars: 77 });
    const first = await open('ann');
    await close(first.view);
    const ann = localStorage.getItem(key('ann'));
    const { view } = await open('ben');
    expect(screen.getByLabelText('ben has 0 stars')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /My Collection/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Dino' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play as Dino' }));
    await close(view);
    expect(saved('ben').equipped.character).toBe('dino');
    expect(localStorage.getItem(key('ann'))).toBe(ann);
  });
});
