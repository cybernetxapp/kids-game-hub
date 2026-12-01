import { speciesById } from '../data/species';
import { itemById } from '../data/items';
import type { FormId, Look, Stage, Wear } from '../engine/types';
import { type Anchors, type Kit, type Pose, body, darken, ellipsePath, face, feet, fluffPath, formPalette, heartPath, lighten, makeKit, mix, part, stageProps, starPath } from './kit';

/**
 * The twelve creatures, drawn with canvas paths (no image files). Each species has its own body
 * shape, ears/tails/horns/fins, face placement and grown-up form features. Stage changes the
 * proportions: babies are mostly head and eyes; adults gain their full features.
 */

export interface PetLook {
  species: string;
  stage: Stage;
  form: FormId | null;
  look: Look;
  wear: Wear;
}

type SpeciesDraw = (k: Kit) => Anchors;

const TAU = Math.PI * 2;
const wob = (k: Kit, speed: number, amp: number, phase = 0) => (k.pose.calm ? amp * 0.4 : amp) * Math.sin(k.t * speed + phase);

// ---- 1. Pip: fluffy puff with huge round ears -------------------------------------------------

const pip: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 30 + lvl * 1.5;
  const cy = -R - 4;
  const earK = 0.55 + lvl * 0.17;
  const twitch = wob(k, 2.3, 0.08) + (k.pose.special > 0 ? Math.sin(k.t * 30) * 0.12 * k.pose.special : 0);
  // tail puff
  part(k, fluffPath(R * 0.95, cy + R * 0.45, 8, 8, 7, 2), lighten(k.pal.body, 0.1));
  // ears
  for (const side of [-1, 1]) {
    const ex = side * R * 0.72;
    const ey = cy - R * 0.72;
    let rot = side * (0.35 + twitch);
    if (f === 'scamp' && side === 1) rot += 0.9;
    k.ctx.save();
    k.ctx.translate(ex, ey);
    k.ctx.rotate(rot);
    if (f === 'sporty') {
      const h = 34 * earK;
      part(k, (c) => {
        c.moveTo(-10 * earK, 6);
        c.quadraticCurveTo(-8 * earK, -h, 0, -h - 6);
        c.quadraticCurveTo(8 * earK, -h, 10 * earK, 6);
        c.closePath();
      }, k.pal.body);
      part(k, (c) => {
        c.moveTo(-5 * earK, 2);
        c.quadraticCurveTo(-4 * earK, -h * 0.75, 0, -h * 0.85);
        c.quadraticCurveTo(4 * earK, -h * 0.75, 5 * earK, 2);
        c.closePath();
      }, k.pal.accent, null);
    } else if (f === 'dreamy') {
      part(k, ellipsePath(side * 8, 12, 11 * earK, 21 * earK, side * 0.5), k.pal.body);
      part(k, ellipsePath(side * 8, 13, 6 * earK, 14 * earK, side * 0.5), lighten(k.pal.accent, 0.3), null);
    } else {
      part(k, ellipsePath(0, -6 * earK, 17 * earK, 19 * earK), k.pal.body);
      part(k, ellipsePath(0, -5 * earK, 10 * earK, 12 * earK), f === 'star' ? '#FFE27A' : lighten(k.pal.accent, 0.25), null);
      if (f === 'star') {
        k.ctx.fillStyle = '#FFFFFF';
        starPath(k.ctx, 0, -6 * earK, 5, true);
      }
    }
    k.ctx.restore();
  }
  feet(k, [-R * 0.45, R * 0.45], -3, 8, 5);
  body(k, fluffPath(0, cy, R, R * 0.96, 16, f === 'scamp' ? 4 : 2.2, k.t * 0.05), cy - R, 0);
  part(k, ellipsePath(0, cy + R * 0.38, R * 0.55, R * 0.42), k.pal.belly, null);
  // head tuft
  const tuft = f === 'star' ? '#FFD34D' : darken(k.pal.body, 0.08);
  k.ctx.strokeStyle = tuft;
  k.ctx.lineWidth = 3.5;
  k.ctx.lineCap = 'round';
  const tufts = f === 'scamp' ? 5 : lvl === 0 ? 1 : 3;
  for (let i = 0; i < tufts; i++) {
    const x = (i - (tufts - 1) / 2) * 5;
    k.ctx.beginPath();
    k.ctx.moveTo(x, cy - R + 2);
    k.ctx.quadraticCurveTo(x + 6, cy - R - 10 - (f === 'sporty' ? 4 : 0), x + (f === 'sporty' ? 8 : 2), cy - R - 6);
    k.ctx.stroke();
  }
  face(k, { cx: 0, eyeY: cy - 2, gap: R * 0.42, r: 6.5, mouthY: cy + 10, defaultMouth: 'w' });
  return { cx: 0, top: cy - R, headR: R * 0.75, eyeY: cy - 2, eyeGap: R * 0.42, eyeR: 6.5 * k.sp.eye, neckY: cy + R * 0.45, neckW: R * 0.8, w: R * 2.4, h: R * 2 + 20 };
};

// ---- 2. Bubbles: water drop with frilly gills --------------------------------------------------

const bubbles: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 26 + lvl * 2;
  const cy = -R - 2;
  const tip = cy - R - 14 - lvl * 5;
  const frill = (side: number) => {
    const n = f === 'scamp' ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const a = (side > 0 ? -0.6 : Math.PI + 0.6) + side * (i - 1) * 0.42 + wob(k, 3, 0.08, i);
      const len = (f === 'dreamy' ? 20 : f === 'star' ? 17 : 13) * (0.6 + lvl * 0.14);
      const bx = side * R * 0.8;
      const by = cy - R * 0.35;
      const col = f === 'star' ? '#FFD34D' : k.pal.accent;
      part(k, ellipsePath(bx + Math.cos(a) * len * 0.6, by + Math.sin(a) * len * 0.6, len * 0.55, 4.2, a), col);
    }
  };
  frill(-1);
  frill(1);
  // side fins
  for (const side of [-1, 1]) {
    const big = f === 'sporty' ? 1.6 : f === 'dreamy' ? 1.3 : f === 'scamp' ? 0.7 : 1;
    const flap = wob(k, 4, 0.2, side);
    k.ctx.save();
    k.ctx.translate(side * R * 0.95, cy + R * 0.35);
    k.ctx.rotate(side * (0.5 + flap));
    part(k, (c) => {
      c.moveTo(0, -4);
      c.quadraticCurveTo(side * 16 * big, -6, side * 14 * big, 8 * big);
      c.quadraticCurveTo(side * 6, 6, 0, 4);
      c.closePath();
    }, lighten(k.pal.accent, 0.2));
    k.ctx.restore();
  }
  if (f === 'dreamy') {
    // long flowing veil fins at the bottom
    for (const side of [-1, 1]) part(k, ellipsePath(side * 14, -2, 16, 6, side * 0.3 + wob(k, 2, 0.1)), mix(k.pal.accent, '#FFFFFF', 0.5));
  }
  body(k, (c) => {
    c.moveTo(0, tip);
    c.bezierCurveTo(R * 0.45, tip + R * 0.6, R * 1.05, cy - R * 0.55, R * 1.05, cy + R * 0.1);
    c.bezierCurveTo(R * 1.05, cy + R * 0.85, R * 0.55, -1, 0, -1);
    c.bezierCurveTo(-R * 0.55, -1, -R * 1.05, cy + R * 0.85, -R * 1.05, cy + R * 0.1);
    c.bezierCurveTo(-R * 1.05, cy - R * 0.55, -R * 0.45, tip + R * 0.6, 0, tip);
    c.closePath();
  }, tip, 0);
  part(k, ellipsePath(0, cy + R * 0.45, R * 0.6, R * 0.4), k.pal.belly, null);
  // shine
  k.ctx.fillStyle = 'rgba(255,255,255,0.6)';
  k.ctx.beginPath();
  k.ctx.ellipse(-R * 0.5, cy - R * 0.4, 4, 8, 0.5, 0, TAU);
  k.ctx.fill();
  if (f === 'star') {
    k.ctx.fillStyle = '#FFD34D';
    starPath(k.ctx, 0, tip - 2, 7, true);
    k.ctx.strokeStyle = k.pal.line;
    k.ctx.lineWidth = 1.5;
    k.ctx.stroke();
  }
  face(k, { cx: 0, eyeY: cy, gap: R * 0.45, r: 6.2, mouthY: cy + 11 });
  return { cx: 0, top: tip + 6, headR: R * 0.6, eyeY: cy, eyeGap: R * 0.45, eyeR: 6.2 * k.sp.eye, neckY: cy + R * 0.55, neckW: R * 0.85, w: R * 2.3, h: -tip };
};

// ---- 3. Mochi: wide squishy dumpling -----------------------------------------------------------

const mochi: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const squish = 1 + wob(k, 1.6, 0.035) + k.pose.special * 0.1;
  const W = (34 + lvl * 3) * squish * (f === 'scamp' ? 1.05 : 1);
  const H = (f === 'sporty' ? 50 : 38 + lvl * 2) / squish;
  const top = -H;
  // nub ears
  for (const side of [-1, 1]) {
    const lop = f === 'scamp' && side === 1 ? 6 : 0;
    part(k, ellipsePath(side * W * 0.5, top + 6 + lop, 7, 6 + lvl, side * 0.4), k.pal.body);
    part(k, ellipsePath(side * W * 0.5, top + 7 + lop, 3.5, 3, side * 0.4), k.pal.accent, null);
  }
  feet(k, [-W * 0.5, W * 0.5], -2, 7, 4);
  const lean = f === 'scamp' ? 6 : 0;
  body(k, (c) => {
    c.moveTo(-W, -4);
    c.bezierCurveTo(-W - 2, top + H * 0.15, -W * 0.55 + lean, top - 2, lean, top);
    c.bezierCurveTo(W * 0.55 + lean, top - 2, W + 2, top + H * 0.15, W, -4);
    c.quadraticCurveTo(W, 0, W - 6, 0);
    c.lineTo(-W + 6, 0);
    c.quadraticCurveTo(-W, 0, -W, -4);
    c.closePath();
  }, top, 0);
  if (f === 'star') {
    // blossom on top
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + k.t * 0.2;
      part(k, ellipsePath(Math.cos(a) * 5, top - 4 + Math.sin(a) * 5, 4.5, 4.5), '#FFC1D6', '#D9708F', 1.4);
    }
    part(k, ellipsePath(0, top - 4, 3, 3), '#FFE27A', null);
  }
  if (f === 'dreamy') {
    k.ctx.fillStyle = '#FFE27A';
    k.ctx.beginPath();
    k.ctx.arc(-W * 0.45, top + H * 0.3, 5, 0, TAU);
    k.ctx.fill();
    k.ctx.fillStyle = k.pal.body;
    k.ctx.beginPath();
    k.ctx.arc(-W * 0.45 + 2.5, top + H * 0.3 - 1.5, 4.2, 0, TAU);
    k.ctx.fill();
  }
  if (f === 'sporty') {
    part(k, (c) => c.rect(-W * 0.85, top + 9, W * 1.7, 5), '#FF6F6F', null);
  }
  const ey = top + H * 0.48;
  face(k, { cx: lean * 0.5, eyeY: ey, gap: W * 0.36, r: 5.5, mouthY: ey + 9, droopy: f !== 'sporty' });
  return { cx: lean * 0.5, top, headR: W * 0.55, eyeY: ey, eyeGap: W * 0.36, eyeR: 5.5 * k.sp.eye, neckY: ey + 14, neckW: W * 0.85, w: W * 2, h: H };
};

// ---- 4. Sprout: forest bulb with leaves --------------------------------------------------------

const sprout: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 26 + lvl * 2;
  const cy = -R - 3;
  const neck = cy - R - 6 - lvl * 2;
  const sway = wob(k, 1.8, 0.12) + k.pose.special * Math.sin(k.t * 12) * 0.25;
  // stem + leaves
  const stemH = f === 'sporty' ? 22 : 10 + lvl * 2;
  k.ctx.save();
  k.ctx.translate(0, neck + 2);
  k.ctx.rotate(sway);
  k.ctx.strokeStyle = darken(k.pal.accent, 0.2);
  k.ctx.lineWidth = 3;
  k.ctx.beginPath();
  k.ctx.moveTo(0, 0);
  k.ctx.lineTo(0, -stemH);
  k.ctx.stroke();
  const leaf = (x: number, y: number, a: number, s: number, droop = 0) => part(k, (c) => {
    c.save();
    c.translate(x, y);
    c.rotate(a + droop);
    c.moveTo(0, 0);
    c.quadraticCurveTo(s * 0.5, -s * 0.45, s, 0);
    c.quadraticCurveTo(s * 0.5, s * 0.45, 0, 0);
    c.restore();
  }, k.pal.accent, darken(k.pal.accent, 0.35), 1.8);
  const ls = 10 + lvl * 3;
  leaf(0, -stemH, -0.5, ls, f === 'scamp' ? 1.2 : 0);
  leaf(0, -stemH, Math.PI + 0.5, ls);
  if (f === 'sporty') {
    leaf(0, -stemH * 0.5, -0.2, ls * 0.8);
    leaf(0, -stemH * 0.5, Math.PI + 0.2, ls * 0.8);
  }
  if (f === 'star' || f === 'dreamy') {
    const glow = f === 'dreamy';
    if (glow) {
      const g = k.ctx.createRadialGradient(0, -stemH - 4, 1, 0, -stemH - 4, 16);
      g.addColorStop(0, 'rgba(255,240,170,0.9)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      k.ctx.fillStyle = g;
      k.ctx.beginPath();
      k.ctx.arc(0, -stemH - 4, 16, 0, TAU);
      k.ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      part(k, ellipsePath(Math.cos(a) * 6, -stemH - 5 + Math.sin(a) * 6, 5, 4, a), glow ? '#E9E0FF' : '#FF8FB1', glow ? '#9C8FE0' : '#C9507A', 1.4);
    }
    part(k, ellipsePath(0, -stemH - 5, 3.5, 3.5), '#FFE27A', null);
  }
  k.ctx.restore();
  // root feet
  k.ctx.strokeStyle = darken(k.pal.body, 0.3);
  k.ctx.lineWidth = 3;
  k.ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const lift = k.pose.walk ? Math.max(0, Math.sin(k.pose.walk * TAU + (side > 0 ? Math.PI : 0))) * 3 : 0;
    k.ctx.beginPath();
    k.ctx.moveTo(side * 8, -5 - lift);
    k.ctx.quadraticCurveTo(side * 12, -lift, side * 16, -1 - lift);
    k.ctx.stroke();
  }
  body(k, (c) => {
    c.moveTo(0, neck);
    c.bezierCurveTo(R * 0.35, neck + 4, R * 1.05, cy - R * 0.4, R, cy + R * 0.2);
    c.bezierCurveTo(R * 0.95, cy + R * 0.85, R * 0.5, -3, 0, -3);
    c.bezierCurveTo(-R * 0.5, -3, -R * 0.95, cy + R * 0.85, -R, cy + R * 0.2);
    c.bezierCurveTo(-R * 1.05, cy - R * 0.4, -R * 0.35, neck + 4, 0, neck);
    c.closePath();
  }, neck, 0);
  // little root freckles
  k.ctx.fillStyle = darken(k.pal.body, 0.12);
  for (const [x, y] of [[-R * 0.55, cy + R * 0.5], [R * 0.6, cy + R * 0.35], [R * 0.2, cy + R * 0.75]]) {
    k.ctx.beginPath();
    k.ctx.arc(x, y, 1.6, 0, TAU);
    k.ctx.fill();
  }
  face(k, { cx: 0, eyeY: cy, gap: R * 0.4, r: 6, mouthY: cy + 10 });
  return { cx: 0, top: neck, headR: R * 0.55, eyeY: cy, eyeGap: R * 0.4, eyeR: 6 * k.sp.eye, neckY: cy + R * 0.55, neckW: R * 0.8, w: R * 2.1, h: -neck + stemH };
};

// ---- 5. Fizz: bouncy soda bubble with springy antennae ---------------------------------------

const fizz: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 27 + lvl * 2;
  const flat = f === 'scamp' ? 1.18 : 1;
  const cy = -R / flat - 2;
  // springy antennae
  for (const side of [-1, 1]) {
    const len = (f === 'sporty' ? 26 : 14 + lvl * 3) + wob(k, 7, 2, side);
    const bx = side * R * 0.45;
    const by = cy - R / flat + 4;
    k.ctx.strokeStyle = k.pal.line;
    k.ctx.lineWidth = 2;
    k.ctx.beginPath();
    k.ctx.moveTo(bx, by);
    const coils = f === 'sporty' ? 6 : 4;
    for (let i = 1; i <= coils; i++) {
      const y = by - (len * i) / coils;
      k.ctx.lineTo(bx + side * (i / coils) * 6 + (i % 2 ? 3 : -3), y);
    }
    k.ctx.stroke();
    part(k, ellipsePath(bx + side * 6, by - len - 3, 4.5, 4.5), f === 'star' ? '#FFD34D' : k.pal.accent);
  }
  feet(k, [-R * 0.45, R * 0.45], -2, 7, 4);
  body(k, ellipsePath(0, cy, R * flat, R / flat), cy - R, 0);
  part(k, ellipsePath(0, cy + R * 0.42 / flat, R * 0.6, R * 0.35 / flat), k.pal.belly, null);
  // fizzy dots inside
  k.ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 5; i++) {
    const y = cy + R * 0.5 - (((k.t * (f === 'dreamy' ? 4 : 10) + i * 9) % 40));
    const x = Math.sin(i * 2.1) * R * 0.55;
    k.ctx.beginPath();
    k.ctx.arc(x, y, 1.5 + (i % 2), 0, TAU);
    if (y > cy - R * 0.85) k.ctx.fill();
  }
  // orbiting bubbles
  const orbit = f === 'star' ? 5 : f === 'dreamy' ? 4 : 3;
  for (let i = 0; i < orbit; i++) {
    const a = k.t * (f === 'dreamy' ? 0.6 : f === 'sporty' ? 2.6 : 1.5) + (i / orbit) * TAU;
    const ox = Math.cos(a) * (R + 10);
    const oy = cy + Math.sin(a) * (R * 0.5);
    if (Math.sin(a) < -0.2) continue;
    part(k, ellipsePath(ox, oy, 3.5, 3.5), f === 'star' ? '#FFE27A' : 'rgba(255,255,255,0.75)', k.pal.line, 1.2);
  }
  face(k, { cx: 0, eyeY: cy - 2, gap: R * 0.4, r: 6.5, mouthY: cy + 10, defaultMouth: 'grin' });
  return { cx: 0, top: cy - R / flat, headR: R * 0.7, eyeY: cy - 2, eyeGap: R * 0.4, eyeR: 6.5 * k.sp.eye, neckY: cy + R * 0.45, neckW: R * 0.85, w: R * 2.4, h: R * 2 + 24 };
};

// ---- 6. Pebble: armoured shell, shy head ------------------------------------------------------

const pebble: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const W = 32 + lvl * 3;
  const H = 30 + lvl * 3;
  const base = -8;
  const shy = k.pose.shy;
  // legs
  feet(k, [-W * 0.6, -W * 0.22, W * 0.22, W * 0.6], -4, 6.5 * (1 - shy * 0.6), 5 * (1 - shy * 0.5), lighten(k.pal.body, 0.25));
  const headR = 15 + lvl;
  const hy = base - 8 + shy * 14;
  const drawHead = () => {
    part(k, ellipsePath(0, hy, headR, headR * 0.9 * (1 - shy * 0.4)), lighten(k.pal.belly, 0.05));
    if (shy < 0.6) face(k, { cx: 0, eyeY: hy - 2, gap: headR * 0.45, r: 4.8, mouthY: hy + 6 });
  };
  if (shy > 0.5) drawHead();
  const shellTop = base - H;
  body(k, (c) => {
    c.moveTo(-W, base);
    c.bezierCurveTo(-W, shellTop + H * 0.2, -W * 0.6, shellTop, 0, shellTop);
    c.bezierCurveTo(W * 0.6, shellTop, W, shellTop + H * 0.2, W, base);
    c.quadraticCurveTo(0, base + 6, -W, base);
    c.closePath();
  }, shellTop, base);
  // shell bands
  k.ctx.strokeStyle = darken(k.pal.body, 0.25);
  k.ctx.lineWidth = 2;
  for (let i = 1; i <= 2 + Math.min(lvl, 2); i++) {
    const y = shellTop + (H * i) / (3 + Math.min(lvl, 2));
    const w = W * Math.sqrt(1 - Math.pow((y - base) / H, 2)) * 0.98;
    k.ctx.beginPath();
    k.ctx.moveTo(-w, y + 3);
    k.ctx.quadraticCurveTo(0, y - 3, w, y + 3);
    k.ctx.stroke();
  }
  if (f === 'sporty') {
    for (let i = -2; i <= 2; i++) {
      part(k, (c) => {
        const x = i * 10;
        const y = shellTop + Math.abs(i) * 3 + 2;
        c.moveTo(x - 5, y + 2);
        c.lineTo(x, y - 9);
        c.lineTo(x + 5, y + 2);
        c.closePath();
      }, darken(k.pal.body, 0.15));
    }
  }
  if (f === 'star') {
    part(k, (c) => {
      c.moveTo(0, shellTop - 12);
      c.lineTo(7, shellTop - 4);
      c.lineTo(0, shellTop + 4);
      c.lineTo(-7, shellTop - 4);
      c.closePath();
    }, '#8EF0FF', '#2E8CA8', 1.6);
  }
  if (f === 'dreamy') {
    part(k, fluffPath(-6, shellTop + 4, 16, 6, 9, 2), '#7CC46A', '#3E7E2A', 1.4);
    part(k, ellipsePath(6, shellTop - 4, 3, 3), '#FFFFFF', null);
    part(k, ellipsePath(6, shellTop - 4, 1.5, 1.5), '#FFD34D', null);
  }
  if (f === 'scamp') {
    k.ctx.fillStyle = '#FFF6E9';
    k.ctx.beginPath();
    k.ctx.moveTo(W * 0.5, shellTop + 6);
    k.ctx.lineTo(W * 0.62, shellTop + 14);
    k.ctx.lineTo(W * 0.42, shellTop + 13);
    k.ctx.closePath();
    k.ctx.fill();
  }
  if (shy <= 0.5) drawHead();
  else {
    // peeking eyes from the shell
    k.ctx.fillStyle = darken(k.pal.line, 0.5);
    for (const side of [-1, 1]) {
      k.ctx.beginPath();
      k.ctx.ellipse(side * 6, base - 3, 2.2, 2.2 * (1 - k.pose.blink), 0, 0, TAU);
      k.ctx.fill();
    }
  }
  return { cx: 0, top: shellTop, headR: W * 0.55, eyeY: hy - 2, eyeGap: headR * 0.45, eyeR: 4.8 * k.sp.eye, neckY: base - 2, neckW: W * 0.6, w: W * 2, h: H + 14 };
};

// ---- 7. Luna: floating moon-glow with crescent ears ------------------------------------------

const luna: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 25 + lvl * 2 - (f === 'scamp' ? 3 : 0);
  const float = 10 + wob(k, 1.4, 3);
  const cy = -R - float;
  // glow
  const glowA = f === 'scamp' ? 0.25 + 0.2 * Math.abs(Math.sin(k.t * 3)) : f === 'star' ? 0.75 : 0.5;
  const g = k.ctx.createRadialGradient(0, cy, R * 0.6, 0, cy, R * 1.8);
  g.addColorStop(0, `rgba(255,244,190,${glowA})`);
  g.addColorStop(1, 'rgba(255,244,190,0)');
  k.ctx.fillStyle = g;
  k.ctx.beginPath();
  k.ctx.arc(0, cy, R * 1.8, 0, TAU);
  k.ctx.fill();
  if (f === 'star') {
    k.ctx.strokeStyle = 'rgba(255,215,90,0.9)';
    k.ctx.lineWidth = 2.5;
    k.ctx.beginPath();
    k.ctx.arc(0, cy, R + 8, 0, TAU);
    k.ctx.stroke();
  }
  // comet / star tail
  k.ctx.save();
  k.ctx.translate(R * 0.8, cy + R * 0.4);
  const tailLen = f === 'sporty' ? 34 : 18 + lvl * 3;
  if (f === 'sporty') {
    const tg = k.ctx.createLinearGradient(0, 0, tailLen, 6);
    tg.addColorStop(0, k.pal.accent);
    tg.addColorStop(1, 'rgba(255,255,255,0)');
    k.ctx.fillStyle = tg;
    k.ctx.beginPath();
    k.ctx.moveTo(0, -6);
    k.ctx.quadraticCurveTo(tailLen * 0.6, -4 + wob(k, 4, 3), tailLen, 4);
    k.ctx.quadraticCurveTo(tailLen * 0.5, 6, 0, 6);
    k.ctx.fill();
  }
  k.ctx.strokeStyle = k.pal.line;
  k.ctx.lineWidth = 3;
  k.ctx.lineCap = 'round';
  k.ctx.beginPath();
  k.ctx.moveTo(0, 0);
  k.ctx.quadraticCurveTo(tailLen * 0.4, 8 + wob(k, 2, 3), tailLen * 0.6, -2);
  k.ctx.stroke();
  k.ctx.fillStyle = k.pal.accent;
  starPath(k.ctx, tailLen * 0.62, -4, 6, true);
  k.ctx.lineWidth = 1.4;
  k.ctx.stroke();
  k.ctx.restore();
  // crescent ears
  for (const side of [-1, 1]) {
    k.ctx.save();
    k.ctx.translate(side * R * 0.62, cy - R * 0.75);
    k.ctx.rotate(side * 0.4 + wob(k, 2.2, 0.05, side));
    const s = 0.6 + lvl * 0.15;
    part(k, (c) => {
      c.arc(0, 0, 12 * s, Math.PI * 0.6, Math.PI * 2.4);
      c.arc(side * 5 * s, 3 * s, 9 * s, Math.PI * 2.3, Math.PI * 0.7, true);
      c.closePath();
    }, k.pal.accent);
    k.ctx.restore();
  }
  body(k, ellipsePath(0, cy, R, R * 0.95), cy - R, cy + R);
  // little paws
  for (const side of [-1, 1]) part(k, ellipsePath(side * R * 0.35, cy + R * 0.9, 6, 4.5), lighten(k.pal.body, 0.15));
  part(k, ellipsePath(0, cy + R * 0.4, R * 0.5, R * 0.35), k.pal.belly, null);
  if (f === 'dreamy') {
    // starry veil + crescent crown
    k.ctx.fillStyle = 'rgba(120,110,220,0.35)';
    k.ctx.beginPath();
    k.ctx.moveTo(-R, cy - R * 0.2);
    k.ctx.quadraticCurveTo(0, cy - R * 1.4, R, cy - R * 0.2);
    k.ctx.lineTo(R * 1.2, cy + R * 0.4);
    k.ctx.quadraticCurveTo(0, cy - R * 0.6, -R * 1.2, cy + R * 0.4);
    k.ctx.fill();
    k.ctx.fillStyle = '#FFF3B0';
    for (const [x, y] of [[-R * 0.6, cy - R * 0.5], [R * 0.5, cy - R * 0.6], [0, cy - R * 0.85]]) starPath(k.ctx, x, y, 2.5, true);
  }
  // moon mark
  k.ctx.fillStyle = mix(k.pal.accent, k.pal.body, 0.3);
  k.ctx.beginPath();
  k.ctx.arc(0, cy - R * 0.55, 4, 0, TAU);
  k.ctx.fill();
  k.ctx.fillStyle = k.pal.body;
  k.ctx.beginPath();
  k.ctx.arc(1.8, cy - R * 0.58, 3.4, 0, TAU);
  k.ctx.fill();
  face(k, { cx: 0, eyeY: cy, gap: R * 0.4, r: 6, mouthY: cy + 10 });
  return { cx: 0, top: cy - R, headR: R * 0.7, eyeY: cy, eyeGap: R * 0.4, eyeR: 6 * k.sp.eye, neckY: cy + R * 0.55, neckW: R * 0.8, w: R * 2.4, h: R * 2 + float + 14 };
};

// ---- 8. Nibbles: furry pear with enormous cheeks ----------------------------------------------

const nibbles: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const W = 26 + lvl * 2;
  const H = 54 + lvl * 4;
  const top = -H;
  const stuff = 1 + k.pose.special * 0.25 + (f === 'scamp' ? 0.25 : 0);
  // ears
  for (const side of [-1, 1]) {
    part(k, ellipsePath(side * W * 0.55, top + 6, 7, 7), k.pal.body);
    part(k, ellipsePath(side * W * 0.55, top + 6.5, 4, 4), k.pal.cheek, null);
  }
  feet(k, [-W * 0.5, W * 0.5], -2, 7, 4);
  // tail
  part(k, ellipsePath(W * 0.95, -12, 5, 4), lighten(k.pal.body, 0.1));
  const path = f === 'dreamy' ? fluffPath(0, top + H * 0.55, W * 1.05, H * 0.52, 18, 2.5) : (c: CanvasRenderingContext2D) => {
    c.moveTo(0, top);
    c.bezierCurveTo(W * 0.8, top, W * 0.85, top + H * 0.35, W * 1.05, top + H * 0.7);
    c.bezierCurveTo(W * 1.2, -2, W * 0.4, 0, 0, 0);
    c.bezierCurveTo(-W * 0.4, 0, -W * 1.2, -2, -W * 1.05, top + H * 0.7);
    c.bezierCurveTo(-W * 0.85, top + H * 0.35, -W * 0.8, top, 0, top);
    c.closePath();
  };
  body(k, path, top, 0, f === 'star' ? mix(k.pal.body, '#FFD34D', 0.25) : k.pal.body);
  part(k, ellipsePath(0, top + H * 0.72, W * 0.65, H * 0.24), k.pal.belly, null);
  if (f === 'sporty') {
    part(k, (c) => {
      c.moveTo(-3, top + 1);
      c.lineTo(3, top + 1);
      c.lineTo(2, top + H * 0.28);
      c.lineTo(-2, top + H * 0.28);
      c.closePath();
    }, darken(k.pal.body, 0.25), null);
  }
  // cheeks
  const ey = top + H * 0.34;
  for (const side of [-1, 1]) {
    part(k, ellipsePath(side * W * 0.72, ey + 12, 12 * stuff, 10 * stuff), lighten(k.pal.belly, 0.1));
  }
  if (f === 'scamp') {
    // a seed peeking out
    part(k, ellipsePath(W * 0.95, ey + 18, 3, 5, 0.6), '#5A4632', null);
  }
  // paws
  for (const side of [-1, 1]) part(k, ellipsePath(side * 7, top + H * 0.62, 5, 4), lighten(k.pal.body, 0.2));
  face(k, { cx: 0, eyeY: ey, gap: W * 0.38, r: 5.5, mouthY: ey + 11, defaultMouth: 'teeth', cheeks: false });
  return { cx: 0, top, headR: W * 0.75, eyeY: ey, eyeGap: W * 0.38, eyeR: 5.5 * k.sp.eye, neckY: ey + 20, neckW: W * 0.8, w: W * 2.6, h: H };
};

// ---- 9. Wiggles: long, bendy segments ---------------------------------------------------------

const wiggles: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const segs = f === 'sporty' ? 6 : f === 'scamp' ? 3 : 2 + Math.min(lvl, 2) + (lvl >= 3 ? 2 : 0);
  const r = 11 + lvl * 1.2;
  const headR = r * 1.45;
  const wave = (i: number) => (k.pose.calm ? 1.5 : 3.5 + k.pose.special * 4) * Math.sin(k.t * 4 - i * 0.9);
  const totalW = segs * r * 1.55 + headR;
  const startX = -totalW / 2 + r;
  const pts: [number, number][] = [];
  for (let i = 0; i < segs; i++) pts.push([startX + i * r * 1.55, -r - 3 + wave(i) * (i % 2 ? 1 : -1) * 0.6 - (i === segs - 1 ? 2 : 0)]);
  const hx = startX + segs * r * 1.55 + headR * 0.3;
  const hy = -headR - 6 + wave(segs) * 0.5;
  if (f === 'star') {
    // butterfly wings on the middle
    const [wx, wy] = pts[Math.floor(segs / 2)];
    const flap = 0.75 + 0.25 * Math.sin(k.t * 6);
    for (const side of [-1, 1]) {
      part(k, ellipsePath(wx + side * 10 * flap, wy - r - 8, 12 * flap, 9, side * 0.5), mix(k.pal.accent, '#FFFFFF', 0.25), k.pal.line, 1.6);
    }
  }
  pts.forEach(([x, y], i) => {
    // feet
    const lift = k.pose.walk ? Math.max(0, Math.sin(k.pose.walk * TAU + i)) * 3 : 0;
    if (f === 'sporty' || i % 2 === 0) part(k, ellipsePath(x, -2 - lift, 3.5, 2.5), darken(k.pal.body, 0.15), null);
    part(k, ellipsePath(x, y, r, r * 0.95), i % 2 ? k.pal.body : mix(k.pal.body, k.pal.accent, 0.25));
    k.ctx.fillStyle = 'rgba(255,255,255,0.35)';
    k.ctx.beginPath();
    k.ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.2, -0.4, 0, TAU);
    k.ctx.fill();
  });
  if (f === 'dreamy') {
    // cocoon scarf around the neck
    part(k, ellipsePath(hx - headR * 0.7, hy + headR * 0.6, headR * 0.6, headR * 0.45, 0.4), '#E9E0FF', '#8E80D0', 1.6);
  }
  // antennae
  for (const side of [-1, 1]) {
    const ax = hx + side * headR * 0.35;
    const ay = hy - headR * 0.85;
    const bend = wob(k, 3, 3, side);
    k.ctx.strokeStyle = k.pal.line;
    k.ctx.lineWidth = 2;
    k.ctx.beginPath();
    k.ctx.moveTo(ax, ay);
    k.ctx.quadraticCurveTo(ax + side * 4 + bend, ay - 10, ax + side * 7, ay - 14 - lvl * 2);
    k.ctx.stroke();
    part(k, ellipsePath(ax + side * 7, ay - 15 - lvl * 2, 3.5, 3.5), k.pal.accent, k.pal.line, 1.4);
  }
  body(k, ellipsePath(hx, hy, headR, headR * 0.95), hy - headR, hy + headR);
  face(k, { cx: hx, eyeY: hy - 1, gap: headR * 0.4, r: 5.5, mouthY: hy + 9 });
  return { cx: hx, top: hy - headR, headR: headR * 0.7, eyeY: hy - 1, eyeGap: headR * 0.4, eyeR: 5.5 * k.sp.eye, neckY: hy + headR * 0.75, neckW: headR * 0.8, w: totalW + r, h: -hy + headR + 14 };
};

// ---- 10. Clover: woodland fawn with leafy ears ------------------------------------------------

const clover: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const W = 25 + lvl * 1.8;
  const H = 56 + lvl * 5 + (f === 'sporty' ? 4 : 0);
  const top = -H;
  const cy = top + H * 0.5;
  // tail
  part(k, fluffPath(-W * 0.95, cy + H * 0.25, 7, 7, 6, 2), lighten(k.pal.belly, 0.2));
  // antlers (sporty)
  if (f === 'sporty') {
    k.ctx.strokeStyle = '#B07A45';
    k.ctx.lineWidth = 3.5;
    k.ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      k.ctx.beginPath();
      k.ctx.moveTo(side * 8, top + 4);
      k.ctx.lineTo(side * 12, top - 12);
      k.ctx.moveTo(side * 11, top - 6);
      k.ctx.lineTo(side * 18, top - 10);
      k.ctx.moveTo(side * 12, top - 12);
      k.ctx.lineTo(side * 9, top - 18);
      k.ctx.stroke();
    }
  }
  // ears
  for (const side of [-1, 1]) {
    const flick = wob(k, 2, 0.08, side) + (k.pose.special > 0 ? Math.sin(k.t * 20) * 0.15 * k.pose.special : 0);
    k.ctx.save();
    k.ctx.translate(side * W * 0.65, top + 10);
    k.ctx.rotate(side * (1.05 + flick));
    const s = 0.6 + lvl * 0.14;
    part(k, ellipsePath(0, -14 * s, 7 * s, 16 * s), k.pal.body);
    part(k, ellipsePath(0, -14 * s, 3.5 * s, 11 * s), k.pal.cheek, null);
    // clover leaf tips
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 1.1;
      part(k, ellipsePath(Math.cos(a) * 3.5 * s, -30 * s + Math.sin(a) * 3.5 * s, 3.8 * s, 3.8 * s), k.pal.accent, darken(k.pal.accent, 0.3), 1.2);
    }
    k.ctx.restore();
  }
  feet(k, [-W * 0.45, W * 0.45], -2, 6, 4.5, darken(k.pal.body, 0.3));
  body(k, ellipsePath(0, cy + 2, W, H * 0.5), top, 0);
  part(k, ellipsePath(0, cy + H * 0.2, W * 0.6, H * 0.25), k.pal.belly, null);
  // fawn spots
  k.ctx.fillStyle = lighten(k.pal.body, 0.5);
  for (const [x, y] of [[-W * 0.6, cy + 6], [W * 0.62, cy + 2], [W * 0.5, cy + 14]]) {
    k.ctx.beginPath();
    k.ctx.arc(x, y, 2.4, 0, TAU);
    k.ctx.fill();
  }
  // clover mark
  k.ctx.fillStyle = k.pal.accent;
  for (let i = 0; i < (f === 'star' ? 4 : 3); i++) {
    const a = -Math.PI / 2 + (i / (f === 'star' ? 4 : 3)) * TAU;
    heartPath(k.ctx, Math.cos(a) * 3, top + 12 + Math.sin(a) * 3, 2.6, true);
  }
  if (f === 'star') {
    for (let i = -2; i <= 2; i++) part(k, ellipsePath(i * 7, top + 1 - (2 - Math.abs(i)) * 2, 4, 4), '#7CD67C', '#3E8E3A', 1.2);
  }
  if (f === 'dreamy') {
    for (const [x, y, col] of [[-W * 0.7, top + 8, '#FFC1D6'], [W * 0.72, top + 6, '#C9B6FF']] as const) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        part(k, ellipsePath(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5, 3, 3), col, null);
      }
      part(k, ellipsePath(x, y, 2, 2), '#FFE27A', null);
    }
  }
  if (f === 'scamp') {
    k.ctx.strokeStyle = '#8A6A3A';
    k.ctx.lineWidth = 1.4;
    for (const [x, y] of [[-W * 0.4, cy + 16], [W * 0.75, cy - 4]]) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        k.ctx.beginPath();
        k.ctx.moveTo(x, y);
        k.ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
        k.ctx.stroke();
      }
    }
  }
  const ey = top + H * 0.36;
  face(k, { cx: 0, eyeY: ey, gap: W * 0.4, r: 5.8, mouthY: ey + 10, defaultMouth: 'w' });
  // nose
  part(k, ellipsePath(0, ey + 6, 2.6, 1.8), darken(k.pal.line, 0.3), null);
  return { cx: 0, top, headR: W * 0.7, eyeY: ey, eyeGap: W * 0.4, eyeR: 5.8 * k.sp.eye, neckY: ey + 18, neckW: W * 0.8, w: W * 2.6, h: H };
};

// ---- 11. Spark: crackly fluffball with a zig-zag tail ----------------------------------------

const spark: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const R = 24 + lvl * 2;
  const cy = -R - 4;
  // bolt tail
  k.ctx.save();
  k.ctx.translate(-R * 0.8, cy + R * 0.3);
  k.ctx.rotate(-0.5 + wob(k, 5, 0.12));
  const tl = f === 'sporty' ? 1.6 : 0.8 + lvl * 0.12;
  if (f === 'star') {
    k.ctx.fillStyle = '#FFD34D';
    k.ctx.strokeStyle = k.pal.line;
    k.ctx.lineWidth = 2;
    starPath(k.ctx, -18 * tl, -14 * tl, 9, true);
    k.ctx.stroke();
  } else {
    part(k, (c) => {
      c.moveTo(0, 0);
      c.lineTo(-10 * tl, -6 * tl);
      c.lineTo(-6 * tl, -10 * tl);
      c.lineTo(-18 * tl, -20 * tl);
      c.lineTo(-14 * tl, -9 * tl);
      c.lineTo(-18 * tl, -6 * tl);
      c.lineTo(-4 * tl, 4);
      c.closePath();
    }, k.pal.accent);
  }
  k.ctx.restore();
  // pointy ears
  for (const side of [-1, 1]) {
    part(k, (c) => {
      c.moveTo(side * R * 0.25, cy - R * 0.8);
      c.lineTo(side * R * 0.75, cy - R * 1.45 - lvl * 2);
      c.lineTo(side * R * 0.85, cy - R * 0.45);
      c.closePath();
    }, k.pal.body);
    part(k, (c) => {
      c.moveTo(side * R * 0.4, cy - R * 0.8);
      c.lineTo(side * R * 0.72, cy - R * 1.25 - lvl * 2);
      c.lineTo(side * R * 0.75, cy - R * 0.6);
      c.closePath();
    }, k.pal.accent, null);
  }
  feet(k, [-R * 0.45, R * 0.45], -3, 7, 4.5);
  const spikes = f === 'scamp' ? 18 : 13;
  body(k, (c) => {
    for (let i = 0; i <= spikes * 2; i++) {
      const a = (i / (spikes * 2)) * TAU - Math.PI / 2;
      const rr = i % 2 === 0 ? R + (f === 'scamp' ? 6 : 4) + (i % 4 === 0 ? 1.5 : 0) : R - 1;
      const x = Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * 0.95;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
  }, cy - R, cy + R);
  part(k, ellipsePath(0, cy + R * 0.35, R * 0.55, R * 0.4), k.pal.belly, null);
  // crackles
  const crackle = k.pose.special > 0 || f === 'sporty' || f === 'dreamy';
  if (crackle && !k.pose.calm) {
    k.ctx.strokeStyle = f === 'dreamy' ? '#FFF3B0' : k.pal.accent;
    k.ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = k.t * 3 + i * 2.1;
      const x = Math.cos(a) * (R + 9);
      const y = cy + Math.sin(a) * (R + 6);
      if (Math.sin(k.t * 13 + i) < 0) continue;
      k.ctx.beginPath();
      k.ctx.moveTo(x - 3, y - 3);
      k.ctx.lineTo(x + 1, y);
      k.ctx.lineTo(x - 1, y + 1);
      k.ctx.lineTo(x + 3, y + 4);
      k.ctx.stroke();
    }
  }
  if (f === 'dreamy') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + k.t * 0.5;
      k.ctx.fillStyle = ['#FFE27A', '#FF9FCB', '#8EDBFF'][i % 3];
      k.ctx.beginPath();
      k.ctx.arc(Math.cos(a) * (R + 12), cy + Math.sin(a) * (R + 8), 2.2, 0, TAU);
      k.ctx.fill();
    }
  }
  face(k, { cx: 0, eyeY: cy - 1, gap: R * 0.42, r: 6.4, mouthY: cy + 10, defaultMouth: 'grin' });
  return { cx: 0, top: cy - R - 2, headR: R * 0.7, eyeY: cy - 1, eyeGap: R * 0.42, eyeR: 6.4 * k.sp.eye, neckY: cy + R * 0.5, neckW: R * 0.8, w: R * 2.6, h: R * 2 + 18 };
};

// ---- 12. Marshmallow: a fluffy little cloud ---------------------------------------------------

const marshmallow: SpeciesDraw = (k) => {
  const { lvl } = k.sp;
  const f = lvl >= 3 ? k.form : null;
  const s = (0.72 + lvl * 0.1) * (f === 'scamp' ? 0.88 : f === 'dreamy' ? 1.08 : 1);
  const float = 6 + wob(k, 1.2, 2.5);
  const cy = -30 * s - float;
  const expr = k.pose.expr;
  if (f === 'star' || ((expr === 'happy' || expr === 'love') && lvl > 0)) {
    // rainbow
    const cols = ['#FF6F6F', '#FFB347', '#FFE27A', '#7CD67C', '#6FB6FF', '#B78CFF'];
    k.ctx.lineWidth = 3;
    cols.forEach((col, i) => {
      k.ctx.strokeStyle = col;
      k.ctx.beginPath();
      k.ctx.arc(0, cy + 6, 42 * s - i * 3, Math.PI * 1.08, Math.PI * 1.92);
      k.ctx.stroke();
    });
  }
  if (f === 'sporty') {
    k.ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    k.ctx.lineWidth = 3;
    k.ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        k.ctx.beginPath();
        k.ctx.arc(side * (40 * s + i * 6), cy - 4 + i * 8, 7, side > 0 ? -1.5 : 1.6, side > 0 ? 0.8 : 3.9);
        k.ctx.stroke();
      }
    }
  }
  const puffs: [number, number, number][] = [
    [-22, 6, 15],
    [22, 6, 15],
    [-12, -10, 17],
    [12, -10, 17],
    [0, -18, 16],
    [0, 4, 20],
  ];
  if (f === 'dreamy') puffs.push([-30, -2, 10], [30, -2, 10]);
  body(k, (c) => {
    for (const [x, y, r] of puffs) {
      c.moveTo(x * s + r * s, cy + y * s);
      c.arc(x * s, cy + y * s, r * s, 0, TAU);
    }
  }, cy - 34 * s, cy + 24 * s, f === 'scamp' ? mix(k.pal.body, '#C9CEDA', 0.4) : k.pal.body);
  // cover inner outlines with a soft fill so it reads as one cloud
  k.ctx.fillStyle = f === 'scamp' ? mix(k.pal.body, '#C9CEDA', 0.4) : k.pal.body;
  for (const [x, y, r] of puffs) {
    k.ctx.beginPath();
    k.ctx.arc(x * s, cy + y * s, r * s - 2, 0, TAU);
    k.ctx.fill();
  }
  // little feet
  for (const side of [-1, 1]) part(k, ellipsePath(side * 10 * s, cy + 24 * s, 5, 3.5), lighten(k.pal.accent, 0.4));
  if (f === 'dreamy') {
    k.ctx.fillStyle = '#FFE27A';
    starPath(k.ctx, 26 * s, cy - 24 * s, 5, true);
  }
  if (f === 'scamp' || expr === 'sad' || expr === 'cry') {
    k.ctx.strokeStyle = '#7CC8FF';
    k.ctx.lineWidth = 2;
    k.ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 9 * s;
      const y = cy + 28 * s + ((k.t * 30 + i * 7) % 16);
      k.ctx.beginPath();
      k.ctx.moveTo(x, y);
      k.ctx.lineTo(x - 1, y + 4);
      k.ctx.stroke();
    }
  }
  const ey = cy - 2 * s;
  face(k, { cx: 0, eyeY: ey, gap: 11 * s, r: 5.6, mouthY: ey + 9 });
  return { cx: 0, top: cy - 34 * s, headR: 18 * s, eyeY: ey, eyeGap: 11 * s, eyeR: 5.6 * k.sp.eye, neckY: cy + 14 * s, neckW: 22 * s, w: 80 * s, h: 64 * s + float };
};

export const SPECIES_ART: Record<string, SpeciesDraw> = { pip, bubbles, mochi, sprout, fizz, pebble, luna, nibbles, wiggles, clover, spark, marshmallow };

/** Species that float rather than stand (smaller, softer shadow). */
const FLOATERS = new Set(['luna', 'marshmallow']);

// ---- Public drawing API -----------------------------------------------------------------------

/**
 * Draws a pet with its feet at (x, y). `size` is the on-screen height of an adult in pixels.
 * Returns the anchors in SCREEN space (for hit-testing, speech bubbles and effects).
 */
export function drawPet(ctx: CanvasRenderingContext2D, pet: PetLook, pose: Pose, x: number, y: number, size: number): { x: number; y: number; w: number; h: number; headY: number } {
  const species = speciesById(pet.species);
  const sp = stageProps(pet.stage);
  const pal = formPalette(species.palettes[pet.look.palette] ?? species.palettes[0], pet.stage === 'adult' || pet.stage === 'senior' ? pet.form : null, sp.senior);
  const k = makeKit(ctx, pal, sp, pose, pet.form, pet.look.pattern, pet.look.eyes);
  const u = (size / 100) * sp.scale;

  ctx.save();
  ctx.globalAlpha *= pose.alpha;
  // shadow
  const floater = FLOATERS.has(pet.species);
  ctx.fillStyle = 'rgba(40,30,60,0.16)';
  ctx.beginPath();
  const sh = Math.max(0.4, 1 - pose.hop / 60);
  ctx.ellipse(x, y, 30 * u * sh * (floater ? 0.7 : 1) * (pet.species === 'wiggles' ? 1.8 : 1), 6 * u * sh, 0, 0, TAU);
  ctx.fill();

  ctx.translate(x, y - pose.hop * u);
  ctx.rotate(pose.tilt);
  ctx.scale(u * pose.squash * pose.facing, u / pose.squash);
  if (pose.silhouette) ctx.globalAlpha *= 0.999;
  const a = SPECIES_ART[pet.species]?.(k) ?? pip(k);
  drawWear(k, pet, a);
  ctx.restore();
  return { x: x + a.cx * u * pose.facing, y: y - pose.hop * u, w: a.w * u, h: a.h * u, headY: y - pose.hop * u + a.top * u };
}

// ---- Cosmetics --------------------------------------------------------------------------------

function drawWear(k: Kit, pet: PetLook, a: Anchors) {
  const c = k.ctx;
  const asleep = k.pose.asleep;
  const sleepItem = asleep ? pet.wear.sleep : undefined;
  // outfit (pyjamas replace the outfit while asleep)
  const outfit = sleepItem === 'sleep-pjs' ? 'sleep-pjs' : pet.wear.body;
  if (outfit && k.bodyPath) drawOutfit(k, outfit, a);
  if (pet.wear.neck) drawNeck(k, pet.wear.neck, a);
  if (pet.wear.face && !asleep) drawGlasses(k, pet.wear.face, a);
  if (sleepItem === 'sleep-mask') {
    c.fillStyle = '#FF9FCB';
    c.strokeStyle = k.pal.line;
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(a.cx - a.eyeGap, a.eyeY, a.eyeR * 1.4, a.eyeR, 0, 0, TAU);
    c.ellipse(a.cx + a.eyeGap, a.eyeY, a.eyeR * 1.4, a.eyeR, 0, 0, TAU);
    c.fill();
    c.stroke();
  }
  const hat = sleepItem === 'sleep-nightcap' || sleepItem === 'sleep-starcap' ? sleepItem : pet.wear.hat;
  if (hat) drawHat(k, hat, a);
  if (pet.wear.effect) drawEffect(k, pet.wear.effect, a);
}

function drawHat(k: Kit, id: string, a: Anchors) {
  const c = k.ctx;
  const item = itemById(id);
  const [c1, c2, c3] = item?.colors ?? ['#FF7AA8', '#FFD34D'];
  const x = a.cx;
  const y = a.top + 3;
  const r = Math.max(12, a.headR);
  const line = k.pal.line;
  switch (id) {
    case 'hat-party':
      part(k, (p) => {
        p.moveTo(x - r * 0.45, y + 2);
        p.lineTo(x + r * 0.15, y - r * 1.2);
        p.lineTo(x + r * 0.55, y + 2);
        p.closePath();
      }, c1, line, 1.8);
      c.fillStyle = c2;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(x - r * 0.1 + i * r * 0.15, y - 4 - i * r * 0.3, 2, 0, TAU);
        c.fill();
      }
      part(k, ellipsePath(x + r * 0.15, y - r * 1.2, 4, 4), c2, line, 1.2);
      break;
    case 'hat-bow':
      for (const side of [-1, 1]) part(k, (p) => {
        p.moveTo(x + r * 0.45, y + 4);
        p.lineTo(x + r * 0.45 + side * 13, y - 4);
        p.lineTo(x + r * 0.45 + side * 13, y + 12);
        p.closePath();
      }, c1, line, 1.6);
      part(k, ellipsePath(x + r * 0.45, y + 4, 4, 4), c2, line, 1.4);
      break;
    case 'hat-flowers':
      for (let i = -2; i <= 2; i++) {
        const fx = x + i * r * 0.32;
        const fy = y + Math.abs(i) * 2.5 + 2;
        const col = i % 2 === 0 ? c1 : c2;
        for (let j = 0; j < 5; j++) {
          const ang = (j / 5) * TAU;
          part(k, ellipsePath(fx + Math.cos(ang) * 3, fy + Math.sin(ang) * 3, 2.6, 2.6), col, null);
        }
        part(k, ellipsePath(fx, fy, 1.8, 1.8), c3 ?? '#6DBB5B', null);
      }
      break;
    case 'hat-beanie':
      part(k, (p) => {
        p.moveTo(x - r * 0.85, y + 6);
        p.quadraticCurveTo(x - r * 0.85, y - r * 0.9, x, y - r * 0.9);
        p.quadraticCurveTo(x + r * 0.85, y - r * 0.9, x + r * 0.85, y + 6);
        p.closePath();
      }, c1, line, 1.8);
      part(k, (p) => p.rect(x - r * 0.9, y + 1, r * 1.8, 7), c2, line, 1.6);
      part(k, fluffPath(x, y - r * 0.95, 5, 5, 7, 1.5), c2, line, 1.4);
      break;
    case 'hat-top':
      part(k, (p) => p.rect(x - r * 0.75, y - 1, r * 1.5, 5), c1, line, 1.6);
      part(k, (p) => p.rect(x - r * 0.45, y - r * 1.1, r * 0.9, r * 1.1), c1, line, 1.6);
      part(k, (p) => p.rect(x - r * 0.45, y - 9, r * 0.9, 4), c2, null);
      break;
    case 'hat-cap':
      part(k, (p) => {
        p.moveTo(x - r * 0.75, y + 5);
        p.quadraticCurveTo(x, y - r * 1.05, x + r * 0.75, y + 5);
        p.closePath();
      }, c1, line, 1.6);
      part(k, ellipsePath(x + r * 0.75, y + 4, r * 0.55, 3.5), c1, line, 1.4);
      part(k, ellipsePath(x, y - r * 0.55, 2.5, 2.5), c2, null);
      break;
    case 'hat-crown':
      part(k, (p) => {
        p.moveTo(x - r * 0.6, y + 4);
        p.lineTo(x - r * 0.65, y - r * 0.55);
        p.lineTo(x - r * 0.3, y - r * 0.2);
        p.lineTo(x, y - r * 0.75);
        p.lineTo(x + r * 0.3, y - r * 0.2);
        p.lineTo(x + r * 0.65, y - r * 0.55);
        p.lineTo(x + r * 0.6, y + 4);
        p.closePath();
      }, c1, darken(c1, 0.4), 1.6);
      part(k, ellipsePath(x, y - 2, 2.6, 2.6), c2, null);
      break;
    case 'hat-leaf':
      part(k, (p) => {
        p.moveTo(x - r * 0.6, y + 2);
        p.quadraticCurveTo(x - r * 0.4, y - r * 1.1, x + r * 0.7, y - r * 0.7);
        p.quadraticCurveTo(x + r * 0.4, y, x - r * 0.6, y + 2);
        p.closePath();
      }, c1, darken(c1, 0.4), 1.6);
      break;
    case 'sleep-nightcap':
    case 'sleep-starcap':
      part(k, (p) => {
        p.moveTo(x - r * 0.8, y + 5);
        p.quadraticCurveTo(x - r * 0.4, y - r * 1.1, x + r * 1.1, y - r * 0.2);
        p.quadraticCurveTo(x + r * 0.2, y - r * 0.2, x + r * 0.8, y + 5);
        p.closePath();
      }, c1, line, 1.6);
      part(k, (p) => p.rect(x - r * 0.85, y + 1, r * 1.7, 6), c2 === '#FFD34D' ? '#FFFFFF' : c2, line, 1.4);
      part(k, fluffPath(x + r * 1.1, y - r * 0.2, 4, 4, 6, 1.2), '#FFFFFF', line, 1.2);
      if (id === 'sleep-starcap') {
        c.fillStyle = c2;
        starPath(c, x, y - r * 0.35, 3, true);
        starPath(c, x + r * 0.5, y - r * 0.4, 2.2, true);
      }
      break;
  }
}

function drawGlasses(k: Kit, id: string, a: Anchors) {
  const c = k.ctx;
  const item = itemById(id);
  const col = item?.colors[0] ?? '#3A3550';
  const r = a.eyeR * 1.35;
  c.lineWidth = 2;
  c.strokeStyle = col;
  for (const side of [-1, 1]) {
    const x = a.cx + side * a.eyeGap;
    c.beginPath();
    if (id === 'face-star') starPath(c, x, a.eyeY, r * 1.2, false, 5, 0.6);
    else if (id === 'face-heart') heartPath(c, x, a.eyeY + 1, r);
    else c.ellipse(x, a.eyeY, r, r * (id === 'face-sun' ? 0.8 : 1), 0, 0, TAU);
    if (id === 'face-sun') {
      c.fillStyle = 'rgba(30,30,50,0.8)';
      c.fill();
    } else {
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fill();
    }
    c.stroke();
  }
  c.beginPath();
  c.moveTo(a.cx - a.eyeGap + r * 0.9, a.eyeY - 1);
  c.lineTo(a.cx + a.eyeGap - r * 0.9, a.eyeY - 1);
  c.stroke();
}

function drawNeck(k: Kit, id: string, a: Anchors) {
  const c = k.ctx;
  const item = itemById(id);
  const [c1, c2] = item?.colors ?? ['#FF6F6F', '#FFD34D'];
  const x = a.cx;
  const y = a.neckY;
  const w = a.neckW;
  const line = k.pal.line;
  switch (id) {
    case 'neck-bell':
    case 'neck-heart':
      part(k, (p) => {
        p.moveTo(x - w, y - 2);
        p.quadraticCurveTo(x, y + 6, x + w, y - 2);
        p.lineTo(x + w, y + 2);
        p.quadraticCurveTo(x, y + 10, x - w, y + 2);
        p.closePath();
      }, c1, line, 1.4);
      if (id === 'neck-bell') part(k, ellipsePath(x, y + 9, 4, 4), c2, darken(c2, 0.4), 1.4);
      else {
        c.fillStyle = c1;
        heartPath(c, x, y + 9, 4.5, true);
        c.strokeStyle = line;
        c.lineWidth = 1.2;
        c.stroke();
      }
      break;
    case 'neck-scarf':
      part(k, (p) => {
        p.moveTo(x - w, y - 3);
        p.quadraticCurveTo(x, y + 6, x + w, y - 3);
        p.lineTo(x + w, y + 4);
        p.quadraticCurveTo(x, y + 13, x - w, y + 4);
        p.closePath();
      }, c1, line, 1.4);
      part(k, (p) => p.rect(x + w * 0.4, y + 3, 7, 16), c1, line, 1.4);
      c.fillStyle = c2;
      c.fillRect(x + w * 0.4, y + 9, 7, 3);
      break;
    case 'neck-bowtie':
      for (const side of [-1, 1]) part(k, (p) => {
        p.moveTo(x, y + 3);
        p.lineTo(x + side * 10, y - 3);
        p.lineTo(x + side * 10, y + 9);
        p.closePath();
      }, c1, line, 1.4);
      part(k, ellipsePath(x, y + 3, 3, 3), darken(c1, 0.2), line, 1.2);
      break;
    case 'neck-bandana':
      part(k, (p) => {
        p.moveTo(x - w, y - 2);
        p.quadraticCurveTo(x, y + 4, x + w, y - 2);
        p.lineTo(x, y + 16);
        p.closePath();
      }, c1, line, 1.4);
      c.fillStyle = c2;
      for (const [dx, dy] of [[-6, 3], [5, 4], [0, 9]]) {
        c.beginPath();
        c.arc(x + dx, y + dy, 1.4, 0, TAU);
        c.fill();
      }
      break;
    case 'neck-lei':
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const px = x - w + t * w * 2;
        const py = y + Math.sin(t * Math.PI) * 7;
        part(k, ellipsePath(px, py, 3.6, 3.6), i % 2 ? c1 : c2, null);
      }
      break;
  }
}

function drawOutfit(k: Kit, id: string, a: Anchors) {
  const c = k.ctx;
  const item = itemById(id);
  const [c1, c2] = item?.colors ?? ['#FF6F6F', '#FFFFFF'];
  c.save();
  c.beginPath();
  k.bodyPath!(c);
  c.clip();
  const top = a.neckY - 1;
  const bottom = 4;
  const L = -a.w;
  const W = a.w * 2;
  if (id === 'body-cape') {
    c.restore();
    part(k, (p) => {
      p.moveTo(a.cx - a.neckW, a.neckY);
      p.quadraticCurveTo(a.cx - a.neckW * 1.6, a.neckY + 20, a.cx - a.neckW * 1.3 + Math.sin(k.t * 3) * 2, 0);
      p.lineTo(a.cx - a.neckW * 0.5, 0);
      p.closePath();
    }, c1, k.pal.line, 1.4);
    return;
  }
  c.fillStyle = c1;
  c.fillRect(L, top, W, bottom - top);
  switch (id) {
    case 'body-sweater':
    case 'sleep-pjs':
      c.fillStyle = c2;
      for (let y = top + 5; y < bottom; y += 9) c.fillRect(L, y, W, 3.5);
      break;
    case 'body-raincoat':
      c.fillStyle = c2;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(a.cx, top + 7 + i * 7, 1.8, 0, TAU);
        c.fill();
      }
      break;
    case 'body-sailor':
      c.fillStyle = c2;
      c.beginPath();
      c.moveTo(a.cx - a.neckW, top);
      c.lineTo(a.cx, top + 12);
      c.lineTo(a.cx + a.neckW, top);
      c.lineTo(a.cx + a.neckW, top + 4);
      c.lineTo(a.cx, top + 16);
      c.lineTo(a.cx - a.neckW, top + 4);
      c.fill();
      break;
    case 'body-dungarees':
      c.fillStyle = darken(c1, 0.15);
      c.fillRect(L, top + 8, W, 2);
      c.fillStyle = c2;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(a.cx + side * a.neckW * 0.5, top + 4, 2, 0, TAU);
        c.fill();
      }
      break;
  }
  c.restore();
  // hem line
  c.save();
  c.beginPath();
  k.bodyPath!(c);
  c.clip();
  c.strokeStyle = darken(c1, 0.3);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(L, top);
  c.lineTo(L + W, top);
  c.stroke();
  c.restore();
}

function drawEffect(k: Kit, id: string, a: Anchors) {
  const c = k.ctx;
  const t = k.t * (k.pose.calm ? 0.4 : 1);
  const cy = a.top + a.h * 0.45;
  const n = k.pose.calm ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.35 + i / n) % 1;
    const x = a.cx + Math.sin(i * 2.4 + t) * a.w * 0.6;
    const y = cy + a.h * 0.4 - ph * a.h * 1.1;
    c.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
    switch (id) {
      case 'fx-sparkle':
        c.fillStyle = '#FFE27A';
        starPath(c, x, y, 3.5, true, 4, 0.35);
        break;
      case 'fx-hearts':
        c.fillStyle = '#FF7AA8';
        heartPath(c, x, y, 3.5, true);
        break;
      case 'fx-bubbles':
        c.strokeStyle = '#8EDBFF';
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(x, y, 3.5, 0, TAU);
        c.stroke();
        break;
      case 'fx-notes':
        c.fillStyle = '#B78CFF';
        c.beginPath();
        c.ellipse(x, y, 2.8, 2.2, -0.4, 0, TAU);
        c.fill();
        c.fillRect(x + 2, y - 9, 1.4, 9);
        break;
      case 'fx-rainbow': {
        const g = c.createRadialGradient(a.cx, cy, 4, a.cx, cy, a.w * 0.8);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.7, `hsla(${(t * 60) % 360},90%,70%,0.18)`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.globalAlpha = 1;
        c.fillStyle = g;
        c.beginPath();
        c.arc(a.cx, cy, a.w * 0.8, 0, TAU);
        c.fill();
        i = n;
        break;
      }
    }
  }
  c.globalAlpha = 1;
}

// ---- Eggs -------------------------------------------------------------------------------------

/** A speckled egg in the species' colours. `crack` 0..1 shows cracks as it is about to hatch. */
export function drawEgg(ctx: CanvasRenderingContext2D, species: string, look: Look, x: number, y: number, size: number, t: number, crack: number, calm: boolean) {
  const sp = speciesById(species);
  const pal = sp.palettes[look.palette] ?? sp.palettes[0];
  const u = size / 100;
  const wobble = (calm ? 0.02 : 0.05 + crack * 0.12) * Math.sin(t * (2 + crack * 10));
  ctx.save();
  ctx.fillStyle = 'rgba(40,30,60,0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y, 26 * u, 6 * u, 0, 0, TAU);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(wobble);
  ctx.scale(u, u);
  const path = (c: CanvasRenderingContext2D) => {
    c.moveTo(0, -78);
    c.bezierCurveTo(26, -78, 32, -30, 30, -18);
    c.bezierCurveTo(28, -4, 16, 0, 0, 0);
    c.bezierCurveTo(-16, 0, -28, -4, -30, -18);
    c.bezierCurveTo(-32, -30, -26, -78, 0, -78);
  };
  const g = ctx.createLinearGradient(0, -78, 0, 0);
  g.addColorStop(0, lighten(pal.belly, 0.3));
  g.addColorStop(1, pal.belly);
  ctx.beginPath();
  path(ctx);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.moveTo(-40, -30);
  for (let i = 0; i <= 8; i++) ctx.lineTo(-40 + i * 10, -30 + (i % 2 ? -8 : 0));
  ctx.lineTo(40, 10);
  ctx.lineTo(-40, 10);
  ctx.fill();
  ctx.fillStyle = pal.accent;
  for (const [dx, dy, r] of [[-12, -56, 5], [10, -62, 3.5], [14, -44, 4.5], [-6, -40, 3]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  path(ctx);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = pal.line;
  ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-12, -58, 4, 9, 0.4, 0, TAU);
  ctx.fill();
  if (crack > 0.05) {
    ctx.strokeStyle = darken(pal.line, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    const len = Math.min(1, crack) * 5;
    let px = -14;
    let py = -42;
    ctx.moveTo(px, py);
    for (let i = 0; i < len; i++) {
      px += 6;
      py += i % 2 ? 6 : -6;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}
