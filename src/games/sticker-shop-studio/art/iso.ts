import { waves, type Bit } from './bits';
import { dark, faces, INK, iso, light, P, type Pen } from './kit';

/** Isometric furniture parts shared by the shops. Boxes have their back corner on (0, 0, 0). */

/** Puts a small standing drawing on a spot in the iso world. */
export const on = (p: Pen, bit: Bit, x: number, y: number, z: number, s: number, deg = 0) => {
  const [X, Y] = iso(x, y, z);
  p.at(X, Y, s, () => bit(p), deg);
};

export function checks(p: Pen, w: number, h: number, n: number, m: number, color: string, op = 1) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) if ((i + j) % 2 === 0) p.p(`M${(i * w) / n} ${(j * h) / m}L${((i + 1) * w) / n} ${(j * h) / m}L${((i + 1) * w) / n} ${((j + 1) * h) / m}L${(i * w) / n} ${((j + 1) * h) / m}Z`, color, { line: 0, op });
}
export function stripes(p: Pen, w: number, h: number, n: number, color: string, op = 1) {
  for (let i = 0; i < n; i += 2) p.p(`M${(i * w) / n} 0L${((i + 1) * w) / n} 0L${((i + 1) * w) / n} ${h}L${(i * w) / n} ${h}Z`, color, { line: 0, op });
}

export interface TableOpts { wood?: string; top?: string; check?: string; cloth?: string }
export const table = (w: number, d: number, h: number, o: TableOpts = {}): Bit => (p) => {
  const wood = o.wood ?? P.wood;
  for (const [x, y] of [[4, 4], [w - 10, 4], [4, d - 10], [w - 10, d - 10]]) p.box(x, y, 0, 6, 6, h - 6, wood);
  p.box(0, 0, h - 8, w, d, 8, o.top ?? wood);
  if (o.check) p.onT(3, 3, h, () => checks(p, w - 6, d - 6, Math.round(w / 13), Math.round(d / 13), o.check!));
  if (o.cloth) {
    // A runner that hangs over the front edge
    p.onT(w * 0.3, 0, h, () => p.rr(0, 0, w * 0.4, d, 1, o.cloth!, { sh: false, line: 1.6 }));
    p.onL(w * 0.3, d, h, () => p.p(`M0 0L${w * 0.4} 0L${w * 0.4} 15${waves(w * 0.4, 0, 15, 3, 4)}Z`, o.cloth!, { sh: false, line: 1.6 }));
  }
};

export const roundTable = (r: number, h: number, c: string, leg: string): Bit => (p) => {
  p.el(0, 0, r * 0.5, r * 0.27, leg);
  p.tube(`M0 -2L0 ${-h + 8}`, leg, 8);
  p.p(`M${-r} ${-h}L${-r} ${-h + 7}C${-r} ${-h + 7 + r * 0.7} ${r} ${-h + 7 + r * 0.7} ${r} ${-h + 7}L${r} ${-h}Z`, dark(c, 0.12));
  p.el(0, -h, r, r * 0.55, c, { sh: false });
  p.el(0, -h, r * 0.8, r * 0.42, light(c, 0.5), { line: 1.3, sh: false, cut: false });
};

export const stool = (seat: string, leg: string, h = 34): Bit => (p) => {
  for (const x of [-13, 13]) p.tube(`M${x * 0.7} ${-h}L${x} -2`, leg, 4);
  p.tube(`M0 ${-h + 4}L0 5`, leg, 4);
  p.l(`M-11 ${-h * 0.4}L11 ${-h * 0.4}`, leg, 3);
  p.cyl(0, -h + 2, 20, 9, seat);
  p.shine(`M-11 ${-h - 9}Q-7 ${-h - 12} 0 ${-h - 12}`, 2.4, 0.7);
};

export const dinerStool = (seat: string): Bit => (p) => {
  p.el(0, 0, 15, 8, P.steel);
  p.tube('M0 -2L0 -36', P.grey, 6);
  p.cyl(0, -36, 21, 11, seat);
  p.l('M-20 -39C-14 -28 14 -28 20 -39', P.white, 2.4);
};

/** Chair facing down-right. */
export const chair = (frame: string, seat: string): Bit => (p) => {
  for (const [x, y] of [[0, 0], [30, 0], [0, 30], [30, 30]]) p.box(x, y, 0, 5, 5, 28, frame);
  p.box(0, 0, 26, 35, 35, 6, seat);
  p.box(0, 0, 32, 6, 35, 40, frame);
  p.onR(6, 32, 66, () => {
    p.heart(14, 14, 8, P.white, { line: 1.4, cut: false });
  });
};

/** Sofa facing down-right. */
export const sofa = (c: string, stripe: string, w = 110, d = 46): Bit => (p) => {
  const f = faces(c);
  p.box(0, 0, 0, d, w, 24, f, { r: 5 });
  p.box(0, 0, 0, 14, w, 60, f, { r: 6 });
  p.onR(14, w, 56, () => {
    for (let i = 1; i < 5; i++) p.l(`M${(w / 5) * i} 2L${(w / 5) * i} 30`, stripe, 6);
  });
  p.box(14, 6, 24, d - 14, w / 2 - 7, 7, light(c, 0.4), { r: 4 });
  p.box(14, w / 2 + 1, 24, d - 14, w / 2 - 7, 7, light(c, 0.4), { r: 4 });
  p.box(4, 0, 0, d - 2, 8, 38, f, { r: 5 });
  p.box(4, w - 8, 0, d - 2, 8, 38, f, { r: 5 });
};

export interface CounterOpts {
  w?: number; d?: number; h?: number; c: string; top: string;
  front?: (p: Pen, w: number, h: number) => void;
  side?: (p: Pen, d: number, h: number) => void;
}
export const counter = (o: CounterOpts): Bit => (p) => {
  const { w = 150, d = 56, h = 72, c, top } = o;
  p.box(0, 0, 0, w, d, h - 8, c);
  p.onL(0, d, h - 8, () => (o.front ? o.front(p, w, h - 8) : panels(p, w, h - 8, 3, light(c, 0.45))));
  p.onR(w, d, h - 8, () => (o.side ? o.side(p, d, h - 8) : panels(p, d, h - 8, 1, light(c, 0.25))));
  p.box(-4, -4, h - 8, w + 8, d + 8, 9, top);
};
export function panels(p: Pen, w: number, h: number, n: number, c: string) {
  const g = 7;
  const pw = (w - g * (n + 1)) / n;
  for (let i = 0; i < n; i++) p.rr(g + i * (pw + g), 9, pw, h - 17, 4, c, { sh: false, line: 1.5, cut: false });
}

/** Wooden wall shelf for a wall facing down-left (the room's right wall). */
export const shelf = (w: number, c: string, items: (p: Pen) => void): Bit => (p) => {
  p.box(0, 0, 0, w, 26, 8, c);
  p.onL(0, 26, 0, () => {
    for (const x of [16, w - 24]) p.p(`M${x} 0L${x + 8} 0L${x + 8} 10Q${x + 4} 14 ${x} 10Z`, dark(c, 0.1), { sh: false });
  });
  items(p);
};

/** Flat board on the right wall, with a little thickness. */
export function board(p: Pen, w: number, h: number, frame: string, face: string, r = 6, t = 7) {
  p.box(0, -t, -h, w, t, h, frame, { r: Math.min(r, 5) });
  p.onL(0, 0, 0, () => {
    p.rr(6, 6, w - 12, h - 12, Math.max(2, r - 3), face, { sh: false, line: 1.6, cut: false });
  });
}

/** Striped awning for a wall facing down-left. */
export const awning = (a: string, b: string, w = 150): Bit => (p) => {
  const n = 6;
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? b : a;
    const x0 = i * s;
    const x1 = x0 + s;
    p.poly([iso(x0, 0, 52), iso(x1, 0, 52), iso(x1, 40, 14), iso(x0, 40, 14)], c, { sh: false, r: 1 });
  }
  p.poly([iso(w, 0, 52), iso(w, 40, 14), iso(w, 40, 4), iso(w, 0, 10)], dark(a, 0.15), { sh: false });
  for (let i = 0; i < n; i++) p.onL(i * s, 40, 14, () => p.p(`M0 0L${s} 0L${s} 9C${s} 19 0 19 0 9Z`, i % 2 ? b : a, { sh: false }));
};

/** Rug lying on the floor. */
export const rug = (w: number, d: number, c: string, inner: string, pattern: (p: Pen, w: number, d: number) => void): Bit => (p) =>
  void p.onT(0, 0, 0, () => {
    p.rr(0, 0, w, d, 12, c, { sh: false });
    p.rr(7, 7, w - 14, d - 14, 8, inner, { sh: false, line: 1.5, cut: false });
    pattern(p, w, d);
    for (let y = 8; y < d - 4; y += 8) p.l(`M0 ${y}L-6 ${y}M${w} ${y}L${w + 6} ${y}`, INK, 1.6);
  });
