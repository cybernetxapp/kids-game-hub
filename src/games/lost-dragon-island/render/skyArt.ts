import type { IslandDef } from '../data/islands';
import { cloud, rock, sparkleStar } from './shapes';
import { mix, mulberry32, rgba, shade } from './color';

/** Everything that makes Skyhaven float: the open sky, the rock under each island and the rainbows between them. */

type Ctx = CanvasRenderingContext2D;
type C2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const PI = Math.PI;

/** One puffy cloud, painted once and then stamped (there are a lot of clouds up here). */
let cloudSprite: HTMLCanvasElement | null = null;
function cloudStamp(): HTMLCanvasElement | null {
  if (cloudSprite) return cloudSprite;
  const c = document.createElement('canvas');
  c.width = 330;
  c.height = 200;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.translate(165, 108);
  cloud(ctx, 0, 0, 110);
  cloudSprite = c;
  return c;
}

/** The sky behind and below the islands. Clouds drift and slide past more slowly than the land. */
export function drawSky(ctx: Ctx, w: number, h: number, cam: { x: number; y: number; zoom: number }, t: number, colors: [string, string]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.5, '#9CCBFA');
  g.addColorStop(1, colors[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * 0.82, h * 0.12, 8, w * 0.82, h * 0.12, Math.max(w, h) * 0.5);
  sun.addColorStop(0, 'rgba(255,250,215,0.95)');
  sun.addColorStop(0.12, 'rgba(255,240,190,0.55)');
  sun.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);
  const stamp = cloudStamp();
  if (!stamp) return;
  const rnd = mulberry32(5);
  for (let i = 0; i < 22; i++) {
    const depth = 0.25 + (i / 22) * 0.5;
    const size = (0.45 + depth) * cam.zoom;
    const cw = 330 * size;
    const ch = 200 * size;
    const span = w + cw * 2;
    const x = (((rnd() * span + t * (4 + i * 0.6) - cam.x * depth * cam.zoom) % span) + span) % span;
    const y = h / 2 + (rnd() * 1300 - 420 - cam.y * depth) * cam.zoom;
    ctx.globalAlpha = 0.35 + depth * 0.7;
    if (y > -ch && y < h + ch) ctx.drawImage(stamp, x - cw, y - ch / 2, cw, ch);
  }
  ctx.globalAlpha = 1;
}

/** Layered rock that tapers away below each floating island, with a waterfall tipping over the edge. */
export function paintFloatingBase(ctx: C2D, island: IslandDef) {
  const th = island.theme;
  const deep = mix(shade(th.cliff, -0.45), '#3A2A7A', 0.4);
  const layers = 26;
  for (const region of island.regions) {
    const size = Math.max(...region.circles.map((c) => c[2]));
    const depth = 46 + size * 0.62;
    for (let i = layers; i >= 0; i--) {
      const u = i / layers;
      const band = i % 5 === 0 ? -0.1 : 0;
      ctx.fillStyle = shade(mix(th.cliff, deep, u), band);
      ctx.beginPath();
      for (const [x, y, r] of region.circles) {
        const rr = (r + 14) * (1 - u * u * 0.82) * (1 + Math.sin(i * 1.9 + x) * 0.014);
        ctx.moveTo(x + rr, y);
        ctx.ellipse(x, y + 8 + u * depth * (r / size), rr, rr * 0.92 * (1 - u * 0.35), 0, 0, PI * 2);
      }
      ctx.fill();
    }
    // light catching the left side of the rock
    const [x, y, r] = region.circles[0];
    const glow = ctx.createRadialGradient(x - r * 0.7, y + r * 0.9, 4, x - r * 0.7, y + r * 0.9, r);
    glow.addColorStop(0, 'rgba(255,225,200,0.3)');
    glow.addColorStop(1, 'rgba(255,225,200,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 2, y, r * 3, r * 2);
    ctx.restore();
    // waterfall over the front edge
    const fx = x + r * 0.34;
    const fy = y + r * 0.86;
    const fall = ctx.createLinearGradient(0, fy, 0, fy + 190);
    fall.addColorStop(0, 'rgba(240,252,255,0.98)');
    fall.addColorStop(0.5, 'rgba(160,222,250,0.85)');
    fall.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fall;
    ctx.beginPath();
    ctx.moveTo(fx - 12, fy);
    ctx.bezierCurveTo(fx - 12, fy + 60, fx - 20, fy + 130, fx - 24, fy + 190);
    ctx.lineTo(fx + 24, fy + 190);
    ctx.bezierCurveTo(fx + 19, fy + 120, fx + 12, fy + 60, fx + 12, fy);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    for (const [dx, a, b] of [
      [-6, 12, 60],
      [1, 30, 96],
      [7, 8, 44],
    ]) {
      ctx.beginPath();
      ctx.moveTo(fx + dx, fy + a);
      ctx.lineTo(fx + dx * 1.3, fy + b);
      ctx.stroke();
    }
  }
}

const RAINBOW = ['#FF8FA3', '#FFC178', '#FFF08A', '#9BEFA6', '#8FD6FF', '#C3A6FF'];

/** The gap between two sky islands: sleepy stepping stones until it's lit, then a rainbow to walk on. */
export function drawRainbowBridge(ctx: Ctx, span: [number, number], done: boolean, t: number) {
  const x0 = -span[0] / 2;
  const y0 = -span[1] / 2;
  const top = Math.min(y0, -y0) - 30 - Math.hypot(...span) * 0.14;
  const bow = (o: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0 - o);
    ctx.quadraticCurveTo(0, top - o, -x0, -y0 - o);
  };
  const along = (u: number): [number, number] => [x0 * (1 - u) ** 2 - x0 * u * u, y0 * (1 - u) ** 2 + 2 * (1 - u) * u * top - y0 * u * u];
  ctx.save();
  ctx.lineCap = 'butt';
  if (done) {
    bow(1);
    ctx.strokeStyle = 'rgba(70,60,130,0.35)';
    ctx.lineWidth = 43;
    ctx.stroke();
    RAINBOW.forEach((c, i) => {
      bow(15 - i * 6);
      ctx.strokeStyle = c;
      ctx.lineWidth = 6.6;
      ctx.stroke();
    });
    bow(18);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const [x, y] = along((((t * 0.08 + i / 4) % 1) + 1) % 1);
      sparkleStar(ctx, x, y - 8, 5 + Math.sin(t * 5 + i) * 2, '#FFFFFF');
    }
  } else {
    bow(0);
    ctx.strokeStyle = rgba('#FFFFFF', 0.45);
    ctx.lineWidth = 26;
    ctx.setLineDash([16, 14]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const u of [0.18, 0.5, 0.82]) {
      const [x, y] = along(u);
      const bob = Math.sin(t * 1.3 + u * 9) * 4;
      rock(ctx, x, y + 6 + bob, 15, '#B9B2CC');
      sparkleStar(ctx, x + 3, y - 10 + bob, 3 + Math.sin(t * 3 + u * 8) * 1.4, '#FFF6C2');
    }
  }
  ctx.restore();
}
