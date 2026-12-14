import { shade } from './color';
import type { Ctx } from './fishKit';

/** Short helpers for hand-drawn props and creatures: filled shapes, ovals, gradients and shine. */

export type Draw = (c: Ctx, t: number) => void;
export const TAU = Math.PI * 2;

export const pal = (body: string, belly: string, fin: string, accent: string) => ({
  body, belly, fin, accent, line: shade(body, -0.46), eyeWhite: '#fff', pupil: '#1B1530', glow: accent, sil: false,
});
export const vgrad = (c: Ctx, y0: number, y1: number, ...cols: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
  return g;
};
export const shape = (c: Ctx, path: () => void, fill: string | CanvasGradient, line?: string, w = 0.02) => {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.stroke();
  }
};
export const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, line?: string, rot = 0, w = 0.02) =>
  shape(c, () => c.ellipse(x, y, rx, ry, rot, 0, TAU), fill, line, w);
export const mouth = (c: Ctx, x: number, y: number, w: number, col: string) => {
  c.strokeStyle = col;
  c.lineWidth = 0.016;
  c.beginPath();
  c.arc(x, y, w, Math.PI * 0.12, Math.PI * 0.88);
  c.stroke();
};
export const shine = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => oval(c, x, y, rx, ry, 'rgba(255,255,255,.36)', undefined, rot);
export const blink = (t: number, k: number) => ((t + k) % 4.1 < 0.13 ? 1 : 0);
