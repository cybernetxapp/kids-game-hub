import { clamp, ease, mix, mulberry32 } from './color';

/**
 * Evenings. Every few minutes of play the sun goes down for a little while: lanterns light the
 * paths, windows glow and fireflies come out. It's only for looks, and it never hides anything:
 * bubbles, arrows and buttons are drawn on top at full brightness.
 */

type Ctx = CanvasRenderingContext2D;

/** Seconds of play for each part of a day. */
export const DAY_LENGTH = { day: 360, dusk: 30, night: 170, dawn: 30 };
const CYCLE = DAY_LENGTH.day + DAY_LENGTH.dusk + DAY_LENGTH.night + DAY_LENGTH.dawn;

/** 0 = full daylight, 1 = evening, after `t` seconds of play. */
export function eveningAmount(t: number): number {
  const k = ((t % CYCLE) + CYCLE) % CYCLE;
  const { day, dusk, night, dawn } = DAY_LENGTH;
  if (k < day) return 0;
  if (k < day + dusk) return ease((k - day) / dusk);
  if (k < day + dusk + night) return 1;
  return ease(1 - (k - day - dusk - night) / dawn);
}

export interface Light {
  x: number;
  y: number;
  r: number;
  color: 'warm' | 'fire' | 'blue' | 'green' | 'violet';
  strength: number;
  /** Draw a lantern post here too. */
  post?: boolean;
}

const RGB: Record<Light['color'] | 'fly', string> = { warm: '255,180,90', fire: '255,120,40', blue: '70,170,255', green: '150,230,90', violet: '190,130,255', fly: '220,255,140' };
const stamps = new Map<string, HTMLCanvasElement>();

/** Soft glows are painted once per colour and stamped, so a whole lit-up island stays quick to draw. */
function stamp(color: keyof typeof RGB): HTMLCanvasElement | null {
  const hit = stamps.get(color);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${RGB[color]},1)`);
  g.addColorStop(0.35, `rgba(${RGB[color]},0.42)`);
  g.addColorStop(1, `rgba(${RGB[color]},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  stamps.set(color, c);
  return c;
}

/**
 * Tints the finished picture and switches the lights on. `ctx` is in screen pixels;
 * `toScreen` turns world points into them.
 */
export function drawEvening(ctx: Ctx, amount: number, w: number, h: number, zoom: number, t: number, lights: readonly Light[], toScreen: (x: number, y: number) => { x: number; y: number }, calm: boolean) {
  const a = clamp(amount);
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(0, 0, 0, h);
  // a warm sunset on the way, then deep blue
  const dusk = Math.sin(a * Math.PI);
  g.addColorStop(0, mix(mix('#FFFFFF', '#6A6CC8', a), '#FFB48A', dusk * 0.45));
  g.addColorStop(0.6, mix(mix('#FFFFFF', '#8A7CD6', a), '#FF9E9E', dusk * 0.4));
  g.addColorStop(1, mix('#FFFFFF', '#6678CC', a));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const glow = (color: keyof typeof RGB, x: number, y: number, r: number, alpha: number) => {
    if (x < -r || y < -r || x > w + r || y > h + r) return;
    const s = stamp(color);
    if (!s) return;
    ctx.globalAlpha = clamp(alpha * a);
    ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  };
  for (const l of lights) {
    const p = toScreen(l.x, l.y);
    if (l.post) {
      const z = zoom;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a;
      ctx.fillStyle = '#3A2A4A';
      ctx.fillRect(p.x - 1.5 * z, p.y, 3 * z, 28 * z);
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2 * z, 7 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE9A8';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2 * z, 5.2 * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    const flicker = calm ? 1 : 0.94 + Math.sin(t * 5 + l.x) * 0.06;
    glow(l.color, p.x, p.y, l.r * zoom, l.strength * flicker);
  }
  // fireflies wander about near the land
  ctx.globalCompositeOperation = 'lighter';
  const rnd = mulberry32(17);
  for (let i = 0; i < 46; i++) {
    const bx = rnd() * 1600;
    const by = 120 + rnd() * 900;
    const s = calm ? 0 : t * (0.25 + rnd() * 0.3) + i;
    const p = toScreen(bx + Math.sin(s) * 40, by + Math.cos(s * 1.3) * 26);
    glow('fly', p.x, p.y, 12 * Math.max(0.7, zoom), 0.55 + Math.sin(t * 2.2 + i * 1.7) * 0.45);
  }
  ctx.restore();
}
