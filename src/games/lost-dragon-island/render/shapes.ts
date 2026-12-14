import { mix, mulberry32, rgba, shade } from './color';

/**
 * Shared building blocks for the island art: stone, roofs, windows, crystals, rocks, plants and
 * ground. One light direction (top left), a warm purple tint in every shadow and line, so
 * everything on the islands looks like it belongs together. World units, y grows downwards.
 */

export type Ctx = CanvasRenderingContext2D;
export const PI = Math.PI;
/** Shadows and outlines lean towards this, never plain black. */
export const TINT = '#2B1B52';
export const lineOf = (c: string) => mix(shade(c, -0.55), TINT, 0.28);
export const dk = (c: string, a: number) => mix(shade(c, -a * 0.5), TINT, a * 0.22);
export function poly(ctx: Ctx, pts: number[][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
export function fillStroke(ctx: Ctx, fill: string | CanvasGradient, line?: string, w = 2) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
export function lg(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, ...c: string[]) {
  const q = ctx.createLinearGradient(x0, y0, x1, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  return q;
}
export function shadow(ctx: Ctx, rx: number, ry: number, x = 0, y = 4) {
  ctx.save();
  ctx.translate(x + rx * 0.05, y + 2);
  ctx.scale(1, (ry * 1.35) / (rx * 1.15));
  const q = ctx.createRadialGradient(0, 0, rx * 0.5, 0, 0, rx * 1.15);
  q.addColorStop(0, 'rgba(28,24,60,0.4)');
  q.addColorStop(1, 'rgba(28,24,60,0)');
  ctx.fillStyle = q;
  ell(ctx, 0, 0, rx * 1.15, rx * 1.15);
  ctx.fill();
  ctx.restore();
}
export function wall(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, jag = 0, seed = 1) {
  const rnd = mulberry32(seed + 77),
    r0 = mulberry32(seed);
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (jag > 0) for (let i = 0; i <= 6; i++) ctx.lineTo(x + (w * i) / 6, y - h + r0() * h * jag);
  else {
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w, y - h);
  }
  ctx.lineTo(x + w, y);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, x, 0, x + w, 0, shade(color, 0.22), color, dk(color, 0.5)), lineOf(color), 2.4);
  ctx.save();
  ctx.clip();
  for (let row = 0; row * 11 < h; row++)
    for (let bx = x - 8 + (row % 2) * 10; bx < x + w; bx += 20) {
      const v = rnd();
      if (v > 0.5) continue;
      ctx.beginPath();
      ctx.roundRect(bx + 1.5, y - row * 11 - 10, 17, 8.5, 2.5);
      ctx.fillStyle = v < 0.22 ? 'rgba(255,255,255,0.28)' : rgba(dk(color, 0.7), 0.3);
      ctx.fill();
      ctx.strokeStyle = rgba(lineOf(color), 0.3);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  ctx.fillStyle = lg(ctx, 0, y - 16, 0, y, rgba(TINT, 0), rgba(TINT, 0.25));
  ctx.fillRect(x, y - 16, w, 16);
  if (!jag) {
    ctx.fillStyle = lg(ctx, 0, y - h, 0, y - h + 15, rgba(TINT, 0.36), rgba(TINT, 0));
    ctx.fillRect(x, y - h, w, 15);
  }
  ctx.restore();
}
export function roof(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, kind: 'gable' | 'cone' | 'dome' = 'gable') {
  const o = kind === 'dome' ? 3 : kind === 'cone' ? 7 : 10,
    m = x + w / 2;
  ctx.beginPath();
  if (kind === 'dome') {
    ctx.moveTo(x - o, y);
    ctx.bezierCurveTo(x - o * 2, y - h * 1.3, x + w + o * 2, y - h * 1.3, x + w + o, y);
    ctx.quadraticCurveTo(m, y + 8, x - o, y);
  } else {
    const k = kind === 'cone' ? 0.32 : 0.24;
    ctx.moveTo(x - o, y + 3);
    ctx.quadraticCurveTo(x + w * k, y - h * 0.42, m, y - h);
    ctx.quadraticCurveTo(x + w * (1 - k), y - h * 0.42, x + w + o, y + 3);
    ctx.quadraticCurveTo(m, y + (kind === 'cone' ? 11 : 7), x - o, y + 3);
  }
  ctx.closePath();
  fillStroke(ctx, lg(ctx, x - o, 0, x + w + o, 0, shade(color, 0.3), color, dk(color, 0.75)), lineOf(color), 2.4);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(lineOf(color), 0.42);
  ctx.lineWidth = 1.5;
  const rows = Math.max(4, Math.round(h / 11)),
    tw = 10;
  for (let r = 0; r < rows; r++)
    for (let i = -1; i * tw < w + 2 * o + tw; i++) {
      ctx.beginPath();
      ctx.arc(x - o + i * tw + (r % 2) * (tw / 2) + tw / 2, y - 1 - (r * h) / rows, tw / 2, 0.08 * PI, 0.92 * PI);
      ctx.stroke();
    }
  ctx.restore();
}
export function door(ctx: Ctx, x: number, y: number, w: number, h: number, color = '#8A5528') {
  const arch = (g: number) => {
    ctx.beginPath();
    ctx.moveTo(x - g, y);
    ctx.lineTo(x - g, y - h + w / 2);
    ctx.arc(x + w / 2, y - h + w / 2, w / 2 + g, PI, 0);
    ctx.lineTo(x + w + g, y);
    ctx.closePath();
  };
  arch(3.6);
  fillStroke(ctx, '#D8C8A8', lineOf('#B09A74'), 1.6);
  arch(0);
  fillStroke(ctx, lg(ctx, x, 0, x + w, 0, shade(color, 0.2), color, dk(color, 0.5)), lineOf(color), 1.6);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(lineOf(color), 0.55);
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 4, y);
    ctx.lineTo(x + (w * i) / 4, y - h);
    ctx.stroke();
  }
  ctx.fillStyle = '#5A5468';
  for (const k of [0.25, 0.62]) ctx.fillRect(x, y - h * k - 2, w * 0.6, 2.6);
  ctx.restore();
  ctx.fillStyle = '#FFD54A';
  ell(ctx, x + w * 0.78, y - h * 0.42, 2, 2);
  ctx.fill();
}
export function win(ctx: Ctx, x: number, y: number, w: number, h: number, lit = true, t = 0) {
  if (lit) {
    const q = ctx.createRadialGradient(x + w / 2, y - h / 2, 2, x + w / 2, y - h / 2, h);
    q.addColorStop(0, 'rgba(255,214,110,0.5)');
    q.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = q;
    ctx.fillRect(x - h, y - h * 1.6, w + h * 2, h * 2.4);
  }
  const arch = (g: number) => {
    ctx.beginPath();
    ctx.moveTo(x - g, y + g);
    ctx.lineTo(x - g, y - h + w / 2);
    ctx.arc(x + w / 2, y - h + w / 2, w / 2 + g, PI, 0);
    ctx.lineTo(x + w + g, y + g);
    ctx.closePath();
  };
  arch(2.4);
  fillStroke(ctx, '#B98A5A', '#54341F', 1.3);
  arch(0);
  fillStroke(ctx, lit ? lg(ctx, 0, y - h, 0, y, '#FFF3B0', `rgb(255,${178 + Math.round(Math.sin(t * 2 + x) * 14)},70)`) : '#3B3F55', '#54341F', 1);
  ctx.strokeStyle = '#7A4E2C';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y - h);
  ctx.moveTo(x, y - h * 0.45);
  ctx.lineTo(x + w, y - h * 0.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x - 4, y + 1, w + 8, 4, 1.5);
  fillStroke(ctx, '#D8B07A', '#54341F', 1);
}
export function crystal(ctx: Ctx, x: number, y: number, h: number, color: string, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  const w = h * 0.24;
  const q = ctx.createRadialGradient(0, -h * 0.4, 1, 0, -h * 0.4, h * 0.75);
  q.addColorStop(0, rgba(color, 0.35));
  q.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = q;
  ctx.fillRect(-h, -h * 1.2, h * 2, h * 1.7);
  const O = [
    [-w, 0],
    [-w, -h * 0.68],
    [0, -h],
    [w, -h * 0.7],
    [w, 0],
    [0, h * 0.07],
  ];
  poly(ctx, O);
  fillStroke(ctx, color, lineOf(color), 1.9);
  poly(ctx, [
    [-w, 0],
    [-w, -h * 0.68],
    [0, -h],
    [-w * 0.2, -h * 0.6],
    [-w * 0.2, h * 0.05],
  ]);
  ctx.fillStyle = shade(color, 0.48);
  ctx.fill();
  poly(ctx, [
    [w * 0.55, 0],
    [w * 0.55, -h * 0.62],
    [0, -h],
    [w, -h * 0.7],
    [w, 0],
  ]);
  ctx.fillStyle = dk(color, 0.55);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  poly(ctx, [
    [-w * 0.72, -h * 0.2],
    [-w * 0.72, -h * 0.6],
    [-w * 0.48, -h * 0.66],
    [-w * 0.48, -h * 0.24],
  ]);
  ctx.fill();
  poly(ctx, O);
  ctx.strokeStyle = lineOf(color);
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.restore();
}
export function rock(ctx: Ctx, x: number, y: number, s: number, c: string) {
  const P = [
    [-1.05, 0.06],
    [-0.92, -0.5],
    [-0.45, -0.95],
    [0.2, -1.02],
    [0.78, -0.68],
    [1.06, 0.02],
    [0.5, 0.2],
    [-0.5, 0.2],
  ].map(([a, b]) => [x + a * s, y + b * s]);
  ctx.save();
  ctx.fillStyle = rgba(TINT, 0.22);
  ell(ctx, x + s * 0.1, y + s * 0.16, s * 1.25, s * 0.34);
  ctx.fill();
  ctx.lineJoin = 'round';
  poly(ctx, P);
  fillStroke(ctx, lg(ctx, x - s, y - s, x + s * 0.8, y, shade(c, 0.18), c, dk(c, 0.8)), lineOf(c), 2);
  poly(ctx, [P[1], P[2], P[3], [x + s * 0.12, y - s * 0.56], [x - s * 0.42, y - s * 0.42]]);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fill();
  ctx.strokeStyle = rgba(lineOf(c), 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.12, y - s * 0.56);
  ctx.lineTo(x + s * 0.3, y - s * 0.1);
  ctx.stroke();
  ctx.restore();
}
/** Leafy clump: scalloped edge, lit from the top left, with leaf flecks. */
export function leafy(ctx: Ctx, x: number, y: number, r: number, color: string, seed = 1) {
  const rnd = mulberry32(seed * 53 + 7),
    blobs = [
      [-0.55, 0.2, 0.58],
      [0.56, 0.22, 0.58],
      [0, 0.32, 0.66],
      [-0.36, -0.36, 0.56],
      [0.36, -0.34, 0.56],
      [0, -0.55, 0.52],
    ];
  const all = new Path2D();
  for (const [a, b, c] of blobs)
    for (let i = 0; i <= 24; i++) {
      const g = (i / 24) * PI * 2,
        q = c * r * (1 + 0.06 * Math.cos(i * PI)),
        X = x + a * r + Math.cos(g) * q,
        Y = y + b * r + Math.sin(g) * q * 0.94;
      if (i) all.lineTo(X, Y);
      else all.moveTo(X, Y);
    }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = lineOf(color);
  ctx.lineWidth = 3.4;
  ctx.stroke(all);
  const q = ctx.createRadialGradient(x - r * 0.4, y - r * 0.6, r * 0.1, x, y, r * 1.35);
  q.addColorStop(0, shade(color, 0.36));
  q.addColorStop(0.45, color);
  q.addColorStop(1, dk(color, 0.6));
  ctx.fillStyle = q;
  ctx.fill(all);
  ctx.save();
  ctx.clip(all);
  for (const i of [0, 1, 3, 4]) {
    const [a, b, c] = blobs[i];
    ctx.strokeStyle = rgba(dk(color, 1), 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + a * r, y + b * r, c * r * 0.92, 0.15 * PI, 0.8 * PI);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = rnd() * PI * 2,
      d = Math.sqrt(rnd()) * r * 0.95,
      lx = x + Math.cos(a) * d,
      ly = y + Math.sin(a) * d;
    ctx.fillStyle = ly - y + (lx - x) * 0.4 < 0 ? rgba(shade(color, 0.5), 0.6) : rgba(dk(color, 0.8), 0.4);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(-0.6 + rnd());
    ell(ctx, 0, 0, r * 0.13, r * 0.06);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
export function bush(ctx: Ctx, x: number, y: number, s: number, color = '#5DB04C') {
  ctx.fillStyle = rgba(TINT, 0.2);
  ell(ctx, x, y + 1, s * 1.3, s * 0.3);
  ctx.fill();
  leafy(ctx, x, y - s * 0.62, s * 0.95, color, Math.round(x) + 200);
}
export function tuft(ctx: Ctx, x: number, y: number, s: number, c: string) {
  ctx.strokeStyle = c;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  for (const [d, h] of [
    [-3, 0.75],
    [-1, 1],
    [1.4, 0.95],
    [3.6, 0.65],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + d * s * 0.5, y);
    ctx.quadraticCurveTo(x + d * s * 0.6, y - 4 * s * h, x + d * s * 1.15, y - 7 * s * h);
    ctx.stroke();
  }
}
/** A raised mound with a visible edge instead of a flat disc. */
export function base(ctx: Ctx, rx: number, ry: number, color: string) {
  const edge = (g: number, dy: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * PI * 2,
        w = 1 + 0.022 * Math.sin(a * 7 + rx) + 0.016 * Math.sin(a * 11);
      ctx.lineTo(Math.cos(a) * (rx + g) * w, Math.sin(a) * (ry + g * 0.6) * w + dy);
    }
    ctx.closePath();
  };
  edge(1, 7);
  fillStroke(ctx, lg(ctx, -rx, 0, rx, 0, dk(color, 0.5), dk(color, 0.9)), lineOf(color), 2.2);
  edge(0, 0);
  fillStroke(ctx, lg(ctx, -rx * 0.6, -ry, rx * 0.5, ry, shade(color, 0.26), color, dk(color, 0.26)), rgba(lineOf(color), 0.45), 1.4);
  const rnd = mulberry32(Math.round(rx * 3 + ry));
  ctx.save();
  edge(-3, 0);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : rgba(dk(color, 0.8), 0.14);
    ell(ctx, (rnd() - 0.5) * rx * 1.8, (rnd() - 0.5) * ry * 1.6, 8 + rnd() * 16, 3 + rnd() * 5);
    ctx.fill();
  }
  ctx.restore();
}
/** A puffy cloud; `storm` makes it a grumbly purple one. */
export function cloud(ctx: Ctx, x: number, y: number, s: number, storm = false) {
  const P = new Path2D();
  for (const [a, c, r] of [
    [-0.75, 0.12, 0.5],
    [-0.25, -0.25, 0.62],
    [0.35, -0.16, 0.55],
    [0.82, 0.14, 0.45],
    [0, 0.16, 0.62],
  ]) {
    P.moveTo(x + (a + r) * s, y + c * s);
    P.ellipse(x + a * s, y + c * s, r * s, r * s * 0.84, 0, 0, PI * 2);
  }
  ctx.strokeStyle = storm ? '#3A3468' : '#8FB4D6';
  ctx.lineWidth = 3;
  ctx.stroke(P);
  ctx.fillStyle = lg(ctx, 0, y - s * 0.8, 0, y + s * 0.65, storm ? '#B5AEDC' : '#FFFFFF', storm ? '#8C86B8' : '#F4FAFF', storm ? '#5A5488' : '#C3DAF0');
  ctx.fill(P);
}
export const blob = (ctx: Ctx, x: number, y: number, rx: number, ry: number, n: number, k: number) => {
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * PI * 2,
      w = 1 + k * Math.sin(a * n + 1);
    ctx.lineTo(x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w);
  }
  ctx.closePath();
};
export const glow = (ctx: Ctx, x: number, y: number, r: number, c: string, a: number) => {
  const q = ctx.createRadialGradient(x, y, 1, x, y, r);
  q.addColorStop(0, rgba(c, a));
  q.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = q;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

export function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, PI * 2);
}
export function flag(ctx: Ctx, x: number, y: number, color: string, t: number, size = 1) {
  ctx.strokeStyle = '#6E5236';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 22 * size);
  ctx.stroke();
  const w = Math.sin(t * 4 + x) * 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 22 * size);
  ctx.quadraticCurveTo(x + 8 * size, y - (24 + w * 0.3) * size, x + 16 * size, y - (19 + w) * size);
  ctx.quadraticCurveTo(x + 8 * size, y - (15 + w * 0.5) * size, x, y - 14 * size);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, x, 0, x + 16 * size, 0, shade(color, 0.25), color, dk(color, 0.4)), lineOf(color), 1.5);
}
export function rubble(ctx: Ctx, x: number, y: number, n: number, size: number, color = '#A9A49A', seed = 3) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const rx = x + (rnd() - 0.5) * size * 2.2;
    const ry = y + (rnd() - 0.5) * size * 0.6;
    const s = size * (0.25 + rnd() * 0.3);
    poly(ctx, [
      [rx - s, ry],
      [rx - s * 0.7, ry - s * 0.8],
      [rx + s * 0.2, ry - s],
      [rx + s, ry - s * 0.4],
      [rx + s * 0.9, ry],
    ]);
    const c = shade(color, (rnd() - 0.5) * 0.2);
    fillStroke(ctx, lg(ctx, rx - s, ry - s, rx + s, ry, shade(c, 0.25), c, dk(c, 0.7)), lineOf(color), Math.min(1.7, 0.8 + s * 0.12));
  }
}
export function vines(ctx: Ctx, x: number, y: number, w: number, h: number, seed = 5) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = '#3E6A34';
    ctx.lineWidth = 2.6;
    const sx = x + rnd() * w;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.bezierCurveTo(sx + 8, y - h * 0.3, sx - 8, y - h * 0.6, sx + rnd() * 10, y - h * (0.6 + rnd() * 0.4));
    ctx.stroke();
    ctx.fillStyle = '#6E9E45';
    for (let j = 0; j < 3; j++) {
      ell(ctx, sx + (rnd() - 0.5) * 10, y - h * (0.2 + j * 0.25), 4.4, 2.8);
      fillStroke(ctx, j % 2 ? '#6FB04C' : '#8CC65E', '#2E5230', 1.1);
    }
  }
}
export function sparkleStar(ctx: Ctx, x: number, y: number, s: number, color = '#FFFFFF') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}
export function flowers(ctx: Ctx, x: number, y: number, w: number, n: number, seed: number, cols = ['#FF7AB8', '#FFD84A', '#FFFFFF', '#B58CFF']) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const fx = x + (rnd() - 0.5) * w;
    const fy = y + (rnd() - 0.5) * w * 0.35;
    ctx.fillStyle = cols[i % cols.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * PI * 2;
      ell(ctx, fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.2, 2.2, 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFB13D';
    ell(ctx, fx, fy, 1.5, 1.5);
    ctx.fill();
  }
}

/** A box with side-lit walls and a soft shadow under the eaves. */
export function block(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, eave = true) {
  ctx.beginPath();
  ctx.rect(x, y - h, w, h);
  fillStroke(ctx, lg(ctx, x, 0, x + w, 0, shade(color, 0.22), color, dk(color, 0.55)), lineOf(color), 2.2);
  ctx.save();
  ctx.clip();
  if (eave) {
    ctx.fillStyle = lg(ctx, 0, y - h, 0, y - h + 14, rgba(TINT, 0.34), rgba(TINT, 0));
    ctx.fillRect(x, y - h, w, 14);
  }
  ctx.fillStyle = lg(ctx, 0, y - 12, 0, y, rgba(TINT, 0), rgba(TINT, 0.22));
  ctx.fillRect(x, y - 12, w, 12);
  ctx.restore();
}

/** Upright planks inside a block. */
export function planks(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, step = 10) {
  ctx.strokeStyle = rgba(lineOf(color), 0.4);
  ctx.lineWidth = 1.4;
  for (let px = x + step; px < x + w - 2; px += step) {
    ctx.beginPath();
    ctx.moveTo(px, y - h + 2);
    ctx.lineTo(px, y - 2);
    ctx.stroke();
  }
}
