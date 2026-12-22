import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import game from '../games/letter-safari/game.config';

/** Letter Safari inside the real hub host: leaving, pausing, sharing a phone, and old or damaged saves. */
const player = (id: string): PlayerInfo => ({ id, nickname: id, avatar: { id: 'lion', emoji: '🦁', name: 'Lion' } }) as unknown as PlayerInfo;
const key = (id: string) => `kgh.progress.${id}.letter-safari`;
const saved = (id: string) => {
  const raw = localStorage.getItem(key(id));
  return raw ? JSON.parse(raw).data : null;
};

describe('Letter Safari in the hub', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  const open = async (id: string, heading = 'Choose your explorer!') => {
    const onExit = vi.fn();
    const view = render(<GameHost game={game} player={player(id)} onExit={onExit} minLoadingMs={0} />);
    await waitFor(() => expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument(), { timeout: 8000 });
    return { view, onExit };
  };
  const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  /** Chooses an explorer and gets one step into the letter A. */
  const play = () => {
    tap('Done');
    tap(/^Play$/);
    tap(/^Sunny Savannah/);
    tap('Hiding place, letter A');
    tap('Next');
  };

  it('keeps the mission when a child leaves through the pause menu, and carries on next time', async () => {
    const { view, onExit } = await open('ann');
    play();
    tap('Pause and menu');
    fireEvent.click(await screen.findByRole('button', { name: /Back to games/ }));
    expect(onExit).toHaveBeenCalled();
    view.unmount();
    await act(async () => {});
    expect(saved('ann').active).toMatchObject({ kind: 'mission', id: 'a', step: 1 });
    await open('ann', 'Letter Safari');
    tap('Continue');
    expect(screen.getByText(/Find the big letter A/)).toBeInTheDocument();
  });

  it("keeps each child's safari apart, byte for byte", async () => {
    const first = await open('ann');
    play();
    first.view.unmount();
    await act(async () => {});
    const ann = localStorage.getItem(key('ann'));
    const second = await open('ben');
    expect(saved('ben').explorer).toBeNull();
    play();
    second.view.unmount();
    await act(async () => {});
    expect(localStorage.getItem(key('ann'))).toBe(ann);
  });

  it('writes nothing outside its own save', async () => {
    localStorage.setItem('kgh.progress.ann.hop-dash', '{"data":{"best":7}}');
    const { view } = await open('ann');
    play();
    view.unmount();
    await act(async () => {});
    expect(Object.keys(localStorage).sort()).toEqual(['kgh.progress.ann.hop-dash', key('ann')]);
    expect(localStorage.getItem('kgh.progress.ann.hop-dash')).toBe('{"data":{"best":7}}');
  });

  it('opens and plays with a damaged unfinished mission in the save, keeping everything else', async () => {
    const first = await open('ann');
    tap('Done');
    first.view.unmount();
    await act(async () => {});
    const raw = JSON.parse(localStorage.getItem(key('ann'))!);
    raw.data.discovered = ['ant', 'lion'];
    raw.data.active = { kind: 'mission', id: 'a', step: 0, results: [], steps: [{ type: 'gone', target: '?' }], startedAt: 1 };
    localStorage.setItem(key('ann'), JSON.stringify(raw));
    await open('ann', 'Letter Safari');
    tap(/^Play$/);
    expect(screen.getByRole('button', { name: /^Sunny Savannah: \d of 6/ })).toBeInTheDocument();
    expect(saved('ann').discovered).toEqual(['ant', 'lion']);
  });
});
