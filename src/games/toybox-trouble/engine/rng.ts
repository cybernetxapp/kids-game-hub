/**
 * Randomness for Toybox Trouble.
 *
 * Every player (human or computer, any difficulty) rolls with the same `rollDie` and the same
 * random source. Nothing about a player changes the odds: each face is exactly 1 in 6.
 */

/** A function returning a number in [0, 1). */
export type Rand = () => number;

/** Fair random numbers from the browser's crypto generator (falls back to Math.random). */
export const fairRandom: Rand = () => {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c?.getRandomValues) {
    const buf = new Uint32Array(1);
    c.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
};

/** Small seeded generator (mulberry32) for tests and simulations. */
export function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One standard six-sided die: 1-6, each equally likely. */
export function rollDie(rand: Rand): number {
  const r = rand();
  const v = Math.floor((Number.isFinite(r) ? Math.min(Math.max(r, 0), 0.9999999) : 0) * 6) + 1;
  return v;
}

/** Whole number in [lo, hi], each equally likely. */
export function between(rand: Rand, lo: number, hi: number): number {
  return lo + Math.floor(Math.min(0.9999999, Math.max(0, rand())) * (hi - lo + 1));
}

export function pick<T>(rand: Rand, list: readonly T[]): T {
  return list[Math.floor(Math.min(0.9999999, Math.max(0, rand())) * list.length)];
}

/** Fisher-Yates shuffle (returns a new array). */
export function shuffle<T>(rand: Rand, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.min(0.9999999, Math.max(0, rand())) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
