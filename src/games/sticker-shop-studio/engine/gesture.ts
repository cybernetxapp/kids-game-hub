import { MAX_SIZE, MIN_SIZE, type Placed, type Scene } from './scene';

/** Finger maths, kept away from the DOM so it can be tested. All points are in scene units. */
export interface Point {
  x: number;
  y: number;
}
type Spot = Pick<Placed, 'x' | 'y' | 'k' | 'r'>;

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const angle = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const clampSize = (k: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, k));

/** Settles on upright when it is nearly there, because "almost straight" looks like a mistake. */
export function snapTurn(r: number): number {
  const near = Math.round(r / 90) * 90;
  return Math.abs(r - near) < 5 ? near + 0 : r;
}

export const drag = (from: Spot, a: Point, b: Point): Spot => ({ ...from, x: from.x + b.x - a.x, y: from.y + b.y - a.y });

/** Two fingers: spread to resize, twist to turn, move to carry. */
export function pinch(from: Spot, a0: Point, b0: Point, a1: Point, b1: Point): Spot {
  const k = clampSize(from.k * (dist(a1, b1) / Math.max(1, dist(a0, b0))));
  const turn = angle(a1, b1) - angle(a0, b0);
  const s = k / from.k;
  const rad = (turn * Math.PI) / 180;
  const dx = from.x - (a0.x + b0.x) / 2;
  const dy = from.y - (a0.y + b0.y) / 2;
  return {
    k,
    r: snapTurn(from.r + turn),
    x: (a1.x + b1.x) / 2 + (dx * Math.cos(rad) - dy * Math.sin(rad)) * s,
    y: (a1.y + b1.y) / 2 + (dx * Math.sin(rad) + dy * Math.cos(rad)) * s,
  };
}

/** One finger on the corner handle: resizes and turns around the middle. */
export function handle(from: Spot, a: Point, b: Point): Spot {
  const c = { x: from.x, y: from.y };
  return { ...from, k: clampSize(from.k * (dist(c, b) / Math.max(8, dist(c, a)))), r: snapTurn(from.r + angle(c, b) - angle(c, a)) };
}

// ---- Which sticker is under the finger? ----------------------------------------------------------

type Poly = readonly (readonly [number, number])[];
export type PolysOf = (id: string, flip: boolean) => readonly Poly[];

function inside(poly: Poly, x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
function edgeDistance(poly: Poly, x: number, y: number): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const dx = poly[i][0] - ax;
    const dy = poly[i][1] - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

/** How far a point is from a sticker's cut-out shape, in scene units (0 = on it). */
export function distanceTo(s: Placed, at: Point, polysOf: PolysOf): number {
  const a = (-s.r * Math.PI) / 180;
  const dx = at.x - s.x;
  const dy = at.y - s.y;
  const x = (dx * Math.cos(a) - dy * Math.sin(a)) / s.k;
  const y = (dx * Math.sin(a) + dy * Math.cos(a)) / s.k;
  let best = Infinity;
  for (const poly of polysOf(s.id, s.f)) {
    if (inside(poly, x, y)) return 0;
    best = Math.min(best, edgeDistance(poly, x, y));
  }
  return best * s.k;
}

/**
 * The sticker at a point. It follows the picture's real outline, so a big sticker's empty corners never
 * get in the way of a little one behind them. Small fingers may miss by up to `slop`.
 */
export function hitTest(scene: Scene, at: Point, polysOf: PolysOf, slop = 0): Placed | null {
  let near: Placed | null = null;
  let best = slop;
  for (let i = scene.length - 1; i >= 0; i--) {
    const d = distanceTo(scene[i], at, polysOf);
    if (d === 0) return scene[i];
    if (d < best) {
      best = d;
      near = scene[i];
    }
  }
  return near;
}

// ---- Looking closer ------------------------------------------------------------------------------

/** Zoom and pan of the whole shop. (x, y) is the shift in screen pixels at zoom z. */
export interface Look {
  z: number;
  x: number;
  y: number;
}
export const MAX_ZOOM = 3;

/** Keeps the shop filling the stage: no zooming out past "all of it", no panning it off the edge. */
export function clampLook(l: Look, w: number, h: number): Look {
  const z = Math.min(MAX_ZOOM, Math.max(1, l.z));
  const mx = (w * (z - 1)) / 2;
  const my = (h * (z - 1)) / 2;
  return { z, x: Math.min(mx, Math.max(-mx, l.x)) + 0, y: Math.min(my, Math.max(-my, l.y)) + 0 };
}
/** Zooms by `by` around a point given relative to the stage's middle, in pixels. */
export const zoomAt = (l: Look, by: number, p: Point): Look => {
  const z = Math.min(MAX_ZOOM, Math.max(1, l.z * by));
  const s = z / l.z;
  return { z, x: p.x - (p.x - l.x) * s, y: p.y - (p.y - l.y) * s };
};
