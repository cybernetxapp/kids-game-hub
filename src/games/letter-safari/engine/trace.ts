import type { TraceSeg, TraceStroke } from '../data/letters';

/**
 * Letter tracing.
 *
 * Strokes from letters.ts are sampled into points a few units apart. While the child drags,
 * the tracker moves along the current stroke whenever the finger is close to the next part of
 * the path. Nothing is ever undone: wandering off simply pauses progress, and lifting the finger
 * keeps what has been traced, so imperfect handwriting is never punished. A finger that lands in
 * the wrong place can slide to where the line carries on; it does not have to be lifted first.
 */

export interface Pt {
  x: number;
  y: number;
}

export interface SampledStroke {
  points: Pt[];
  /** A tap target (the dot on i and j) rather than a line. */
  dot: boolean;
}

const STEP = 3;

function sampleSeg(seg: TraceSeg): Pt[] {
  if (seg[0] === 'D') return [{ x: seg[1], y: seg[2] }];
  if (seg[0] === 'L') {
    const [, x1, y1, x2, y2] = seg;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / STEP));
    return Array.from({ length: n + 1 }, (_, i) => ({ x: x1 + ((x2 - x1) * i) / n, y: y1 + ((y2 - y1) * i) / n }));
  }
  const [, cx, cy, r, a0, a1] = seg;
  const len = (Math.abs(a1 - a0) * Math.PI * r) / 180;
  const n = Math.max(2, Math.round(len / STEP));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

export function sampleStroke(stroke: TraceStroke): SampledStroke {
  if (stroke.length === 1 && stroke[0][0] === 'D') return { points: sampleSeg(stroke[0]), dot: true };
  const points: Pt[] = [];
  for (const seg of stroke) {
    for (const p of sampleSeg(seg)) {
      const last = points[points.length - 1];
      if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.5) points.push(p);
    }
  }
  return { points, dot: false };
}

/** SVG path for a sampled stroke. */
export function strokePath(s: SampledStroke): string {
  return s.points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

/** Arrow markers along a stroke: position and angle (degrees) every ~35 units. */
export function strokeArrows(s: SampledStroke): { x: number; y: number; angle: number }[] {
  if (s.dot || s.points.length < 4) return [];
  const out: { x: number; y: number; angle: number }[] = [];
  let travelled = 0;
  let next = 22;
  for (let i = 1; i < s.points.length; i++) {
    const a = s.points[i - 1];
    const b = s.points[i];
    travelled += Math.hypot(b.x - a.x, b.y - a.y);
    if (travelled >= next) {
      out.push({ x: b.x, y: b.y, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI });
      next += 35;
    }
  }
  return out;
}

export interface TraceTolerance {
  /** How close the finger must be to the path (letter units; the letter box is 100 wide). */
  near: number;
  /** How far ahead along the path the finger may jump (points). Lets quick fingers skip a little. */
  lookAhead: number;
  /** Fraction of a stroke that counts as finished. */
  complete: number;
}

export const TOLERANCE: Record<'beginner' | 'standard' | 'challenge', TraceTolerance> = {
  beginner: { near: 22, lookAhead: 10, complete: 0.85 },
  standard: { near: 18, lookAhead: 8, complete: 0.88 },
  challenge: { near: 15, lookAhead: 6, complete: 0.9 },
};

export class TraceTracker {
  readonly strokes: SampledStroke[];
  /** Current stroke index. */
  stroke = 0;
  /** Points reached on the current stroke. */
  reached = 0;
  private tol: TraceTolerance;
  /** A finger is on the pad. */
  private pressed = false;
  /** ...and it has reached the line. */
  private active = false;
  /** Where the finger was last seen. */
  private last: Pt | null = null;

  constructor(strokes: TraceStroke[], tol: TraceTolerance) {
    this.strokes = strokes.map(sampleStroke);
    this.tol = tol;
  }

  get done(): boolean {
    return this.stroke >= this.strokes.length;
  }

  get current(): SampledStroke | null {
    return this.strokes[this.stroke] ?? null;
  }

  get tracing(): boolean {
    return this.active;
  }

  /** Overall progress 0..1 across all strokes. */
  get progress(): number {
    if (this.done) return 1;
    const per = 1 / this.strokes.length;
    const cur = this.current!;
    return this.stroke * per + per * (cur.dot ? 0 : this.reached / Math.max(1, cur.points.length - 1));
  }

  /** Where the child should put their finger next. */
  get nextPoint(): Pt | null {
    const cur = this.current;
    if (!cur) return null;
    return cur.points[Math.min(this.reached, cur.points.length - 1)];
  }

  /** Finger down. Returns true if it starts tracing (near where the stroke continues). */
  down(p: Pt): boolean {
    const cur = this.current;
    if (!cur) return false;
    this.pressed = true;
    this.last = p;
    const target = cur.points[Math.min(this.reached, cur.points.length - 1)];
    if (cur.dot) {
      if (dist(p, target) <= this.tol.near * 1.2) this.advanceStroke();
      return false;
    }
    // Resume from where they got to (or start at the green dot). Be generous.
    this.active = dist(p, target) <= this.tol.near * 1.4 || this.closestAhead(p) !== null;
    if (this.active) this.step(p);
    return this.active;
  }

  /**
   * Finger moved. Returns true if the trace progressed. A quick finger (or a slow phone) reports only
   * a few places along the way, so the straight line between them is followed too.
   */
  move(p: Pt): boolean {
    const from = this.last ?? p;
    this.last = p;
    const stroke = this.stroke;
    const n = Math.max(1, Math.ceil(dist(from, p) / STEP));
    let moved = false;
    for (let i = 1; i <= n && this.stroke === stroke; i++) {
      if (this.step({ x: from.x + ((p.x - from.x) * i) / n, y: from.y + ((p.y - from.y) * i) / n })) moved = true;
    }
    return moved;
  }

  private step(p: Pt): boolean {
    const cur = this.current;
    if (!cur || !this.pressed || cur.dot) return false;
    if (!this.active) {
      if (dist(p, this.nextPoint!) > this.tol.near) return false;
      this.active = true;
    }
    const idx = this.closestAhead(p);
    if (idx === null || idx < this.reached) return false;
    this.reached = idx;
    if (this.reached >= (cur.points.length - 1) * this.tol.complete) this.advanceStroke();
    return true;
  }

  up() {
    this.pressed = false;
    this.last = null;
    this.active = false;
  }

  private closestAhead(p: Pt): number | null {
    const cur = this.current!;
    let best: number | null = null;
    let bestD = this.tol.near;
    const end = Math.min(cur.points.length - 1, this.reached + this.tol.lookAhead);
    for (let i = this.reached; i <= end; i++) {
      const d = dist(p, cur.points[i]);
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    }
    // Prefer the furthest point that is still close, so steady fingers move smoothly.
    if (best !== null) {
      for (let i = end; i > best; i--) if (dist(p, cur.points[i]) <= this.tol.near * 0.75) return i;
    }
    return best;
  }

  private advanceStroke() {
    this.stroke += 1;
    this.reached = 0;
    this.active = false;
  }
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
