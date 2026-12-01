import { cosmeticById, type Look } from '../data/cosmetics';
import type { ArtSpec } from '../data/species';
import { alpha, mix, shade } from './color';
import { drawAccessories, drawPattern, wingOverride } from './cosmeticArt';

/**
 * Original procedural insect artwork, drawn in side view facing right.
 *
 * Every species is built from one of six body plans that follow real insect anatomy: beetles
 * (domed wing cases, horns or jaws), mantises (upright, folded grabbing arms, triangular head),
 * dragonflies (four wings, long thin tail, huge eyes), bees and wasps (fuzzy, striped, small
 * buzzing wings), ants (three body parts, elbowed antennae, jaws) and grasshoppers (big
 * jumping legs). Every insect has six legs. Colours, shapes, horns and patterns come from the
 * species' `art`, so no two species look like recolours of each other.
 *
 * Units: the insect is about 100 units long, the ground is y = 0 and up is negative y.
 */

export interface Pose {
  t: number;
  /** Walking phase (radians). */
  walk: number;
  /** 0..1 how fast it is moving. */
  moving: number;
  /** 0..1 attack swing progress (0 when not attacking). */
  attack: number;
  heavy: boolean;
  /** 0..1 winding up a special (crouch / raise). */
  windup: number;
  /** 0..1 flinch from a hit. */
  hit: number;
  /** Dizzy (spiral eyes). */
  dizzy: boolean;
  /** 0..1 tucked into a guard. */
  guard: number;
  /** In the air (legs dangle). */
  air: number;
  /** Victory dance time (-1 when not celebrating). */
  victory: number;
  /** Charging a heavy attack 0..1. */
  charge: number;
}

export const IDLE: Pose = { t: 0, walk: 0, moving: 0, attack: 0, heavy: false, windup: 0, hit: 0, dizzy: false, guard: 0, air: 0, victory: -1, charge: 0 };

export interface Anchors {
  /** Top of the head: hats go here. `s` is a size, `ang` the head tilt. */
  head: { x: number; y: number; s: number; ang: number };
  /** Where a collar or medal sits. */
  neck: { x: number; y: number; s: number };
  /** Middle of the back (armour, capes, stickers). */
  back: { x: number; y: number; w: number; h: number; ang: number };
  /** Highest point, for name tags and health bars. */
  top: number;
  /** Front tip (where attacks hit). */
  front: number;
}

interface Pal {
  body: string;
  shell: string;
  accent: string;
  leg: string;
  eye: string;
  wing: string;
  pattern: string;
  outline: string;
  sil: boolean;
}

type Ctx = CanvasRenderingContext2D;

function palette(art: ArtSpec, look: Look | undefined, silhouette?: string): Pal {
  if (silhouette) return { body: silhouette, shell: silhouette, accent: silhouette, leg: silhouette, eye: silhouette, wing: alpha(silhouette, 0.5), pattern: silhouette, outline: silhouette, sil: true };
  let body = art.body;
  let shell = art.shell;
  const paint = cosmeticById(look?.paint);
  if (paint) {
    if (art.plan === 'beetle') {
      shell = paint.colors[0];
      body = mix(art.body, paint.colors[1], 0.55);
    } else if (art.plan === 'bee') {
      body = paint.colors[0];
      shell = mix(art.shell, paint.colors[1], 0.5);
    } else {
      body = paint.colors[0];
      shell = paint.colors[1];
    }
  }
  const wing = wingOverride(look) ?? art.wing ?? 'rgba(220,240,255,0.5)';
  return { body, shell, accent: art.accent, leg: art.leg, eye: art.eye, wing, pattern: art.patternColor ?? art.accent, outline: shade(art.leg, -0.45), sil: false };
}

// ---- Small drawing helpers --------------------------------------------------------------------

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

function fillStroke(ctx: Ctx, fill: string | CanvasGradient, p: Pal, width = 2.2) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (!p.sil) {
    ctx.lineWidth = width;
    ctx.strokeStyle = p.outline;
    ctx.stroke();
  }
}

function gloss(ctx: Ctx, x: number, y: number, rx: number, ry: number, p: Pal, strength = 0.35) {
  if (p.sil) return;
  const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.45, 0, x - rx * 0.3, y - ry * 0.45, rx * 0.9);
  g.addColorStop(0, `rgba(255,255,255,${strength})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ell(ctx, x, y, rx, ry);
  ctx.fillStyle = g;
  ctx.fill();
}

/** A two-part leg from the hip, bending at the knee, ending in a little foot. */
function leg(ctx: Ctx, hx: number, hy: number, a1: number, l1: number, a2: number, l2: number, w: number, color: string, p: Pal) {
  const kx = hx + Math.cos(a1) * l1;
  const ky = hy + Math.sin(a1) * l1;
  const fx = kx + Math.cos(a2) * l2;
  const fy = ky + Math.sin(a2) * l2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!p.sil) {
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = w + 2.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(fx, fy);
  ctx.stroke();
  // foot
  ctx.lineWidth = w * 0.7;
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx + 3.5, fy + 0.5);
  ctx.stroke();
}

/**
 * Standard walking leg: hip at (hx, hy), foot reaching the ground (y = 0) and stepping with the
 * walk phase. `lift` raises the foot during the swing.
 */
function walkLeg(ctx: Ctx, hx: number, hy: number, reachX: number, phase: number, pose: Pose, w: number, color: string, p: Pal, len = 1, spread = 1) {
  const step = Math.sin(phase) * 7 * pose.moving * spread;
  const lift = Math.max(0, Math.cos(phase)) * 5 * pose.moving;
  const dangle = pose.air;
  let fx = hx + reachX + step;
  let fy = -lift;
  // in the air the feet tuck under
  fx = fx * (1 - dangle) + (hx + reachX * 0.4) * dangle;
  fy = fy * (1 - dangle) + (hy + 14 * len) * dangle;
  // knee: above the line between hip and foot
  const mx = (hx + fx) / 2;
  const my = (hy + fy) / 2;
  const dx = fx - hx;
  const dy = fy - hy;
  const d = Math.hypot(dx, dy) || 1;
  const bend = Math.max(4, 20 * len - d * 0.35);
  const side = reachX >= 0 ? -1 : 1;
  const kx = mx + (-dy / d) * bend * side * 0.6;
  const ky = my - Math.abs(dx / d) * bend * 0.7 - bend * 0.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of p.sil ? [0] : [1, 0]) {
    ctx.strokeStyle = pass ? p.outline : color;
    ctx.lineWidth = pass ? w + 2.4 : w;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(kx, ky, fx, fy);
    ctx.stroke();
  }
  ctx.lineWidth = w * 0.65;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx + (reachX >= 0 ? 3 : -3), fy + 0.3);
  ctx.stroke();
}

/** A big friendly cartoon eye. `compound` eyes are coloured with a shine. */
function eye(ctx: Ctx, x: number, y: number, r: number, p: Pal, pose: Pose, compound?: string) {
  if (p.sil) {
    ell(ctx, x, y, r, r);
    ctx.fillStyle = p.body;
    ctx.fill();
    return;
  }
  const blink = !pose.dizzy && (pose.t % 4.3) < 0.12;
  if (compound) {
    ell(ctx, x, y, r, r);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, shade(compound, 0.45));
    g.addColorStop(1, shade(compound, -0.15));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = shade(compound, -0.5);
    ctx.stroke();
  } else {
    ell(ctx, x, y, r, r);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = p.outline;
    ctx.stroke();
  }
  if (pose.dizzy) {
    ctx.strokeStyle = '#2A2030';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = i * 0.55 + pose.t * 8;
      const rr = (i / 26) * r * 0.8;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    return;
  }
  if (blink) {
    ctx.fillStyle = compound ? shade(compound, -0.1) : shade(p.body, 0.1);
    ell(ctx, x, y, r, r);
    ctx.fill();
    ctx.strokeStyle = '#2A2030';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y + r * 0.1);
    ctx.quadraticCurveTo(x, y + r * 0.5, x + r * 0.7, y + r * 0.1);
    ctx.stroke();
    return;
  }
  const look = pose.attack > 0 || pose.windup > 0 ? 0.35 : 0.22;
  ell(ctx, x + r * look, y + r * 0.05, r * 0.55, r * 0.6);
  ctx.fillStyle = '#1E1A2A';
  ctx.fill();
  ell(ctx, x + r * (look - 0.18), y - r * 0.25, r * 0.2, r * 0.2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ell(ctx, x + r * (look + 0.2), y + r * 0.25, r * 0.09, r * 0.09);
  ctx.fill();
  // a determined little brow while attacking
  if (pose.windup > 0.2 || pose.charge > 0.3) {
    ctx.strokeStyle = '#2A2030';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 1.1);
    ctx.lineTo(x + r * 0.7, y - r * 0.85);
    ctx.stroke();
  }
}

function antenna(ctx: Ctx, x: number, y: number, pts: [number, number][], w: number, color: string, p: Pal, club = 0) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of p.sil ? [0] : [1, 0]) {
    ctx.strokeStyle = pass ? p.outline : color;
    ctx.lineWidth = pass ? w + 2 : w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (const [px, py] of pts) ctx.lineTo(x + px, y + py);
    ctx.stroke();
  }
  if (club > 0) {
    const [ex, ey] = pts[pts.length - 1];
    ell(ctx, x + ex, y + ey, club, club * 0.8);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Curved, tapering horn/jaw from (x, y) through a control point to the tip. */
function horn(ctx: Ctx, x: number, y: number, cx: number, cy: number, tx: number, ty: number, base: number, color: string, p: Pal) {
  const ang = Math.atan2(ty - y, tx - x);
  const nx = Math.cos(ang + Math.PI / 2) * base;
  const ny = Math.sin(ang + Math.PI / 2) * base;
  ctx.beginPath();
  ctx.moveTo(x + nx, y + ny);
  ctx.quadraticCurveTo(cx + nx * 0.5, cy + ny * 0.5, tx, ty);
  ctx.quadraticCurveTo(cx - nx * 0.5, cy - ny * 0.5, x - nx, y - ny);
  ctx.closePath();
  const g = p.sil ? color : ctx.createLinearGradient(x, y, tx, ty);
  if (typeof g !== 'string') {
    g.addColorStop(0, color);
    g.addColorStop(1, shade(color, 0.25));
  }
  fillStroke(ctx, g, p, 2);
}

function wingShape(ctx: Ctx, x: number, y: number, len: number, wid: number, ang: number, p: Pal, veins = true, tint?: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.3, -wid, len * 0.9, -wid * 0.9, len, -wid * 0.15);
  ctx.bezierCurveTo(len * 0.95, wid * 0.4, len * 0.4, wid * 0.5, 0, 0);
  ctx.closePath();
  ctx.fillStyle = tint ?? p.wing;
  ctx.fill();
  if (!p.sil) {
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(60,70,90,0.55)';
    ctx.stroke();
    if (veins) {
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.95, -wid * 0.2);
      ctx.moveTo(len * 0.25, -wid * 0.45);
      ctx.lineTo(len * 0.7, -wid * 0.05);
      ctx.moveTo(len * 0.5, -wid * 0.6);
      ctx.lineTo(len * 0.85, -wid * 0.25);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- Body plans ---------------------------------------------------------------------------

const SHAPES = {
  oval: { rx: 34, ry: 21 },
  dome: { rx: 33, ry: 27 },
  long: { rx: 37, ry: 16 },
  round: { rx: 27, ry: 25 },
  shield: { rx: 33, ry: 19 },
  broad: { rx: 37, ry: 23 },
};

function drawBeetle(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1;
  const sh = SHAPES[art.shape ?? 'oval'];
  const rx = sh.rx * L;
  const ry = sh.ry;
  const legH = art.shape === 'long' ? 13 : 10;
  const breathe = Math.sin(pose.t * 2.2) * 0.8;
  const ram = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lunge = ram * (pose.heavy ? 18 : 11) - pose.windup * 6 - pose.guard * 2;
  const tilt = -ram * (pose.heavy ? 0.22 : 0.12) * (pose.attack > 0.5 ? -1 : 1) + pose.windup * 0.08;
  const crouch = pose.guard * 7 + pose.windup * 3;
  const cx = -8 + lunge;
  const cy = -(legH + ry * 0.78) + crouch + breathe;
  const legW = art.horn === 'tiger' ? 3.2 : 4.2;

  // far legs
  const farLeg = shade(p.leg, -0.25);
  const ph = pose.walk;
  const hipY = cy + ry * 0.55;
  if (pose.guard < 0.8) {
    walkLeg(ctx, cx + rx * 0.35, hipY, 16, ph + Math.PI, pose, legW, farLeg, p);
    walkLeg(ctx, cx - rx * 0.05, hipY, -2, ph, pose, legW, farLeg, p);
    walkLeg(ctx, cx - rx * 0.45, hipY, -16, ph + Math.PI, pose, legW, farLeg, p);
  }

  ctx.save();
  ctx.translate(cx + rx * 0.4, cy);
  ctx.rotate(tilt);
  ctx.translate(-(cx + rx * 0.4), -cy);

  // head
  const hx = cx + rx + 13;
  const hy = cy + ry * 0.25;
  const headR = art.horn === 'snout' ? 10 : 12;
  // horns behind the head (thoracic horns)
  const pronX = cx + rx * 0.82;
  const pronY = cy - ry * 0.05;
  if (art.horn === 'hercules') {
    horn(ctx, pronX + 6, pronY - ry * 0.55, pronX + 40, pronY - ry * 0.9, hx + 46 * L, hy - 10, 6, p.sil ? p.body : shade(p.body, 0.05), p);
    // little teeth on the upper horn
    if (!p.sil) {
      ctx.fillStyle = shade(p.body, 0.2);
      for (let i = 0; i < 3; i++) {
        ell(ctx, pronX + 22 + i * 9, pronY - ry * 0.68 + i * 1.6, 1.6, 1.6);
        ctx.fill();
      }
    }
  }
  if (art.horn === 'atlas') {
    horn(ctx, pronX, pronY - ry * 0.6, pronX + 22, pronY - ry * 1.4, pronX + 36, pronY - ry * 1.1, 4, p.sil ? p.body : shade(p.shell, -0.1), p);
  }

  // abdomen / wing cases
  ctx.beginPath();
  if (art.shape === 'shield') {
    ctx.moveTo(cx + rx, cy - ry * 0.2);
    ctx.quadraticCurveTo(cx + rx * 0.2, cy - ry * 1.25, cx - rx, cy + ry * 0.05);
    ctx.quadraticCurveTo(cx - rx * 0.2, cy + ry * 0.85, cx + rx, cy + ry * 0.55);
    ctx.closePath();
  } else ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.95, Math.PI * 2.05);
  const body = (fill: string | CanvasGradient) => fillStroke(ctx, fill, p, 2.4);
  // underside
  ell(ctx, cx + 2, cy + ry * 0.35, rx * 0.92, ry * 0.5);
  body(p.sil ? p.body : shade(p.body, -0.05));
  // wing cases
  ctx.beginPath();
  if (art.shape === 'shield') {
    ctx.moveTo(cx + rx * 0.9, cy - ry * 0.1);
    ctx.quadraticCurveTo(cx + rx * 0.2, cy - ry * 1.3, cx - rx, cy + ry * 0.15);
    ctx.quadraticCurveTo(cx - rx * 0.3, cy + ry * 0.5, cx + rx * 0.9, cy + ry * 0.35);
    ctx.closePath();
  } else ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.92, Math.PI * 2.08);
  if (art.shape !== 'shield') ctx.closePath();
  const shellPath = () => {
    ctx.beginPath();
    if (art.shape === 'shield') {
      ctx.moveTo(cx + rx * 0.9, cy - ry * 0.1);
      ctx.quadraticCurveTo(cx + rx * 0.2, cy - ry * 1.3, cx - rx, cy + ry * 0.15);
      ctx.quadraticCurveTo(cx - rx * 0.3, cy + ry * 0.5, cx + rx * 0.9, cy + ry * 0.35);
      ctx.closePath();
    } else {
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
    }
  };
  let g: string | CanvasGradient = p.shell;
  if (!p.sil) {
    const lg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry * 0.4);
    lg.addColorStop(0, shade(p.shell, 0.18));
    lg.addColorStop(1, shade(p.shell, -0.2));
    g = lg;
  }
  body(g);
  if (!p.sil) {
    // species pattern
    ctx.save();
    shellPath();
    ctx.clip();
    beetlePattern(ctx, art, cx, cy, rx, ry, p, pose);
    drawPattern(ctx, look, { x: cx, y: cy, w: rx * 2, h: ry * 2 }, pose.t);
    ctx.restore();
    // wing-case seam
    ctx.strokeStyle = shade(p.shell, -0.35);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.75, cy - ry * 0.62);
    ctx.quadraticCurveTo(cx - rx * 0.1, cy - ry * 1.02, cx - rx * 0.97, cy + ry * 0.05);
    ctx.stroke();
    gloss(ctx, cx, cy - ry * 0.2, rx * 0.8, ry * 0.7, p, art.metallic ? 0.55 : 0.3);
    if (art.paddles) {
      // whirligig: a bright water line
      ctx.strokeStyle = alpha('#8AD0FF', 0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.9, cy + ry * 0.15);
      ctx.lineTo(cx + rx * 0.9, cy + ry * 0.15);
      ctx.stroke();
    }
  }

  // pronotum (shoulder plate)
  const pr = 15 * Math.min(1.15, L);
  ell(ctx, pronX, pronY, pr * (art.shape === 'long' ? 0.95 : 1.05), pr * (art.horn === 'rhino' || art.horn === 'hercules' || art.horn === 'atlas' ? 0.95 : 0.8));
  let pg: string | CanvasGradient = art.horn === 'goliath' ? p.body : mix(p.shell, p.body, art.horn === 'stag' || art.horn === 'none' ? 0.5 : 0.7);
  if (!p.sil && art.shape === 'round') pg = '#1E1E22';
  if (p.sil) pg = p.body;
  fillStroke(ctx, pg, p, 2.2);
  if (!p.sil && art.shape === 'round') {
    // ladybird's white cheek spots
    ctx.fillStyle = '#FFFFFF';
    ell(ctx, pronX + 5, pronY + 3, 3.5, 2.6);
    ctx.fill();
  }
  if (!p.sil && art.horn === 'goliath') {
    ctx.strokeStyle = p.pattern;
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(pronX - pr * 0.6, pronY + i * 5);
      ctx.lineTo(pronX + pr * 0.7, pronY + i * 5);
      ctx.stroke();
    }
  }
  gloss(ctx, pronX, pronY, pr, pr * 0.8, p, art.metallic ? 0.5 : 0.25);

  // head
  ell(ctx, hx, hy, headR, headR * 0.85);
  fillStroke(ctx, p.sil ? p.body : art.horn === 'goliath' ? p.body : shade(p.body, 0.05), p, 2);

  // head weapons
  const hornCol = p.sil ? p.body : art.horn === 'stag' ? shade(p.accent, -0.05) : shade(p.body, 0.08);
  switch (art.horn) {
    case 'rhino':
      horn(ctx, hx + 2, hy - 4, hx + 24, hy - 4, hx + 18, hy - 42, 7, hornCol, p);
      break;
    case 'hercules':
      horn(ctx, hx + 4, hy + 2, hx + 28, hy - 2, hx + 40 * L, hy - 20, 4.5, hornCol, p);
      break;
    case 'atlas':
      horn(ctx, hx + 2, hy - 3, hx + 22, hy - 8, hx + 20, hy - 34, 5, hornCol, p);
      break;
    case 'goliath':
      horn(ctx, hx + 3, hy - 4, hx + 10, hy - 14, hx + 12, hy - 18, 2.4, p.sil ? p.body : '#2A2A2A', p);
      horn(ctx, hx + 6, hy - 6, hx + 14, hy - 12, hx + 20, hy - 14, 2.2, p.sil ? p.body : '#2A2A2A', p);
      break;
    case 'nub':
      horn(ctx, hx + 2, hy - 6, hx + 6, hy - 14, hx + 4, hy - 17, 3.4, hornCol, p);
      break;
    case 'stag': {
      const open = Math.sin(pose.t * 1.4) * 0.03 + ram * 0.25 + pose.windup * 0.2;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(hx + 6, hy + side * 2);
        ctx.rotate(side * open - 0.15);
        const col = side < 0 ? shade(hornCol, -0.2) : hornCol;
        horn(ctx, 0, 0, 26, -26, 48, -2 + side * 3, 7, col, p);
        // inner prongs (like a deer's antler)
        horn(ctx, 22, -14, 26, -8, 31, -2, 3, col, p);
        horn(ctx, 36, -12, 41, -16, 44, -22, 2.4, col, p);
        ctx.restore();
      }
      break;
    }
    case 'titan':
    case 'tiger': {
      const open = ram * 0.35 + 0.1 + pose.windup * 0.2;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(hx + 7, hy + 3);
        ctx.rotate(side * open);
        const len = art.horn === 'titan' ? 16 : 11;
        horn(ctx, 0, 0, len * 0.7, side * -6, len, side * 2, 3, side < 0 ? shade(p.accent, -0.3) : p.sil ? p.body : shade(p.accent, -0.1), p);
        ctx.restore();
      }
      break;
    }
    case 'snout': {
      horn(ctx, hx + 6, hy + 1, hx + 26, hy + 2, hx + 36, hy + 18, 3.2, p.sil ? p.body : shade(p.body, -0.05), p);
      // antennae on the snout
      antenna(ctx, hx + 22, hy + 6, [[4, -10], [12, -14]], 1.4, p.leg, p, 2);
      break;
    }
  }

  // eye
  eye(ctx, hx + 3.5, hy - 3, art.horn === 'tiger' ? 6.6 : 5.8, p, pose);
  // antennae
  if (art.fanAntennae) {
    antenna(ctx, hx + 4, hy - 6, [[6, -4]], 1.5, p.leg, p);
    if (!p.sil) {
      ctx.fillStyle = shade(p.accent, -0.15);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(hx + 10, hy - 10);
        ctx.rotate(-1.1 + i * 0.32);
        ell(ctx, 6, 0, 6, 1.6);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (art.longAntennae) {
    const sway = Math.sin(pose.t * 2) * 3;
    antenna(ctx, hx + 2, hy - 7, [[2, -14], [-10, -30 + sway], [-30, -36 + sway]], 1.6, p.leg, p);
  } else if (art.horn !== 'snout') {
    const sway = Math.sin(pose.t * 2.5) * 1.5;
    antenna(ctx, hx + 4, hy - 7, [[4, -7], [11, -9 + sway]], 1.6, p.leg, p, 2.2);
  }

  ctx.restore();

  // near legs
  const nearLeg = p.leg;
  if (pose.guard < 0.8) {
    walkLeg(ctx, cx + rx * 0.45, hipY + 2, 20, ph, pose, legW, nearLeg, p);
    walkLeg(ctx, cx + rx * 0.02, hipY + 3, 3, ph + Math.PI, pose, legW, nearLeg, p);
    if (art.paddles && !p.sil) {
      walkLeg(ctx, cx - rx * 0.4, hipY + 2, -18, ph, pose, legW, nearLeg, p);
      ctx.fillStyle = nearLeg;
      ell(ctx, cx - rx * 0.4 - 20, -4, 7, 3, 0.2);
      ctx.fill();
    } else walkLeg(ctx, cx - rx * 0.4, hipY + 2, -18, ph, pose, legW, nearLeg, p);
  }

  const headTop = art.horn === 'rhino' ? hy - 40 : hy - 10;
  return {
    head: { x: hx + 1, y: hy - headR * 0.8, s: 0.9 * Math.min(1.2, L), ang: tilt },
    neck: { x: pronX + pr * 0.6, y: pronY + pr * 0.55, s: 0.9 },
    back: { x: cx - rx * 0.05, y: cy - ry * 0.85, w: rx * 1.3, h: ry, ang: 0 },
    top: Math.min(cy - ry - 4, headTop),
    front: hx + 22,
  };
}

function beetlePattern(ctx: Ctx, art: ArtSpec, cx: number, cy: number, rx: number, ry: number, p: Pal, pose: Pose) {
  ctx.fillStyle = p.pattern;
  ctx.strokeStyle = p.pattern;
  switch (art.pattern) {
    case 'spots': {
      const spots: [number, number, number][] = [
        [0.35, -0.55, 0.18],
        [-0.15, -0.75, 0.16],
        [-0.55, -0.35, 0.15],
        [0.05, -0.2, 0.17],
        [-0.4, 0.05, 0.13],
        [0.5, -0.1, 0.12],
        [-0.75, -0.05, 0.1],
      ];
      for (const [sx, sy, sr] of spots) {
        ell(ctx, cx + sx * rx, cy + sy * ry, sr * ry * 1.2, sr * ry);
        ctx.fill();
      }
      break;
    }
    case 'stripes':
      ctx.lineWidth = ry * 0.16;
      for (const k of [-0.65, -0.25]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.95, ry * (0.95 + k), 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }
      break;
    case 'speckle':
      for (let i = 0; i < 22; i++) {
        const a = (i * 2.399) % (Math.PI * 2);
        const rr = ((i * 0.37) % 1) * 0.9;
        ell(ctx, cx + Math.cos(a) * rx * rr, cy - Math.abs(Math.sin(a)) * ry * rr, 1.6, 1.4);
        ctx.fill();
      }
      break;
    case 'glowtail': {
      const glow = 0.6 + Math.sin(pose.t * 3) * 0.4;
      const g = ctx.createRadialGradient(cx - rx * 0.85, cy + ry * 0.1, 0, cx - rx * 0.85, cy + ry * 0.1, rx * 0.6);
      g.addColorStop(0, alpha(p.pattern, 0.95 * glow));
      g.addColorStop(1, alpha(p.pattern, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx - rx * 1.5, cy - ry * 1.2, rx * 1.3, ry * 2.4);
      // the firefly's red-and-dark head shield is drawn by colours
      break;
    }
  }
}

function drawMantis(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1;
  const sway = Math.sin(pose.t * 1.6) * 2;
  const atk = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lean = atk * 8 + pose.windup * -4;
  // abdomen: long, sloping down at the back
  const ax = -20 * L;
  const ay = -26;
  const thx = 8 + lean;
  const thy = -34 + pose.guard * 6;
  const legW = 2.6;
  const ph = pose.walk;

  // far legs
  walkLeg(ctx, thx - 4, thy + 6, 18, ph + Math.PI, pose, legW, shade(p.leg, -0.25), p, 1.4, 1.2);
  walkLeg(ctx, ax + 10, ay + 6, -16, ph, pose, legW, shade(p.leg, -0.25), p, 1.4, 1.2);

  // wings folded along the abdomen
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(0.14);
  ell(ctx, -6, -4, 30 * L, 8);
  fillStroke(ctx, p.sil ? p.body : alpha(shade(p.shell, -0.05), 0.95), p, 2);
  ctx.restore();
  // abdomen
  ctx.beginPath();
  ctx.moveTo(thx - 6, thy + 4);
  ctx.quadraticCurveTo(ax + 12, ay - 10, ax - 34 * L, ay + 8);
  ctx.quadraticCurveTo(ax - 20 * L, ay + 14, thx - 6, thy + 12);
  ctx.closePath();
  fillStroke(ctx, p.sil ? p.body : p.body, p, 2.2);
  if (!p.sil) {
    ctx.strokeStyle = shade(p.body, -0.2);
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) {
      const sx = ax - 30 * L + i * 9 * L;
      ctx.beginPath();
      ctx.moveTo(sx, ay - 4 + i * -1.2);
      ctx.lineTo(sx + 2, ay + 9);
      ctx.stroke();
    }
    if (art.leafy) {
      ctx.fillStyle = shade(p.accent, -0.05);
      for (let i = 0; i < 3; i++) {
        const sx = ax - 26 * L + i * 12 * L;
        ctx.beginPath();
        ctx.moveTo(sx, ay + 8);
        ctx.quadraticCurveTo(sx + 5, ay + 18, sx + 10, ay + 8);
        ctx.fill();
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(thx - 6, thy + 4);
    ctx.quadraticCurveTo(ax + 12, ay - 10, ax - 34 * L, ay + 8);
    ctx.quadraticCurveTo(ax - 20 * L, ay + 14, thx - 6, thy + 12);
    ctx.closePath();
    ctx.clip();
    drawPattern(ctx, look, { x: ax - 6, y: ay, w: 60 * L, h: 22 }, pose.t);
    ctx.restore();
  }
  // long neck (prothorax), rising up-forward
  const nx = thx + 14 + lean * 0.5;
  const ny = thy - 26 + sway * 0.4 + pose.guard * 8;
  ctx.lineCap = 'round';
  for (const pass of p.sil ? [0] : [1, 0]) {
    ctx.strokeStyle = pass ? p.outline : p.shell;
    ctx.lineWidth = pass ? 10.5 : 8;
    ctx.beginPath();
    ctx.moveTo(thx - 4, thy + 6);
    ctx.quadraticCurveTo(thx + 4, thy - 8, nx, ny);
    ctx.stroke();
  }
  if (art.leafy && !p.sil) {
    ctx.fillStyle = alpha(shade(p.shell, 0.1), 0.9);
    ell(ctx, thx + 6, thy - 10, 9, 4, -1);
    ctx.fill();
  }
  // near middle/back legs
  walkLeg(ctx, thx - 2, thy + 8, 22, ph, pose, legW, p.leg, p, 1.4, 1.2);
  walkLeg(ctx, ax + 14, ay + 8, -20, ph + Math.PI, pose, legW, p.leg, p, 1.4, 1.2);

  // head: triangle with two big eyes on the corners
  const hx = nx + 4;
  const hy = ny - 5;
  const tilt = -0.15 + sway * 0.02 + atk * 0.1;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.quadraticCurveTo(0, -11, 9, -6);
  ctx.lineTo(3, 9);
  ctx.quadraticCurveTo(0, 11, -3, 9);
  ctx.closePath();
  fillStroke(ctx, p.sil ? p.body : p.body, p, 2);
  if (art.crest && !p.sil) {
    ctx.beginPath();
    ctx.moveTo(-3, -9);
    ctx.quadraticCurveTo(-4, -26, 4, -24);
    ctx.quadraticCurveTo(3, -16, 3, -9);
    fillStroke(ctx, shade(p.accent, -0.1), p, 1.6);
  }
  const compound = p.eye;
  eye(ctx, 5, -6, 5.6, p, pose, compound);
  // antennae
  antenna(ctx, 2, -10, [[6, -12], [16, -18 + sway]], 1.2, p.leg, p);
  ctx.restore();

  // raptorial front legs: folded "praying", snapping out to strike
  const reach = pose.attack > 0 ? Math.sin(Math.min(1, pose.attack * 1.3) * Math.PI) : 0;
  const shx = nx - 3;
  const shy = ny + 6;
  const fold = pose.guard > 0.3 ? 1 : 0;
  for (const side of [0, 1]) {
    const col = side ? p.leg : shade(p.leg, -0.2);
    const r = reach * (pose.heavy ? 1.15 : 1) * (side ? 1 : 0.85);
    // folded "praying": femur forward and a little down, the spiky tibia folded back up
    // against it; striking: both snap straight forward. Wind-up raises the claws high.
    const a1 = 0.45 - r * 0.6 - pose.windup * 0.9 - fold * 0.2 + side * 0.08;
    const l1 = 20;
    const kx = shx + Math.cos(a1) * l1;
    const ky = shy + Math.sin(a1) * l1;
    const a2 = a1 + 2.75 - r * 2.55 - pose.windup * 0.3;
    const l2 = 16;
    leg(ctx, shx, shy, a1, l1, a2, l2, 4.2, col, p);
    // spikes on the femur
    if (!p.sil) {
      ctx.strokeStyle = shade(col, -0.3);
      ctx.lineWidth = 1.2;
      for (let i = 1; i <= 3; i++) {
        const sx = shx + Math.cos(a1) * (l1 * i / 4);
        const sy = shy + Math.sin(a1) * (l1 * i / 4);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a1 - 1.6) * 3.5, sy + Math.sin(a1 - 1.6) * 3.5);
        ctx.stroke();
      }
    }
    if (art.petals && !p.sil) {
      ctx.fillStyle = side ? shade(p.accent, 0.2) : p.accent;
      ell(ctx, (shx + kx) / 2 + 2, (shy + ky) / 2 + 3, 6, 3.5, a1);
      ctx.fill();
    }
    if (art.patternColor && art.crest && !p.sil && (pose.windup > 0.2 || pose.guard > 0.3)) {
      // devil's flower mantis flash display
      ctx.fillStyle = side ? p.pattern : '#FFFFFF';
      ell(ctx, (shx + kx) / 2, (shy + ky) / 2, 4, 2.4, a1);
      ctx.fill();
    }
  }
  if (art.petals && !p.sil) {
    // orchid mantis back-leg petals
    ctx.fillStyle = shade(p.accent, 0.25);
    ell(ctx, ax + 4, ay + 18, 7, 4, 0.6);
    ctx.fill();
    ell(ctx, thx + 4, thy + 18, 7, 4, -0.5);
    ctx.fill();
  }
  return {
    head: { x: hx + 1, y: hy - 9, s: 0.75, ang: tilt },
    neck: { x: nx - 2, y: ny + 8, s: 0.7 },
    back: { x: ax - 4, y: ay - 10, w: 44 * L, h: 14, ang: 0.14 },
    top: hy - (art.crest ? 26 : 16),
    front: shx + 34,
  };
}

function drawOdonata(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1;
  const slim = !!art.slim;
  const atk = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lunge = atk * 14;
  const curl = atk * 0.25 + pose.windup * 0.2;
  const tx = 6 + lunge;
  const ty = -36 + Math.sin(pose.t * 3) * 1.5;
  const flap = Math.sin(pose.t * (pose.moving > 0.2 ? 46 : 34)) * (pose.guard > 0.5 ? 0.15 : 0.55);
  const wingT = p.wing;
  const wingTint = (_i: number) => (p.sil ? p.wing : wingT);

  // far wings
  const wl = (slim ? 38 : 46) * Math.min(1.25, L);
  const ww = slim ? 7 : 10;
  wingShape(ctx, tx - 2, ty - 6, wl, ww, -2.6 + flap * 0.8, p, true, wingTint(0));
  wingShape(ctx, tx - 8, ty - 5, wl * 0.95, ww, -2.9 + flap * 0.7, p, true, wingTint(1));

  // tail (abdomen): segmented, long
  const segs = 9;
  const tailLen = (slim ? 56 : 52) * L;
  const tw = slim ? 3.4 : 5;
  let px = tx - 8;
  let py = ty + 2;
  let ang = Math.PI + 0.05;
  const pts: [number, number][] = [[px, py]];
  for (let i = 0; i < segs; i++) {
    ang += curl * 0.06 + Math.sin(pose.t * 2 + i * 0.4) * 0.012;
    px += Math.cos(ang) * (tailLen / segs);
    py += Math.sin(ang) * (tailLen / segs) * -1;
    pts.push([px, py]);
  }
  ctx.lineCap = 'round';
  for (const pass of p.sil ? [0] : [1, 0]) {
    ctx.strokeStyle = pass ? p.outline : p.body;
    ctx.lineWidth = pass ? tw * 2 + 2.4 : tw * 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  if (!p.sil) {
    // bands / stripes along the segments
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i];
      ctx.fillStyle = art.pattern === 'bands' ? (i % 2 ? p.accent : p.pattern === p.accent ? p.body : p.pattern) : shade(p.body, -0.2);
      if (art.pattern === 'stripes') {
        ctx.fillStyle = p.pattern;
        ell(ctx, x, y - tw * 0.2, tw * 0.9, tw * 0.45);
        ctx.fill();
      } else {
        ell(ctx, x, y, 1.3, tw * 0.95);
        ctx.fill();
      }
    }
    ctx.save();
    ctx.lineWidth = tw * 2;
    ctx.strokeStyle = 'rgba(0,0,0,0)';
    ctx.restore();
    drawPattern(ctx, look, { x: tx - tailLen * 0.4, y: ty, w: tailLen * 0.8, h: tw * 2 }, pose.t, true);
  }
  // little tail tip
  const [ex, ey] = pts[pts.length - 1];
  ell(ctx, ex, ey, tw * 0.9, tw * 0.6);
  fillStroke(ctx, p.sil ? p.body : shade(p.body, -0.25), p, 1.6);

  // legs tucked forward under the thorax (they catch prey in a "basket")
  const legC = p.leg;
  for (let i = 0; i < 3; i++) {
    const hxl = tx + 2 - i * 4;
    leg(ctx, hxl, ty + 6, 1.2 - i * 0.15 + pose.air * 0.2, 7, 0.4 - atk * 0.6, 8, 1.8, i === 1 ? shade(legC, -0.2) : legC, p);
  }

  // thorax
  ell(ctx, tx, ty, slim ? 9 : 12, slim ? 8 : 10.5, -0.3);
  let tg: string | CanvasGradient = p.shell;
  if (!p.sil) {
    const g = ctx.createLinearGradient(tx, ty - 10, tx, ty + 10);
    g.addColorStop(0, shade(p.shell, 0.2));
    g.addColorStop(1, shade(p.shell, -0.2));
    tg = g;
  }
  fillStroke(ctx, tg, p, 2);
  if (!p.sil && !slim) {
    ctx.strokeStyle = shade(p.shell, -0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 5, ty - 8);
    ctx.lineTo(tx - 1, ty + 8);
    ctx.moveTo(tx + 2, ty - 9);
    ctx.lineTo(tx + 6, ty + 6);
    ctx.stroke();
  }
  // head with huge eyes
  const hx = tx + (slim ? 12 : 14);
  const hy = ty - 2;
  ell(ctx, hx, hy + 2, slim ? 6 : 7, slim ? 6 : 7);
  fillStroke(ctx, p.sil ? p.body : shade(p.body, -0.05), p, 1.8);
  eye(ctx, hx + 2, hy - 2, slim ? 6.2 : 8.2, p, pose, p.eye);
  if (!slim) eye(ctx, hx - 4, hy - 4, 5.5, p, { ...pose, dizzy: pose.dizzy }, shade(p.eye, -0.15));

  // near wings
  wingShape(ctx, tx + 2, ty - 7, wl, ww, -0.55 - flap, p, true, wingTint(2));
  wingShape(ctx, tx - 4, ty - 6, wl * 0.95, ww, -0.3 - flap * 0.9, p, true, wingTint(3));
  if (!p.sil && art.horn === undefined && art.pattern === 'bands' && slim && p.pattern === '#FFFFFF') {
    // helicopter damselfly wing-tip patches
    for (const a of [-0.55 - flap, -0.3 - flap * 0.9]) {
      ctx.save();
      ctx.translate(tx, ty - 7);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ell(ctx, wl * 0.88, -ww * 0.1, 5, 3.6);
      ctx.fill();
      ctx.fillStyle = 'rgba(58,90,223,0.85)';
      ell(ctx, wl * 0.78, -ww * 0.1, 3, 3);
      ctx.fill();
      ctx.restore();
    }
  }
  return {
    head: { x: hx, y: hy - 9, s: 0.65, ang: 0 },
    neck: { x: hx - 7, y: hy + 6, s: 0.6 },
    back: { x: tx - 2, y: ty - 9, w: 18, h: 8, ang: 0 },
    top: ty - 20,
    front: hx + 10,
  };
}

function drawBee(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1;
  const slim = !!art.slim;
  const round = art.shape === 'round';
  const atk = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lunge = atk * 10;
  const bob = Math.sin(pose.t * 4) * 1.5;
  const cx = -2 + lunge;
  const cy = -34 + bob + pose.guard * 4;
  const flap = Math.sin(pose.t * 60) * 0.5;
  // abdomen curls forward to sting when attacking
  const sting = atk * 0.7 + pose.windup * 0.3;
  const arx = (slim ? 24 : round ? 24 : 22) * L;
  const ary = slim ? 12 : round ? 19 : 16;
  const ax = cx - arx * 0.85;
  const ay = cy + 4 + sting * 6;

  // far wings
  const wl = slim ? 34 : 28;
  wingShape(ctx, cx + 2, cy - 12, wl, 9, -2.3 + flap, p, true);
  // dangling legs (far)
  for (let i = 0; i < 3; i++) leg(ctx, cx + 4 - i * 6, cy + 8, 1.6 - i * 0.2 - pose.air * 0.2, 9, 1.1 - i * 0.2, 10, 2.2, shade(p.leg, -0.25), p);

  // abdomen
  ctx.save();
  ctx.translate(ax + arx * 0.7, ay - 2);
  ctx.rotate(-sting * 0.55 + 0.12);
  ctx.translate(-(ax + arx * 0.7), -(ay - 2));
  // stinger
  ell(ctx, ax - arx + 1, ay + 3, 5, 1.4, 0.15);
  fillStroke(ctx, p.sil ? p.body : '#3A2A20', p, 1);
  const absPath = () => {
    ctx.beginPath();
    if (slim) {
      ctx.moveTo(ax + arx * 0.95, ay - 2);
      ctx.bezierCurveTo(ax + arx * 0.4, ay - ary * 1.2, ax - arx * 0.7, ay - ary, ax - arx, ay + 3);
      ctx.bezierCurveTo(ax - arx * 0.6, ay + ary * 1.1, ax + arx * 0.4, ay + ary * 0.9, ax + arx * 0.95, ay - 2);
    } else ctx.ellipse(ax, ay, arx, ary, 0.08, 0, Math.PI * 2);
    ctx.closePath();
  };
  absPath();
  fillStroke(ctx, p.body, p, 2.2);
  if (!p.sil) {
    ctx.save();
    absPath();
    ctx.clip();
    // stripes (bands) of the accent colour
    ctx.fillStyle = p.shell;
    const bands = slim ? 3 : 3;
    for (let i = 0; i < bands; i++) {
      const bx = ax + arx * 0.55 - i * (arx * 0.55) - (slim ? 2 : 0);
      ctx.beginPath();
      ctx.ellipse(bx, ay, arx * 0.12, ary * 1.3, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (art.pattern === 'tail') {
      ctx.fillStyle = p.pattern;
      ell(ctx, ax - arx * 0.85, ay + 2, arx * 0.4, ary * 1.2);
      ctx.fill();
    }
    drawPattern(ctx, look, { x: ax, y: ay, w: arx * 2, h: ary * 2 }, pose.t);
    if (art.metallic) gloss(ctx, ax, ay, arx, ary, p, 0.4);
    ctx.restore();
    if (art.fuzz) fuzz(ctx, ax, ay, arx, ary, shade(p.body, 0.25), pose.t);
  }
  ctx.restore();

  // waist (wasps)
  if (slim) {
    ell(ctx, cx - 9, cy + 3, 4, 3);
    fillStroke(ctx, p.sil ? p.body : p.shell, p, 1.6);
  }
  // thorax
  const tr = slim ? 10 : round ? 14 : 12.5;
  ell(ctx, cx, cy, tr, tr * 0.92);
  fillStroke(ctx, p.sil ? p.body : art.pattern === 'tail' || round ? p.shell : slim ? p.body : shade(p.shell, 0.15), p, 2);
  if (!p.sil && art.fuzz) fuzz(ctx, cx, cy, tr, tr * 0.92, shade(art.pattern === 'tail' || round ? p.shell : p.shell, 0.4), pose.t);
  if (!p.sil && round && art.pattern === 'tail' && p.body !== '#1E1E22') {
    // bumblebee yellow collar
    ctx.save();
    ell(ctx, cx, cy, tr, tr * 0.92);
    ctx.clip();
    ctx.fillStyle = p.body;
    ctx.fillRect(cx + tr * 0.25, cy - tr, tr, tr * 2);
    ctx.restore();
  }
  if (!p.sil && slim) {
    ctx.fillStyle = p.shell;
    ell(ctx, cx + 2, cy - 3, tr * 0.6, tr * 0.35);
    ctx.fill();
  }
  // head
  const hx = cx + tr + 6;
  const hy = cy + 1;
  ell(ctx, hx, hy, slim ? 8 : 9, slim ? 9 : 9.5);
  fillStroke(ctx, p.sil ? p.body : slim ? p.body : shade(p.shell, 0.1), p, 2);
  if (!p.sil && slim) {
    ctx.fillStyle = p.shell;
    ell(ctx, hx - 1, hy - 5, 5, 3);
    ctx.fill();
  }
  eye(ctx, hx + 2, hy - 2, 5.2, p, pose, slim ? shade(p.accent, 0.2) : undefined);
  // antennae (elbowed)
  const sw = Math.sin(pose.t * 3) * 1.5;
  antenna(ctx, hx + 3, hy - 7, [[2, -8], [9, -12 + sw]], 1.6, p.sil ? p.body : '#2A2020', p, 1.4);
  // mouth smile
  if (!p.sil) {
    ctx.strokeStyle = '#2A2020';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx + 4, hy + 4, 2.4, 0.2, Math.PI - 0.4);
    ctx.stroke();
  }
  // near legs
  for (let i = 0; i < 3; i++) leg(ctx, cx + 6 - i * 6, cy + 9, 1.5 - i * 0.25 - pose.air * 0.15, 10, 1.0 - i * 0.25, 11, 2.6, p.leg, p);
  if (!p.sil && !slim && art.fuzz && art.pattern === 'bands') {
    // pollen basket on the back leg
    ctx.fillStyle = '#FFB82E';
    ell(ctx, cx - 6, cy + 22, 3.6, 2.8);
    ctx.fill();
  }
  // near wings (blurred)
  ctx.globalAlpha *= 0.85;
  wingShape(ctx, cx + 1, cy - 12, wl, 9, -0.9 - flap, p, true);
  wingShape(ctx, cx - 3, cy - 10, wl * 0.75, 7, -0.55 - flap * 0.8, p, false);
  ctx.globalAlpha /= 0.85;
  return {
    head: { x: hx, y: hy - 9, s: 0.8, ang: 0 },
    neck: { x: hx - 6, y: hy + 6, s: 0.75 },
    back: { x: cx - 4, y: cy - tr, w: 22, h: 10, ang: 0 },
    top: cy - tr - 16,
    front: hx + 12,
  };
}

function fuzz(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, t: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const wob = Math.sin(t * 3 + i) * 0.4;
    const px = x + Math.cos(a) * rx;
    const py = y + Math.sin(a) * ry;
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * (2.4 + wob), py + Math.sin(a) * (2.4 + wob));
  }
  ctx.stroke();
}

function drawAnt(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const slim = !!art.slim;
  const atk = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lunge = atk * 9 - pose.windup * 4;
  const bob = Math.sin(pose.t * 2.5) * 0.8;
  const legH = 16;
  const ph = pose.walk;
  const gx = -26;
  const gy = -legH - 10 + bob + pose.guard * 5;
  const tx = 2 + lunge * 0.4;
  const ty = -legH - 12 + bob + pose.guard * 5;
  const hx = 24 + lunge;
  const hy = -legH - 14 + bob + pose.guard * 6 + atk * 2;
  const legW = 3;

  // far legs
  walkLeg(ctx, tx + 4, ty + 4, 18, ph + Math.PI, pose, legW, shade(p.leg, -0.25), p, 1.1, 1.1);
  walkLeg(ctx, tx, ty + 4, 0, ph, pose, legW, shade(p.leg, -0.25), p, 1.1, 1.1);
  walkLeg(ctx, tx - 4, ty + 4, -18, ph + Math.PI, pose, legW, shade(p.leg, -0.25), p, 1.1, 1.1);

  // gaster (back part)
  const grx = slim ? 15 : 17;
  const gry = slim ? 11 : 13;
  ell(ctx, gx, gy, grx, gry, -0.25);
  let gg: string | CanvasGradient = p.body;
  if (!p.sil) {
    const g = ctx.createLinearGradient(gx, gy - gry, gx, gy + gry);
    g.addColorStop(0, shade(art.plan === 'ant' && art.shell !== art.body && art.bigJaw && p.shell !== p.body ? p.shell : p.body, 0.2));
    g.addColorStop(1, shade(art.bigJaw && p.shell !== p.body ? p.shell : p.body, -0.2));
    gg = g;
  }
  fillStroke(ctx, gg, p, 2.2);
  if (!p.sil) {
    ctx.save();
    ell(ctx, gx, gy, grx, gry, -0.25);
    ctx.clip();
    ctx.strokeStyle = shade(p.body, -0.3);
    ctx.lineWidth = 1.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(gx + i * 6, gy, 2, gry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawPattern(ctx, look, { x: gx, y: gy, w: grx * 2, h: gry * 2 }, pose.t);
    ctx.restore();
    gloss(ctx, gx, gy, grx, gry, p, 0.35);
  }
  // petiole node
  ell(ctx, gx + grx + 1, gy - 2, 3.5, 4.5);
  fillStroke(ctx, p.sil ? p.body : p.shell === p.body ? p.body : shade(p.shell, 0.1), p, 1.6);
  // thorax
  ctx.beginPath();
  ctx.moveTo(gx + grx + 3, gy - 2);
  ctx.quadraticCurveTo(tx, ty - 12, hx - 8, hy + 2);
  ctx.quadraticCurveTo(tx + 4, ty + 8, gx + grx + 3, gy + 3);
  ctx.closePath();
  fillStroke(ctx, p.sil ? p.body : slim ? p.body : shade(p.body, 0.05), p, 2);
  if (art.spiky && !p.sil) {
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty - 7);
    ctx.lineTo(tx - 6, ty - 13);
    ctx.moveTo(tx + 4, ty - 6);
    ctx.lineTo(tx + 4, ty - 12);
    ctx.stroke();
  }
  // leafcutter carries a leaf
  if (art.spiky && art.accent.startsWith('#6F') && !p.sil && pose.guard < 0.5) {
    ctx.save();
    ctx.translate(hx + 2, hy - 6);
    ctx.rotate(-0.5 + Math.sin(pose.t * 2) * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-6, -22, -26, -26);
    ctx.quadraticCurveTo(-18, -6, 0, 0);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.strokeStyle = shade(p.accent, -0.35);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-20, -22);
    ctx.stroke();
    ctx.restore();
  }
  // head
  const hr = art.bigJaw ? 10.5 : 9.5;
  ell(ctx, hx, hy, hr, hr * 0.9);
  fillStroke(ctx, p.sil ? p.body : art.bigJaw && p.shell !== p.body && art.accent === '#F2C230' ? p.body : p.body, p, 2.2);
  gloss(ctx, hx, hy, hr, hr * 0.9, p, 0.3);
  // jaws
  const open = 0.15 + atk * 0.55 + pose.windup * 0.3 + Math.sin(pose.t * 3) * 0.03;
  const jl = art.bigJaw ? 13 : 9;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(hx + hr * 0.7, hy + 4);
    ctx.rotate(side * open + 0.15);
    horn(ctx, 0, 0, jl * 0.7, side * -3, jl, side * 3 + 2, 2.8, p.sil ? p.body : side < 0 ? shade(p.accent === '#F2C230' ? p.accent : p.leg, -0.3) : p.accent === '#F2C230' ? p.accent : shade(p.leg, -0.05), p);
    ctx.restore();
  }
  eye(ctx, hx + 2, hy - 2, art.accent === '#F2C230' ? 5.4 : 4.4, p, pose);
  // elbowed antennae
  const sw = Math.sin(pose.t * 3.2) * 2;
  antenna(ctx, hx + 2, hy - hr * 0.8, [[-2, -10], [10, -16 + sw], [16, -12 + sw]], 1.7, p.leg, p, 1.4);
  // near legs
  walkLeg(ctx, tx + 5, ty + 6, 22, ph, pose, legW, p.leg, p, 1.15, 1.1);
  walkLeg(ctx, tx + 1, ty + 6, 2, ph + Math.PI, pose, legW, p.leg, p, 1.15, 1.1);
  walkLeg(ctx, tx - 3, ty + 6, -20, ph, pose, legW, p.leg, p, 1.15, 1.1);
  return {
    head: { x: hx, y: hy - hr * 0.85, s: 0.85, ang: 0 },
    neck: { x: hx - 9, y: hy + 6, s: 0.7 },
    back: { x: gx + 2, y: gy - gry, w: 28, h: 12, ang: -0.25 },
    top: hy - 24,
    front: hx + 22,
  };
}

function drawHopper(ctx: Ctx, art: ArtSpec, pose: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1;
  const weta = !!art.spiky;
  const atk = pose.attack > 0 ? Math.sin(pose.attack * Math.PI) : 0;
  const lunge = atk * 10 - pose.windup * 3;
  const bob = Math.sin(pose.t * 2) * 0.8;
  const air = pose.air;
  const cx = -6 + lunge;
  const cy = -24 + bob + pose.guard * 4 - air * 2;
  const brx = 34 * L;
  const bry = weta ? 13 : 11;
  const ph = pose.walk;

  // far big leg
  const kick = atk * (pose.heavy ? 1 : 0.7);
  bigLeg(ctx, cx - brx * 0.1, cy + 4, kick, air, shade(p.leg, -0.25), p, weta, L);
  // far small legs
  walkLeg(ctx, cx + brx * 0.45, cy + 6, 12, ph + Math.PI, pose, 2.6, shade(p.leg, -0.25), p, 0.9);
  walkLeg(ctx, cx + brx * 0.25, cy + 7, 2, ph, pose, 2.6, shade(p.leg, -0.25), p, 0.9);

  // body (abdomen + thorax)
  ctx.beginPath();
  ctx.ellipse(cx - brx * 0.2, cy + 2, brx * 0.85, bry * (weta ? 1.05 : 0.95), 0.05, 0, Math.PI * 2);
  fillStroke(ctx, p.body, p, 2.2);
  if (!p.sil) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx - brx * 0.2, cy + 2, brx * 0.85, bry, 0.05, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = shade(p.body, -0.22);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const sx = cx - brx * 0.95 + i * brx * 0.22;
      ctx.beginPath();
      ctx.moveTo(sx, cy - bry);
      ctx.lineTo(sx + 2, cy + bry);
      ctx.stroke();
    }
    if (weta) {
      // weta: banded armour plates
      ctx.fillStyle = shade(p.shell, -0.1);
      for (let i = 0; i < 5; i++) {
        ell(ctx, cx - brx * 0.8 + i * brx * 0.3, cy - bry * 0.55, brx * 0.13, bry * 0.5);
        ctx.fill();
      }
    }
    drawPattern(ctx, look, { x: cx - brx * 0.2, y: cy, w: brx * 1.7, h: bry * 2 }, pose.t);
    ctx.restore();
    gloss(ctx, cx - brx * 0.2, cy, brx * 0.8, bry, p, 0.25);
  }
  // folded wings along the back (not on wingless weta)
  if (!weta) {
    ctx.save();
    ctx.translate(cx + brx * 0.35, cy - bry * 0.55);
    ctx.rotate(0.12 - air * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-brx * 0.6, -bry * (art.leafy ? 0.9 : 0.6), -brx * 1.25, bry * 0.4);
    ctx.quadraticCurveTo(-brx * 0.6, bry * 0.5, 0, 6);
    ctx.closePath();
    fillStroke(ctx, p.sil ? p.body : art.leafy ? p.wing : shade(p.shell, 0.05), p, 1.8);
    if (!p.sil) {
      ctx.strokeStyle = shade(p.shell, -0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-brx * 1.15, bry * 0.25);
      if (art.leafy) {
        for (let i = 1; i < 5; i++) {
          ctx.moveTo(-brx * 0.22 * i, 2 + i * 1.4);
          ctx.lineTo(-brx * 0.22 * i - 8, -4 + i * 1.6);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  // saddle-shaped thorax shield
  const sx = cx + brx * 0.55;
  const sy = cy - 2;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy - bry * 0.9);
  ctx.quadraticCurveTo(sx + 2, sy - bry * 1.25, sx + 12, sy - bry * 0.7);
  ctx.lineTo(sx + 10, sy + bry * 0.8);
  ctx.quadraticCurveTo(sx - 2, sy + bry * 0.95, sx - 12, sy + bry * 0.5);
  ctx.closePath();
  fillStroke(ctx, p.sil ? p.body : p.shell, p, 2);
  if (!p.sil) {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - bry * 0.4);
    ctx.lineTo(sx + 9, sy - bry * 0.3);
    ctx.stroke();
  }
  // head: blunt, tall
  const hx = sx + 17;
  const hy = sy + 1;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 10, 12, 0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.sil ? p.body : shade(p.body, 0.05), p, 2);
  eye(ctx, hx + 1, hy - 4, 5.6, p, pose);
  // mouthparts
  if (!p.sil) {
    ctx.fillStyle = shade(p.body, -0.3);
    ell(ctx, hx + 5, hy + 9, 3, 2.2, 0.4);
    ctx.fill();
  }
  // antennae
  const sw = Math.sin(pose.t * 2.4) * 3;
  if (art.longAntennae) antenna(ctx, hx + 2, hy - 10, [[6, -14], [-2, -32 + sw], [-24, -44 + sw], [-48 * L, -42 + sw]], 1.3, p.leg, p);
  else antenna(ctx, hx + 2, hy - 10, [[6, -10], [10, -20 + sw]], 1.8, p.leg, p);
  // near small legs
  walkLeg(ctx, sx + 4, sy + bry * 0.6, 14, ph, pose, 3, p.leg, p, 0.95);
  walkLeg(ctx, sx - 6, sy + bry * 0.7, 4, ph + Math.PI, pose, 3, p.leg, p, 0.95);
  // near big jumping leg
  bigLeg(ctx, cx - brx * 0.05, cy + 5, kick, air, p.leg, p, weta, L);
  return {
    head: { x: hx + 1, y: hy - 12, s: 0.8, ang: 0.2 },
    neck: { x: sx + 6, y: sy + bry * 0.6, s: 0.75 },
    back: { x: cx - 2, y: cy - bry - 2, w: brx * 1.1, h: bry, ang: 0.05 },
    top: hy - 26,
    front: hx + 14,
  };
}

/** Grasshopper hind leg: big muscular thigh folded into a Z, kicking out to attack and jump. */
function bigLeg(ctx: Ctx, hx: number, hy: number, kick: number, air: number, color: string, p: Pal, spiky: boolean, L: number) {
  const ext = Math.max(kick, air * 0.85);
  const a1 = -2.75 + ext * 0.9; // thigh angles up and back
  const l1 = 30 * L;
  const kx = hx + Math.cos(a1) * l1;
  const ky = hy + Math.sin(a1) * l1;
  const a2 = 1.3 - ext * 1.3; // shin down/back
  const l2 = 30 * L;
  const fx = kx + Math.cos(a2) * l2;
  const fy = Math.min(0, ky + Math.sin(a2) * l2);
  // thigh as a drumstick shape
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(a1);
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(l1 * 0.4, -9, l1, -2);
  ctx.lineTo(l1, 2);
  ctx.quadraticCurveTo(l1 * 0.4, 9, 0, 5);
  ctx.closePath();
  fillStroke(ctx, color, p, 2);
  if (!p.sil) {
    ctx.strokeStyle = shade(color, -0.25);
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(l1 * i * 0.15, -3);
      ctx.lineTo(l1 * i * 0.15 + 4, 3);
      ctx.stroke();
    }
  }
  ctx.restore();
  // shin
  ctx.lineCap = 'round';
  for (const pass of p.sil ? [0] : [1, 0]) {
    ctx.strokeStyle = pass ? p.outline : color;
    ctx.lineWidth = pass ? 5 : 2.8;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + 5, fy);
    ctx.stroke();
  }
  if (spiky && !p.sil) {
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 5; i++) {
      const px = kx + (fx - kx) * (i / 5);
      const py = ky + (fy - ky) * (i / 5);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py - 2);
      ctx.stroke();
    }
  }
}

// ---- Public ----------------------------------------------------------------------------------

/**
 * Draws an insect at the current transform (origin = ground under its body, facing right).
 * Returns anchor points for accessories, labels and effects.
 */
export function drawInsect(ctx: Ctx, art: ArtSpec, pose: Pose, look?: Look, opts: { silhouette?: string; noAccessories?: boolean } = {}): Anchors {
  const p = palette(art, look, opts.silhouette);
  ctx.save();
  let a: Anchors;
  // back cosmetics (capes) go behind the body
  switch (art.plan) {
    case 'beetle':
      a = drawBeetle(ctx, art, pose, p, look);
      break;
    case 'mantis':
      a = drawMantis(ctx, art, pose, p, look);
      break;
    case 'odonata':
      a = drawOdonata(ctx, art, pose, p, look);
      break;
    case 'bee':
      a = drawBee(ctx, art, pose, p, look);
      break;
    case 'ant':
      a = drawAnt(ctx, art, pose, p, look);
      break;
    case 'hopper':
      a = drawHopper(ctx, art, pose, p, look);
      break;
  }
  if (!opts.silhouette && !opts.noAccessories && look) drawAccessories(ctx, art.plan, look, a, pose);
  ctx.restore();
  return a;
}

/** Approximate drawing height (units) for fitting portraits. */
export function artHeight(art: ArtSpec): number {
  switch (art.plan) {
    case 'beetle':
      return art.horn === 'rhino' || art.horn === 'hercules' || art.horn === 'atlas' ? 82 : 60;
    case 'mantis':
      return art.crest ? 98 : 84;
    case 'odonata':
      return 80;
    case 'bee':
      return 72;
    case 'ant':
      return 62;
    case 'hopper':
      return art.longAntennae ? 84 : 66;
  }
}
