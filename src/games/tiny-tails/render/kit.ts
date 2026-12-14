import type { Palette } from '../data/species';
import type { EyeStyle, FormId, PatternId, Stage } from '../engine/types';

/**
 * Shared drawing helpers for the creature renderer. Creatures are drawn in "pet units": the
 * feet sit at (0, 0), up is negative y, and an adult is roughly 80 units tall.
 */

export type Expr = 'normal' | 'happy' | 'sad' | 'sleepy' | 'asleep' | 'sick' | 'surprised' | 'cheeky' | 'love' | 'yum' | 'cry' | 'confused' | 'bitter' | 'calling';
export type Mouth = 'smile' | 'open' | 'frown' | 'flat' | 'chew' | 'yawn' | 'tongue' | 'o' | 'wobbly' | 'w' | 'grin' | 'teeth';

export interface Pose {
  /** Seconds, for idle wobbles. */
  t: number;
  /** 0 = eyes open, 1 = closed. */
  blink: number;
  expr: Expr;
  mouth?: Mouth;
  /** Horizontal squash/stretch: >1 wide and short. */
  squash: number;
  tilt: number;
  /** Units above the floor (jumping, floating). */
  hop: number;
  /** Where the eyes look, -1..1. */
  look: number;
  facing: 1 | -1;
  /** Walk cycle phase (0 when still). */
  walk: number;
  blush: number;
  /** 0..1 how much the pet is tucked away (Pebble hides in its shell). */
  shy: number;
  /** 0..1: the pet's species-specific idle flourish. */
  special: number;
  /** Fade (farewell animation). */
  alpha: number;
  asleep: boolean;
  /** Calm-motion: fewer wiggles. */
  calm: boolean;
  /** Shown as a pale silhouette (undiscovered in the Pet Book). */
  silhouette?: boolean;
}

export function basePose(t = 0): Pose {
  return { t, blink: 0, expr: 'normal', squash: 1, tilt: 0, hop: 0, look: 0, facing: 1, walk: 0, blush: 0, shy: 0, special: 0, alpha: 1, asleep: false, calm: false };
}

export interface StageProps {
  /** 0 baby .. 3 adult (senior is 3 too). */
  lvl: number;
  scale: number;
  eye: number;
  senior: boolean;
}

export function stageProps(stage: Stage): StageProps {
  switch (stage) {
    case 'egg':
    case 'baby':
      return { lvl: 0, scale: 0.62, eye: 1.25, senior: false };
    case 'child':
      return { lvl: 1, scale: 0.76, eye: 1.15, senior: false };
    case 'teen':
      return { lvl: 2, scale: 0.88, eye: 1.05, senior: false };
    case 'adult':
      return { lvl: 3, scale: 1, eye: 1, senior: false };
    case 'senior':
      return { lvl: 3, scale: 0.96, eye: 0.95, senior: true };
  }
}

/** Anchor points the species reports so accessories can be fitted to any shape. */
export interface Anchors {
  cx: number;
  /** y of the top of the head. */
  top: number;
  /** Half width of the head where a hat sits. */
  headR: number;
  eyeY: number;
  eyeGap: number;
  eyeR: number;
  neckY: number;
  neckW: number;
  /** Rough body bounds for hit-testing and effects. */
  w: number;
  h: number;
}

// ---- Colour helpers ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function mix(a: string, b: string, k: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

export const lighten = (c: string, k: number) => mix(c, '#ffffff', k);
export const darken = (c: string, k: number) => mix(c, '#000000', k);

export function desaturate(c: string, k: number): string {
  const [r, g, b] = hexToRgb(c);
  const grey = 0.3 * r + 0.59 * g + 0.11 * b;
  return rgbToHex(r + (grey - r) * k, g + (grey - g) * k, b + (grey - b) * k);
}

/** Form and age adjust the palette a little so each form reads differently. */
export function formPalette(base: Palette, form: FormId | null, senior: boolean): Palette {
  let p = { ...base };
  if (form === 'star') p = { ...p, accent: mix(p.accent, '#FFD34D', 0.55), body: lighten(p.body, 0.08) };
  if (form === 'dreamy') p = { ...p, body: mix(p.body, '#D9D2FF', 0.22), belly: mix(p.belly, '#F4F0FF', 0.3) };
  if (form === 'sporty') p = { ...p, body: mix(p.body, darken(p.body, 0.2), 0.35), accent: mix(p.accent, '#FF6F6F', 0.25) };
  if (form === 'scamp') p = { ...p, body: desaturate(p.body, 0.25), belly: desaturate(p.belly, 0.2) };
  if (senior) p = { ...p, body: desaturate(lighten(p.body, 0.08), 0.3), belly: desaturate(p.belly, 0.2), accent: desaturate(p.accent, 0.25) };
  return p;
}

// ---- Draw kit ---------------------------------------------------------------------------------

export type PathFn = (ctx: CanvasRenderingContext2D) => void;

export interface Kit {
  ctx: CanvasRenderingContext2D;
  pal: Palette;
  sp: StageProps;
  pose: Pose;
  form: FormId | null;
  pattern: PatternId;
  eyes: EyeStyle;
  t: number;
  /** Line width for outlines. */
  lw: number;
  /** Last body path, for outfits and patterns. */
  bodyPath: PathFn | null;
}

export function makeKit(ctx: CanvasRenderingContext2D, pal: Palette, sp: StageProps, pose: Pose, form: FormId | null, pattern: PatternId, eyes: EyeStyle): Kit {
  return { ctx, pal, sp, pose, form, pattern, eyes, t: pose.t, lw: 2.1, bodyPath: null };
}

export function ellipsePath(x: number, y: number, rx: number, ry: number, rot = 0): PathFn {
  return (c) => c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

/** A fluffy circle: little bumps all the way round. */
export function fluffPath(cx: number, cy: number, rx: number, ry: number, bumps: number, amp: number, phase = 0): PathFn {
  return (c) => {
    for (let i = 0; i <= bumps; i++) {
      const a0 = (i / bumps) * Math.PI * 2 + phase;
      const a1 = ((i + 0.5) / bumps) * Math.PI * 2 + phase;
      const x0 = cx + Math.cos(a0) * rx;
      const y0 = cy + Math.sin(a0) * ry;
      const xm = cx + Math.cos(a1) * (rx + amp);
      const ym = cy + Math.sin(a1) * (ry + amp);
      const a2 = ((i + 1) / bumps) * Math.PI * 2 + phase;
      const x2 = cx + Math.cos(a2) * rx;
      const y2 = cy + Math.sin(a2) * ry;
      if (i === 0) c.moveTo(x0, y0);
      if (i < bumps) c.quadraticCurveTo(xm * 2 - (x0 + x2) / 2, ym * 2 - (y0 + y2) / 2, x2, y2);
    }
    c.closePath();
  };
}

/** Fill + outline a shape in one go. */
export function part(k: Kit, path: PathFn, fill: string | CanvasGradient, stroke: string | null = k.pal.line, lw = k.lw) {
  const c = k.ctx;
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  const flat = typeof fill === 'string' && fill.startsWith('#');
  if (stroke && flat) shade(c, path, fill as string, 2.2, 0.14, 0.3);
  if (stroke) {
    c.beginPath();
    path(c);
    c.lineWidth = Math.min(lw, 2.1);
    c.strokeStyle = flat ? mix(stroke, fill as string, 0.2) : stroke;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** Shadow crescent on the lower right and a light edge on the upper left, for any simple shape. */
export function shade(c: CanvasRenderingContext2D, path: PathFn, color: string, depth: number, dark = 0.16, light = 0.4) {
  c.save();
  c.beginPath();
  path(c);
  c.clip();
  for (const [dx, dy, col, a] of [[-depth, -depth * 1.25, darken(color, 0.45), dark], [depth * 0.45, depth * 0.6, '#ffffff', light]] as const) {
    c.beginPath();
    c.rect(-400, -400, 800, 800);
    c.save();
    c.translate(dx, dy);
    path(c);
    c.restore();
    const g = c.globalAlpha;
    c.globalAlpha = g * a;
    c.fillStyle = col;
    c.fill('evenodd');
    c.globalAlpha = g;
  }
  c.restore();
}

/** The main body: soft gradient, optional pattern, outline. */
export function body(k: Kit, path: PathFn, top: number, bottom: number, color = k.pal.body, simple = true) {
  const c = k.ctx;
  const g = c.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, lighten(color, 0.34));
  g.addColorStop(0.5, color);
  g.addColorStop(1, mix(color, k.pal.line, 0.13));
  c.beginPath();
  path(c);
  c.fillStyle = g;
  c.fill();
  k.bodyPath = path;
  if (k.pattern !== 'none') {
    c.save();
    c.beginPath();
    path(c);
    c.clip();
    drawPattern(k, top, bottom);
    c.restore();
  }
  if (simple) shade(c, path, color, 5);
  c.beginPath();
  path(c);
  c.lineWidth = k.lw;
  c.strokeStyle = mix(k.pal.line, color, 0.15);
  c.lineJoin = 'round';
  c.stroke();
}

function drawPattern(k: Kit, top: number, bottom: number) {
  const c = k.ctx;
  const col = mix(k.pal.accent, k.pal.body, 0.35);
  c.fillStyle = col;
  c.globalAlpha *= 0.55;
  const span = 60;
  switch (k.pattern) {
    case 'spots':
      for (const [x, y, r] of [[-18, 0.25, 6], [14, 0.15, 4.5], [22, 0.55, 5.5], [-8, 0.7, 4], [-26, 0.6, 3.5], [4, 0.4, 3]] as const) {
        c.beginPath();
        c.arc(x, top + (bottom - top) * y, r, 0, Math.PI * 2);
        c.fill();
      }
      break;
    case 'stripes':
      c.strokeStyle = col;
      c.lineWidth = 5;
      c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(i * 14 - 4, top - 2);
        c.quadraticCurveTo(i * 14 + 4, top + 10, i * 14, top + 18);
        c.stroke();
      }
      break;
    case 'hearts':
      for (const [x, y, s] of [[-16, 0.3, 5], [16, 0.25, 4], [20, 0.62, 5], [-20, 0.68, 4]] as const) heartPath(c, x, top + (bottom - top) * y, s, true);
      break;
    case 'stars':
      for (const [x, y, s] of [[-17, 0.28, 5.5], [15, 0.2, 4.5], [21, 0.6, 5], [-20, 0.65, 4.5], [0, 0.12, 3.5]] as const) starPath(c, x, top + (bottom - top) * y, s, true);
      break;
  }
  void span;
}

export function heartPath(c: CanvasRenderingContext2D, x: number, y: number, s: number, fill = false) {
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  c.closePath();
  if (fill) c.fill();
}

export function starPath(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill = false, points = 5, inner = 0.48) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 === 0 ? r : r * inner;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  if (fill) c.fill();
}

// ---- Faces ------------------------------------------------------------------------------------

export interface FaceOpts {
  cx: number;
  eyeY: number;
  gap: number;
  r: number;
  mouthY: number;
  mouthW?: number;
  defaultMouth?: Mouth;
  /** For creatures with a beak. */
  noMouth?: boolean;
  cheeks?: boolean;
  /** Draw sleepy lids by default (Mochi). */
  droopy?: boolean;
}

function mouthFor(expr: Expr, def: Mouth): Mouth {
  switch (expr) {
    case 'happy':
    case 'love':
      return 'open';
    case 'sad':
    case 'cry':
      return 'frown';
    case 'sleepy':
    case 'asleep':
      return 'o';
    case 'sick':
      return 'wobbly';
    case 'surprised':
      return 'o';
    case 'cheeky':
      return 'tongue';
    case 'yum':
      return 'chew';
    case 'confused':
      return 'flat';
    case 'bitter':
      return 'wobbly';
    case 'calling':
      return 'open';
    default:
      return def;
  }
}

export function face(k: Kit, o: FaceOpts) {
  const c = k.ctx;
  const p = k.pose;
  const r = o.r * k.sp.eye;
  const expr = p.asleep ? 'asleep' : p.expr;
  const lx = o.cx - o.gap;
  const rx = o.cx + o.gap;
  const look = p.look * r * 0.22;

  // cheeks
  if (o.cheeks !== false) {
    c.fillStyle = expr === 'sick' ? 'rgba(150,200,120,0.55)' : k.pal.cheek;
    c.globalAlpha *= 0.55 + p.blush * 0.4;
    const tint = expr === 'sick' ? '150,200,120' : '255,120,150';
    for (const x of [lx - r * 0.75, rx + r * 0.75]) {
      const cg = c.createRadialGradient(x, o.eyeY + r * 1.25, 0, x, o.eyeY + r * 1.25, r * 0.95);
      cg.addColorStop(0, `rgba(${tint},0.95)`);
      cg.addColorStop(1, `rgba(${tint},0)`);
      c.fillStyle = cg;
      c.beginPath();
      c.ellipse(x, o.eyeY + r * 1.25, r * 0.95, r * 0.68, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha /= 0.55 + p.blush * 0.4;
  }

  const ink = darken(k.pal.line, 0.45);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const arcEye = (x: number, up: boolean) => {
    c.beginPath();
    if (up) c.arc(x, o.eyeY + r * 0.35, r * 0.75, Math.PI * 1.15, Math.PI * 1.85);
    else c.arc(x, o.eyeY - r * 0.35, r * 0.75, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = Math.max(1.8, r * 0.36);
    c.strokeStyle = ink;
    c.stroke();
  };

  const blink = expr === 'normal' || expr === 'sad' || expr === 'calling' ? p.blink : 0;
  for (const [i, x] of [lx, rx].entries()) {
    if (expr === 'happy' || expr === 'yum') arcEye(x, true);
    else if (expr === 'asleep') arcEye(x, false);
    else if (expr === 'bitter') {
      c.beginPath();
      const d = i === 0 ? 1 : -1;
      c.moveTo(x - r * 0.6 * d, o.eyeY - r * 0.5);
      c.lineTo(x + r * 0.45 * d, o.eyeY);
      c.lineTo(x - r * 0.6 * d, o.eyeY + r * 0.5);
      c.lineWidth = Math.max(1.8, r * 0.32);
      c.strokeStyle = ink;
      c.stroke();
    } else if (expr === 'cheeky' && i === 0) arcEye(x, true);
    else if (expr === 'love') {
      c.fillStyle = '#FF4F7B';
      heartPath(c, x, o.eyeY, r * 0.85, true);
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.beginPath();
      c.arc(x - r * 0.3, o.eyeY - r * 0.25, r * 0.18, 0, Math.PI * 2);
      c.fill();
    } else {
      const sleepy = expr === 'sleepy' || expr === 'sick' || (o.droopy && expr === 'normal');
      const big = expr === 'surprised' || (expr === 'confused' && i === 1);
      drawEye(k, x + look, o.eyeY, r * (big ? 1.15 : 1), blink, sleepy ? (o.droopy && expr === 'normal' ? 0.35 : 0.5) : 0, big, expr === 'sad' || expr === 'cry');
    }
  }

  // brows for sad / sick / seniors
  if (expr === 'sad' || expr === 'cry' || expr === 'sick' || expr === 'confused' || k.sp.senior) {
    c.strokeStyle = k.sp.senior ? '#FFFFFF' : ink;
    c.lineWidth = k.sp.senior ? r * 0.5 : Math.max(1.4, r * 0.22);
    for (const [i, x] of [lx, rx].entries()) {
      // `inward` points towards the middle of the face
      const inward = i === 0 ? 1 : -1;
      const worried = expr === 'sad' || expr === 'cry' || expr === 'sick';
      c.beginPath();
      c.moveTo(x - r * 0.7 * inward, o.eyeY - r * 1.3);
      c.lineTo(x + r * 0.7 * inward, o.eyeY - r * (worried ? 1.65 : 1.3) + (expr === 'confused' && i === 0 ? -r * 0.35 : 0));
      c.stroke();
      if (k.sp.senior) {
        c.strokeStyle = darken(k.pal.body, 0.1);
        c.lineWidth = 1;
        c.stroke();
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = r * 0.5;
      }
    }
  }
  if (expr === 'cry') {
    c.fillStyle = '#7CC8FF';
    for (const x of [lx, rx]) {
      c.beginPath();
      const ty = o.eyeY + r * 1.1 + ((p.t * 14) % 6);
      c.moveTo(x, ty - r * 0.5);
      c.quadraticCurveTo(x + r * 0.4, ty + r * 0.2, x, ty + r * 0.35);
      c.quadraticCurveTo(x - r * 0.4, ty + r * 0.2, x, ty - r * 0.5);
      c.fill();
    }
  }
  if (expr === 'sick') {
    // little sweat drop
    c.fillStyle = '#9FDcff';
    const sx = rx + r * 1.8;
    const sy = o.eyeY - r * 1.2;
    c.beginPath();
    c.moveTo(sx, sy - r * 0.6);
    c.quadraticCurveTo(sx + r * 0.5, sy + r * 0.2, sx, sy + r * 0.4);
    c.quadraticCurveTo(sx - r * 0.5, sy + r * 0.2, sx, sy - r * 0.6);
    c.fill();
  }

  if (!o.noMouth) drawMouth(k, o.cx, o.mouthY, (o.mouthW ?? r * 1.4), p.mouth ?? mouthFor(expr, o.defaultMouth ?? 'smile'), ink);
}

function drawEye(k: Kit, x: number, y: number, r: number, blink: number, lid: number, big: boolean, sad: boolean) {
  const c = k.ctx;
  const ink = darken(k.pal.line, 0.55);
  const open = Math.max(0.08, 1 - blink);
  const style = k.eyes;
  const rx = style === 'button' ? r * 0.62 : r * 0.82;
  const ry = (style === 'button' ? r * 0.66 : r) * open;
  c.save();
  if (big) {
    // white eye with a small pupil
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(x, y, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = ink;
    c.stroke();
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, rx * 0.45, ry * 0.5, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    const eg = c.createLinearGradient(0, y - ry, 0, y + ry);
    eg.addColorStop(0, darken(ink, 0.25));
    eg.addColorStop(0.45, ink);
    eg.addColorStop(1, mix(ink, k.pal.accent, 0.6));
    c.fillStyle = eg;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    if (style === 'sparkle' && open > 0.5) {
      c.fillStyle = mix(k.pal.accent, '#6C63C9', 0.35);
      c.beginPath();
      c.ellipse(x, y + ry * 0.35, rx * 0.7, ry * 0.45, 0, 0, Math.PI);
      c.fill();
    }
  }
  if (open > 0.4) {
    c.fillStyle = '#FFFFFF';
    if (style === 'sparkle') starPath(c, x - rx * 0.32, y - ry * 0.35, r * 0.42, true, 4, 0.4);
    else {
      c.beginPath();
      c.arc(x - rx * 0.3, y - ry * 0.35, r * (style === 'button' ? 0.22 : 0.38), 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.arc(x + rx * 0.35, y + ry * 0.35, r * 0.14, 0, Math.PI * 2);
    c.fill();
    if (sad) {
      c.fillStyle = 'rgba(160,215,255,0.8)';
      c.beginPath();
      c.ellipse(x, y + ry * 0.75, rx * 0.8, ry * 0.25, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  if (style === 'lashes' && open > 0.4) {
    c.strokeStyle = ink;
    c.lineWidth = 1.4;
    const side = x > 0 ? 1 : -1;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + side * (0.5 + i * 0.35);
      c.beginPath();
      c.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
      c.lineTo(x + Math.cos(a) * (rx + r * 0.45), y + Math.sin(a) * (ry + r * 0.45));
      c.stroke();
    }
  }
  if (lid > 0) {
    c.fillStyle = k.pal.body;
    c.beginPath();
    c.ellipse(x, y - ry * (1 - lid * 2) - ry * 0.02, rx * 1.15, ry * lid * 1.25, 0, Math.PI, Math.PI * 2);
    c.rect(x - rx * 1.2, y - ry * 1.3, rx * 2.4, ry * (0.3 + lid * 0.8));
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x - rx * 1.05, y - ry + ry * lid * 1.9);
    c.lineTo(x + rx * 1.05, y - ry + ry * lid * 1.9);
    c.stroke();
  }
  c.restore();
}

function drawMouth(k: Kit, x: number, y: number, w: number, m: Mouth, ink: string) {
  const c = k.ctx;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(1.6, w * 0.16);
  c.lineCap = 'round';
  const pink = '#FF7D93';
  switch (m) {
    case 'smile':
      c.beginPath();
      c.arc(x, y - w * 0.25, w * 0.4, Math.PI * 0.2, Math.PI * 0.8);
      c.stroke();
      break;
    case 'w':
      c.beginPath();
      c.arc(x - w * 0.22, y - w * 0.1, w * 0.22, Math.PI * 0.1, Math.PI * 0.9);
      c.arc(x + w * 0.22, y - w * 0.1, w * 0.22, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();
      break;
    case 'teeth':
      c.beginPath();
      c.arc(x - w * 0.22, y - w * 0.1, w * 0.22, Math.PI * 0.1, Math.PI * 0.9);
      c.arc(x + w * 0.22, y - w * 0.1, w * 0.22, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();
      c.fillStyle = '#FFFFFF';
      c.fillRect(x - w * 0.18, y + w * 0.08, w * 0.36, w * 0.3);
      c.lineWidth = 1;
      c.strokeRect(x - w * 0.18, y + w * 0.08, w * 0.36, w * 0.3);
      c.beginPath();
      c.moveTo(x, y + w * 0.08);
      c.lineTo(x, y + w * 0.38);
      c.stroke();
      break;
    case 'grin':
    case 'open': {
      c.fillStyle = darken(pink, 0.35);
      c.beginPath();
      c.moveTo(x - w * 0.42, y - w * 0.1);
      c.quadraticCurveTo(x, y - w * 0.05, x + w * 0.42, y - w * 0.1);
      c.quadraticCurveTo(x + w * 0.3, y + w * 0.5, x, y + w * 0.5);
      c.quadraticCurveTo(x - w * 0.3, y + w * 0.5, x - w * 0.42, y - w * 0.1);
      c.fill();
      c.fillStyle = pink;
      c.beginPath();
      c.ellipse(x, y + w * 0.34, w * 0.2, w * 0.12, 0, 0, Math.PI * 2);
      c.fill();
      break;
    }
    case 'frown':
      c.beginPath();
      c.arc(x, y + w * 0.35, w * 0.35, Math.PI * 1.2, Math.PI * 1.8);
      c.stroke();
      break;
    case 'flat':
      c.beginPath();
      c.moveTo(x - w * 0.25, y);
      c.lineTo(x + w * 0.25, y);
      c.stroke();
      break;
    case 'o':
      c.fillStyle = darken(pink, 0.35);
      c.beginPath();
      c.ellipse(x, y + w * 0.05, w * 0.14, w * 0.18, 0, 0, Math.PI * 2);
      c.fill();
      break;
    case 'yawn':
      c.fillStyle = darken(pink, 0.4);
      c.beginPath();
      c.ellipse(x, y + w * 0.15, w * 0.3, w * 0.4, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pink;
      c.beginPath();
      c.ellipse(x, y + w * 0.38, w * 0.18, w * 0.12, 0, 0, Math.PI * 2);
      c.fill();
      break;
    case 'chew': {
      const open = Math.sin(k.t * 16) > 0;
      if (open) drawMouth(k, x, y, w * 0.8, 'o', ink);
      else drawMouth(k, x, y, w, 'w', ink);
      break;
    }
    case 'tongue':
      drawMouth(k, x, y, w, 'smile', ink);
      c.fillStyle = pink;
      c.beginPath();
      c.ellipse(x + w * 0.08, y + w * 0.22, w * 0.15, w * 0.2, 0.3, 0, Math.PI * 2);
      c.fill();
      break;
    case 'wobbly':
      c.beginPath();
      c.moveTo(x - w * 0.35, y + w * 0.05);
      c.quadraticCurveTo(x - w * 0.18, y - w * 0.12, x, y + w * 0.05);
      c.quadraticCurveTo(x + w * 0.18, y + w * 0.2, x + w * 0.35, y);
      c.stroke();
      break;
  }
}

export function feet(k: Kit, xs: number[], y: number, rx: number, ry: number, color = darken(k.pal.body, 0.05)) {
  const walk = k.pose.walk;
  xs.forEach((x, i) => {
    const lift = walk ? Math.max(0, Math.sin(walk * Math.PI * 2 + i * Math.PI)) * 3 : 0;
    part(k, ellipsePath(x, y - lift, rx, ry), color);
  });
}
