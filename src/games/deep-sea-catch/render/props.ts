import { mulberry32 } from '../engine/rng';
import { rgba, shade } from './color';
import { TAU, oval, shape, shine, vgrad, type Draw } from './drawKit';
import type { Ctx } from './fishKit';

/** Treasure to find on a dive, plus the coral and rocks to steer around. About 1 unit wide. */

export const chest = (c: Ctx, t: number, open = 0.5 + 0.5 * Math.sin(t * 1.4)) => {
  const line = '#4A2810';
  
  const wood = (a: number, b: number) => vgrad(c, a, b, '#C98445', '#9A5A28');
  const y = -0.02 - open * 0.17;
  c.save();
  c.translate(0, y);
  shape(c, () => { c.moveTo(-0.36, 0.02); c.quadraticCurveTo(-0.38, -0.25, -0.2, -0.26); c.lineTo(0.2, -0.26); c.quadraticCurveTo(0.38, -0.25, 0.36, 0.02); c.closePath(); }, wood(-0.26, 0.02), line, 0.022);
  shape(c, () => { c.moveTo(-0.3, 0.0); c.lineTo(0.3, 0.0); c.lineTo(0.3, 0.02); c.lineTo(-0.3, 0.02); c.closePath(); }, '#6B3B18');
  for (const x of [-0.25, 0.25]) shape(c, () => c.rect(x - 0.035, -0.25, 0.07, 0.27), vgrad(c, -0.25, 0.02, '#FFE08A', '#D99A2B'), line, 0.013);
  c.restore();
  shape(c, () => c.rect(-0.33, y + 0.02, 0.66, 0.1 - y), '#3A1C08');
  const r = mulberry32(4);
  for (let i = 0; i < 22; i++) {
    const x = -0.28 + r() * 0.56;
    const yy = 0.04 - open * 0.13 * (1 - Math.abs(x) * 2.4) + r() * 0.09;
    const gem = i % 7 === 3;
    if (gem) shape(c, () => { c.moveTo(x, yy - 0.05); c.lineTo(x + 0.042, yy); c.lineTo(x, yy + 0.05); c.lineTo(x - 0.042, yy); c.closePath(); }, ['#FF5F8A', '#5CD6FF', '#7DE89A'][i % 3], '#fff', 0.008);
    else { oval(c, x, yy, 0.05, 0.034, '#FFD25A', '#B8780A', r() - 0.5, 0.011); oval(c, x, yy, 0.028, 0.017, '#FFE99A'); }
  }
  shape(c, () => c.roundRect(-0.37, 0.07, 0.74, 0.3, 0.03), wood(0.07, 0.37), line, 0.022);
  c.strokeStyle = rgba(line, 0.5);
  c.lineWidth = 0.011;
  for (const yy of [0.17, 0.27]) { c.beginPath(); c.moveTo(-0.35, yy); c.lineTo(0.35, yy); c.stroke(); }
  for (const x of [-0.25, 0.25]) shape(c, () => c.rect(x - 0.035, 0.07, 0.07, 0.3), vgrad(c, 0.07, 0.37, '#FFE08A', '#D99A2B'), line, 0.013);
  shape(c, () => c.roundRect(-0.06, 0.05, 0.12, 0.15, 0.03), vgrad(c, 0.05, 0.2, '#FFE99A', '#D99A2B'), line, 0.015);
  oval(c, 0, 0.11, 0.02, 0.02, line);
  shape(c, () => c.rect(-0.008, 0.11, 0.016, 0.05), line);
  for (let i = 0; i < 4; i++) { const a = Math.max(0, Math.sin(t * 3 + i * 1.7)); spark(c, -0.24 + i * 0.16, -0.06 - open * 0.1 - (i % 2) * 0.07, 0.05 * a); }
};
export const spark = (c: Ctx, x: number, y: number, r: number) => {
  if (r < 0.004) return;
  c.fillStyle = '#FFFBE0';
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const q = i % 2 ? r * 0.28 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.fill();
};
export const bottle: Draw = (c, t) => {
  c.rotate(-0.5 + Math.sin(t * 1.3) * 0.12);
  const path = () => { c.moveTo(-0.38, -0.1); c.quadraticCurveTo(-0.4, -0.15, -0.34, -0.15); c.lineTo(0.08, -0.15); c.quadraticCurveTo(0.18, -0.14, 0.22, -0.06); c.lineTo(0.36, -0.055); c.lineTo(0.36, 0.055); c.lineTo(0.22, 0.06); c.quadraticCurveTo(0.18, 0.14, 0.08, 0.15); c.lineTo(-0.34, 0.15); c.quadraticCurveTo(-0.4, 0.15, -0.38, 0.1); c.closePath(); };
  shape(c, path, vgrad(c, -0.15, 0.15, 'rgba(190,245,225,.75)', 'rgba(90,200,170,.55)', 'rgba(120,225,195,.75)'));
  shape(c, () => c.roundRect(-0.27, -0.085, 0.34, 0.17, 0.03), vgrad(c, -0.085, 0.085, '#FFF3D2', '#E9CF96', '#FFF0C4'), '#A67C3A', 0.013);
  shape(c, () => c.rect(-0.13, -0.09, 0.05, 0.18), '#E0475B', '#8F2233', 0.01);
  c.beginPath();
  path();
  c.strokeStyle = '#2C7A68';
  c.lineWidth = 0.021;
  c.stroke();
  shape(c, () => c.roundRect(0.33, -0.065, 0.1, 0.13, 0.02), vgrad(c, -0.06, 0.06, '#D9A066', '#A86B3C'), '#5A3514', 0.016);
  shine(c, -0.13, -0.115, 0.2, 0.013);
};
/** `o` is how far the shell is open, 0..1. */
export const clam = (c: Ctx, t: number, o = 0.55 + 0.45 * Math.sin(t * 1.3)) => {
  const line = '#7A3F78';
  const half = (flip: number, rot: number, cols: string[]) => {
    c.save();
    c.translate(0, 0.14);
    c.rotate(rot);
    const path = () => { c.moveTo(-0.07, 0); for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; const a0 = a - Math.PI / 12; if (i) c.quadraticCurveTo(Math.cos(a0) * 0.47, Math.sin(a0) * 0.37 * flip, Math.cos(a) * 0.4, Math.sin(a) * 0.31 * flip); else c.lineTo(-0.4, 0); } c.lineTo(0.07, 0); c.closePath(); };
    shape(c, path, vgrad(c, -0.36 * flip, 0, ...cols), line, 0.02);
    c.strokeStyle = rgba(line, 0.4);
    c.lineWidth = 0.013;
    for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 0.08, 0); c.lineTo(Math.cos(a) * 0.38, Math.sin(a) * 0.29 * flip); c.stroke(); }
    c.restore();
  };
  // the lid drops as it closes, and the pearl tucks inside
  c.save();
  c.translate(0, 0.14);
  c.scale(1, 0.32 + 0.68 * o);
  c.translate(0, -0.14);
  half(1, 0, ['#FFE3F2', '#F7A9D0']);
  c.restore();
  const show = Math.max(0, Math.min(1, (o - 0.15) / 0.35));
  c.save();
  c.translate(0, 0.14 * (1 - show));
  c.scale(Math.max(0.01, show), Math.max(0.01, show));
  oval(c, 0, 0.12, 0.35, 0.07 + o * 0.03, '#FF8FB8', line, 0, 0.014);
  const g = c.createRadialGradient(-0.04, -0.01, 0.01, 0, 0.03, 0.12);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.5, '#F4ECFF');
  g.addColorStop(1, '#B9A8E0');
  for (const [rr, a] of [[0.27, 0.14], [0.19, 0.22]] as const) oval(c, 0, 0.03, rr, rr, rgba('#FFFFFF', a * o));
  oval(c, 0, 0.03, 0.112, 0.112, g, '#8E7CC0', 0, 0.013);
  c.restore();
  half(-0.62, 0, ['#D87FB4', '#F7A9D0']);
  spark(c, 0.07, -0.04, 0.06 * show * Math.max(0, Math.sin(t * 3)));
};
export const mapPiece: Draw = (c, t) => {
  c.rotate(-0.08 + Math.sin(t) * 0.03);
  shape(c, () => { c.moveTo(-0.38, -0.24); c.lineTo(-0.13, -0.28); c.lineTo(0.13, -0.23); c.lineTo(0.38, -0.27); c.lineTo(0.37, 0.24); c.lineTo(0.12, 0.28); c.lineTo(-0.12, 0.23); c.lineTo(-0.38, 0.27); c.closePath(); }, vgrad(c, -0.28, 0.28, '#FFF0C9', '#EBCB8B'), '#8A5F26', 0.018);
  shape(c, () => { c.moveTo(-0.13, -0.28); c.lineTo(0.13, -0.23); c.lineTo(0.12, 0.28); c.lineTo(-0.12, 0.23); c.closePath(); }, 'rgba(140,90,30,.12)');
  shape(c, () => { c.moveTo(-0.32, 0.1); c.bezierCurveTo(-0.3, -0.08, -0.12, 0.0, -0.1, 0.1); c.bezierCurveTo(-0.1, 0.2, -0.3, 0.22, -0.32, 0.1); c.closePath(); }, '#8CC77A', '#4E7F3C', 0.011);
  c.setLineDash([0.035, 0.028]);
  c.strokeStyle = '#C4382E';
  c.lineWidth = 0.02;
  c.beginPath();
  c.moveTo(-0.2, 0.08);
  c.bezierCurveTo(-0.1, -0.22, 0.02, -0.15, 0.04, 0.0);
  c.bezierCurveTo(0.06, 0.14, 0.2, 0.1, 0.24, -0.08);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 0.034;
  c.beginPath();
  c.moveTo(0.2, -0.16); c.lineTo(0.3, -0.06); c.moveTo(0.3, -0.16); c.lineTo(0.2, -0.06);
  c.stroke();
};

/** Smooth closed blob through the midpoints of `pts`. */
const blob = (c: Ctx, pts: number[][]) => {
  pts.forEach(([x, y], i) => {
    const n = pts[(i + 1) % pts.length];
    if (i) c.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2);
    else c.moveTo((x + n[0]) / 2, (y + n[1]) / 2);
  });
  const [x, y] = pts[0];
  c.quadraticCurveTo(x, y, (x + pts[1][0]) / 2, (y + pts[1][1]) / 2);
  c.closePath();
};

/** A reef rock with corals growing out of its top: fills the same round bump area as the rock. */
export const coralGarden: Draw = (c, t) => {
  const line = '#2E3D52';
  // back of the rock, so the corals have something to stand in
  shape(c, () => blob(c, [[-0.38, 0.0], [-0.1, -0.1], [0.2, -0.1], [0.4, 0.0], [0.4, 0.2], [-0.4, 0.2]]), '#6F8299', line, 0.022);
  // sea fan
  const twig = (x: number, y: number, a: number, l: number, d: number) => {
    const sway = Math.sin(t * 1.4 + d) * 0.03;
    const ex = x + Math.cos(a + sway) * l, ey = y + Math.sin(a + sway) * l;
    for (const [w, col] of [[0.034 + d * 0.013, '#A82E66'], [0.016 + d * 0.011, '#FF6FA5']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); }
    if (d) { twig(ex, ey, a - 0.42, l * 0.76, d - 1); twig(ex, ey, a + 0.42, l * 0.76, d - 1); }
  };
  twig(-0.08, 0.02, -1.75, 0.18, 3);
  // tube sponges
  for (const [x, hh, w, a, b] of [[0.16, 0.34, 0.07, '#B58CFF', '#7A50D0'], [0.3, 0.24, 0.06, '#C9A6FF', '#8A60DC'], [0.04, 0.2, 0.056, '#C9A6FF', '#8A60DC']] as const) {
    const base = 0.06;
    shape(c, () => { c.moveTo(x - w * 0.8, base); c.lineTo(x - w, base - hh); c.lineTo(x + w, base - hh); c.lineTo(x + w * 0.8, base); c.closePath(); }, vgrad(c, base - hh, base, a, b), '#4E2E96');
    oval(c, x, base - hh, w, w * 0.42, '#E4D2FF', '#4E2E96', 0, 0.016);
    oval(c, x, base - hh, w * 0.58, w * 0.22, '#4E2E96');
  }
  // brain coral, half sunk into the rock
  oval(c, -0.27, -0.05, 0.16, 0.13, vgrad(c, -0.18, 0.08, '#FFD873', '#F09A3A'), '#A65A12');
  c.strokeStyle = 'rgba(166,90,18,.6)';
  c.lineWidth = 0.015;
  for (let i = 0; i < 3; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(-0.38 + k * 0.019, -0.12 + i * 0.05 + Math.sin(k * 1.3 + i * 2) * 0.014); c.stroke(); }
  // the rock in front: same look as the rocks you steer round
  shape(c, () => blob(c, [[-0.46, 0.08], [-0.3, -0.03], [-0.05, 0.03], [0.2, -0.03], [0.42, 0.05], [0.52, 0.27], [0.32, 0.46], [-0.2, 0.47], [-0.52, 0.3]]), vgrad(c, -0.03, 0.47, '#A9BCCB', '#5B7187'), line, 0.022);
  c.fillStyle = 'rgba(255,255,255,.28)';
  c.beginPath(); c.moveTo(-0.42, 0.12); c.quadraticCurveTo(-0.28, 0.03, -0.08, 0.08); c.quadraticCurveTo(-0.22, 0.14, -0.3, 0.26); c.quadraticCurveTo(-0.42, 0.22, -0.42, 0.12); c.fill();
  c.strokeStyle = rgba(line, 0.4);
  c.lineWidth = 0.015;
  c.beginPath(); c.moveTo(0.06, 0.16); c.lineTo(0.12, 0.28); c.lineTo(0.06, 0.4); c.moveTo(0.12, 0.28); c.lineTo(0.22, 0.33); c.moveTo(-0.16, 0.32); c.lineTo(-0.04, 0.38); c.stroke();
  // button polyps and a little starfish on the rock face
  for (const [x, y] of [[0.3, 0.12], [0.39, 0.17], [0.34, 0.25], [-0.04, 0.12], [0.42, 0.3]]) { oval(c, x, y, 0.044, 0.036, '#5CE0C0', '#1C7F6A', 0, 0.013); oval(c, x, y, 0.017, 0.013, '#FFF6C2'); }
  c.save(); c.translate(-0.32, 0.34); c.rotate(-0.3);
  shape(c, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2; const q = i % 2 ? 0.035 : 0.085; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, '#FF8A5C', '#A8431C', 0.013);
  c.restore();
};
export interface RockLook {
  hi: string;
  lo: string;
  /** Moss, weeds and a starfish: for rocks the sun can reach. */
  mossy: boolean;
  /** Just the main boulder (the pillars of an arch). */
  single?: boolean;
}
export const rock = (c: Ctx, t: number, look: RockLook) => {
  const line = shade(look.lo, -0.45);
  const boulder = (pts: number[][], a: string, b: string) => shape(c, () => { pts.forEach(([x, y], i) => { const n = pts[(i + 1) % pts.length]; const mx = (x + n[0]) / 2, my = (y + n[1]) / 2; if (i) c.quadraticCurveTo(x, y, mx, my); else c.moveTo(mx, my); }); const [x, y] = pts[0]; const n = pts[1]; c.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2); c.closePath(); }, vgrad(c, -0.35, 0.35, a, b), line, 0.022);
  if (!look.single) boulder([[0.12, -0.12], [0.36, -0.14], [0.5, 0.06], [0.46, 0.32], [0.14, 0.36], [0.02, 0.14]], shade(look.hi, -0.14), shade(look.lo, -0.1));
  boulder([[-0.36, -0.28], [-0.04, -0.4], [0.2, -0.2], [0.24, 0.16], [0.06, 0.38], [-0.34, 0.36], [-0.5, 0.04]], look.hi, look.lo);
  c.fillStyle = 'rgba(255,255,255,.3)';
  c.beginPath(); c.moveTo(-0.36, -0.15); c.quadraticCurveTo(-0.2, -0.3, 0, -0.27); c.quadraticCurveTo(-0.12, -0.16, -0.2, 0.02); c.quadraticCurveTo(-0.32, 0.02, -0.36, -0.15); c.fill();
  c.strokeStyle = rgba(line, 0.45);
  c.lineWidth = 0.015;
  c.beginPath(); c.moveTo(0.02, -0.16); c.lineTo(0.08, -0.02); c.lineTo(0.02, 0.1); c.moveTo(0.08, -0.02); c.lineTo(0.16, 0.04); c.moveTo(-0.3, 0.16); c.lineTo(-0.18, 0.22); c.stroke();
  if (!look.mossy) return;
  // moss and weeds
  for (let i = 0; i < 9; i++) oval(c, -0.36 + i * 0.066, -0.27 - Math.sin((i / 8) * Math.PI) * 0.07 + (i > 6 ? 0.04 : 0), 0.06, 0.042, i % 2 ? '#6CC764' : '#4FA84E');
  for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#7BD671' : '#3F9B4A'; c.lineWidth = 0.024; c.beginPath(); c.moveTo(-0.28 + i * 0.07, -0.3); c.quadraticCurveTo(-0.28 + i * 0.07, -0.38, -0.27 + i * 0.07 + Math.sin(t * 2 + i) * 0.04, -0.42 - (i % 3) * 0.03); c.stroke(); }
  // a starfish and barnacles
  if (!look.single) { c.save(); c.translate(0.28, 0.12); c.rotate(0.2); shape(c, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2; const q = i % 2 ? 0.045 : 0.11; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, '#FF8A5C', '#A8431C', 0.015); for (const s of [-1, 1]) oval(c, s * 0.018, -0.008, 0.009, 0.012, '#4A1808'); c.restore(); }
  for (const [x, y] of [[-0.12, 0.26], [-0.04, 0.29], [-0.1, 0.18]]) { oval(c, x, y, 0.034, 0.028, '#EFE9DC', line, 0, 0.011); oval(c, x, y - 0.004, 0.013, 0.01, line); }
};
