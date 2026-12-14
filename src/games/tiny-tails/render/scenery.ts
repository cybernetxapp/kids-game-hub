import { mix, starPath } from './kit';

/** Drawing helpers shared by the room and the garden: outlined shapes, soft light and the sky. */

export type C = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const INK = '#6B4B5E';

export function shape(c: C, fill: string | CanvasGradient, draw: () => void, stroke: string | null = INK, lw = 2) {
  c.beginPath();
  draw();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function vgrad(c: C, y0: number, y1: number, a: string, b: string) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

export function glow(c: C, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

export const rr = (c: C, x: number, y: number, w: number, h: number, r: number | number[]) => c.roundRect(x, y, w, h, r);

/** Sky colours for a local hour. `night` runs from 0 (full day) to 1 (full night). */
export function skyColors(h: number): { top: string; bottom: string; night: number } {
  if (h >= 7.5 && h < 17) return { top: '#7CC8FF', bottom: '#CDEBFF', night: 0 };
  if (h >= 17 && h < 19.5) {
    const k = (h - 17) / 2.5;
    return { top: mix('#7CC8FF', '#6B5BB8', k), bottom: mix('#FFD3A8', '#FF9FA8', k), night: k * 0.6 };
  }
  if (h >= 5.5 && h < 7.5) {
    const k = (h - 5.5) / 2;
    return { top: mix('#2C2D6B', '#7CC8FF', k), bottom: mix('#FFB8C9', '#CDEBFF', k), night: 1 - k };
  }
  return { top: '#1E2257', bottom: '#3C3F8F', night: 1 };
}

/** Sun or moon, stars and drifting clouds inside a box. */
export function drawSky(c: C, hour: number, t: number, x: number, y: number, w: number, h: number, u: number) {
  const sky = skyColors(hour);
  c.fillStyle = vgrad(c, y, y + h, sky.top, sky.bottom);
  c.fillRect(x, y, w, h);
  if (sky.night > 0.5) {
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 1.2 + i));
      starPath(c, x + (((i * 53) % 100) / 100) * w, y + (((i * 37) % 100) / 100) * h * 0.7, (i % 4 ? 2 : 3.4) * u, true, 4, 0.35);
    }
    c.globalAlpha = 1;
    const mx = x + w * 0.7;
    const my = y + h * 0.3;
    glow(c, mx, my, 46 * u, '255,244,200', 0.55);
    c.fillStyle = '#FFF3C4';
    c.beginPath();
    c.arc(mx, my, 15 * u, Math.PI * 0.35, Math.PI * 1.5);
    c.arc(mx + 7 * u, my - 4 * u, 12 * u, Math.PI * 1.35, Math.PI * 0.52, true);
    c.fill();
  } else {
    const k = Math.max(0, Math.min(1, (hour - 6) / 13));
    const sx = x + w * (0.15 + 0.7 * k);
    const sy = y + h * (0.6 - Math.sin(k * Math.PI) * 0.38);
    glow(c, sx, sy, 44 * u, '255,236,150', 0.8);
    c.fillStyle = hour > 17 ? '#FFB56B' : '#FFE272';
    c.beginPath();
    c.arc(sx, sy, 13 * u, 0, TAU);
    c.fill();
  }
  for (const [o, oy, s] of [[0.1, 0.32, 1], [0.6, 0.5, 0.75]]) {
    const cx = x - 30 * u + ((o * w + t * 3 * u) % (w + 60 * u));
    c.fillStyle = `rgba(255,255,255,${0.92 - sky.night * 0.75})`;
    c.beginPath();
    for (const [dx, dy, r] of [[-12, 2, 8], [0, -3, 11], [12, 2, 8]]) {
      c.moveTo(cx + dx * u * s, y + h * oy + dy * u * s);
      c.arc(cx + dx * u * s, y + h * oy + dy * u * s, r * u * s, 0, TAU);
    }
    c.fill();
  }
}
