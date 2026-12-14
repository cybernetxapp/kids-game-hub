import { act, fireEvent, render, screen } from '@testing-library/react';
import { ButterflyCatch, FireflyCount, makeRound } from './GardenGames';
import type { GameProps } from './MiniGame';

const pet = { species: 'flap', stage: 'child' as const, form: null, look: { palette: 0, pattern: 'none' as const, eyes: 'round' as const }, wear: {} };
const props = (onScore: GameProps['onScore'], calm = false): GameProps => ({ pet, calm, paused: false, sfx: () => {}, cheer: () => {}, onScore });

describe('garden games', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('firefly rounds always offer the right answer, once, among three choices', () => {
    for (let n = 0; n < 5; n++) for (let i = 0; i < 200; i++) {
      const r = makeRound(n);
      expect(r.count).toBeGreaterThanOrEqual(2);
      expect(r.count).toBeLessThanOrEqual(9);
      expect(r.spots).toHaveLength(r.count);
      expect(new Set(r.options).size).toBe(3);
      expect(r.options).toContain(r.count);
    }
  });

  it('Firefly Count: a wrong answer counts together, then lets the child try again', () => {
    const onScore = vi.fn();
    render(<FireflyCount {...props(onScore)} />);
    for (let n = 0; n < 5; n++) {
      const count = Number(screen.getByRole('img', { name: /fireflies/ }).getAttribute('aria-label')!.split(' ')[0]);
      if (n === 0) {
        fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent !== String(count))!);
        expect(screen.getByText(/count together/)).toBeInTheDocument();
        act(() => void vi.advanceTimersByTime(10_000));
      }
      fireEvent.click(screen.getByRole('button', { name: String(count) }));
      expect(screen.getByText(`Yes, ${count}!`)).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(1500));
    }
    expect(onScore).toHaveBeenCalledExactlyOnceWith(4, 5);
  });

  it.each([false, true])('Butterfly Catch: counts catches and always ends (calm: %s)', (calm) => {
    const onScore = vi.fn();
    render(<ButterflyCatch {...props(onScore, calm)} />);
    act(() => void vi.advanceTimersByTime(2000));
    const fly = screen.getAllByRole('button', { name: 'Butterfly' })[0];
    fireEvent.pointerDown(fly);
    fireEvent.click(fly); // one tap sends both events, but is one catch
    act(() => void vi.advanceTimersByTime(60_000));
    expect(onScore).toHaveBeenCalledExactlyOnceWith(1, 10);
  });
});
