import type { BodyShape, DorsalShape, Extra, FishDef, Pattern, TailShape } from '../data/fish';
import { mulberry32 } from '../engine/rng';
import { rgba, shade, strHash } from './color';

/**
 * Original, procedurally drawn sea creatures. Every species is drawn from its `art` data:
 * generic fish are assembled from a body shape, tail, fins, pattern and extras, and special
 * creatures (seahorses, rays, eels, jellies, squid...) have their own drawing code.
 *
 * Drawing happens in "fish space": the body is about 1 unit long, centred on the origin,
 * facing +x. The caller positions, flips and scales it (see `drawFishAt`).
 */

type Ctx = CanvasRenderingContext2D;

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

interface Pal {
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

function palette(def: FishDef, sil?: string): Pal {
  const c = def.art.colors;
  if (sil) return { body: sil, belly: sil, fin: sil, accent: sil, line: sil, eyeWhite: sil, pupil: sil, glow: sil, sil: true };
  return {
    body: c.body,
    belly: c.belly,
    fin: c.fin,
    accent: c.accent,
    line: shade(c.body, -0.38),
    eyeWhite: '#FFFFFF',
    pupil: '#1B1530',
    glow: def.art.glow ?? c.accent,
    sil: false,
  };
}

/** Draws a fish at (x, y) in pixels, `px` pixels per world unit, facing `dir`. */
export function drawFishAt(ctx: Ctx, def: FishDef, x: number, y: number, px: number, dir: 1 | -1, tilt: number, opts: FishDrawOptions): void {
  const size = def.length * px;
  ctx.save();
  ctx.translate(x, y);
  const upright = def.art.form === 'jelly' || def.art.form === 'octopus' || def.art.form === 'seahorse' || def.art.form === 'kraken';
  if (!upright) ctx.rotate(tilt * dir);
  ctx.scale(size * dir, size);
  drawFish(ctx, def, opts);
  ctx.restore();
}

/** Draws in fish space (≈1 unit long). */
export function drawFish(ctx: Ctx, def: FishDef, opts: FishDrawOptions): void {
  const p = palette(def, opts.silhouette);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const translucent = def.art.translucent && !p.sil;
  const prevAlpha = ctx.globalAlpha;
  switch (def.art.form) {
    case 'fish':
      drawGeneric(ctx, def, p, opts, translucent);
      break;
    case 'puffer':
      drawPuffer(ctx, def, p, opts);
      break;
    case 'seahorse':
      drawSeahorse(ctx, p, opts);
      break;
    case 'seadragon':
      drawSeadragon(ctx, p, opts);
      break;
    case 'ray':
      drawRay(ctx, def, p, opts, translucent);
      break;
    case 'eel':
      drawEel(ctx, def, p, opts);
      break;
    case 'jelly':
      drawJelly(ctx, def, p, opts);
      break;
    case 'squid':
      drawSquid(ctx, p, opts);
      break;
    case 'octopus':
      drawOctopus(ctx, def, p, opts);
      break;
    case 'turtle':
      drawTurtle(ctx, p, opts);
      break;
    case 'mola':
      drawMola(ctx, p, opts);
      break;
    case 'whale':
      drawWhale(ctx, p, opts);
      break;
    case 'kraken':
      drawKraken(ctx, p, opts);
      break;
  }
  ctx.globalAlpha = prevAlpha;
}

// ---------------------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------------------

const LW = 0.024;

function outline(ctx: Ctx, p: Pal, w = LW) {
  if (p.sil) return;
  ctx.strokeStyle = p.line;
  ctx.lineWidth = w;
  ctx.stroke();
}

function blinkAmount(t: number, seed: number, still?: boolean): number {
  if (still) return 0;
  const period = 3.6 + (seed % 7) * 0.4;
  const ph = (t + (seed % 13) * 0.37) % period;
  return ph < 0.14 ? 1 - Math.abs(ph - 0.07) / 0.07 : 0;
}

type EyeStyle = 'cute' | 'big' | 'sleepy' | 'glow' | 'tiny';

function eye(ctx: Ctx, p: Pal, x: number, y: number, r: number, style: EyeStyle, blink: number, lookUp = 0) {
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
  ctx.fillStyle = p.pupil;
  ctx.beginPath();
  ctx.arc(x + r * 0.18, y - lookUp * r * 0.3, pr, 0, Math.PI * 2);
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

function smile(ctx: Ctx, p: Pal, x: number, y: number, w: number) {
  if (p.sil) return;
  ctx.strokeStyle = shade(p.body, -0.5);
  ctx.lineWidth = w * 0.28;
  ctx.beginPath();
  ctx.arc(x - w * 0.6, y - w * 0.5, w, Math.PI * 0.15, Math.PI * 0.55);
  ctx.stroke();
}

function cheeks(ctx: Ctx, p: Pal, x: number, y: number, r: number) {
  if (p.sil) return;
  ctx.fillStyle = 'rgba(255,110,150,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A thick tapered tube along a spine (eels, seahorses, tentacles). */
function tubePath(ctx: Ctx, pts: readonly (readonly [number, number])[], radii: readonly number[]) {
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

// ---------------------------------------------------------------------------------------
// Generic fish
// ---------------------------------------------------------------------------------------

interface Shape {
  h: number;
  b: number;
  nose: number;
  peak: number;
  tb: number;
}

const SHAPES: Record<Exclude<BodyShape, 'box'>, Shape> = {
  oval: { h: 0.25, b: 0.23, nose: 0.55, peak: 0.06, tb: 0.07 },
  round: { h: 0.33, b: 0.31, nose: 0.82, peak: 0.05, tb: 0.08 },
  slim: { h: 0.14, b: 0.13, nose: 0.45, peak: 0.12, tb: 0.05 },
  disc: { h: 0.37, b: 0.35, nose: 0.42, peak: 0.02, tb: 0.06 },
  tall: { h: 0.4, b: 0.42, nose: 0.48, peak: 0.04, tb: 0.05 },
  torpedo: { h: 0.17, b: 0.16, nose: 0.5, peak: 0.14, tb: 0.05 },
  diamond: { h: 0.34, b: 0.3, nose: 0.12, peak: -0.02, tb: 0.05 },
  blob: { h: 0.33, b: 0.37, nose: 0.92, peak: 0.12, tb: 0.09 },
  tadpole: { h: 0.25, b: 0.25, nose: 0.88, peak: 0.24, tb: 0.035 },
  arrow: { h: 0.11, b: 0.1, nose: 0.12, peak: 0.02, tb: 0.05 },
};

const TX = -0.36;

function shapeOf(body: BodyShape, hMul: number): Shape {
  if (body === 'box') return { h: 0.29 * hMul, b: 0.29 * hMul, nose: 1, peak: 0.05, tb: 0.08 };
  const s = SHAPES[body];
  return { ...s, h: s.h * hMul, b: s.b * hMul };
}

function bodyPath(ctx: Ctx, body: BodyShape, s: Shape) {
  ctx.beginPath();
  if (body === 'box') {
    const r = 0.11;
    ctx.roundRect(TX - 0.02, -s.h, 0.5 - TX + 0.02, s.h + s.b, r);
    return;
  }
  const { h, b, nose, peak, tb } = s;
  const front = 0.5 - peak;
  const back = peak - TX;
  ctx.moveTo(0.5, 0);
  ctx.bezierCurveTo(0.5, -h * nose, peak + front * 0.5, -h, peak, -h);
  ctx.bezierCurveTo(peak - back * 0.5, -h, TX + 0.06, -tb * 1.6, TX, -tb);
  ctx.lineTo(TX, tb);
  ctx.bezierCurveTo(TX + 0.06, tb * 1.6, peak - back * 0.5, b, peak, b);
  ctx.bezierCurveTo(peak + front * 0.5, b, 0.5, b * nose, 0.5, 0);
  ctx.closePath();
}

/** Approximate top edge of the body at x (negative y). */
function topAt(s: Shape, x: number): number {
  const span = x < s.peak ? s.peak - TX : 0.5 - s.peak;
  const u = (x - s.peak) / span;
  return -Math.max(s.tb, s.h * Math.sqrt(Math.max(0, 1 - u * u)));
}
function botAt(s: Shape, x: number): number {
  const span = x < s.peak ? s.peak - TX : 0.5 - s.peak;
  const u = (x - s.peak) / span;
  return Math.max(s.tb, s.b * Math.sqrt(Math.max(0, 1 - u * u)));
}

function tail(ctx: Ctx, kind: TailShape, s: Shape, p: Pal, wag: number, t: number) {
  if (kind === 'none') return;
  const th = Math.min(0.3, Math.max(0.12, Math.max(s.h, s.b) * 0.85 + 0.05));
  ctx.save();
  ctx.translate(TX + 0.02, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  switch (kind) {
    case 'fan':
      ctx.moveTo(0.02, -s.tb * 0.9);
      ctx.quadraticCurveTo(-0.12, -th * 0.6, -0.24, -th);
      ctx.quadraticCurveTo(-0.19, 0, -0.24, th);
      ctx.quadraticCurveTo(-0.12, th * 0.6, 0.02, s.tb * 0.9);
      break;
    case 'fork':
      ctx.moveTo(0.02, -s.tb * 0.8);
      ctx.quadraticCurveTo(-0.12, -th * 0.5, -0.27, -th * 1.05);
      ctx.quadraticCurveTo(-0.17, -th * 0.2, -0.13, 0);
      ctx.quadraticCurveTo(-0.17, th * 0.2, -0.27, th * 1.05);
      ctx.quadraticCurveTo(-0.12, th * 0.5, 0.02, s.tb * 0.8);
      break;
    case 'round':
      ctx.moveTo(0.02, -s.tb);
      ctx.bezierCurveTo(-0.1, -th * 1.05, -0.26, -th * 0.7, -0.24, 0);
      ctx.bezierCurveTo(-0.26, th * 0.7, -0.1, th * 1.05, 0.02, s.tb);
      break;
    case 'lyre':
      ctx.moveTo(0.02, -s.tb * 0.8);
      ctx.bezierCurveTo(-0.1, -th * 0.6, -0.22, -th * 1.1, -0.42, -th * 1.25);
      ctx.quadraticCurveTo(-0.2, -th * 0.4, -0.15, 0);
      ctx.quadraticCurveTo(-0.2, th * 0.4, -0.42, th * 1.25);
      ctx.bezierCurveTo(-0.22, th * 1.1, -0.1, th * 0.6, 0.02, s.tb * 0.8);
      break;
    case 'pointy':
      ctx.moveTo(0.02, -s.tb);
      ctx.quadraticCurveTo(-0.12, -s.tb * 0.6, -0.3, 0);
      ctx.quadraticCurveTo(-0.12, s.tb * 0.6, 0.02, s.tb);
      break;
    case 'flowing': {
      const w1 = Math.sin(t * 3) * 0.05;
      const w2 = Math.sin(t * 3 + 1.4) * 0.06;
      ctx.moveTo(0.02, -s.tb);
      ctx.bezierCurveTo(-0.15, -th * 1.2, -0.38, -th * 1.3 + w1, -0.5, -th * 0.8 + w2);
      ctx.quadraticCurveTo(-0.38, -th * 0.2 + w1, -0.48, 0.02 + w2);
      ctx.quadraticCurveTo(-0.38, th * 0.3 + w2, -0.5, th * 0.85 + w1);
      ctx.bezierCurveTo(-0.38, th * 1.3 + w2, -0.15, th * 1.2, 0.02, s.tb);
      break;
    }
    case 'crescent':
      ctx.moveTo(0.02, -s.tb * 0.8);
      ctx.quadraticCurveTo(-0.1, -th * 0.6, -0.2, -th * 1.15);
      ctx.quadraticCurveTo(-0.22, -th * 0.4, -0.08, 0);
      ctx.quadraticCurveTo(-0.22, th * 0.4, -0.2, th * 1.15);
      ctx.quadraticCurveTo(-0.1, th * 0.6, 0.02, s.tb * 0.8);
      break;
  }
  ctx.closePath();
  ctx.fillStyle = p.fin;
  ctx.fill();
  if (!p.sil) {
    // fin rays
    ctx.strokeStyle = rgba(shade(p.fin, -0.35), 0.5);
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(0, i * s.tb * 0.25);
      ctx.lineTo(-0.16, i * th * 0.32);
    }
    ctx.stroke();
  }
  outline(ctx, p, LW * 0.8);
  ctx.restore();
}

function dorsal(ctx: Ctx, kind: DorsalShape, s: Shape, p: Pal, t: number) {
  if (kind === 'none') return;
  const y0 = (x: number) => topAt(s, x) + 0.03;
  const flutter = Math.sin(t * 4) * 0.01;
  ctx.beginPath();
  switch (kind) {
    case 'small':
      ctx.moveTo(0.12, y0(0.12));
      ctx.quadraticCurveTo(0.02, y0(0.02) - 0.12, -0.08 + flutter, y0(-0.08) - 0.1);
      ctx.quadraticCurveTo(-0.08, y0(-0.08) - 0.03, -0.12, y0(-0.12));
      break;
    case 'sail':
      ctx.moveTo(0.2, y0(0.2));
      ctx.bezierCurveTo(0.12, y0(0.1) - 0.2, -0.12, y0(-0.1) - 0.24 + flutter, -0.26, y0(-0.26) - 0.06);
      ctx.lineTo(-0.28, y0(-0.28));
      break;
    case 'tall':
      ctx.moveTo(0.16, y0(0.16));
      ctx.quadraticCurveTo(0.02, y0(0) - 0.25, -0.24 + flutter, y0(-0.1) - 0.38);
      ctx.quadraticCurveTo(-0.16, y0(-0.15) - 0.1, -0.24, y0(-0.24));
      break;
    case 'spiky': {
      const n = 6;
      ctx.moveTo(0.22, y0(0.22));
      for (let i = 0; i < n; i++) {
        const x = 0.22 - (i + 0.5) * (0.5 / n);
        const xb = 0.22 - (i + 1) * (0.5 / n);
        ctx.lineTo(x + flutter, y0(x) - 0.17 + (i % 2) * 0.03);
        ctx.lineTo(xb, y0(xb) - 0.05);
      }
      ctx.lineTo(-0.28, y0(-0.28));
      break;
    }
    case 'frill': {
      ctx.moveTo(0.2, y0(0.2));
      const n = 4;
      for (let i = 0; i < n; i++) {
        const xa = 0.2 - (i / n) * 0.46;
        const xb = 0.2 - ((i + 1) / n) * 0.46;
        ctx.quadraticCurveTo((xa + xb) / 2 + flutter, y0((xa + xb) / 2) - 0.16, xb, y0(xb) - 0.03);
      }
      ctx.lineTo(-0.26, y0(-0.26));
      break;
    }
    case 'long':
      ctx.moveTo(0.22, y0(0.22));
      ctx.bezierCurveTo(0.1, y0(0.1) - 0.1, -0.2, y0(-0.2) - 0.1 + flutter, -0.34, y0(-0.34) - 0.02);
      ctx.lineTo(-0.34, y0(-0.34));
      break;
  }
  ctx.closePath();
  ctx.fillStyle = p.fin;
  ctx.fill();
  outline(ctx, p, LW * 0.8);
  // Matching fin underneath for tall and sail fins.
  if (kind === 'tall' || kind === 'sail') {
    const yb = (x: number) => botAt(s, x) - 0.03;
    ctx.beginPath();
    ctx.moveTo(0.04, yb(0.04));
    ctx.quadraticCurveTo(-0.08, yb(-0.08) + (kind === 'tall' ? 0.3 : 0.14), -0.24 - flutter, yb(-0.14) + (kind === 'tall' ? 0.34 : 0.1));
    ctx.quadraticCurveTo(-0.18, yb(-0.2) + 0.05, -0.26, yb(-0.26));
    ctx.closePath();
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, LW * 0.8);
  }
}

function pectoral(ctx: Ctx, s: Shape, p: Pal, t: number, effort: number) {
  const flap = Math.sin(t * (6 + effort * 6)) * 0.35;
  const x = 0.1;
  const y = Math.min(0.06, botAt(s, x) * 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5 + flap);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-0.05, -0.07, -0.16, -0.02);
  ctx.quadraticCurveTo(-0.12, 0.05, 0, 0.02);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.fin : rgba(p.fin, 0.92);
  ctx.fill();
  outline(ctx, p, LW * 0.6);
  ctx.restore();
}

function patternFill(ctx: Ctx, pattern: Pattern, s: Shape, p: Pal, seed: number, t: number) {
  const rng = mulberry32(seed);
  const H = Math.max(s.h, s.b);
  switch (pattern) {
    case 'none':
      return;
    case 'bands': {
      const xs = [0.27, 0.02, -0.24];
      for (const x of xs) {
        ctx.beginPath();
        ctx.moveTo(x + 0.03, -H - 0.1);
        ctx.quadraticCurveTo(x + 0.09, 0, x + 0.03, H + 0.1);
        ctx.lineTo(x - 0.05, H + 0.1);
        ctx.quadraticCurveTo(x + 0.01, 0, x - 0.05, -H - 0.1);
        ctx.closePath();
        ctx.fillStyle = p.accent;
        ctx.fill();
        ctx.strokeStyle = shade(p.body, -0.55);
        ctx.lineWidth = 0.018;
        ctx.stroke();
      }
      return;
    }
    case 'stripes': {
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = H * 0.18;
      for (const k of [-0.25, 0.12]) {
        ctx.beginPath();
        ctx.moveTo(0.45, k * H);
        ctx.quadraticCurveTo(0.05, k * H - 0.03, -0.38, k * H * 0.4);
        ctx.stroke();
      }
      return;
    }
    case 'spots':
    case 'dots': {
      const n = pattern === 'spots' ? 9 : 18;
      ctx.fillStyle = p.accent;
      for (let i = 0; i < n; i++) {
        const x = -0.32 + rng() * 0.68;
        const y = (rng() * 2 - 1) * H * 0.85;
        const r = pattern === 'spots' ? 0.03 + rng() * 0.035 : 0.016 + rng() * 0.01;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    case 'speckle': {
      ctx.fillStyle = rgba(p.accent, 0.55);
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.arc(-0.34 + rng() * 0.78, (rng() * 2 - 1) * H, 0.01 + rng() * 0.014, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    case 'scales': {
      ctx.strokeStyle = rgba(p.accent, 0.55);
      ctx.lineWidth = 0.012;
      const step = 0.075;
      for (let x = 0.24; x > -0.36; x -= step) {
        for (let y = -H; y < H; y += step) {
          const off = (Math.round((0.24 - x) / step) % 2) * step * 0.5;
          ctx.beginPath();
          ctx.arc(x, y + off, step * 0.55, Math.PI * 0.6, Math.PI * 1.4);
          ctx.stroke();
        }
      }
      return;
    }
    case 'rainbow': {
      const cols = [p.accent, p.belly, p.fin, p.body];
      const bandH = (H * 2) / 5;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = rgba(cols[i], 0.55);
        ctx.fillRect(-0.6, -H + bandH * (i + 0.7), 1.2, bandH * 0.7);
      }
      return;
    }
    case 'facets': {
      for (let i = 0; i < 10; i++) {
        const x = -0.3 + rng() * 0.66;
        const y = (rng() * 2 - 1) * H * 0.8;
        const r = 0.06 + rng() * 0.06;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r * 0.8, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r * 0.8, y);
        ctx.closePath();
        ctx.fillStyle = rgba(i % 2 ? '#ffffff' : p.accent, 0.3 + 0.15 * Math.sin(t * 2 + i));
        ctx.fill();
      }
      return;
    }
    case 'swirl': {
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 0.028;
      for (let i = 0; i < 4; i++) {
        const x = 0.2 - i * 0.16;
        const y = (i % 2 ? 0.08 : -0.08) * H * 3;
        ctx.beginPath();
        ctx.arc(x, y, 0.06, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 0.08, y + 0.1);
        ctx.quadraticCurveTo(x, y + 0.2, x + 0.08, y + 0.12);
        ctx.stroke();
      }
      return;
    }
    case 'eyespot': {
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(0.33, -H - 0.1);
      ctx.lineTo(0.25, -H - 0.1);
      ctx.lineTo(0.23, H + 0.1);
      ctx.lineTo(0.31, H + 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.18, -H * 0.35, 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(-0.18, -H * 0.35, 0.05, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case 'zigzag': {
      ctx.strokeStyle = rgba(p.accent, 0.8);
      ctx.lineWidth = 0.02;
      for (let x = 0.2; x > -0.34; x -= 0.09) {
        ctx.beginPath();
        ctx.moveTo(x, -H * 0.7);
        ctx.lineTo(x - 0.04, -H * 0.1);
        ctx.lineTo(x, H * 0.3);
        ctx.stroke();
      }
      return;
    }
    case 'mask': {
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(0.3, -H * 0.55);
      ctx.bezierCurveTo(0.1, -H * 1.1, -0.2, -H * 0.9, -0.36, -H * 0.2);
      ctx.bezierCurveTo(-0.22, -H * 0.5, -0.05, -H * 0.15, 0.06, H * 0.05);
      ctx.bezierCurveTo(0.12, -H * 0.3, 0.25, -H * 0.2, 0.3, -H * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(p.body, 0.9);
      ctx.beginPath();
      ctx.ellipse(-0.05, -H * 0.45, 0.08, 0.04, -0.2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
  }
}

function drawGeneric(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions, translucent?: boolean) {
  const art = def.art;
  const body = art.body ?? 'oval';
  const s = shapeOf(body, art.h ?? 1);
  const t = opts.t;
  const effort = opts.effort ?? 0.3;
  const seed = strHash(def.id);
  const extras = new Set<Extra>(art.extras ?? []);
  const wag = Math.sin(t * (5 + effort * 7) + (seed % 10)) * (0.16 + effort * 0.12);

  if (translucent) ctx.globalAlpha *= 0.62;

  if (extras.has('spines') && !p.sil) {
    ctx.strokeStyle = p.fin;
    ctx.lineWidth = 0.02;
    for (let i = 0; i < 7; i++) {
      const a = -0.4 - i * 0.28 + Math.sin(t * 2 + i) * 0.05;
      ctx.beginPath();
      ctx.moveTo(0.08, 0.04);
      ctx.lineTo(0.08 + Math.cos(a + Math.PI) * 0.45, 0.04 - Math.sin(a + Math.PI) * 0.4);
      ctx.stroke();
    }
  }
  if (extras.has('leafy')) {
    ctx.fillStyle = p.sil ? p.fin : '#5DBB4A';
    for (let i = 0; i < 5; i++) {
      const x = 0.15 - i * 0.12;
      ctx.save();
      ctx.translate(x, topAt(s, x));
      ctx.rotate(-0.6 + Math.sin(t * 2 + i) * 0.15);
      ctx.beginPath();
      ctx.ellipse(-0.04, -0.12, 0.05, 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  tail(ctx, art.tail ?? 'fan', s, p, wag, t);
  dorsal(ctx, art.dorsal ?? 'small', s, p, t);

  // Body
  bodyPath(ctx, body, s);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    bodyPath(ctx, body, s);
    ctx.clip();
    // belly
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0.05, s.b * 0.95, 0.55, s.b * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    patternFill(ctx, art.pattern ?? 'none', s, p, seed, t);
    // top highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(0.08, -s.h * 0.55, 0.3, s.h * 0.28, -0.05, 0, Math.PI * 2);
    ctx.fill();
    if (translucent) {
      // little skeleton
      ctx.strokeStyle = rgba(shade(p.body, -0.3), 0.6);
      ctx.lineWidth = 0.014;
      ctx.beginPath();
      ctx.moveTo(0.3, 0);
      ctx.lineTo(-0.36, 0);
      for (let x = 0.2; x > -0.34; x -= 0.07) {
        ctx.moveTo(x, -Math.abs(topAt(s, x)) * 0.7);
        ctx.lineTo(x - 0.03, botAt(s, x) * 0.7);
      }
      ctx.stroke();
      ctx.fillStyle = rgba('#FF6B8A', 0.7);
      ctx.beginPath();
      ctx.arc(0.16, s.b * 0.35, 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  bodyPath(ctx, body, s);
  outline(ctx, p);

  if (extras.has('glowDots') && !p.sil) {
    ctx.fillStyle = p.glow;
    for (let i = 0; i < 6; i++) {
      const x = 0.28 - i * 0.11;
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3 + i);
      ctx.beginPath();
      ctx.arc(x, botAt(s, x) * 0.7, 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = translucent ? 0.62 : 1;
  }

  pectoral(ctx, s, p, t, effort);

  // Head features
  const blink = blinkAmount(t, seed, opts.still);
  const ex = body === 'tadpole' ? 0.3 : body === 'box' ? 0.3 : 0.29;
  const eyY = -Math.min(s.h, 0.3) * 0.3 - 0.01;
  const style = art.eye ?? 'cute';
  const er = style === 'big' ? 0.078 : style === 'tiny' ? 0.05 : 0.064;

  if (extras.has('glassHead') && !p.sil) {
    ctx.fillStyle = 'rgba(200,255,230,0.25)';
    ctx.strokeStyle = 'rgba(220,255,240,0.7)';
    ctx.lineWidth = 0.015;
    ctx.beginPath();
    ctx.ellipse(0.27, -s.h * 0.7, 0.2, 0.17, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // green tube eyes looking up
    ctx.fillStyle = p.glow;
    ctx.beginPath();
    ctx.ellipse(0.26, -s.h * 0.75, 0.035, 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (extras.has('tubeEyes')) {
    eye(ctx, p, ex, eyY - 0.02, er, style, blink, 1);
  } else {
    eye(ctx, p, ex, eyY, er, style, blink);
  }

  if (extras.has('cheeks')) cheeks(ctx, p, ex + 0.02, eyY + 0.1, 0.045);
  if (extras.has('beak') && !p.sil) {
    ctx.fillStyle = '#F4F1E8';
    ctx.beginPath();
    ctx.moveTo(0.42, -0.08);
    ctx.quadraticCurveTo(0.56, -0.02, 0.5, 0.06);
    ctx.quadraticCurveTo(0.44, 0.05, 0.4, 0.02);
    ctx.closePath();
    ctx.fill();
    outline(ctx, p, LW * 0.6);
  }
  if (extras.has('bigMouth') && !p.sil) {
    ctx.fillStyle = '#1B1530';
    ctx.beginPath();
    ctx.moveTo(0.5, -0.02);
    ctx.quadraticCurveTo(0.34, 0.06, 0.3, 0.1);
    ctx.quadraticCurveTo(0.42, 0.16, 0.5, 0.1);
    ctx.closePath();
    ctx.fill();
  }
  if (extras.has('fangs') && !p.sil) {
    ctx.fillStyle = '#ffffff';
    for (const [x, up] of [
      [0.47, 1],
      [0.41, 1],
      [0.44, -1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x - 0.015, up > 0 ? 0 : 0.1);
      ctx.lineTo(x + 0.015, up > 0 ? 0 : 0.1);
      ctx.lineTo(x, up > 0 ? 0.07 : 0.035);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (extras.has('bigLips') && !p.sil) {
    ctx.fillStyle = shade(p.body, 0.25);
    ctx.beginPath();
    ctx.ellipse(0.5, 0.02, 0.035, 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, p, LW * 0.6);
  } else if (!extras.has('bigMouth') && !extras.has('beak')) {
    smile(ctx, p, 0.47, 0.04, 0.045);
  }
  if (extras.has('whiskers') && !p.sil) {
    ctx.strokeStyle = shade(p.fin, -0.2);
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(0.44, 0.08);
    ctx.quadraticCurveTo(0.5, 0.2, 0.42, 0.28 + Math.sin(t * 2) * 0.02);
    ctx.moveTo(0.4, 0.09);
    ctx.quadraticCurveTo(0.42, 0.22, 0.34, 0.27);
    ctx.stroke();
  }
  if (extras.has('barbel')) {
    ctx.strokeStyle = p.sil ? p.body : shade(p.body, 0.2);
    ctx.lineWidth = 0.014;
    const sway = Math.sin(t * 1.8) * 0.06;
    ctx.beginPath();
    ctx.moveTo(0.42, 0.08);
    ctx.bezierCurveTo(0.44, 0.35, 0.3 + sway, 0.45, 0.36 + sway, 0.58);
    ctx.stroke();
    if (!p.sil) {
      ctx.fillStyle = rgba(p.glow, 0.35);
      ctx.beginPath();
      ctx.arc(0.36 + sway, 0.6, 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.glow;
      ctx.beginPath();
      ctx.arc(0.36 + sway, 0.6, 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (extras.has('lure')) {
    const sway = Math.sin(t * 2.2) * 0.05;
    const bx = 0.62 + sway;
    const by = -s.h - 0.22;
    ctx.strokeStyle = p.sil ? p.body : shade(p.body, -0.1);
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(0.2, -s.h * 0.85);
    ctx.quadraticCurveTo(0.35, -s.h - 0.35, bx, by);
    ctx.stroke();
    if (!p.sil) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 4);
      ctx.fillStyle = rgba(p.glow, 0.28 * pulse);
      ctx.beginPath();
      ctx.arc(bx, by, 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.glow;
    }
    ctx.beginPath();
    ctx.arc(bx, by, 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  if (extras.has('antenna') && !p.sil) {
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(0.48, -0.03);
    ctx.lineTo(0.6, -0.05);
    ctx.stroke();
  }
  if (extras.has('crown')) {
    const cx = 0.12;
    const cy = topAt(s, cx) + 0.02;
    ctx.fillStyle = p.sil ? p.body : '#FFD43B';
    ctx.beginPath();
    ctx.moveTo(cx - 0.1, cy);
    ctx.lineTo(cx - 0.11, cy - 0.12);
    ctx.lineTo(cx - 0.05, cy - 0.06);
    ctx.lineTo(cx, cy - 0.15);
    ctx.lineTo(cx + 0.05, cy - 0.06);
    ctx.lineTo(cx + 0.11, cy - 0.12);
    ctx.lineTo(cx + 0.1, cy);
    ctx.closePath();
    ctx.fill();
    if (!p.sil) {
      ctx.strokeStyle = '#C98A00';
      ctx.lineWidth = 0.014;
      ctx.stroke();
      ctx.fillStyle = '#FF4F7E';
      ctx.beginPath();
      ctx.arc(cx, cy - 0.04, 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (extras.has('horn')) {
    ctx.fillStyle = p.sil ? p.body : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0.36, -s.h * 0.75);
    ctx.lineTo(0.72, -s.h - 0.18);
    ctx.lineTo(0.42, -s.h * 0.45);
    ctx.closePath();
    ctx.fill();
    if (!p.sil) {
      ctx.strokeStyle = '#C38BFF';
      ctx.lineWidth = 0.012;
      ctx.beginPath();
      for (let i = 1; i < 4; i++) {
        const u = i / 4;
        ctx.moveTo(0.36 + u * 0.36 - 0.02, -s.h * 0.75 + u * (-0.18 - s.h * 0.25) + 0.03);
        ctx.lineTo(0.36 + u * 0.36 + 0.03, -s.h * 0.75 + u * (-0.18 - s.h * 0.25) - 0.02);
      }
      ctx.stroke();
    }
  }
  if (extras.has('crest')) {
    ctx.fillStyle = p.sil ? p.fin : rgba(p.fin, 0.85);
    const w = Math.sin(t * 2.5) * 0.04;
    ctx.beginPath();
    ctx.moveTo(0.3, -s.h * 0.85);
    ctx.bezierCurveTo(0.2, -s.h - 0.3, -0.1, -s.h - 0.35 + w, -0.3, -s.h - 0.15 + w);
    ctx.quadraticCurveTo(-0.05, -s.h - 0.12, 0.18, -s.h * 0.92);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------------------
// Special creatures
// ---------------------------------------------------------------------------------------

function drawPuffer(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const inf = opts.inflate ?? 0;
  const r = 0.3 + inf * 0.14;
  const geode = def.art.variant === 'geode';
  const seed = strHash(def.id);
  // tail
  ctx.save();
  ctx.translate(-r + 0.02, 0);
  ctx.rotate(Math.sin(t * 7) * 0.25);
  ctx.beginPath();
  ctx.moveTo(0, -0.05);
  ctx.quadraticCurveTo(-0.14, -0.14, -0.17, -0.1);
  ctx.quadraticCurveTo(-0.12, 0, -0.17, 0.1);
  ctx.quadraticCurveTo(-0.14, 0.14, 0, 0.05);
  ctx.closePath();
  ctx.fillStyle = p.fin;
  ctx.fill();
  outline(ctx, p, LW * 0.8);
  ctx.restore();
  // spikes
  if (inf > 0.05 || geode) {
    const k = geode ? 1 : inf;
    ctx.fillStyle = geode && !p.sil ? p.accent : shade(p.body, -0.15);
    const n = geode ? 7 : 18;
    for (let i = 0; i < n; i++) {
      const a = geode ? -Math.PI * 0.85 + (i / (n - 1)) * Math.PI * 0.7 : (i / n) * Math.PI * 2;
      const len = (geode ? 0.14 + (i % 3) * 0.04 : 0.08) * k;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.12) * r * 0.95, Math.sin(a - 0.12) * r * 0.95);
      ctx.lineTo(Math.cos(a) * (r + len), Math.sin(a) * (r + len));
      ctx.lineTo(Math.cos(a + 0.12) * r * 0.95, Math.sin(a + 0.12) * r * 0.95);
      ctx.closePath();
      ctx.fill();
      if (geode && !p.sil) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.01;
        ctx.stroke();
      }
    }
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * (0.92 + inf * 0.08), 0, 0, Math.PI * 2);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.75, r * 1.1, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    const rng = mulberry32(seed);
    ctx.fillStyle = rgba(p.accent, geode ? 0.5 : 0.7);
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * r * 0.8;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d - r * 0.2, 0.025 + rng() * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.5, r * 0.5, r * 0.25, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * (0.92 + inf * 0.08), 0, 0, Math.PI * 2);
  outline(ctx, p);
  // fin
  ctx.save();
  ctx.translate(0.02, 0.05);
  ctx.rotate(0.6 + Math.sin(t * 10) * 0.4);
  ctx.beginPath();
  ctx.ellipse(-0.06, 0, 0.07, 0.035, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.fin;
  ctx.fill();
  outline(ctx, p, LW * 0.6);
  ctx.restore();
  eye(ctx, p, r * 0.45, -r * 0.3, 0.075 + inf * 0.01, 'big', blinkAmount(t, seed, opts.still));
  if (!p.sil) {
    // little "o" mouth when puffed, smile otherwise
    if (inf > 0.5) {
      ctx.fillStyle = shade(p.body, -0.45);
      ctx.beginPath();
      ctx.ellipse(r * 0.95, r * 0.12, 0.025, 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    } else smile(ctx, p, r * 0.9, r * 0.1, 0.045);
    cheeks(ctx, p, r * 0.55, r * 0.05, 0.05);
  }
}

function drawSeahorse(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const curl = Math.sin(t * 1.4) * 0.02;
  const pts: [number, number][] = [
    [0.16, -0.38],
    [0.04, -0.3],
    [0.08, -0.13],
    [0.1, 0.04],
    [0.02, 0.2],
    [-0.08, 0.3],
    [-0.06 + curl, 0.41],
    [0.03 + curl, 0.42],
    [0.05 + curl, 0.35],
  ];
  const radii = [0.09, 0.075, 0.115, 0.125, 0.085, 0.06, 0.042, 0.03, 0.02];
  // dorsal fin
  ctx.save();
  ctx.translate(-0.04, -0.02);
  ctx.beginPath();
  ctx.moveTo(0, -0.1);
  ctx.quadraticCurveTo(-0.16 + Math.sin(t * 9) * 0.02, -0.04, -0.12, 0.1);
  ctx.lineTo(0.02, 0.08);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.fin : rgba(p.fin, 0.9);
  ctx.fill();
  outline(ctx, p, LW * 0.6);
  ctx.restore();
  // snout
  ctx.beginPath();
  ctx.moveTo(0.2, -0.42);
  ctx.lineTo(0.4, -0.37);
  ctx.lineTo(0.4, -0.32);
  ctx.lineTo(0.2, -0.32);
  ctx.closePath();
  ctx.fillStyle = p.body;
  ctx.fill();
  outline(ctx, p, LW * 0.8);
  tubePath(ctx, pts, radii);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0.17, 0.0, 0.08, 0.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(p.accent, 0.6);
    ctx.lineWidth = 0.014;
    for (let y = -0.25; y < 0.35; y += 0.06) {
      ctx.beginPath();
      ctx.moveTo(-0.2, y);
      ctx.lineTo(0.3, y + 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }
  tubePath(ctx, pts, radii);
  outline(ctx, p);
  // crest
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.moveTo(0.08, -0.45);
  ctx.lineTo(0.1, -0.53);
  ctx.lineTo(0.14, -0.47);
  ctx.lineTo(0.17, -0.53);
  ctx.lineTo(0.19, -0.45);
  ctx.closePath();
  ctx.fill();
  eye(ctx, p, 0.17, -0.39, 0.052, 'cute', blinkAmount(t, 3, opts.still));
  cheeks(ctx, p, 0.2, -0.33, 0.03);
}

function drawSeadragon(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const pts: [number, number][] = [];
  const radii: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const x = 0.32 - u * 0.82;
    pts.push([x, Math.sin(u * 3 - t * 1.5) * 0.03 + u * u * 0.1]);
    radii.push(0.075 * (1 - u * 0.85) + (u > 0.1 && u < 0.45 ? 0.03 : 0));
  }
  // leaves
  const leaf = (x: number, y: number, a: number, len: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.sin(t * 2 + x * 9) * 0.18);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -0.05, len, 0);
    ctx.quadraticCurveTo(len * 0.5, 0.05, 0, 0);
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, LW * 0.5);
    ctx.restore();
  };
  for (let i = 1; i <= 8; i++) {
    const [x, y] = pts[i];
    leaf(x, y - radii[i], -Math.PI / 2 - 0.4 + (i % 2) * 0.5, 0.15 + (i % 3) * 0.04);
    leaf(x, y + radii[i], Math.PI / 2 + 0.3 - (i % 2) * 0.5, 0.13 + (i % 2) * 0.05);
  }
  // snout
  ctx.beginPath();
  ctx.moveTo(0.3, -0.04);
  ctx.lineTo(0.52, -0.01);
  ctx.lineTo(0.52, 0.025);
  ctx.lineTo(0.3, 0.04);
  ctx.closePath();
  ctx.fillStyle = p.body;
  ctx.fill();
  outline(ctx, p, LW * 0.7);
  tubePath(ctx, pts, radii);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = p.belly;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(0.2 - i * 0.1, 0.02 + i * 0.01, 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  tubePath(ctx, pts, radii);
  outline(ctx, p);
  eye(ctx, p, 0.27, -0.02, 0.045, 'cute', blinkAmount(t, 5, opts.still));
}

function drawRay(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions, translucent?: boolean) {
  const t = opts.t;
  const flap = Math.sin(t * 2.4);
  const wy = 0.46 + flap * 0.07;
  const tipX = -0.06 + flap * 0.03;
  // tail
  ctx.strokeStyle = p.sil ? p.body : shade(p.body, -0.2);
  ctx.lineWidth = 0.025;
  ctx.beginPath();
  ctx.moveTo(-0.3, 0);
  ctx.bezierCurveTo(-0.5, Math.sin(t * 3) * 0.05, -0.65, -Math.sin(t * 3 + 1) * 0.06, -0.85, Math.sin(t * 3 + 2) * 0.04);
  ctx.stroke();
  if (translucent) ctx.globalAlpha *= 0.7;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0.42, 0);
    ctx.bezierCurveTo(0.35, -0.12, 0.15, -wy * 0.7, tipX, -wy);
    ctx.bezierCurveTo(-0.12, -wy * 0.6, -0.24, -0.14, -0.32, 0);
    ctx.bezierCurveTo(-0.24, 0.14, -0.12, wy * 0.6, tipX, wy);
    ctx.bezierCurveTo(0.15, wy * 0.7, 0.35, 0.12, 0.42, 0);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    path();
    ctx.clip();
    if (def.art.variant === 'prism') {
      const cols = ['#FF9BE6', '#FFE07A', '#7FE7FF', '#9C7BFF'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = rgba(cols[i], 0.35);
        ctx.beginPath();
        ctx.moveTo(0.42, 0);
        ctx.lineTo(tipX - 0.1 + i * 0.1, -wy);
        ctx.lineTo(tipX + i * 0.1, wy);
        ctx.closePath();
        ctx.fill();
      }
    }
    patternFill(ctx, def.art.pattern ?? 'spots', { h: 0.4, b: 0.4, nose: 0.5, peak: 0, tb: 0.05 }, p, strHash(def.id), t);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(0.05, 0, 0.22, 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  path();
  outline(ctx, p);
  const b = blinkAmount(t, 9, opts.still);
  eye(ctx, p, 0.22, -0.09, 0.045, 'cute', b);
  eye(ctx, p, 0.22, 0.09, 0.045, 'cute', b);
  smile(ctx, p, 0.38, 0.03, 0.035);
}

function drawEel(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const v = def.art.variant ?? 'moray';
  const thick = v === 'serpent' || v === 'dragon' ? 0.115 : v === 'oarfish' ? 0.075 : v === 'gulper' ? 0.058 : 0.088;
  const N = 18;
  const pts: [number, number][] = [];
  const radii: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = 0.46 - u * 0.96;
    const amp = 0.02 + u * 0.08;
    pts.push([x, Math.sin(u * 7 - t * 4.5) * amp]);
    const head = v === 'gulper' && u < 0.2 ? 0.06 * (1 - u / 0.2) : 0;
    radii.push(thick * (u < 0.1 ? 0.8 + u * 2 : 1 - (u - 0.1) * 0.95) + head);
  }
  // fins along the back
  if (v === 'oarfish' || v === 'serpent' || v === 'dragon' || v === 'moray') {
    ctx.fillStyle = p.fin;
    ctx.beginPath();
    const first = v === 'moray' ? 3 : 1;
    ctx.moveTo(pts[first][0], pts[first][1] - radii[first] * 0.6);
    for (let i = first; i <= N - 1; i++) {
      const [x, y] = pts[i];
      const h = v === 'moray' ? 0.03 : v === 'dragon' ? (i % 2 ? 0.09 : 0.03) : 0.07 + Math.sin(t * 6 - i) * 0.02;
      ctx.lineTo(x, y - radii[i] - h * (1 - i / N));
    }
    for (let i = N - 1; i >= first; i--) ctx.lineTo(pts[i][0], pts[i][1] - radii[i] * 0.6);
    ctx.closePath();
    ctx.fill();
    outline(ctx, p, LW * 0.6);
  }
  if (v === 'serpent' && !p.sil) {
    // aurora frills under the body
    for (let i = 3; i < N - 2; i += 2) {
      const [x, y] = pts[i];
      ctx.fillStyle = rgba(i % 4 === 1 ? p.fin : p.accent, 0.55);
      ctx.beginPath();
      ctx.ellipse(x, y + radii[i] + 0.04, 0.04, 0.06 + Math.sin(t * 3 + i) * 0.015, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  tubePath(ctx, pts, radii);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    tubePath(ctx, pts, radii);
    ctx.clip();
    // belly line
    ctx.strokeStyle = p.belly;
    ctx.lineWidth = thick * 0.8;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] + thick * 0.55);
    for (let i = 1; i <= N; i++) ctx.lineTo(pts[i][0], pts[i][1] + radii[i] * 0.6);
    ctx.stroke();
    if (v === 'moray') {
      const rng = mulberry32(7);
      ctx.fillStyle = rgba(p.accent, 0.7);
      for (let i = 0; i < 30; i++) {
        const k = Math.floor(rng() * N);
        ctx.beginPath();
        ctx.arc(pts[k][0] + rng() * 0.05, pts[k][1] + (rng() - 0.5) * radii[k] * 1.4, 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (v === 'neon') {
      for (let i = 2; i < N; i += 2) {
        const glow = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.6);
        ctx.strokeStyle = rgba(p.accent, 0.4 + glow * 0.6);
        ctx.lineWidth = 0.02;
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1] - radii[i]);
        ctx.lineTo(pts[i][0] - 0.01, pts[i][1] + radii[i]);
        ctx.stroke();
      }
    }
    if (v === 'oarfish') {
      ctx.fillStyle = rgba(p.accent, 0.6);
      for (let i = 2; i < N; i++) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1] - radii[i] * 0.2, 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (v === 'serpent') {
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = rgba(i % 2 ? p.fin : p.accent, 0.25);
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1] - radii[i] * 0.3, radii[i] * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (v === 'dragon') {
      ctx.strokeStyle = rgba(shade(p.body, -0.3), 0.5);
      ctx.lineWidth = 0.01;
      for (let i = 2; i < N; i++) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1] - radii[i] * 0.2, radii[i] * 0.5, Math.PI * 0.7, Math.PI * 1.3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  tubePath(ctx, pts, radii);
  outline(ctx, p);

  const [hx, hy] = pts[1];
  const blink = blinkAmount(t, 11, opts.still);
  if (v === 'gulper') {
    // huge friendly mouth
    const open = 0.5 + 0.5 * Math.sin(t * 1.5);
    ctx.fillStyle = p.sil ? p.body : '#120C1C';
    ctx.beginPath();
    ctx.moveTo(0.36, hy);
    ctx.lineTo(0.56, hy - 0.06 - open * 0.08);
    ctx.lineTo(0.56, hy + 0.06 + open * 0.08);
    ctx.closePath();
    ctx.fill();
    outline(ctx, p, LW * 0.6);
    // glowing tail tip
    if (!p.sil) {
      const e = pts[N];
      ctx.fillStyle = rgba(p.glow, 0.35);
      ctx.beginPath();
      ctx.arc(e[0], e[1], 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.glow;
      ctx.beginPath();
      ctx.arc(e[0], e[1], 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
    eye(ctx, p, 0.36, hy - 0.04, 0.025, 'tiny', blink);
    return;
  }
  if (v === 'moray' && !p.sil) {
    const open = Math.max(0, Math.sin(t * 1.8)) * 0.03;
    ctx.fillStyle = '#3A1A1A';
    ctx.beginPath();
    ctx.moveTo(0.38, hy + 0.01);
    ctx.lineTo(0.5, hy - 0.005);
    ctx.lineTo(0.5, hy + 0.02 + open);
    ctx.closePath();
    ctx.fill();
  }
  if (v === 'oarfish') {
    // red plume
    ctx.fillStyle = p.fin;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(hx + 0.04, hy - radii[1]);
      ctx.rotate(-1.9 + i * 0.25 + Math.sin(t * 2 + i) * 0.1);
      ctx.beginPath();
      ctx.ellipse(0.1, 0, 0.11, 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (v === 'dragon') {
    ctx.fillStyle = p.sil ? p.body : p.accent;
    for (const dx of [0, -0.05]) {
      ctx.beginPath();
      ctx.moveTo(hx + dx, hy - radii[1] * 0.8);
      ctx.lineTo(hx + dx - 0.07, hy - radii[1] - 0.1);
      ctx.lineTo(hx + dx + 0.02, hy - radii[1] * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = p.sil ? p.body : p.fin;
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.moveTo(0.48, hy + 0.02);
    ctx.quadraticCurveTo(0.58, hy + 0.1, 0.5 + Math.sin(t * 2) * 0.03, hy + 0.18);
    ctx.moveTo(0.48, hy - 0.02);
    ctx.quadraticCurveTo(0.6, hy - 0.06, 0.62, hy + 0.02 + Math.sin(t * 2 + 1) * 0.03);
    ctx.stroke();
  }
  const style = (def.art.eye ?? 'cute') as EyeStyle;
  eye(ctx, p, hx + 0.03, hy - thick * 0.35, thick * 0.55, style, blink);
  if (v !== 'moray') smile(ctx, p, 0.47, hy + thick * 0.25, 0.03);
}

function drawJelly(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const pulse = Math.pow(Math.max(0, Math.sin(t * 2.4)), 2);
  const rx = 0.34 * (1 + pulse * 0.08);
  const ry = 0.27 * (1 - pulse * 0.12);
  const by = -0.12;
  const ember = def.art.variant === 'ember';
  // tentacles
  ctx.strokeStyle = p.sil ? p.fin : rgba(p.fin, 0.8);
  ctx.lineWidth = 0.018;
  for (let i = 0; i < 7; i++) {
    const x0 = -rx * 0.8 + (i / 6) * rx * 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, by + 0.02);
    for (let k = 1; k <= 6; k++) {
      const yy = by + k * 0.09;
      ctx.lineTo(x0 + Math.sin(t * 3 + i + k * 0.9) * 0.035 * k * 0.5, yy);
    }
    ctx.stroke();
  }
  // oral arms
  ctx.fillStyle = p.sil ? p.fin : rgba(p.accent, 0.6);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 0.05, by);
    ctx.bezierCurveTo(s * 0.16 + Math.sin(t * 2) * 0.04, by + 0.2, s * -0.02, by + 0.3, s * 0.08 + Math.sin(t * 2 + 1) * 0.04, by + 0.42);
    ctx.lineTo(s * 0.02, by + 0.4);
    ctx.bezierCurveTo(s * -0.06, by + 0.3, s * 0.06, by + 0.2, s * -0.03, by);
    ctx.closePath();
    ctx.fill();
  }
  // bell
  const bell = () => {
    ctx.beginPath();
    ctx.ellipse(0, by, rx, ry, 0, Math.PI, Math.PI * 2);
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const x = rx - (i / n) * rx * 2;
      ctx.quadraticCurveTo(x + rx / n, by + 0.06, x, by);
    }
    ctx.closePath();
  };
  ctx.globalAlpha *= p.sil ? 1 : 0.85;
  bell();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.fillStyle = rgba(ember ? '#FFE07A' : p.belly, 0.55 + pulse * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, by - ry * 0.35, rx * 0.55, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!ember) {
      // four-leaf pattern of a moon jelly
      ctx.strokeStyle = rgba(p.fin, 0.7);
      ctx.lineWidth = 0.02;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(-0.15 + i * 0.1, by - ry * 0.3, 0.035, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  bell();
  outline(ctx, p, LW * 0.8);
  ctx.globalAlpha = 1;
  if (!p.sil) {
    const b = blinkAmount(t, 4, opts.still);
    eye(ctx, p, -0.08, by - 0.08, 0.035, 'tiny', b);
    eye(ctx, p, 0.08, by - 0.08, 0.035, 'tiny', b);
    ctx.strokeStyle = shade(p.body, -0.5);
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.arc(0, by - 0.05, 0.03, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    cheeks(ctx, p, -0.14, by - 0.04, 0.03);
    cheeks(ctx, p, 0.14, by - 0.04, 0.03);
  }
}

function drawSquid(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  // tentacles trailing behind
  ctx.strokeStyle = p.sil ? p.body : shade(p.body, -0.1);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const y0 = -0.06 + i * 0.024;
    ctx.lineWidth = 0.03 - i * 0.002;
    ctx.beginPath();
    ctx.moveTo(-0.08, y0);
    ctx.bezierCurveTo(-0.25, y0 + Math.sin(t * 4 + i) * 0.04, -0.38, y0 * 1.6 + Math.sin(t * 4 + i + 1) * 0.05, -0.5 - (i % 2) * 0.06, y0 * 2 + Math.sin(t * 4 + i + 2) * 0.05);
    ctx.stroke();
  }
  // mantle
  const mantle = () => {
    ctx.beginPath();
    ctx.moveTo(0.52, 0);
    ctx.bezierCurveTo(0.45, -0.13, 0.15, -0.15, -0.08, -0.1);
    ctx.lineTo(-0.08, 0.1);
    ctx.bezierCurveTo(0.15, 0.15, 0.45, 0.13, 0.52, 0);
    ctx.closePath();
  };
  // fins at the front tip
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.moveTo(0.5, 0);
  ctx.lineTo(0.3, -0.2 - Math.sin(t * 6) * 0.03);
  ctx.lineTo(0.26, 0);
  ctx.lineTo(0.3, 0.2 + Math.sin(t * 6) * 0.03);
  ctx.closePath();
  ctx.fill();
  outline(ctx, p, LW * 0.6);
  mantle();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    mantle();
    ctx.clip();
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0.2, 0.1, 0.35, 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.glow;
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 5 + i);
      ctx.beginPath();
      ctx.arc(0.4 - i * 0.08, -0.04 + (i % 2) * 0.05, 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  mantle();
  outline(ctx, p);
  // head
  ctx.beginPath();
  ctx.ellipse(-0.1, 0, 0.08, 0.09, 0, 0, Math.PI * 2);
  ctx.fillStyle = shade(p.body, -0.05);
  ctx.fill();
  outline(ctx, p, LW * 0.8);
  eye(ctx, p, -0.08, -0.02, 0.05, 'big', blinkAmount(t, 2, opts.still));
}

function drawOctopus(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const cape = def.art.variant === 'cape';
  const pulse = Math.sin(t * 2.2);
  const hy = -0.12;
  // ear fins (dumbo) or small fins (cape)
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 0.22, hy - 0.12);
    ctx.rotate(s * (0.5 + pulse * 0.35));
    ctx.beginPath();
    ctx.ellipse(s * 0.08, -0.02, cape ? 0.07 : 0.11, cape ? 0.04 : 0.065, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, LW * 0.7);
    ctx.restore();
  }
  // skirt / arms
  const skirt = () => {
    ctx.beginPath();
    ctx.moveTo(-0.26, hy + 0.05);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x0 = -0.26 + (i / n) * 0.52;
      const x1 = -0.26 + ((i + 1) / n) * 0.52;
      const tipY = hy + 0.34 + Math.sin(t * 2.2 + i) * 0.04 - pulse * 0.04;
      ctx.quadraticCurveTo((x0 + x1) / 2 + (i - 2.5) * 0.04, tipY + 0.08, x1, hy + (cape ? 0.22 : 0.2));
    }
    ctx.lineTo(0.26, hy + 0.05);
    ctx.closePath();
  };
  skirt();
  ctx.fillStyle = cape && !p.sil ? shade(p.body, -0.25) : p.belly;
  ctx.fill();
  outline(ctx, p, LW * 0.8);
  if (!p.sil) {
    ctx.fillStyle = cape ? p.glow : shade(p.body, -0.1);
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = cape ? 0.5 + 0.5 * Math.sin(t * 3 + i) : 0.7;
      ctx.beginPath();
      ctx.arc(-0.22 + i * 0.088, hy + 0.27 + Math.sin(t * 2.2 + i) * 0.03, 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // head
  ctx.beginPath();
  ctx.ellipse(0, hy - 0.05, 0.27, 0.27 * (1 + pulse * 0.04), 0, 0, Math.PI * 2);
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(-0.06, hy - 0.2, 0.12, 0.07, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, hy - 0.05, 0.27, 0.27 * (1 + pulse * 0.04), 0, 0, Math.PI * 2);
  outline(ctx, p);
  const b = blinkAmount(t, 6, opts.still);
  eye(ctx, p, -0.09, hy - 0.02, 0.065, cape ? 'glow' : 'big', b);
  eye(ctx, p, 0.11, hy - 0.02, 0.065, cape ? 'glow' : 'big', b);
  smile(ctx, p, 0.04, hy + 0.1, 0.04);
  cheeks(ctx, p, -0.17, hy + 0.07, 0.04);
  cheeks(ctx, p, 0.19, hy + 0.07, 0.04);
}

function drawTurtle(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const paddle = Math.sin(t * 2.2);
  const flipper = (x: number, y: number, a: number, len: number, w: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(len * 0.5, 0, len * 0.55, w, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, LW * 0.8);
    ctx.restore();
  };
  flipper(-0.22, 0.08, 2.4 - paddle * 0.3, 0.16, 0.05);
  flipper(0.12, 0.06, 2.0 + paddle * 0.5, 0.32, 0.07);
  // head
  ctx.beginPath();
  ctx.ellipse(0.4, 0.02, 0.13, 0.1, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = p.fin;
  ctx.fill();
  outline(ctx, p);
  // plastron
  ctx.beginPath();
  ctx.ellipse(-0.02, 0.06, 0.36, 0.14, 0, 0, Math.PI);
  ctx.fillStyle = p.belly;
  ctx.fill();
  outline(ctx, p, LW * 0.7);
  // shell
  const shell = () => {
    ctx.beginPath();
    ctx.ellipse(-0.02, 0.04, 0.37, 0.27, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(-0.02, 0.1, -0.39, 0.04);
    ctx.closePath();
  };
  shell();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    shell();
    ctx.clip();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 0.02;
    ctx.fillStyle = shade(p.body, 0.12);
    const hex = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.8;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    hex(-0.02, -0.1, 0.1);
    hex(-0.2, -0.04, 0.08);
    hex(0.16, -0.04, 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-0.05, -0.17, 0.18, 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  shell();
  outline(ctx, p);
  eye(ctx, p, 0.44, -0.01, 0.04, 'cute', blinkAmount(t, 8, opts.still));
  smile(ctx, p, 0.5, 0.04, 0.035);
}

function drawMola(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const flap = Math.sin(t * 1.6) * 0.18;
  // tall fins top and bottom
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(-0.15, s * 0.32);
    ctx.rotate(s * flap);
    ctx.beginPath();
    ctx.moveTo(0.08, 0);
    ctx.quadraticCurveTo(0.02, s * 0.38, -0.1, s * 0.42);
    ctx.quadraticCurveTo(-0.12, s * 0.2, -0.1, 0);
    ctx.closePath();
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, LW * 0.8);
    ctx.restore();
  }
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0.45, 0);
    ctx.bezierCurveTo(0.45, -0.3, 0.2, -0.42, -0.05, -0.4);
    ctx.bezierCurveTo(-0.25, -0.38, -0.36, -0.3, -0.38, -0.2);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const y0 = -0.2 + (i / n) * 0.4;
      const y1 = -0.2 + ((i + 1) / n) * 0.4;
      ctx.quadraticCurveTo(-0.46 + Math.sin(t * 2 + i) * 0.01, (y0 + y1) / 2, -0.38, y1);
    }
    ctx.bezierCurveTo(-0.36, 0.3, -0.25, 0.38, -0.05, 0.4);
    ctx.bezierCurveTo(0.2, 0.42, 0.45, 0.3, 0.45, 0);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0.05, 0.3, 0.5, 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(p.accent, 0.3);
    const rng = mulberry32(42);
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(-0.3 + rng() * 0.6, -0.3 + rng() * 0.5, 0.02 + rng() * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  body();
  outline(ctx, p);
  ctx.save();
  ctx.translate(0.14, 0.04);
  ctx.rotate(0.4 + Math.sin(t * 5) * 0.3);
  ctx.beginPath();
  ctx.ellipse(-0.04, 0, 0.07, 0.03, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.fin;
  ctx.fill();
  ctx.restore();
  eye(ctx, p, 0.27, -0.09, 0.055, 'sleepy', blinkAmount(t, 12, opts.still));
  if (!p.sil) {
    ctx.fillStyle = shade(p.body, -0.4);
    ctx.beginPath();
    ctx.ellipse(0.44, 0.03, 0.02, 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    cheeks(ctx, p, 0.3, 0.02, 0.05);
  }
}

function drawWhale(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const wag = Math.sin(t * 1.4) * 0.12;
  // flukes
  ctx.save();
  ctx.translate(-0.42, 0.02);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0.04, 0);
  ctx.quadraticCurveTo(-0.06, -0.04, -0.12, -0.16);
  ctx.quadraticCurveTo(-0.08, -0.02, -0.04, 0);
  ctx.quadraticCurveTo(-0.08, 0.02, -0.12, 0.16);
  ctx.quadraticCurveTo(-0.06, 0.04, 0.04, 0);
  ctx.closePath();
  ctx.fillStyle = p.fin;
  ctx.fill();
  outline(ctx, p, LW * 0.6);
  ctx.restore();
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0.5, 0.02);
    ctx.bezierCurveTo(0.5, -0.18, 0.3, -0.22, 0.05, -0.18);
    ctx.bezierCurveTo(-0.2, -0.14, -0.35, -0.04, -0.44, 0);
    ctx.bezierCurveTo(-0.35, 0.06, -0.2, 0.17, 0.05, 0.18);
    ctx.bezierCurveTo(0.3, 0.2, 0.5, 0.16, 0.5, 0.02);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(0.12, 0.16, 0.45, 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(shade(p.belly, -0.2), 0.6);
    ctx.lineWidth = 0.008;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0.42, 0.1 + i * 0.02);
      ctx.lineTo(-0.05, 0.11 + i * 0.022);
      ctx.stroke();
    }
    const rng = mulberry32(77);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = rgba(p.glow, 0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.beginPath();
      ctx.arc(-0.3 + rng() * 0.7, -0.14 + rng() * 0.18, 0.012 + rng() * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  body();
  outline(ctx, p);
  ctx.save();
  ctx.translate(0.15, 0.1);
  ctx.rotate(0.6 + Math.sin(t * 1.8) * 0.2);
  ctx.beginPath();
  ctx.ellipse(-0.05, 0, 0.09, 0.03, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.fin;
  ctx.fill();
  ctx.restore();
  eye(ctx, p, 0.36, -0.02, 0.03, 'sleepy', blinkAmount(t, 14, opts.still));
  smile(ctx, p, 0.46, 0.06, 0.05);
  cheeks(ctx, p, 0.36, 0.05, 0.035);
}

function drawKraken(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  // curly tentacles
  for (let i = 0; i < 6; i++) {
    const x0 = -0.18 + i * 0.07;
    const pts: [number, number][] = [];
    const radii: number[] = [];
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const sway = Math.sin(t * 2.2 + i * 0.8 + u * 3) * 0.06 * u;
      const curl = u > 0.7 ? (u - 0.7) * (i % 2 ? 0.5 : -0.5) : 0;
      pts.push([x0 + (i - 2.5) * 0.04 * u * 2 + sway + curl, 0.05 + u * 0.38 - curl * 0.3]);
      radii.push(0.04 * (1 - u * 0.75));
    }
    tubePath(ctx, pts, radii);
    ctx.fillStyle = i % 2 ? p.body : shade(p.body, -0.08);
    ctx.fill();
    outline(ctx, p, LW * 0.6);
    if (!p.sil) {
      ctx.fillStyle = p.belly;
      for (let k = 2; k < 8; k += 2) {
        ctx.beginPath();
        ctx.arc(pts[k][0], pts[k][1], 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // head
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(-0.24, 0.08);
    ctx.bezierCurveTo(-0.3, -0.25, -0.1, -0.45, 0.05, -0.44);
    ctx.bezierCurveTo(0.22, -0.42, 0.3, -0.2, 0.24, 0.08);
    ctx.closePath();
  };
  head();
  ctx.fillStyle = p.body;
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    head();
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rgba(p.glow, 0.45 + 0.4 * Math.sin(t * 3 + i * 1.3));
      ctx.beginPath();
      ctx.arc(-0.12 + (i % 3) * 0.12, -0.32 + Math.floor(i / 3) * 0.1, 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(-0.05, -0.34, 0.1, 0.05, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  head();
  outline(ctx, p);
  const b = blinkAmount(t, 10, opts.still);
  eye(ctx, p, -0.08, -0.06, 0.07, 'big', b);
  eye(ctx, p, 0.12, -0.06, 0.07, 'big', b);
  smile(ctx, p, 0.05, 0.04, 0.045);
  cheeks(ctx, p, -0.16, 0.02, 0.04);
  cheeks(ctx, p, 0.2, 0.02, 0.04);
}

// ---------------------------------------------------------------------------------------
// Book pictures
// ---------------------------------------------------------------------------------------

const pictureCache = new Map<string, string>();

/** A PNG data URL of the fish (or its silhouette) for menus and the fish book. */
export function fishPicture(def: FishDef, size: number, silhouette = false): string {
  const key = `${def.id}|${size}|${silhouette}`;
  const hit = pictureCache.get(key);
  if (hit) return hit;
  let url = '';
  try {
    const canvas = document.createElement('canvas');
    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * 0.75 * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      // Fit: the drawing is about 1 × 1 in fish space, more for long creatures.
      const wide = def.art.form === 'eel' || def.art.form === 'ray' ? 1.35 : def.art.form === 'seadragon' ? 1.2 : 1.12;
      const tall = def.art.form === 'jelly' || def.art.form === 'kraken' ? 1.05 : 1;
      const s = Math.min(size / wide, (size * 0.75) / tall) * 0.86;
      ctx.translate(size / 2 + s * 0.06, size * 0.375 + (def.art.form === 'jelly' ? s * 0.08 : 0));
      ctx.scale(s, s);
      drawFish(ctx, def, { t: 0.6, silhouette: silhouette ? '#1E3557' : undefined, still: true });
      url = canvas.toDataURL('image/png');
    }
  } catch {
    url = '';
  }
  pictureCache.set(key, url);
  return url;
}
