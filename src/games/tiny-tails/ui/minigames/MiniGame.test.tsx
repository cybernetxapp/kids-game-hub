import { act, fireEvent, render, screen } from '@testing-library/react';
import { MiniGame } from './MiniGame';
import type { GameId } from './games';

const pet = { species: 'pip', stage: 'child' as const, form: null, look: { palette: 0, pattern: 'none' as const, eyes: 'round' as const }, wear: {} };
/** Lets time pass in small steps, so React can react in between as it does in a browser. */
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 50) act(() => void vi.advanceTimersByTime(50));
};

function open(id: GameId) {
  const onFinish = vi.fn(() => 7);
  const ui = (paused: boolean) => <MiniGame id={id} pet={pet} petName="Bean" calm={false} paused={paused} sfx={() => {}} cheer={() => {}} onFinish={onFinish} onQuit={() => {}} />;
  const view = render(ui(false));
  fireEvent.click(screen.getByRole('button', { name: /Let's play/ }));
  return { onFinish, pause: (p: boolean) => view.rerender(ui(p)) };
}

describe('mini-games', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('Remember the Pattern waits while the game is paused instead of playing on unseen', () => {
    const { pause } = open('pattern');
    wait(300);
    pause(true);
    wait(60_000);
    expect(screen.getByText(/Watch carefully/)).toBeInTheDocument();
    pause(false);
    wait(2500);
    expect(screen.getByText(/Your turn/)).toBeInTheDocument();
  });

  it('Find the Treat waits while paused, and pays once at the end', () => {
    const { pause, onFinish } = open('treat');
    pause(true);
    wait(60_000);
    expect(screen.getByText(/Watch the treat/)).toBeInTheDocument();
    pause(false);
    for (let r = 0; r < 3; r++) {
      wait(6000);
      fireEvent.click(screen.getByRole('button', { name: 'Bowl 1' }));
      wait(1700);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/loved playing with you/)).toBeInTheDocument();
  });

  it('Remember the Pattern can be finished by copying it', () => {
    const { onFinish } = open('pattern');
    for (const len of [2, 3, 4, 5]) {
      const seq: string[] = [];
      let lit = '';
      for (let i = 0; i < (700 * len + 700) / 50; i++) {
        wait(50);
        const now = document.querySelector('.tt-pad.is-lit')?.getAttribute('aria-label') ?? '';
        if (now && now !== lit) seq.push(now);
        lit = now;
      }
      expect(seq).toHaveLength(len);
      for (const name of seq) fireEvent.click(screen.getByRole('button', { name }));
      wait(1100);
    }
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(4, 4);
  });
});
