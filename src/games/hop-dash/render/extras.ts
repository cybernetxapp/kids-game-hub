import { circle, drawGlow, ellipse, starPath, type Ctx } from './draw';

/** Pick-ups and gadgets: the bubble shield, parasol, ride cloud and sparkles. */
const INK = '#2B1E5C';

/** A soap bubble. With `icon`, a little star floats inside so it reads as something to catch. */
export function drawBubble(c: Ctx, x: number, y: number, r: number, icon = false): void {
  drawGlow(c, '#BFF2FF', x, y, r * 1.7, 0.5);
  const g = c.createRadialGradient(x, y, r * 0.5, x, y, r);
  g.addColorStop(0, 'rgba(190,240,255,0.05)');
  g.addColorStop(0.8, 'rgba(160,225,255,0.32)');
  g.addColorStop(1, 'rgba(255,190,240,0.8)');
  c.fillStyle = g;
  circle(c, x, y, r);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.95)';
  c.lineWidth = r * 0.07;
  c.stroke();
  if (icon) {
    c.save();
    c.lineJoin = 'round';
    starPath(c, x, y + r * 0.04, r * 0.42, r * 0.22);
    c.strokeStyle = '#3BA7DA';
    c.lineWidth = r * 0.2;
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.restore();
  }
  c.lineCap = 'round';
  c.strokeStyle = '#FFFFFF';
  c.lineWidth = r * 0.12;
  c.beginPath();
  c.arc(x, y, r * 0.78, -1.1, -0.5);
  c.stroke();
}

/** A stripy parasol. (x, y) is where the handle is held; `open` is 0..1. */
export function drawParasol(c: Ctx, x: number, y: number, u: number, open: number, time: number): void {
  const colors = ['#FF6F91', '#FFFFFF', '#FFC93D', '#FFFFFF', '#5CC8F2'];
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(time * 3) * 0.08);
  c.scale(0.25 + 0.75 * open, 1);
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineWidth = u * 0.07;
  c.beginPath();
  c.moveTo(0, u * 0.4);
  c.lineTo(0, -u * 0.6);
  c.stroke();
  c.translate(0, u * 0.1);
  colors.forEach((color, i) => {
    const a = (i * 0.4 - 1) * u;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -u * 1.15);
    c.quadraticCurveTo(a * 1.02, -u * 1.05, a, -u * 0.4);
    c.quadraticCurveTo(a + u * 0.2, -u * 0.58, a + u * 0.4, -u * 0.4);
    c.quadraticCurveTo((a + u * 0.4) * 1.02, -u * 1.05, 0, -u * 1.15);
    c.fill();
  });
  c.beginPath();
  c.moveTo(-u, -u * 0.4);
  c.bezierCurveTo(-u * 0.95, -u * 1.4, u * 0.95, -u * 1.4, u, -u * 0.4);
  for (let i = 0; i < 5; i++) c.quadraticCurveTo(u * (0.8 - i * 0.4), -u * 0.58, u * (0.6 - i * 0.4), -u * 0.4);
  c.stroke();
  c.restore();
}

const PUFFS: ReadonlyArray<readonly [number, number, number]> = [
  [-0.7, 0.1, 0.34],
  [-0.25, -0.05, 0.44],
  [0.3, -0.04, 0.42],
  [0.74, 0.12, 0.32],
];

/** The little cloud Pip rides on. (x, y) is the middle of its top. */
export function drawRideCloud(c: Ctx, x: number, y: number, u: number): void {
  const pass = (grow: number, color: string, dy: number) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [px, py, r] of PUFFS) {
      c.moveTo(x + (px + r + grow) * u, y + (py + dy) * u);
      c.arc(x + px * u, y + (py + dy) * u, (r + grow) * u, 0, Math.PI * 2);
    }
    c.fill();
  };
  pass(0.07, INK, 0);
  pass(0, '#D9C8F5', 0);
  pass(-0.05, '#FFFFFF', -0.09);
}

/** A small twinkling diamond that marks a good path. Collecting them is just for fun. */
export function drawSpark(c: Ctx, x: number, y: number, r: number, time: number): void {
  const w = r * (0.75 + 0.25 * Math.sin(time * 4));
  drawGlow(c, '#FFF3A8', x, y, r * 2.2, 0.55);
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x, y - r * 1.15);
  c.quadraticCurveTo(x + w * 0.25, y - r * 0.25, x + w, y);
  c.quadraticCurveTo(x + w * 0.25, y + r * 0.25, x, y + r * 1.15);
  c.quadraticCurveTo(x - w * 0.25, y + r * 0.25, x - w, y);
  c.quadraticCurveTo(x - w * 0.25, y - r * 0.25, x, y - r * 1.15);
  c.strokeStyle = '#C9770A';
  c.lineWidth = r * 0.35;
  c.stroke();
  c.fillStyle = '#FFF3A8';
  c.fill();
}

/** A pointing hand by Pip: bobs while waiting, presses down (with a ring) when it is time. */
export function drawHand(c: Ctx, x: number, y: number, u: number, kind: 'tap' | 'hold', now: boolean, time: number): void {
  const beat = (time * 2.2) % 1;
  const press = now ? (kind === 'hold' ? 1 : 1 - Math.min(1, beat * 2)) : 0;
  c.save();
  c.translate(x, y + (now ? 0 : Math.sin(time * 5) * u * 0.08));
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (now) {
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = u * 0.09;
    c.globalAlpha = kind === 'hold' ? 0.95 : 1 - beat;
    ellipse(c, 0, 0, u * (0.35 + (kind === 'hold' ? 0.1 : beat * 0.4)), u * (0.35 + (kind === 'hold' ? 0.1 : beat * 0.4)));
    c.stroke();
    c.globalAlpha = 1;
  }
  c.scale(1 - press * 0.12, 1 - press * 0.12);
  // One finger pointing up at the ring, a thumb, and a round fist.
  const hand = (grow: number, color: string) => {
    c.strokeStyle = color;
    c.fillStyle = color;
    const line = (width: number, x0: number, y0: number, x1: number, y1: number) => {
      c.lineWidth = u * (width + grow);
      c.beginPath();
      c.moveTo(x0 * u, y0 * u);
      c.lineTo(x1 * u, y1 * u);
      c.stroke();
    };
    line(0.2, 0, 0.12, 0, 0.6);
    line(0.17, -0.2, 0.62, -0.06, 0.82);
    line(0.36, 0.08, 0.68, 0.2, 0.68);
    line(0.4, 0.08, 0.84, 0.16, 0.84);
  };
  hand(0.14, INK);
  hand(0, '#FFE2C4');
  c.strokeStyle = 'rgba(43,30,92,0.45)';
  c.lineWidth = u * 0.035;
  for (const kx of [0.13, 0.26]) {
    c.beginPath();
    c.moveTo(kx * u, u * 0.54);
    c.lineTo(kx * u, u * 0.68);
    c.stroke();
  }
  c.restore();
}
