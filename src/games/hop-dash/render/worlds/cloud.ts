import type { Theme } from '../themes';
import { circle, drawGlow, ellipse, roundRect, starPath, type Ctx } from '../draw';
import { wrap, spread, haze, puffs, tree, drift, cloud as puffyCloud } from '../scenery';

/** Cloud Castle */
function castle(c: Ctx, x: number, y: number, s: number) {
  const tower = (dx: number, w: number, h: number, roof: string) => {
    const X = x + dx * s,
      W = w * s,
      H = h * s;
    const g = c.createLinearGradient(X - W, 0, X + W, 0);
    g.addColorStop(0, '#D9C6F2');
    g.addColorStop(1, '#FFF8FF');
    c.fillStyle = g;
    c.fillRect(X - W, y - H, W * 2, H);
    c.fillStyle = roof;
    c.beginPath();
    c.moveTo(X - W * 1.3, y - H);
    c.quadraticCurveTo(X - W * 0.2, y - H - W * 1.4, X, y - H - W * 3);
    c.quadraticCurveTo(X + W * 0.2, y - H - W * 1.4, X + W * 1.3, y - H);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.beginPath();
    c.moveTo(X, y - H - W * 3);
    c.quadraticCurveTo(X + W * 0.2, y - H - W * 1.4, X + W * 1.3, y - H);
    c.lineTo(X + W * 0.3, y - H);
    c.fill();
    c.fillStyle = '#FFE08A';
    roundRect(c, X - W * 0.26, y - H + W * 0.5, W * 0.52, W * 0.9, W * 0.26);
    c.fill();
    c.strokeStyle = '#C9A0E0';
    c.lineWidth = s * 0.03;
    c.beginPath();
    c.moveTo(X, y - H - W * 3);
    c.lineTo(X, y - H - W * 4);
    c.stroke();
    c.fillStyle = '#FF8FB8';
    c.beginPath();
    c.moveTo(X, y - H - W * 4);
    c.lineTo(X + W * 0.9, y - H - W * 3.7);
    c.lineTo(X, y - H - W * 3.4);
    c.fill();
  };
  tower(-0.95, 0.22, 1.3, '#8FB8F5');
  tower(0.95, 0.22, 1.5, '#8FB8F5');
  tower(-0.45, 0.24, 1.9, '#F59CC4');
  tower(0.45, 0.24, 1.7, '#F59CC4');
  tower(0, 0.3, 2.3, '#A98CF0');
  c.fillStyle = '#F7ECFF';
  c.fillRect(x - s * 1.1, y - s * 0.8, s * 2.2, s * 0.9);
  for (let k = 0; k < 7; k++) c.fillRect(x - s * 1.1 + k * s * 0.34, y - s * 0.94, s * 0.18, s * 0.16);
  c.fillStyle = '#B79CE8';
  roundRect(c, x - s * 0.24, y - s * 0.56, s * 0.48, s * 0.7, s * 0.24);
  c.fill();
}
const CB: Array<[number, number, number]> = [
  [-1.6, 0.3, 0.6],
  [-0.8, 0, 0.85],
  [0.1, -0.16, 1],
  [1, 0.06, 0.8],
  [1.7, 0.34, 0.55],
];
export const cloud: Theme = {
  id: 'cloud',
  bobber: 'raincloud',
  glow: '#FFF6D0',
  accent: '#FF86B8',
  particles: ['#FFFFFF', '#FFC0DC', '#BFE4FF', '#FFE79A', '#CDB8FF'],
  ink: '#4B3A86',
  sky: [
    [0, '#6FB6FF'],
    [0.45, '#B9D6FF'],
    [0.75, '#FFD6EC'],
    [1, '#FFF0D6'],
  ],
  ground: { edge: 'cloud', top: '#FFFFFF', topDark: '#CBB8F2', lit: '#FFFFFF', body: '#F2DDFA', bodyDark: '#A88CDD', speck: '#FFFFFF', bury: 'none' },
  block: { kind: 'castle', fill: '#FFF3FF', fillDark: '#CDB4EE', top: '#FF9CC6', topDark: '#DB6BA0', edge: '#6A4DA8' },
  spike: { fill: '#8C7BF2', fillDark: '#4632A8', tip: '#CFC6FF', edge: '#2E1F73', kind: 'storm' },
  platform: { fill: '#FFFFFF', edge: '#B79CE8' },
  pad: { cap: '#7FB8FF', spots: '#FFFFFF', stem: '#FFF1E0' },
  pit: { far: '#CFE4FF', deep: '#7FB0F2', lit: '#FFFFFF', kind: 'sky' },
  layers: [
    {
      parallax: 0.03,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 5, 401, 0.6)) {
          const s = u * (0.7 + p.b * 0.5);
          wrap(w, p.x, s * 2, (x) => puffyCloud(c, x, hz * (0.12 + p.a * 0.4), s, '#FFFFFF', '#E3D3F7', 0.85));
        }
      },
    },
    {
      parallax: 0.09,
      paint(c, w, _h, hz, u) {
        const x = w * 0.62,
          y = hz - u * 1.9,
          s = u * 1.45;
        castle(c, x, y, s);
        puffs(c, CB, x, y + s * 0.5, s * 0.95, '#D6C2F3');
        puffs(c, CB, x + s * 0.06, y + s * 0.38, s * 0.9, '#FFFFFF');
        for (const [fx, fy, r] of [
          [0.14, 2.8, 0.5],
          [0.32, 4.2, 0.34],
        ]) {
          const X = fx * w,
            Y = hz - fy * u,
            q = r * u * 1.8;
          c.fillStyle = '#B4DE9A';
          ellipse(c, X, Y, q, q * 0.3);
          c.fill();
          c.fillStyle = '#C9A3DE';
          c.beginPath();
          c.moveTo(X - q, Y);
          c.quadraticCurveTo(X - q * 0.4, Y + q * 0.9, X, Y + q * 1.1);
          c.quadraticCurveTo(X + q * 0.5, Y + q * 0.7, X + q, Y);
          c.fill();
          c.fillStyle = '#B4DE9A';
          ellipse(c, X, Y, q, q * 0.26);
          c.fill();
          tree(c, X, Y, q * 0.4, '#F08CB8', '#FFB0D2', '#FFD9EA', '#A9745E');
        }
        haze(c, w, hz - u * 2, hz, '#FFF0F6', 0.7);
      },
    },
    {
      parallax: 0.2,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 5, 402, 0.4)) {
          const s = u * (1 + p.a * 0.3);
          wrap(w, p.x, s * 2.4, (x) => {
            puffs(c, CB, x, hz, s, '#D3C6F5');
            puffs(c, CB, x + s * 0.08, hz - s * 0.14, s * 0.94, '#F6EEFF');
          });
        }
      },
    },
    {
      parallax: 0.42,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 7, 403, 0.7)) {
          const s = u * (0.5 + p.a * 0.2);
          wrap(w, p.x, s * 2.4, (x) => {
            puffs(c, CB, x, hz + s * 0.2, s, '#E9B9DC');
            puffs(c, CB, x + s * 0.06, hz + s * 0.06, s * 0.94, '#FFE3F1');
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    drawGlow(c, '#FFF8DA', e.w * 0.84, e.horizon * 0.18, e.unit * 5, 0.9);
    const cols = ['#FF8A9E', '#FFB97A', '#FFEE9A', '#A5EBB8', '#8FCBFF', '#C3A8FF'];
    c.save();
    c.globalAlpha = 0.62;
    cols.forEach((q, i) => {
      c.strokeStyle = q;
      c.lineWidth = e.unit * 0.25;
      c.beginPath();
      c.arc(e.w * 0.34, e.horizon + e.unit * 0.6, e.unit * (6.2 - i * 0.24), Math.PI, 0);
      c.stroke();
    });
    c.restore();
  },
  ambient(c, e) {
    for (let i = 0; i < 2; i++) {
      const x = drift(e, i * 5 + 2, 0.25, 10),
        y = e.horizon * (0.34 + i * 0.2) + Math.sin(e.time * 0.9 + i * 3) * e.unit * 0.25,
        s = e.unit * 0.42;
      c.strokeStyle = '#A9745E';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - s * 0.5, y + s * 0.7);
      c.lineTo(x - s * 0.24, y + s * 1.4);
      c.moveTo(x + s * 0.5, y + s * 0.7);
      c.lineTo(x + s * 0.24, y + s * 1.4);
      c.stroke();
      c.save();
      circle(c, x, y, s);
      c.clip();
      ['#FF8FB8', '#FFFFFF', '#FF8FB8', '#FFFFFF', '#FF8FB8'].forEach((q, k) => {
        c.fillStyle = i ? q.replace('#FF8FB8', '#8FB8F5') : q;
        ellipse(c, x, y, s * (1 - k * 0.22), s * 1.05);
        c.fill();
      });
      c.restore();
      c.fillStyle = '#C98A52';
      roundRect(c, x - s * 0.26, y + s * 1.36, s * 0.52, s * 0.36, s * 0.08);
      c.fill();
    }
    if (!e.reduced)
      for (let i = 0; i < 14; i++)
        drawGlow(
          c,
          i % 2 ? '#FFFFFF' : '#FFE79A',
          drift(e, i, 0.45, 10),
          e.horizon * ((i * 0.37) % 0.95),
          e.unit * (0.14 + 0.08 * Math.sin(e.time * 3 + i)),
          0.8,
        );
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.2) {
      const s = u * 0.17;
      c.save();
      c.translate(x, y - s * 1.1 - e.pulse * s * 0.2);
      c.rotate(Math.sin(e.time * 2 + x) * 0.12);
      c.lineJoin = 'round';
      starPath(c, 0, 0, s, s * 0.52);
      c.strokeStyle = '#F5A93D';
      c.lineWidth = s * 0.35;
      c.stroke();
      c.fillStyle = '#FFE36B';
      c.fill();
      c.restore();
    } else if (r < 0.42) {
      const q = r < 0.31 ? '#FF8FB8' : '#A98CF0';
      c.strokeStyle = '#7CC58A';
      c.lineWidth = u * 0.05;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - u * 0.3);
      c.stroke();
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(x - u * 0.13, y - u * 0.5);
      c.lineTo(x - u * 0.05, y - u * 0.42);
      c.lineTo(x, y - u * 0.53);
      c.lineTo(x + u * 0.05, y - u * 0.42);
      c.lineTo(x + u * 0.13, y - u * 0.5);
      c.quadraticCurveTo(x + u * 0.13, y - u * 0.26, x, y - u * 0.26);
      c.quadraticCurveTo(x - u * 0.13, y - u * 0.26, x - u * 0.13, y - u * 0.5);
      c.fill();
    }
  },
};
