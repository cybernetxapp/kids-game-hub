import { useCallback, useEffect, useRef } from 'react';

const TICK = 50;

/**
 * `later(fn, ms)` for mini-games: like setTimeout, but the wait stops while the game is paused, so
 * a pattern or a shuffle never plays on behind the pause menu. Everything is dropped on unmount.
 */
export function useLater(paused: boolean): (fn: () => void, ms: number) => void {
  const queue = useRef<{ left: number; fn: () => void }[]>([]);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      if (!queue.current.length) return;
      for (const q of queue.current) q.left -= TICK;
      const due = queue.current.filter((q) => q.left <= 0);
      queue.current = queue.current.filter((q) => q.left > 0);
      for (const q of due) q.fn();
    }, TICK);
    return () => clearInterval(timer);
  }, [paused]);
  useEffect(() => () => void (queue.current = []), []);
  return useCallback((fn, ms) => void queue.current.push({ left: ms, fn }), []);
}
