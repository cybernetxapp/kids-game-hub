import type { Look } from '../data/cosmetics';
import type { ArtSpec } from '../data/species';
import { alpha, mix, shade } from './color';
import { drawAccessories, drawPattern } from './cosmeticArt';
import { INK, blob, dot, ell, eye, fluff, horn, limb, line, ln, lum, mouth, palette, shine, sinPi, solid, walk, wing, type Ctx, type P2, type Pal } from './artKit';
import { FIGURES } from './newInsects';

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


/** A one-off drawing (the species in newInsects.ts) instead of a shared body plan. */
export type Draw2 = (c: Ctx, o: Pose, p: Pal, look?: Look) => Anchors;
const PALE = '#FFE9D8';

// ---- Beetles: half-length, half-height, how tall the dome is, how square it is ------------------
const SH = { oval: [34, 21, 1.06, 0.5], dome: [33, 26, 1.14, 0.42], long: [38, 16, 1.02, 0.72], round: [28, 25, 1.14, 0.45], shield: [34, 20, 1.1, 0.5], broad: [37, 23, 1.08, 0.6] } as const;

function beetle(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1, horned = art.horn ?? 'none';
  const [rx0, ry, T, sq] = SH[art.shape ?? 'oval'];
  const rx = rx0 * L, tiger = horned === 'tiger', lady = art.shape === 'round' && horned === 'none';
  const legH = tiger ? 20 : art.shape === 'long' ? 15 : 13;
  const ram = sinPi(o.attack);
  const lunge = ram * (o.heavy ? 18 : 11) - o.windup * 6 - o.guard * 2;
  const tilt = -ram * (o.heavy ? 0.22 : 0.12) * (o.attack > 0.5 ? -1 : 1) + o.windup * 0.08;
  const cx = -12 + lunge, cy = -(legH + ry * 0.62) + o.guard * 8 + o.windup * 3 + Math.sin(o.t * 2.2) * 0.8;
  const lw = tiger ? 3 : 4.2, hip = cy + ry * 0.5, ph = o.walk, base = cy + ry * 0.42;
  if (o.guard < 0.8) {
    const far = p.sil ? p.leg : shade(p.leg, -0.22);
    walk(c, p, far, lw, cx + rx * 0.5, hip, 15, ph + Math.PI, o); walk(c, p, far, lw, cx + rx * 0.08, hip, 2, ph, o); walk(c, p, far, lw, cx - rx * 0.4, hip, -14, ph + Math.PI, o);
  }
  c.save(); c.translate(cx + rx * 0.4, cy); c.rotate(tilt); c.translate(-cx - rx * 0.4, -cy);

  const px = cx + rx * 0.93, py = cy + ry * 0.02, pr = (art.shape === 'long' ? 14 : lady ? 13 : 16.5) * Math.min(1.15, L);
  const hr = horned === 'snout' ? 12 : 14, hx = px + pr * 0.62 + hr * 0.72, hy = cy + ry * 0.22;
  const armour = p.sil ? p.body : shade(p.body, 0.06);
  if (horned === 'hercules') horn(c, p, armour, px + 2, py - pr * 0.6, px + 36, py - pr * 1.95, hx + 46 * L, hy - 13, 7, 3);
  if (horned === 'atlas') horn(c, p, armour, px - 2, py - pr * 0.6, px + 10, py - pr * 2.3, px + 33, py - pr * 2, 5.5, 2);

  // tummy with rings
  solid(c, p, shade(p.body, 0.08), cy, cy + ry * 0.95, () => ell(c, cx + 2, cy + ry * 0.4, rx * 0.93, ry * 0.46), () => {
    c.strokeStyle = alpha(shade(p.body, -0.4), 0.7); c.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx - rx * 0.8 + i * rx * 0.3, cy + ry * 0.2, ry * 0.75, 0.5, 1.5); c.stroke(); }
    if (art.pattern === 'glowtail') { c.fillStyle = alpha('#F4FF8A', 0.75 + Math.sin(o.t * 3) * 0.25); c.fillRect(cx - rx * 1.1, cy, rx * 0.75, ry * 1.4); }
  }, { w: 2 });
  // wing cases: the far one peeks over the top, the near one is the big dome
  const top = cy - ry * T, l = cx - rx, r = cx + rx;
  const shell = () => {
    c.beginPath(); c.moveTo(r, base - 2);
    if (art.shape === 'shield') { c.lineTo(cx + rx * 0.62, top + ry * 0.06); c.quadraticCurveTo(cx + rx * 0.1, top - 1, cx - rx * 0.35, cy - ry * 0.62); c.quadraticCurveTo(l + 4, cy - ry * 0.2, l, base); }
    else { c.bezierCurveTo(r + 1, cy - ry * (0.4 + sq * 0.5), cx + rx * (0.25 + sq * 0.4), top, cx - rx * 0.06, top); c.bezierCurveTo(cx - rx * (0.35 + sq * 0.5), top, l - 1, cy - ry * (0.1 + sq * 0.5), l, base); }
    c.quadraticCurveTo(cx, base + ry * 0.3, r, base - 2); c.closePath();
  };
  if (!p.sil) { c.save(); c.translate(2.5, -2.6); shell(); c.fillStyle = shade(p.shell, -0.24); c.fill(); c.strokeStyle = ln(p.shell); c.lineWidth = 2.2; c.stroke(); c.restore(); }
  let fill: CanvasGradient | undefined;
  if (art.metallic && art.pattern === 'stripes' && !look?.paint && !p.sil) { // jewel beetle rainbow
    fill = c.createLinearGradient(l, top, r, base);
    for (const [k, v] of [[0, '#FF6AC8'], [0.28, '#8A5AF0'], [0.55, '#2E9AF0'], [0.8, '#2AD89A'], [1, '#D8F05A']] as const) fill.addColorStop(k, v);
  }
  solid(c, p, p.shell, top, base + ry * 0.2, shell, () => {
    c.strokeStyle = alpha(shade(p.shell, -0.35), 0.34); c.lineWidth = 1.3;
    if (!lady) for (let i = 1; i < 4; i++) { const k = i * 0.23; c.beginPath(); c.moveTo(r - 2, base - ry * (0.2 + k)); c.bezierCurveTo(cx + rx * 0.6, top + ry * (0.95 - k), cx - rx * 0.5, top + ry * (0.95 - k), l, base - ry * k * 0.3); c.stroke(); }
    pattern(c, art, cx, cy, rx, ry, top, base, p, o);
    drawPattern(c, look, { x: cx, y: cy, w: rx * 2, h: ry * 2 }, o.t);
    if (art.metallic) { const g = c.createLinearGradient(l, top, r, base); g.addColorStop(0.1, 'rgba(120,240,255,0)'); g.addColorStop(0.32, 'rgba(150,245,255,0.3)'); g.addColorStop(0.5, 'rgba(255,160,240,0.18)'); g.addColorStop(0.66, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(l, top, rx * 2, ry * 2); }
  }, { fill, w: 2.5, gloss: 0.5 });
  if (art.shape === 'shield' && !p.sil) { // the triangle that gives shield bugs their name
    c.beginPath(); c.moveTo(cx + rx * 0.66, top + 2); c.quadraticCurveTo(cx + rx * 0.1, top + ry * 0.2, cx - rx * 0.3, cy - ry * 0.12); c.lineTo(cx + rx * 0.72, cy + ry * 0.02); c.closePath();
    c.fillStyle = shade(p.shell, 0.16); c.fill(); c.strokeStyle = ln(p.shell); c.lineWidth = 1.6; c.stroke();
    dot(c, '#8A5A2E', l + 9, base - 3, 9, 4.4, -0.45);
  }
  shine(c, p, cx - rx * 0.22, top + ry * 0.36, rx * 0.26, ry * 0.12, -0.2, art.metallic ? 0.72 : 0.5);

  // shoulder plate
  const pc = p.sil ? p.body : lady ? '#26242C' : horned === 'goliath' ? '#F6F3EA' : art.pattern === 'glowtail' ? '#E8583A' : art.metallic && horned === 'none' ? mix(p.shell, p.body, 0.6) : mix(p.shell, p.body, 0.72);
  solid(c, p, pc, py - pr, py + pr, () => {
    c.beginPath(); c.moveTo(px - pr * 0.75, py - pr * 0.82); c.quadraticCurveTo(px + pr * 0.35, py - pr * 1.25, px + pr * 0.85, py - pr * 0.35); c.quadraticCurveTo(px + pr * 1.05, py + pr * 0.5, px + pr * 0.35, py + pr * 0.95); c.quadraticCurveTo(px - pr * 0.5, py + pr * 1.05, px - pr * 0.75, py + pr * 0.7); c.quadraticCurveTo(px - pr * 0.4, py, px - pr * 0.75, py - pr * 0.82); c.closePath();
  }, () => {
    if (lady) dot(c, '#FFFFFF', px + pr * 0.35, py - pr * 0.5, 5, 3.8, 0.7);
    if (art.pattern === 'glowtail') dot(c, '#2A2218', px, py - 3, 5, 7);
    if (horned === 'goliath') { c.strokeStyle = '#1E1E1E'; c.lineWidth = 3; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(px - pr, py + i * 6.2); c.quadraticCurveTo(px, py + i * 6.2 - 3, px + pr, py + i * 4.6); c.stroke(); } }
    if (horned === 'hercules' || horned === 'rhino') { c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 3; c.beginPath(); c.arc(px - pr * 0.6, py, pr * 0.9, -0.9, 0.9); c.stroke(); }
  }, { w: 2.3, gloss: 0.45 });

  // far-side weapon, then the head, then the near-side weapon
  const hornC = p.sil ? p.body : horned === 'stag' ? p.accent : shade(p.body, 0.12);
  const jaw = (side: number) => {
    const op = Math.sin(o.t * 1.4) * 0.03 + ram * 0.28 + o.windup * 0.22, col = side < 0 && !p.sil ? shade(hornC, -0.25) : hornC;
    c.save(); c.translate(hx + hr * 0.6, hy + 2 + side * 2); c.rotate(side * op - (side < 0 ? 0.3 : 0.1));
    horn(c, p, col, 19, -11, 25, -5, 29, 2, 3.2); horn(c, p, col, 33, -11, 40, -17, 43, -23, 2.8); horn(c, p, col, 0, 0, 25, -24, 45, 0, 7.5);
    c.restore();
  };
  const pinch = (side: number, len: number) => { c.save(); c.translate(hx + hr * 0.65, hy + 5); c.rotate(side * (ram * 0.4 + 0.12 + o.windup * 0.25)); horn(c, p, p.sil ? p.body : shade(tiger ? '#F4E8B0' : p.accent, side < 0 ? -0.3 : 0), 0, 0, len * 0.75, side * -7, len, side * 3, 3.6); c.restore(); };
  if (horned === 'stag') jaw(-1);
  if (horned === 'titan' || tiger) pinch(-1, horned === 'titan' ? 19 : 14);
  if (horned === 'snout') horn(c, p, shade(p.body, -0.05), hx + 6, hy + 2, hx + 27, hy + 1, hx + 37, hy + 20, 4.4);

  const face = p.sil ? p.body : lady ? '#2E2C36' : horned === 'goliath' ? '#F6F3EA' : shade(p.body, 0.12);
  const iris = p.sil ? p.body : shade(mix(p.accent, '#C8702A', 0.4), -0.05);
  eye(c, p, o, hx + hr * 0.62, hy - hr * 0.42, hr * 0.42, iris);
  blob(c, p, face, hx, hy, hr, hr * 0.92);
  if (horned === 'rhino') horn(c, p, hornC, hx + 1, hy - hr * 0.7, hx + 25, hy - 13, hx + 14, hy - 47, 7.5, 3);
  if (horned === 'hercules') horn(c, p, hornC, hx + hr * 0.5, hy - 3, hx + 33, hy + 2, hx + 40 * L, hy - 24, 5.4, 2);
  if (horned === 'atlas') horn(c, p, hornC, hx + 2, hy - hr * 0.65, hx + 24, hy - 13, hx + 18, hy - 39, 6, 2);
  if (horned === 'goliath') { horn(c, p, '#2A2A2A', hx + 3, hy - 10, hx + 10, hy - 17, hx + 8, hy - 24, 3); horn(c, p, '#2A2A2A', hx + 9, hy - 7, hx + 18, hy - 12, hx + 20, hy - 20, 2.6); }
  if (horned === 'nub') for (let i = 0; i < 4; i++) horn(c, p, shade(p.body, 0.18), hx + 3 + i * 3, hy - 11 + i * 3.2, hx + 8 + i * 3.4, hy - 15 + i * 3.4, hx + 10 + i * 3.6, hy - 19 + i * 4.6, 2.6); // the dung beetle's digging rake
  eye(c, p, o, hx + hr * 0.2, hy - hr * 0.2, tiger ? hr * 0.62 : hr * 0.52, horned === 'hercules' && p.eye !== '#FFFFFF' ? '#4ACB5A' : iris);
  mouth(c, p, o, hx + hr * 0.42, hy + hr * 0.5, 3.6, true, !p.sil && lum(face) < 0.32 ? PALE : INK);
  if (horned === 'stag') jaw(1);
  if (horned === 'titan' || tiger) pinch(1, horned === 'titan' ? 19 : 14);

  const sw = Math.sin(o.t * 2.4) * 2, ant = p.sil ? p.leg : shade(p.leg, 0.1);
  if (art.fanAntennae) {
    line(c, p, ant, 1.8, [[hx + 4, hy - 11], [hx + 11, hy - 19]]);
    for (let i = 0; i < 6; i++) { c.save(); c.translate(hx + 11, hy - 19); c.rotate(-1.75 + i * 0.36 + sw * 0.02); solid(c, p, '#E8A24A', -3, 3, () => ell(c, 7.5, 0, 8, 2.4), undefined, { w: 1.2 }); c.restore(); }
  } else if (art.longAntennae) line(c, p, ant, 2, [[hx, hy - 12], [hx - 1, hy - 26], [hx - 14, hy - 40 + sw], [hx - 36, hy - 46 + sw]]);
  else if (horned === 'snout') line(c, p, ant, 1.5, [[hx + 21, hy + 1], [hx + 25, hy - 11], [hx + 34, hy - 15 + sw]]);
  else { line(c, p, ant, 1.8, [[hx - 1, hy - 12], [hx + 4, hy - 21], [hx + 13, hy - 25 + sw]]); dot(c, p.sil ? p.leg : shade(p.accent, 0.1), hx + 13, hy - 25 + sw, 3.2, 2.6); }
  c.restore();
  if (o.guard < 0.8) {
    walk(c, p, p.leg, lw, cx + rx * 0.6, hip + 2, 18, ph, o); walk(c, p, p.leg, lw, cx + rx * 0.14, hip + 3, 4, ph + Math.PI, o); walk(c, p, p.leg, lw, cx - rx * 0.36, hip + 2, -16, ph, o);
    if (art.paddles) for (const k of [0.14, -0.36]) blob(c, p, p.leg, cx + rx * k + (k > 0 ? 9 : -20), -5, 8.5, 3.6, k > 0 ? 0.35 : -0.35);
  }
  return {
    head: { x: hx, y: hy - hr * 0.78, s: Math.min(1.15, L), ang: tilt }, neck: { x: px + pr * 0.6, y: py + pr * 0.7, s: 0.95 },
    back: { x: cx - rx * 0.05, y: cy - ry * 0.85, w: rx * 1.3, h: ry, ang: 0 }, top: Math.min(top - 4, horned === 'rhino' ? hy - 46 : hy - 12), front: hx + 24,
  };
}

function pattern(c: Ctx, art: ArtSpec, cx: number, cy: number, rx: number, ry: number, top: number, base: number, p: Pal, o: Pose) {
  if (art.pattern === 'spots') {
    const list = art.shape === 'round' ? [[0.5, -0.5, 0.25], [-0.1, -0.72, 0.24], [-0.58, -0.35, 0.22], [0.12, 0.02, 0.23], [-0.42, 0.24, 0.17]] : [[0.5, -0.45, 0.17], [0.05, -0.6, 0.2], [-0.45, -0.45, 0.19], [0.3, 0, 0.15], [-0.15, 0.05, 0.2], [-0.65, 0.05, 0.14]];
    for (const [a, b, r] of list) dot(c, p.pattern, cx + a * rx, cy + b * ry, r * ry * 1.15, r * ry);
  } else if (art.pattern === 'stripes') {
    c.strokeStyle = p.pattern; c.lineWidth = ry * (art.metallic ? 0.1 : 0.17); c.lineCap = 'round';
    for (const k of [0.3, 0.72, 1.12]) { c.beginPath(); c.moveTo(cx + rx * 0.95, top + ry * (k + 0.3)); c.bezierCurveTo(cx + rx * 0.4, top + ry * k * 0.82, cx - rx * 0.4, top + ry * k * 0.85, cx - rx * 0.92, base - ry * (0.42 - k * 0.2)); c.stroke(); }
  } else if (art.pattern === 'speckle') {
    for (let i = 0; i < 26; i++) { const a = (i * 0.618) % 1, b = (i * 0.414 + 0.13) % 1, r = 1.1 + ((i * 7) % 5) * 0.38; dot(c, alpha(p.pattern, 0.85), cx - rx * 0.9 + a * rx * 1.8, top + ry * 0.2 + b * ry * 1.3, r * 1.25, r); }
  } else if (art.pattern === 'glowtail') {
    const g = c.createRadialGradient(cx - rx, base, 0, cx - rx, base, rx * 0.95);
    g.addColorStop(0, alpha('#F8FFB0', 0.9 + Math.sin(o.t * 3) * 0.1)); g.addColorStop(0.5, alpha(p.pattern, 0.6)); g.addColorStop(1, alpha(p.pattern, 0));
    c.fillStyle = g; c.fillRect(cx - rx * 2, top, rx * 3, ry * 3);
  }
}

// ---- Mantises -------------------------------------------------------------------------------------
function mantis(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1, sway = Math.sin(o.t * 1.6) * 2, atk = sinPi(o.attack), lean = atk * 8 - o.windup * 4, flower = !!art.crest && p.pattern !== p.accent;
  const ax = -22 * L, ay = -27, tx = 7 + lean, ty = -34 + o.guard * 6, w = 3.1, ph = o.walk;
  const far = p.sil ? p.leg : shade(p.leg, -0.22);
  walk(c, p, far, w, tx - 4, ty + 7, 17, ph + Math.PI, o, 1.5, 8); walk(c, p, far, w, ax + 12, ay + 6, -14, ph, o, 1.5, 8);
  if (art.leafy) for (let i = 0; i < 4; i++) { const X = ax - 25 * L + i * 10 * L; solid(c, p, shade(p.accent, flower ? 0.25 : -0.05), ay + 8, ay + 24, () => { c.beginPath(); c.moveTo(X, ay + 8); c.quadraticCurveTo(X - 1, ay + 25, X + 9, ay + 23); c.quadraticCurveTo(X + 13, ay + 15, X + 10, ay + 8); c.closePath(); }, undefined, { w: 1.4 }); }
  solid(c, p, p.body, ay - 10, ay + 16, () => { c.beginPath(); c.moveTo(tx + 1, ty + 2); c.bezierCurveTo(ax + 14, ay - 14, ax - 18 * L, ay - 12, ax - 36 * L, ay + 6); c.bezierCurveTo(ax - 22 * L, ay + 19, ax + 10, ay + 19, tx + 1, ty + 13); c.closePath(); }, () => {
    c.strokeStyle = alpha(shade(p.body, -0.35), 0.6); c.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(ax - 34 * L + i * 9 * L, ay + 3, 14, -0.6, 1.1); c.stroke(); }
    drawPattern(c, look, { x: ax - 6, y: ay, w: 60 * L, h: 24 }, o.t);
  });
  solid(c, p, p.shell, ay - 14, ay + 8, () => { c.beginPath(); c.moveTo(tx - 1, ty + 1); c.bezierCurveTo(ax + 12, ay - 18, ax - 20 * L, ay - 13, ax - 42 * L, ay + 5); c.bezierCurveTo(ax - 18 * L, ay + 8, ax + 6, ay + 6, tx - 1, ty + 1); c.closePath(); }, () => {
    c.strokeStyle = alpha(shade(p.shell, 0.45), 0.8); c.lineWidth = 1.1; c.beginPath();
    for (const k of [-6, -1, 4]) { c.moveTo(tx, ty); c.quadraticCurveTo(ax, ay + k - 4, ax - 40 * L, ay + 4); } c.stroke();
    if (flower) { dot(c, '#F6E8A8', ax - 4, ay - 4, 8, 5.5); dot(c, '#3A2A4A', ax - 4, ay - 4, 5, 3.4); dot(c, '#FF8A5A', ax - 4, ay - 4, 2.4, 1.7); }
  }, { w: 2 });
  const nx = tx + 15 + lean * 0.5, ny = ty - 25 + sway * 0.4 + o.guard * 8;
  solid(c, p, p.shell, ny, ty + 10, () => { c.beginPath(); c.moveTo(tx - 9, ty + 6); c.bezierCurveTo(tx - 3, ty - 12, nx - 9, ny + 8, nx - 5, ny - 2); c.lineTo(nx + 5, ny + 1); c.bezierCurveTo(nx + 4, ny + 12, tx + 11, ty - 2, tx + 5, ty + 14); c.closePath(); }, () => { c.strokeStyle = alpha(shade(p.shell, 0.45), 0.6); c.lineWidth = 2; c.beginPath(); c.moveTo(tx - 1, ty + 6); c.quadraticCurveTo(tx + 5, ty - 10, nx, ny); c.stroke(); });
  walk(c, p, p.leg, w, tx - 2, ty + 9, 21, ph, o, 1.5, 8); walk(c, p, p.leg, w, ax + 15, ay + 8, -18, ph + Math.PI, o, 1.5, 8);
  if (art.petals) { blob(c, p, '#FFC6DE', tx + 9, ty + 13, 10, 6, -0.3); blob(c, p, '#FFC6DE', ax + 8, ay + 14, 10, 6, 0.4); }

  const reach = o.attack > 0 ? Math.sin(Math.min(1, o.attack * 1.3) * Math.PI) : 0, sx = nx - 3, sy = ny + 9;
  const claw = (side: number) => {
    const C = side || p.sil ? p.leg : shade(p.leg, -0.2), r = reach * (o.heavy ? 1.15 : 1) * (side ? 1 : 0.85);
    const a1 = 0.42 - r * 0.6 - o.windup * 0.9 - (o.guard > 0.3 ? 0.2 : 0) + side * 0.08, a2 = a1 + 2.75 - r * 2.55 - o.windup * 0.3;
    c.save(); c.translate(sx + Math.cos(a1) * 21, sy + Math.sin(a1) * 21); c.rotate(a2);
    solid(c, p, shade(C, p.sil ? 0 : 0.08), -4, 4, () => { c.beginPath(); c.moveTo(-1, -2.8); c.quadraticCurveTo(10, -3.6, 20, 1.5); c.quadraticCurveTo(9, 3.8, -1, 2.8); c.closePath(); }, undefined, { w: 1.7 }); c.restore();
    c.save(); c.translate(sx, sy); c.rotate(a1); // strong upper arm with its comb
    if (!p.sil) { c.fillStyle = shade(C, 0.45); c.strokeStyle = ln(C); c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(6 + i * 4, -3); c.lineTo(9 + i * 4, -8.5); c.lineTo(10 + i * 4, -3); c.closePath(); c.fill(); c.stroke(); } }
    solid(c, p, C, -5, 5, () => { c.beginPath(); c.moveTo(-2, -3); c.quadraticCurveTo(9, -8, 22, -2.5); c.lineTo(22, 2.5); c.quadraticCurveTo(9, 7, -2, 3.4); c.closePath(); }, () => { if (art.petals) dot(c, side ? '#FF9CC6' : '#F08DB8', 10, 2, 9, 5); if (flower) { dot(c, '#FFFFFF', 10, 0, 5, 3); dot(c, p.pattern, 10, 0, 3, 2); } }, { w: 1.8 });
    c.restore();
  };
  claw(0);
  const hx = nx + 4, hy = ny - 7, tilt = -0.12 + sway * 0.02 + atk * 0.1, ac = p.sil ? p.leg : shade(p.leg, -0.1), E = p.eye;
  c.save(); c.translate(hx, hy); c.rotate(tilt);
  if (art.crest) solid(c, p, p.sil ? p.body : shade(flower ? p.shell : p.accent, 0.05), -34, -8, () => { c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-10, -26, 2, -36); c.quadraticCurveTo(1, -22, 6, -9); c.closePath(); }, undefined, { w: 1.8 });
  line(c, p, ac, 1.6, [[6, -10], [16, -19], [27, -22 + sway]]); line(c, p, ac, 1.6, [[1, -10], [6, -23], [17, -31 + sway]]);
  eye(c, p, o, 12, -7, 5.4, E, shade(E, -0.18));
  solid(c, p, p.body, -13, 14, () => { c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(0, -16, 13, -8); c.quadraticCurveTo(13, 4, 5, 13); c.quadraticCurveTo(1, 16, -3, 12); c.quadraticCurveTo(-11, 3, -12, -8); c.closePath(); });
  eye(c, p, o, -2, -6, 8, E, E);
  mouth(c, p, o, 4.5, 6, 2.9);
  c.restore();
  claw(1);
  return { head: { x: hx + 1, y: hy - 11, s: 0.85, ang: tilt }, neck: { x: nx - 1, y: ny + 9, s: 0.75 }, back: { x: ax - 4, y: ay - 10, w: 44 * L, h: 14, ang: 0.14 }, top: hy - (art.crest ? 36 : 22), front: sx + 34 };
}

// ---- Dragonflies and damselflies --------------------------------------------------------------------
function odonata(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1, slim = !!art.slim, atk = sinPi(o.attack), tx = 6 + atk * 14, ty = -37 + Math.sin(o.t * 3) * 1.5;
  const flap = Math.sin(o.t * (o.moving > 0.2 ? 46 : 34)) * (o.guard > 0.5 ? 0.15 : 0.5);
  const wl = (slim ? 40 : 47) * Math.min(1.25, L), ww = slim ? 7.5 : 10.5, tip = p.pattern === '#FFFFFF' ? '#3A5ADF' : p.pattern === '#F2D04A' ? '#F2D04A' : '#3A3550';
  wing(c, p, tx - 2, ty - 7, wl, ww, -2.45 + flap * 0.8, tip, true); wing(c, p, tx - 7, ty - 6, wl * 0.95, ww * 1.1, -2.82 + flap * 0.7, tip, true);
  const n = 8, tl = (slim ? 58 : 54) * L, tw = slim ? 3.8 : 5.8, curl = atk * 0.25 + o.windup * 0.2, band = art.pattern === 'bands';
  const pts: P2[] = [[tx - 7, ty + 2]]; let a = Math.PI + 0.05;
  for (let i = 0; i < n; i++) { a += curl * 0.06 + Math.sin(o.t * 2 + i * 0.4) * 0.012; const q = pts[i]; pts.push([q[0] + (Math.cos(a) * tl) / n, q[1] - (Math.sin(a) * tl) / n]); }
  for (let i = n - 1; i >= 0; i--) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], W = tw * (i === 0 ? 1.15 : i === n - 1 ? 1.12 : 0.95 - Math.abs(i - 3.5) * 0.02);
    const C = p.sil || !band || i % 2 === 0 ? p.body : p.pattern === '#FFFFFF' ? shade(p.body, 0.35) : mix(p.accent, p.body, 0.25);
    c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate(Math.atan2(y1 - y0, x1 - x0) + Math.PI);
    solid(c, p, C, -W, W, () => ell(c, 0, 0, (tl / n) * 0.64, W), () => { if (art.pattern === 'stripes') dot(c, p.pattern, 0, -W * 0.5, (tl / n) * 0.5, W * 0.42); }, { w: 1.8 });
    c.restore();
  }
  if (!p.sil) drawPattern(c, look, { x: tx - tl * 0.4, y: ty, w: tl * 0.8, h: tw * 2 }, o.t, true);
  for (let i = 0; i < 3; i++) { const h: P2 = [tx + 5 - i * 5, ty + 7]; limb(c, p, i === 1 && !p.sil ? shade(p.leg, 0.2) : p.leg, 2, h, [h[0] + 5 + atk * 3, h[1] + 8], [h[0] + 10 + atk * 7, h[1] + 13 - atk * 6 + Math.sin(o.t * 4 + i)]); }
  const R = slim ? 10.5 : 14;
  solid(c, p, p.shell, ty - R, ty + R, () => ell(c, tx, ty, R * 1.08, R * 0.88, -0.28), () => { c.strokeStyle = alpha(p.accent === '#FFFFFF' ? '#FFFFFF' : shade(p.shell, -0.5), 0.7); c.lineWidth = slim ? 2 : 2.8; for (const k of [-0.35, 0.25]) { c.beginPath(); c.moveTo(tx + R * (k - 0.2), ty - R); c.lineTo(tx + R * (k + 0.25), ty + R); c.stroke(); } });
  const hx = tx + R * 1.02 + (slim ? 5 : 6), hy = ty - 2, er = slim ? 7 : 9.6, E = p.eye;
  eye(c, p, o, hx + er * 0.72, hy - er * 0.5, er * 0.74, E, shade(E, -0.2));
  blob(c, p, p.sil ? p.body : mix(p.body, p.shell, 0.4), hx + 1.5, hy + er * 0.4, er * 0.95, er * 0.95);
  eye(c, p, o, hx - 1, hy - er * 0.3, er, E, E);
  mouth(c, p, o, hx + er * 0.55, hy + er * 0.9, 2.8, false);
  wing(c, p, tx - 4, ty - 7, wl * 0.95, ww * 1.1, -1.5 - flap * 0.9, tip); wing(c, p, tx, ty - 9, wl, ww, -1.02 - flap, tip);
  return { head: { x: hx, y: hy - er * 1.1, s: 0.72, ang: 0 }, neck: { x: hx - 7, y: hy + 8, s: 0.65 }, back: { x: tx - 2, y: ty - 10, w: 20, h: 8, ang: 0 }, top: ty - 22, front: hx + 12 };
}

// ---- Bees and wasps -----------------------------------------------------------------------------------
function bee(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1, slim = !!art.slim, round = art.shape === 'round', atk = sinPi(o.attack);
  const cx = -2 + atk * 10, cy = -35 + Math.sin(o.t * 4) * 1.5 + o.guard * 4, flap = Math.sin(o.t * 60) * 0.5, sting = atk * 0.7 + o.windup * 0.3;
  const rx = (slim ? 25 : round ? 25 : 24) * L, ry = slim ? 12.5 : round ? 20 : 17, ax = cx - rx * 0.86, ay = cy + 5 + sting * 6, wl = slim ? 37 : 31;
  wing(c, p, cx + 1, cy - 11, wl, 11, -1.35 + flap, undefined, true);
  const legs = (k: number, col: string) => { for (let i = 0; i < 3; i++) { const h: P2 = [cx + 7 - i * 7 + k, cy + 9]; limb(c, p, col, slim ? 2.2 : 2.9, h, [h[0] + 3 - i * 2, h[1] + 8], [h[0] + 5 - i * 5, h[1] + 16 + Math.sin(o.t * 4 + i) * 1.2 - o.air * 3], i === 2 ? -1 : 1); } };
  legs(-2, p.sil ? p.leg : shade(p.leg, -0.22));
  c.save(); c.translate(ax + rx * 0.7, ay - 2); c.rotate(-sting * 0.55 + 0.12); c.translate(-ax - rx * 0.7, 2 - ay);
  horn(c, p, p.sil ? p.body : '#4A3A44', ax - rx + 4, ay + 3, ax - rx - 4, ay + 4, ax - rx - 9, ay + 2, 2.6);
  const ab = () => {
    if (slim) { c.beginPath(); c.moveTo(ax + rx * 0.95, ay - 2); c.bezierCurveTo(ax + rx * 0.55, ay - ry * 1.45, ax - rx * 0.6, ay - ry * 1.15, ax - rx, ay + 3); c.bezierCurveTo(ax - rx * 0.5, ay + ry * 1.25, ax + rx * 0.5, ay + ry * 1.15, ax + rx * 0.95, ay - 2); c.closePath(); }
    else if (art.fuzz) fluff(c, ax, ay, rx, ry, 22, 1.5, 0.08);
    else ell(c, ax, ay, rx, ry);
  };
  solid(c, p, p.body, ay - ry, ay + ry, ab, () => {
    const tail = art.pattern === 'tail'; c.fillStyle = p.shell;
    if (p.body !== p.shell) for (let i = 0; i < (tail ? 2 : 3); i++) {
      const X = ax + rx * (0.52 - i * 0.55);
      c.beginPath(); c.moveTo(X - rx * 0.12, ay - ry * 1.3); c.quadraticCurveTo(X - rx * 0.3, ay, X - rx * 0.12, ay + ry * 1.3); c.lineTo(X + rx * 0.14, ay + ry * 1.3); c.quadraticCurveTo(X - rx * 0.04, ay, X + rx * 0.14, ay - ry * 1.3); c.closePath(); c.fill();
      if (slim) { c.beginPath(); c.moveTo(X - rx * 0.12, ay - ry * 0.35); c.lineTo(X - rx * 0.4, ay - ry * 0.1); c.lineTo(X - rx * 0.14, ay + ry * 0.15); c.fill(); }
    }
    if (tail) { fluff(c, ax - rx * 0.95, ay + 2, rx * 0.5, ry * 1.2, 14, 1.4); c.fillStyle = p.pattern; c.fill(); }
    drawPattern(c, look, { x: ax, y: ay, w: rx * 2, h: ry * 2 }, o.t);
    if (art.metallic) { c.fillStyle = 'rgba(160,220,255,0.25)'; c.fillRect(ax - rx, ay - ry, rx * 2, ry * 0.8); }
  });
  shine(c, p, ax - rx * 0.05, ay - ry * 0.58, rx * 0.22, ry * 0.1, -0.1, 0.5); c.restore();
  if (slim) blob(c, p, p.shell, cx - 10, cy + 3, 4.4, 3.6);
  const tr = slim ? 11 : round ? 15.5 : 14, tc = p.sil ? p.body : slim || round ? p.shell : mix(p.shell, '#C88A3A', art.metallic ? 0.1 : 0.5);
  solid(c, p, tc, cy - tr, cy + tr, () => (art.fuzz ? fluff(c, cx, cy, tr, tr * 0.96, 15, 1.8) : ell(c, cx, cy, tr, tr * 0.92)), () => {
    if (round && p.body !== p.shell) { fluff(c, cx + tr * 0.95, cy - 2, tr * 0.75, tr * 1.2, 12, 1.4); c.fillStyle = p.body; c.fill(); }
    if (slim) { dot(c, p.body, cx + 4, cy - 6, 6, 2.8, 0.3); dot(c, p.body, cx - 6, cy + 2, 3, 2.4); }
  });
  const hr = slim ? 10.5 : 11.5, hx = cx + tr + hr * 0.5, hy = cy + 1, sw = Math.sin(o.t * 3) * 1.5, fc = p.sil ? p.body : slim ? p.body : mix(p.shell, p.body === p.shell ? '#6A6474' : '#8A5A2E', 0.4);
  const ant = p.sil ? p.body : '#3A2E38', ec = slim && !p.sil ? shade(mix(p.eye, '#8A3A2A', 0.5), 0.08) : undefined;
  line(c, p, ant, 1.8, [[hx + 6, hy - hr * 0.8], [hx + 11, hy - hr - 8], [hx + 19, hy - hr - 8 + sw]]);
  eye(c, p, o, hx + hr * 0.66, hy - hr * 0.3, hr * 0.46, '#8A5A2E', ec && shade(ec, -0.15));
  solid(c, p, fc, hy - hr, hy + hr, () => ell(c, hx, hy, hr * (slim ? 0.94 : 1), hr), () => { if (slim) { c.fillStyle = p.shell; c.beginPath(); c.moveTo(hx - hr, hy - hr); c.lineTo(hx + hr, hy - hr); c.quadraticCurveTo(hx, hy - hr * 0.4, hx - hr, hy - hr * 0.2); c.fill(); } });
  line(c, p, ant, 1.8, [[hx + 1, hy - hr * 0.9], [hx + 4, hy - hr - 10], [hx + 12, hy - hr - 13 + sw]]);
  eye(c, p, o, hx + hr * 0.12, hy - hr * 0.14, hr * 0.55, '#8A5A2E', ec);
  mouth(c, p, o, hx + hr * 0.42, hy + hr * 0.55, 3.1, true, !p.sil && lum(fc) < 0.3 ? PALE : INK);
  legs(1, p.leg);
  if (art.fuzz && !round && art.pattern === 'bands') blob(c, p, '#FFB82E', cx - 8, cy + 19, 5, 4);
  wing(c, p, cx - 5, cy - 10, wl * 0.74, 9, -2.6 - flap * 0.6); wing(c, p, cx - 1, cy - 12, wl, 11.5, -1.95 - flap * 0.8);
  return { head: { x: hx, y: hy - hr * 0.95, s: 0.88, ang: 0 }, neck: { x: hx - 7, y: hy + hr * 0.8, s: 0.8 }, back: { x: cx - 4, y: cy - tr, w: 24, h: 10, ang: 0 }, top: cy - tr - 18, front: hx + 13 };
}

// ---- Ants -----------------------------------------------------------------------------------------------
function ant(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const slim = !!art.slim, atk = sinPi(o.attack), lunge = atk * 9 - o.windup * 4, bob = Math.sin(o.t * 2.5) * 0.8, G = o.guard * 5, ph = o.walk, bull = art.accent === '#F2C230';
  const gx = -28, gy = -27 + bob + G, tx = 1 + lunge * 0.4, ty = -28 + bob + G, hx = 25 + lunge, hy = -33 + bob + G + atk * 2, w = 3.1, far = p.sil ? p.leg : shade(p.leg, -0.22);
  walk(c, p, far, w, tx + 5, ty + 5, 17, ph + Math.PI, o, 1.3); walk(c, p, far, w, tx + 1, ty + 5, 2, ph, o, 1.3); walk(c, p, far, w, tx - 4, ty + 5, -17, ph + Math.PI, o, 1.3);
  const rx = slim ? 17 : 19, ry = slim ? 12.5 : 15, gc = p.sil ? p.body : art.bigJaw && p.shell !== p.body ? p.shell : p.body;
  solid(c, p, gc, gy - ry, gy + ry, () => { c.beginPath(); c.moveTo(gx + rx, gy - 1); c.bezierCurveTo(gx + rx * 0.7, gy - ry * 1.45, gx - rx * 0.8, gy - ry * 1.3, gx - rx - 4, gy + ry * 0.4); c.bezierCurveTo(gx - rx * 0.4, gy + ry * 1.3, gx + rx * 0.9, gy + ry * 0.95, gx + rx, gy - 1); c.closePath(); }, () => {
    c.strokeStyle = alpha(shade(gc, 0.4), 0.45); c.lineWidth = 2.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(gx + rx * (1.1 - i * 0.55), gy, ry * 1.35, 2.2, 4.1); c.stroke(); }
    drawPattern(c, look, { x: gx, y: gy, w: rx * 2, h: ry * 2 }, o.t);
  });
  shine(c, p, gx + 1, gy - ry * 0.6, rx * 0.25, ry * 0.12, -0.15, 0.55);
  blob(c, p, shade(p.body, 0.05), gx + rx + 3, gy - 1, 4.4, 5.4);
  solid(c, p, p.body, ty - 11, ty + 9, () => { c.beginPath(); c.moveTo(gx + rx + 4, gy); c.bezierCurveTo(gx + rx + 8, ty - 12, tx + 2, ty - 8, tx + 5, ty - 8); c.bezierCurveTo(tx + 12, ty - 14, hx - 8, hy - 2, hx - 6, hy + 4); c.bezierCurveTo(tx + 10, ty + 11, gx + rx + 9, gy + 10, gx + rx + 4, gy); c.closePath(); });
  if (art.spiky) for (const k of [-4, 4]) horn(c, p, shade(p.body, 0.1), tx + k, ty - 8, tx + k - 1, ty - 13, tx + k - 4, ty - 17, 2.2);
  if (art.accent.startsWith('#6F') && !p.sil && o.guard < 0.5) { // a proud, over-sized leaf
    c.save(); c.translate(hx - 1, hy - 9); c.rotate(-0.15 + Math.sin(o.t * 2) * 0.05);
    solid(c, p, p.accent, -34, 4, () => { c.beginPath(); c.moveTo(2, 2); c.bezierCurveTo(8, -22, -16, -38, -44, -30); c.bezierCurveTo(-36, -24, -38, -19, -31, -15); c.bezierCurveTo(-24, -4, -8, 2, 2, 2); c.closePath(); }, () => { c.strokeStyle = shade(p.accent, 0.45); c.lineWidth = 1.6; c.beginPath(); c.moveTo(2, 2); c.quadraticCurveTo(-12, -18, -42, -29); for (let i = 0; i < 4; i++) { c.moveTo(-6 - i * 8, -12 - i * 4.5); c.lineTo(-8 - i * 8, -24 - i * 3); c.moveTo(-6 - i * 8, -12 - i * 4.5); c.lineTo(-16 - i * 7, -8 - i * 3.5); } c.stroke(); }); c.restore();
  }
  const hr = art.bigJaw ? 14 : 12.5, sw = Math.sin(o.t * 3.2) * 2, open = 0.15 + atk * 0.55 + o.windup * 0.3 + Math.sin(o.t * 3) * 0.03, jl = bull ? 22 : art.bigJaw ? 15 : 11, jc = bull ? '#F2C230' : shade(p.leg, 0.15);
  const jaw = (s: number) => { c.save(); c.translate(hx + hr * 0.7, hy + 6); c.rotate(s * open + 0.2); horn(c, p, p.sil ? p.body : shade(jc, s < 0 ? -0.28 : 0), 0, 0, jl * 0.7, s * -5, jl, s * 4 + 1, 3.6); c.restore(); };
  line(c, p, p.leg, 2, [[hx + 6, hy - hr * 0.75], [hx + 8, hy - hr - 9], [hx + 22, hy - hr - 9 + sw]]); jaw(-1);
  const ic = p.sil ? p.body : shade(mix(p.accent, '#8A4A1E', 0.4), -0.05);
  eye(c, p, o, hx + hr * 0.66, hy - hr * 0.35, hr * 0.42, ic);
  solid(c, p, p.body, hy - hr, hy + hr, () => { c.beginPath(); c.moveTo(hx - hr * 0.9, hy - hr * 0.5); c.bezierCurveTo(hx - hr * 0.5, hy - hr * 1.25, hx + hr * 0.6, hy - hr * 1.1, hx + hr, hy - hr * 0.1); c.bezierCurveTo(hx + hr * 1.05, hy + hr * 0.8, hx + hr * 0.2, hy + hr * 1.02, hx - hr * 0.3, hy + hr * 0.8); c.bezierCurveTo(hx - hr * 1.1, hy + hr * 0.6, hx - hr * 1.15, hy, hx - hr * 0.9, hy - hr * 0.5); c.closePath(); });
  line(c, p, p.leg, 2, [[hx + 1, hy - hr * 0.9], [hx - 1, hy - hr - 12], [hx + 14, hy - hr - 16 + sw]]);
  eye(c, p, o, hx + hr * 0.12, hy - hr * 0.18, hr * 0.53, ic);
  mouth(c, p, o, hx + hr * 0.36, hy + hr * 0.56, 3.1, true, !p.sil && lum(p.body) < 0.28 ? PALE : INK); jaw(1);
  walk(c, p, p.leg, w, tx + 6, ty + 7, 20, ph, o, 1.35); walk(c, p, p.leg, w, tx + 2, ty + 7, 4, ph + Math.PI, o, 1.35); walk(c, p, p.leg, w, tx - 3, ty + 7, -19, ph, o, 1.35);
  return { head: { x: hx, y: hy - hr * 0.85, s: 0.95, ang: 0 }, neck: { x: hx - 10, y: hy + 9, s: 0.78 }, back: { x: gx + 2, y: gy - ry, w: 30, h: 12, ang: -0.15 }, top: hy - 30, front: hx + 24 };
}

// ---- Grasshoppers, crickets, katydids, weta ---------------------------------------------------------------
function hopper(c: Ctx, art: ArtSpec, o: Pose, p: Pal, look?: Look): Anchors {
  const L = art.length ?? 1, weta = !!art.spiky, atk = sinPi(o.attack), air = o.air;
  const cx = -8 + atk * 10 - o.windup * 3, cy = -26 + Math.sin(o.t * 2) * 0.8 + o.guard * 4 - air * 2, bx = 35 * L, by = weta ? 15 : 12.5, ph = o.walk, far = p.sil ? p.leg : shade(p.leg, -0.22);
  const kick = (hx: number, hy: number, col: string) => {
    const e = Math.max(atk * (o.heavy ? 1 : 0.7), air * 0.85), a1 = -2.55 + e * 0.75, l = 32 * L, kx = hx + Math.cos(a1) * l, ky = hy + Math.sin(a1) * l, a2 = 1.32 - e * 1.3;
    const fx = kx + Math.cos(a2) * l * 1.15, fy = e > 0.1 ? Math.min(0, ky + Math.sin(a2) * l * 1.2) : 0;
    limb(c, p, col, 3, [kx, ky], [kx + (fx - kx) * 0.5, ky + (fy - ky) * 0.5], [fx, fy]);
    if (weta) for (let i = 1; i < 6; i++) { const X = kx + ((fx - kx) * i) / 6, Y = ky + ((fy - ky) * i) / 6; horn(c, p, shade(col, 0.2), X - 1, Y, X - 4, Y - 1, X - 7, Y - 3, 1.5); }
    c.save(); c.translate(hx, hy); c.rotate(a1);
    solid(c, p, col, -9, 9, () => { c.beginPath(); c.moveTo(-3, -6); c.bezierCurveTo(l * 0.3, -12, l * 0.6, -6, l + 2, -3); c.quadraticCurveTo(l + 5, 0, l + 2, 3.4); c.bezierCurveTo(l * 0.6, 6, l * 0.3, 12, -3, 7); c.closePath(); }, () => { c.strokeStyle = alpha(shade(col, -0.4), 0.55); c.lineWidth = 1.5; for (let i = 1; i < 6; i++) { const X = l * i * 0.15; c.beginPath(); c.moveTo(X, -8); c.lineTo(X + 5, 0); c.lineTo(X, 8); c.stroke(); } }); c.restore();
  };
  kick(cx - bx * 0.05, cy + 3, far);
  walk(c, p, far, 2.9, cx + bx * 0.5, cy + 7, 12, ph + Math.PI, o, 1.1); walk(c, p, far, 2.9, cx + bx * 0.28, cy + 8, 1, ph, o, 1.1);
  solid(c, p, p.body, cy - by, cy + by + 2, () => { c.beginPath(); c.moveTo(cx + bx * 0.7, cy - by * 0.6); c.bezierCurveTo(cx + bx * 0.1, cy - by * 1.2, cx - bx * 0.7, cy - by, cx - bx * 1.1, cy + 2); c.bezierCurveTo(cx - bx * 0.7, cy + by * 1.25, cx + bx * 0.2, cy + by * 1.35, cx + bx * 0.7, cy + by * 0.8); c.closePath(); }, () => {
    c.strokeStyle = alpha(shade(p.body, -0.4), 0.6); c.lineWidth = weta ? 2.2 : 1.5;
    for (let i = 0; i < 7; i++) { const X = cx - bx * 0.95 + i * bx * 0.22; if (weta) { c.fillStyle = i % 2 ? shade(p.shell, -0.05) : shade(p.accent, -0.12); c.fillRect(X, cy - by * 1.4, bx * 0.2, by * 1.15); } c.beginPath(); c.moveTo(X, cy - by * 1.2); c.quadraticCurveTo(X + 6, cy, X, cy + by * 1.4); c.stroke(); }
    dot(c, alpha(shade(p.accent, 0.3), 0.35), cx, cy + by * 1.1, bx, by * 0.5);
    drawPattern(c, look, { x: cx - bx * 0.2, y: cy, w: bx * 1.7, h: by * 2 }, o.t);
  });
  if (weta) for (const k of [0, 1]) horn(c, p, shade(p.body, -0.1), cx - bx * 0.98, cy + 3 + k * 2, cx - bx * 1.12, cy + 1, cx - bx * 1.28, cy - 5 + k * 7, 2);
  else {
    const wc = p.sil ? p.body : art.leafy ? '#62C84E' : shade(p.shell, 0.04), k = art.leafy ? 1.55 : 0.85;
    c.save(); c.translate(cx + bx * 0.45, cy - by * 0.55); c.rotate(0.1 - air * 0.45);
    solid(c, p, wc, -by * k, by * 0.6, () => { c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-bx * 0.2, -by * k, -bx * 0.95, -by * k * 0.8, -bx * 1.55, by * 0.55); c.bezierCurveTo(-bx * 0.9, by * 0.95, -bx * 0.35, by * 0.8, 0, 4); c.closePath(); }, () => { c.strokeStyle = alpha(shade(wc, art.leafy ? 0.45 : -0.35), 0.75); c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(-bx * 0.7, -by * 0.15, -bx * 1.5, by * 0.5); for (let i = 1; i < 7; i++) { const X = -bx * 0.2 * i; c.moveTo(X, 0); c.lineTo(X - 8, -by * 1.4); c.moveTo(X, 1); c.lineTo(X - 8, by); } c.stroke(); }, { w: 2 }); c.restore();
  }
  const sx = cx + bx * 0.62, sy = cy - 1, hx = sx + 18, hy = sy - 2, hr = 13, sw = Math.sin(o.t * 2.4) * 3, ac = p.sil ? p.leg : shade(p.leg, -0.05), ic = p.sil ? p.body : '#B8702A';
  const feeler = (d: number) => line(c, p, ac, art.longAntennae ? 1.5 : 2, art.longAntennae ? [[hx + 2 + d, hy - 12], [hx + 9 + d, hy - 28], [hx + 1 + d, hy - 45 + sw], [hx - 22 + d, hy - 56 + sw], [hx - 46 + d, hy - 53 + sw]] : [[hx + 2 + d, hy - 12], [hx + 8 + d, hy - 24], [hx + 15 + d, hy - 33 + sw]]);
  feeler(7);
  solid(c, p, p.shell, sy - by, sy + by, () => { c.beginPath(); c.moveTo(sx - 14, sy - by * 0.95); c.quadraticCurveTo(sx, sy - by * 1.4, sx + 14, sy - by * 0.85); c.quadraticCurveTo(sx + 12, sy, sx + 11, sy + by); c.quadraticCurveTo(sx, sy + by * 1.25, sx - 13, sy + by * 0.75); c.quadraticCurveTo(sx - 8, sy, sx - 14, sy - by * 0.95); c.closePath(); }, () => { c.strokeStyle = alpha(p.accent, 0.9); c.lineWidth = 2.6; c.beginPath(); c.moveTo(sx - 14, sy - by * 0.35); c.quadraticCurveTo(sx, sy - by * 0.65, sx + 14, sy - by * 0.3); c.stroke(); });
  eye(c, p, o, hx + hr * 0.5, hy - hr * 0.55, hr * 0.42, ic);
  solid(c, p, p.sil ? p.body : shade(p.body, 0.08), hy - hr, hy + hr * 1.2, () => { c.beginPath(); c.moveTo(hx - 9, hy - hr * 0.8); c.bezierCurveTo(hx - 2, hy - hr * 1.3, hx + hr, hy - hr * 1.05, hx + hr, hy - 2); c.bezierCurveTo(hx + hr * 1.05, hy + hr, hx + 6, hy + hr * 1.3, hx, hy + hr * 1.15); c.bezierCurveTo(hx - 11, hy + hr, hx - 12, hy - 2, hx - 9, hy - hr * 0.8); c.closePath(); });
  feeler(0);
  eye(c, p, o, hx + 0.5, hy - hr * 0.28, hr * 0.53, ic);
  mouth(c, p, o, hx + 5, hy + hr * 0.6, 3.5, true, !p.sil && lum(p.body) < 0.28 ? PALE : INK);
  walk(c, p, p.leg, 3.2, sx + 5, sy + by * 0.7, 13, ph, o, 1.15); walk(c, p, p.leg, 3.2, sx - 6, sy + by * 0.8, 3, ph + Math.PI, o, 1.15);
  kick(cx, cy + 5, p.leg);
  return { head: { x: hx + 1, y: hy - hr * 0.9, s: 0.9, ang: 0.1 }, neck: { x: sx + 8, y: sy + by * 0.7, s: 0.8 }, back: { x: cx - 2, y: cy - by - 2, w: bx * 1.1, h: by, ang: 0.05 }, top: hy - 30, front: hx + 16 };
}

export function drawInsect(ctx: Ctx, art: ArtSpec, pose: Pose, look?: Look, opts: { silhouette?: string; noAccessories?: boolean } = {}): Anchors {
  const p = palette(art, look, opts.silhouette), own = art.figure ? FIGURES[art.figure]?.draw : undefined;
  ctx.save();
  const a = own ? own(ctx, pose, p, look) : { beetle, mantis, odonata, bee, ant, hopper }[art.plan](ctx, art, pose, p, look);
  if (!opts.silhouette && !opts.noAccessories && look) drawAccessories(ctx, art.plan, look, a, pose);
  ctx.restore();
  return a;
}

export function artHeight(art: ArtSpec): number {
  const fig = art.figure ? FIGURES[art.figure] : undefined;
  if (fig) return fig.height;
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
