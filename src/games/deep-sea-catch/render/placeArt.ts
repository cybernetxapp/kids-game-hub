import { mulberry32 } from '../engine/rng';
import { rgba, shade } from './color';
import { TAU, oval, shape, vgrad, type Draw } from './drawKit';
import type { Ctx } from './fishKit';
import { spark } from './props';

/**
 * Scenery for the places beyond the open ocean: skies above the water, the lost city's
 * skyline, and the ice, columns, urns and lamps found on the way down. Skies and skylines are
 * drawn in pixels; props are drawn about 1 unit wide, like the creatures.
 */

// ---------------------------------------------------------------------------- skies

/** Frozen Bay: northern lights over snowy peaks, with icebergs. `u` is a handy size in pixels. */
export function frozenSky(c: Ctx, w: number, sea: number, u: number, t: number): void {
  c.fillStyle = vgrad(c, sea - u * 5, sea, '#1D3170', '#4E78C4', '#F2C4DC');
  c.fillRect(-10, -10, w + 20, sea + 10);
  const h = u * 4.2;
  const y0 = sea - u * 4.8;
  for (let k = 0; k < 3; k++) {
    const col = ['#5CFFC8', '#7FE7FF', '#C79BFF'][k];
    c.fillStyle = vgrad(c, y0, y0 + h, rgba(col, 0), rgba(col, 0.42), rgba(col, 0));
    c.beginPath();
    for (let x = -10; x <= w + 12; x += 12) c.lineTo(x, y0 + h * (0.12 + k * 0.1) + Math.sin(x * 0.008 + t * 0.5 + k * 2) * h * 0.14);
    for (let x = w + 12; x >= -12; x -= 12) c.lineTo(x, y0 + h * (0.55 + k * 0.1) + Math.sin(x * 0.008 + t * 0.5 + k * 2) * h * 0.14);
    c.fill();
  }
  for (const [k, col] of [[0, '#9DB5E2'], [1, '#D5E2F7']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-10, sea);
    for (let i = 0; i <= 9; i++) c.lineTo((i / 9) * (w + 20) - 10, sea - u * (i % 2 ? 0.3 + k * 0.1 : 1.1 - k * 0.45 + ((i * 7) % 3) * 0.12));
    c.lineTo(w + 10, sea);
    c.fill();
  }
  for (const [x, s] of [[0.1, 0.75], [0.9, 0.95]] as const) {
    const X = (k: number) => x * w + k * s * u;
    const Y = (k: number) => sea + k * s * u;
    c.fillStyle = vgrad(c, Y(-1.3), sea, '#FFFFFF', '#E4F4FF', '#A9DDF2');
    c.beginPath();
    for (const [a, b] of [[-1.5, 0.1], [-1.2, -0.65], [-0.5, -0.85], [-0.1, -1.3], [0.45, -0.75], [1, -0.6], [1.35, 0.1]]) c.lineTo(X(a), Y(b));
    c.fill();
    c.fillStyle = 'rgba(110,180,220,.4)';
    c.beginPath();
    for (const [a, b] of [[-0.1, -1.3], [0.45, -0.75], [1, -0.6], [1.35, 0.1], [0.35, 0.1], [0.1, -0.6]]) c.lineTo(X(a), Y(b));
    c.fill();
  }
  // gentle snowfall
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 36; i++) {
    const r = mulberry32(i * 77 + 5);
    const x = (((r() * w + Math.sin(t * 0.6 + i) * 14) % w) + w) % w;
    const y = (r() * sea + t * (9 + r() * 12)) % Math.max(1, sea);
    c.beginPath();
    c.arc(x, y, 1 + r() * 1.8, 0, TAU);
    c.fill();
  }
}

/** Sunken City: a golden evening, with the tallest towers still poking out of the sea. */
export function citySky(c: Ctx, w: number, sea: number, u: number, t: number): void {
  c.fillStyle = vgrad(c, sea - u * 5, sea, '#5B4E9E', '#E88AA0', '#FFD9A0');
  c.fillRect(-10, -10, w + 20, sea + 10);
  const sx = w * 0.8;
  const g = c.createRadialGradient(sx, sea, 0, sx, sea, u * 3.4);
  g.addColorStop(0, 'rgba(255,240,190,.95)');
  g.addColorStop(0.25, 'rgba(255,220,150,.5)');
  g.addColorStop(1, 'rgba(255,200,140,0)');
  c.fillStyle = g;
  c.fillRect(-10, -10, w + 20, sea + 10);
  c.fillStyle = '#FFF0C0';
  c.beginPath();
  c.arc(sx, sea, u * 0.75, Math.PI, 0);
  c.fill();
  for (let i = 0; i < 5; i++) {
    const x = (((i * 0.27 * w + t * (3 + i)) % (w + u * 4)) + w + u * 4) % (w + u * 4) - u * 2;
    const y = sea - u * (2.1 + (i % 3) * 0.7);
    c.fillStyle = 'rgba(255,236,224,.6)';
    for (const [dx, rx] of [[0, 0.9], [0.6, 0.6], [-0.6, 0.55]]) {
      c.beginPath();
      c.ellipse(x + dx * u, y, rx * u, u * 0.15, 0, 0, TAU);
      c.fill();
    }
  }
  for (const [x, k, h] of [[0.05, 0.9, 1.2], [0.15, 0.6, 0.7], [0.9, 0.8, 1], [0.99, 0.6, 1.4]]) tower(c, x * w, sea + 4, u * k, u * h, '#7C5C8E', t, 0.9);
  // gulls
  c.strokeStyle = '#5B4E7E';
  c.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const x = w * (0.3 + i * 0.07) + Math.sin(t * 0.3 + i) * 20;
    const y = sea - u * (2.6 + i * 0.25);
    const f = Math.sin(t * 5 + i) * 4;
    c.beginPath();
    c.moveTo(x - 9, y - f);
    c.quadraticCurveTo(x - 4, y - 5, x, y);
    c.quadraticCurveTo(x + 4, y - 5, x + 9, y - f);
    c.stroke();
  }
}

/** A domed tower with windows that glow on and off. `lit` 0 = dark windows. */
export function tower(c: Ctx, x: number, base: number, k: number, h: number, col: string, t: number, lit: number): void {
  c.fillStyle = col;
  c.fillRect(x - k / 2, base - h, k, h);
  c.beginPath();
  c.arc(x, base - h, k * 0.5, Math.PI, 0);
  c.fill();
  c.fillRect(x - k * 0.035, base - h - k * 0.85, k * 0.07, k * 0.45);
  c.fillRect(x - k * 0.6, base - h, k * 1.2, k * 0.11);
  if (!lit) return;
  const rows = Math.min(14, Math.floor(h / (k * 0.5)) - 1);
  for (let r = 0; r < rows; r++) {
    for (const s of [-0.2, 0.2]) {
      c.fillStyle = rgba('#FFE28A', lit * (0.25 + 0.55 * Math.max(0, Math.sin(t * 0.7 + r * 2.3 + k + s * 9))));
      const X = x + s * k;
      const Y = base - h + k * (0.42 + r * 0.5);
      c.beginPath();
      c.arc(X, Y, k * 0.08, Math.PI, 0);
      c.rect(X - k * 0.08, Y, k * 0.16, k * 0.14);
      c.fill();
    }
  }
}

// ---------------------------------------------------------------------------- props

/** A floating lump of clear ice, filling a circle of radius 0.5. */
export const iceberg: Draw = (c, t) => {
  const line = '#4C93BE';
  const pts = [[-0.34, -0.36], [0.02, -0.5], [0.34, -0.34], [0.5, -0.02], [0.36, 0.34], [0.02, 0.5], [-0.32, 0.36], [-0.5, 0.0]];
  shape(c, () => {
    pts.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, vgrad(c, -0.5, 0.5, '#FFFFFF', '#CDEFFC', '#7CC4E6'), line, 0.02);
  const face = (f: number[][], col: string) => shape(c, () => {
    f.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, col);
  face([[-0.34, -0.36], [0.02, -0.5], [-0.06, -0.12], [-0.5, 0]], 'rgba(255,255,255,.75)');
  face([[0.34, -0.34], [0.5, -0.02], [0.36, 0.34], [0.1, 0.06]], 'rgba(70,150,205,.28)');
  face([[-0.06, -0.12], [0.1, 0.06], [0.02, 0.5], [-0.32, 0.36]], 'rgba(255,255,255,.3)');
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 0.014;
  c.beginPath();
  for (const [a, b] of [[[-0.06, -0.12], [0.02, -0.5]], [[-0.06, -0.12], [0.1, 0.06]], [[0.1, 0.06], [0.34, -0.34]], [[0.1, 0.06], [0.02, 0.5]], [[-0.06, -0.12], [-0.5, 0]]]) {
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
  }
  c.stroke();
  spark(c, -0.22, -0.26, 0.09 * Math.max(0, Math.sin(t * 2)));
  spark(c, 0.2, 0.2, 0.06 * Math.max(0, Math.sin(t * 2 + 2)));
};

/** A fallen marble column, 2.7 long and 1 thick, lying along x. */
export const fallenColumn: Draw = (c) => {
  const line = '#56706E';
  const g = vgrad(c, -0.5, 0.5, '#FFFDF2', '#E9E1C8', '#B4B8A4', '#7E968F');
  shape(c, () => c.roundRect(-1.1, -0.4, 2.1, 0.8, 0.05), g, line, 0.04);
  c.strokeStyle = 'rgba(70,100,100,.4)';
  c.lineWidth = 0.035;
  for (const y of [-0.22, -0.02, 0.18]) {
    c.beginPath();
    c.moveTo(-0.95, y);
    c.lineTo(0.95, y);
    c.stroke();
  }
  shape(c, () => c.roundRect(-1.35, -0.5, 0.36, 1, 0.1), g, line, 0.04);
  // snapped end
  shape(c, () => {
    c.moveTo(0.95, -0.4);
    for (const [x, y] of [[1.25, -0.3], [1.1, -0.1], [1.34, 0.05], [1.12, 0.22], [1.2, 0.38], [0.95, 0.4]]) c.lineTo(x, y);
    c.closePath();
  }, g, line, 0.04);
  for (let i = 0; i < 7; i++) oval(c, -0.75 + i * 0.2, -0.42 - (i % 2) * 0.05, 0.15, 0.085, i % 2 ? '#6CC87C' : '#4FA86A');
};

/** Broken standing column for the city's ledges. */
export const ruin: Draw = (c) => {
  const g = c.createLinearGradient(-0.2, 0, 0.2, 0);
  ['#FFF8E4', '#E2DABF', '#A9AF9C', '#6F8C88'].forEach((q, i) => g.addColorStop(i / 3, q));
  shape(c, () => {
    for (const [x, y] of [[-0.17, 0], [-0.17, -0.95], [-0.05, -1.12], [0.04, -0.98], [0.17, -1.05], [0.17, 0]]) c.lineTo(x, y);
    c.closePath();
  }, g, '#56706E', 0.02);
  c.strokeStyle = 'rgba(70,100,100,.4)';
  c.lineWidth = 0.02;
  for (const x of [-0.08, 0.01, 0.1]) {
    c.beginPath();
    c.moveTo(x, -0.88);
    c.lineTo(x, -0.1);
    c.stroke();
  }
  shape(c, () => c.roundRect(-0.25, -0.12, 0.5, 0.16, 0.04), g, '#56706E', 0.02);
  for (let i = 0; i < 4; i++) oval(c, -0.18 + i * 0.11, -0.1 + (i % 2) * 0.03, 0.08, 0.04, '#4FA86A');
};

export const urn: Draw = (c) => {
  shape(c, () => {
    c.moveTo(-0.14, -0.56);
    c.lineTo(0.14, -0.56);
    c.bezierCurveTo(0.34, -0.38, 0.2, -0.06, 0.1, 0);
    c.lineTo(-0.1, 0);
    c.bezierCurveTo(-0.2, -0.06, -0.34, -0.38, -0.14, -0.56);
    c.closePath();
  }, vgrad(c, -0.56, 0, '#E58C5A', '#A84F28'), '#6B2E14', 0.02);
  shape(c, () => c.roundRect(-0.17, -0.62, 0.34, 0.09, 0.03), '#F0A070', '#6B2E14', 0.016);
  c.strokeStyle = '#FFE0A8';
  c.lineWidth = 0.03;
  c.beginPath();
  for (let i = 0; i <= 8; i++) c.lineTo(-0.2 + i * 0.05, -0.34 + (i % 2) * 0.06);
  c.stroke();
};

/** A street lamp that still glows. The glow itself is added by the renderer. */
export const lamp: Draw = (c, t) => {
  c.strokeStyle = '#2A4A50';
  c.lineWidth = 0.05;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -1);
  c.stroke();
  shape(c, () => c.roundRect(-0.1, -0.05, 0.2, 0.07, 0.02), '#2A4A50');
  const on = 0.75 + 0.25 * Math.sin(t * 2.3);
  shape(c, () => {
    c.moveTo(-0.09, -1);
    c.lineTo(0.09, -1);
    c.lineTo(0.13, -1.28);
    c.lineTo(-0.13, -1.28);
    c.closePath();
  }, rgba('#FFE28A', on), '#2A4A50', 0.025);
  shape(c, () => {
    c.moveTo(-0.17, -1.28);
    c.lineTo(0, -1.42);
    c.lineTo(0.17, -1.28);
    c.closePath();
  }, '#2A4A50');
};

/** A cluster of ice crystals growing from a ledge. */
export const icicles: Draw = (c) => {
  for (const [x, h, w, a] of [[-0.24, 0.55, 0.1, -0.22], [0.22, 0.65, 0.11, 0.2], [-0.02, 1, 0.14, -0.03]] as const) {
    c.save();
    c.translate(x, 0);
    c.rotate(a);
    shape(c, () => {
      for (const [X, Y] of [[-w, 0], [-w * 0.8, -h * 0.75], [0, -h], [w * 0.85, -h * 0.7], [w, 0]]) c.lineTo(X, Y);
      c.closePath();
    }, vgrad(c, -h, 0, '#FFFFFF', '#BDEBFF', '#7CC4E6'), '#5AA6D0', 0.016);
    shape(c, () => {
      for (const [X, Y] of [[0, 0], [0, -h], [w * 0.85, -h * 0.7], [w, 0]]) c.lineTo(X, Y);
      c.closePath();
    }, 'rgba(70,150,205,.28)');
    c.restore();
  }
};

/** A drift of snow on a ledge, sometimes with a little snowman. */
export const snowLedge = (c: Ctx, _t: number, snowman = false): void => {
  oval(c, 0, 0, 0.62, 0.17, vgrad(c, -0.17, 0.17, '#FFFFFF', '#CDEBFA'));
  oval(c, -0.25, -0.08, 0.26, 0.13, '#FFFFFF');
  oval(c, 0.24, -0.06, 0.22, 0.1, '#F4FBFF');
  if (!snowman) return;
  const line = '#9CC3DC';
  oval(c, 0, -0.24, 0.17, 0.16, vgrad(c, -0.4, -0.08, '#FFFFFF', '#DDF0FB'), line, 0, 0.014);
  oval(c, 0, -0.47, 0.125, 0.12, vgrad(c, -0.6, -0.35, '#FFFFFF', '#E6F5FD'), line, 0, 0.014);
  for (const x of [-0.045, 0.045]) oval(c, x, -0.49, 0.016, 0.02, '#1E2948');
  shape(c, () => {
    c.moveTo(0, -0.465);
    c.lineTo(0.11, -0.445);
    c.lineTo(0, -0.43);
    c.closePath();
  }, '#FF8A3C');
  shape(c, () => c.roundRect(-0.125, -0.385, 0.25, 0.06, 0.03), '#E0475B');
  shape(c, () => c.roundRect(0.05, -0.36, 0.06, 0.14, 0.02), shade('#E0475B', -0.15));
};
