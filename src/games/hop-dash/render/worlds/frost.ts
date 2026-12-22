import type { Theme } from '../themes';
import { circle, createCanvas, drawGlow, roundRect, vGradient, withAlpha } from '../draw';
import { wrap, spread, ridge, haze, puffs, pine, drift } from '../scenery';

const strips = new Map<string, HTMLCanvasElement>();
/** One ribbon of light, painted once per colour and stretched, instead of hundreds of gradients a frame. */
function auroraStrip(color: string): HTMLCanvasElement {
  let strip = strips.get(color);
  if (!strip) {
    strip = createCanvas(8, 64);
    const g = strip.getContext('2d');
    if (g) {
      g.fillStyle = vGradient(g, 0, 64, [
        [0, withAlpha(color, 0)],
        [0.75, withAlpha(color, 0.26)],
        [1, withAlpha(color, 0)],
      ]);
      g.fillRect(0, 0, 8, 64);
    }
    strips.set(color, strip);
  }
  return strip;
}

/** Frosty Slide */
export const frost: Theme = {
  id: 'frost',
  bobber: 'snowball',
  glow: '#CFF6FF',
  accent: '#4FB8F2',
  particles: ['#FFFFFF', '#BFEFFF', '#FF9FC6', '#FFE79A'],
  ink: '#1D3B72',
  sky: [
    [0, '#2C3F9E'],
    [0.4, '#6F7FE0'],
    [0.72, '#F2B3DD'],
    [1, '#FFE3CF'],
  ],
  ground: { edge: 'snow', top: '#FFFFFF', topDark: '#B9D8F6', lit: '#FFFFFF', body: '#86C5F2', bodyDark: '#3A73BF', speck: '#D9F3FF', bury: 'ice' },
  block: { kind: 'ice', fill: '#BFEBFF', fillDark: '#6DB6EA', top: '#FFFFFF', topDark: '#B9D8F6', edge: '#2E62AE' },
  spike: { fill: '#4FB4F5', fillDark: '#1E63C4', tip: '#FFFFFF', edge: '#12387F', kind: 'icicle' },
  platform: { fill: '#E9FAFF', edge: '#8CCBF2' },
  pad: { cap: '#FF7FA8', spots: '#FFFFFF', stem: '#FFF1E0' },
  pit: { far: '#3E7FC8', deep: '#123063', lit: '#A8F3FF', kind: 'water' },
  layers: [
    {
      parallax: 0.05,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 5, 201, 0.3)) {
          const s = u * (2.4 + p.a * 1.2);
          wrap(w, p.x, s * 1.5, (x) => {
            const t = hz - s * 1.5;
            c.fillStyle = vGradient(c, t, hz, [
              [0, '#A7B6F2'],
              [1, '#E9C5EA'],
            ]);
            c.beginPath();
            c.moveTo(x - s * 1.4, hz + 2);
            c.lineTo(x - s * 0.3, t + s * 0.24);
            c.lineTo(x, t);
            c.lineTo(x + s * 0.42, t + s * 0.36);
            c.lineTo(x + s * 1.4, hz + 2);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.moveTo(x, t);
            c.lineTo(x + s * 0.42, t + s * 0.36);
            c.lineTo(x + s * 0.58, t + s * 0.54);
            c.lineTo(x + s * 0.3, t + s * 0.46);
            c.lineTo(x + s * 0.14, t + s * 0.66);
            c.lineTo(x - s * 0.04, t + s * 0.42);
            c.lineTo(x - s * 0.26, t + s * 0.56);
            c.lineTo(x - s * 0.42, t + s * 0.35);
            c.lineTo(x - s * 0.3, t + s * 0.24);
            c.fill();
            c.fillStyle = 'rgba(120,130,215,.28)';
            c.beginPath();
            c.moveTo(x, t);
            c.lineTo(x - s * 0.04, t + s * 0.42);
            c.lineTo(x - s * 0.4, hz);
            c.lineTo(x - s * 1.4, hz);
            c.lineTo(x - s * 0.3, t + s * 0.24);
            c.fill();
          });
        }
        haze(c, w, hz - u * 2.4, hz, '#FFEDE6', 0.8);
      },
    },
    {
      parallax: 0.13,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 2, 202, '#F2F4FF', '#BFD2F7', '#FFFFFF', [1, 2, 3]);
        for (const p of spread(w, 11, 203, 0.6)) {
          const s = u * (0.6 + p.a * 0.25);
          wrap(w, p.x, s * 2, (x) => pine(c, x, y(p.x) + s * 0.2, s, '#8CA5DC', '#A6BCEB', '#FFFFFF'));
        }
        const x = w * 0.44,
          yy = y(x) + u * 0.3,
          s = u * 0.9;
        c.fillStyle = '#A8552F';
        roundRect(c, x - s * 0.7, yy - s * 0.8, s * 1.4, s * 0.9, s * 0.06);
        c.fill();
        c.fillStyle = '#FFE27A';
        roundRect(c, x - s * 0.46, yy - s * 0.56, s * 0.32, s * 0.3, s * 0.04);
        c.fill();
        roundRect(c, x + s * 0.16, yy - s * 0.56, s * 0.32, s * 0.3, s * 0.04);
        c.fill();
        drawGlow(c, '#FFE27A', x, yy - s * 0.4, s * 1.3, 0.5);
        c.fillStyle = '#7A3A22';
        c.fillRect(x + s * 0.36, yy - s * 1.6, s * 0.2, s * 0.5);
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.moveTo(x - s * 0.98, yy - s * 0.7);
        c.quadraticCurveTo(x, yy - s * 1.9, x + s * 0.98, yy - s * 0.7);
        c.quadraticCurveTo(x, yy - s * 0.92, x - s * 0.98, yy - s * 0.7);
        c.fill();
      },
    },
    {
      parallax: 0.28,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 1, 204, '#FFFFFF', '#CFE0FA', '#FFFFFF', [1, 2]);
        for (const p of spread(w, 7, 205, 0.5)) {
          const s = u * (0.95 + p.a * 0.45);
          wrap(w, p.x, s * 2, (x) => pine(c, x, y(p.x) + s * 0.1, s, '#2E6E8E', '#4C97A8', '#FFFFFF'));
        }
      },
    },
    {
      parallax: 0.5,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 6, 206, 0.9)) {
          const s = u * (0.5 + p.a * 0.3);
          wrap(w, p.x, s * 2, (x) => {
            puffs(
              c,
              [
                [-0.9, 0.1, 0.5],
                [0, -0.06, 0.8],
                [0.9, 0.12, 0.5],
              ],
              x,
              hz,
              s,
              '#C6DBF7',
            );
            puffs(
              c,
              [
                [-0.8, 0, 0.42],
                [0.1, -0.2, 0.66],
                [0.95, 0.02, 0.4],
              ],
              x,
              hz,
              s,
              '#FFFFFF',
            );
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    (
      [
        ['#4FFFC0', 0.16],
        ['#7FD8FF', 0.26],
        ['#E58CFF', 0.33],
      ] as Array<[string, number]>
    ).forEach(([q, fy], j) => {
      const N = Math.ceil(e.w / 8),
        strip = auroraStrip(q);
      for (let n = 0; n < N; n++) {
        const x = n * 8,
          i = (n / N) * 34,
          y = e.horizon * fy + Math.sin(i * 0.28 + e.time * 0.4 + j * 2) * e.unit * 0.6,
          h = e.unit * (2 + Math.sin(i * 0.6 + e.time * 0.7 + j) * 0.7);
        c.drawImage(strip, x, y - h, 8, h + e.unit * 0.3);
      }
    });
    c.restore();
    for (let i = 0; i < 26; i++)
      drawGlow(
        c,
        '#FFFFFF',
        (i * 127.1) % e.w,
        (((i * 73) % 100) / 100) * e.horizon * 0.5,
        e.unit * (0.08 + (i % 3) * 0.05),
        0.5 + 0.5 * Math.sin(e.time * 2 + i),
      );
  },
  ambient(c, e) {
    const n = e.reduced ? 14 : 46;
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < n; i++) {
      const r = e.unit * (0.03 + (i % 4) * 0.018),
        y = ((e.time * (22 + (i % 5) * 9) + i * 61) % (e.h + 20)) - 10;
      c.globalAlpha = 0.6 + (i % 4) * 0.1;
      circle(c, drift(e, i, 0.35 + (i % 3) * 0.15, -8) + Math.sin(e.time + i) * 8, y, r);
      c.fill();
    }
    c.globalAlpha = 1;
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.2) {
      c.fillStyle = '#C6DBF7';
      circle(c, x, y - u * 0.13, u * 0.2);
      c.fill();
      c.fillStyle = '#FFFFFF';
      circle(c, x + u * 0.02, y - u * 0.16, u * 0.18);
      c.fill();
      circle(c, x, y - u * 0.42, u * 0.13);
      c.fill();
      c.fillStyle = '#FF8A3D';
      c.beginPath();
      c.moveTo(x + u * 0.02, y - u * 0.44);
      c.lineTo(x + u * 0.2, y - u * 0.4);
      c.lineTo(x + u * 0.02, y - u * 0.38);
      c.fill();
      c.fillStyle = '#1D3B72';
      circle(c, x + u * 0.03, y - u * 0.48, u * 0.02);
      c.fill();
      c.strokeStyle = '#FF5A7E';
      c.lineWidth = u * 0.06;
      c.beginPath();
      c.moveTo(x - u * 0.12, y - u * 0.31);
      c.lineTo(x + u * 0.12, y - u * 0.31);
      c.stroke();
    } else if (r < 0.42) {
      c.fillStyle = '#7FC6F2';
      for (const [dx, h] of [
        [-0.12, 0.22],
        [0.1, 0.28],
        [0, 0.42],
      ]) {
        c.beginPath();
        c.moveTo(x + (dx - 0.07) * u, y);
        c.lineTo(x + dx * u, y - h * u);
        c.lineTo(x + (dx + 0.07) * u, y);
        c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.beginPath();
      c.moveTo(x, y - u * 0.42);
      c.lineTo(x + u * 0.07, y);
      c.lineTo(x + u * 0.02, y);
      c.fill();
    } else if (r < 0.55) {
      pine(c, x, y + u * 0.04, u * 0.28, '#2E7E86', '#58AFA6', '#FFFFFF');
    }
    void e;
  },
};
