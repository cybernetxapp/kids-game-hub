import type { Theme } from '../themes';
import { circle, drawGlow, ellipse, mix, rng, roundRect, vGradient, withAlpha } from '../draw';
import { wrap, spread, haze, leafBlade, TAU } from '../scenery';

/** Neon Galaxy */
export const galaxy: Theme = {
  id: 'galaxy',
  platform: { fill: '#3CF2FF', edge: '#FFFFFF' },
  pad: { cap: '#FFE14F', spots: '#FFFFFF', stem: '#3CF2FF' },
  bobber: 'comet',
  glow: '#3CF2FF',
  accent: '#FF4FD8',
  particles: ['#3CF2FF', '#FF4FD8', '#FFE14F', '#9B7BFF', '#FFFFFF'],
  ink: '#3CF2FF',
  sky: [
    [0, '#0B0638'],
    [0.45, '#2B1270'],
    [0.8, '#7B2AA0'],
    [1, '#E0559F'],
  ],
  ground: {
    edge: 'neon',
    top: '#3CF2FF',
    topDark: '#FF4FD8',
    lit: '#FFFFFF',
    body: '#33187E',
    bodyDark: '#12073A',
    speck: '#FF4FD8',
    bury: 'circuit',
  },
  block: { kind: 'panel', fill: '#4A2BB0', fillDark: '#24106B', top: '#3CF2FF', topDark: '#1BA5D8', edge: '#3CF2FF' },
  spike: { fill: '#FF74E2', fillDark: '#A0189A', tip: '#FFFFFF', edge: '#FFC4F4', kind: 'crystal' },
  pit: { far: '#2A0F63', deep: '#05021C', lit: '#FF4FD8', kind: 'stars' },
  layers: [
    {
      parallax: 0.02,
      paint(c, w, _h, hz, u) {
        const r = rng(131);
        ['#FF4FD8', '#3C8CFF', '#9B4FFF', '#2BD6E8'].forEach((q, i) => {
          const x = ((i + 0.5) * w) / 4;
          wrap(w, x, u * 6, (X) => {
            drawGlow(c, q, X, hz * (0.25 + (i % 2) * 0.35), u * 5.4, 0.42);
          });
        });
        for (let i = 0; i < 150; i++) {
          const x = r() * w,
            y = r() * hz,
            s = u * (0.012 + r() * r() * 0.045);
          c.fillStyle = ['#FFFFFF', '#BFE9FF', '#FFD9F5'][i % 3];
          c.globalAlpha = 0.35 + r() * 0.6;
          circle(c, x, y, Math.max(0.6, s));
          c.fill();
        }
        c.globalAlpha = 1;
      },
    },
    {
      parallax: 0.07,
      paint(c, w, _h, hz, u) {
        const P: Array<[number, number, number, string, string, string]> = [
          [0.2, 0.34, 1.45, '#FFA765', '#B0307A', 'ring'],
          [0.55, 0.2, 0.62, '#8CF0FF', '#2A5FC9', ''],
          [0.84, 0.42, 1, '#D9A8FF', '#5B2BB0', 'spots'],
        ];
        for (const [fx, fy, r0, l, d, k] of P) {
          const s = u * r0,
            y = hz * fy;
          wrap(w, fx * w, s * 2.2, (x) => {
            const ring = (a: number, b: number) => {
              for (const [q, o] of [
                ['#FFE3B0', 1.95],
                ['#FF9FCB', 1.68],
              ] as Array<[string, number]>) {
                c.strokeStyle = q;
                c.globalAlpha = 0.9;
                c.lineWidth = s * 0.12;
                c.beginPath();
                c.ellipse(x, y, s * o, s * o * 0.24, -0.3, a, b);
                c.stroke();
              }
              c.globalAlpha = 1;
            };
            drawGlow(c, l, x, y, s * 1.9, 0.4);
            if (k === 'ring') ring(Math.PI, TAU);
            const g = c.createRadialGradient(x + s * 0.4, y - s * 0.45, s * 0.1, x, y, s * 1.05);
            g.addColorStop(0, mix(l, '#FFFFFF', 0.4));
            g.addColorStop(0.5, l);
            g.addColorStop(1, d);
            c.fillStyle = g;
            circle(c, x, y, s);
            c.fill();
            c.save();
            circle(c, x, y, s);
            c.clip();
            if (k === 'spots') {
              c.fillStyle = withAlpha(d, 0.35);
              for (const [a, b, r] of [
                [-0.3, -0.2, 0.24],
                [0.35, 0.3, 0.18],
                [-0.1, 0.5, 0.14],
                [0.3, -0.4, 0.12],
              ]) {
                ellipse(c, x + a * s, y + b * s, r * s, r * s * 0.8);
                c.fill();
              }
            } else {
              c.fillStyle = withAlpha(d, 0.22);
              for (const b of [-0.4, 0.05, 0.45]) {
                ellipse(c, x, y + b * s, s * 1.1, s * 0.12, -0.3);
                c.fill();
              }
            }
            c.restore();
            if (k === 'ring') ring(0, Math.PI);
          });
        }
      },
    },
    {
      parallax: 0.15,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 13, 150, 0.4)) {
          const h = u * (1.2 + p.a * 2.6),
            W = u * (0.5 + p.b * 0.5);
          wrap(w, p.x, W * 2, (x) => {
            c.fillStyle = vGradient(c, hz - h, hz, [
              [0, '#5B2BA6'],
              [1, '#B8418F'],
            ]);
            c.beginPath();
            c.moveTo(x - W, hz);
            c.lineTo(x - W * 0.7, hz - h * 0.8);
            c.lineTo(x + W * 0.1, hz - h);
            c.lineTo(x + W * 0.8, hz - h * 0.7);
            c.lineTo(x + W, hz);
            c.fill();
            c.fillStyle = 'rgba(255,170,230,.28)';
            c.beginPath();
            c.moveTo(x + W * 0.1, hz - h);
            c.lineTo(x + W * 0.8, hz - h * 0.7);
            c.lineTo(x + W, hz);
            c.lineTo(x + W * 0.25, hz);
            c.fill();
          });
        }
        haze(c, w, hz - u * 2.4, hz, '#FF8FC8', 0.55);
      },
    },
    {
      parallax: 0.3,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 8, 151, 0.5)) {
          const s = u * (0.6 + p.a * 0.7),
            q = p.i % 2 ? '#3CF2FF' : '#FF6BDD';
          wrap(w, p.x, s * 2, (x) => {
            if (p.i % 3 === 0) {
              // domes
              c.fillStyle = '#1D0C55';
              c.fillRect(x - s * 1.1, hz - s * 0.4, s * 2.2, s * 0.5);
              c.beginPath();
              c.ellipse(x, hz - s * 0.4, s, s * 1.1, 0, Math.PI, 0);
              c.fillStyle = vGradient(c, hz - s * 1.5, hz, [
                [0, withAlpha(q, 0.55)],
                [1, '#3A1A8A'],
              ]);
              c.fill();
              c.strokeStyle = q;
              c.lineWidth = s * 0.05;
              c.stroke();
              c.fillStyle = '#FFE98A';
              for (let k = -1; k <= 1; k++) {
                roundRect(c, x + k * s * 0.5 - s * 0.1, hz - s * 0.28, s * 0.2, s * 0.16, s * 0.04);
                c.fill();
              }
              leafBlade(c, x, hz - s * 0.4, s * 0.7, s * 0.2, 0.1, '#54E0A0', '#2BAF80');
              leafBlade(c, x, hz - s * 0.4, s * 0.5, s * 0.18, -0.6, '#54E0A0', '#2BAF80');
            } else
              for (const [dx, h, a] of [
                [-0.35, 1.2, -0.25],
                [0.4, 1, 0.3],
                [0, 1.9, 0.03],
              ]) {
                c.save();
                c.translate(x + dx * s, hz + s * 0.1);
                c.rotate(a);
                const H = h * s,
                  W = s * 0.3;
                c.beginPath();
                c.moveTo(-W, 0);
                c.lineTo(-W, -H * 0.75);
                c.lineTo(0, -H);
                c.lineTo(W, -H * 0.75);
                c.lineTo(W, 0);
                c.closePath();
                c.fillStyle = vGradient(c, -H, 0, [
                  [0, mix(q, '#FFFFFF', 0.25)],
                  [1, mix(q, '#2A0F63', 0.75)],
                ]);
                c.fill();
                c.fillStyle = 'rgba(255,255,255,.28)';
                c.beginPath();
                c.moveTo(0, -H);
                c.lineTo(W, -H * 0.75);
                c.lineTo(W, 0);
                c.lineTo(W * 0.2, 0);
                c.fill();
                c.restore();
              }
          });
        }
      },
    },
  ],
  backdrop(ctx, env) {
    if (env.reduced) return;
    for (let i = 0; i < 30; i++) {
      const sx = (((i * 127.1 - env.camX * env.unit * 0.05) % env.w) + env.w) % env.w;
      const sy = ((i * 73.7) % 1) * env.horizon * 0.9 + ((i * 37) % 50);
      const tw = 0.5 + 0.5 * Math.sin(env.time * (1 + (i % 4)) + i);
      drawGlow(ctx, '#FFFFFF', sx, sy, env.unit * (0.12 + tw * 0.1 + env.pulse * 0.05), 0.5 + tw * 0.5);
    }
    // Occasional shooting star
    const t = (env.time % 6) / 6;
    if (t < 0.15) {
      const k = t / 0.15;
      const x = env.w * (0.9 - k * 0.6);
      const y = env.horizon * (0.1 + k * 0.25);
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`;
      ctx.lineWidth = env.unit * 0.05;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + env.unit * 2, y - env.unit * 0.8);
      ctx.stroke();
    }
  },
  ambient() {},
  deco(c, x, y, u, r, e) {
    if (r < 0.26) {
      const q = r < 0.13 ? '#3CF2FF' : '#FF6BDD',
        s = u * (0.2 + e.pulse * 0.03);
      drawGlow(c, q, x, y - s, s * 3, 0.5 + e.pulse * 0.4);
      for (const [dx, h, a] of [
        [-0.5, 1.3, -0.4],
        [0.5, 1.1, 0.45],
        [0, 2.1, 0],
      ]) {
        c.save();
        c.translate(x + dx * s, y);
        c.rotate(a);
        c.fillStyle = q;
        c.beginPath();
        c.moveTo(-s * 0.4, 0);
        c.lineTo(-s * 0.4, -h * s * 0.7);
        c.lineTo(0, -h * s);
        c.lineTo(s * 0.4, -h * s * 0.7);
        c.lineTo(s * 0.4, 0);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.beginPath();
        c.moveTo(0, -h * s);
        c.lineTo(s * 0.4, -h * s * 0.7);
        c.lineTo(s * 0.4, 0);
        c.lineTo(s * 0.1, 0);
        c.fill();
        c.restore();
      }
    } else if (r < 0.36) {
      c.strokeStyle = '#B79CFF';
      c.lineWidth = u * 0.05;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - u * 0.5);
      c.stroke();
      drawGlow(c, '#FFE98A', x, y - u * 0.56, u * 0.4, 0.7 + e.pulse * 0.3);
      c.fillStyle = '#FFF3B0';
      circle(c, x, y - u * 0.56, u * 0.1);
      c.fill();
    }
  },
};
