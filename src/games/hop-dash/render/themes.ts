import type { ThemeId } from '../engine/types';
import { circle, drawGlow, ellipse, mix, rng, roundRect, starPath, vGradient, withAlpha, type Ctx } from './draw';

/** What a theme needs to know when drawing live (animated) parts. */
export interface ThemeEnv {
  w: number;
  h: number;
  /** Screen y of the ground line (world y = 0) for the current camera. */
  horizon: number;
  unit: number;
  /** Real time in seconds, for idle animation. */
  time: number;
  /** Music position in beats. */
  beat: number;
  /** 1 right on a beat, fading to 0 before the next. */
  pulse: number;
  camX: number;
  camY: number;
  reduced: boolean;
}

export type EdgeStyle = 'grass' | 'frosting' | 'sand' | 'moss' | 'neon';
export type BobberStyle = 'jelly' | 'bee' | 'comet' | 'gumball';

export interface LayerDef {
  parallax: number;
  /** Paint one seamless horizontal tile. `horizon` is the ground line inside the tile. */
  paint(ctx: Ctx, w: number, h: number, horizon: number, unit: number): void;
}

export interface Theme {
  id: ThemeId;
  sky: Array<[number, string]>;
  ground: { edge: EdgeStyle; top: string; topDark: string; body: string; bodyDark: string; speck: string };
  block: { fill: string; fillDark: string; top: string; edge: string };
  spike: { fill: string; fillDark: string; tip: string; edge: string };
  platform: { fill: string; edge: string };
  bobber: BobberStyle;
  pad: { cap: string; spots: string; stem: string };
  /** Glow colour for beat pulses, orbs and the finish gate. */
  glow: string;
  /** HUD and UI accent. */
  accent: string;
  particles: string[];
  /** Outline colour for objects (dark ink or neon). */
  ink: string;
  layers: LayerDef[];
  backdrop(ctx: Ctx, env: ThemeEnv): void;
  ambient(ctx: Ctx, env: ThemeEnv): void;
  /** Small decoration on the ground at screen (x, y); `r` is a stable 0..1 random. */
  deco(ctx: Ctx, x: number, y: number, unit: number, r: number, env: ThemeEnv): void;
}

/** Draw `fn` at x and wrapped copies so a layer tile repeats seamlessly. */
function wrap(w: number, x: number, size: number, fn: (x: number) => void) {
  fn(x);
  if (x - size < 0) fn(x + w);
  if (x + size > w) fn(x - w);
}

function hills(ctx: Ctx, w: number, base: number, amp: number, count: number, color: string, seed: number) {
  const r = rng(seed);
  const bumps = Array.from({ length: count }, (_, i) => ({ x: (i + r() * 0.6) * (w / count), rx: (w / count) * (0.7 + r() * 0.6), ry: amp * (0.6 + r() * 0.5) }));
  ctx.fillStyle = color;
  for (const b of bumps) wrap(w, b.x, b.rx, (x) => {
    ellipse(ctx, x, base, b.rx, b.ry);
    ctx.fill();
  });
  ctx.fillRect(0, base, w, 4000);
}

function cloud(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  circle(ctx, x, y, s * 0.5);
  ctx.fill();
  circle(ctx, x - s * 0.55, y + s * 0.15, s * 0.36);
  ctx.fill();
  circle(ctx, x + s * 0.55, y + s * 0.12, s * 0.4);
  ctx.fill();
  roundRect(ctx, x - s * 0.9, y + s * 0.05, s * 1.85, s * 0.42, s * 0.21);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Sunny Start
// ---------------------------------------------------------------------------
const sunny: Theme = {
  id: 'sunny',
  sky: [
    [0, '#4FB3FF'],
    [0.55, '#8FD3FF'],
    [1, '#D9F4FF'],
  ],
  ground: { edge: 'grass', top: '#6BD45A', topDark: '#43A83E', body: '#B9773F', bodyDark: '#8A5328', speck: '#D9995C' },
  block: { fill: '#F2A65A', fillDark: '#C97A34', top: '#6BD45A', edge: '#7A4A1E' },
  spike: { fill: '#B07CFF', fillDark: '#7B4BD8', tip: '#E9DCFF', edge: '#4B2A8F' },
  platform: { fill: '#FFFFFF', edge: '#7CC6FF' },
  bobber: 'bee',
  pad: { cap: '#FF6B8B', spots: '#FFFFFF', stem: '#FFE7C2' },
  glow: '#FFF3A8',
  accent: '#FFB020',
  particles: ['#FFD93D', '#FF8FAB', '#7CE38B', '#7CC6FF', '#FFFFFF'],
  ink: '#2B1E5C',
  layers: [
    {
      parallax: 0.04,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(11);
        for (let i = 0; i < 5; i++) {
          const x = (i + r() * 0.7) * (w / 5);
          const y = horizon * (0.12 + r() * 0.3);
          wrap(w, x, unit * 3, (cx) => cloud(ctx, cx, y, unit * (1.4 + r() * 0.8), 'rgba(255,255,255,0.92)'));
        }
      },
    },
    {
      parallax: 0.12,
      paint(ctx, w, _h, horizon, unit) {
        hills(ctx, w, horizon - unit * 0.6, unit * 4.2, 4, '#A6E3B8', 21);
      },
    },
    {
      parallax: 0.3,
      paint(ctx, w, _h, horizon, unit) {
        hills(ctx, w, horizon - unit * 0.2, unit * 2.6, 5, '#79CF7E', 31);
        const r = rng(32);
        for (let i = 0; i < 7; i++) {
          const x = r() * w;
          const s = unit * (0.7 + r() * 0.5);
          const base = horizon - unit * (0.6 + r() * 1.2);
          wrap(w, x, s * 2, (cx) => {
            ctx.fillStyle = '#8A5A2B';
            roundRect(ctx, cx - s * 0.12, base - s * 1.2, s * 0.24, s * 1.4, s * 0.1);
            ctx.fill();
            ctx.fillStyle = '#4DB45A';
            circle(ctx, cx, base - s * 1.5, s * 0.75);
            ctx.fill();
            ctx.fillStyle = '#6ACF6B';
            circle(ctx, cx - s * 0.2, base - s * 1.7, s * 0.42);
            ctx.fill();
          });
        }
      },
    },
  ],
  backdrop(ctx, env) {
    const s = env.unit * (1.5 + env.pulse * (env.reduced ? 0.04 : 0.12));
    const x = env.w * 0.82;
    const y = Math.max(env.unit * 1.8, env.horizon * 0.22) + env.camY * env.unit * 0.02;
    drawGlow(ctx, '#FFF6B0', x, y, s * 3.2, 0.9);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(env.time * 0.15);
    ctx.fillStyle = 'rgba(255, 230, 120, 0.55)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      roundRect(ctx, s * 1.15, -s * 0.09, s * 0.55, s * 0.18, s * 0.09);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#FFD93D';
    circle(ctx, x, y, s);
    ctx.fill();
    ctx.fillStyle = '#FFE98A';
    circle(ctx, x - s * 0.25, y - s * 0.25, s * 0.55);
    ctx.fill();
  },
  ambient(ctx, env) {
    if (env.reduced) return;
    // Drifting pollen sparkles
    for (let i = 0; i < 14; i++) {
      const sx = (((i * 197.3 - env.camX * env.unit * 0.5 + env.time * 18) % env.w) + env.w) % env.w;
      const sy = env.horizon * (0.25 + ((i * 0.137) % 0.6)) + Math.sin(env.time * 1.3 + i) * env.unit * 0.3;
      drawGlow(ctx, '#FFFFFF', sx, sy, env.unit * 0.18, 0.7);
    }
  },
  deco(ctx, x, y, unit, r, env) {
    if (r < 0.35) {
      const bob = env.pulse * unit * 0.06;
      const colors = ['#FF6B8B', '#FFD93D', '#FFFFFF', '#B07CFF'];
      const c = colors[Math.floor(r * 40) % colors.length];
      ctx.strokeStyle = '#3E9E3A';
      ctx.lineWidth = unit * 0.06;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - unit * 0.45 - bob);
      ctx.stroke();
      ctx.fillStyle = c;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + env.time * 0.5;
        circle(ctx, x + Math.cos(a) * unit * 0.11, y - unit * 0.5 - bob + Math.sin(a) * unit * 0.11, unit * 0.09);
        ctx.fill();
      }
      ctx.fillStyle = '#FFB020';
      circle(ctx, x, y - unit * 0.5 - bob, unit * 0.07);
      ctx.fill();
    } else if (r < 0.7) {
      ctx.fillStyle = '#4FBF48';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * unit * 0.1 - unit * 0.05, y);
        ctx.quadraticCurveTo(x + i * unit * 0.18, y - unit * 0.3, x + i * unit * 0.22, y - unit * (0.32 + env.pulse * 0.04));
        ctx.quadraticCurveTo(x + i * unit * 0.1, y - unit * 0.1, x + i * unit * 0.1 + unit * 0.05, y);
        ctx.fill();
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Candy Bounce
// ---------------------------------------------------------------------------
const candy: Theme = {
  id: 'candy',
  sky: [
    [0, '#FF8FC7'],
    [0.5, '#FFC2D9'],
    [1, '#FFE9D6'],
  ],
  ground: { edge: 'frosting', top: '#FFF1F7', topDark: '#FFB3D1', body: '#8B4A2B', bodyDark: '#5E2E18', speck: '#FFD93D' },
  block: { fill: '#FFCFA0', fillDark: '#E89B63', top: '#FF7EB6', edge: '#9C4F2A' },
  spike: { fill: '#FFB627', fillDark: '#FF7A1A', tip: '#FFFFFF', edge: '#A3461A' },
  platform: { fill: '#FFFFFF', edge: '#FF8FC7' },
  bobber: 'gumball',
  pad: { cap: '#55D6BE', spots: '#FFFFFF', stem: '#FFE7C2' },
  glow: '#FFFFFF',
  accent: '#FF4F9A',
  particles: ['#FF4F9A', '#FFD93D', '#55D6BE', '#9B7BFF', '#FFFFFF'],
  ink: '#5A1F3D',
  layers: [
    {
      parallax: 0.05,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(41);
        for (let i = 0; i < 6; i++) {
          const x = (i + r() * 0.6) * (w / 6);
          const y = horizon * (0.15 + r() * 0.35);
          const c = r() > 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(255,214,240,0.9)';
          wrap(w, x, unit * 3, (cx) => cloud(ctx, cx, y, unit * (1.2 + r()), c));
        }
      },
    },
    {
      parallax: 0.14,
      paint(ctx, w, _h, horizon, unit) {
        hills(ctx, w, horizon - unit * 0.8, unit * 3.6, 4, '#FFB0D0', 51);
        // Drippy ice-cream tops
        const r = rng(52);
        ctx.fillStyle = '#FFF4FA';
        for (let i = 0; i < 4; i++) {
          const x = (i + 0.3) * (w / 4);
          wrap(w, x, unit * 3, (cx) => {
            ellipse(ctx, cx, horizon - unit * 3.4, unit * 1.8, unit * 0.8);
            ctx.fill();
            for (let d = -2; d <= 2; d++) {
              roundRect(ctx, cx + d * unit * 0.6 - unit * 0.2, horizon - unit * 3.4, unit * 0.4, unit * (0.6 + r() * 0.9), unit * 0.2);
              ctx.fill();
            }
          });
        }
      },
    },
    {
      parallax: 0.32,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(61);
        const swirl = ['#FF4F9A', '#55D6BE', '#FFB627', '#9B7BFF'];
        for (let i = 0; i < 7; i++) {
          const x = r() * w;
          const s = unit * (0.7 + r() * 0.5);
          const base = horizon - unit * 0.2;
          const c = swirl[i % swirl.length];
          wrap(w, x, s * 1.5, (cx) => {
            ctx.fillStyle = '#FFFFFF';
            roundRect(ctx, cx - s * 0.08, base - s * 2.6, s * 0.16, s * 2.6, s * 0.08);
            ctx.fill();
            ctx.fillStyle = c;
            circle(ctx, cx, base - s * 2.8, s * 0.8);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = s * 0.14;
            ctx.beginPath();
            for (let a = 0; a < Math.PI * 5; a += 0.2) {
              const rr = (a / (Math.PI * 5)) * s * 0.65;
              const px = cx + Math.cos(a) * rr;
              const py = base - s * 2.8 + Math.sin(a) * rr;
              if (a === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          });
        }
      },
    },
  ],
  backdrop(ctx, env) {
    // Big soft candy sun
    const x = env.w * 0.8;
    const y = env.horizon * 0.28;
    const s = env.unit * (1.3 + env.pulse * (env.reduced ? 0.03 : 0.1));
    drawGlow(ctx, '#FFFFFF', x, y, s * 3, 0.7);
    ctx.fillStyle = '#FFF4B8';
    circle(ctx, x, y, s);
    ctx.fill();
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
  deco(ctx, x, y, unit, r, env) {
    if (r < 0.3) {
      // Gumdrop
      const c = ['#FF4F9A', '#55D6BE', '#9B7BFF', '#FFB627'][Math.floor(r * 40) % 4];
      const s = unit * (0.22 + env.pulse * 0.03);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.quadraticCurveTo(x - s, y - s * 1.6, x, y - s * 1.6);
      ctx.quadraticCurveTo(x + s, y - s * 1.6, x + s, y);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      circle(ctx, x - s * 0.35, y - s * 1.1, s * 0.22);
      ctx.fill();
    } else if (r < 0.5) {
      // Candy cane
      ctx.lineCap = 'round';
      ctx.lineWidth = unit * 0.1;
      ctx.strokeStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - unit * 0.6);
      ctx.arc(x + unit * 0.13, y - unit * 0.6, unit * 0.13, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#FF4F9A';
      ctx.setLineDash([unit * 0.08, unit * 0.1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  },
};

// ---------------------------------------------------------------------------
// Underwater Rush
// ---------------------------------------------------------------------------
const ocean: Theme = {
  id: 'ocean',
  sky: [
    [0, '#5EE2F0'],
    [0.45, '#1FA3C9'],
    [1, '#0E5A8A'],
  ],
  ground: { edge: 'sand', top: '#FFE2A8', topDark: '#F2C477', body: '#E8B66C', bodyDark: '#C48A43', speck: '#FFF2D1' },
  block: { fill: '#FF8C7A', fillDark: '#E0604F', top: '#FFE2A8', edge: '#8F2F3A' },
  spike: { fill: '#8E6CFF', fillDark: '#5E3FD1', tip: '#E6DDFF', edge: '#2F1B7A' },
  platform: { fill: '#BDF6FF', edge: '#FFFFFF' },
  bobber: 'jelly',
  pad: { cap: '#FFB347', spots: '#FFF3D6', stem: '#FFE7C2' },
  glow: '#B8FFF6',
  accent: '#26D7C4',
  particles: ['#B8FFF6', '#FFFFFF', '#FF8C7A', '#FFE2A8', '#8E6CFF'],
  ink: '#0B3558',
  layers: [
    {
      parallax: 0.08,
      paint(ctx, w, _h, horizon, unit) {
        hills(ctx, w, horizon - unit * 0.3, unit * 3.8, 5, '#2A7FA8', 71);
      },
    },
    {
      parallax: 0.22,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(81);
        const colors = ['#FF7FA0', '#FFB347', '#B57CFF', '#FF8C7A'];
        for (let i = 0; i < 8; i++) {
          const x = r() * w;
          const s = unit * (0.8 + r() * 0.8);
          const c = colors[i % colors.length];
          wrap(w, x, s * 2, (cx) => {
            // Branching coral
            ctx.strokeStyle = c;
            ctx.lineCap = 'round';
            ctx.lineWidth = s * 0.22;
            const branch = (bx: number, by: number, len: number, ang: number, depth: number) => {
              const ex = bx + Math.cos(ang) * len;
              const ey = by + Math.sin(ang) * len;
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(ex, ey);
              ctx.stroke();
              if (depth > 0) {
                branch(ex, ey, len * 0.7, ang - 0.5, depth - 1);
                branch(ex, ey, len * 0.7, ang + 0.5, depth - 1);
              }
            };
            branch(cx, horizon, s * 0.9, -Math.PI / 2, 2);
          });
        }
      },
    },
    {
      parallax: 0.38,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(91);
        for (let i = 0; i < 9; i++) {
          const x = r() * w;
          const hgt = unit * (2 + r() * 2.5);
          wrap(w, x, unit, (cx) => {
            ctx.strokeStyle = i % 2 ? '#2FBF71' : '#1E9E5A';
            ctx.lineWidth = unit * 0.28;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, horizon + unit * 0.2);
            for (let k = 1; k <= 6; k++) ctx.lineTo(cx + Math.sin(k * 1.3 + i) * unit * 0.3, horizon - (hgt * k) / 6);
            ctx.stroke();
          });
        }
      },
    },
  ],
  backdrop(ctx, env) {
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
  },
  ambient(ctx, env) {
    const n = env.reduced ? 8 : 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1, env.unit * 0.04);
    for (let i = 0; i < n; i++) {
      const speed = 20 + (i % 6) * 9;
      const sx = (((i * 157.3 - env.camX * env.unit * 0.3 + Math.sin(env.time + i) * 10) % env.w) + env.w) % env.w;
      const sy = env.h - ((env.time * speed + i * 97) % (env.h + 40));
      const r = env.unit * (0.06 + (i % 4) * 0.035);
      circle(ctx, sx, sy, r);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      circle(ctx, sx - r * 0.35, sy - r * 0.35, r * 0.3);
      ctx.fill();
    }
    if (env.reduced) return;
    // A little school of fish
    for (let i = 0; i < 3; i++) {
      const sx = env.w - (((env.time * 30 + i * 300) % (env.w + 200)) - 100);
      const sy = env.horizon * (0.3 + i * 0.12) + Math.sin(env.time * 2 + i) * env.unit * 0.2;
      ctx.fillStyle = ['#FFB347', '#FF7FA0', '#FFE066'][i];
      ellipse(ctx, sx, sy, env.unit * 0.28, env.unit * 0.15);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + env.unit * 0.22, sy);
      ctx.lineTo(sx + env.unit * 0.45, sy - env.unit * 0.14);
      ctx.lineTo(sx + env.unit * 0.45, sy + env.unit * 0.14);
      ctx.fill();
      ctx.fillStyle = '#0B3558';
      circle(ctx, sx - env.unit * 0.14, sy - env.unit * 0.03, env.unit * 0.035);
      ctx.fill();
    }
  },
  deco(ctx, x, y, unit, r) {
    if (r < 0.18) {
      // Starfish
      ctx.fillStyle = '#FF8C7A';
      starPath(ctx, x, y - unit * 0.12, unit * 0.2, unit * 0.09);
      ctx.fill();
    } else if (r < 0.34) {
      // Shell
      ctx.fillStyle = '#FFF2F0';
      ctx.beginPath();
      ctx.moveTo(x - unit * 0.18, y);
      ctx.quadraticCurveTo(x, y - unit * 0.36, x + unit * 0.18, y);
      ctx.fill();
      ctx.strokeStyle = '#F2B8B0';
      ctx.lineWidth = unit * 0.025;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + i * unit * 0.09, y - unit * 0.2);
        ctx.stroke();
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Jungle Jump
// ---------------------------------------------------------------------------
const jungle: Theme = {
  id: 'jungle',
  sky: [
    [0, '#C8F27A'],
    [0.5, '#7DD87A'],
    [1, '#3FA864'],
  ],
  ground: { edge: 'moss', top: '#5ED16A', topDark: '#2E9B4A', body: '#6B4A2B', bodyDark: '#45301B', speck: '#8C6A42' },
  block: { fill: '#B07A45', fillDark: '#7E5128', top: '#5ED16A', edge: '#4A2E14' },
  spike: { fill: '#E8505B', fillDark: '#B12F45', tip: '#FFD1D6', edge: '#6A1328' },
  platform: { fill: '#9BE37A', edge: '#2E9B4A' },
  bobber: 'bee',
  pad: { cap: '#FF5A6E', spots: '#FFFFFF', stem: '#FFF1D6' },
  glow: '#F6FF9E',
  accent: '#43C463',
  particles: ['#F6FF9E', '#5ED16A', '#FF5A6E', '#FFD93D', '#FFFFFF'],
  ink: '#1F3A12',
  layers: [
    {
      parallax: 0.06,
      paint(ctx, w, _h, horizon, unit) {
        hills(ctx, w, horizon - unit * 1.2, unit * 5, 5, '#A5DE86', 101);
      },
    },
    {
      parallax: 0.18,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(111);
        for (let i = 0; i < 6; i++) {
          const x = r() * w;
          const s = unit * (1 + r() * 0.6);
          wrap(w, x, s * 3, (cx) => {
            ctx.fillStyle = '#4E8B3A';
            roundRect(ctx, cx - s * 0.25, horizon - s * 5, s * 0.5, s * 5.2, s * 0.2);
            ctx.fill();
            ctx.fillStyle = '#5FB55A';
            for (let k = 0; k < 5; k++) {
              ellipse(ctx, cx + Math.cos(k * 1.26) * s * 1.2, horizon - s * 5 + Math.sin(k * 1.26) * s * 0.4, s * 1.3, s * 0.45, k * 1.26);
              ctx.fill();
            }
          });
        }
      },
    },
    {
      parallax: 0.34,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(121);
        // Ferns
        for (let i = 0; i < 10; i++) {
          const x = r() * w;
          const s = unit * (0.8 + r() * 0.6);
          wrap(w, x, s * 2, (cx) => {
            ctx.fillStyle = i % 2 ? '#2E9B4A' : '#3BB25A';
            for (let k = -2; k <= 2; k++) {
              ellipse(ctx, cx + k * s * 0.35, horizon - s * 0.7, s * 0.25, s * 0.9, k * 0.35);
              ctx.fill();
            }
          });
        }
      },
    },
  ],
  backdrop(ctx, env) {
    // Soft light through the canopy
    drawGlow(ctx, '#FFFDE0', env.w * 0.7, env.horizon * 0.1, env.unit * (6 + env.pulse * 0.4), 0.8);
    // Hanging vines from the top
    ctx.strokeStyle = '#2E7D3A';
    ctx.lineWidth = env.unit * 0.12;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = ((((i * 0.18 + 0.07) * env.w - env.camX * env.unit * 0.25) % env.w) + env.w) % env.w;
      const len = env.unit * (1.5 + (i % 3) * 0.9);
      const sway = Math.sin(env.time * 0.8 + i) * env.unit * 0.25;
      ctx.beginPath();
      ctx.moveTo(x, -5);
      ctx.quadraticCurveTo(x + sway, len * 0.6, x + sway * 1.5, len);
      ctx.stroke();
      ctx.fillStyle = '#4FBF5A';
      ellipse(ctx, x + sway * 1.5, len, env.unit * 0.2, env.unit * 0.11, 0.6);
      ctx.fill();
    }
  },
  ambient(ctx, env) {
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
  },
  deco(ctx, x, y, unit, r, env) {
    if (r < 0.22) {
      // Tiny mushroom
      const s = unit * 0.2;
      ctx.fillStyle = '#FFF1D6';
      roundRect(ctx, x - s * 0.35, y - s * 1.1, s * 0.7, s * 1.1, s * 0.3);
      ctx.fill();
      ctx.fillStyle = r < 0.11 ? '#FF5A6E' : '#FFB347';
      ctx.beginPath();
      ctx.ellipse(x, y - s * 1.05, s, s * (0.7 + env.pulse * 0.1), 0, Math.PI, 0);
      ctx.fill();
    } else if (r < 0.5) {
      ctx.fillStyle = '#2E9B4A';
      for (let k = -1; k <= 1; k++) {
        ellipse(ctx, x + k * unit * 0.1, y - unit * 0.18, unit * 0.06, unit * 0.22, k * 0.5);
        ctx.fill();
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Neon Galaxy
// ---------------------------------------------------------------------------
const galaxy: Theme = {
  id: 'galaxy',
  sky: [
    [0, '#0A0530'],
    [0.55, '#2A0F63'],
    [1, '#6A1E8F'],
  ],
  ground: { edge: 'neon', top: '#3CF2FF', topDark: '#FF4FD8', body: '#1A0B45', bodyDark: '#0D0530', speck: '#FF4FD8' },
  block: { fill: '#2B1470', fillDark: '#170A45', top: '#3CF2FF', edge: '#3CF2FF' },
  spike: { fill: '#FF4FD8', fillDark: '#B01FA0', tip: '#FFD6F6', edge: '#FFB3F0' },
  platform: { fill: '#3CF2FF', edge: '#FFFFFF' },
  bobber: 'comet',
  pad: { cap: '#FFE14F', spots: '#FFFFFF', stem: '#3CF2FF' },
  glow: '#3CF2FF',
  accent: '#FF4FD8',
  particles: ['#3CF2FF', '#FF4FD8', '#FFE14F', '#9B7BFF', '#FFFFFF'],
  ink: '#3CF2FF',
  layers: [
    {
      parallax: 0.03,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(131);
        for (let i = 0; i < 4; i++) {
          const x = r() * w;
          const y = horizon * (0.2 + r() * 0.5);
          const c = ['#FF4FD8', '#3C8CFF', '#9B4FFF'][i % 3];
          wrap(w, x, unit * 6, (cx) => drawGlow(ctx, c, cx, y, unit * (4 + r() * 3), 0.35));
        }
        for (let i = 0; i < 120; i++) {
          const x = r() * w;
          const y = r() * horizon;
          ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`;
          circle(ctx, x, y, Math.max(0.6, unit * 0.03 * r()));
          ctx.fill();
        }
      },
    },
    {
      parallax: 0.1,
      paint(ctx, w, _h, horizon, unit) {
        const r = rng(141);
        for (let i = 0; i < 3; i++) {
          const x = (i + 0.3 + r() * 0.4) * (w / 3);
          const y = horizon * (0.2 + r() * 0.35);
          const s = unit * (0.8 + r() * 1.2);
          const c = ['#FF9E5E', '#5EE6FF', '#C38BFF'][i];
          wrap(w, x, s * 3, (cx) => {
            ctx.fillStyle = vGradient(ctx, y - s, y + s, [
              [0, c],
              [1, mix(c, '#1A0B45', 0.55)],
            ]);
            circle(ctx, cx, y, s);
            ctx.fill();
            if (i !== 1) {
              ctx.strokeStyle = withAlpha('#FFFFFF', 0.6);
              ctx.lineWidth = s * 0.12;
              ellipse(ctx, cx, y, s * 1.8, s * 0.45, -0.3);
              ctx.stroke();
            }
          });
        }
      },
    },
    {
      parallax: 0.26,
      paint(ctx, w, _h, horizon, unit) {
        // Neon mountains
        const r = rng(151);
        ctx.strokeStyle = '#FF4FD8';
        ctx.lineWidth = Math.max(1.5, unit * 0.06);
        ctx.fillStyle = '#1A0B45';
        ctx.beginPath();
        ctx.moveTo(0, horizon);
        const n = 9;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= n; i++) pts.push([(i / n) * w, horizon - unit * (i === 0 || i === n ? 1.2 : 0.6 + r() * 3)]);
        for (const [x, y] of pts) ctx.lineTo(x, y);
        ctx.lineTo(w, horizon);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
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
  deco(ctx, x, y, unit, r, env) {
    if (r < 0.25) {
      const c = r < 0.12 ? '#3CF2FF' : '#FF4FD8';
      const s = unit * (0.18 + env.pulse * 0.04);
      drawGlow(ctx, c, x, y - s, s * 3, 0.5 + env.pulse * 0.4);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y - s * 2.2);
      ctx.lineTo(x + s * 0.6, y - s * 0.8);
      ctx.lineTo(x, y);
      ctx.lineTo(x - s * 0.6, y - s * 0.8);
      ctx.closePath();
      ctx.fill();
    }
  },
};

export const THEMES: Record<ThemeId, Theme> = { sunny, candy, ocean, jungle, galaxy };
