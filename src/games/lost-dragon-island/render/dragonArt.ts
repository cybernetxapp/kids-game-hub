import type { DragonArt, SpeciesDef, Stage } from '../data/dragons';
import { elementOf } from '../data/elements';
import { clamp, lerp, mix, rgba, shade } from './color';

/**
 * Original, procedurally drawn dragons. Every species is assembled from its `art` description:
 * body, head, horns, ears, wings, tail, back features, pattern and little extras, each with its own
 * drawing code, so species look genuinely different (not one model recoloured).
 *
 * Space: the dragon stands on y = 0, centred on x = 0, facing +x. An adult is about 100 units tall.
 * Babies have big heads and eyes, tiny wings and short legs; adults are longer with grand wings.
 */

type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;

export interface DragonPose {
  /** Seconds, drives breathing, blinking and every animation. */
  t: number;
  walk?: number;
  fly?: number;
  sleep?: number;
  happy?: number;
  eat?: number;
  /** -1 (look down) .. 1 (look up) */
  look?: number;
  /** Mouth wide open (breathing out bubbles, flames, sparkles...). */
  breath?: number;
  /** Long stretch: front low, tail up. */
  stretch?: number;
  /** Jump squash (-1 squashed .. 1 stretched). */
  squash?: number;
  /** Raise the dragon this far (drawing units) above its shadow, for hops and flights in previews. */
  lift?: number;
  blink?: boolean;
}

export interface DragonDrawOpts extends DragonPose {
  stage: Stage;
  /** Draw as one flat colour (undiscovered species). */
  silhouette?: string;
  /** Skip the soft ground shadow. */
  noShadow?: boolean;
}

/** Length of one hop in seconds (see `hop`). */
export const HOP_TIME = 0.72;

/**
 * One bouncy hop, `k` seconds in (repeats every HOP_TIME): crouch, spring up stretched, float at the
 * top, land and squash. Returns the height (0..1) and squash (-1 squashed .. 1 stretched).
 */
export function hop(k: number): { z: number; squash: number } {
  const u = (((k % HOP_TIME) + HOP_TIME) % HOP_TIME) / HOP_TIME;
  const crouch = 0.18;
  const land = 0.84;
  if (u < crouch) return { z: 0, squash: -Math.sin((u / crouch) * PI) * 0.55 };
  if (u < land) {
    const a = (u - crouch) / (land - crouch);
    // stretched on the way up and down, round at the top, eased in and out so nothing pops
    const ease = Math.min(1, a / 0.12, (1 - a) / 0.12);
    return { z: 4 * a * (1 - a), squash: Math.abs(1 - 2 * a) * 0.6 * ease };
  }
  return { z: 0, squash: -Math.sin(((u - land) / (1 - land)) * PI) * 0.45 };
}

const smooth = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

/**
 * A short flight that takes off, loops and lands: height 0..1 at `k` seconds into a flight of
 * `total` seconds.
 */
export function flightHeight(k: number, total: number): number {
  return smooth(k / 0.7) * smooth((total - k) / 0.7);
}

const STAGE_K = [0, 0.55, 1];
const STAGE_SCALE = [0.56, 0.78, 1];

/** Overall drawing scale for a species at a growth stage (multiply into your pixels-per-unit). */
export function dragonScale(sp: SpeciesDef, stage: Stage): number {
  return STAGE_SCALE[stage] * sp.size;
}

interface Geom {
  k: number;
  bodyW: number;
  bodyH: number;
  legLen: number;
  headR: number;
  neck: number;
  wing: number;
  horn: number;
  tail: number;
  eyeR: number;
  snout: number;
}

const BODY_DIMS: Record<DragonArt['body'], [number, number, number, number]> = {
  round: [42, 34, 62, 42],
  long: [48, 28, 84, 32],
  stocky: [46, 36, 74, 48],
  serpent: [42, 22, 76, 22],
  sleek: [40, 28, 68, 33],
  fluffy: [44, 37, 64, 46],
};

function geom(art: DragonArt, stage: Stage): Geom {
  const k = STAGE_K[stage];
  const L = (baby: number, adult: number) => lerp(baby, adult, k);
  const d = BODY_DIMS[art.body];
  const legAdult = art.body === 'stocky' ? 16 : art.body === 'sleek' || art.body === 'long' ? 21 : 18;
  return {
    k,
    bodyW: L(d[0], d[2]),
    bodyH: L(d[1], d[3]),
    legLen: art.legs === 0 ? 0 : L(8, legAdult) * (art.legs === 2 ? 1.35 : 1),
    headR: L(20.5, art.head === 'long' ? 18.5 : 20.5),
    neck: L(3, art.body === 'serpent' ? 24 : art.body === 'sleek' || art.body === 'long' ? 18 : 11),
    wing: L(0.5, 1.2),
    horn: L(0.35, 1),
    tail: L(24, art.body === 'serpent' ? 46 : 54),
    eyeR: L(8.3, 6.6),
    snout: L(0.68, 1),
  };
}

interface Pal {
  body: string;
  belly: string;
  accent: string;
  wing: string;
  wing2: string;
  horn: string;
  eye: string;
  line: string;
  glow: string;
  sil: boolean;
}

function palette(sp: SpeciesDef, sil?: string): Pal {
  const c = sp.art.colors;
  if (sil) return { body: sil, belly: sil, accent: sil, wing: sil, wing2: sil, horn: sil, eye: sil, line: sil, glow: sil, sil: true };
  return {
    body: c.body,
    belly: c.belly,
    accent: c.accent,
    wing: c.wing,
    wing2: c.wing2 ?? shade(c.wing, 0.25),
    horn: c.horn,
    eye: c.eye,
    line: shade(c.body, -0.42),
    glow: elementOf(sp.element).colors.glow,
    sil: false,
  };
}

/** Fill + soft outline helper. */
function paint(ctx: Ctx, fill: string | CanvasGradient, line: string | null, width = 1.6) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, PI * 2);
}

// =================================================================================================
// Main entry
// =================================================================================================

// =================================================================================================
// Body
// =================================================================================================

function serpentPoints(g: Geom, bx: number, by: number, hx: number, hy: number, t: number, sleep: number) {
  const pts: [number, number][] = [];
  const n = 14;
  const w = g.bodyW;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = bx - w * 0.55 + u * (w * 0.95);
    const wave = Math.sin(u * PI * 2 + t * 2) * g.bodyH * 0.28 * (1 - sleep * 0.7);
    let y = -g.bodyH * 0.5 + wave * (1 - u * 0.5);
    // rise into the neck at the front
    if (u > 0.62) {
      const r = (u - 0.62) / 0.38;
      const e = r * r;
      y = lerp(y, hy + g.headR * 0.5, e);
      pts.push([lerp(x, hx - g.headR * 0.3, e), y]);
      continue;
    }
    pts.push([x, y + (by - by)]);
  }
  return pts;
}

function strokeThroughPoints(ctx: Ctx, pts: [number, number][]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

function star(ctx: Ctx, x: number, y: number, r: number, n = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -PI / 2 + (i * PI) / n;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

function drawPattern(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, seed: number, t: number) {
  const w = g.bodyW;
  const h = g.bodyH;
  const a = p.accent;
  switch (art.pattern) {
    case 'spots': {
      ctx.fillStyle = rgba(a, 0.75);
      const spots = [
        [-0.25, -0.25, 0.09],
        [0.02, -0.32, 0.07],
        [-0.05, -0.08, 0.06],
        [0.22, -0.18, 0.06],
        [-0.36, 0.02, 0.05],
      ];
      for (const [x, y, r] of spots) {
        ellipse(ctx, bx + x * w, by + y * h, r * w, r * w * 0.8);
        ctx.fill();
      }
      break;
    }
    case 'stripes': {
      ctx.strokeStyle = rgba(a, 0.7);
      ctx.lineWidth = w * 0.06;
      for (let i = -2; i <= 2; i++) {
        const x = bx + i * w * 0.16;
        ctx.beginPath();
        ctx.moveTo(x - 4, by - h * 0.6);
        ctx.quadraticCurveTo(x + 5, by - h * 0.2, x - 2, by + h * 0.05);
        ctx.stroke();
      }
      break;
    }
    case 'scales': {
      ctx.strokeStyle = rgba(shade(p.body, -0.3), 0.55);
      ctx.lineWidth = 1.2;
      const s = Math.max(4, w * 0.08);
      for (let row = 0; row < 4; row++) {
        for (let col = -5; col <= 5; col++) {
          const x = bx + col * s * 1.1 + (row % 2) * s * 0.55;
          const y = by - h * 0.42 + row * s * 0.8;
          ctx.beginPath();
          ctx.arc(x, y, s * 0.55, 0.1, PI - 0.1);
          ctx.stroke();
        }
      }
      break;
    }
    case 'stars': {
      ctx.fillStyle = a;
      const pts = [
        [-0.28, -0.25, 3.2],
        [0.05, -0.34, 2.4],
        [0.2, -0.12, 2.8],
        [-0.08, -0.05, 2],
        [-0.38, 0.05, 2],
      ];
      for (const [x, y, r] of pts) {
        star(ctx, bx + x * w, by + y * h, r * (0.9 + Math.sin(t * 3 + x * 9) * 0.15));
        ctx.fill();
      }
      break;
    }
    case 'swirls': {
      ctx.strokeStyle = rgba(a, 0.75);
      ctx.lineWidth = 1.6;
      for (const [x, y, r] of [
        [-0.22, -0.2, 0.1],
        [0.12, -0.25, 0.08],
        [-0.02, 0.02, 0.07],
      ]) {
        ctx.beginPath();
        for (let i = 0; i < 26; i++) {
          const ang = i * 0.42;
          const rr = (r * w * (26 - i)) / 26;
          ctx.lineTo(bx + x * w + Math.cos(ang) * rr, by + y * h + Math.sin(ang) * rr);
        }
        ctx.stroke();
      }
      break;
    }
    case 'zigzag': {
      ctx.strokeStyle = a;
      ctx.lineWidth = w * 0.05;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) ctx.lineTo(bx - w * 0.45 + i * w * 0.11, by - h * 0.18 + (i % 2 ? -h * 0.12 : h * 0.06));
      ctx.stroke();
      break;
    }
    case 'cracks': {
      const pulse = 0.6 + Math.sin(t * 2.5 + seed) * 0.25;
      ctx.strokeStyle = rgba(a, pulse);
      ctx.lineWidth = 2.4;
      ctx.shadowColor = a;
      ctx.shadowBlur = 6;
      const lines = [
        [
          [-0.4, -0.1],
          [-0.25, -0.2],
          [-0.2, -0.05],
          [-0.05, -0.15],
        ],
        [
          [0.0, -0.4],
          [0.08, -0.25],
          [0.2, -0.3],
          [0.28, -0.12],
        ],
        [
          [-0.3, -0.42],
          [-0.18, -0.32],
        ],
      ];
      for (const l of lines) {
        ctx.beginPath();
        for (const [x, y] of l) ctx.lineTo(bx + x * w, by + y * h);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'none':
      break;
  }
}

// =================================================================================================
// Back features (spikes, plates, moss, fins, crystals, flames, leaves, cloud puffs)
// =================================================================================================

function backPoints(art: DragonArt, g: Geom, bx: number, by: number, hx: number, hy: number) {
  const pts: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
  const w = g.bodyW;
  const h = g.bodyH;
  const n = 5;
  for (let i = 0; i < n; i++) {
    const u = 0.15 + (i / (n - 1)) * 0.62; // rump -> shoulder
    const rx = w * 0.48;
    const ry = h * 0.5;
    const cx = bx - Math.cos(PI * u) * rx;
    const cy = by - Math.sin(PI * u) * ry * (art.body === 'stocky' ? 1.02 : 1.05);
    const nx = -Math.cos(PI * u) * 0.5;
    const ny = -Math.sin(PI * u);
    const len = Math.hypot(nx, ny);
    pts.push({ x: cx, y: cy, nx: nx / len, ny: ny / len, s: 0.7 + Math.sin(u * PI) * 0.5 });
  }
  // continue a couple up the neck
  if (art.body !== 'serpent') {
    const nx0 = bx + g.bodyW * 0.38;
    const ny0 = by - g.bodyH * 0.42;
    for (let i = 1; i <= 2; i++) {
      const u = i / 3;
      pts.push({ x: lerp(nx0, hx - g.headR * 0.5, u) - 3, y: lerp(ny0, hy, u) - 2, nx: -0.6, ny: -0.8, s: 0.75 - u * 0.2 });
    }
  }
  return pts;
}

function drawBack(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, hx: number, hy: number, t: number, behind: boolean) {
  if (art.back === 'none' || art.back === 'mane') return;
  if (art.body === 'serpent' && art.back !== 'fins') return;
  const pts = backPoints(art, g, bx, by, hx, hy);
  const size = lerp(0.45, 1, g.k);
  const col = p.sil ? p.body : p.accent;
  // Big features sit behind the body outline; small "growths" (moss, cloud) on top.
  const onTop = art.back === 'moss' || art.back === 'cloud' || art.back === 'leaves';
  if (behind === onTop) return;
  for (const [i, q] of pts.entries()) {
    const s = q.s * size;
    const ang = Math.atan2(q.ny, q.nx) + PI / 2;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(ang);
    switch (art.back) {
      case 'spikes':
        ctx.beginPath();
        ctx.moveTo(-5 * s, 3);
        ctx.quadraticCurveTo(-1 * s, -6 * s, 1.5 * s, -12 * s);
        ctx.quadraticCurveTo(3 * s, -5 * s, 5 * s, 3);
        ctx.closePath();
        paint(ctx, col, p.sil ? null : shade(col, -0.35), 1.2);
        break;
      case 'plates':
        ctx.beginPath();
        ctx.moveTo(-6 * s, 3);
        ctx.lineTo(-6 * s, -6 * s);
        ctx.lineTo(0, -13 * s);
        ctx.lineTo(6 * s, -6 * s);
        ctx.lineTo(6 * s, 3);
        ctx.closePath();
        paint(ctx, col, p.sil ? null : shade(col, -0.35), 1.2);
        if (!p.sil && art.pattern === 'cracks') {
          ctx.fillStyle = rgba('#FFB13D', 0.5 + Math.sin(t * 3 + i) * 0.3);
          ellipse(ctx, 0, -5 * s, 2 * s, 3.5 * s);
          ctx.fill();
        }
        break;
      case 'fins': {
        ctx.beginPath();
        ctx.moveTo(-7 * s, 3);
        ctx.quadraticCurveTo(-6 * s, -10 * s, 4 * s, -9 * s);
        ctx.quadraticCurveTo(2 * s, -3 * s, 7 * s, 3);
        ctx.closePath();
        ctx.globalAlpha = p.sil ? 1 : 0.9;
        paint(ctx, col, p.sil ? null : shade(col, -0.3), 1);
        ctx.globalAlpha = 1;
        break;
      }
      case 'crystals': {
        const hh = (12 + (i % 2) * 5) * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s, 3);
        ctx.lineTo(-3 * s, -hh * 0.7);
        ctx.lineTo(0, -hh);
        ctx.lineTo(3.5 * s, -hh * 0.65);
        ctx.lineTo(4 * s, 3);
        ctx.closePath();
        paint(ctx, col, p.sil ? null : shade(col, -0.3), 1);
        if (!p.sil) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.moveTo(-2.5 * s, 0);
          ctx.lineTo(-2 * s, -hh * 0.65);
          ctx.lineTo(0, -hh * 0.92);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'flames': {
        const fl = Math.sin(t * 10 + i * 1.7) * 2;
        ctx.beginPath();
        ctx.moveTo(-5 * s, 3);
        ctx.quadraticCurveTo(-6 * s, -6 * s, (fl - 1) * s, -14 * s);
        ctx.quadraticCurveTo(1 * s, -6 * s, 3 * s, -8 * s);
        ctx.quadraticCurveTo(6 * s, -2 * s, 5 * s, 3);
        ctx.closePath();
        paint(ctx, col, null);
        if (!p.sil) {
          ctx.fillStyle = rgba('#FFF2A8', 0.85);
          ctx.beginPath();
          ctx.moveTo(-2 * s, 2);
          ctx.quadraticCurveTo(-2 * s, -4 * s, fl * 0.5 * s, -8 * s);
          ctx.quadraticCurveTo(2.5 * s, -2 * s, 2 * s, 2);
          ctx.fill();
        }
        break;
      }
      case 'moss': {
        if (i >= 5) break;
        ctx.fillStyle = p.sil ? p.body : p.accent;
        for (let j = -1; j <= 1; j++) {
          ellipse(ctx, j * 4.5 * s, -1.5 * s - Math.abs(j) * -1, 5 * s, 4 * s);
          ctx.fill();
        }
        if (!p.sil && i % 2 === 0) {
          ctx.fillStyle = i % 4 === 0 ? '#FFFFFF' : '#FF9EC7';
          star(ctx, 0, -4 * s, 2.4 * s, 5, 0.5);
          ctx.fill();
          ctx.fillStyle = '#FFD84A';
          ellipse(ctx, 0, -4 * s, 0.9 * s, 0.9 * s);
          ctx.fill();
        }
        break;
      }
      case 'leaves': {
        if (i >= 5) break;
        ctx.rotate(-0.5 + (i % 2) * 0.3);
        leafShape(ctx, 0, 0, 12 * s, 5 * s);
        paint(ctx, p.sil ? p.body : shade(p.accent === p.belly ? p.wing : p.wing, 0), p.sil ? null : shade(p.wing, -0.35), 1);
        break;
      }
      case 'cloud': {
        if (i >= 5) break;
        ctx.fillStyle = p.sil ? p.body : '#FFFFFF';
        ellipse(ctx, 0, -2 * s, 7 * s, 5.5 * s);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }
}

function drawManeBack(ctx: Ctx, p: Pal, hx: number, hy: number, g: Geom) {
  // A fluffy mane around the head and neck (drawn behind the head).
  const r = g.headR;
  ctx.fillStyle = p.accent;
  ctx.strokeStyle = shade(p.accent, -0.3);
  ctx.lineWidth = 1.2;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = PI * 0.55 + (i / (n - 1)) * PI * 1.15;
    const rr = r * (1.05 + (i % 2) * 0.12);
    ellipse(ctx, hx - r * 0.15 + Math.cos(a) * rr * 0.95, hy + Math.sin(a) * rr * 0.9, r * 0.38, r * 0.3, a);
    ctx.fill();
    ctx.stroke();
  }
}

// =================================================================================================
// Legs and neck
// =================================================================================================

/** Haunch and shoulder bumps on the near side so the legs look attached. */

// =================================================================================================
// Tail
// =================================================================================================

function leafShape(ctx: Ctx, x: number, y: number, len: number, wid: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + len * 0.5, y - wid, x + len, y);
  ctx.quadraticCurveTo(x + len * 0.5, y + wid, x, y);
  ctx.closePath();
}

function flameShape(ctx: Ctx, s: number, t: number, seed = 0) {
  const f = Math.sin(t * 11 + seed) * 0.15;
  ctx.beginPath();
  ctx.moveTo(0, -5 * s);
  ctx.quadraticCurveTo(8 * s, -6 * s, 16 * s, (-1 + f * 6) * s);
  ctx.quadraticCurveTo(10 * s, -1 * s, 13 * s, (4 + f * 4) * s);
  ctx.quadraticCurveTo(6 * s, 5 * s, 0, 5 * s);
  ctx.closePath();
}

function drawTailTip(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, x: number, y: number, dir: number, t: number) {
  const s = lerp(0.6, 1, g.k);
  const acc = p.sil ? p.body : p.accent;
  const line = p.sil ? null : shade(p.accent, -0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir);
  switch (art.tail) {
    case 'spade':
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(4 * s, -9 * s, 13 * s, 0);
      ctx.quadraticCurveTo(4 * s, 9 * s, -2, 0);
      ctx.closePath();
      paint(ctx, acc, line, 1.2);
      break;
    case 'flame':
      flameShape(ctx, s * 0.95, t);
      paint(ctx, p.sil ? p.body : '#FF7A1F', null);
      if (!p.sil) {
        ctx.save();
        ctx.scale(0.6, 0.55);
        flameShape(ctx, s, t, 1);
        ctx.fillStyle = '#FFE14D';
        ctx.fill();
        ctx.restore();
      }
      break;
    case 'fin':
    case 'fluke': {
      const big = art.tail === 'fluke' ? 1.25 : 1;
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(6 * s * big, -3 * s, 10 * s * big, -10 * s * big);
      ctx.quadraticCurveTo(8 * s * big, -1 * s, 11 * s * big, 0);
      ctx.quadraticCurveTo(8 * s * big, 1 * s, 10 * s * big, 10 * s * big);
      ctx.quadraticCurveTo(6 * s * big, 3 * s, -1, 0);
      ctx.closePath();
      ctx.globalAlpha = p.sil ? 1 : 0.92;
      paint(ctx, p.sil ? p.body : p.wing, p.sil ? null : shade(p.wing, -0.35), 1.1);
      ctx.globalAlpha = 1;
      break;
    }
    case 'leaf':
      leafShape(ctx, -1, 0, 16 * s, 7 * s);
      paint(ctx, acc, line, 1.1);
      if (!p.sil) {
        ctx.strokeStyle = shade(p.accent, -0.3);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(13 * s, 0);
        ctx.stroke();
      }
      break;
    case 'puff': {
      ctx.fillStyle = p.sil ? p.body : p.belly;
      for (const [dx, dy, r] of [
        [4, 0, 6],
        [8, -4, 5],
        [8, 4, 5],
        [11, 0, 5],
      ]) {
        ellipse(ctx, dx * s, dy * s, r * s, r * s);
        ctx.fill();
      }
      if (!p.sil) {
        ctx.fillStyle = rgba(p.accent, 0.45);
        ellipse(ctx, 8 * s, 1 * s, 4 * s, 4 * s);
        ctx.fill();
      }
      break;
    }
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(-1, -2 * s);
      ctx.lineTo(7 * s, -7 * s);
      ctx.lineTo(6 * s, -1 * s);
      ctx.lineTo(15 * s, -4 * s);
      ctx.lineTo(7 * s, 6 * s);
      ctx.lineTo(8 * s, 1 * s);
      ctx.lineTo(-1, 3 * s);
      ctx.closePath();
      if (!p.sil) {
        ctx.shadowColor = p.accent;
        ctx.shadowBlur = 6 + Math.sin(t * 9) * 3;
      }
      paint(ctx, p.sil ? p.body : p.accent === '#7A4CD9' ? '#FFE14D' : p.accent, line, 1);
      ctx.shadowBlur = 0;
      break;
    case 'star':
      if (!p.sil) {
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 10 + Math.sin(t * 3) * 4;
      }
      star(ctx, 7 * s, 0, 8 * s, 5, 0.45);
      paint(ctx, acc, line, 1);
      ctx.shadowBlur = 0;
      break;
    case 'feather':
      for (const a of [-0.45, 0, 0.45]) {
        ctx.save();
        ctx.rotate(a + Math.sin(t * 2 + a) * 0.06);
        leafShape(ctx, 0, 0, 20 * s, 4.5 * s);
        paint(ctx, a === 0 ? acc : p.sil ? p.body : p.wing, p.sil ? null : shade(p.wing, -0.35), 1);
        ctx.restore();
      }
      break;
    case 'crystal':
      for (const a of [-0.5, 0, 0.5]) {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -2.5 * s);
        ctx.lineTo((a === 0 ? 15 : 10) * s, 0);
        ctx.lineTo(0, 2.5 * s);
        ctx.closePath();
        paint(ctx, acc, line, 1);
        ctx.restore();
      }
      break;
    case 'curl':
      ctx.strokeStyle = p.sil ? p.body : p.body;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = i * 0.45;
        const r = (20 - i) * 0.45 * s;
        ctx.lineTo(4 * s + Math.cos(a - PI / 2) * r, -r * 0.2 + Math.sin(a - PI / 2) * r + 8 * s);
      }
      ctx.stroke();
      if (!p.sil) {
        ctx.fillStyle = p.accent;
        star(ctx, 4 * s, 7 * s, 3 * s);
        ctx.fill();
      }
      break;
    case 'club':
      ellipse(ctx, 5 * s, 0, 6.5 * s, 6 * s);
      paint(ctx, p.sil ? p.body : shade(p.body, -0.08), p.sil ? null : p.line, 1.4);
      if (!p.sil) {
        ctx.fillStyle = p.horn;
        for (const a of [-1.2, 0, 1.2]) {
          ctx.beginPath();
          ctx.moveTo(5 * s + Math.cos(a) * 5 * s, Math.sin(a) * 5 * s);
          ctx.lineTo(5 * s + Math.cos(a) * 10 * s, Math.sin(a) * 10 * s);
          ctx.lineTo(5 * s + Math.cos(a + 0.4) * 5 * s, Math.sin(a + 0.4) * 5 * s);
          ctx.fill();
        }
      }
      break;
  }
  ctx.restore();
}

// =================================================================================================
// Wings
// =================================================================================================

function drawWing(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, x: number, y: number, flap: number, far: boolean, t: number) {
  const S = 48 * g.wing * (art.wings === 'tiny' ? 0.42 : art.wings === 'fin' ? 0.6 : 1);
  const dark = (c: string) => (p.sil ? p.body : far ? shade(c, -0.22) : c);
  const base = -0.55 + flap;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(base);
  const wing = dark(p.wing);
  const wing2 = dark(p.wing2);
  const bone = p.sil ? null : mix(shade(wing, -0.45), '#2B1B52', 0.25);
  const wg = (len: number): CanvasGradient | string => {
    if (p.sil) return p.body;
    const q = ctx.createRadialGradient(0, 0, 0, 0, 0, len);
    q.addColorStop(0, shade(wing, -0.2));
    q.addColorStop(0.5, wing);
    q.addColorStop(1, shade(wing, 0.28));
    return q;
  };
  const wg2 = (len: number): CanvasGradient | string => {
    if (p.sil) return p.body;
    const q = ctx.createRadialGradient(0, 0, 0, 0, 0, len);
    q.addColorStop(0, shade(wing2, -0.18));
    q.addColorStop(1, shade(wing2, 0.25));
    return q;
  };
  switch (art.wings) {
    case 'bat':
    case 'tiny': {
      const tip: [number, number] = [-0.08 * S, -1.0 * S];
      const f2: [number, number] = [-0.55 * S, -0.78 * S];
      const f3: [number, number] = [-0.86 * S, -0.42 * S];
      const end: [number, number] = [-0.62 * S, -0.02 * S];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.22 * S, -0.55 * S, tip[0], tip[1]);
      const scallop = (a: [number, number], b: [number, number]) => ctx.quadraticCurveTo(((a[0] + b[0]) / 2) * 0.72, ((a[1] + b[1]) / 2) * 0.72, b[0], b[1]);
      scallop(tip, f2);
      scallop(f2, f3);
      scallop(f3, end);
      ctx.quadraticCurveTo(-0.3 * S, 0.06 * S, 0, 0);
      ctx.closePath();
      paint(ctx, wg(S), bone, 1.8);
      if (!p.sil) {
        ctx.strokeStyle = rgba(bone!, 0.75);
        ctx.lineWidth = 1.6;
        for (const f of [tip, f2, f3]) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(f[0] * 0.92, f[1] * 0.92);
          ctx.stroke();
        }
        ctx.strokeStyle = bone!;
        ctx.lineWidth = 0.1 * S;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(0.2 * S, -0.5 * S, tip[0] + 1, tip[1] + 2);
        ctx.stroke();
        ctx.strokeStyle = shade(p.body, far ? -0.2 : 0.1);
        ctx.lineWidth = 0.055 * S;
        ctx.stroke();
        if (!far && art.wings === 'bat') {
          ctx.beginPath();
          ctx.moveTo(tip[0] - 1, tip[1] + 5);
          ctx.quadraticCurveTo(tip[0] + 1, tip[1] - 2, tip[0] + 6 * g.wing, tip[1] - 2);
          ctx.quadraticCurveTo(tip[0] + 4, tip[1] + 2, tip[0] + 3, tip[1] + 7);
          ctx.closePath();
          paint(ctx, p.horn, bone, 0.9);
        }
      }
      break;
    }
    case 'feather':
    case 'flame': {
      const n = 6;
      for (let i = n - 1; i >= 0; i--) {
        const a = -0.05 - i * 0.2;
        const len = S * (1.05 - i * 0.09);
        ctx.save();
        ctx.rotate(a - PI / 2);
        if (art.wings === 'flame') {
          const sc = len / 17;
          ctx.scale(1, 0.75);
          flameShape(ctx, sc, t, i);
          paint(ctx, p.sil ? p.body : i % 2 ? dark(p.wing2) : dark(p.wing), null);
          if (!p.sil) {
            ctx.scale(0.7, 0.5);
            flameShape(ctx, sc, t, i + 2);
            ctx.fillStyle = rgba('#FFF2A8', 0.8);
            ctx.fill();
          }
        } else {
          leafShape(ctx, 0, 0, len, S * 0.17);
          paint(ctx, i % 2 ? wg2(len) : wg(len), bone, 1.5);
        }
        ctx.restore();
      }
      // coverts
      if (!p.sil) {
        ctx.fillStyle = dark(p.accent);
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate(-0.25 - i * 0.28 - PI / 2);
          leafShape(ctx, 0, 0, S * 0.42, S * 0.11);
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }
    case 'fin': {
      ctx.globalAlpha = p.sil ? 1 : 0.88;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const pts = 5;
      for (let i = 0; i <= pts; i++) {
        const a = -PI / 2 - 0.1 - (i / pts) * 1.3;
        const r = S * (i % 2 ? 0.86 : 1);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      paint(ctx, wg(S), bone, 1.6);
      ctx.globalAlpha = 1;
      if (!p.sil) {
        ctx.strokeStyle = rgba(bone!, 0.6);
        ctx.lineWidth = 1;
        for (let i = 0; i <= pts; i += 2) {
          const a = -PI / 2 - 0.1 - (i / pts) * 1.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * S * 0.95, Math.sin(a) * S * 0.95);
          ctx.stroke();
        }
      }
      break;
    }
    case 'leaf': {
      for (const [a, l] of [
        [-0.25, 1],
        [-0.85, 0.75],
      ]) {
        ctx.save();
        ctx.rotate(a - PI / 2);
        leafShape(ctx, 0, 0, S * l, S * 0.36 * l);
        paint(ctx, wg(S), bone, 1.6);
        if (!p.sil) {
          ctx.strokeStyle = bone!;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(S * l * 0.92, 0);
          for (let v = 1; v < 4; v++) {
            ctx.moveTo(S * l * v * 0.22, 0);
            ctx.lineTo(S * l * (v * 0.22 + 0.1), -S * 0.12 * l);
            ctx.moveTo(S * l * v * 0.22, 0);
            ctx.lineTo(S * l * (v * 0.22 + 0.1), S * 0.12 * l);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }
    case 'butterfly': {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.1 * S, -0.9 * S, -0.9 * S, -1.15 * S, -0.8 * S, -0.4 * S);
      ctx.bezierCurveTo(-0.75 * S, -0.15 * S, -0.3 * S, -0.1 * S, 0, 0);
      paint(ctx, wg(S), bone, 1.7);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-0.3 * S, 0.05 * S, -0.75 * S, 0.1 * S, -0.62 * S, 0.32 * S);
      ctx.bezierCurveTo(-0.45 * S, 0.5 * S, -0.1 * S, 0.25 * S, 0, 0);
      paint(ctx, wg2(S * 0.7), bone, 1.7);
      if (!p.sil) {
        ctx.fillStyle = rgba('#FFFFFF', 0.7);
        ellipse(ctx, -0.48 * S, -0.62 * S, 0.1 * S, 0.1 * S);
        ctx.fill();
        ctx.fillStyle = rgba(p.accent, 0.9);
        ellipse(ctx, -0.6 * S, -0.45 * S, 0.12 * S, 0.12 * S);
        ctx.fill();
        ellipse(ctx, -0.45 * S, 0.22 * S, 0.07 * S, 0.07 * S);
        ctx.fill();
      }
      break;
    }
    case 'crystal': {
      for (const [a, l] of [
        [-0.1, 1],
        [-0.55, 0.85],
        [-1.0, 0.65],
      ]) {
        ctx.save();
        ctx.rotate(a - PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(S * l * 0.55, -S * 0.12);
        ctx.lineTo(S * l, 0);
        ctx.lineTo(S * l * 0.55, S * 0.1);
        ctx.closePath();
        ctx.globalAlpha = p.sil ? 1 : 0.9;
        paint(ctx, wg(S), bone, 1.5);
        ctx.globalAlpha = 1;
        if (!p.sil) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.moveTo(S * 0.1, 0);
          ctx.lineTo(S * l * 0.55, -S * 0.1);
          ctx.lineTo(S * l * 0.9, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case 'cloud': {
      ctx.fillStyle = p.sil ? p.body : far ? '#E3EEF5' : '#FFFFFF';
      ctx.strokeStyle = p.sil ? p.body : '#BFD6E6';
      ctx.lineWidth = 1.2;
      for (const [dx, dy, r] of [
        [-0.15, -0.35, 0.26],
        [-0.42, -0.6, 0.24],
        [-0.15, -0.75, 0.2],
        [-0.6, -0.3, 0.22],
        [-0.35, -0.18, 0.2],
      ]) {
        ellipse(ctx, dx * S, dy * S, r * S, r * S * 0.85);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'petal': {
      for (const a of [-0.1, -0.6, -1.1]) {
        ctx.save();
        ctx.rotate(a - PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(S * 0.4, -S * 0.32, S * 0.95, -S * 0.2, S, 0);
        ctx.bezierCurveTo(S * 0.95, S * 0.2, S * 0.4, S * 0.32, 0, 0);
        ctx.globalAlpha = p.sil ? 1 : 0.92;
        paint(ctx, a === -0.6 ? wg2(S) : wg(S), bone, 1.5);
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      break;
    }
    case 'none':
      break;
  }
  ctx.restore();
}

// =================================================================================================
// Head and face
// =================================================================================================

function drawEar(ctx: Ctx, art: DragonArt, p: Pal, x: number, y: number, r: number, far: boolean) {
  if (art.ears === 'none') return;
  const col = p.sil ? p.body : far ? shade(p.body, -0.2) : p.body;
  const inner = p.sil ? p.body : far ? shade(p.accent, -0.2) : p.accent;
  const line = p.sil ? null : shade(col, -0.4);
  const s = r / 17;
  ctx.save();
  ctx.translate(x - (far ? 3 : 0), y);
  switch (art.ears) {
    case 'pointy':
      ctx.beginPath();
      ctx.moveTo(-5 * s, 3 * s);
      ctx.quadraticCurveTo(-9 * s, -8 * s, -10 * s, -14 * s);
      ctx.quadraticCurveTo(-2 * s, -9 * s, 4 * s, 0);
      ctx.closePath();
      paint(ctx, col, line, 1.3);
      if (!p.sil) {
        ctx.beginPath();
        ctx.moveTo(-4 * s, 1 * s);
        ctx.quadraticCurveTo(-7 * s, -6 * s, -8 * s, -10 * s);
        ctx.quadraticCurveTo(-2 * s, -6 * s, 1 * s, 0);
        ctx.fillStyle = inner;
        ctx.fill();
      }
      break;
    case 'floppy':
      ctx.beginPath();
      ctx.moveTo(-2 * s, -2 * s);
      ctx.quadraticCurveTo(-14 * s, -4 * s, -16 * s, 6 * s);
      ctx.quadraticCurveTo(-9 * s, 9 * s, 3 * s, 2 * s);
      ctx.closePath();
      paint(ctx, col, line, 1.3);
      break;
    case 'fin':
      ctx.beginPath();
      ctx.moveTo(0, 2 * s);
      ctx.lineTo(-14 * s, -8 * s);
      ctx.lineTo(-11 * s, -1 * s);
      ctx.lineTo(-15 * s, 3 * s);
      ctx.lineTo(-9 * s, 6 * s);
      ctx.closePath();
      ctx.globalAlpha = p.sil ? 1 : 0.9;
      paint(ctx, p.sil ? p.body : far ? shade(p.wing, -0.2) : p.wing, p.sil ? null : shade(p.wing, -0.35), 1.2);
      ctx.globalAlpha = 1;
      break;
    case 'feather':
      for (const a of [-0.35, -0.05]) {
        ctx.save();
        ctx.rotate(PI + a + 0.6);
        leafShape(ctx, 0, 0, 15 * s, 3.5 * s);
        paint(ctx, p.sil ? p.body : far ? shade(p.accent, -0.2) : p.accent, line, 1);
        ctx.restore();
      }
      break;
    case 'leaf':
      ctx.rotate(PI + 0.8);
      leafShape(ctx, 0, 0, 15 * s, 5 * s);
      paint(ctx, p.sil ? p.body : far ? shade(p.wing, -0.2) : p.wing, line, 1.1);
      break;
  }
  ctx.restore();
}

function drawHorns(ctx: Ctx, art: DragonArt, p: Pal, x: number, y: number, s: number, far: boolean, t: number) {
  if (art.horns === 'none') return;
  const col = p.sil ? p.body : far ? shade(p.horn, -0.22) : p.horn;
  const line = p.sil ? null : shade(p.horn, -0.4);
  ctx.save();
  ctx.translate(x - (far ? 4 : 0), y + (far ? 1 : 0));
  ctx.scale(s, s);
  switch (art.horns) {
    case 'nubs':
      ctx.beginPath();
      ctx.moveTo(-4.4, 2);
      ctx.bezierCurveTo(-5, -4, -5, -8, -7, -10.5);
      ctx.bezierCurveTo(-1, -10, 3.4, -5, 3.8, 1.4);
      ctx.closePath();
      paint(ctx, col, line, 1.3);
      break;
    case 'curved':
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.bezierCurveTo(-6, -6, -9, -11, -15, -13);
      ctx.bezierCurveTo(-5, -16, 4, -9, 4.5, 1);
      ctx.closePath();
      paint(ctx, col, line, 1.2);
      break;
    case 'swept':
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.bezierCurveTo(-9, -5, -16, -8, -24, -8);
      ctx.bezierCurveTo(-14, -14, -2, -11, 5, 0);
      ctx.closePath();
      paint(ctx, col, line, 1.2);
      break;
    case 'ram': {
      const curl = () => {
        ctx.beginPath();
        for (let i = 0; i < 17; i++) {
          const a = -PI / 2 - i * 0.34,
            r = 10.5 - i * 0.48;
          ctx.lineTo(-3 + Math.cos(a) * r, 4 + Math.sin(a) * r);
        }
      };
      if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 7.4;
        curl();
        ctx.stroke();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      curl();
      ctx.stroke();
      if (line) {
        ctx.strokeStyle = rgba(line, 0.45);
        ctx.lineWidth = 1;
        for (let i = 1; i < 12; i += 2) {
          const a = -PI / 2 - i * 0.34,
            r = 10.5 - i * 0.48;
          ctx.beginPath();
          ctx.moveTo(-3 + Math.cos(a) * (r - 2.2), 4 + Math.sin(a) * (r - 2.2));
          ctx.lineTo(-3 + Math.cos(a) * (r + 2.2), 4 + Math.sin(a) * (r + 2.2));
          ctx.stroke();
        }
      }
      break;
    }
    case 'antlers': {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(-2, -10, -8, -18);
      ctx.moveTo(-2, -7);
      ctx.lineTo(4, -13);
      ctx.moveTo(-5, -13);
      ctx.lineTo(-12, -15);
      ctx.moveTo(-6, -15);
      ctx.lineTo(-4, -22);
      ctx.stroke();
      if (!p.sil && art.extras.includes('flowerCrown')) {
        ctx.fillStyle = '#7BD35A';
        leafShape(ctx, 4, -13, 6, 2.5);
        ctx.fill();
      }
      break;
    }
    case 'crystal':
      for (const [dx, h, a] of [
        [0, 14, -0.15],
        [-5, 9, -0.6],
      ]) {
        ctx.save();
        ctx.translate(dx, 0);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-3, 2);
        ctx.lineTo(-2, -h * 0.7);
        ctx.lineTo(0, -h);
        ctx.lineTo(2.5, -h * 0.6);
        ctx.lineTo(3, 2);
        ctx.closePath();
        paint(ctx, col, line, 1);
        if (!p.sil) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-1.5, -h * 0.6, 1.2, h * 0.5);
        }
        ctx.restore();
      }
      break;
    case 'unicorn':
      if (far) break;
      ctx.rotate(0.5);
      ctx.beginPath();
      ctx.moveTo(-3.5, 2);
      ctx.lineTo(0, -20);
      ctx.lineTo(3.5, 2);
      ctx.closePath();
      if (!p.sil) {
        ctx.shadowColor = p.horn;
        ctx.shadowBlur = 6 + Math.sin(t * 3) * 3;
      }
      paint(ctx, col, line, 1);
      ctx.shadowBlur = 0;
      if (!p.sil) {
        ctx.strokeStyle = shade(p.horn, -0.25);
        ctx.lineWidth = 1;
        for (let i = 1; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(-3 + i * 0.6, 2 - i * 4.2);
          ctx.lineTo(2.5 - i * 0.55, -1 - i * 4.2);
          ctx.stroke();
        }
      }
      break;
    case 'crown':
      if (far) break;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-11, -8);
      ctx.lineTo(-6, -3);
      ctx.lineTo(-3, -12);
      ctx.lineTo(0, -3);
      ctx.lineTo(5, -9);
      ctx.lineTo(5, 2);
      ctx.closePath();
      if (!p.sil) {
        ctx.shadowColor = p.horn;
        ctx.shadowBlur = 6;
      }
      paint(ctx, col, line, 1);
      ctx.shadowBlur = 0;
      if (!p.sil) {
        ctx.fillStyle = '#FFFFFF';
        ellipse(ctx, -3, -6, 1.3, 1.3);
        ctx.fill();
      }
      break;
    case 'coral': {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-2, -8);
      ctx.lineTo(-7, -14);
      ctx.moveTo(-2, -8);
      ctx.lineTo(3, -15);
      ctx.moveTo(-5, -11);
      ctx.lineTo(-9, -9);
      ctx.stroke();
      if (!p.sil) {
        ctx.fillStyle = shade(p.horn, 0.3);
        for (const [cx, cy] of [
          [-7, -14],
          [3, -15],
          [-9, -9],
        ]) {
          ellipse(ctx, cx, cy, 2, 2);
          ctx.fill();
        }
      }
      break;
    }
  }
  ctx.restore();
}

function drawAura(ctx: Ctx, p: Pal, x: number, y: number, g: Geom, t: number) {
  const r = g.bodyW * 0.9 + Math.sin(t * 2) * 4;
  const grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  grad.addColorStop(0, rgba(p.glow, 0.35));
  grad.addColorStop(1, rgba(p.glow, 0));
  ctx.fillStyle = grad;
  ellipse(ctx, x, y, r, r * 0.85);
  ctx.fill();
}

/** Where the mouth is (for flames, bubbles...), relative to the dragon origin, before scaling. */
export function mouthPoint(sp: SpeciesDef, stage: Stage): { x: number; y: number } {
  const g = geom(sp.art, stage);
  const legLen = g.legLen;
  const by = -(legLen + g.bodyH * 0.44);
  const hx = g.bodyW * 0.4 + g.neck * 0.55 + g.headR * 0.35;
  const hy = by - g.bodyH * 0.42 - g.neck * 0.85 - g.headR * 0.45;
  const reach = sp.art.head === 'long' ? 1.9 : 1.25;
  return { x: hx + g.headR * reach, y: hy + g.headR * 0.4 };
}

/** Approximate height of the dragon (for name tags, hit boxes), before scaling. */
export function dragonHeight(sp: SpeciesDef, stage: Stage): number {
  const g = geom(sp.art, stage);
  return g.legLen + g.bodyH * 0.9 + g.neck * 0.85 + g.headR * 1.9;
}
// ===== refined main entry =====
type Poly = [number, number][];
const mixc = mix;
const TINT = '#2B1B52';
const shadowOf = (c: string, a: number) => mixc(shade(c, -a * 0.46), TINT, a * 0.24);
function bez(a: [number, number], b: [number, number], c: [number, number], d: [number, number], n = 12): Poly {
  const out: Poly = [];
  for (let i = 0; i < n; i++) {
    const t = i / n,
      u = 1 - t;
    out.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ]);
  }
  return out;
}
function cw(p: Poly): Poly {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return a < 0 ? [...p].reverse() : p;
}
function addPoly(path: Path2D, poly: Poly) {
  const p = cw(poly);
  path.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) path.lineTo(p[i][0], p[i][1]);
  path.closePath();
}
function bodyPoly(art: DragonArt, bx: number, by: number, w: number, h: number): Poly {
  if (art.body === 'round' || art.body === 'fluffy') {
    const out: Poly = [];
    const N = art.body === 'fluffy' ? 120 : 48;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2;
      const r = art.body === 'fluffy' ? 0.97 + 0.12 * Math.abs(Math.sin(a * 6)) : 1;
      out.push([bx + Math.cos(a) * w * 0.5 * r, by + Math.sin(a) * h * 0.5 * r]);
    }
    return out;
  }
  const ch = art.body === 'stocky' ? 0.18 : 0.3;
  const P = (x: number, y: number): [number, number] => [bx + x * w, by + y * h];
  return [
    ...bez(P(-0.5, 0.05), P(-0.5, -0.6), P(0.1, -0.62 - ch * 0.1), P(0.46, -ch)),
    ...bez(P(0.46, -ch), P(0.62, 0.1), P(0.36, 0.5), P(0.02, 0.48)),
    ...bez(P(0.02, 0.48), P(-0.34, 0.46), P(-0.5, 0.36), P(-0.5, 0.05)),
  ];
}
function headPoly(art: DragonArt, hx: number, hy: number, r: number, sn: number): Poly {
  const P = (x: number, y: number): [number, number] => [hx + x * r, hy + y * r];
  if (art.head === 'beak') {
    const o: Poly = [];
    for (let i = 0; i < 40; i++) o.push([hx + Math.cos((i / 40) * PI * 2) * r, hy + Math.sin((i / 40) * PI * 2) * r]);
    return o;
  }
  const L = art.head === 'long' ? lerp(1.35, 1.85, (sn - 0.68) / 0.32) : art.head === 'blunt' ? 1.42 : art.head === 'cat' ? 1.22 : lerp(1.2, 1.38, (sn - 0.68) / 0.32);
  const brow = art.head === 'blunt' ? 0.98 : 0.88;
  const top = art.head === 'blunt' ? -0.1 : 0.02;
  return [
    ...bez(P(-1, 0.02), P(-1, -0.62), P(-0.56, -1), P(0, -1)),
    ...bez(P(0, -1), P(0.5, -1), P(brow - 0.06, -0.64), P(brow, -0.2)),
    ...bez(P(brow, -0.2), P(brow + (L - brow) * 0.35, top - 0.1), P(L, top - 0.08), P(L, 0.32)),
    ...bez(P(L, 0.32), P(L, 0.66), P(L - 0.35, 0.8), P(0.55, 0.86)),
    ...bez(P(0.55, 0.86), P(0.1, 0.96), P(-0.34, 1), P(-0.62, 0.8)),
    ...bez(P(-0.62, 0.8), P(-0.9, 0.58), P(-1, 0.32), P(-1, 0.02)),
  ];
}
function neckPoly(g: Geom, bx: number, by: number, hx: number, hy: number) {
  const x0 = bx + g.bodyW * 0.24,
    y0 = by - g.bodyH * 0.04;
  const wb = g.bodyH * 0.46,
    wt = g.headR * 0.56;
  const a = Math.atan2(hy - y0, hx - x0),
    nx = -Math.sin(a),
    ny = Math.cos(a);
  const f0: [number, number] = [x0 + nx * wb * 0.86, y0 + ny * wb * 0.86],
    f1: [number, number] = [hx + nx * wt, hy + ny * wt];
  const b0: [number, number] = [x0 - nx * wb * 1.05, y0 - ny * wb * 1.05],
    b1: [number, number] = [hx - nx * wt, hy - ny * wt];
  const mx = (x0 + hx) / 2,
    my = (y0 + hy) / 2;
  const fc: [number, number] = [mx + nx * wt * 0.9 + 2, my + ny * wt * 0.9 + 2],
    bc: [number, number] = [mx - nx * wt * 0.75 + 2, my - ny * wt * 0.75 + 2];
  return { poly: [...bez(f0, fc, fc, f1), ...bez(b1, bc, bc, b0)] as Poly, f0, fc, f1 };
}
function tailPts(art: DragonArt, g: Geom, bx: number, by: number, t: number, sleep: number, happy: number, fly: number) {
  const serp = art.body === 'serpent';
  let x = serp ? bx - g.bodyW * 0.55 : bx - g.bodyW * 0.3,
    y = serp ? -g.bodyH * 0.5 : by + g.bodyH * 0.04;
  const len = g.tail * (serp ? 1 : 1.12),
    n = 18,
    wag = happy > 0 ? Math.sin(t * 12) * 0.5 * happy : 0;
  const pts: Poly = [];
  // an S-curve: down off the rump, along, then up at the tip
  let ang = serp ? PI - 0.12 : PI - 0.42 - fly * 0.1;
  const curl = art.tail === 'curl' ? 2.3 : 1.75;
  for (let i = 0; i <= n; i++) {
    pts.push([x, y]);
    const u = i / n;
    ang += ((u < 0.22 ? -0.2 : curl) / n) * (1 - sleep) + (sleep * -2.6) / n + ((Math.sin(t * 1.8 - u * 2.2) * 0.12 + wag * u) / n) * 3;
    x += Math.cos(ang) * (len / n);
    y += Math.sin(ang) * (len / n);
    if (y > -4) y = -4;
  }
  return pts;
}
function tailPoly(pts: Poly, w0: number): Poly {
  const l: Poly = [],
    r: Poly = [];
  pts.forEach((q, i) => {
    const a = pts[Math.min(pts.length - 1, i + 1)],
      b = pts[Math.max(0, i - 1)];
    const dx = a[0] - b[0],
      dy = a[1] - b[1],
      m = Math.hypot(dx, dy) || 1,
      u = i / (pts.length - 1);
    const w = lerp(w0, 2.4, Math.pow(u, 0.72));
    l.push([q[0] - (dy / m) * w, q[1] + (dx / m) * w]);
    r.push([q[0] + (dy / m) * w, q[1] - (dx / m) * w]);
  });
  return [...l, ...r.reverse()];
}

function inside(p: Poly, x: number, y: number) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i],
      [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
/** The outside edge only: points buried in a neighbouring part are skipped, so no seams show. */
function outline(polys: Poly[]): Path2D {
  const out = new Path2D();
  const boxes = polys.map((p) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]);
  polys.forEach((p, k) => {
    let pen = false;
    for (let i = 0; i <= p.length; i++) {
      const [x, y] = p[i % p.length];
      const hid = polys.some((o, m) => m !== k && x > boxes[m][0] && x < boxes[m][1] && y > boxes[m][2] && y < boxes[m][3] && inside(o, x, y));
      if (hid) pen = false;
      else if (pen) out.lineTo(x, y);
      else {
        out.moveTo(x, y);
        pen = true;
      }
    }
  });
  return out;
}
export function drawDragon(ctx: Ctx, sp: SpeciesDef, o: DragonDrawOpts): void {
  const art = sp.art,
    g = geom(art, o.stage),
    p = palette(sp, o.silhouette),
    t = o.t;
  const fly = o.fly ?? 0,
    sleep = o.sleep ?? 0,
    walk = o.walk ?? 0,
    happy = o.happy ?? 0,
    stretch = o.stretch ?? 0,
    squash = o.squash ?? 0;
  const seed = sp.id.length * 7.3,
    serp = art.body === 'serpent';
  if (!p.sil) p.line = mixc(shade(p.body, -0.56), TINT, 0.3);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const lift = Math.max(0, o.lift ?? 0);
  if (!o.noShadow && !p.sil) {
    const k = (1 - fly * 0.4) * Math.max(0.45, 1 - lift / 60),
      rx = g.bodyW * 0.82 * k;
    ctx.save();
    ctx.translate(-2, 1);
    ctx.scale(1, 0.17);
    const sg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    sg.addColorStop(0, 'rgba(28,24,60,0.42)');
    sg.addColorStop(0.6, 'rgba(28,24,60,0.22)');
    sg.addColorStop(1, 'rgba(28,24,60,0)');
    ctx.fillStyle = sg;
    ellipse(ctx, 0, 0, rx, rx);
    ctx.fill();
    ctx.restore();
  }
  if (lift) ctx.translate(0, -lift);
  ctx.scale(1 - squash * 0.12, 1 + squash * 0.14);
  const breathe = Math.sin(t * 2.3 + seed) * (sleep > 0.5 ? 1.4 : 0.8);
  const legLen = g.legLen * (1 - sleep * 0.8) * (1 - fly * 0.35);
  const bx = 0,
    by = -(legLen + g.bodyH * 0.44) + breathe * 0.35;
  const tilt = (fly * -0.12 + stretch * 0.18) * (serp ? 0.3 : 1);
  const look = (o.look ?? 0) + Math.sin(t * 0.7 + seed) * 0.08 * (1 - sleep);
  let hx = bx + g.bodyW * 0.36 + g.neck * 0.5 + g.headR * 0.3,
    hy = by - g.bodyH * 0.4 - g.neck * 0.9 - g.headR * 0.5 - look * 5 + breathe * 0.4;
  if (serp) {
    hx = bx + g.bodyW * 0.42 + g.headR * 0.4;
    hy = by - g.neck * 1.05 - g.headR * 0.4 - look * 5;
  }
  hx = lerp(hx, bx + g.bodyW * 0.52 + g.headR * 0.4, sleep);
  hy = lerp(hy, -g.headR * 0.9, sleep);
  hx += stretch * 8;
  hy = lerp(hy, by + g.bodyH * 0.1, stretch * 0.7);
  hy -= happy * Math.abs(Math.sin(t * 8)) * 2;
  ctx.translate(bx, by);
  ctx.rotate(tilt);
  ctx.translate(-bx, -by);
  if (art.extras.includes('aura') && !p.sil) drawAura(ctx, p, bx, by - 10, g, t);
  const shX = bx + g.bodyW * 0.06,
    shY = by - g.bodyH * 0.34;
  const flap = Math.sin(t * (fly > 0.2 ? 9 : 1.6) + seed) * (fly > 0.2 ? 0.75 : sleep > 0.5 ? 0.02 : 0.06 + happy * 0.25),
    fold = sleep * 0.5;
  const topY = hy - g.headR,
    botY = 0;
  const bodyCol = (y: number) => {
    const u = clamp((y - topY) / (botY - topY));
    return u < 0.45 ? mixc(shade(p.body, 0.2), p.body, u / 0.45) : mixc(p.body, shadowOf(p.body, 0.5), (u - 0.45) / 0.55);
  };
  let skin: CanvasGradient | string = p.body;
  if (!p.sil) {
    skin = ctx.createLinearGradient(0, topY, 0, botY);
    for (const u of [0, 0.25, 0.45, 0.72, 1]) (skin as CanvasGradient).addColorStop(u, bodyCol(topY + u * (botY - topY)));
  }

  if (art.wings !== 'none') drawWing(ctx, art, p, g, shX + 7, shY - 2, flap * 1.1 - 0.02 + fold, true, t);
  if (!serp && art.legs > 0) drawLegs2(ctx, art, p, g, bx, by, legLen, t, walk, fly, sleep, true, bodyCol);
  const tp = tailPts(art, g, bx, by, t, sleep, happy, fly);
  const e = tp[tp.length - 1],
    pr = tp[tp.length - 3];
  drawTailTip(ctx, art, p, g, e[0], e[1], Math.atan2(e[1] - pr[1], e[0] - pr[0]), t);
  drawBack(ctx, art, p, g, bx, by, hx, hy, t, true);
  const hs = g.horn * (g.headR / 17);
  if (!serp || true) {
    if (art.back === 'mane' && !p.sil) drawManeBack(ctx, p, hx, hy, g);
    drawHorns(ctx, art, p, hx - g.headR * 0.22, hy - g.headR * 0.7, hs, true, t);
    drawEar(ctx, art, p, hx - g.headR * 0.42, hy - g.headR * 0.5, g.headR, true);
  }

  const all = new Path2D();
  const tail = tailPoly(tp, serp ? g.bodyH * 0.48 : g.bodyH * 0.34);
  const polys: Poly[] = [];
  const add = (q: Poly) => {
    polys.push(q);
    addPoly(all, q);
  };
  if (!serp) add(tail);
  let nk: ReturnType<typeof neckPoly> | null = null;
  const head = headPoly(art, hx, hy, g.headR, g.snout);
  if (serp) {
    // tail, body and neck are one ribbon
    const pts = serpentPoints(g, bx, by, hx, hy, t, sleep) as Poly,
      th = g.bodyH / 2,
      line = [...tp].reverse().concat(pts.slice(1)),
      nT = tp.length;
    add(
      ribbon(
        line,
        line.map((_, i) => (i < nT ? lerp(2.4, th, Math.pow(i / (nT - 1), 0.8)) : lerp(th, g.headR * 0.62, (i - nT) / (pts.length - 2)))),
      ),
    );
  } else {
    add(bodyPoly(art, bx, by, g.bodyW, g.bodyH));
    nk = neckPoly(g, bx, by, hx, hy);
    add(nk.poly);
  }
  add(head);
  const edge = p.sil ? all : outline(polys);
  if (!p.sil) {
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 3.6;
    ctx.stroke(all);
  }
  ctx.fillStyle = skin;
  ctx.fill(all);
  if (!p.sil) {
    ctx.save();
    ctx.clip(all);
    const belly = ctx.createLinearGradient(0, hy, 0, 0);
    belly.addColorStop(0, shade(p.belly, 0.12));
    belly.addColorStop(0.55, p.belly);
    belly.addColorStop(1, shadowOf(p.belly, 0.5));
    ctx.strokeStyle = belly;
    ctx.fillStyle = belly;
    const w = g.bodyW,
      h = g.bodyH;
    if (nk) {
      ctx.lineWidth = g.headR * 0.62;
      ctx.beginPath();
      ctx.moveTo(nk.f1[0] - 1, nk.f1[1]);
      ctx.quadraticCurveTo(nk.fc[0], nk.fc[1], bx + w * 0.44, by + h * 0.12);
      ctx.quadraticCurveTo(bx + w * 0.4, by + h * 0.42, bx + w * 0.05, by + h * 0.46);
      ctx.stroke();
      ellipse(ctx, bx + w * 0.1, by + h * 0.45, w * 0.42, h * 0.32);
      ctx.fill();
      ctx.strokeStyle = rgba(shadowOf(p.belly, 0.9), 0.3);
      ctx.lineWidth = 1.2;
      const n = 6;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.6) / n;
        const x = lerp(bx + w * 0.5, nk.f1[0] + 1, u),
          y = lerp(by + h * 0.12, nk.f1[1] + 3, u);
        ctx.beginPath();
        ctx.moveTo(x - g.headR * 0.46, y - 1.5);
        ctx.quadraticCurveTo(x - 2, y + 3, x + 7, y - 1);
        ctx.stroke();
      }
    } else {
      const pts = serpentPoints(g, bx, by, hx, hy, t, sleep);
      strokeThroughPoints(
        ctx,
        pts.map(([x, y]) => [x + 3, y + g.bodyH * 0.3] as [number, number]),
      );
      ctx.lineWidth = g.bodyH * 0.44;
      ctx.stroke();
    }
    if (nk) {
      ctx.save();
      const bp = new Path2D();
      addPoly(bp, bodyPoly(art, bx, by, w, h));
      ctx.clip(bp);
      drawPattern(ctx, art, p, g, bx, by, seed, t);
      ctx.restore();
    } else if (art.pattern !== 'none') {
      const pts = serpentPoints(g, bx, by, hx, hy, t, sleep);
      for (let i = 1; i < pts.length - 2; i++) {
        const [x, y] = pts[i];
        if (art.pattern === 'stars') {
          ctx.fillStyle = p.accent;
          star(ctx, x, y - g.bodyH * 0.22, i % 2 ? 3.4 : 2.2);
          ctx.fill();
        } else {
          ctx.strokeStyle = rgba(p.line, 0.4);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y - g.bodyH * 0.16, 3.6, 0.2, PI - 0.2);
          ctx.stroke();
        }
      }
    }
    // soft volume, then a light rim on top and a cool one underneath
    const vol = ctx.createRadialGradient(bx - w * 0.05, by - h * 0.42, 2, bx - w * 0.05, by - h * 0.3, w * 0.5);
    vol.addColorStop(0, 'rgba(255,255,255,0.32)');
    vol.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = vol;
    ctx.fillRect(bx - w, by - h, w * 1.6, h);
    ctx.save();
    ctx.translate(0, 3.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3.2;
    ctx.stroke(edge);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -4);
    ctx.strokeStyle = rgba(TINT, 0.13);
    ctx.lineWidth = 8;
    ctx.stroke(edge);
    ctx.restore();
    // shade the head casts on the neck
    if (nk) {
      const js = ctx.createRadialGradient(hx - 2, hy + g.headR * 0.75, 1, hx - 2, hy + g.headR * 0.75, g.headR * 0.9);
      js.addColorStop(0, rgba(TINT, 0.34));
      js.addColorStop(1, rgba(TINT, 0));
      ctx.fillStyle = js;
      ctx.fillRect(hx - g.headR * 1.3, hy, g.headR * 3, g.headR * 2.2);
    }
    ctx.restore();
  }
  drawBack(ctx, art, p, g, bx, by, hx, hy, t, false);
  if (!serp && art.legs > 0) drawLegs2(ctx, art, p, g, bx, by, legLen, t, walk, fly, sleep, false, bodyCol);
  // head on top, with its jaw line
  /*BEARD2*/
  if (art.extras.includes('beard') && !p.sil && sleep < 0.5) {
    const r = g.headR,
      sw = Math.sin(t * 1.6) * 1.5;
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.35, hy + r * 0.6);
    ctx.bezierCurveTo(hx - r * 0.4, hy + r * 1.2, hx - r * 0.05 + sw, hy + r * 1.35, hx - r * 0.1 + sw, hy + r * 1.75);
    ctx.bezierCurveTo(hx + r * 0.3 + sw, hy + r * 1.7, hx + r * 0.4, hy + r * 1.6, hx + r * 0.5 + sw, hy + r * 1.95);
    ctx.bezierCurveTo(hx + r * 0.95, hy + r * 1.6, hx + r * 1.2, hy + r * 1.2, hx + r * 1.15, hy + r * 0.6);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, hy + r * 0.7, 0, hy + r * 1.9);
    bg.addColorStop(0, shadowOf(p.belly, 0.45));
    bg.addColorStop(0.5, p.belly);
    bg.addColorStop(1, shade(p.belly, 0.4));
    paint(ctx, bg, p.line, 1.7);
    ctx.strokeStyle = rgba(p.line, 0.35);
    ctx.lineWidth = 1.2;
    for (const d of [0.15, 0.5, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(hx + r * d, hy + r);
      ctx.quadraticCurveTo(hx + r * (d + 0.05), hy + r * 1.2, hx + r * (d - 0.03) + sw, hy + r * 1.5);
      ctx.stroke();
    }
  }
  const hp = new Path2D();
  addPoly(hp, head);
  if (!p.sil) {
    ctx.save();
    ctx.clip(all);
    ctx.strokeStyle = rgba(p.line, 0.55);
    ctx.lineWidth = 2.6;
    ctx.stroke(hp);
    ctx.restore();
    const r = g.headR,
      hg = ctx.createLinearGradient(hx, hy - r, hx, hy + r);
    hg.addColorStop(0, shade(p.body, 0.26));
    hg.addColorStop(0.5, shade(p.body, 0.06));
    hg.addColorStop(1, shadowOf(p.body, 0.24));
    ctx.fillStyle = hg;
    ctx.fill(hp);
    ctx.save();
    ctx.clip(hp);
    ctx.save();
    ctx.translate(0, 3.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke(hp);
    ctx.restore();
    if (art.head !== 'beak') {
      const mz = ctx.createRadialGradient(hx + r * 0.8, hy + r * 0.75, 1, hx + r * 0.8, hy + r * 0.75, r * 0.95);
      mz.addColorStop(0, rgba(shade(p.belly, 0.1), 0.95));
      mz.addColorStop(0.62, rgba(p.belly, 0.8));
      mz.addColorStop(1, rgba(p.belly, 0));
      ctx.fillStyle = mz;
      ctx.fillRect(hx - r, hy, r * 3.2, r * 1.2);
    }
    ctx.restore();
  }
  drawFace(ctx, art, p, g, hx, hy, t, o, seed, sp);
  if (art.wings !== 'none') drawWing(ctx, art, p, g, shX, shY, flap - fold * 0.2, false, t);
  ctx.restore();
}
function ribbon(pts: Poly, ws: number[]): Poly {
  const l: Poly = [],
    r: Poly = [];
  pts.forEach((q, i) => {
    const a = pts[Math.min(pts.length - 1, i + 1)],
      b = pts[Math.max(0, i - 1)];
    const dx = a[0] - b[0],
      dy = a[1] - b[1],
      m = Math.hypot(dx, dy) || 1,
      w = ws[i];
    l.push([q[0] - (dy / m) * w, q[1] + (dx / m) * w]);
    r.push([q[0] + (dy / m) * w, q[1] - (dx / m) * w]);
  });
  return [...l, ...r.reverse()];
}

function drawLegs2(
  ctx: Ctx,
  art: DragonArt,
  p: Pal,
  g: Geom,
  bx: number,
  by: number,
  legLen: number,
  t: number,
  walk: number,
  fly: number,
  sleep: number,
  far: boolean,
  bodyCol: (y: number) => string,
) {
  const w = g.bodyW,
    h = g.bodyH,
    th = lerp(8.5, art.body === 'stocky' ? 13.5 : 11, g.k);
  const pairs: [number, boolean][] =
    art.legs === 2
      ? [[-0.02, true]]
      : [
          [0.25, false],
          [-0.27, true],
        ];
  for (const [i, [px, hind]] of pairs.entries()) {
    const ph = (i === 0 ? 0 : PI) + (far ? PI : 0),
      swing = Math.sin(t * 11 + ph) * 0.45 * walk + fly * (hind ? 0.75 : -0.5);
    const x = bx + px * w + (far ? 8 : 0),
      y = by + h * 0.1,
      len = Math.max(5, legLen + h * 0.36 - (far ? 2 : 0));
    const top = p.sil ? p.body : far ? shadowOf(p.body, 0.55) : bodyCol(y),
      bot = p.sil ? p.body : shadowOf(p.body, far ? 0.8 : 0.36);
    const gr = ctx.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, top);
    gr.addColorStop(1, far ? bot : shadowOf(p.body, 0.24));
    if (sleep > 0.6) {
      ctx.save();
      ctx.translate(x + 6, -3.6);
      ellipse(ctx, 0, 0, th * 0.8, 4);
      paint(ctx, bot, p.sil ? null : p.line, 1.5);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);
    const T = hind ? th * 1.22 : th * 0.8,
      A = th * 0.46,
      f = len - th * 0.5;
    // thigh -> ankle, then a soft round paw
    const bk = bez([-T, -T * 0.1], [-T * 1.05, len * 0.42], [-A * (hind ? 2 : 1.2), len * 0.55], [-A, f], 14),
      fr = bez([A, f], [A * 1.1, len * 0.6], [T * 1.05, len * 0.42], [T, -T * 0.1], 14);
    const cap = bez([T, -T * 0.1], [T, -T * 1.3], [-T, -T * 1.3], [-T, -T * 0.1], 14);
    const path = (q: Poly, close: boolean) => {
      ctx.beginPath();
      q.forEach(([a, b], j) => (j ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      if (close) ctx.closePath();
    };
    ctx.fillStyle = gr;
    path([...bk, [-A, f], ...fr, ...cap], true);
    ctx.fill();
    if (!p.sil) {
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 1.8;
      path([...cap.slice(8), ...bk, [-A, f]], false);
      ctx.globalAlpha = far ? 1 : 0.9;
      ctx.stroke();
      path([...fr, [T, -T * 0.1]], false);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ellipse(ctx, A * 0.75, len - th * 0.36, th * 0.92, th * 0.52);
    paint(ctx, p.sil ? p.body : far ? bot : mixc(bot, p.body, 0.45), p.sil ? null : p.line, 1.8);
    if (!p.sil) {
      ctx.fillStyle = far ? shadowOf(p.horn, 0.5) : shade(p.horn, 0.12);
      ctx.strokeStyle = rgba(p.line, 0.75);
      ctx.lineWidth = 0.8;
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.ellipse(A * 0.75 + th * (0.78 - c * 0.46), len - th * 0.1, th * 0.17, th * 0.2, 0, PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

const IRIS: Record<string, [string, string]> = {
  fire: ['#FFB52E', '#B8390E'],
  water: ['#59E0F5', '#145A9E'],
  earth: ['#F0B95A', '#6E3F16'],
  nature: ['#A6E64F', '#1F6B3A'],
  air: ['#7FD4FF', '#2B62B5'],
  ice: ['#8FE6FF', '#2A5FA8'],
  lightning: ['#C79BFF', '#5524B5'],
  light: ['#FFC44D', '#A4541A'],
  shadow: ['#D3A6FF', '#4A1FA0'],
  ancient: ['#8CF5DC', '#0F6A72'],
};

function drawFace(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, hx: number, hy: number, t: number, o: DragonDrawOpts, seed: number, sp: SpeciesDef) {
  const r = g.headR,
    sleep = o.sleep ?? 0,
    happy = o.happy ?? 0,
    ex = art.extras,
    hs = g.horn * (r / 17);
  if (art.head === 'beak') {
    const bg = ctx.createLinearGradient(0, hy - r * 0.2, 0, hy + r * 0.5);
    bg.addColorStop(0, p.sil ? p.body : shade(p.accent, 0.25));
    bg.addColorStop(1, p.sil ? p.body : shade(p.accent, -0.18));
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.72, hy - r * 0.28);
    ctx.quadraticCurveTo(hx + r * 1.5, hy - r * 0.16, hx + r * (1.3 + g.snout * 0.35), hy + r * 0.42);
    ctx.quadraticCurveTo(hx + r * 1.2, hy + r * 0.5, hx + r * 0.72, hy + r * 0.56);
    ctx.closePath();
    paint(ctx, bg as unknown as string, p.sil ? null : p.line, 1.7);
    if (!p.sil) {
      ctx.beginPath();
      ctx.moveTo(hx + r * 0.7, hy + r * 0.26);
      ctx.quadraticCurveTo(hx + r * 1.1, hy + r * 0.34, hx + r * 1.5, hy + r * 0.28);
      ctx.strokeStyle = rgba(p.line, 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  if (p.sil) {
    drawHorns(ctx, art, p, hx - r * 0.05, hy - r * 0.78, hs, false, t);
    drawEar(ctx, art, p, hx - r * 0.3, hy - r * 0.5, r, false);
    return;
  }
  if (ex.includes('mask')) {
    ctx.fillStyle = rgba(p.accent, 0.85);
    ellipse(ctx, hx + r * 0.3, hy - r * 0.12, r * 0.58, r * 0.42, -0.1);
    ctx.fill();
  }
  if (ex.includes('freckles')) {
    ctx.fillStyle = rgba(p.line, 0.55);
    for (const [dx, dy] of [
      [0.86, 0.02],
      [1.0, 0.1],
      [0.86, 0.2],
    ]) {
      ellipse(ctx, hx + r * dx, hy + r * dy, 1.1, 1.1);
      ctx.fill();
    }
  }
  // eye
  const ex0 = hx + r * 0.36,
    ey = hy - r * 0.1,
    er = g.eyeR * (r / 17),
    blink = o.blink || sleep > 0.5,
    joy = happy > 0.6 && !blink,
    ink = mixc(shade(p.body, -0.72), TINT, 0.4);
  ctx.strokeStyle = ink;
  if (blink || joy) {
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (joy) ctx.arc(ex0, ey + er * 0.5, er * 0.82, 1.13 * PI, 1.87 * PI);
    else ctx.arc(ex0, ey - er * 0.05, er * 0.82, 0.13 * PI, 0.87 * PI);
    ctx.stroke();
  } else {
    const glow = ex.includes('glowEyes'),
      ir = IRIS[sp.element];
    ctx.save();
    ellipse(ctx, ex0, ey, er * 0.82, er);
    ctx.fillStyle = '#FFFFFF';
    if (glow) {
      ctx.shadowColor = p.eye;
      ctx.shadowBlur = 9;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();
    const lx = Math.sin(t * 0.5 + seed) * er * 0.1 + er * 0.14,
      ix = ex0 + lx,
      iy = ey + er * 0.06;
    const ig = ctx.createLinearGradient(0, iy - er * 0.8, 0, iy + er * 0.8);
    ig.addColorStop(0, glow ? shade(p.eye, -0.35) : ir[1]);
    ig.addColorStop(1, glow ? shade(p.eye, 0.3) : ir[0]);
    ctx.fillStyle = ig;
    ellipse(ctx, ix, iy, er * 0.66, er * 0.82);
    ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#170B22';
    ellipse(ctx, ix + er * 0.03, iy - er * 0.02, er * 0.34, er * 0.5);
    ctx.fill();
    ctx.fillStyle = rgba(TINT, 0.22);
    ellipse(ctx, ex0, ey - er * 0.95, er, er * 0.42);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ellipse(ctx, ix + er * 0.24, iy - er * 0.36, er * 0.23, er * 0.25);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ellipse(ctx, ix - er * 0.22, iy + er * 0.4, er * 0.13, er * 0.13);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba(ink, 0.8);
    ctx.lineWidth = 1.2;
    ellipse(ctx, ex0, ey, er * 0.82, er);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.ellipse(ex0, ey, er * 0.84, er * 1.02, 0, 1.06 * PI, 1.86 * PI);
    ctx.stroke();
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(ex0 - er * 0.8, ey - er * 0.3);
    ctx.lineTo(ex0 - er * 1.12, ey - er * 0.5);
    ctx.stroke();
    ctx.strokeStyle = rgba(ink, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex0 + er * 0.05, ey - er * 0.3, er * 1.25, 1.3 * PI, 1.66 * PI);
    ctx.stroke();
  }
  const L = art.head === 'long' ? lerp(1.35, 1.85, (g.snout - 0.68) / 0.32) : art.head === 'blunt' ? 1.42 : art.head === 'cat' ? 1.22 : 1.38;
  if (art.head !== 'beak') {
    ctx.fillStyle = ink;
    ellipse(ctx, hx + r * (L - 0.17), hy + r * 0.16, 1.7, 1.25, 0.3);
    ctx.fill();
    const open = Math.max(o.breath ?? 0, (o.eat ?? 0) * (0.5 + 0.5 * Math.sin(t * 16)), happy > 0.3 ? 0.6 * happy : 0);
    const a = hx + r * 0.56,
      b = hx + r * (L - 0.16),
      my = hy + r * 0.5;
    if (open > 0.15) {
      ctx.beginPath();
      ctx.moveTo(a, my - 1);
      ctx.quadraticCurveTo((a + b) / 2, my + r * 0.12, b, my - 2);
      ctx.quadraticCurveTo((a + b) / 2 + 2, my + r * (0.14 + 0.46 * open), a, my - 1);
      ctx.closePath();
      ctx.fillStyle = '#6E1B3B';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#FF7A9C';
      ellipse(ctx, (a + b) / 2 - 1, my + r * 0.25 * open, r * 0.2, r * 0.08);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(b, my - 1.5);
      ctx.bezierCurveTo(b - r * 0.2, my + r * 0.14, a + r * 0.2, my + r * 0.17, a, my - 1);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(a - 0.6, my - 1.4, r * 0.1, -0.2 * PI, 0.62 * PI);
      ctx.stroke();
    }
    if (ex.includes('fangs')) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(b - r * 0.34, my + 1.5);
      ctx.lineTo(b - r * 0.27, my + 6);
      ctx.lineTo(b - r * 0.18, my + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(ink, 0.5);
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }
  if (ex.includes('cheeks') || happy > 0.4) {
    const cg = ctx.createRadialGradient(hx + r * 0.18, hy + r * 0.45, 0, hx + r * 0.18, hy + r * 0.45, r * 0.3);
    cg.addColorStop(0, 'rgba(255,90,130,0.62)');
    cg.addColorStop(1, 'rgba(255,90,130,0)');
    ctx.fillStyle = cg;
    ellipse(ctx, hx + r * 0.18, hy + r * 0.45, r * 0.3, r * 0.22);
    ctx.fill();
  }
  if (ex.includes('whiskers')) {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.7;
    const s0 = hx + r * (L - 0.25);
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s0, hy + r * 0.34);
      ctx.bezierCurveTo(s0 + 8, hy + r * 0.3 + d * 3, s0 + 13 + Math.sin(t * 2 + d) * 2, hy + r * 0.6 + d * 4, s0 + 20, hy + r * 0.4 + d * 8);
      ctx.stroke();
    }
  }
  drawHorns(ctx, art, p, hx - r * 0.05, hy - r * 0.78, hs, false, t);
  drawEar(ctx, art, p, hx - r * 0.3, hy - r * 0.5, r, false);
  if (ex.includes('tuft')) {
    ctx.fillStyle = p.accent;
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.translate(hx + r * 0.1, hy - r * 0.85);
      ctx.rotate(a - PI / 2);
      leafShape(ctx, 0, 0, r * 0.6, r * 0.18);
      ctx.fill();
      ctx.restore();
    }
  }
  if (ex.includes('gem')) {
    ctx.fillStyle = p.glow;
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.55, hy - r * 0.62);
    ctx.lineTo(hx + r * 0.65, hy - r * 0.45);
    ctx.lineTo(hx + r * 0.55, hy - r * 0.3);
    ctx.lineTo(hx + r * 0.45, hy - r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (ex.includes('moonMark')) {
    ctx.fillStyle = '#E6F0FF';
    ctx.beginPath();
    ctx.arc(hx + r * 0.5, hy - r * 0.45, r * 0.2, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.arc(hx + r * 0.58, hy - r * 0.5, r * 0.17, 0, PI * 2);
    ctx.fill();
  }
  if (ex.includes('snowCap')) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(hx - r * 0.06, hy - r * 0.82, r * 0.74, r * 0.34, 0.02, 0, PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(p.line, 0.5);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#E8366B';
    ellipse(ctx, hx + r * 0.2, hy - r * 1.02, r * 0.16, r * 0.16);
    ctx.fill();
  }
  if (ex.includes('flowerCrown')) {
    const cols = ['#FF8FD0', '#FFFFFF', '#FFD84A'];
    for (let i = 0; i < 4; i++) {
      const a = PI * 1.15 + i * 0.32;
      const fx = hx + Math.cos(a) * r * 0.95;
      const fy = hy + Math.sin(a) * r * 0.95;
      ctx.fillStyle = cols[i % 3];
      star(ctx, fx, fy, r * 0.22, 5, 0.55);
      ctx.fill();
      ctx.fillStyle = '#FFB13D';
      ellipse(ctx, fx, fy, r * 0.07, r * 0.07);
      ctx.fill();
    }
  }
  if (ex.includes('halo')) {
    ctx.strokeStyle = rgba(p.glow, 0.85);
    ctx.lineWidth = 2.4;
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 8;
    ellipse(ctx, hx - r * 0.1, hy - r * (art.horns === 'antlers' ? 2.7 : 1.45) + Math.sin(t * 2) * 1.5, r * 0.55, r * 0.16);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}
