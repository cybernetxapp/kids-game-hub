import type { Theme, ThemeEnv } from '../themes';
import { circle, drawGlow, ellipse, mix, roundRect, vGradient, withAlpha, type Ctx } from '../draw';
import { wrap, spread, ridge, haze, puffs, drift, leafBlade } from '../scenery';

/** Jungle Jump */
function fireflies(ctx: Ctx, env: ThemeEnv) {
  const n = env.reduced ? 6 : 16;
  for (let i = 0; i < n; i++) {
    const sx = (((i * 181.7 - env.camX * env.unit * 0.5 + Math.sin(env.time * 0.7 + i) * 30) % env.w) + env.w) % env.w;
    const sy = env.horizon * (0.2 + ((i * 0.173) % 0.7)) + Math.cos(env.time + i * 2) * env.unit * 0.4;
    const tw = 0.5 + 0.5 * Math.sin(env.time * 3 + i * 1.7);
    drawGlow(ctx, '#F6FF9E', sx, sy, env.unit * (0.35 + env.pulse * 0.15), 0.4 + tw * 0.5);
    ctx.fillStyle = '#FFFFE0';
    circle(ctx, sx, sy, env.unit * 0.05);
    ctx.fill();
  }
}

function jungleTree(c: Ctx, x: number, hz: number, s: number, d: string, m: string, l: string, t0: string, t1: string) {
  const top = hz - s * 4.4;
  const g = c.createLinearGradient(x - s * 0.4, 0, x + s * 0.4, 0);
  g.addColorStop(0, t0);
  g.addColorStop(1, t1);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - s * 0.95, hz + 4);
  c.quadraticCurveTo(x - s * 0.34, hz - s * 0.5, x - s * 0.3, hz - s * 1.8);
  c.quadraticCurveTo(x - s * 0.36, top + s, x - s * 0.8, top + s * 0.2);
  c.lineTo(x + s * 0.8, top + s * 0.2);
  c.quadraticCurveTo(x + s * 0.36, top + s, x + s * 0.3, hz - s * 1.8);
  c.quadraticCurveTo(x + s * 0.34, hz - s * 0.5, x + s * 1, hz + 4);
  c.quadraticCurveTo(x + s * 0.4, hz - s * 0.2, x, hz - s * 0.1);
  c.quadraticCurveTo(x - s * 0.4, hz - s * 0.2, x - s * 0.95, hz + 4);
  c.fill();
  c.strokeStyle = withAlpha(t0, 0.6);
  c.lineWidth = s * 0.05;
  c.lineCap = 'round';
  for (const [dx, a, b] of [
    [-0.1, 1, 1.9],
    [0.08, 2, 3],
    [-0.02, 0.5, 0.9],
  ]) {
    c.beginPath();
    c.moveTo(x + dx * s, hz - a * s);
    c.quadraticCurveTo(x + dx * s + s * 0.06, hz - ((a + b) / 2) * s, x + dx * s, hz - b * s);
    c.stroke();
  }
  const P: Array<[number, number, number]> = [
    [-1.5, 0.1, 0.66],
    [1.5, 0.14, 0.64],
    [-0.8, -0.34, 0.8],
    [0.8, -0.36, 0.8],
    [0, -0.56, 0.9],
    [0, 0.12, 0.7],
  ];
  puffs(c, P, x, top, s, d);
  puffs(
    c,
    P.map(([a, b, r]) => [a + 0.08, b - 0.16, r * 0.86]),
    x,
    top,
    s,
    m,
  );
  puffs(
    c,
    [
      [-0.6, -0.72, 0.3],
      [0.3, -0.96, 0.36],
      [1.1, -0.62, 0.3],
      [1.6, -0.16, 0.22],
      [-1.3, -0.2, 0.22],
    ],
    x,
    top,
    s,
    l,
  );
}
export const jungle: Theme = {
  id: 'jungle',
  platform: { fill: '#9BE37A', edge: '#2E9B4A' },
  pad: { cap: '#FF5A6E', spots: '#FFFFFF', stem: '#FFF1D6' },
  glow: '#F6FF9E',
  accent: '#43C463',
  particles: ['#F6FF9E', '#5ED16A', '#FF5A6E', '#FFD93D', '#FFFFFF'],
  ink: '#1F3A12',
  sky: [
    [0, '#E9FBA0'],
    [0.45, '#A9E98C'],
    [1, '#58BE83'],
  ],
  ground: { edge: 'moss', top: '#68D86A', topDark: '#23833F', lit: '#C2F58A', body: '#6F4B2E', bodyDark: '#3B2514', speck: '#957049', bury: 'bones' },
  block: { kind: 'temple', fill: '#C6B48C', fillDark: '#8B7A58', top: '#68D86A', topDark: '#23833F', edge: '#3F3420' },
  spike: { fill: '#F0606B', fillDark: '#A82644', tip: '#FFDADF', edge: '#590E24', kind: 'thorn' },
  bobber: 'bird',
  pit: { far: '#4A3320', deep: '#150C08', lit: '#59E39A', kind: 'glow' },
  layers: [
    {
      parallax: 0.05,
      paint(c, w, _h, hz, u) {
        ridge(c, w, hz, u * 5.4, 101, '#BFEFA0', '#A8E29A', undefined, [1, 2, 3]);
        const x = w * 0.58,
          t = hz - u * 5.2;
        c.fillStyle = '#9CD994';
        c.beginPath();
        c.moveTo(x - u * 2.6, hz);
        c.bezierCurveTo(x - u * 2, t + u, x - u * 1.8, t, x - u * 0.7, t);
        c.lineTo(x + u * 0.7, t);
        c.bezierCurveTo(x + u * 1.8, t, x + u * 2, t + u, x + u * 2.6, hz);
        c.fill();
        c.fillStyle = vGradient(c, t, hz, [
          [0, '#F4FFFB'],
          [1, '#C9F7EC'],
        ]);
        c.beginPath();
        c.moveTo(x - u * 0.44, t);
        c.lineTo(x + u * 0.44, t);
        c.lineTo(x + u * 0.7, hz);
        c.lineTo(x - u * 0.7, hz);
        c.fill();
        c.strokeStyle = 'rgba(120,205,190,.55)';
        c.lineWidth = u * 0.06;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(x + k * u * 0.16, t + u * (0.3 + (k & 1) * 0.6));
          c.lineTo(x + k * u * 0.22, t + u * 3.4);
          c.stroke();
        }
        haze(c, w, hz - u * 4, hz, '#E6FBC0', 0.85);
      },
    },
    {
      parallax: 0.11,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 6, 110, 0.5)) {
          const s = u * (0.85 + p.a * 0.25);
          wrap(w, p.x, s * 3, (x) => jungleTree(c, x, hz, s, '#83CF86', '#93D98F', '#A6E59C', '#86C489', '#93CF92'));
        }
        haze(c, w, hz - u * 3, hz, '#D5F5B4', 0.8);
      },
    },
    {
      parallax: 0.2,
      paint(c, w, _h, hz, u) {
        const x = w * 0.5,
          s = u * 1.05,
          y = hz + 2; // mossy temple
        for (let k = 0; k < 4; k++) {
          const W = s * (3.2 - k * 0.7),
            Y = y - s * 0.62 * (k + 1);
          c.fillStyle = vGradient(c, Y, Y + s * 0.62, [
            [0, '#B9C08A'],
            [1, '#8D9A6A'],
          ]);
          roundRect(c, x - W / 2, Y, W, s * 0.66, s * 0.07);
          c.fill();
          c.fillStyle = 'rgba(40,70,40,.18)';
          c.fillRect(x - W / 2, Y, W * 0.22, s * 0.62);
          c.fillStyle = '#6CC765';
          roundRect(c, x - W / 2 - s * 0.04, Y - s * 0.05, W + s * 0.08, s * 0.15, s * 0.07);
          c.fill();
          for (let j = 0; j < 3; j++) {
            roundRect(c, x - W / 2 + W * (0.12 + j * 0.33), Y, s * 0.12, s * (0.22 + ((j + k) % 3) * 0.1), s * 0.06);
            c.fill();
          }
        }
        c.fillStyle = '#3B4A36';
        roundRect(c, x - s * 0.34, y - s * 1.05, s * 0.68, s * 1.1, s * 0.34);
        c.fill();
        drawGlow(c, '#F6FF9E', x, y - s * 0.5, s * 0.7, 0.55);
        for (const p of spread(w, 4, 111, 0.4)) {
          const q = u * (1.12 + p.a * 0.25);
          wrap(w, p.x, q * 3, (X) => jungleTree(c, X, hz, q, '#2F8B4C', '#44A656', '#7BCB66', '#5C5433', '#8C7A48'));
        }
      },
    },
    {
      parallax: 0.4,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 8, 121, 0.7)) {
          const s = u * (0.85 + p.a * 0.45),
            a = p.i % 2;
          wrap(w, p.x, s * 2, (x) => {
            for (const k of [-3, 3, -2, 2, -1, 1, 0])
              leafBlade(
                c,
                x + k * s * 0.08,
                hz + s * 0.1,
                s * (1.3 - Math.abs(k) * 0.12),
                s * 0.3,
                k * 0.33,
                a ? '#2C9C50' : '#1F8446',
                a ? '#5CCB66' : '#3FAE58',
              );
            if (p.b > 0.55) {
              c.fillStyle = '#FF6E86';
              for (let k = 0; k < 5; k++) {
                const t = -Math.PI / 2 + (k - 2) * 0.5;
                leafBlade(c, x + s * 0.3, hz - s * 0.62, s * 0.34, s * 0.12, t + Math.PI / 2, '#FF6E86', '#E04468');
              }
              c.fillStyle = '#FFE27A';
              circle(c, x + s * 0.3, hz - s * 0.64, s * 0.07);
              c.fill();
            }
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    drawGlow(c, '#FFFFE0', e.w * 0.7, e.horizon * 0.12, e.unit * (6.5 + e.pulse * 0.4), 0.95);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = e.w * (0.46 + i * 0.14),
        a = 0.1 + 0.04 * Math.sin(e.time * 0.6 + i * 2);
      const g = c.createLinearGradient(0, 0, 0, e.horizon);
      g.addColorStop(0, `rgba(255,255,200,${a})`);
      g.addColorStop(1, 'rgba(255,255,200,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, -10);
      c.lineTo(x + e.unit, -10);
      c.lineTo(x - e.unit * 1.2, e.horizon);
      c.lineTo(x - e.unit * 3.4, e.horizon);
      c.fill();
    }
    c.restore();
  },
  ambient(c, e) {
    for (let i = 0; i < 6; i++) {
      const x = drift(e, i * 2.4, 0.46),
        len = e.unit * (1 + (i % 3) * 0.7),
        sw = Math.sin(e.time * 0.8 + i) * e.unit * 0.18;
      c.strokeStyle = '#1F7A40';
      c.lineWidth = e.unit * 0.08;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x, -6);
      c.quadraticCurveTo(x + sw, len * 0.6, x + sw * 1.4, len);
      c.stroke();
      for (let k = 1; k < 5; k++)
        leafBlade(c, x + (sw * k) / 4, (len * k) / 4, e.unit * 0.28, e.unit * 0.1, k % 2 ? 2.1 : -2.1, '#3FAE58', '#23833F');
      if (i % 2) {
        const fx = x + sw * 1.4;
        for (let k = 0; k < 5; k++) {
          c.fillStyle = '#FF8FB0';
          circle(c, fx + Math.cos(k * 1.257) * e.unit * 0.1, len + Math.sin(k * 1.257) * e.unit * 0.1, e.unit * 0.08);
          c.fill();
        }
        c.fillStyle = '#FFE27A';
        circle(c, fx, len, e.unit * 0.06);
        c.fill();
      }
    }
    fireflies(c, e);
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.22) {
      const s = u * 0.2,
        q = r < 0.11 ? '#FF5A6E' : '#FFA53D';
      c.fillStyle = '#FFF1D6';
      roundRect(c, x - s * 0.34, y - s * 1.1, s * 0.68, s * 1.15, s * 0.28);
      c.fill();
      c.fillStyle = '#DDC7A0';
      c.fillRect(x - s * 0.34, y - s * 1, s * 0.22, s);
      c.fillStyle = mix(q, '#5A0E24', 0.25);
      c.beginPath();
      c.ellipse(x, y - s, s * 1.02, s * (0.84 + e.pulse * 0.08), 0, Math.PI, 0);
      c.quadraticCurveTo(x, y - s * 0.76, x - s * 1.02, y - s);
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = q;
      ellipse(c, x + s * 0.14, y - s * 1.14, s * 0.96, s * 0.72);
      c.fill();
      c.fillStyle = '#FFFFFF';
      circle(c, x - s * 0.4, y - s * 1.3, s * 0.17);
      c.fill();
      circle(c, x + s * 0.3, y - s * 1.5, s * 0.2);
      c.fill();
      c.restore();
    } else if (r < 0.55)
      for (let k = -2; k <= 2; k++)
        leafBlade(c, x + k * u * 0.05, y + u * 0.03, u * (0.42 - Math.abs(k) * 0.07), u * 0.09, k * 0.45, k % 2 ? '#2C9C50' : '#55CB62', '#1F7A40');
  },
};
