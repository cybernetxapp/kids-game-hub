/**
 * Smooth movement between the fixed 1/60 s steps. Screens don't refresh exactly when a step
 * happens (and many phones refresh 90 or 120 times a second), so things are drawn part-way
 * between where they were before the last step and where they are now. The game itself never
 * sees these in-between positions.
 */

interface Spot {
  x: number;
  y: number;
  z: number;
}

/** Further than this in one step is a jump to a new place, not movement. */
const JUMP = 1.2;

export class Smooth {
  private before = new WeakMap<object, Spot>();

  /** Call before each step. */
  remember(things: readonly Spot[]) {
    for (const o of things) {
      const p = this.before.get(o);
      if (p) {
        p.x = o.x;
        p.y = o.y;
        p.z = o.z;
      } else this.before.set(o, { x: o.x, y: o.y, z: o.z });
    }
  }

  /** Where to draw something, `k` (0..1) of the way through the last step. */
  at(o: Spot, k: number): Spot {
    const p = this.before.get(o);
    if (!p || Math.abs(o.x - p.x) > JUMP || Math.abs(o.y - p.y) > JUMP) return { x: o.x, y: o.y, z: o.z };
    return { x: p.x + (o.x - p.x) * k, y: p.y + (o.y - p.y) * k, z: p.z + (o.z - p.z) * k };
  }

  /** Runs `draw` with everything at its in-between place, then puts it all back. */
  draw(things: readonly Spot[], k: number, draw: () => void) {
    const real = things.map((o) => ({ o, x: o.x, y: o.y, z: o.z, p: this.at(o, k) }));
    for (const { o, p } of real) {
      o.x = p.x;
      o.y = p.y;
      o.z = p.z;
    }
    try {
      draw();
    } finally {
      for (const { o, x, y, z } of real) {
        o.x = x;
        o.y = y;
        o.z = z;
      }
    }
  }
}

/** A game loop error that keeps coming back: this many frames in a row and we stop. */
export const MAX_BAD_FRAMES = 30;

/** Browser shortcuts (Ctrl+R, Cmd+D...) are never game keys. */
export const isShortcut = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey;

/** After the pause menu closes, its button has the keyboard focus again: Space must attack, not pause. */
export function dropButtonFocus() {
  const el = document.activeElement;
  if (el instanceof HTMLButtonElement) el.blur();
}
