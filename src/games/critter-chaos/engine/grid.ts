import { vanished } from './tricks';
import type { Enemy } from './types';

/** A reusable query result: read `items[0 .. n-1]`. */
export interface Hits {
  items: Enemy[];
  n: number;
}

const CELL = 64;
const COLS = 40;
const ROWS = 32;
/** Largest radius of anything stored in the grid (bosses are checked separately). */
export const GRID_MAX_R = 48;

/**
 * Uniform grid around the player, rebuilt every step, so "who is near here?" only looks at a few
 * creatures instead of all of them. Creatures outside the window are clamped into the edge cells.
 */
export class Grid {
  private head = new Int32Array(COLS * ROWS).fill(-1);
  private next: Int32Array;
  private ox = 0;
  private oy = 0;
  private list: Enemy[] = [];
  private big: Enemy[] = [];
  private bufs: Hits[] = Array.from({ length: 8 }, () => ({ items: [], n: 0 }));
  private bi = 0;

  constructor(max: number) {
    this.next = new Int32Array(max + 8);
  }

  rebuild(list: Enemy[], count: number, cx: number, cy: number): void {
    this.head.fill(-1);
    this.list = list;
    this.big.length = 0;
    this.ox = cx - (COLS * CELL) / 2;
    this.oy = cy - (ROWS * CELL) / 2;
    for (let i = 0; i < count; i++) {
      const e = list[i];
      if (!e.alive || vanished(e)) continue;
      if (e.boss) {
        this.big.push(e);
        continue;
      }
      const c = this.col(e.x) + this.row(e.y) * COLS;
      this.next[i] = this.head[c];
      this.head[c] = i;
    }
  }

  private col(x: number) {
    const c = Math.floor((x - this.ox) / CELL);
    return c < 0 ? 0 : c >= COLS ? COLS - 1 : c;
  }
  private row(y: number) {
    const r = Math.floor((y - this.oy) / CELL);
    return r < 0 ? 0 : r >= ROWS ? ROWS - 1 : r;
  }

  /**
   * Every living creature touching the circle. Results come from a small ring of buffers, so a
   * few nested queries are safe; copy the list if you need to keep it longer.
   */
  query(x: number, y: number, r: number): Hits {
    this.bi = (this.bi + 1) & 7;
    const out = this.bufs[this.bi];
    out.n = 0;
    const R = r + GRID_MAX_R;
    const c0 = this.col(x - R);
    const c1 = this.col(x + R);
    const r0 = this.row(y - R);
    const r1 = this.row(y + R);
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        for (let i = this.head[gx + gy * COLS]; i !== -1; i = this.next[i]) {
          const e = this.list[i];
          if (!e.alive) continue;
          const dx = e.x - x;
          const dy = e.y - y;
          const rr = r + e.r;
          if (dx * dx + dy * dy < rr * rr) out.items[out.n++] = e;
        }
      }
    }
    for (const e of this.big) {
      if (!e.alive) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const rr = r + e.r;
      if (dx * dx + dy * dy < rr * rr) out.items[out.n++] = e;
    }
    return out;
  }
}
