import type { FishDef } from '../data/fish';
import { mix, rgba, shade } from './color';

/**
 * Shared parts for drawing sea creatures: palettes, shading, eyes, mouths and tapered tubes.
 * Everything works in "fish space": about 1 unit long, centred on the origin, facing +x.
 */

export type Ctx = CanvasRenderingContext2D;

export interface FishDrawOptions {
  /** Animation time in seconds. */
  t: number;
  /** Puffers: 0..1 puffed up. */
  inflate?: number;
  /** Draw as a single-colour silhouette (undiscovered fish in the book). */
  silhouette?: string;
  /** Swim intensity 0..1 (faster tail wag). */
  effort?: number;
  /** Skip the blink (book pictures). */
  still?: boolean;
}

export const LW = 0.021;

export interface Pal {
  body: string;
  belly: string;
  fin: string;
  accent: string;
  line: string;
  eyeWhite: string;
  pupil: string;
  glow: string;
  sil: boolean;
}

export function palette(def: FishDef, sil?: string): Pal {
  const c = def.art.colors;
  if (sil) return { body: sil, belly: sil, fin: sil, accent: sil, line: sil, eyeWhite: sil, pupil: sil, glow: sil, sil: true };
  return {
    body: c.body,
    belly: c.belly,
    fin: c.fin,
    accent: c.accent,
    line: shade(c.body, -0.46),
    eyeWhite: '#FFFFFF',
    pupil: '#1B1530',
    glow: def.art.glow ?? c.accent,
    sil: false,
  };
}


export function outline(ctx: Ctx, p: Pal, w = LW) {
  if (p.sil) return;
  ctx.strokeStyle = p.line;
  ctx.lineWidth = w;
  ctx.stroke();
}

export function blinkAmount(t: number, seed: number, still?: boolean): number {
  if (still) return 0;
  const period = 3.6 + (seed % 7) * 0.4;
  const ph = (t + (seed % 13) * 0.37) % period;
  return ph < 0.14 ? 1 - Math.abs(ph - 0.07) / 0.07 : 0;
}

export type EyeStyle = 'cute' | 'big' | 'sleepy' | 'glow' | 'tiny';

export function eye(ctx: Ctx, p: Pal, x: number, y: number, r: number, style: EyeStyle, blink: number, lookUp = 0) {
  if (p.sil) return;
  if (style === 'glow') {
    ctx.fillStyle = rgba(p.glow, 0.35);
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.glow;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (1 - blink * 0.9), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (style === 'tiny') {
    ctx.fillStyle = p.pupil;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + r * 0.2, y - r * 0.2, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = p.eyeWhite;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * (1 - blink * 0.92), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba('#1B1530', 0.35);
  ctx.lineWidth = r * 0.14;
  ctx.stroke();
  if (blink > 0.6) return;
  const pr = r * (style === 'big' ? 0.66 : 0.58);
  ctx.fillStyle = mix(p.accent, '#3A2A6B', 0.55);
  ctx.beginPath();
  ctx.arc(x + r * 0.16, y - lookUp * r * 0.3, pr * 1.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.pupil;
  ctx.beginPath();
  ctx.arc(x + r * 0.18, y - lookUp * r * 0.3, pr * 0.84, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + r * 0.36, y - r * 0.3 - lookUp * r * 0.3, pr * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.02, y + r * 0.22, pr * 0.18, 0, Math.PI * 2);
  ctx.fill();
  if (style === 'sleepy') {
    ctx.fillStyle = shade(p.body, -0.08);
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.2, r * 1.08, r * 0.62, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.line;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.02, y - r * 0.2);
    ctx.lineTo(x + r * 1.02, y - r * 0.2);
    ctx.stroke();
  }
}

export function smile(ctx: Ctx, p: Pal, x: number, y: number, w: number) {
  if (p.sil) return;
  ctx.strokeStyle = shade(p.body, -0.5);
  ctx.lineWidth = w * 0.28;
  ctx.beginPath();
  ctx.arc(x - w * 0.6, y - w * 0.5, w, Math.PI * 0.15, Math.PI * 0.55);
  ctx.stroke();
}

export function cheeks(ctx: Ctx, p: Pal, x: number, y: number, r: number) {
  if (p.sil) return;
  ctx.fillStyle = 'rgba(255,110,150,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A thick tapered tube along a spine (eels, seahorses, tentacles). */
export function tubePath(ctx: Ctx, pts: readonly (readonly [number, number])[], radii: readonly number[]) {
  const n = pts.length;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const r = radii[i];
    left.push([pts[i][0] - ty * r, pts[i][1] + tx * r]);
    right.push([pts[i][0] + ty * r, pts[i][1] - tx * r]);
  }
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) {
    const m0 = left[i - 1];
    const m1 = left[i];
    ctx.quadraticCurveTo(m0[0], m0[1], (m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2);
  }
  ctx.lineTo(left[n - 1][0], left[n - 1][1]);
  // rounded end
  const e = pts[n - 1];
  ctx.quadraticCurveTo(e[0] + (e[0] - pts[n - 2][0]) * 0.6, e[1] + (e[1] - pts[n - 2][1]) * 0.6, right[n - 1][0], right[n - 1][1]);
  for (let i = n - 2; i >= 0; i--) {
    const m0 = right[i + 1];
    const m1 = right[i];
    ctx.quadraticCurveTo(m0[0], m0[1], (m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2);
  }
  ctx.lineTo(right[0][0], right[0][1]);
  const s = pts[0];
  ctx.quadraticCurveTo(s[0] + (s[0] - pts[1][0]) * 0.8, s[1] + (s[1] - pts[1][1]) * 0.8, left[0][0], left[0][1]);
  ctx.closePath();
}

export function bodyShade(ctx: Ctx, p: Pal, top: number, bottom: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, shade(p.body, -0.1));
  g.addColorStop(0.22, shade(p.body, 0.14));
  g.addColorStop(0.5, p.body);
  g.addColorStop(0.78, mix(p.body, p.belly, 0.75));
  g.addColorStop(1, p.belly);
  return g;
}

export function finShade(ctx: Ctx, p: Pal, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, shade(p.fin, -0.2));
  g.addColorStop(0.5, p.fin);
  g.addColorStop(1, shade(p.fin, 0.35));
  return g;
}
