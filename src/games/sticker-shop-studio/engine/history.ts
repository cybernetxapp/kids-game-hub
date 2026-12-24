import type { Scene } from './scene';

/** Undo and redo: whole scenes, which share their unchanged stickers. */
export interface History {
  past: readonly Scene[];
  now: Scene;
  future: readonly Scene[];
}
export const UNDO_LIMIT = 100;

export const start = (now: Scene): History => ({ past: [], now, future: [] });
export const commit = (h: History, next: Scene): History => (next === h.now ? h : { past: [...h.past, h.now].slice(-UNDO_LIMIT), now: next, future: [] });
export const undo = (h: History): History => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h);
export const redo = (h: History): History => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h);
