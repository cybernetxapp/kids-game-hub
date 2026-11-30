/** Small, allocation-free geometry helpers. Boxes use world coordinates with y up. */

export interface Box {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export function boxesOverlap(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.bottom < b.top && a.top > b.bottom;
}

export function circleHitsBox(cx: number, cy: number, r: number, b: Box): boolean {
  const nx = Math.max(b.left, Math.min(cx, b.right));
  const ny = Math.max(b.bottom, Math.min(cy, b.top));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

/** Index of the first item whose `x` is >= `x` in an array sorted by x. */
export function lowerBound<T extends { x: number }>(items: readonly T[], x: number): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid].x < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Vertical offset of a bobbing object at a given beat. */
export function bob(beat: number, amp: number, period: number, phase: number): number {
  return amp * Math.sin(((beat / period + phase) % 1) * Math.PI * 2);
}
