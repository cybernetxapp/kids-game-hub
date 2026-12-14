import type { Theme } from '../themes';
import { circle, drawGlow, ellipse, hash01, mix, roundRect, vGradient, type Ctx } from '../draw';
import { wrap, spread, ridge, haze, puffs, cloud, TAU } from '../scenery';

/** Candy Bounce */
function lolly(c: Ctx, x: number, y: number, s: number, col: string) {
  c.fillStyle = '#FFFFFF';
  roundRect(c, x - s * 0.07, y - s * 2.5, s * 0.14, s * 2.6, s * 0.07);
  c.fill();
  c.fillStyle = 'rgba(160,60,110,.2)';
  c.fillRect(x - s * 0.07, y - s * 2, s * 0.06, s * 2);
  const cy = y - s * 2.6,
    R = s * 0.78;
  c.fillStyle = mix(col, '#5A1F3D', 0.25);
  circle(c, x, cy + s * 0.04, R);
  c.fill();
  c.fillStyle = col;
  circle(c, x, cy, R);
  c.fill();
  c.save();
  circle(c, x, cy, R);
  c.clip();
  c.fillStyle = 'rgba(255,255,255,.86)';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    c.beginPath();
    c.moveTo(x, cy);
    c.quadraticCurveTo(x + Math.cos(a + 0.5) * R * 0.7, cy + Math.sin(a + 0.5) * R * 0.7, x + Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1);
    c.lineTo(x + Math.cos(a + 0.5) * R * 1.1, cy + Math.sin(a + 0.5) * R * 1.1);
    c.quadraticCurveTo(x + Math.cos(a + 1) * R * 0.7, cy + Math.sin(a + 1) * R * 0.7, x, cy);
    c.fill();
  }
  c.fillStyle = 'rgba(120,20,80,.14)';
  circle(c, x - R * 0.35, cy + R * 0.4, R);
  c.fill();
  c.restore();
  c.save();
  circle(c, x, cy, R);
  c.clip();
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineCap = 'round';
  c.lineWidth = R * 0.14;
  c.beginPath();
  c.arc(x, cy, R * 0.74, -1.2, -0.35);
  c.stroke();
  c.restore();
}
export const candy: Theme = {
  id: 'candy',
  platform: { fill: '#FFFFFF', edge: '#FF8FC7' },
  glow: '#FFFFFF',
  accent: '#FF4F9A',
  particles: ['#FF4F9A', '#FFD93D', '#55D6BE', '#9B7BFF', '#FFFFFF'],
  ink: '#5A1F3D',
  sky: [
    [0, '#F77FC0'],
    [0.5, '#FFB6D6'],
    [0.8, '#FFE0D4'],
    [1, '#FFF2D8'],
  ],
  ground: {
    edge: 'frosting',
    top: '#FFF4FA',
    topDark: '#F3A3C8',
    lit: '#FFFFFF',
    body: '#96502E',
    bodyDark: '#56270F',
    speck: '#FFD93D',
    bury: 'cake',
  },
  block: { kind: 'wafer', fill: '#FFD9A6', fillDark: '#E3985B', top: '#FF85BC', topDark: '#D9528F', edge: '#8A4020' },
  spike: { fill: '#FFC23A', fillDark: '#FF7F1F', tip: '#FFFFFF', edge: '#93390F', kind: 'corn' },
  pad: { cap: '#4FD3BB', spots: '#FFFFFF', stem: '#FFEFD2' },
  bobber: 'sweet',
  pit: { far: '#7A3A22', deep: '#3C140E', lit: '#FF6FB0', kind: 'syrup' },
  layers: [
    {
      parallax: 0.04,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 6, 41, 0.6)) {
          const s = u * (0.8 + p.b * 0.7);
          wrap(w, p.x, s * 2, (x) =>
            p.i % 2
              ? cloud(c, x, hz * (0.1 + p.a * 0.36), s, '#FFFFFF', '#FFC7E2', 0.95)
              : cloud(c, x, hz * (0.1 + p.a * 0.36), s, '#FFE3F2', '#F59CCB', 0.95),
          );
        }
      },
    },
    {
      parallax: 0.12,
      paint(c, w, _h, hz, u) {
        // sundae mountains
        const cols = [
          ['#FFC2DC', '#F58FBE'],
          ['#FFE6B8', '#F5BD80'],
          ['#C9F0E2', '#8AD6BF'],
          ['#E3D0FF', '#B79AEB'],
        ];
        for (const p of spread(w, 4, 51, 0.25)) {
          const s = u * (2.1 + p.a * 0.7),
            [l, d] = cols[p.i];
          wrap(w, p.x, s * 1.6, (x) => {
            const top = hz - s * 1.75;
            c.fillStyle = vGradient(c, top, hz, [
              [0, l],
              [1, d],
            ]);
            c.beginPath();
            c.moveTo(x - s * 1.5, hz + 4);
            c.bezierCurveTo(x - s * 0.9, hz - s * 0.3, x - s * 0.8, top, x, top);
            c.bezierCurveTo(x + s * 0.8, top, x + s * 0.9, hz - s * 0.3, x + s * 1.5, hz + 4);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.moveTo(x - s * 0.64, top + s * 0.52);
            c.bezierCurveTo(x - s * 0.5, top, x - s * 0.3, top - s * 0.06, x, top - s * 0.06);
            c.bezierCurveTo(x + s * 0.3, top - s * 0.06, x + s * 0.5, top, x + s * 0.64, top + s * 0.52);
            for (let k = 0; k < 5; k++) {
              const x0 = x + s * (0.64 - k * 0.256),
                x1 = x0 - s * 0.256,
                dd = s * (0.16 + ((k * 37) % 5) * 0.07);
              c.bezierCurveTo(x0, top + s * 0.52 + dd, x1, top + s * 0.52 + dd, x1, top + s * 0.5);
            }
            c.fill();
            c.fillStyle = 'rgba(240,120,180,.2)';
            c.beginPath();
            c.ellipse(x - s * 0.24, top + s * 0.34, s * 0.26, s * 0.36, 0.3, 0, TAU);
            c.fill();
            c.strokeStyle = '#7A3A2A';
            c.lineWidth = s * 0.03;
            c.beginPath();
            c.moveTo(x, top - s * 0.2);
            c.quadraticCurveTo(x + s * 0.04, top - s * 0.4, x + s * 0.16, top - s * 0.44);
            c.stroke();
            c.fillStyle = '#E8324F';
            circle(c, x, top - s * 0.13, s * 0.14);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.8)';
            circle(c, x + s * 0.05, top - s * 0.18, s * 0.035);
            c.fill();
          });
        }
        haze(c, w, hz - u * 2.6, hz, '#FFE7EE', 0.8);
      },
    },
    {
      parallax: 0.28,
      paint(c, w, _h, hz, u) {
        ridge(c, w, hz, u * 0.9, 61, '#FFD3E6', '#F7A0C6', '#FFFFFF', [1, 2, 3]);
        const cols = ['#FF4F9A', '#3CC9AE', '#FFAE2B', '#9B7BFF'];
        for (const p of spread(w, 7, 62, 0.45)) {
          const s = u * (0.7 + p.a * 0.4);
          if (p.i === 3) continue;
          wrap(w, p.x, s * 2, (x) => lolly(c, x, hz - u * 0.25, s, cols[p.i % 4]));
        }
        const x = w * 0.5,
          s = u * 1.25,
          y = hz - u * 0.3; // gingerbread house
        c.fillStyle = '#C9803F';
        roundRect(c, x - s * 0.8, y - s * 1.1, s * 1.6, s * 1.2, s * 0.08);
        c.fill();
        c.fillStyle = '#A9622A';
        c.fillRect(x - s * 0.8, y - s * 1.1, s * 0.34, s * 1.2);
        c.fillStyle = '#FFF6FB';
        c.beginPath();
        c.moveTo(x - s * 1.06, y - s * 0.96);
        c.lineTo(x, y - s * 1.96);
        c.lineTo(x + s * 1.06, y - s * 0.96);
        c.lineJoin = 'round';
        c.closePath();
        c.fill();
        for (let k = -3; k <= 3; k++) {
          circle(c, x + k * s * 0.3, y - s * 0.95, s * 0.16);
          c.fill();
        }
        c.fillStyle = '#FFE680';
        for (const d of [-1, 1]) {
          roundRect(c, x + d * s * 0.46 - s * 0.17, y - s * 0.78, s * 0.34, s * 0.36, s * 0.06);
          c.fill();
        }
        c.fillStyle = '#7A3A1C';
        roundRect(c, x - s * 0.18, y - s * 0.62, s * 0.36, s * 0.72, s * 0.18);
        c.fill();
        ['#FF4F9A', '#3CC9AE', '#FFD93D'].forEach((q, k) => {
          c.fillStyle = q;
          circle(c, x + (k - 1) * s * 0.34, y - s * (1.24 + (k === 1 ? 0.28 : 0)), s * 0.1);
          c.fill();
        });
      },
    },
    {
      parallax: 0.5,
      paint(c, w, _h, hz, u) {
        const cols = ['#FF6FAE', '#6BDCC6', '#B79CFF', '#FFC04D'];
        for (const p of spread(w, 9, 63, 0.8)) {
          const s = u * (0.3 + p.a * 0.25),
            q = cols[p.i % 4];
          wrap(w, p.x, s * 2, (x) => {
            c.fillStyle = vGradient(c, hz - s * 1.7, hz, [
              [0, mix(q, '#FFFFFF', 0.35)],
              [1, q],
            ]);
            c.beginPath();
            c.moveTo(x - s, hz + 2);
            c.bezierCurveTo(x - s, hz - s * 1.3, x - s * 0.5, hz - s * 1.7, x, hz - s * 1.7);
            c.bezierCurveTo(x + s * 0.5, hz - s * 1.7, x + s, hz - s * 1.3, x + s, hz + 2);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.7)';
            for (let k = 0; k < 7; k++) {
              circle(c, x + (hash01(k + p.i * 9) - 0.5) * s * 1.3, hz - s * (0.2 + hash01(k * 5 + p.i) * 1.1), s * 0.055);
              c.fill();
            }
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    const x = e.w * 0.78,
      y = e.horizon * 0.27,
      s = e.unit * (1.2 + e.pulse * 0.06);
    drawGlow(c, '#FFFFFF', x, y, s * 4, 0.85);
    c.fillStyle = vGradient(c, y - s, y + s, [
      [0, '#FFFBE0'],
      [1, '#FFDF9E'],
    ]);
    circle(c, x, y, s);
    c.fill();
    const rb = ['#FF7FB2', '#FFC27A', '#FFF0A0', '#A8EBD0', '#C3B2FF'];
    c.save();
    c.globalAlpha = 0.4;
    rb.forEach((q, i) => {
      c.strokeStyle = q;
      c.lineWidth = e.unit * 0.24;
      c.beginPath();
      c.arc(e.w * 0.3, e.horizon + e.unit, e.unit * (6.6 - i * 0.24), Math.PI, 0);
      c.stroke();
    });
    c.restore();
  },
  ambient(ctx, env) {
    if (env.reduced) return;
    const colors = ['#FF4F9A', '#55D6BE', '#FFD93D', '#9B7BFF'];
    for (let i = 0; i < 16; i++) {
      const sx = (((i * 233.7 - env.camX * env.unit * 0.45) % env.w) + env.w) % env.w;
      const fall = (env.time * (14 + (i % 5) * 4) + i * 71) % (env.horizon + 40);
      ctx.save();
      ctx.translate(sx, fall - 20);
      ctx.rotate(env.time * 2 + i);
      ctx.fillStyle = colors[i % colors.length];
      roundRect(ctx, -env.unit * 0.12, -env.unit * 0.04, env.unit * 0.24, env.unit * 0.08, env.unit * 0.04);
      ctx.fill();
      ctx.restore();
    }
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.24) {
      const q = ['#FF4F9A', '#3CC9AE', '#9B7BFF', '#FFAE2B'][Math.floor(r * 40) % 4],
        s = u * (0.23 + e.pulse * 0.02);
      c.fillStyle = vGradient(c, y - s * 1.7, y, [
        [0, mix(q, '#FFFFFF', 0.4)],
        [1, q],
      ]);
      c.beginPath();
      c.moveTo(x - s, y);
      c.bezierCurveTo(x - s, y - s * 1.2, x - s * 0.6, y - s * 1.7, x, y - s * 1.7);
      c.bezierCurveTo(x + s * 0.6, y - s * 1.7, x + s, y - s * 1.2, x + s, y);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)';
      ellipse(c, x + s * 0.32, y - s * 1.2, s * 0.2, s * 0.12, 0.5);
      c.fill();
    } else if (r < 0.42) {
      c.lineCap = 'round';
      const p = () => {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y - u * 0.58);
        c.arc(x + u * 0.14, y - u * 0.58, u * 0.14, Math.PI, 0.2);
        c.stroke();
      };
      c.strokeStyle = '#C23A72';
      c.lineWidth = u * 0.15;
      p();
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = u * 0.11;
      p();
      c.strokeStyle = '#FF4F7E';
      c.lineCap = 'butt';
      c.setLineDash([u * 0.07, u * 0.09]);
      p();
      c.setLineDash([]);
    } else if (r < 0.54) {
      const s = u * 0.2;
      c.fillStyle = '#F2D3A0';
      c.beginPath();
      c.moveTo(x - s * 0.8, y - s * 0.9);
      c.lineTo(x + s * 0.8, y - s * 0.9);
      c.lineTo(x + s * 0.55, y);
      c.lineTo(x - s * 0.55, y);
      c.fill();
      puffs(
        c,
        [
          [-0.5, -1, 0.42],
          [0.5, -1, 0.42],
          [0, -1.35, 0.5],
        ],
        x,
        y,
        s,
        '#FFB6D6',
      );
      c.fillStyle = '#E8324F';
      circle(c, x, y - s * 1.9, s * 0.22);
      c.fill();
    }
  },
};
