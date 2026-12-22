import type { ThemeEnv } from './themes';
import { addRoundRect, circle, mix, rng, vGradient, withAlpha, type Ctx } from './draw';

/** Shared building blocks for the painted worlds in ./worlds. */
export const TAU = Math.PI * 2;

/** Paint at x plus wrapped copies, so the layer tile repeats without a seam. */
export function wrap(w: number, x: number, size: number, fn: (x: number) => void) {
  fn(x);
  if (x - size < 0) fn(x + w);
  if (x + size > w) fn(x - w);
}
/** Evenly spread but jittered positions: no clumps, no overlaps. */
export function spread(w: number, n: number, seed: number, jitter = 0.5) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5 + (r() - 0.5) * jitter) * w) / n, a: r(), b: r(), i }));
}
/** A rolling ridge made of whole-period waves: seamless, with a lit rim. */
export function ridge(c: Ctx, w: number, base: number, amp: number, seed: number, top: string, bottom: string, rim?: string, waves = [1, 2, 3, 5]) {
  const r = rng(seed);
  const ph = waves.map(() => r() * TAU);
  const y = (x: number) => {
    let s = 0,
      n = 0;
    waves.forEach((k, i) => {
      const a = 1 / (i + 1);
      s += Math.sin((x / w) * TAU * k + ph[i]) * a;
      n += a;
    });
    return base - amp * (0.55 + 0.45 * (s / n) * 1.5);
  };
  const trace = () => {
    c.beginPath();
    c.moveTo(-4, y(-4));
    for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, y(x));
  };
  trace();
  c.lineTo(w + 4, base + 4000);
  c.lineTo(-4, base + 4000);
  c.closePath();
  c.fillStyle = vGradient(c, base - amp * 1.2, base + amp * 0.3, [
    [0, top],
    [1, bottom],
  ]);
  c.fill();
  if (rim) {
    c.strokeStyle = rim;
    c.lineWidth = Math.max(1.5, amp * 0.035);
    trace();
    c.stroke();
  }
  return y;
}
export function haze(c: Ctx, w: number, y0: number, y1: number, col: string, a: number) {
  c.fillStyle = vGradient(c, y0, y1, [
    [0, withAlpha(col, 0)],
    [1, withAlpha(col, a)],
  ]);
  c.fillRect(0, y0, w, y1 - y0 + 2);
}
export function puffs(c: Ctx, list: Array<[number, number, number]>, x: number, y: number, s: number, col: string) {
  c.fillStyle = col;
  c.beginPath();
  for (const [dx, dy, r] of list) {
    c.moveTo(x + dx * s + r * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  c.fill();
}
const CLOUD: Array<[number, number, number]> = [
  [-0.95, 0.12, 0.34],
  [-0.45, -0.14, 0.48],
  [0.14, -0.3, 0.58],
  [0.68, -0.04, 0.44],
  [1.08, 0.16, 0.28],
];
export function cloud(c: Ctx, x: number, y: number, s: number, light: string, shade: string, a = 1) {
  c.save();
  c.globalAlpha = a;
  c.beginPath();
  for (const [dx, dy, r] of CLOUD) {
    c.moveTo(x + (dx + r) * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  addRoundRect(c, x - 1.25 * s, y + 0.02 * s, 2.58 * s, 0.44 * s, 0.22 * s);
  c.clip();
  c.fillStyle = shade;
  c.fillRect(x - 3 * s, y - 2 * s, 6 * s, 4 * s);
  puffs(c, CLOUD, x + 0.06 * s, y - 0.16 * s, s, light);
  c.restore();
}
const CROWN: Array<[number, number, number]> = [
  [-0.5, 0.15, 0.46],
  [0.5, 0.18, 0.44],
  [-0.28, -0.32, 0.5],
  [0.3, -0.34, 0.5],
  [0, 0, 0.6],
];
export function tree(c: Ctx, x: number, y: number, s: number, dark: string, mid: string, light: string, trunk: string) {
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(x - s * 0.2, y + s * 0.12);
  c.quadraticCurveTo(x - s * 0.09, y - s * 0.3, x - s * 0.1, y - s * 1.2);
  c.lineTo(x + s * 0.1, y - s * 1.2);
  c.quadraticCurveTo(x + s * 0.09, y - s * 0.3, x + s * 0.22, y + s * 0.12);
  c.fill();
  c.fillStyle = 'rgba(0,0,0,.16)';
  c.fillRect(x - s * 0.1, y - s * 1.1, s * 0.2, s * 0.34);
  const cy = y - s * 1.65;
  puffs(c, CROWN, x, cy, s, dark);
  c.save();
  c.beginPath();
  for (const [dx, dy, r] of CROWN) {
    c.moveTo(x + (dx + r) * s, cy + dy * s);
    c.arc(x + dx * s, cy + dy * s, r * s, 0, TAU);
  }
  c.clip();
  puffs(c, CROWN, x + s * 0.1, cy - s * 0.17, s * 0.96, mid);
  puffs(
    c,
    [
      [0.36, -0.46, 0.34],
      [-0.1, -0.56, 0.24],
      [0.6, -0.02, 0.2],
    ],
    x,
    cy,
    s,
    light,
  );
  c.restore();
}
export function pine(c: Ctx, x: number, y: number, s: number, dark: string, light: string, snow?: string) {
  c.fillStyle = mix(dark, '#2A1A3A', 0.4);
  c.fillRect(x - s * 0.1, y - s * 0.3, s * 0.2, s * 0.5);
  for (let k = 0; k < 3; k++) {
    const yy = y - s * (0.2 + k * 0.62),
      ww = s * (0.86 - k * 0.2),
      hh = s * 0.98;
    const tri = () => {
      c.beginPath();
      c.moveTo(x, yy - hh);
      c.quadraticCurveTo(x + ww * 0.35, yy - hh * 0.3, x + ww, yy);
      c.quadraticCurveTo(x, yy + s * 0.14, x - ww, yy);
      c.quadraticCurveTo(x - ww * 0.35, yy - hh * 0.3, x, yy - hh);
    };
    tri();
    c.fillStyle = dark;
    c.fill();
    c.save();
    tri();
    c.clip();
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(x + s * 0.02, yy - hh);
    c.lineTo(x + ww * 1.1, yy + s * 0.1);
    c.lineTo(x + ww * 0.2, yy + s * 0.1);
    c.fill();
    if (snow) {
      c.fillStyle = snow;
      c.beginPath();
      c.moveTo(x - ww, yy - hh);
      c.lineTo(x + ww, yy - hh);
      c.lineTo(x + ww * 0.5, yy - hh * 0.42);
      c.quadraticCurveTo(x + ww * 0.22, yy - hh * 0.62, x + ww * 0.05, yy - hh * 0.36);
      c.quadraticCurveTo(x - ww * 0.1, yy - hh * 0.6, x - ww * 0.5, yy - hh * 0.4);
      c.fill();
    }
    c.restore();
  }
}
export function drift(e: ThemeEnv, i: number, par: number, spd = 0) {
  return ((((i * 197.3 - e.camX * e.unit * par + e.time * spd) % (e.w + 60)) + e.w + 60) % (e.w + 60)) - 30;
}
export function leafBlade(c: Ctx, x: number, y: number, len: number, wid: number, ang: number, col: string, vein: string) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(wid, -len * 0.5, 0, -len);
  c.quadraticCurveTo(-wid, -len * 0.5, 0, 0);
  c.fill();
  c.fillStyle = vein;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(wid, -len * 0.5, 0, -len);
  c.quadraticCurveTo(wid * 0.1, -len * 0.5, 0, 0);
  c.fill();
  c.restore();
}

export function palm(c: Ctx, x: number, y: number, s: number, trunk: string, d: string, l: string) {
  c.strokeStyle = trunk;
  c.lineWidth = s * 0.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + s * 0.05, y - s, x + s * 0.3, y - s * 2);
  c.stroke();
  const X = x + s * 0.3,
    Y = y - s * 2.05;
  for (const [i, a] of [-2.3, 2.1, -1.65, 1.5, -0.95, 0.85, 0].entries()) {
    c.save();
    c.translate(X, Y);
    c.rotate(a * 0.78);
    c.fillStyle = i % 2 ? l : d;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(s * 0.34, -s * 0.7, s * 0.12 * Math.sign(a || 1), -s * 1.2);
    c.quadraticCurveTo(-s * 0.14, -s * 0.6, 0, 0);
    c.fill();
    c.restore();
  }
  c.fillStyle = trunk;
  circle(c, X - s * 0.08, Y + s * 0.04, s * 0.1);
  c.fill();
  circle(c, X + s * 0.1, Y + s * 0.06, s * 0.1);
  c.fill();
}
