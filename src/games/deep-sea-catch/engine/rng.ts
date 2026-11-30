/** Small, fast seeded random numbers so the ocean is the same each time a band is revisited. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mixes two integers into a well-spread 32-bit seed. */
export function hash2(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x9e3779b9, 0x165667b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

export function weightedPick<T>(rng: () => number, list: readonly T[], weight: (item: T) => number): T | undefined {
  let total = 0;
  for (const item of list) total += Math.max(0, weight(item));
  if (total <= 0) return list[0];
  let r = rng() * total;
  for (const item of list) {
    r -= Math.max(0, weight(item));
    if (r <= 0) return item;
  }
  return list[list.length - 1];
}
