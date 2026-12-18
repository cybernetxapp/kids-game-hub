import { CLASSIC_MAP, FINISH, START, squareCentre, type BoardMap, type EventKind, type Ramp, type Slide } from './board';
import { BOUNCY_MAX, BOUNCY_MIN, JACK_BACK, JACK_FORWARD, JACK_FORWARD_CHANCE, ROCKET, SLIPPERY, TUMBLE } from './events';
import { shuffle, type Rand } from './rng';

/**
 * "Surprise map": a new board layout for each match, built from the same ramps, slides and
 * surprises as the classic board.
 *
 * A map is only used if it passes every rule in `checkMap`:
 * - the same pieces as the classic board (9 ramps, 9 slides, the same 15 surprises);
 * - nothing on square 1 or 100, no two things on one square;
 * - every ramp, slide and surprise lands you on a plain square, so moves never chain;
 * - tidy to look at: few crossings and no paths lying on top of each other;
 * - fair: the average number of turns to finish (worked out exactly, see `expectedTurns`) is
 *   close to the classic board's, so a match is never much longer or shorter than usual.
 *
 * Making and checking a map takes a few milliseconds: no practice games are played.
 */

export const RAMP_COUNT = 9;
export const SLIDE_COUNT = 9;
/** The surprises on every map: the classic board's set. */
export const MAP_EVENTS: readonly EventKind[] = Object.values(CLASSIC_MAP.events);

export const RAMP_MIN = 10;
export const RAMP_MAX = 22;
/** Ramps start low enough to matter and never jump straight to the last few squares. */
export const RAMP_FROM_MAX = 77;
export const RAMP_TO_MAX = 95;
export const SLIDE_MIN = 8;
/** As on the classic board, no slide drops more than 21 squares. */
export const SLIDE_MAX = 21;
export const SLIDE_FROM_MIN = 14;
export const SLIDE_FROM_MAX = 97;
export const TRAIN_MIN = 7;
export const TRAIN_MAX = 13;
/** Most crossings allowed between ramps and slides (the classic board has a few). */
export const MAX_CROSSINGS = 6;

/** How far a map's average match length may stray from the classic board's. */
export const FAIR_LOW = 0.85;
export const FAIR_HIGH = 1.15;

// ---- Where things land -------------------------------------------------------------------------

const fwd = (sq: number, n: number) => Math.min(FINISH - 1, sq + n);
const bck = (sq: number, n: number) => Math.max(START, sq - n);

/** Every square a surprise at `at` can move you to (empty when it doesn't move you). */
export function eventTargets(kind: EventKind, at: number, trains: Readonly<Record<number, number>>): number[] {
  switch (kind) {
    case 'jack':
      return [fwd(at, JACK_FORWARD), bck(at, JACK_BACK)];
    case 'rocket':
      return [fwd(at, ROCKET)];
    case 'bouncy': {
      const out: number[] = [];
      for (let n = BOUNCY_MIN; n <= BOUNCY_MAX; n++) out.push(fwd(at, n));
      return out;
    }
    case 'train':
      return [Math.min(FINISH - 1, Math.max(at, trains[at] ?? at))];
    case 'tumble':
      return [bck(at, TUMBLE)];
    case 'slippery':
      return [bck(at, SLIPPERY)];
    default:
      return [];
  }
}

// ---- Fairness ----------------------------------------------------------------------------------

/**
 * The average number of turns one player needs to reach square 100 on this map, worked out
 * exactly (an absorbing Markov chain, solved as 99 linear equations). Keys, shields and stars
 * are left out: they are the same on every map.
 */
export function expectedTurns(map: BoardMap): number {
  const ramp = new Map(map.ramps.map((r) => [r.from, r.to]));
  const slide = new Map(map.slides.map((s) => [s.from, s.to]));
  const after = (sq: number) => ramp.get(sq) ?? slide.get(sq) ?? sq;
  /** Where landing on `sq` really leaves you, as [square, chance] pairs. */
  const land = (sq: number): [number, number][] => {
    if (sq === FINISH) return [[FINISH, 1]];
    const ev = map.events[sq];
    if (!ev) return [[after(sq), 1]];
    if (ev === 'jack')
      return [
        [after(fwd(sq, JACK_FORWARD)), JACK_FORWARD_CHANCE],
        [after(bck(sq, JACK_BACK)), 1 - JACK_FORWARD_CHANCE],
      ];
    const t = eventTargets(ev, sq, map.trains);
    if (!t.length) return [[after(sq), 1]];
    return t.map((x) => [after(x), 1 / t.length]);
  };
  // Unknowns E[1..99]; E[100] = 0. Row i: E[i] - sum(P[i][j] E[j]) = 1.
  const n = FINISH - 1;
  const A = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let s = 1; s <= n; s++) {
    const row = A[s - 1];
    row[s - 1] += 1;
    row[n] = 1;
    for (let d = 1; d <= 6; d++) {
      const to = s + d;
      if (to > FINISH) {
        row[s - 1] -= 1 / 6;
        continue;
      }
      for (const [j, p] of land(to)) if (j !== FINISH) row[j - 1] -= p / 6;
    }
  }
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    const pr = A[c];
    const inv = 1 / pr[c];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] * inv;
      if (f === 0) continue;
      const rr = A[r];
      for (let k = c; k <= n; k++) rr[k] -= f * pr[k];
    }
  }
  return A[0][n] / A[0][0];
}

let classicTurns = 0;
/** Average turns to finish on the classic board (the yardstick for fairness). */
export function classicExpectedTurns(): number {
  return (classicTurns ||= expectedTurns(CLASSIC_MAP));
}

// ---- Tidy drawing ------------------------------------------------------------------------------

type Seg = [{ x: number; y: number }, { x: number; y: number }];
const seg = (a: number, b: number): Seg => [squareCentre(a), squareCentre(b)];
const cross = (o: Seg[0], a: Seg[0], b: Seg[0]) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
function ptSeg(p: Seg[0], [a, b]: Seg): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** How two paths meet: 'clear', 'cross' (a clean crossing) or 'clash' (too close to read). */
export function pathMeeting(s: Seg, t: Seg): 'clear' | 'cross' | 'clash' {
  const d1 = cross(t[0], t[1], s[0]);
  const d2 = cross(t[0], t[1], s[1]);
  const d3 = cross(s[0], s[1], t[0]);
  const d4 = cross(s[0], s[1], t[1]);
  const ends = [s[0], s[1], t[0], t[1]];
  if (d1 * d2 < 0 && d3 * d4 < 0) {
    // A crossing must be steep enough to read, and well away from every end circle.
    const ax = s[1].x - s[0].x;
    const ay = s[1].y - s[0].y;
    const bx = t[1].x - t[0].x;
    const by = t[1].y - t[0].y;
    const sin = Math.abs(ax * by - ay * bx) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
    if (sin < 0.42) return 'clash';
    const k = d1 / (d1 - d2);
    const p = { x: s[0].x + (s[1].x - s[0].x) * k, y: s[0].y + (s[1].y - s[0].y) * k };
    if (ends.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 0.75)) return 'clash';
    return 'cross';
  }
  const gap = Math.min(ptSeg(s[0], t), ptSeg(s[1], t), ptSeg(t[0], s), ptSeg(t[1], s));
  return gap < 0.55 ? 'clash' : 'clear';
}

// ---- Rules -------------------------------------------------------------------------------------

/** Everything wrong with a map (empty when it is fine to play). */
export function checkMap(map: BoardMap, opts: { fairness?: boolean } = {}): string[] {
  const bad: string[] = [];
  const { ramps, slides, events, trains } = map;
  if (ramps.length !== RAMP_COUNT) bad.push(`${ramps.length} ramps`);
  if (slides.length !== SLIDE_COUNT) bad.push(`${slides.length} slides`);
  const evs = Object.entries(events).map(([sq, k]) => [Number(sq), k] as const);
  const want = [...MAP_EVENTS].sort().join();
  if (evs.map(([, k]) => k).sort().join() !== want) bad.push('wrong set of surprises');

  const starts = [...ramps.map((r) => r.from), ...slides.map((s) => s.from), ...evs.map(([sq]) => sq)];
  const startSet = new Set(starts);
  if (startSet.size !== starts.length) bad.push('two things on one square');
  for (const sq of starts) if (!Number.isInteger(sq) || sq <= START || sq >= FINISH) bad.push(`something on square ${sq}`);

  const lands: number[] = [];
  for (const r of ramps) {
    const len = r.to - r.from;
    if (len < RAMP_MIN || len > RAMP_MAX || r.from > RAMP_FROM_MAX || r.to > RAMP_TO_MAX) bad.push(`ramp ${r.from}-${r.to}`);
    lands.push(r.to);
  }
  for (const s of slides) {
    const len = s.from - s.to;
    if (len < SLIDE_MIN || len > SLIDE_MAX || s.from < SLIDE_FROM_MIN || s.from > SLIDE_FROM_MAX || s.to <= START) bad.push(`slide ${s.from}-${s.to}`);
    lands.push(s.to);
  }
  for (const [sq, k] of evs) {
    if (k === 'train') {
      const stop = trains[sq] ?? sq;
      if (stop - sq < TRAIN_MIN || stop - sq > TRAIN_MAX || stop >= FINISH) bad.push(`train ${sq}`);
    }
    lands.push(...eventTargets(k, sq, trains));
  }
  for (const sq of lands) if (startSet.has(sq) || sq === FINISH) bad.push(`landing on ${sq} chains`);
  // Ramp and slide ends each get their own square, so their circles never sit on top of each other.
  const ends = [...ramps.map((r) => r.to), ...slides.map((s) => s.to)];
  if (new Set(ends).size !== ends.length) bad.push('two paths end on one square');

  const segs = [...ramps.map((r) => seg(r.from, r.to)), ...slides.map((s) => seg(s.from, s.to))];
  let crossings = 0;
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const m = pathMeeting(segs[i], segs[j]);
      if (m === 'clash') bad.push('paths too close');
      else if (m === 'cross') crossings++;
    }
  if (crossings > MAX_CROSSINGS) bad.push(`${crossings} crossings`);

  if (opts.fairness !== false && !bad.length) {
    const ratio = expectedTurns(map) / classicExpectedTurns();
    if (ratio < FAIR_LOW || ratio > FAIR_HIGH) bad.push(`unfair length (${ratio.toFixed(2)}x)`);
  }
  return bad;
}

// ---- Making a map ------------------------------------------------------------------------------

const RAMP_LOOKS: Ramp['look'][] = ['track', 'rainbow', 'blocks'];
const SLIDE_LOOKS: Slide['look'][] = ['slide', 'spill', 'spring'];
const int = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/** One attempt at a map; null when the pieces didn't fit. */
function attempt(rand: Rand): BoardMap | null {
  const starts = new Set<number>();
  /** Squares something lands on: they must stay plain. */
  const keepPlain = new Set<number>([FINISH]);
  const ends = new Set<number>();
  const segs: Seg[] = [];
  let crossings = 0;
  const free = (sq: number) => sq > START && sq < FINISH && !starts.has(sq) && !keepPlain.has(sq);
  const fits = (s: Seg) => {
    let c = 0;
    for (const t of segs) {
      const m = pathMeeting(s, t);
      if (m === 'clash') return -1;
      if (m === 'cross') c++;
    }
    return crossings + c > MAX_CROSSINGS ? -1 : c;
  };
  const path = (from: number, to: number) => {
    if (!free(from) || starts.has(to) || ends.has(to) || to <= START || to >= FINISH) return false;
    const s = seg(from, to);
    const c = fits(s);
    if (c < 0) return false;
    crossings += c;
    segs.push(s);
    starts.add(from);
    keepPlain.add(to);
    ends.add(to);
    return true;
  };

  // Spread each kind of piece up the board in bands, in a random order, so no part is empty.
  const band = (i: number, count: number, lo: number, hi: number): [number, number] => {
    const w = (hi - lo + 1) / count;
    return [Math.round(lo + i * w), Math.round(lo + (i + 1) * w) - 1];
  };
  const rampLooks = shuffle(rand, [...RAMP_LOOKS, ...RAMP_LOOKS, ...RAMP_LOOKS]);
  const slideLooks = shuffle(rand, [...SLIDE_LOOKS, ...SLIDE_LOOKS, ...SLIDE_LOOKS]);
  const ramps: Ramp[] = [];
  const slides: Slide[] = [];
  const jobs: (() => boolean)[] = [];
  for (let i = 0; i < RAMP_COUNT; i++)
    jobs.push(() => {
      const [lo, hi] = band(i, RAMP_COUNT, 2, RAMP_FROM_MAX);
      for (let t = 0; t < 30; t++) {
        const from = int(rand, lo, hi);
        const to = Math.min(RAMP_TO_MAX, from + int(rand, RAMP_MIN, RAMP_MAX));
        if (to - from >= RAMP_MIN && path(from, to)) {
          ramps.push({ from, to, look: rampLooks[i] });
          return true;
        }
      }
      return false;
    });
  for (let i = 0; i < SLIDE_COUNT; i++)
    jobs.push(() => {
      const [lo, hi] = band(i, SLIDE_COUNT, SLIDE_FROM_MIN, SLIDE_FROM_MAX);
      for (let t = 0; t < 30; t++) {
        const from = int(rand, lo, hi);
        const to = Math.max(2, from - int(rand, SLIDE_MIN, SLIDE_MAX));
        if (from - to >= SLIDE_MIN && path(from, to)) {
          slides.push({ from, to, look: slideLooks[i] });
          return true;
        }
      }
      return false;
    });
  // Interleave ramps and slides so neither kind always gets first pick of the squares.
  const order = shuffle(rand, jobs.map((_, i) => i));
  for (const i of order) if (!jobs[i]()) return null;

  const events: Record<number, EventKind> = {};
  const trains: Record<number, number> = {};
  const kinds = shuffle(rand, [...MAP_EVENTS]);
  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i];
    const [lo, hi] = band(i, kinds.length, 3, 97);
    let placed = false;
    for (let t = 0; t < 30 && !placed; t++) {
      const sq = int(rand, Math.max(2, lo - 1), Math.min(98, hi + 1));
      if (!free(sq)) continue;
      const route = kind === 'train' ? { [sq]: sq + int(rand, TRAIN_MIN, TRAIN_MAX) } : {};
      const targets = eventTargets(kind, sq, route);
      if (kind === 'train' && (route[sq] >= FINISH || targets[0] - sq < TRAIN_MIN)) continue;
      if (targets.some((x) => starts.has(x) || x === sq || x >= FINISH)) continue;
      starts.add(sq);
      targets.forEach((x) => keepPlain.add(x));
      events[sq] = kind;
      Object.assign(trains, route);
      placed = true;
    }
    if (!placed) return null;
  }
  ramps.sort((a, b) => a.from - b.from);
  slides.sort((a, b) => a.from - b.from);
  return { kind: 'surprise', ramps, slides, events, trains };
}

/**
 * A fresh, fair map. Tries until one passes every rule (usually within a handful of tries, a few
 * milliseconds in all); in the very unlikely case none does, the classic board is used.
 */
export function generateMap(rand: Rand, maxTries = 400): BoardMap {
  for (let i = 0; i < maxTries; i++) {
    const m = attempt(rand);
    if (m && !checkMap(m).length) return m;
  }
  return CLASSIC_MAP;
}

/** Checks a saved map before it is used again (anything odd: play the classic board instead). */
export function isValidMap(raw: unknown): raw is BoardMap {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as Partial<BoardMap>;
  if (m.kind !== 'surprise' || !Array.isArray(m.ramps) || !Array.isArray(m.slides) || !m.events || typeof m.events !== 'object' || !m.trains || typeof m.trains !== 'object') return false;
  const okPath = (p: unknown, looks: readonly string[]) => {
    const q = p as { from?: unknown; to?: unknown; look?: unknown };
    return !!q && Number.isInteger(q.from) && Number.isInteger(q.to) && looks.includes(q.look as string);
  };
  if (!m.ramps.every((r) => okPath(r, RAMP_LOOKS)) || !m.slides.every((s) => okPath(s, SLIDE_LOOKS))) return false;
  if (Object.entries(m.trains).some(([k, v]) => !Number.isInteger(Number(k)) || !Number.isInteger(v))) return false;
  if (Object.keys(m.events).some((k) => !Number.isInteger(Number(k)))) return false;
  return checkMap(m as BoardMap, { fairness: false }).length === 0;
}
