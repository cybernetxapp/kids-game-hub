import type { Theme, ThemeEnv } from '../themes';
import { circle, ellipse, mix, roundRect, starPath, withAlpha, type Ctx } from '../draw';
import { wrap, spread, ridge, haze, puffs, drift, leafBlade, TAU } from '../scenery';

/** Underwater Rush */
/** Light rays slanting down from the surface. */
function sunRays(ctx: Ctx, env: ThemeEnv) {
  // Sun rays from the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 0.19 + 0.05) % 1) * env.w - env.camX * env.unit * 0.02 * ((i % 3) + 1);
    const sx = ((x % env.w) + env.w) % env.w;
    const sway = Math.sin(env.time * 0.4 + i) * env.unit * 0.8;
    const a = 0.07 + 0.05 * Math.sin(env.time * 0.7 + i * 2) + env.pulse * 0.03;
    const g = ctx.createLinearGradient(0, 0, 0, env.horizon);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx - env.unit * 0.6, 0);
    ctx.lineTo(sx + env.unit * 0.6, 0);
    ctx.lineTo(sx + sway + env.unit * 2.4, env.horizon);
    ctx.lineTo(sx + sway - env.unit * 0.4, env.horizon);
    ctx.fill();
  }
  ctx.restore();
}

export const ocean: Theme = {
  id: 'ocean',
  platform: { fill: '#BDF6FF', edge: '#FFFFFF' },
  pad: { cap: '#FFB347', spots: '#FFF3D6', stem: '#FFE7C2' },
  bobber: 'jelly',
  glow: '#B8FFF6',
  accent: '#26D7C4',
  particles: ['#B8FFF6', '#FFFFFF', '#FF8C7A', '#FFE2A8', '#8E6CFF'],
  ink: '#0B3558',
  sky: [
    [0, '#86F3EE'],
    [0.3, '#35C3DB'],
    [0.75, '#127BAE'],
    [1, '#0C5188'],
  ],
  ground: {
    edge: 'sand',
    top: '#FFE9B8',
    topDark: '#EFBE74',
    lit: '#FFF8DD',
    body: '#EABB73',
    bodyDark: '#AD7435',
    speck: '#FFF2D1',
    bury: 'shells',
  },
  block: { kind: 'reef', fill: '#FF9B87', fillDark: '#D65750', top: '#FFE9B8', topDark: '#EFBE74', edge: '#7D2534' },
  spike: { fill: '#A084FF', fillDark: '#5535C4', tip: '#F0EAFF', edge: '#27156B', kind: 'shell' },
  pit: { far: '#1A6A96', deep: '#052744', lit: '#4FF0E0', kind: 'deep' },
  layers: [
    {
      parallax: 0.05,
      paint(c, w, _h, hz, u) {
        ridge(c, w, hz, u * 4.2, 70, '#2C9DC2', '#2587B2', undefined, [1, 2, 3, 5]);
        const x = w * 0.34,
          y = hz - u * 1.7,
          s = u * 1.4;
        c.save();
        c.translate(x, y);
        c.rotate(-0.14);
        c.fillStyle = '#1F7BA6';
        c.beginPath();
        c.moveTo(-s * 1.7, -s * 0.3);
        c.lineTo(s * 1.9, -s * 0.4);
        c.quadraticCurveTo(s * 1.5, s * 0.9, -s * 1.1, s * 0.8);
        c.closePath();
        c.fill();
        c.fillRect(-s * 0.2, -s * 2.1, s * 0.13, s * 1.8);
        c.fillRect(s * 0.8, -s * 1.5, s * 0.1, s * 1.2);
        c.beginPath();
        c.moveTo(-s * 0.1, -s * 2);
        c.quadraticCurveTo(s * 0.7, -s * 1.5, -s * 0.04, -s * 0.8);
        c.fill();
        c.fillStyle = '#4DB9D6';
        for (let k = -2; k <= 2; k++) {
          circle(c, k * s * 0.45, s * 0.14, s * 0.1);
          c.fill();
        }
        c.restore();
        haze(c, w, hz - u * 4, hz, '#2AA2C6', 0.7);
      },
    },
    {
      parallax: 0.14,
      paint(c, w, _h, hz, u) {
        const y = ridge(c, w, hz, u * 1.9, 71, '#2389AE', '#176A97', '#5CC9DC', [1, 3, 4]);
        for (const p of spread(w, 9, 72, 0.7)) {
          const s = u * (0.5 + p.a * 0.6);
          wrap(w, p.x, s * 2, (x) => {
            c.fillStyle = '#2C9CB9';
            if (p.i % 2) {
              for (let k = -1; k <= 1; k++) {
                roundRect(c, x + k * s * 0.36 - s * 0.14, y(p.x) - s * (1.3 - Math.abs(k) * 0.4), s * 0.28, s * 1.6, s * 0.14);
                c.fill();
              }
            } else
              puffs(
                c,
                [
                  [-0.5, -0.2, 0.5],
                  [0.1, -0.4, 0.6],
                  [0.6, -0.1, 0.45],
                ],
                x,
                y(p.x) + s * 0.2,
                s,
                '#2C9CB9',
              );
          });
        }
      },
    },
    {
      parallax: 0.27,
      paint(c, w, _h, hz, u) {
        const cols = ['#FF7FA0', '#FFB347', '#B98AFF', '#FF8C7A'];
        for (const p of spread(w, 8, 81, 0.5)) {
          const s = u * (0.75 + p.a * 0.4),
            q = cols[p.i % 4],
            d = mix(q, '#27407A', 0.4),
            l = mix(q, '#FFFFFF', 0.35);
          wrap(w, p.x, s * 2, (x) => {
            if (p.i % 4 === 0) {
              // fan coral
              c.fillStyle = d;
              c.beginPath();
              c.moveTo(x, hz);
              c.bezierCurveTo(x - s * 1.5, hz - s * 0.7, x - s * 1.1, hz - s * 2, x, hz - s * 2);
              c.bezierCurveTo(x + s * 1.1, hz - s * 2, x + s * 1.5, hz - s * 0.7, x, hz);
              c.fill();
              c.strokeStyle = q;
              c.lineCap = 'round';
              c.lineWidth = s * 0.1;
              for (let k = -3; k <= 3; k++) {
                c.beginPath();
                c.moveTo(x, hz - s * 0.1);
                c.quadraticCurveTo(x + k * s * 0.22, hz - s * 0.9, x + k * s * 0.3, hz - s * (1.82 - Math.abs(k) * 0.16));
                c.stroke();
              }
              c.strokeStyle = withAlpha(l, 0.7);
              c.lineWidth = s * 0.05;
              for (let k = 1; k < 4; k++) {
                c.beginPath();
                c.arc(x, hz - s * 0.1, s * k * 0.48, Math.PI * 1.22, Math.PI * 1.78);
                c.stroke();
              }
            } else if (p.i % 4 === 1) {
              // tube sponges
              for (const [dx, h] of [
                [-0.45, 1.1],
                [0.42, 1.3],
                [0, 1.8],
              ]) {
                const X = x + dx * s,
                  W = s * 0.5;
                c.fillStyle = (() => {
                  const g = c.createLinearGradient(X - W / 2, 0, X + W / 2, 0);
                  g.addColorStop(0, d);
                  g.addColorStop(0.6, q);
                  g.addColorStop(1, l);
                  return g;
                })();
                roundRect(c, X - W / 2, hz - h * s, W, h * s + s * 0.3, W * 0.3);
                c.fill();
                ellipse(c, X, hz - h * s + W * 0.12, W * 0.5, W * 0.2);
                c.fillStyle = l;
                c.fill();
                ellipse(c, X, hz - h * s + W * 0.13, W * 0.33, W * 0.12);
                c.fillStyle = mix(d, '#101040', 0.4);
                c.fill();
              }
            } else if (p.i % 4 === 2) {
              // branching coral, two tone
              const br = (bx: number, by: number, len: number, a: number, dep: number, col: string, off: number) => {
                const ex = bx + Math.cos(a) * len,
                  ey = by + Math.sin(a) * len;
                c.strokeStyle = col;
                c.lineWidth = s * (0.1 + dep * 0.05) * (off ? 0.4 : 1);
                c.beginPath();
                c.moveTo(bx + off, by - off);
                c.lineTo(ex + off, ey - off);
                c.stroke();
                if (dep) {
                  br(ex, ey, len * 0.74, a - 0.5, dep - 1, col, off);
                  br(ex, ey, len * 0.74, a + 0.45, dep - 1, col, off);
                }
              };
              c.lineCap = 'round';
              br(x, hz + s * 0.1, s * 0.85, -Math.PI / 2, 2, d, 0);
              br(x, hz + s * 0.1, s * 0.85, -Math.PI / 2, 2, q, s * 0.035);
              br(x, hz + s * 0.1, s * 0.85, -Math.PI / 2, 2, l, s * 0.06);
            } else {
              // brain coral
              c.fillStyle = d;
              c.beginPath();
              c.ellipse(x, hz, s * 1.05, s * 0.95, 0, Math.PI, 0);
              c.fill();
              c.save();
              c.beginPath();
              c.ellipse(x, hz, s * 1.05, s * 0.95, 0, Math.PI, 0);
              c.clip();
              c.fillStyle = q;
              circle(c, x + s * 0.2, hz - s * 0.12, s * 0.98);
              c.fill();
              c.strokeStyle = d;
              c.lineWidth = s * 0.06;
              for (let k = 0; k < 5; k++) {
                c.beginPath();
                for (let t = 0; t <= 1; t += 0.05) {
                  const X = x - s + t * s * 2,
                    Y = hz - s * (0.1 + k * 0.2) + Math.sin(t * 22 + k * 2) * s * 0.06;
                  t ? c.lineTo(X, Y) : c.moveTo(X, Y);
                }
                c.stroke();
              }
              c.restore();
            }
          });
        }
      },
    },
    {
      parallax: 0.42,
      paint(c, w, _h, hz, u) {
        for (const p of spread(w, 9, 91, 0.8)) {
          const h = u * (1.6 + p.a * 2),
            l = p.i % 2;
          wrap(w, p.x, u, (x) => {
            const at = (k: number) => [x + Math.sin(k * 5 + p.i) * u * 0.24, hz + u * 0.2 - h * k];
            c.lineCap = 'round';
            c.strokeStyle = l ? '#1D8F5C' : '#14774E';
            c.lineWidth = u * 0.1;
            c.beginPath();
            for (let k = 0; k <= 1.001; k += 0.05) {
              const [X, Y] = at(k);
              k ? c.lineTo(X, Y) : c.moveTo(X, Y);
            }
            c.stroke();
            for (let k = 1; k < 9; k++) {
              const [X, Y] = at(k / 9);
              leafBlade(c, X, Y, u * 0.5 * (1.15 - k / 12), u * 0.14, k % 2 ? 1 : -1, l ? '#35C77F' : '#22A067', l ? '#1D9C62' : '#157A50');
            }
          });
        }
      },
    },
  ],
  backdrop(c, e) {
    sunRays(c, e);
    const t = (e.time * 14 + 260) % (e.w + e.unit * 12),
      x = e.w + e.unit * 4 - t,
      y = e.horizon * 0.34 + Math.sin(e.time * 0.6) * e.unit * 0.2,
      s = e.unit * 1.15; // slow whale
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = '#1F86B4';
    c.beginPath();
    c.moveTo(x - s * 2, y);
    c.bezierCurveTo(x - s * 1.9, y - s * 1.2, x + s * 0.6, y - s * 1.2, x + s * 1.8, y - s * 0.1);
    c.quadraticCurveTo(x + s * 2.2, y - s * 0.5, x + s * 2.7, y - s * 0.65);
    c.quadraticCurveTo(x + s * 2.5, y - s * 0.1, x + s * 2.2, y + s * 0.05);
    c.quadraticCurveTo(x + s * 0.9, y + s * 0.95, x - s * 0.6, y + s * 0.85);
    c.bezierCurveTo(x - s * 1.6, y + s * 0.8, x - s * 2, y + s * 0.5, x - s * 2, y);
    c.fill();
    c.fillStyle = '#8FDDEB';
    c.beginPath();
    c.moveTo(x - s * 1.96, y + s * 0.25);
    c.quadraticCurveTo(x - s * 0.6, y + s * 0.55, x + s * 0.6, y + s * 0.6);
    c.quadraticCurveTo(x - s * 0.8, y + s * 1, x - s * 1.96, y + s * 0.25);
    c.fill();
    c.fillStyle = '#0C3A5E';
    circle(c, x - s * 1.4, y + s * 0.02, s * 0.08);
    c.fill();
    c.restore();
  },
  ambient(c, e) {
    const n = e.reduced ? 6 : 18;
    c.lineWidth = Math.max(1, e.unit * 0.035);
    for (let i = 0; i < n; i++) {
      const x = drift(e, i, 0.3),
        y = e.h - ((e.time * (20 + (i % 6) * 9) + i * 97) % (e.h + 40)),
        r = e.unit * (0.06 + (i % 4) * 0.04);
      c.fillStyle = 'rgba(200,255,250,.18)';
      circle(c, x, y, r);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.65)';
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)';
      circle(c, x + r * 0.35, y - r * 0.35, r * 0.22);
      c.fill();
    }
    const cols = ['#FFB347', '#FF7FA0', '#FFE066', '#FFB347', '#8CF0D0'];
    for (let i = 0; i < 5; i++) {
      const x = e.w + 60 - ((e.time * 34 + i * 60 + (i > 2 ? 420 : 0)) % (e.w + 160)),
        y = e.horizon * (0.4 + (i % 3) * 0.07 + (i > 2 ? 0.14 : 0)) + Math.sin(e.time * 2 + i) * e.unit * 0.12,
        s = e.unit * 0.24,
        q = cols[i],
        tl = Math.sin(e.time * 9 + i) * 0.25;
      c.save();
      c.translate(x, y);
      c.fillStyle = mix(q, '#A0308A', 0.2);
      c.beginPath();
      c.moveTo(s * 0.8, 0);
      c.lineTo(s * 1.5, -s * 0.55 + tl * s);
      c.quadraticCurveTo(s * 1.25, 0, s * 1.5, s * 0.55 + tl * s);
      c.fill();
      c.beginPath();
      c.moveTo(-s * 0.2, -s * 0.5);
      c.quadraticCurveTo(s * 0.2, -s, s * 0.5, -s * 0.4);
      c.fill();
      c.fillStyle = q;
      ellipse(c, 0, 0, s, s * 0.58);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillRect(-s * 0.2, -s * 0.52, s * 0.16, s * 1.04);
      c.fillStyle = '#FFFFFF';
      circle(c, -s * 0.52, -s * 0.1, s * 0.2);
      c.fill();
      c.fillStyle = '#0B3558';
      circle(c, -s * 0.57, -s * 0.1, s * 0.11);
      c.fill();
      c.restore();
    }
  },
  deco(c, x, y, u, r, e) {
    if (r < 0.18) {
      c.lineJoin = 'round';
      starPath(c, x, y - u * 0.13, u * 0.21, u * 0.11, 5, -1.3);
      c.fillStyle = '#FF9179';
      c.fill();
      c.strokeStyle = '#D65A55';
      c.lineWidth = u * 0.05;
      c.stroke();
      c.fillStyle = '#FFD3B8';
      for (let i = 0; i < 5; i++) {
        const a = -1.3 + (i / 5) * TAU;
        circle(c, x + Math.cos(a) * u * 0.1, y - u * 0.13 + Math.sin(a) * u * 0.1, u * 0.022);
        c.fill();
      }
    } else if (r < 0.34) {
      const s = u * 0.22;
      c.fillStyle = '#FFD9DF';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - s, y - s * 0.6);
      c.quadraticCurveTo(x - s * 0.7, y - s * 1.4, x, y - s * 1.4);
      c.quadraticCurveTo(x + s * 0.7, y - s * 1.4, x + s, y - s * 0.6);
      c.closePath();
      c.fill();
      c.strokeStyle = '#E58FA6';
      c.lineWidth = u * 0.025;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + i * s * 0.4, y - s * (1.34 - Math.abs(i) * 0.2));
        c.stroke();
      }
    } else if (r < 0.6) {
      for (let i = -1; i <= 1; i++) {
        const sw = Math.sin(e.time * 1.6 + x * 0.01 + i) * 0.14;
        leafBlade(c, x + i * u * 0.08, y + u * 0.03, u * (0.55 - Math.abs(i) * 0.14), u * 0.09, i * 0.25 + sw, '#36C583', '#1C8F5C');
      }
    } else if (r < 0.68) {
      c.fillStyle = '#C8862F';
      roundRect(c, x - u * 0.2, y - u * 0.24, u * 0.4, u * 0.26, u * 0.05);
      c.fill();
      c.fillStyle = '#E9A640';
      c.beginPath();
      c.ellipse(x, y - u * 0.23, u * 0.2, u * 0.15, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#FFE680';
      roundRect(c, x - u * 0.05, y - u * 0.28, u * 0.1, u * 0.12, u * 0.03);
      c.fill();
    }
  },
};
