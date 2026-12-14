import type { Theme } from '../themes';
import { circle, drawGlow, ellipse, mix, roundRect } from '../draw';
import { wrap, spread, ridge, haze, puffs, cloud, tree, drift, leafBlade, TAU } from '../scenery';

/** Sunny Start */
export const sunny: Theme = {
  id: 'sunny',
  platform: { fill: '#FFFFFF', edge: '#7CC6FF' },
  pad: { cap: '#FF6B8B', spots: '#FFFFFF', stem: '#FFE7C2' },
  bobber: 'bee',
  glow: '#FFF3A8',
  accent: '#FFB020',
  particles: ['#FFD93D', '#FF8FAB', '#7CE38B', '#7CC6FF', '#FFFFFF'],
  ink: '#2B1E5C',
  sky: [
    [0, '#3FA2F7'],
    [0.5, '#8AD2FF'],
    [0.78, '#E3F7F2'],
    [1, '#FFF3CE'],
  ],
  ground: {
    edge: 'grass',
    top: '#78DB5E',
    topDark: '#3C9A3D',
    lit: '#C6F58D',
    body: '#B8743F',
    bodyDark: '#74421F',
    speck: '#DFA468',
    bury: 'roots',
  },
  block: { kind: 'crate', fill: '#F4B368', fillDark: '#CC7E38', top: '#78DB5E', topDark: '#3C9A3D', edge: '#6B3B16' },
  spike: { fill: '#B98BFF', fillDark: '#6C3CCB', tip: '#F1E7FF', edge: '#3E2280', kind: 'crystal' },
  pit: { far: '#8A5328', deep: '#3A1F10', lit: '#7BE0FF', kind: 'water' },
  layers: [
    {
      parallax: 0.03,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 5, 11, 0.6)) {
          const y = hz * (0.1 + p.a * 0.34),
            s = u * (0.9 + p.b * 0.8);
          wrap(w, p.x, s * 2, (x) => cloud(c, x, y, s, '#FFFFFF', '#CFE6FA', 0.96));
        }
      },
    },
    {
      parallax: 0.07,
      paint(c, w, _h, hz, u) {
        ridge(c, w, hz, u * 4.3, 3, '#9CC9EE', '#CDEBF2', '#B9DBF5', [2, 3, 5, 7]);
        haze(c, w, hz - u * 3.2, hz, '#F4FBEA', 0.75);
      },
    },
    {
      parallax: 0.14,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 3.1, 21, '#B4E88F', '#83CD77', '#DDF8AE', [1, 2, 4]);
        // ploughed field stripes
        c.save();
        c.globalAlpha = 0.5;
        c.strokeStyle = '#E9F3A0';
        c.lineWidth = u * 0.07;
        for (const p of spread(w, 3, 5, 0.3))
          for (let k = 0; k < 5; k++) {
            const yy = y(p.x) + u * (0.5 + k * 0.2);
            c.beginPath();
            c.moveTo(p.x - u * (1 + k * 0.16), yy + u * 0.08);
            c.quadraticCurveTo(p.x, yy - u * 0.12, p.x + u * (1 + k * 0.16), yy + u * 0.08);
            c.stroke();
          }
        c.restore();
        const x = w * 0.62,
          by = y(x) + u * 0.16,
          s = u * 0.9; // little windmill
        c.fillStyle = '#FFF6E4';
        c.beginPath();
        c.moveTo(x - s * 0.42, by);
        c.lineTo(x - s * 0.26, by - s * 1.5);
        c.lineTo(x + s * 0.26, by - s * 1.5);
        c.lineTo(x + s * 0.42, by);
        c.fill();
        c.fillStyle = '#E4D3C0';
        c.beginPath();
        c.moveTo(x - s * 0.42, by);
        c.lineTo(x - s * 0.26, by - s * 1.5);
        c.lineTo(x - s * 0.04, by - s * 1.5);
        c.lineTo(x - s * 0.1, by);
        c.fill();
        c.fillStyle = '#EF6B5B';
        c.beginPath();
        c.moveTo(x - s * 0.38, by - s * 1.46);
        c.quadraticCurveTo(x, by - s * 2.2, x + s * 0.38, by - s * 1.46);
        c.fill();
        c.fillStyle = '#8A5A2B';
        roundRect(c, x - s * 0.12, by - s * 0.46, s * 0.24, s * 0.46, s * 0.12);
        c.fill();
        c.save();
        c.translate(x, by - s * 1.5);
        c.rotate(0.5);
        for (let k = 0; k < 4; k++) {
          c.rotate(Math.PI / 2);
          c.fillStyle = '#FFFFFF';
          c.fillRect(-s * 0.02, -s * 1, s * 0.26, s * 0.84);
          c.strokeStyle = '#9C7A5A';
          c.lineWidth = s * 0.05;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(0, -s);
          c.stroke();
        }
        c.restore();
        haze(c, w, hz - u * 1.6, hz, '#D9F5B0', 0.6);
      },
    },
    {
      parallax: 0.28,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 1.5, 31, '#7BD36F', '#4FAF5A', '#BCF095', [1, 2, 3]);
        for (const p of spread(w, 7, 32, 0.6)) {
          const s = u * (0.75 + p.a * 0.5);
          wrap(w, p.x, s * 2, (x) => tree(c, x, y(p.x) + u * 0.12, s, '#2F8F4D', '#4FB95C', '#8FE07A', '#8A5A35'));
        }
      },
    },
    {
      parallax: 0.5,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 8, 33, 0.9)) {
          const s = u * (0.42 + p.a * 0.3);
          wrap(w, p.x, s * 2, (x) => {
            puffs(
              c,
              [
                [-0.7, 0, 0.5],
                [0, -0.2, 0.7],
                [0.7, 0, 0.5],
              ],
              x,
              hz,
              s,
              '#3E9E4C',
            );
            puffs(
              c,
              [
                [-0.6, -0.14, 0.36],
                [0.1, -0.4, 0.46],
                [0.74, -0.14, 0.32],
              ],
              x,
              hz,
              s,
              '#63C45F',
            );
            if (p.b > 0.5)
              puffs(
                c,
                [
                  [-0.5, -0.2, 0.09],
                  [0.1, -0.5, 0.1],
                  [0.6, -0.16, 0.09],
                ],
                x,
                hz,
                s,
                p.a > 0.5 ? '#FF8FAB' : '#FFF3C4',
              );
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    const s = e.unit * (1.2 + e.pulse * (e.reduced ? 0.03 : 0.08)),
      x = e.w * 0.8,
      y = Math.max(e.unit * 1.9, e.horizon * 0.24);
    drawGlow(c, '#FFF6C0', x, y, s * 4.6, 0.95);
    c.save();
    c.translate(x, y);
    c.rotate(e.time * 0.08);
    c.fillStyle = 'rgba(255,240,160,.5)';
    for (let i = 0; i < 14; i++) {
      c.rotate(TAU / 14);
      c.beginPath();
      c.moveTo(-s * 0.12, -s * 1.16);
      c.lineTo(s * 0.12, -s * 1.16);
      c.lineTo(0, -s * (i % 2 ? 1.5 : 1.75));
      c.fill();
    }
    c.restore();
    const g = c.createRadialGradient(x + s * 0.25, y - s * 0.3, s * 0.1, x, y, s);
    g.addColorStop(0, '#FFF7B8');
    g.addColorStop(0.6, '#FFD93D');
    g.addColorStop(1, '#FFB52E');
    c.fillStyle = g;
    circle(c, x, y, s);
    c.fill();
  },
  ambient(c, e) {
    const n = e.reduced ? 2 : 3; // butterflies
    for (let i = 0; i < n; i++) {
      const x = drift(e, i * 3 + 1, 0.4, 12),
        y = e.horizon * (0.48 + i * 0.12) + Math.sin(e.time * 1.6 + i * 2) * e.unit * 0.5,
        f = Math.abs(Math.sin(e.time * 9 + i)) * 0.8 + 0.2,
        s = e.unit * 0.15;
      c.fillStyle = ['#FF8FAB', '#FFFFFF', '#FFD34D'][i];
      for (const d of [-1, 1]) {
        ellipse(c, x + d * s * 0.8 * f, y - s * 0.3, s * 0.8 * f, s, d * 0.4);
        c.fill();
        ellipse(c, x + d * s * 0.6 * f, y + s * 0.7, s * 0.55 * f, s * 0.6, 0);
        c.fill();
      }
      c.fillStyle = '#4B3A2E';
      ellipse(c, x, y, s * 0.16, s * 0.9);
      c.fill();
    }
    if (!e.reduced)
      for (let i = 0; i < 10; i++)
        drawGlow(
          c,
          '#FFFBE0',
          drift(e, i, 0.5, 18),
          e.horizon * (0.3 + ((i * 0.137) % 0.6)) + Math.sin(e.time * 1.3 + i) * e.unit * 0.3,
          e.unit * 0.16,
          0.8,
        );
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.34) {
      const b = e.pulse * u * 0.05,
        hd = y - u * (0.42 + r * 0.5) - b,
        col = ['#FF6B8B', '#FFC93D', '#FFFFFF', '#B98BFF'][Math.floor(r * 40) % 4];
      c.lineCap = 'round';
      c.strokeStyle = '#358F3A';
      c.lineWidth = u * 0.055;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - u * 0.05, y - u * 0.2, x, hd);
      c.stroke();
      leafBlade(c, x - u * 0.01, y - u * 0.12, u * 0.22, u * 0.08, 0.9, '#4FBF48', '#3C9A3D');
      c.fillStyle = mix(col, '#7A2A5A', 0.18);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + e.time * 0.3;
        circle(c, x + Math.cos(a) * u * 0.12, hd + u * 0.02 + Math.sin(a) * u * 0.12, u * 0.085);
        c.fill();
      }
      c.fillStyle = col;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + e.time * 0.3;
        circle(c, x + Math.cos(a) * u * 0.115, hd + Math.sin(a) * u * 0.115, u * 0.07);
        c.fill();
      }
      c.fillStyle = '#FFA51F';
      circle(c, x, hd, u * 0.075);
      c.fill();
    } else if (r < 0.72) {
      for (let i = -1; i <= 1; i++)
        leafBlade(
          c,
          x + i * u * 0.07,
          y + u * 0.03,
          u * (0.36 - Math.abs(i) * 0.08 + e.pulse * 0.03),
          u * 0.07,
          i * 0.42,
          i ? '#4FBF48' : '#8BE36A',
          '#3C9A3D',
        );
    } else if (r < 0.8) {
      ellipse(c, x, y - u * 0.06, u * 0.2, u * 0.12);
      c.fillStyle = '#8D97A8';
      c.fill();
      ellipse(c, x + u * 0.03, y - u * 0.09, u * 0.14, u * 0.07);
      c.fillStyle = '#C3CBD6';
      c.fill();
    }
  },
};
