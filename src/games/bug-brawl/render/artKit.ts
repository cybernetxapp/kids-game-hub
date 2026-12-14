/**
 * Small drawing helpers shared by every insect and arena: solid shapes lit from above, jointed
 * legs, horns, wings, fluff, and the face (eyes and mouths that change with the pose).
 */
import { cosmeticById, type Look } from '../data/cosmetics';
import type { ArtSpec } from '../data/species';
import { alpha, mix, shade } from './color';
import { wingOverride } from './cosmeticArt';
import type { Pose } from './insectArt';

export type Ctx = CanvasRenderingContext2D;
export type P2 = [number, number];
export interface Pal { body: string; shell: string; accent: string; leg: string; eye: string; wing: string; pattern: string; sil: boolean; /** Paint and wing colours from the wardrobe, for insects with their own drawing. */ paint?: string[]; wingTint?: string }
export const TAU = Math.PI * 2;
export const INK = '#241C2C';
/** Outlines are a deep version of the part's own colour, not plain black. */
export const ln = (c: string) => shade(mix(c, '#3A2038', 0.25), -0.5);
export const sinPi = (v: number) => (v > 0 ? Math.sin(v * Math.PI) : 0);
export const lum = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };

export function palette(art: ArtSpec, look?: Look, sil?: string): Pal {
  if (sil) return { body: sil, shell: sil, accent: sil, leg: sil, eye: sil, wing: alpha(sil, 0.6), pattern: sil, sil: true };
  let { body, shell } = art;
  const paint = cosmeticById(look?.paint);
  if (paint) {
    const [a, b] = paint.colors;
    if (art.plan === 'beetle') { shell = a; body = mix(art.body, b, 0.55); }
    else if (art.plan === 'bee') { body = a; shell = mix(art.shell, b, 0.5); }
    else { body = a; shell = b; }
  }
  return { body, shell, accent: art.accent, leg: art.leg, eye: art.eye, wing: wingOverride(look) ?? art.wing ?? 'rgba(220,240,255,0.5)', pattern: art.patternColor ?? art.accent, sil: false, paint: paint?.colors, wingTint: wingOverride(look) };
}

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, r = 0) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, TAU);
}
export function dot(c: Ctx, col: string, x: number, y: number, rx: number, ry = rx, r = 0) { ell(c, x, y, rx, ry, r); c.fillStyle = col; c.fill(); }

/** One solid form: light from above, soft shade underneath, a bright rim and a coloured outline. */
export function solid(c: Ctx, p: Pal, col: string, y0: number, y1: number, path: () => void, inside?: () => void, o: { w?: number; gloss?: number; fill?: CanvasGradient; flat?: boolean } = {}) {
  path();
  if (p.sil) { c.fillStyle = p.body; c.fill(); return; }
  if (o.fill) c.fillStyle = o.fill;
  else {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, shade(col, 0.26)); g.addColorStop(0.42, col); g.addColorStop(1, shade(col, -0.28));
    c.fillStyle = g;
  }
  c.fill();
  c.save(); path(); c.clip();
  inside?.();
  const h = y1 - y0;
  c.lineJoin = 'round';
  if (!o.flat) { c.save(); c.translate(0, -h * 0.07); path(); c.strokeStyle = 'rgba(30,10,50,0.16)'; c.lineWidth = h * 0.2; c.stroke(); c.restore(); }
  c.save(); c.translate(0.6, 2.1); path(); c.strokeStyle = `rgba(255,255,255,${o.gloss ?? 0.38})`; c.lineWidth = 1.9; c.stroke(); c.restore();
  c.restore();
  path(); c.lineJoin = 'round'; c.lineWidth = o.w ?? 2.2; c.strokeStyle = ln(col); c.stroke();
}
export const blob = (c: Ctx, p: Pal, col: string, x: number, y: number, rx: number, ry: number, r = 0, inside?: () => void, o = {}) =>
  solid(c, p, col, y - ry, y + ry, () => ell(c, x, y, rx, ry, r), inside, o);

export function shine(c: Ctx, p: Pal, x: number, y: number, rx: number, ry: number, r: number, a: number) {
  if (!p.sil) { dot(c, `rgba(255,255,255,${a})`, x, y, rx, ry, r); dot(c, `rgba(255,255,255,${a})`, x + rx * 1.35, y + ry * 0.7, rx * 0.2, ry * 0.55, r); }
}
export function line(c: Ctx, p: Pal, col: string, w: number, pts: P2[]) {
  c.lineCap = c.lineJoin = 'round';
  for (const k of p.sil ? [0] : [1, 0]) {
    c.strokeStyle = k ? ln(col) : col; c.lineWidth = w + k * 2.2;
    c.beginPath();
    pts.forEach(([x, y], i) => {
      if (!i) c.moveTo(x, y);
      else if (i === pts.length - 1) c.lineTo(x, y);
      else c.quadraticCurveTo(x, y, (x + pts[i + 1][0]) / 2, (y + pts[i + 1][1]) / 2);
    });
    c.stroke();
  }
}
/** Chunky leg: rounded thigh, slim shin, a little foot and a lit top edge. */
export function limb(c: Ctx, p: Pal, col: string, w: number, h: P2, k: P2, f: P2, toe = 1) {
  c.lineCap = c.lineJoin = 'round';
  for (const o of p.sil ? [0] : [1, 0]) {
    c.strokeStyle = o ? ln(col) : col;
    c.lineWidth = w * 1.5 + o * 2.2; c.beginPath(); c.moveTo(...h); c.lineTo(...k); c.stroke();
    c.lineWidth = w * 0.9 + o * 2.2; c.beginPath(); c.moveTo(...k); c.lineTo(...f); c.stroke();
    c.lineWidth = w * 0.8 + o * 2.2; c.beginPath(); c.moveTo(f[0], f[1] - w * 0.3); c.lineTo(f[0] + 4.4 * toe, f[1] - w * 0.2); c.stroke();
  }
  if (!p.sil) {
    c.strokeStyle = alpha(shade(col, 0.5), 0.7); c.lineWidth = w * 0.4;
    c.beginPath(); c.moveTo(h[0], h[1] - w * 0.2); c.lineTo(k[0], k[1] - w * 0.25); c.stroke();
  }
}
export function walk(c: Ctx, p: Pal, col: string, w: number, hx: number, hy: number, reach: number, ph: number, o: Pose, len = 1, stride = 7) {
  const d = o.air;
  const fx = (hx + reach * 1.2 + Math.sin(ph) * stride * o.moving) * (1 - d) + (hx + reach * 0.4) * d;
  const fy = -Math.max(0, Math.cos(ph)) * 6 * o.moving * (1 - d) + (hy + 15 * len) * d;
  const dir = reach >= 0 ? 1 : -1;
  limb(c, p, col, w, [hx, hy], [hx + (fx - hx) * 0.48 + dir * 1.5, hy + (fy - hy) * 0.16 - 5 * len], [fx, fy], dir);
}
/** Tapering curved horn, jaw or spike, with optional growth rings. */
export function horn(c: Ctx, p: Pal, col: string, x: number, y: number, cx: number, cy: number, tx: number, ty: number, b: number, ridges = 0) {
  const a = Math.atan2(cy - y, cx - x) + Math.PI / 2, ta = Math.atan2(ty - cy, tx - cx) + Math.PI / 2;
  const nx = Math.cos(a) * b, ny = Math.sin(a) * b, mx = ((Math.cos(a) + Math.cos(ta)) / 2) * b * 0.8, my = ((Math.sin(a) + Math.sin(ta)) / 2) * b * 0.8;
  const path = () => { c.beginPath(); c.moveTo(x + nx, y + ny); c.quadraticCurveTo(cx + mx, cy + my, tx, ty); c.quadraticCurveTo(cx - mx, cy - my, x - nx, y - ny); c.closePath(); };
  solid(c, p, col, Math.min(y, cy, ty) - b, Math.max(y, ty) + b, path, () => {
    c.strokeStyle = alpha(shade(col, -0.4), 0.6); c.lineWidth = 1.2;
    for (let i = 1; i <= ridges; i++) {
      const t = i * 0.13, q = 1 - t, X = q * q * x + 2 * q * t * cx + t * t * tx, Y = q * q * y + 2 * q * t * cy + t * t * ty;
      c.beginPath(); c.moveTo(X + mx, Y + my); c.lineTo(X - mx, Y - my); c.stroke();
    }
  }, { w: 1.9 });
}

/** Big lively eye. Compound eyes keep the insect's colour; the rest get a coloured ring. */
export function eye(c: Ctx, p: Pal, o: Pose, x: number, y: number, r: number, iris: string, compound?: string) {
  if (p.sil) { dot(c, p.body, x, y, r); return; }
  const shut = !o.dizzy && (o.t % 4.3 < 0.13 || o.hit > 0.6);
  ell(c, x, y, r, r * 1.08);
  if (compound) {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r * 1.1);
    g.addColorStop(0, shade(compound, 0.6)); g.addColorStop(0.55, compound); g.addColorStop(1, shade(compound, -0.35));
    c.fillStyle = g;
  } else c.fillStyle = '#FFFFFF';
  c.fill(); c.lineWidth = 1.8; c.strokeStyle = compound ? shade(compound, -0.6) : INK; c.stroke();
  c.strokeStyle = INK; c.lineCap = 'round';
  if (o.dizzy) {
    c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 26; i++) { const a = i * 0.55 + o.t * 8, q = (i / 26) * r * 0.8; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.stroke(); return;
  }
  if (shut) {
    dot(c, compound ? shade(compound, -0.05) : shade(p.body, 0.22), x, y, r, r * 1.08); c.lineWidth = 2; c.beginPath();
    if (o.hit > 0.6) { c.moveTo(x - r * 0.5, y - r * 0.5); c.lineTo(x + r * 0.4, y); c.lineTo(x - r * 0.5, y + r * 0.5); }
    else { c.moveTo(x - r * 0.7, y); c.quadraticCurveTo(x, y + r * 0.6, x + r * 0.7, y); }
    c.stroke(); return;
  }
  const L = (o.attack > 0 || o.windup > 0 ? 0.3 : 0.2) * r;
  if (!compound) dot(c, iris, x + L, y + r * 0.08, r * 0.66, r * 0.72);
  dot(c, INK, x + L * 1.1, y + r * 0.1, r * 0.46, r * 0.54);
  dot(c, '#FFFFFF', x + L - r * 0.2, y - r * 0.28, r * 0.25);
  dot(c, '#FFFFFF', x + L + r * 0.26, y + r * 0.36, r * 0.11);
  const brow = Math.max(o.windup, o.charge, o.attack > 0 ? 0.8 : 0);
  if (brow > 0.2) { // a determined eyelid
    c.save(); ell(c, x, y, r, r * 1.08); c.clip();
    c.beginPath(); c.moveTo(x - r * 1.3, y - r * 1.3); c.lineTo(x + r * 1.3, y - r * 1.3); c.lineTo(x + r * 1.3, y - r * 0.1); c.lineTo(x - r * 1.3, y - r * 0.75); c.closePath();
    c.fillStyle = compound ? shade(compound, -0.2) : shade(p.body, 0.15); c.fill(); c.lineWidth = 1.8; c.stroke(); c.restore();
  }
}
export function mouth(c: Ctx, p: Pal, o: Pose, x: number, y: number, s: number, cheek = true, dark = INK) {
  if (p.sil) return;
  c.strokeStyle = dark; c.lineWidth = 1.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  if (o.dizzy) { c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y); c.quadraticCurveTo(x + s / 2, y + s * 0.7, x + s, y); c.stroke(); }
  else if (o.hit > 0.3) { c.ellipse(x, y + 1, s * 0.45, s * 0.6, 0, 0, TAU); c.fillStyle = '#5A1A2A'; c.fill(); c.stroke(); }
  else if (o.attack > 0.05 || o.victory >= 0) {
    c.moveTo(x - s, y - s * 0.2); c.quadraticCurveTo(x, y, x + s, y - s * 0.35); c.quadraticCurveTo(x + s * 0.5, y + s * 1.3, x - s, y - s * 0.2); c.closePath();
    c.fillStyle = '#5A1A2A'; c.fill(); c.stroke(); dot(c, '#FF7A8A', x, y + s * 0.35, s * 0.4, s * 0.2);
  } else { c.moveTo(x - s, y - s * 0.25); c.quadraticCurveTo(x, y + s * 0.9, x + s, y - s * 0.4); c.stroke(); }
  if (cheek) dot(c, 'rgba(255,110,130,0.42)', x - s * 1.7, y - s * 0.3, s * 0.72, s * 0.46);
}
/** Soft tufted outline for bees and moths. */
export function fluff(c: Ctx, x: number, y: number, rx: number, ry: number, n: number, amp: number, rot = 0) {
  const ca = Math.cos(rot), sa = Math.sin(rot);
  const at = (t: number, k: number): P2 => { const X = Math.cos(t) * (rx + k), Y = Math.sin(t) * (ry + k); return [x + X * ca - Y * sa, y + X * sa + Y * ca]; };
  c.beginPath(); c.moveTo(...at(0, 0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(...at(((i - 0.5) / n) * TAU, amp * 2), ...at((i / n) * TAU, 0));
  c.closePath();
}
/** Clear wing with veins, a coloured wing spot and a soft sheen. */
export function wing(c: Ctx, p: Pal, x: number, y: number, len: number, wid: number, ang: number, spot?: string, far = false) {
  c.save(); c.translate(x, y); c.rotate(ang);
  const path = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.25, -wid * 0.9, len * 0.85, -wid * 1.15, len, -wid * 0.3); c.bezierCurveTo(len * 1.04, wid * 0.4, len * 0.45, wid * 0.85, 0, 0); c.closePath(); };
  path(); c.fillStyle = p.wing; c.fill();
  if (p.sil) { c.restore(); return; }
  c.save(); path(); c.clip();
  const g = c.createLinearGradient(0, -wid, len, wid), k = far ? 0.5 : 0.8;
  g.addColorStop(0, `rgba(255,255,255,${0.15 * k})`); g.addColorStop(0.5, `rgba(255,255,255,${0.6 * k})`); g.addColorStop(0.62, `rgba(255,220,250,${0.3 * k})`); g.addColorStop(1, `rgba(190,255,250,${0.35 * k})`);
  c.fillStyle = g; c.fillRect(0, -wid * 2, len * 1.1, wid * 4);
  c.strokeStyle = 'rgba(50,60,95,0.42)'; c.lineWidth = 0.8; c.beginPath();
  for (const v of [-0.55, -0.1, 0.35]) { c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, wid * v * 1.1, len, wid * (v * 0.5 - 0.15)); }
  for (let i = 2; i < 8; i++) { c.moveTo(len * i * 0.125, -wid); c.lineTo(len * (i * 0.125 + 0.05), wid); }
  c.stroke();
  if (spot) dot(c, spot, len * 0.84, -wid * 0.62, len * 0.07, wid * 0.15, 0.12);
  c.restore();
  path(); c.strokeStyle = 'rgba(48,56,92,0.75)'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}
