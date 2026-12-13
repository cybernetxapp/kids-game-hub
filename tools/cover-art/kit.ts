import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/** Shared pieces of the cover style: sun rays, hills, outlined characters and the big title. */

export type Ctx = CanvasRenderingContext2D;
export const W = 800;
export const H = 600;
export const INK = '#4A2A68';
const TAU = Math.PI * 2;

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Draws onto a big clear canvas (origin in the middle, near the bottom) and trims the empty edges. */
export function sprite(scale: number, draw: (ctx: Ctx) => void, size = 1400): HTMLCanvasElement {
  const [c, ctx] = canvas(size, size);
  ctx.translate(size / 2, size * 0.7);
  ctx.scale(scale, scale);
  draw(ctx);
  return trim(c);
}

/** Turns a React SVG drawing into a sprite. */
export async function svgSprite(node: ReactNode, viewBox: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const svg = renderToStaticMarkup(createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox, width: w, height: h }, node));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const [c, ctx] = canvas(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return trim(c);
}

function trim(c: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = c;
  const d = c.getContext('2d')!.getImageData(0, 0, w, h).data;
  let x0 = w;
  let y0 = h;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 70) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 <= x0) throw new Error('Nothing was drawn');
  const [out, ctx] = canvas(x1 - x0 + 1, y1 - y0 + 1);
  ctx.drawImage(c, -x0, -y0);
  return out;
}

interface PutOpts {
  flip?: boolean;
  rot?: number;
  /** Outline thickness in cover pixels (0 for none). */
  line?: number;
  ink?: string;
  shadow?: boolean;
}

/** Places a sprite `h` pixels tall with its bottom centre at (x, y), with a bold outline round it. */
export function put(ctx: Ctx, s: HTMLCanvasElement, x: number, y: number, h: number, { flip, rot = 0, line = 4.5, ink = INK, shadow }: PutOpts = {}) {
  const w = (s.width / s.height) * h;
  if (shadow) {
    ctx.fillStyle = 'rgba(20,40,40,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.42, Math.max(6, h * 0.05), 0, 0, TAU);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y - h / 2);
  ctx.rotate(rot);
  if (flip) ctx.scale(-1, 1);
  if (line) {
    // Solid silhouette, stamped in a ring
    const [c, k] = canvas(Math.ceil(w), Math.ceil(h));
    k.drawImage(s, 0, 0, w, h);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = ink;
    k.fillRect(0, 0, w, h);
    // Soft glows should not get an outline
    const px = k.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] > 140 ? 255 : 0;
    k.putImageData(px, 0, 0);
    for (let i = 0; i < 28; i++) ctx.drawImage(c, -w / 2 + Math.cos((i / 28) * TAU) * line, -h / 2 + Math.sin((i / 28) * TAU) * line);
  }
  ctx.drawImage(s, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** Sky with sun rays spreading from behind the hero. */
export function rays(ctx: Ctx, top: string, bottom: string, ray = 'rgba(255,255,255,0.22)', cy = 330) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ray;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.1;
    ctx.beginPath();
    ctx.moveTo(W / 2, cy);
    ctx.lineTo(W / 2 + Math.cos(a) * 900, cy + Math.sin(a) * 900);
    ctx.lineTo(W / 2 + Math.cos(a + TAU / n / 2) * 900, cy + Math.sin(a + TAU / n / 2) * 900);
    ctx.fill();
  }
}

/** Two layers of rounded ground. */
export function hills(ctx: Ctx, back: string, front: string, y = 400) {
  const hill = (c: string, x: number, cy: number, rx: number, ry: number) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  hill(back, 130, y + 200, 420, 220);
  hill(back, 690, y + 200, 420, 225);
  hill(front, 400, y + 290, 720, 240);
}

export function glow(ctx: Ctx, x: number, y: number, r: number, c: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  for (const [dx, dy, r] of [[-40, 4, 24], [-12, -12, 32], [24, -4, 28], [48, 8, 18]]) {
    ctx.moveTo(x + (dx + r) * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  ctx.fill();
}

export function star(ctx: Ctx, x: number, y: number, r: number, fill = '#FFD93C', rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.52 : r;
    ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = r * 0.4;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/** The two-line game name: yellow on top, the play button's colour underneath. */
export function title(ctx: Ctx, one: string, two: string, color: string, first = '#FFD93C') {
  ctx.save();
  ctx.translate(W / 2, 0);
  ctx.rotate(-0.05);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const size = (text: string, want: number) => {
    ctx.font = `700 ${want}px "Fredoka Variable"`;
    return Math.min(want, (want * 620) / ctx.measureText(text).width);
  };
  const a = size(one, 128);
  const b = size(two, 148);
  const lines = [
    { text: one, px: a, y: 28 + a * 0.75, fill: first },
    { text: two, px: b, y: 28 + a * 0.75 + b * 0.79, fill: color },
  ];
  const each = (fn: (l: (typeof lines)[number]) => void) =>
    lines.forEach((l) => {
      ctx.font = `700 ${l.px}px "Fredoka Variable"`;
      fn(l);
    });
  ctx.strokeStyle = 'rgba(40,20,70,0.3)';
  each((l) => ((ctx.lineWidth = 36), ctx.strokeText(l.text, 0, l.y + 14)));
  ctx.strokeStyle = INK;
  each((l) => ((ctx.lineWidth = 36), ctx.strokeText(l.text, 0, l.y), ctx.strokeText(l.text, 0, l.y + 7)));
  each((l) => ((ctx.fillStyle = l.fill), ctx.fillText(l.text, 0, l.y)));
  ctx.restore();
}
