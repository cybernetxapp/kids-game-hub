import type { Theme } from '../themes';
import { circle, drawGlow, ellipse, vGradient, type Ctx } from '../draw';
import { wrap, spread, ridge, haze, drift, leafBlade, palm } from '../scenery';

/** Dino Valley */
function longNeck(c: Ctx, x: number, y: number, s: number, col: string, t = 0) {
  const nod = Math.sin(t) * s * 0.06;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x - s * 1.9, y - s * 0.2);
  c.quadraticCurveTo(x - s * 1.1, y - s * 0.5, x - s * 0.7, y - s * 1);
  c.quadraticCurveTo(x, y - s * 1.5, x + s * 0.6, y - s * 1.1);
  c.quadraticCurveTo(x + s * 0.9, y - s * 1.9, x + s * 0.95, y - s * 2.5 + nod);
  c.quadraticCurveTo(x + s * 1.05, y - s * 2.86 + nod, x + s * 1.5, y - s * 2.7 + nod);
  c.quadraticCurveTo(x + s * 1.62, y - s * 2.5 + nod, x + s * 1.2, y - s * 2.42 + nod);
  c.quadraticCurveTo(x + s * 1.22, y - s * 1.3, x + s * 0.9, y - s * 0.6);
  c.lineTo(x + s * 0.84, y);
  c.lineTo(x + s * 0.5, y);
  c.lineTo(x + s * 0.44, y - s * 0.5);
  c.lineTo(x - s * 0.3, y - s * 0.5);
  c.lineTo(x - s * 0.36, y);
  c.lineTo(x - s * 0.7, y);
  c.quadraticCurveTo(x - s * 0.72, y - s * 0.4, x - s * 0.9, y - s * 0.56);
  c.quadraticCurveTo(x - s * 1.3, y - s * 0.3, x - s * 1.9, y - s * 0.2);
  c.fill();
}
export const dino: Theme = {
  id: 'dino',
  bobber: 'ptero',
  glow: '#FFD98A',
  accent: '#FF7A3D',
  particles: ['#FFD93D', '#FF7A3D', '#8CE36A', '#FFFFFF'],
  ink: '#4A1E2E',
  sky: [
    [0, '#7A4FC0'],
    [0.35, '#F07A8C'],
    [0.7, '#FFB561'],
    [1, '#FFE9A3'],
  ],
  ground: {
    edge: 'grass',
    top: '#B9D94F',
    topDark: '#6E9428',
    lit: '#EEF7A0',
    body: '#C56A45',
    bodyDark: '#742E2A',
    speck: '#E79A66',
    bury: 'fossils',
  },
  block: { kind: 'rock', fill: '#D9A37A', fillDark: '#9C5B4A', top: '#B9D94F', topDark: '#6E9428', edge: '#54202A' },
  spike: { fill: '#FFF3DC', fillDark: '#D6A77C', tip: '#FFFFFF', edge: '#6A3430', kind: 'tooth' },
  platform: { fill: '#FFE0A8', edge: '#C56A45' },
  pad: { cap: '#8E6CE8', spots: '#FFE98A', stem: '#FFEFD2' },
  pit: { far: '#8A3830', deep: '#3A0F18', lit: '#FF8A2B', kind: 'lava' },
  layers: [
    {
      parallax: 0.04,
      paint(c, w, _h, hz, u) {
        const x = w * 0.6,
          s = u * 4.6,
          t = hz - s;
        ridge(c, w, hz, u * 2.6, 301, '#E88B7E', '#FFC98A', undefined, [2, 3, 5]);
        c.fillStyle = vGradient(c, t, hz, [
          [0, '#A2446A'],
          [1, '#F09A78'],
        ]);
        c.beginPath();
        c.moveTo(x - s * 1.25, hz + 2);
        c.quadraticCurveTo(x - s * 0.5, hz - s * 0.3, x - s * 0.24, t);
        c.quadraticCurveTo(x, t + s * 0.1, x + s * 0.24, t);
        c.quadraticCurveTo(x + s * 0.5, hz - s * 0.3, x + s * 1.25, hz + 2);
        c.fill();
        c.fillStyle = 'rgba(255,200,130,.3)';
        c.beginPath();
        c.moveTo(x + s * 0.24, t);
        c.quadraticCurveTo(x + s * 0.5, hz - s * 0.3, x + s * 1.25, hz);
        c.lineTo(x + s * 0.4, hz);
        c.quadraticCurveTo(x + s * 0.2, hz - s * 0.5, x + s * 0.24, t);
        c.fill();
        drawGlow(c, '#FFC23D', x, t, s * 0.5, 0.9);
        c.fillStyle = '#FF8A2B';
        c.beginPath();
        c.moveTo(x - s * 0.22, t + s * 0.01);
        c.quadraticCurveTo(x, t + s * 0.1, x + s * 0.22, t + s * 0.01);
        c.quadraticCurveTo(x + s * 0.16, t + s * 0.24, x + s * 0.12, t + s * 0.22);
        c.quadraticCurveTo(x + s * 0.08, t + s * 0.14, x + s * 0.02, t + s * 0.42);
        c.quadraticCurveTo(x - s * 0.04, t + s * 0.46, x - s * 0.06, t + s * 0.2);
        c.quadraticCurveTo(x - s * 0.14, t + s * 0.28, x - s * 0.22, t + s * 0.01);
        c.fill();
        for (const [dx, dy, r, a] of [
          [0.02, -0.2, 0.13, 0.8],
          [0.14, -0.36, 0.18, 0.65],
          [-0.02, -0.54, 0.22, 0.5],
          [0.2, -0.76, 0.26, 0.35],
        ]) {
          drawGlow(c, '#FFEFE4', x + dx * s, t + dy * s, r * s * 1.7, a);
        }
        c.globalAlpha = 1;
        haze(c, w, hz - u * 2.6, hz, '#FFE3A0', 0.8);
      },
    },
    {
      parallax: 0.12,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 1.5, 302, '#D98A62', '#E6A35E', '#FFD58A', [1, 2, 3]);
        longNeck(c, w * 0.2, y(w * 0.2) + u * 0.2, u * 1.05, '#B5627A');
        longNeck(c, w * 0.33, y(w * 0.33) + u * 0.2, u * 0.55, '#C2707F');
        for (const p of spread(w, 6, 303, 0.6)) {
          const s = u * (0.8 + p.a * 0.3);
          if (p.i === 1) continue;
          wrap(w, p.x, s * 2, (x) => palm(c, x, y(p.x) + s * 0.2, s, '#B56A60', '#B98A4E', '#CDA259'));
        }
        haze(c, w, hz - u * 1.2, hz, '#FFD98A', 0.5);
      },
    },
    {
      parallax: 0.27,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 0.9, 304, '#B7CC55', '#7FA03A', '#E9F294', [1, 2, 4]);
        for (const p of spread(w, 6, 305, 0.5)) {
          const s = u * (1.1 + p.a * 0.4);
          wrap(w, p.x, s * 2, (x) => palm(c, x, y(p.x) + s * 0.15, s, '#8A4A3A', '#3E8F4A', '#7CC552'));
        }
      },
    },
    {
      parallax: 0.46,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 8, 306, 0.8)) {
          const s = u * (0.6 + p.a * 0.35);
          wrap(w, p.x, s * 2, (x) => {
            for (const k of [-3, 3, -2, 2, -1, 1, 0])
              leafBlade(c, x + k * s * 0.06, hz + s * 0.1, s * (1.2 - Math.abs(k) * 0.12), s * 0.2, k * 0.36, '#4E8F3C', '#86BF4A');
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    const x = e.w * 0.26,
      y = e.horizon * 0.5,
      s = e.unit * 1.7;
    drawGlow(c, '#FFF0B0', x, y, s * 4, 0.95);
    c.fillStyle = vGradient(c, y - s, y + s, [
      [0, '#FFF6C8'],
      [1, '#FFB84D'],
    ]);
    circle(c, x, y, s);
    c.fill();
    c.strokeStyle = '#6B2F66';
    c.lineWidth = e.unit * 0.06;
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const bx = ((e.time * 14 + i * 60) % (e.w + 80)) - 40,
        by = e.horizon * (0.2 + (i % 2) * 0.06) + i * 4,
        f = Math.sin(e.time * 4 + i) * e.unit * 0.12;
      c.beginPath();
      c.moveTo(bx - e.unit * 0.34, by - f);
      c.quadraticCurveTo(bx - e.unit * 0.1, by - e.unit * 0.12, bx, by);
      c.quadraticCurveTo(bx + e.unit * 0.1, by - e.unit * 0.12, bx + e.unit * 0.34, by - f);
      c.stroke();
    }
  },
  ambient(c, e) {
    for (let i = 0; i < (e.reduced ? 5 : 16); i++) {
      const y = e.horizon - ((e.time * (16 + (i % 4) * 8) + i * 53) % e.horizon);
      drawGlow(c, i % 3 ? '#FFD98A' : '#FF8A4D', drift(e, i, 0.4, 6), y, e.unit * 0.16, 0.8 * (y / e.horizon));
    }
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.16) {
      const q = ['#8CD9D0', '#F5A3C0', '#C9B2FF'][Math.floor(r * 60) % 3];
      c.fillStyle = '#A7803F';
      ellipse(c, x, y - u * 0.04, u * 0.28, u * 0.09);
      c.fill();
      c.save();
      c.translate(x, y - u * 0.22);
      c.rotate(Math.sin(e.time * 5 + x) * 0.05 * e.pulse);
      ellipse(c, 0, 0, u * 0.16, u * 0.21);
      c.fillStyle = '#FFF8E8';
      c.fill();
      c.clip();
      c.fillStyle = q;
      for (const [a, b, k] of [
        [-0.08, -0.08, 0.05],
        [0.07, 0.02, 0.06],
        [-0.04, 0.12, 0.05],
        [0.05, -0.15, 0.035],
      ]) {
        circle(c, a * u, b * u, k * u);
        c.fill();
      }
      c.restore();
      c.fillStyle = '#C49A52';
      ellipse(c, x, y - u * 0.02, u * 0.28, u * 0.07);
      c.fill();
    } else if (r < 0.5) {
      for (let k = -2; k <= 2; k++)
        leafBlade(c, x + k * u * 0.04, y + u * 0.03, u * (0.4 - Math.abs(k) * 0.06), u * 0.07, k * 0.5, '#7FAE3C', '#5C8A28');
    } else if (r < 0.58) {
      c.fillStyle = '#9C5B4A';
      ellipse(c, x, y - u * 0.08, u * 0.24, u * 0.16);
      c.fill();
      c.fillStyle = '#D9A37A';
      ellipse(c, x + u * 0.04, y - u * 0.12, u * 0.17, u * 0.09);
      c.fill();
    }
  },
};
