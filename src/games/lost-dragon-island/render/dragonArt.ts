import type { DragonArt, SpeciesDef, Stage } from '../data/dragons';
import { elementOf } from '../data/elements';
import { lerp, rgba, shade } from './color';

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
    headR: L(19, art.head === 'long' ? 15.5 : 17),
    neck: L(3, art.body === 'serpent' ? 24 : art.body === 'sleek' || art.body === 'long' ? 22 : 15),
    wing: L(0.48, 1),
    horn: L(0.35, 1),
    tail: L(24, art.body === 'serpent' ? 46 : 54),
    eyeR: L(7.4, 5.3),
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
function paint(ctx: Ctx, fill: string, line: string | null, width = 1.6) {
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

export function drawDragon(ctx: Ctx, sp: SpeciesDef, o: DragonDrawOpts): void {
  const art = sp.art;
  const g = geom(art, o.stage);
  const p = palette(sp, o.silhouette);
  const t = o.t;
  const fly = o.fly ?? 0;
  const sleep = o.sleep ?? 0;
  const walk = o.walk ?? 0;
  const happy = o.happy ?? 0;
  const stretch = o.stretch ?? 0;
  const squash = o.squash ?? 0;
  const seed = sp.id.length * 7.3;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft shadow on the ground (fades when flying high: the caller lifts the dragon).
  const lift = Math.max(0, o.lift ?? 0);
  if (!o.noShadow && !p.sil) {
    const shrink = (1 - fly * 0.4) * Math.max(0.45, 1 - lift / 60);
    ctx.fillStyle = 'rgba(30,40,20,0.22)';
    ellipse(ctx, 0, 1, g.bodyW * 0.62 * shrink, 5 * shrink);
    ctx.fill();
  }
  if (lift) ctx.translate(0, -lift);

  // Squash & stretch for jumps and happy bounces.
  const sx = 1 - squash * 0.12;
  const sy = 1 + squash * 0.14;
  ctx.scale(sx, sy);

  const breathe = Math.sin(t * 2.3 + seed) * (sleep > 0.5 ? 1.4 : 0.8);
  const legLen = g.legLen * (1 - sleep * 0.8) * (1 - fly * 0.35);
  const bodyCy = -(legLen + g.bodyH * 0.44) + breathe * 0.35;
  const bx = 0;
  const by = bodyCy;
  const tilt = (fly * -0.12 + stretch * 0.18) * (art.body === 'serpent' ? 0.3 : 1);

  // Head position (relative to the body).
  const look = (o.look ?? 0) + Math.sin(t * 0.7 + seed) * 0.08 * (1 - sleep);
  let hx = bx + g.bodyW * 0.4 + g.neck * 0.55 + g.headR * 0.35;
  let hy = by - g.bodyH * 0.42 - g.neck * 0.85 - g.headR * 0.45 - look * 5 + breathe * 0.4;
  if (art.body === 'serpent') {
    hx = bx + g.bodyW * 0.42 + g.headR * 0.4;
    hy = by - g.neck * 1.05 - g.headR * 0.4 - look * 5;
  }
  // Sleeping: head rests on the ground in front. Stretching: head low and forward.
  hx = lerp(hx, bx + g.bodyW * 0.52 + g.headR * 0.55, sleep);
  hy = lerp(hy, -g.headR * 0.85, sleep);
  hx += stretch * 8;
  hy = lerp(hy, by + g.bodyH * 0.1, stretch * 0.7);
  hy -= happy * Math.abs(Math.sin(t * 8)) * 2;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(tilt);
  ctx.translate(-bx, -by);

  if (art.extras.includes('aura') && !p.sil) drawAura(ctx, p, bx, by - 10, g, t);

  const shoulderX = bx + g.bodyW * 0.12;
  const shoulderY = by - g.bodyH * 0.36;
  const flapSpeed = fly > 0.2 ? 9 : 1.6;
  const flapAmp = fly > 0.2 ? 0.75 : sleep > 0.5 ? 0.02 : 0.08 + happy * 0.25;
  const flap = Math.sin(t * flapSpeed + seed) * flapAmp;
  const wingFold = sleep * 0.5;

  // ---- far side ----
  if (art.wings !== 'none') drawWing(ctx, art, p, g, shoulderX + 4, shoulderY - 2, flap * 1.1 - 0.12 + wingFold, true, t);
  if (art.body !== 'serpent' && art.legs > 0) drawLegs(ctx, art, p, g, bx, by, legLen, t, walk, fly, sleep, true);
  if (art.body !== 'serpent' && art.legs > 0) drawLegs(ctx, art, p, g, bx, by, legLen, t, walk, fly, sleep, false);
  drawTail(ctx, art, p, g, bx, by, t, sleep, happy, fly);

  if (art.back === 'mane' && !p.sil) drawManeBack(ctx, p, hx, hy, g);
  drawBack(ctx, art, p, g, bx, by, hx, hy, t, true);

  if (art.body !== 'serpent') drawNeck(ctx, p, g, bx, by, hx, hy);

  // ---- body ----
  if (art.body === 'serpent') drawSerpentBody(ctx, art, p, g, bx, by, hx, hy, t, sleep);
  else drawBody(ctx, art, p, g, bx, by, seed, t);
  drawBack(ctx, art, p, g, bx, by, hx, hy, t, false);

  if (art.body !== 'serpent' && art.legs > 0 && sleep < 0.6) drawHaunches(ctx, art, p, g, bx, by);

  // ---- head ----
  drawHead(ctx, art, p, g, hx, hy, t, o, seed);

  // ---- near wing on top ----
  if (art.wings !== 'none') drawWing(ctx, art, p, g, shoulderX, shoulderY, flap - wingFold * 0.2, false, t);

  ctx.restore();
  ctx.restore();
}

// =================================================================================================
// Body
// =================================================================================================

function bodyPath(ctx: Ctx, art: DragonArt, bx: number, by: number, w: number, h: number) {
  ctx.beginPath();
  if (art.body === 'round') {
    ctx.ellipse(bx, by, w / 2, h / 2, 0, 0, PI * 2);
    return;
  }
  if (art.body === 'fluffy') {
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI * 2;
      const x = bx + Math.cos(a) * w * 0.46;
      const y = by + Math.sin(a) * h * 0.44;
      if (i === 0) ctx.moveTo(x + w * 0.06, y);
      ctx.arc(x, y, w * 0.12, a - 1.2, a + 1.2);
    }
    ctx.closePath();
    return;
  }
  // A bean: rounded rump, raised chest.
  const chest = art.body === 'stocky' ? 0.18 : 0.3;
  ctx.moveTo(bx - w / 2, by + h * 0.05);
  ctx.bezierCurveTo(bx - w / 2, by - h * 0.62, bx + w * 0.12, by - h * (0.62 + chest * 0.2), bx + w * 0.47, by - h * chest);
  ctx.bezierCurveTo(bx + w * 0.6, by + h * 0.1, bx + w * 0.34, by + h * 0.5, bx + w * 0.02, by + h * 0.5);
  ctx.bezierCurveTo(bx - w * 0.36, by + h * 0.5, bx - w / 2, by + h * 0.34, bx - w / 2, by + h * 0.05);
  ctx.closePath();
}

function drawBody(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, seed: number, t: number) {
  const w = g.bodyW;
  const h = g.bodyH;
  bodyPath(ctx, art, bx, by, w, h);
  paint(ctx, p.body, p.line, 1.8);
  if (p.sil) return;
  ctx.save();
  bodyPath(ctx, art, bx, by, w, h);
  ctx.clip();
  // belly
  ctx.fillStyle = p.belly;
  ellipse(ctx, bx + w * 0.12, by + h * 0.42, w * 0.42, h * 0.38);
  ctx.fill();
  // belly scale lines
  ctx.strokeStyle = rgba(shade(p.belly, -0.25), 0.5);
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    const x = bx - w * 0.15 + i * w * 0.12;
    ctx.beginPath();
    ctx.moveTo(x - 4, by + h * 0.18 + i * 0.5);
    ctx.quadraticCurveTo(x, by + h * 0.24, x + 4, by + h * 0.18);
    ctx.stroke();
  }
  drawPattern(ctx, art, p, g, bx, by, seed, t);
  // soft light on top, shade underneath
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ellipse(ctx, bx - w * 0.08, by - h * 0.28, w * 0.32, h * 0.16, -0.1);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ellipse(ctx, bx - w * 0.2, by + h * 0.45, w * 0.4, h * 0.18);
  ctx.fill();
  ctx.restore();
}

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

function drawSerpentBody(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, hx: number, hy: number, t: number, sleep: number) {
  const pts = serpentPoints(g, bx, by, hx, hy, t, sleep);
  const thick = g.bodyH;
  strokeThroughPoints(ctx, pts);
  ctx.strokeStyle = p.line;
  ctx.lineWidth = thick + 3.4;
  ctx.stroke();
  ctx.strokeStyle = p.body;
  ctx.lineWidth = thick;
  ctx.stroke();
  if (p.sil) return;
  // belly stripe along the underside
  const belly = pts.map(([x, y]) => [x + 1, y + thick * 0.24] as [number, number]);
  strokeThroughPoints(ctx, belly);
  ctx.strokeStyle = p.belly;
  ctx.lineWidth = thick * 0.42;
  ctx.stroke();
  // pattern dots along the back
  if (art.pattern !== 'none') {
    for (let i = 1; i < pts.length - 2; i += 2) {
      const [x, y] = pts[i];
      ctx.fillStyle = art.pattern === 'stars' ? p.accent : rgba(p.accent, 0.7);
      if (art.pattern === 'stars') star(ctx, x, y - thick * 0.18, 3.2, 5);
      else if (art.pattern === 'scales') {
        ctx.beginPath();
        ctx.arc(x, y - thick * 0.1, thick * 0.18, PI, 0);
        ctx.strokeStyle = rgba(shade(p.body, -0.3), 0.7);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        continue;
      } else ellipse(ctx, x, y - thick * 0.18, 3, 2.2);
      ctx.fill();
    }
  }
  // highlight
  strokeThroughPoints(ctx, pts.map(([x, y]) => [x, y - thick * 0.25] as [number, number]));
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = thick * 0.18;
  ctx.stroke();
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
        [[-0.4, -0.1], [-0.25, -0.2], [-0.2, -0.05], [-0.05, -0.15]],
        [[0.0, -0.4], [0.08, -0.25], [0.2, -0.3], [0.28, -0.12]],
        [[-0.3, -0.42], [-0.18, -0.32]],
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

function drawLegs(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, legLen: number, t: number, walk: number, fly: number, sleep: number, far: boolean) {
  const w = g.bodyW;
  const h = g.bodyH;
  const thick = lerp(8, art.body === 'stocky' ? 12 : 9.5, g.k);
  const color = p.sil ? p.body : far ? shade(p.body, -0.22) : p.body;
  const line = p.sil ? null : shade(color, -0.4);
  const pairs = art.legs === 2 ? [-0.02] : [0.26, -0.27];
  for (const [i, px] of pairs.entries()) {
    const phase = (i === 0 ? 0 : PI) + (far ? PI : 0);
    const swing = Math.sin(t * 11 + phase) * 0.45 * walk + fly * -0.9;
    const hipX = bx + px * w + (far ? 5 : 0);
    const hipY = by + h * 0.18;
    const len = Math.max(4, legLen + h * 0.28 - (far ? 1.5 : 0));
    if (sleep > 0.6) {
      // folded paws peeking out under the body
      ctx.fillStyle = color;
      ellipse(ctx, hipX + 6, -3.5, thick * 0.75, 3.6);
      paint(ctx, color, line, 1.2);
      continue;
    }
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(swing);
    // tapered leg: chunky thigh to slimmer ankle
    const top = thick * 1.25;
    const ank = thick * 0.82;
    ctx.beginPath();
    ctx.moveTo(-top / 2, -4);
    ctx.quadraticCurveTo(-top * 0.62, len * 0.45, -ank / 2, len - 2);
    ctx.lineTo(ank / 2, len - 2);
    ctx.quadraticCurveTo(top * 0.62, len * 0.4, top / 2, -4);
    ctx.closePath();
    paint(ctx, color, line, 1.4);
    // paw
    ellipse(ctx, 2.4, len - 1.8, thick * 0.78, thick * 0.46);
    paint(ctx, color, line, 1.4);
    if (!p.sil) {
      ctx.fillStyle = shade(p.horn, 0.1);
      for (let c = -1; c <= 1; c++) {
        ellipse(ctx, 2.4 + thick * 0.62 - Math.abs(c) * 1.3, len - 1.6 + c * 2.3, 1.7, 1.25);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/** Haunch and shoulder bumps on the near side so the legs look attached. */
function drawHaunches(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number) {
  const w = g.bodyW;
  const h = g.bodyH;
  const thick = lerp(8, art.body === 'stocky' ? 12 : 9.5, g.k);
  const spots = art.legs === 2 ? [[-0.02, 1.25]] : [
    [-0.27, 1.2],
    [0.26, 0.95],
  ];
  for (const [px, size] of spots) {
    const x = bx + px * w;
    const y = by + h * 0.14;
    ctx.beginPath();
    ctx.ellipse(x, y, thick * 0.95 * size, thick * 1.15 * size, 0, 0, PI * 2);
    ctx.fillStyle = p.body;
    ctx.fill();
    if (!p.sil) {
      ctx.beginPath();
      ctx.ellipse(x, y, thick * 0.95 * size, thick * 1.15 * size, 0, -PI * 0.15, PI * 1.15, true);
      ctx.strokeStyle = rgba(p.line, 0.75);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
}

function drawNeck(ctx: Ctx, p: Pal, g: Geom, bx: number, by: number, hx: number, hy: number) {
  const x0 = bx + g.bodyW * 0.3;
  const y0 = by - g.bodyH * 0.05;
  const wBase = g.bodyH * 0.55;
  const wTop = g.headR * 0.85;
  const ang = Math.atan2(hy - y0, hx - x0);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  // Keep the front corner of the neck inside the chest, so short-necked babies have no square flap.
  let cx = x0 + nx * wBase - bx;
  let cy = y0 + ny * wBase - by;
  const out = Math.hypot(cx / (g.bodyW * 0.5), cy / (g.bodyH * 0.5));
  if (out > 0.82) {
    cx *= 0.82 / out;
    cy *= 0.82 / out;
  }
  ctx.beginPath();
  ctx.moveTo(bx + cx, by + cy);
  ctx.quadraticCurveTo((x0 + hx) / 2 + nx * wTop * 0.6 + 4, (y0 + hy) / 2 + ny * wTop * 0.6, hx + nx * wTop * 0.5, hy + ny * wTop * 0.5);
  ctx.lineTo(hx - nx * wTop * 0.5, hy - ny * wTop * 0.5);
  ctx.quadraticCurveTo((x0 + hx) / 2 - nx * wTop * 0.7 - 3, (y0 + hy) / 2 - ny * wTop * 0.7, x0 - nx * wBase, y0 - ny * wBase);
  ctx.closePath();
  paint(ctx, p.body, p.line, 1.8);
  if (p.sil) return;
  // belly continues up the throat
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = p.belly;
  ctx.lineWidth = wTop * 0.55;
  ctx.beginPath();
  ctx.moveTo(bx + cx * 0.97, by + cy * 0.97);
  ctx.quadraticCurveTo((x0 + hx) / 2 + nx * wTop * 0.55 + 3, (y0 + hy) / 2 + ny * wTop * 0.55, hx + nx * wTop * 0.55, hy + ny * wTop * 0.55);
  ctx.stroke();
  ctx.restore();
}

// =================================================================================================
// Tail
// =================================================================================================

function drawTail(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, bx: number, by: number, t: number, sleep: number, happy: number, fly: number) {
  const baseX = art.body === 'serpent' ? bx - g.bodyW * 0.55 : bx - g.bodyW * 0.42;
  const baseY = art.body === 'serpent' ? -g.bodyH * 0.5 : by + g.bodyH * 0.05;
  const len = g.tail;
  const n = 12;
  const wag = happy > 0 ? Math.sin(t * 12) * 0.5 * happy : 0;
  const pts: [number, number][] = [];
  let ang = PI + 0.45 - fly * 0.3;
  let x = baseX;
  let y = baseY;
  const curl = art.tail === 'curl' ? 1.9 : 1.15;
  for (let i = 0; i <= n; i++) {
    pts.push([x, y]);
    const u = i / n;
    const sway = Math.sin(t * 1.8 - u * 2.2) * 0.12 + wag * u;
    ang += (-curl / n) * (1 - sleep) + (sleep * -2.6) / n + sway / n * 3;
    x += Math.cos(ang) * (len / n);
    y += Math.sin(ang) * (len / n);
    if (y > -2) y = -2;
  }
  const w0 = art.body === 'serpent' ? g.bodyH * 0.48 : g.bodyH * 0.3;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.min(pts.length - 1, i + 1)];
    const b = pts[Math.max(0, i - 1)];
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const l = Math.hypot(dx, dy) || 1;
    const wdt = lerp(w0, 2.2, i / (pts.length - 1));
    left.push([pts[i][0] - (dy / l) * wdt, pts[i][1] + (dx / l) * wdt]);
    right.push([pts[i][0] + (dy / l) * wdt, pts[i][1] - (dx / l) * wdt]);
  }
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const q of left) ctx.lineTo(q[0], q[1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  paint(ctx, p.body, p.line, 1.6);
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 3];
  const dir = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
  drawTailTip(ctx, art, p, g, end[0], end[1], dir, t);
}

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
  const bone = p.sil ? null : shade(wing, -0.38);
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
      const scallop = (a: [number, number], b: [number, number]) => ctx.quadraticCurveTo((a[0] + b[0]) / 2 * 0.72, (a[1] + b[1]) / 2 * 0.72, b[0], b[1]);
      scallop(tip, f2);
      scallop(f2, f3);
      scallop(f3, end);
      ctx.quadraticCurveTo(-0.3 * S, 0.06 * S, 0, 0);
      ctx.closePath();
      paint(ctx, wing, bone, 1.4);
      if (!p.sil) {
        ctx.strokeStyle = bone!;
        ctx.lineWidth = 1.8;
        for (const f of [tip, f2, f3]) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(f[0] * 0.92, f[1] * 0.92);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tip[0], tip[1]);
        ctx.lineTo(f2[0], f2[1]);
        ctx.closePath();
        ctx.fill();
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
          leafShape(ctx, 0, 0, len, S * 0.13);
          paint(ctx, i % 2 ? wing2 : wing, bone, 1.1);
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
      paint(ctx, wing, bone, 1.2);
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
        leafShape(ctx, 0, 0, S * l, S * 0.3 * l);
        paint(ctx, wing, bone, 1.2);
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
      paint(ctx, wing, bone, 1.3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-0.3 * S, 0.05 * S, -0.75 * S, 0.1 * S, -0.62 * S, 0.32 * S);
      ctx.bezierCurveTo(-0.45 * S, 0.5 * S, -0.1 * S, 0.25 * S, 0, 0);
      paint(ctx, wing2, bone, 1.3);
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
        paint(ctx, wing, bone, 1.1);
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
        paint(ctx, a === -0.6 ? wing2 : wing, bone, 1.1);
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

function headPath(ctx: Ctx, art: DragonArt, hx: number, hy: number, r: number, snout: number) {
  ctx.beginPath();
  switch (art.head) {
    case 'round':
    case 'cat':
      ctx.arc(hx, hy, r, 0, PI * 2);
      ctx.moveTo(hx + r * 1.2 * snout + r * 0.3, hy + r * 0.25);
      ctx.ellipse(hx + r * 0.72, hy + r * 0.28, r * 0.6 * (0.6 + 0.4 * snout) + (art.head === 'cat' ? -2 : 0), r * 0.45, 0, 0, PI * 2);
      break;
    case 'long':
      ctx.ellipse(hx, hy, r, r * 0.9, 0, 0, PI * 2);
      ctx.moveTo(hx + r * 1.9 * snout, hy + r * 0.3);
      ctx.ellipse(hx + r * 0.95 * snout + r * 0.1, hy + r * 0.3, r * 0.95 * snout, r * 0.46, 0.05, 0, PI * 2);
      break;
    case 'blunt':
      ctx.roundRect(hx - r, hy - r * 0.9, r * 2.05, r * 1.75, r * 0.65);
      ctx.moveTo(hx + r * 1.4, hy + r * 0.35);
      ctx.ellipse(hx + r * 0.85, hy + r * 0.35, r * 0.62 * (0.7 + 0.3 * snout), r * 0.52, 0, 0, PI * 2);
      break;
    case 'beak':
      ctx.arc(hx, hy, r, 0, PI * 2);
      break;
  }
}

function drawHead(ctx: Ctx, art: DragonArt, p: Pal, g: Geom, hx: number, hy: number, t: number, o: DragonDrawOpts, seed: number) {
  const r = g.headR;
  const sleep = o.sleep ?? 0;
  const happy = o.happy ?? 0;
  const ex = art.extras;
  const hs = g.horn * (r / 17);

  // Far horn & far ear (behind the head).
  drawHorns(ctx, art, p, hx - r * 0.3, hy - r * 0.62, hs, true, t);
  drawEar(ctx, art, p, hx - r * 0.5, hy - r * 0.45, r, true);

  headPath(ctx, art, hx, hy, r, g.snout);
  ctx.fillStyle = p.body;
  ctx.fill('nonzero');
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // repaint fill over the internal outline where cranium and snout overlap
  headPath(ctx, art, hx, hy, r - 0.9, g.snout);
  ctx.fillStyle = p.body;
  ctx.fill('nonzero');

  if (art.head === 'beak') {
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.72, hy - r * 0.2);
    ctx.quadraticCurveTo(hx + r * 1.5, hy - r * 0.05, hx + r * (1.25 + g.snout * 0.35), hy + r * 0.35);
    ctx.quadraticCurveTo(hx + r * 1.1, hy + r * 0.55, hx + r * 0.7, hy + r * 0.45);
    ctx.closePath();
    paint(ctx, p.sil ? p.body : p.accent, p.sil ? null : shade(p.accent, -0.35), 1.4);
  }
  if (p.sil) {
    drawHorns(ctx, art, p, hx - r * 0.05, hy - r * 0.72, hs, false, t);
    drawEar(ctx, art, p, hx - r * 0.25, hy - r * 0.5, r, false);
    return;
  }

  // Cheek/snout lighter patch
  ctx.fillStyle = rgba(p.belly, 0.55);
  ellipse(ctx, hx + r * 0.6, hy + r * 0.45, r * 0.5, r * 0.26);
  ctx.fill();
  // highlight on the head
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ellipse(ctx, hx - r * 0.25, hy - r * 0.45, r * 0.4, r * 0.22, -0.3);
  ctx.fill();

  if (ex.includes('mask')) {
    ctx.fillStyle = rgba(p.accent, 0.85);
    ellipse(ctx, hx + r * 0.25, hy - r * 0.08, r * 0.62, r * 0.3, -0.1);
    ctx.fill();
  }
  if (ex.includes('freckles')) {
    ctx.fillStyle = rgba(shade(p.body, -0.3), 0.7);
    for (const [dx, dy] of [
      [0.55, 0.18],
      [0.7, 0.12],
      [0.62, 0.3],
    ])
      ctx.fillRect(hx + r * dx, hy + r * dy, 1.6, 1.6);
  }

  // Eye
  const eyeX = hx + r * 0.28;
  const eyeY = hy - r * 0.08;
  const er = g.eyeR * (r / 17);
  const blink = o.blink || sleep > 0.5;
  const joy = happy > 0.6 && !blink;
  if (blink) {
    ctx.strokeStyle = shade(p.body, -0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY + er * 0.1, er * 0.75, 0.15 * PI, 0.85 * PI);
    ctx.stroke();
  } else if (joy) {
    ctx.strokeStyle = shade(p.body, -0.6);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY + er * 0.45, er * 0.75, 1.15 * PI, 1.85 * PI);
    ctx.stroke();
  } else {
    const glow = ex.includes('glowEyes');
    ctx.fillStyle = glow ? p.eye : '#FFFFFF';
    if (glow) {
      ctx.shadowColor = p.eye;
      ctx.shadowBlur = 8;
    }
    ellipse(ctx, eyeX, eyeY, er * 0.86, er);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = shade(p.body, -0.5);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (!glow) {
      const lookX = Math.sin(t * 0.5 + seed) * er * 0.12;
      ctx.fillStyle = p.eye === '#2A1A33' ? '#3B2A55' : p.eye;
      ellipse(ctx, eyeX + er * 0.15 + lookX, eyeY + er * 0.05, er * 0.62, er * 0.76);
      ctx.fill();
      ctx.fillStyle = '#140A1C';
      ellipse(ctx, eyeX + er * 0.2 + lookX, eyeY + er * 0.08, er * 0.38, er * 0.5);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ellipse(ctx, eyeX + er * 0.38, eyeY - er * 0.35, er * 0.26, er * 0.26);
    ctx.fill();
    ellipse(ctx, eyeX - er * 0.05, eyeY + er * 0.35, er * 0.12, er * 0.12);
    ctx.fill();
  }

  // Nostril
  const snoutX = art.head === 'long' ? hx + r * (1.55 * g.snout + 0.1) : hx + r * 1.08;
  if (art.head !== 'beak') {
    ctx.fillStyle = shade(p.body, -0.45);
    ellipse(ctx, snoutX - 2, hy + r * 0.14, 1.4, 1);
    ctx.fill();
  }

  // Mouth
  const mx = art.head === 'long' ? hx + r * (0.9 * g.snout + 0.3) : hx + r * 0.72;
  const my = hy + r * 0.52;
  const open = Math.max(o.breath ?? 0, (o.eat ?? 0) * (0.5 + 0.5 * Math.sin(t * 16)), happy > 0.3 ? 0.5 * happy : 0);
  if (art.head !== 'beak') {
    if (open > 0.15) {
      ctx.fillStyle = '#7A1F3D';
      ctx.beginPath();
      ctx.ellipse(mx, my, r * 0.3, r * 0.18 * open + 1, 0, 0, PI);
      ctx.fill();
      ctx.fillStyle = '#FF7A9C';
      ellipse(ctx, mx, my + r * 0.1 * open, r * 0.15, r * 0.07 * open + 0.5);
      ctx.fill();
    } else {
      ctx.strokeStyle = shade(p.body, -0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx - r * 0.3, my - 1);
      ctx.quadraticCurveTo(mx, my + r * 0.16, mx + r * 0.3, my - 2);
      ctx.stroke();
    }
    if (ex.includes('fangs')) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(mx + r * 0.12, my);
      ctx.lineTo(mx + r * 0.18, my + 3.5);
      ctx.lineTo(mx + r * 0.24, my);
      ctx.fill();
    }
  }

  if (ex.includes('cheeks') || happy > 0.4) {
    ctx.fillStyle = 'rgba(255,110,150,0.4)';
    ellipse(ctx, hx + r * 0.1, hy + r * 0.38, r * 0.22, r * 0.14);
    ctx.fill();
  }
  if (ex.includes('whiskers')) {
    ctx.strokeStyle = rgba(p.accent, 0.9);
    ctx.lineWidth = 1.3;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(snoutX - 4, hy + r * 0.3);
      ctx.bezierCurveTo(snoutX + 6, hy + r * 0.3 + d * 3, snoutX + 10 + Math.sin(t * 2 + d) * 2, hy + r * 0.6 + d * 4, snoutX + 16, hy + r * 0.45 + d * 7);
      ctx.stroke();
    }
  }
  if (ex.includes('beard')) {
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.2, hy + r * 0.7);
    ctx.quadraticCurveTo(hx + r * 0.45, hy + r * 1.5, hx + r * 0.55, hy + r * 1.35);
    ctx.quadraticCurveTo(hx + r * 0.75, hy + r * 1.2, hx + r * 0.85, hy + r * 0.7);
    ctx.closePath();
    paint(ctx, p.belly, shade(p.belly, -0.25), 1);
  }

  drawHorns(ctx, art, p, hx - r * 0.05, hy - r * 0.72, hs, false, t);
  drawEar(ctx, art, p, hx - r * 0.25, hy - r * 0.5, r, false);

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
    ctx.ellipse(hx - r * 0.1, hy - r * 0.78, r * 0.75, r * 0.32, -0.1, 0, PI * 2);
    ctx.fill();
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
    ellipse(ctx, hx - r * 0.1, hy - r * 1.45 + Math.sin(t * 2) * 1.5, r * 0.55, r * 0.16);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}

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
      ellipse(ctx, 0, -2, 3.6, 4.5);
      paint(ctx, col, line, 1.2);
      break;
    case 'curved':
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.quadraticCurveTo(-4, -10, -12, -13);
      ctx.quadraticCurveTo(-4, -6, 3, 1);
      ctx.closePath();
      paint(ctx, col, line, 1.2);
      break;
    case 'swept':
      ctx.beginPath();
      ctx.moveTo(-2, 2);
      ctx.quadraticCurveTo(-8, -5, -22, -9);
      ctx.quadraticCurveTo(-7, -1, 4, 1);
      ctx.closePath();
      paint(ctx, col, line, 1.2);
      break;
    case 'ram':
      ctx.lineWidth = 5;
      ctx.strokeStyle = col;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = -PI / 2 - i * 0.34;
        const r = 9 - i * 0.38;
        ctx.lineTo(-4 + Math.cos(a) * r, 2 + Math.sin(a) * r);
      }
      ctx.stroke();
      if (line) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = line;
        ctx.stroke();
      }
      break;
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
