import { LETTERS, wordWidth } from './letters';

/**
 * The illustration kit. Every picture in the game (rooms, stickers, icons, logo) is drawn with this
 * one pen, which is what keeps them looking like a single printed sticker book:
 *
 * - warm brown outlines that wobble very slightly, as if inked by hand
 * - pastel fills with a soft shade along the lower right
 * - one isometric projection (30 degrees) for everything with depth
 * - a die-cut white edge, a paper shadow and a faint print grain on every sticker
 *
 * Paths use absolute M, L, Q, C and Z only, so they can be bent, projected and hit-tested.
 */

export const INK = '#74493A';
export const P = {
  white: '#FFFDF8', cream: '#FFF4DD', butter: '#FFE7A3', honey: '#F9C96A', peach: '#FFD3B8', apricot: '#FFB88C',
  pink: '#FFCFDB', straw: '#FFA9BE', rose: '#F5839C', red: '#EE7F78', mint: '#C6EBD8', aqua: '#9FDCCB', sage: '#B4D6A8',
  leaf: '#8FC58A', sky: '#C9E7F6', blue: '#96C9EA', lav: '#DFD0F5', grape: '#BC9FE2', beige: '#F3E0C5', wood: '#EDC696',
  caramel: '#DFAE79', bun: '#F0B96F', choc: '#AD7757', cocoa: '#8E5C45', grey: '#DEDCE4', steel: '#BFC6D2',
} as const;

export type M6 = readonly [number, number, number, number, number, number];
export interface Seg { c: 'M' | 'L' | 'Q' | 'C' | 'Z'; p: number[] }
export type Pt = readonly [number, number];
export interface Opts {
  /** Outline thickness (0 = none). */
  line?: number;
  ink?: string;
  /** Soft shade down the lower right. On by default for outlined shapes. */
  sh?: boolean;
  /** Counts towards the sticker's cut-out shape. On by default for outlined shapes. */
  cut?: boolean;
  op?: number;
}
export interface Faces { t: string; l: string; r: string }

export const C30 = Math.cos(Math.PI / 6);
/** Isometric projection: x runs down-right, y runs down-left, z runs up. */
export const iso = (x: number, y: number, z = 0): Pt => [(x - y) * C30, (x + y) / 2 - z];

const ID: M6 = [1, 0, 0, 1, 0, 0];
const mul = (a: M6, b: M6): M6 => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const dark = (c: string, t = 0.2) => mix(c, '#B4635A', t);
export const light = (c: string, t = 0.45) => mix(c, '#FFFEFA', t);
export const faces = (c: string): Faces => ({ t: light(c, 0.5), l: c, r: dark(c, 0.14) });

const PARTS: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6 };
export function parse(d: string): Seg[] {
  const out: Seg[] = [];
  let cmd = '';
  let nums: number[] = [];
  for (const tok of d.match(/-?\d*\.?\d+(?:e-?\d+)?|[A-Za-z]/g) ?? []) {
    if (/^[A-Za-z]/.test(tok)) {
      if (tok !== 'Z' && !PARTS[tok]) throw new Error(`Unsupported path command ${tok}`);
      if (nums.length) throw new Error(`Uneven path: ${d}`);
      cmd = tok;
      if (tok === 'Z') out.push({ c: 'Z', p: [] });
      continue;
    }
    nums.push(Number(tok));
    if (nums.length === PARTS[cmd]) {
      out.push({ c: cmd as Seg['c'], p: nums });
      nums = [];
      if (cmd === 'M') cmd = 'L';
    }
  }
  if (nums.length) throw new Error(`Uneven path: ${d}`);
  return out;
}

const n1 = (v: number) => String(Math.round(v * 10) / 10);
const str = (segs: Seg[]) => segs.map((s) => s.c + s.p.map(n1).join(' ')).join('');

/** Flattens a path into polygons, for bounds and for finding which sticker a finger is on. */
export function flatten(segs: Seg[]): Pt[][] {
  const polys: Pt[][] = [];
  let cur: Pt[] = [];
  let at: Pt = [0, 0];
  for (const { c, p } of segs) {
    if (c === 'M') {
      if (cur.length > 1) polys.push(cur);
      cur = [(at = [p[0], p[1]])];
    } else if (c === 'L') cur.push((at = [p[0], p[1]]));
    else if (c !== 'Z') {
      const a = at;
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        const u = 1 - t;
        cur.push(
          c === 'Q'
            ? [u * u * a[0] + 2 * u * t * p[0] + t * t * p[2], u * u * a[1] + 2 * u * t * p[1] + t * t * p[3]]
            : [
                u * u * u * a[0] + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t * t * t * p[4],
                u * u * u * a[1] + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t * t * t * p[5],
              ],
        );
      }
      at = [p[p.length - 2], p[p.length - 1]];
    }
  }
  if (cur.length > 1) polys.push(cur);
  return polys;
}

const K = 0.5523;
export const ellipsePath = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}C${x - rx} ${y - ry * K} ${x - rx * K} ${y - ry} ${x} ${y - ry}C${x + rx * K} ${y - ry} ${x + rx} ${y - ry * K} ${x + rx} ${y}C${x + rx} ${y + ry * K} ${x + rx * K} ${y + ry} ${x} ${y + ry}C${x - rx * K} ${y + ry} ${x - rx} ${y + ry * K} ${x - rx} ${y}Z`;

/** Polygon with softly rounded corners. */
export function polyPath(pts: readonly Pt[], r = 3): string {
  const n = pts.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n];
    const b = pts[i];
    const c = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const ra = Math.min(r, la / 2) / la;
    const rc = Math.min(r, lc / 2) / lc;
    d += `${i ? 'L' : 'M'}${b[0] + (a[0] - b[0]) * ra} ${b[1] + (a[1] - b[1]) * ra}Q${b[0]} ${b[1]} ${b[0] + (c[0] - b[0]) * rc} ${b[1] + (c[1] - b[1]) * rc}`;
  }
  return `${d}Z`;
}
export const rectPath = (x: number, y: number, w: number, h: number, r = 5) => polyPath([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);

export function starPath(x: number, y: number, r: number, inner = 0.55, points = 5): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const k = i % 2 ? r * inner : r;
    pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
  }
  return polyPath(pts, r * 0.22);
}
export const heartPath = (x: number, y: number, s: number) =>
  `M${x} ${y + s}C${x - s * 1.7} ${y - s * 0.1} ${x - s * 0.9} ${y - s * 1.25} ${x} ${y - s * 0.4}C${x + s * 0.9} ${y - s * 1.25} ${x + s * 1.7} ${y - s * 0.1} ${x} ${y + s}Z`;

export class Pen {
  readonly out: string[] = [];
  /** Outlined shapes, which together make the sticker's cut-out. */
  readonly shape: Seg[] = [];
  /** Loose lines, which only stretch the picture's edges. */
  readonly loose: Seg[] = [];
  private clipped = 0;
  private m: M6 = ID;
  private ls = 1;
  private n = 0;

  constructor(
    readonly id: string,
    /** The finished picture will be mirrored, so lettering is mirrored back. */
    readonly flip = false,
    private readonly wobble = 0.8,
  ) {}

  // ---- Placing -----------------------------------------------------------------------------

  /** Draw inside a transform. */
  within(m: M6, fn: () => void, lineScale = 1): this {
    const { m: was, ls } = this;
    this.m = mul(was, m);
    this.ls = ls * lineScale;
    fn();
    this.m = was;
    this.ls = ls;
    return this;
  }
  /** Draw at (x, y), scaled and turned. */
  at(x: number, y: number, s: number, fn: () => void, deg = 0, sy = Math.abs(s)): this {
    const a = (deg * Math.PI) / 180;
    return this.within([Math.cos(a) * s, Math.sin(a) * s, -Math.sin(a) * sy, Math.cos(a) * sy, x, y], fn, Math.min(1, Math.max(0.6, Math.sqrt(sy))));
  }
  /** On a surface facing down-left (a box's left side, or the room's right wall). u runs right, v runs down. */
  onL(x: number, y: number, z: number, fn: () => void) {
    return this.within([C30, 0.5, 0, 1, ...iso(x, y, z)], fn);
  }
  /** On a surface facing down-right (a box's right side, or the room's left wall). u runs right, v runs down. */
  onR(x: number, y: number, z: number, fn: () => void) {
    return this.within([C30, -0.5, 0, 1, ...iso(x, y, z)], fn);
  }
  /** Lying flat. u runs along x, v along y. */
  onT(x: number, y: number, z: number, fn: () => void) {
    return this.within([C30, 0.5, -C30, 0.5, ...iso(x, y, z)], fn);
  }

  // ---- Inking ------------------------------------------------------------------------------

  private ink(d: string): Seg[] {
    const { m, wobble: w } = this;
    const bend = (x: number, y: number): Pt => {
      const X = m[0] * x + m[2] * y + m[4];
      const Y = m[1] * x + m[3] * y + m[5];
      return w ? [X + w * Math.sin(Y * 0.061 + X * 0.023 + 1.3), Y + w * Math.sin(X * 0.057 - Y * 0.019)] : [X, Y];
    };
    const out: Seg[] = [];
    let from: Pt = [0, 0];
    for (const { c, p } of parse(d)) {
      const q: number[] = [];
      for (let i = 0; i < p.length; i += 2) q.push(...bend(p[i], p[i + 1]));
      const to: Pt = c === 'Z' ? from : [q[q.length - 2], q[q.length - 1]];
      const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (c === 'L' && w && len > 20) {
        // Straight lines bow a hair, and shared edges bow the same way from either side.
        const flipDir = from[0] > to[0] || (from[0] === to[0] && from[1] > to[1]) ? -1 : 1;
        const sign = Math.sin((from[0] + to[0]) * 1.7 + (from[1] + to[1]) * 2.3) * flipDir;
        const k = (Math.min(1.5, len * 0.014) * sign * 2) / len;
        out.push({ c: 'Q', p: [(from[0] + to[0]) / 2 - (to[1] - from[1]) * k, (from[1] + to[1]) / 2 + (to[0] - from[0]) * k, to[0], to[1]] });
      } else out.push({ c, p: q });
      from = to;
    }
    return out;
  }

  /** A filled shape. */
  p(d: string, fill: string, o: Opts = {}): this {
    const segs = this.ink(d);
    const line = (o.line ?? 2.15) * this.ls;
    const s = str(segs);
    if (line && o.cut !== false) this.shape.push(...segs);
    let box = 0;
    if (o.sh ?? line > 0) {
      const pts = flatten(segs).flat();
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      box = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    }
    const op = o.op === undefined ? '' : ` opacity="${o.op}"`;
    const stroke = line ? ` stroke="${o.ink ?? INK}" stroke-width="${n1(line)}"` : '';
    if (box > 11 && fill[0] === '#') {
      const k = Math.min(4.5, box * 0.09);
      const id = `${this.id}-${this.n++}`;
      this.out.push(
        `<g${op}><clipPath id="${id}c"><path id="${id}" d="${s}"/></clipPath><use href="#${id}" fill="${dark(fill, 0.17)}"/><g clip-path="url(#${id}c)"><use href="#${id}" x="${n1(-k)}" y="${n1(-k * 1.1)}" fill="${fill}"/></g><use href="#${id}" fill="none"${stroke}/></g>`,
      );
    } else this.out.push(`<path d="${s}" fill="${fill}"${stroke}${op}/>`);
    return this;
  }
  /** An open pen line. */
  l(d: string, color: string = INK, w = 1.7, op?: number): this {
    const segs = this.ink(d);
    if (!this.clipped) this.loose.push(...segs);
    this.out.push(`<path d="${str(segs)}" fill="none" stroke="${color}" stroke-width="${n1(w * this.ls)}"${op === undefined ? '' : ` opacity="${op}"`}/>`);
    return this;
  }
  /** Gives a line some width in the cut-out: down one side and back up the other. */
  private cutLine(segs: Seg[], w: number) {
    for (const line of flatten(segs)) {
      const side = (k: number) =>
        line.map((q, i): Pt => {
          const a = line[Math.max(0, i - 1)];
          const b = line[Math.min(line.length - 1, i + 1)];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [q[0] - ((b[1] - a[1]) / len) * k, q[1] + ((b[0] - a[0]) / len) * k];
        });
      [...side(w / 2), ...side(-w / 2).reverse()].forEach((q, i) => this.shape.push({ c: i ? 'L' : 'M', p: [q[0], q[1]] }));
      this.shape.push({ c: 'Z', p: [] });
    }
  }
  /** A thick line with an outline: straws, handles, stalks. */
  tube(d: string, color: string, w: number, o: { cut?: boolean } = {}): this {
    const segs = this.ink(d);
    const s = str(segs);
    if (o.cut !== false) this.cutLine(segs, w);
    this.out.push(`<path d="${s}" fill="none" stroke="${INK}" stroke-width="${n1(w + 4 * this.ls)}"/><path d="${s}" fill="none" stroke="${color}" stroke-width="${n1(w)}"/>`);
    return this;
  }
  /** String, wire or rope: a plain line that is part of the cut-out. */
  wire(d: string, color: string = INK, w = 2): this {
    this.cutLine(this.ink(d), w);
    return this.l(d, color, w);
  }
  /** Draw only inside a shape. */
  clip(d: string, fn: () => void): this {
    const id = `${this.id}-${this.n++}k`;
    this.out.push(`<clipPath id="${id}"><path d="${str(this.ink(d))}"/></clipPath><g clip-path="url(#${id})">`);
    const keep = this.shape.length;
    this.clipped++;
    fn();
    this.clipped--;
    this.shape.length = keep;
    this.out.push('</g>');
    return this;
  }

  // ---- Shapes ------------------------------------------------------------------------------

  el(x: number, y: number, rx: number, ry: number, fill: string, o?: Opts) {
    return this.p(ellipsePath(x, y, rx, ry), fill, o);
  }
  dot(x: number, y: number, r: number, fill: string, op?: number) {
    return this.p(ellipsePath(x, y, r), fill, { line: 0, op });
  }
  rr(x: number, y: number, w: number, h: number, r: number, fill: string, o?: Opts) {
    return this.p(rectPath(x, y, w, h, r), fill, o);
  }
  poly(pts: readonly Pt[], fill: string, o?: Opts & { r?: number }) {
    return this.p(polyPath(pts, o?.r ?? 2.5), fill, o);
  }
  star(x: number, y: number, r: number, fill: string, o?: Opts) {
    return this.p(starPath(x, y, r), fill, o);
  }
  heart(x: number, y: number, s: number, fill: string, o?: Opts) {
    return this.p(heartPath(x, y, s), fill, o);
  }
  /** A soft white glint. */
  shine(d: string, w = 3, op = 0.8) {
    return this.l(d, '#FFFFFF', w, op);
  }
  /** Isometric box with its back corner at (x, y, z): w along x, d along y, h up. */
  box(x: number, y: number, z: number, w: number, d: number, h: number, c: string | Faces, o: Opts & { r?: number } = {}) {
    const f = typeof c === 'string' ? faces(c) : c;
    const e = { ...o, sh: false };
    if (h > 0) {
      this.poly([iso(x, y + d, z + h), iso(x + w, y + d, z + h), iso(x + w, y + d, z), iso(x, y + d, z)], f.l, e);
      this.poly([iso(x + w, y + d, z + h), iso(x + w, y, z + h), iso(x + w, y, z), iso(x + w, y + d, z)], f.r, e);
    }
    return this.poly([iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], f.t, e);
  }
  /** Upright cylinder standing at (x, y): the middle of its base. */
  cyl(x: number, y: number, r: number, h: number, fill: string, top = light(fill), r2 = r) {
    const e = r * 0.5;
    const e2 = r2 * 0.5;
    this.p(`M${x - r2} ${y - h}L${x - r} ${y}C${x - r} ${y + e * 1.33} ${x + r} ${y + e * 1.33} ${x + r} ${y}L${x + r2} ${y - h}Z`, fill);
    return this.el(x, y - h, r2, e2, top, { sh: false });
  }
  /** Lettering centred on (x, y). `h` is the letter height. */
  text(word: string, x: number, y: number, h: number, color: string, o: { w?: number; edge?: number; edgeColor?: string; hop?: number; colors?: string[]; gap?: number } = {}) {
    const s = h / 10;
    const w = o.w ?? h * 0.2;
    const letters = () => {
      let cx = -wordWidth(word, o.gap) / 2;
      const each: [string, number, number, string][] = [];
      [...word].forEach((ch, i) => {
        const g = LETTERS[ch];
        if (g) each.push([g[0], cx, i % 2 ? -(o.hop ?? 0) : (o.hop ?? 0), o.colors ? o.colors[i % o.colors.length] : color]);
        cx += (ch === ' ' ? 2 : (g?.[1] ?? 0)) + (o.gap ?? 2.6);
      });
      const pass = (width: number, col: (c: string) => string) =>
        each.forEach(([d, dx, dy, c]) => {
          this.within([1, 0, 0, 1, dx, dy - 5], () => {
            this.out.push(`<path d="${str(this.ink(d))}" fill="none" stroke="${col(c)}" stroke-width="${n1(width)}"/>`);
          });
        });
      if (o.edge) pass(w + o.edge * 2, () => o.edgeColor ?? INK);
      pass(w, (c) => c);
    };
    return this.within([this.flip ? -s : s, 0, 0, s, x, y], letters);
  }
}

// ---- Finished pictures ---------------------------------------------------------------------------

export interface Art {
  /** Where the drawing's own (0, 0) ended up, measured from the middle of the sticker. */
  ox: number;
  oy: number;
  /** Everything inside the <svg>, with the middle of the picture at (0, 0). */
  body: string;
  w: number;
  h: number;
  /** Cut-out polygons relative to the middle. */
  polys: Pt[][];
}

/** Paper grain: faint flecks, repeated. */
const flecks = (() => {
  let s = '';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const c = i % 2 ? '#FFFFFF' : '#A8604A';
    s += `<circle cx="${n1(rnd() * 46)}" cy="${n1(rnd() * 46)}" r="${n1(0.4 + rnd() * 0.7)}" fill="${c}" opacity="${i % 2 ? 0.24 : 0.12}"/>`;
  }
  return s;
})();
export const GRAIN = `<pattern id="grain" width="46" height="46" patternUnits="userSpaceOnUse">${flecks}</pattern>`;

const EDGE = 8;

/** Turns a drawing into a die-cut sticker: paper shadow, white edge, picture, grain. */
export function dieCut(pen: Pen): Art {
  const polys = flatten(pen.shape);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const poly of [...polys, ...flatten(pen.loose)])
    for (const [x, y] of poly) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const id = `${pen.id}-cut`;
  const mirror = pen.flip ? '<g transform="scale(-1 1)">' : '<g>';
  const body =
    `<defs><path id="${id}" d="${str(pen.shape)}"/></defs>` +
    `${mirror}<g transform="translate(${n1(-cx)} ${n1(-cy)})" stroke-linecap="round" stroke-linejoin="round">` +
    `<use href="#${id}" ${pen.flip ? 'x="-1.6"' : 'x="1.6"'} y="3.2" fill="#8A5546" stroke="#8A5546" stroke-width="${EDGE}" opacity=".2"/>` +
    `<use href="#${id}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="${EDGE}"/>${pen.out.join('')}<use href="#${id}" fill="url(#grain)"/></g></g>`;
  return {
    body,
    w: Math.ceil(x1 - x0 + EDGE + 7),
    h: Math.ceil(y1 - y0 + EDGE + 9),
    ox: pen.flip ? cx : -cx,
    oy: -cy,
    polys: polys.map((poly) => poly.map(([x, y]) => [(x - cx) * (pen.flip ? -1 : 1), y - cy] as const)),
  };
}

export const svgOf = (a: { body: string; w: number; h: number }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(-a.w / 2)} ${n1(-a.h / 2)} ${a.w} ${a.h}" width="${a.w}" height="${a.h}"><defs>${GRAIN}</defs>${a.body}</svg>`;

export const dataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
