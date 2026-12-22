import type { Crop, Season } from '../engine/types';
import { darken, fluffPath, lighten, mix, starPath } from './kit';
import { type C, INK, TAU, drawSky, glow, rr, shape, skyColors, vgrad } from './scenery';

/**
 * The garden: hills, a picket fence, a tree with a swing, a vegetable bed with five plots, a
 * pond and a path. The sky follows the real local time and the planting follows the season.
 */

export interface GardenLayout {
  W: number;
  H: number;
  u: number;
  horizon: number;
  ground: number;
  size: number;
  tree: { x: number; y: number };
  /** Where the swing's ropes are tied, and how long they are. */
  swing: { x: number; y: number; len: number };
  patch: { x: number; y: number };
  plots: { x: number; y: number }[];
  pond: { x: number; y: number; rx: number; ry: number };
}

export function gardenLayout(W: number, H: number): GardenLayout {
  const u = Math.min(W / 470, H / 400);
  const tree = { x: W * 0.17, y: H * 0.66 };
  const patch = { x: W - 108 * u, y: H * 0.68 };
  return {
    W,
    H,
    u,
    horizon: H * 0.48,
    ground: H * 0.83,
    size: 175 * u,
    tree,
    swing: { x: tree.x + 66 * u, y: tree.y - 120 * u, len: 92 * u },
    patch,
    plots: Array.from({ length: 5 }, (_, i) => ({ x: patch.x + (-72 + i * 36) * u, y: patch.y - 8 * u })),
    pond: { x: W - 88 * u, y: H * 0.9, rx: 74 * u, ry: 22 * u },
  };
}

const LOOK = {
  spring: { near: '#8FD06F', far: '#B7E29A', tree: ['#FFB7D0', '#FF9DBF', '#FFD0E0'], dot: '#FF8FB4' },
  summer: { near: '#74C25B', far: '#A4D880', tree: ['#62B457', '#7CCB66', '#52A24B'], dot: '#FFD34D' },
  autumn: { near: '#C9B45A', far: '#E0CB7E', tree: ['#F08A3C', '#F5AE45', '#DB6A35'], dot: '#E86A3C' },
  winter: { near: '#EEF5FF', far: '#D3E3F8', tree: ['#F4F9FF', '#DFEBFB', '#FFFFFF'], dot: '#9CC3F0' },
} as const;

export interface PlotView {
  crop: Crop;
  growth: number;
  thirsty: boolean;
}

export interface GardenState {
  hour: number;
  season: Season;
  t: number;
  plots: (PlotView | null)[];
  /** Swing angle in radians. */
  swing: number;
  /** 0..1 strength of ripples from a splash. */
  splash: number;
}

/** A vegetable at any size, standing on (x, y). Also used on the plot buttons. */
export function drawCrop(c: C, crop: Crop, growth: number, x: number, y: number, u: number, t = 0) {
  const k = 0.25 + 0.75 * growth;
  const ripe = growth >= 1;
  const sway = Math.sin(t * 1.6 + x) * 0.05;
  const leaf = (dx: number, dy: number, rx: number, ry: number, r: number, col = '#69B558') => shape(c, col, () => c.ellipse(x + dx * u, y + dy * u, rx * u, ry * u, r + sway, 0, TAU), '#3F7A3A', 1.2);
  if (growth < 0.15) {
    for (const side of [-1, 1]) leaf(side * 3, -5, 2.4, 4.6, side * 0.8, '#8BCB74');
    return;
  }
  if (crop === 'corn') {
    c.strokeStyle = '#5FA653';
    c.lineWidth = 3.4 * u;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + sway * 40 * u, y - 46 * k * u);
    c.stroke();
    for (const [side, h] of [[-1, 0.25], [1, 0.45], [-1, 0.62]]) shape(c, '#7CC266', () => {
      const ly = y - 46 * k * h * u;
      c.moveTo(x, ly);
      c.quadraticCurveTo(x + side * 10 * k * u, ly - 14 * k * u, x + side * 17 * k * u, ly - 2 * u);
      c.quadraticCurveTo(x + side * 8 * k * u, ly - 5 * k * u, x, ly + 4 * u);
    }, '#3F7A3A', 1.2);
    if (growth > 0.7) shape(c, ripe ? '#FFD34D' : '#D8DE8A', () => c.ellipse(x + 2 * u, y - 36 * k * u, 5 * u, 11 * k * u, 0.12, 0, TAU), '#B07A1E', 1.4);
  } else if (crop === 'strawberry') {
    for (const [dx, dy, r] of [[-9, -7, -0.9], [9, -7, 0.9], [-4, -12, -0.3], [5, -12, 0.4]]) leaf(dx * k, dy * k, 5 * k, 7 * k, r);
    if (growth > 0.6) for (const [dx, dy] of [[-8, -3], [7, -2], [0, -7]]) {
      shape(c, ripe ? '#F2445E' : '#F3E3B5', () => c.ellipse(x + dx * u, y + dy * u, 4.6 * u, 5.4 * u, 0, 0, TAU), ripe ? '#9C2440' : '#B7A36B', 1.3);
      if (!ripe) continue;
      c.fillStyle = '#FFE7A0';
      for (const [sx, sy] of [[-1.6, -1], [1.6, 0], [0, 2.2]]) c.fillRect(x + (dx + sx) * u, y + (dy + sy) * u, u, u * 1.4);
    }
  } else {
    if (growth > 0.5) shape(c, '#FF9A4A', () => c.ellipse(x, y - 1 * u, 7.5 * k * u, 7 * k * u, 0, 0, TAU), '#C2662A', 1.4);
    for (const r of [-0.55, 0, 0.55]) leaf(r * 15 * k, -6 - 13 * k, 3.6, 13 * k, r);
  }
  if (ripe) {
    const p = (t * 0.6 + x * 0.01) % 1;
    c.globalAlpha = Math.sin(p * Math.PI);
    c.fillStyle = '#FFF3B0';
    starPath(c, x + 12 * u, y - 34 * u - p * 6 * u, 4.5 * u, true, 4, 0.35);
    c.globalAlpha = 1;
  }
}

/** `far` is the sky, hills, fence, lawn and path; `near` is everything that moves or changes. */
export function drawGarden(c: C, L: GardenLayout, s: GardenState, part: 'all' | 'far' | 'near' = 'all') {
  if (part !== 'near') drawFar(c, L, s);
  if (part !== 'far') drawNear(c, L, s);
}

function drawFar(c: C, L: GardenLayout, s: GardenState) {
  const { W, H, u, horizon: hz } = L;
  const look = LOOK[s.season];
  const winter = s.season === 'winter';
  const { t } = s;
  const sky = skyColors(s.hour);
  drawSky(c, s.hour, t, 0, 0, W, hz * 1.2, u * 1.4);
  for (const [cx, rx, ry, col] of [[0.15, 0.5, 0.2, mix(look.far, sky.bottom, 0.45)], [0.8, 0.55, 0.25, mix(look.far, sky.bottom, 0.25)], [0.45, 0.6, 0.12, look.far]] as [number, number, number, string][]) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(W * cx, hz + H * 0.06, W * rx, H * ry, 0, 0, TAU);
    c.fill();
  }
  for (let x = -6 * u; x < W; x += 24 * u) shape(c, '#FFFDF6', () => {
    c.moveTo(x, hz + 26 * u);
    c.lineTo(x, hz - 12 * u);
    c.lineTo(x + 7 * u, hz - 22 * u);
    c.lineTo(x + 14 * u, hz - 12 * u);
    c.lineTo(x + 14 * u, hz + 26 * u);
    c.closePath();
  }, 'rgba(120,90,110,0.45)', 1.4);
  shape(c, '#FFFDF6', () => c.rect(0, hz - 2 * u, W, 7 * u), 'rgba(120,90,110,0.35)', 1.2);
  // lawn
  c.fillStyle = vgrad(c, hz + 18 * u, H, mix(look.near, look.far, 0.5), look.near);
  c.beginPath();
  c.moveTo(0, hz + 20 * u);
  c.quadraticCurveTo(W / 2, hz + 8 * u, W, hz + 20 * u);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  c.strokeStyle = winter ? 'rgba(150,180,220,0.4)' : darken(look.near, 0.16);
  c.lineWidth = 1.8 * u;
  c.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = (((i * 137) % 997) / 997) * W;
    const y = hz + 34 * u + (((i * 71) % 499) / 499) * (H - hz - 40 * u);
    c.beginPath();
    c.moveTo(x - 3 * u, y - 5 * u);
    c.lineTo(x, y);
    c.lineTo(x + 2 * u + Math.sin(t * 1.5 + x) * 1.5 * u, y - 7 * u);
    c.stroke();
  }
  for (const [px, py, r] of [[0.47, 0.97, 30], [0.43, 0.87, 25], [0.47, 0.78, 20], [0.43, 0.7, 16], [0.46, 0.63, 12]]) shape(c, winter ? '#DDE5F0' : '#EBD6B2', () => c.ellipse(W * px, H * py, r * 1.5 * u, r * 0.5 * u, 0, 0, TAU), 'rgba(130,95,70,0.35)', 1.6);

}

function drawNear(c: C, L: GardenLayout, s: GardenState) {
  const { W, H, u } = L;
  const look = LOOK[s.season];
  const winter = s.season === 'winter';
  const { t } = s;
  drawTree(c, L, s);

  // vegetable bed
  const { x: bx, y: by } = L.patch;
  shape(c, vgrad(c, by - 14 * u, by + 30 * u, '#BC8556', '#9C683F'), () => rr(c, bx - 98 * u, by - 14 * u, 196 * u, 42 * u, 9 * u));
  shape(c, '#7B5138', () => rr(c, bx - 91 * u, by - 19 * u, 182 * u, 28 * u, 9 * u), '#5B3A28', 1.6);
  L.plots.forEach((at, i) => {
    const p = s.plots[i];
    shape(c, p && !p.thirsty ? '#5A3826' : '#94684A', () => c.ellipse(at.x, at.y + 2 * u, 15 * u, 6 * u, 0, 0, TAU), null);
    if (!p) {
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const dx of [-5, 0, 5]) c.fillRect(at.x + dx * u - u, at.y + u, 2 * u, 2 * u);
      return;
    }
    drawCrop(c, p.crop, p.growth, at.x, at.y + 2 * u, u, t);
    if (p.thirsty) {
      const dy = at.y - (p.crop === 'corn' ? 58 : 34) * u + Math.sin(t * 3 + i) * 2 * u;
      shape(c, '#7CC8FF', () => {
        c.moveTo(at.x, dy - 8 * u);
        c.bezierCurveTo(at.x + 8 * u, dy + 2 * u, at.x + 5 * u, dy + 7 * u, at.x, dy + 7 * u);
        c.bezierCurveTo(at.x - 5 * u, dy + 7 * u, at.x - 8 * u, dy + 2 * u, at.x, dy - 8 * u);
      }, '#2F7FB8', 1.6);
    }
  });

  // pond
  const { x: px, y: py, rx, ry } = L.pond;
  shape(c, winter ? '#CFE6FA' : vgrad(c, py - ry, py + ry, '#8FD8F2', '#54AEDB'), () => c.ellipse(px, py, rx, ry, 0, 0, TAU), winter ? '#DDE5F0' : '#EBD6B2', 7 * u);
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 1.8 * u;
  for (let i = 0; i < (s.splash > 0 ? 3 : 1); i++) {
    const k = (t * (s.splash > 0 ? 1.2 : 0.3) + i * 0.33) % 1;
    c.globalAlpha = (1 - k) * (s.splash > 0 ? s.splash : 0.8);
    c.beginPath();
    c.ellipse(px - 10 * u, py, rx * 0.75 * k, ry * 0.75 * k, 0, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1;
  // flowers
  for (let i = 0; i < 12; i++) {
    const fx = (((i * 211 + 40) % 997) / 997) * W;
    const fy = H * (0.79 + ((i * 47) % 19) / 100);
    if (Math.abs(fx - W * 0.45) < 50 * u || fx > L.pond.x - rx - 12 * u) continue;
    c.strokeStyle = '#4F8F47';
    c.lineWidth = 2 * u;
    c.beginPath();
    c.moveTo(fx, fy);
    c.lineTo(fx, fy - 12 * u);
    c.stroke();
    for (let j = 0; j < 5; j++) shape(c, [look.dot, '#FFFFFF', '#B79CF2'][i % 3], () => c.arc(fx + Math.cos(j * 1.257) * 4 * u, fy - 14 * u + Math.sin(j * 1.257) * 4 * u, 3.3 * u, 0, TAU), winter ? 'rgba(120,140,190,0.4)' : null, 1);
    shape(c, '#FFD34D', () => c.arc(fx, fy - 14 * u, 2.4 * u, 0, TAU), null);
  }
}

function drawTree(c: C, L: GardenLayout, s: GardenState) {
  const { u } = L;
  const { x: tx, y: ty } = L.tree;
  const look = LOOK[s.season];
  c.fillStyle = 'rgba(50,40,70,0.16)';
  c.beginPath();
  c.ellipse(tx + 10 * u, ty + 2 * u, 84 * u, 14 * u, 0, 0, TAU);
  c.fill();
  // branch for the swing, then the trunk
  shape(c, '#A56F47', () => rr(c, tx, L.swing.y - 6 * u, L.swing.x - tx + 24 * u, 9 * u, 4 * u));
  shape(c, '#B07A50', () => {
    c.moveTo(tx - 17 * u, ty);
    c.quadraticCurveTo(tx - 8 * u, ty - 60 * u, tx - 12 * u, ty - 115 * u);
    c.lineTo(tx + 12 * u, ty - 115 * u);
    c.quadraticCurveTo(tx + 8 * u, ty - 60 * u, tx + 20 * u, ty);
    c.closePath();
  });
  c.save();
  c.translate(L.swing.x, L.swing.y);
  c.rotate(s.swing);
  c.strokeStyle = '#8E6A4A';
  c.lineWidth = 2.6 * u;
  for (const dx of [-17, 17]) {
    c.beginPath();
    c.moveTo(dx * u, 0);
    c.lineTo(dx * u, L.swing.len);
    c.stroke();
  }
  shape(c, '#FF9F6B', () => rr(c, -24 * u, L.swing.len - 3 * u, 48 * u, 9 * u, 4 * u));
  c.restore();
  for (const [dx, dy, r, i] of [[-46, -130, 42, 2], [46, -142, 42, 0], [0, -176, 52, 1], [-16, -130, 38, 0], [26, -156, 32, 1]]) {
    const col = look.tree[i];
    shape(c, vgrad(c, ty + (dy - r) * u, ty + (dy + r) * u, lighten(col, 0.18), col), () => fluffPath(tx + dx * u, ty + (dy + Math.sin(s.t + i) * 1.2) * u, r * u, r * 0.86 * u, 13, 4 * u)(c), darken(col, s.season === 'winter' ? 0.12 : 0.16), 1.5 * u);
  }
}

/** Evening light, petals, leaves or snow, butterflies and fireflies, in front of everything. */
export function drawGardenFront(c: C, L: GardenLayout, s: GardenState, calm: boolean) {
  const { W, H, u } = L;
  const { t } = s;
  const night = skyColors(s.hour).night;
  if (night > 0.05) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = Math.min(1, night);
    c.fillStyle = vgrad(c, H * 0.26, H * 0.5, '#FFFFFF', '#8089DA');
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  const winter = s.season === 'winter';
  if (s.season !== 'summer') for (let i = 0; i < (winter ? 40 : 14) / (calm ? 2 : 1); i++) {
    const y = ((t * (18 + (i % 5) * 5) * u + i * 61 * u) % (H + 20)) - 10;
    const x = ((((i * 173) % 997) / 997) * W + Math.sin(t + i) * 18 * u + W) % W;
    c.fillStyle = winter ? '#FFFFFF' : LOOK[s.season].tree[i % 3];
    c.beginPath();
    if (winter) c.arc(x, y, (1.8 + (i % 3)) * u, 0, TAU);
    else c.ellipse(x, y, 5 * u, 2.8 * u, t * 1.5 + i, 0, TAU);
    c.fill();
  }
  if (night > 0.6) for (let i = 0; i < 9; i++) glow(c, W * (0.1 + i * 0.1) + Math.sin(t * 0.6 + i) * 20 * u, H * (0.6 + (i % 4) * 0.09) + Math.cos(t * 0.8 + i) * 12 * u, 14 * u, '255,240,130', 0.5 + 0.5 * Math.sin(t * 2 + i * 2));
  else if (s.season === 'spring' || s.season === 'summer') for (let i = 0; i < 3; i++) drawButterfly(c, W * (0.36 + i * 0.16) + Math.sin(t * 0.7 + i * 2) * 50 * u, H * (0.4 + i * 0.05) + Math.sin(t * 1.3 + i) * 22 * u, u, ['#FFB648', '#7FC4EE', '#FF8FB4'][i], t * 9 + i);
}

export function drawButterfly(c: C, x: number, y: number, u: number, col: string, phase: number) {
  const f = Math.abs(Math.sin(phase)) * 0.75 + 0.25;
  for (const d of [-1, 1]) {
    shape(c, col, () => c.ellipse(x + d * 7 * f * u, y - 4 * u, 8 * f * u, 9 * u, d * 0.4, 0, TAU), darken(col, 0.3), 1.3);
    shape(c, lighten(col, 0.25), () => c.ellipse(x + d * 5.5 * f * u, y + 6.5 * u, 5.5 * f * u, 5.5 * u, 0, 0, TAU), darken(col, 0.3), 1.3);
  }
  shape(c, INK, () => c.ellipse(x, y, 1.8 * u, 9 * u, 0, 0, TAU), null);
}
