/**
 * The newer drawing kit: crisp layered shading (a light edge, a shadow crescent and some bounce light) and
 * livelier faces. Creatures, heroes and scenery use it; powers and buttons use the simpler kit.ts.
 */
import { alpha, mix, shade, TAU, type Ctx } from './kit';
export { alpha, mix, shade, TAU, type Ctx };

export const P = (d: string) => new Path2D(d);
export const E = (x: number, y: number, rx: number, ry = rx, rot = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  return p;
};
export const S = (t: number, n = 1, o = 0) => Math.sin((t * n + o) * TAU);
const ink = (c: string) => shade(c, -0.64);

interface Form {
  y0?: number;
  y1?: number;
  s?: number;
  line?: number;
  hi?: number;
  lo?: number;
  rim?: string;
}
/** A solid shape lit from the top left. y0..y1 is its height, s the width of its light and shadow edges. */
export function form(c: Ctx, p: Path2D, col: string, o: Form = {}): void {
  const { y0 = -40, y1 = 0, s = 3, line = 1.5, hi = 0.5, lo = 0.5 } = o;
  const g = c.createLinearGradient(-4, y0, 4, y1);
  g.addColorStop(0, shade(col, 0.24));
  g.addColorStop(0.45, col);
  g.addColorStop(1, shade(col, -0.14));
  c.fillStyle = g;
  c.fill(p);
  c.save();
  c.clip(p);
  const edge = (dx: number, dy: number, fill: string) => {
    const q = new Path2D();
    q.rect(-200, -200, 400, 400);
    q.addPath(p, { e: dx, f: dy });
    c.fillStyle = fill;
    c.fill(q, 'evenodd');
  };
  edge(-s, -s * 1.15, alpha(shade(col, -0.42), lo));
  if (s >= 1.2) edge(-s * 0.36, -s * 0.36, alpha(o.rim ?? shade(col, 0.5), 0.5));
  edge(s * 0.5, s * 0.6, `rgba(255,255,255,${hi})`);
  c.restore();
  if (line) {
    c.lineWidth = line;
    c.lineJoin = 'round';
    c.strokeStyle = ink(col);
    c.stroke(p);
  }
}
export const fill = (c: Ctx, p: Path2D | string, col: string) => {
  c.fillStyle = col;
  c.fill(typeof p === 'string' ? P(p) : p);
};
export const stroke = (c: Ctx, p: Path2D | string, col: string, w: number) => {
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = col;
  c.stroke(typeof p === 'string' ? P(p) : p);
};
/** A limb or stalk: an outlined thick line with a light along it. */
export function tube(c: Ctx, d: string, col: string, w: number, l = 1.4): void {
  const p = P(d);
  stroke(c, p, ink(col), w + l * 2);
  stroke(c, p, shade(col, -0.08), w);
  c.save();
  c.translate(-w * 0.16, -w * 0.2);
  stroke(c, p, alpha(shade(col, 0.45), 0.75), w * 0.28);
  c.restore();
}
export const shine = (c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.8, rot = -0.5) => fill(c, E(x, y, rx, ry, rot), `rgba(255,255,255,${a})`);
export function at(c: Ctx, x: number, y: number, rot: number, draw: () => void, k = 1): void {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  if (k !== 1) c.scale(k, k);
  draw();
  c.restore();
}
export function sparkle(c: Ctx, x: number, y: number, r: number, col = '#ffffff'): void {
  fill(
    c,
    P(
      `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`,
    ),
    col,
  );
}
export function clipTo(c: Ctx, p: Path2D, draw: () => void): void {
  c.save();
  c.clip(p);
  draw();
  c.restore();
}
export const blush = (c: Ctx, x: number, y: number, gap: number, r = 2.8, col = '#ff6f92', a = 0.5) => {
  for (const s of [-1, 1]) fill(c, E(x + s * gap, y, r, r * 0.62), alpha(col, a));
};

export type Look = 'cheeky' | 'grumpy' | 'sly' | 'wide' | 'sleepy' | 'joy' | 'worried' | 'silly';
interface Eyes {
  gap?: number;
  r?: number;
  look?: Look;
  lx?: number;
  ly?: number;
  iris?: string;
  skin?: string;
  ink?: string;
  brow?: boolean;
}
export function eye(c: Ctx, x: number, y: number, r: number, s: number, look: Look, o: Eyes = {}): void {
  const { lx = 0.28, ly = 0.08, iris = '#5b3a86', skin = '#ffffff' } = o;
  const k = o.ink ?? '#3a2040';
  const w = Math.max(1, r * 0.24);
  if (look === 'joy') {
    c.beginPath();
    c.arc(x, y + r * 0.5, r * 0.8, 1.12 * Math.PI, 1.88 * Math.PI);
    c.lineWidth = w * 1.6;
    c.lineCap = 'round';
    c.strokeStyle = k;
    c.stroke();
    return;
  }
  const rr = look === 'silly' && s > 0 ? r * 1.2 : r;
  const ball = E(x, y, rr * 0.95, rr * 1.12);
  fill(c, ball, '#ffffff');
  clipTo(c, ball, () => {
    fill(c, E(x, y - rr * 1.25, rr * 1.3, rr * 0.8), 'rgba(90,70,140,.2)');
    const pr = rr * (look === 'wide' ? 0.56 : look === 'silly' ? (s > 0 ? 0.46 : 0.62) : 0.7);
    const px = x + lx * rr * 0.4,
      py = y + ly * rr * 0.5;
    const g = c.createLinearGradient(0, py - pr, 0, py + pr);
    g.addColorStop(0, shade(iris, -0.45));
    g.addColorStop(1, shade(iris, 0.3));
    c.fillStyle = g;
    c.fill(E(px, py, pr * 0.95, pr * 1.1));
    fill(c, E(px, py, pr * 0.52, pr * 0.64), '#22122e');
    fill(c, E(px - pr * 0.32, py - pr * 0.45, pr * 0.36), '#ffffff');
    fill(c, E(px + pr * 0.4, py + pr * 0.45, pr * 0.17), 'rgba(255,255,255,.85)');
    const lid = (inner: number, outer: number) => {
      fill(c, P(`M${x - s * rr * 1.4} ${y + rr * inner}L${x + s * rr * 1.4} ${y + rr * outer}V${y - rr * 2}H${x - s * rr * 1.4}Z`), shade(skin, -0.1));
      stroke(c, P(`M${x - s * rr * 1.4} ${y + rr * inner}L${x + s * rr * 1.4} ${y + rr * outer}`), k, w * 1.25);
    };
    if (look === 'grumpy') lid(0.02, -1);
    else if (look === 'sly') lid(-0.3, -0.42);
    else if (look === 'sleepy') lid(0.12, 0.2);
    else if (look === 'cheeky' && s < 0) lid(-0.12, -0.5);
    else if (look === 'worried') lid(-1.05, -0.45);
  });
  stroke(c, ball, k, w);
  if (o.brow === false) return;
  const b = (a: number, d: number) => stroke(c, P(`M${x - s * rr * 0.75} ${y + rr * a}Q${x + s * rr * 0.1} ${y + rr * (Math.min(a, d) - 0.18)} ${x + s * rr * 1.05} ${y + rr * d}`), k, w * 1.7);
  if (look === 'grumpy') b(-0.72, -1.6);
  else if (look === 'cheeky') {
    if (s < 0) b(-0.95, -1.3);
    else b(-1.75, -1.6);
  } else if (look === 'worried') b(-1.85, -1.25);
}
export function eyes(c: Ctx, x: number, y: number, o: Eyes = {}): void {
  const { gap = 9, r = 4.6, look = 'cheeky' } = o;
  for (const s of [-1, 1]) eye(c, x + (s * gap) / 2 + s * r * 0.35, y, r, s, look, o);
}

export type Mouth = 'grin' | 'fang' | 'tongue' | 'frown' | 'oh' | 'smile' | 'wobble' | 'teeth';
export function mouth(c: Ctx, x: number, y: number, w: number, kind: Mouth, k = '#3a2040'): void {
  const l = Math.max(1.1, w * 0.17);
  const open = (d: string, inside?: () => void) => {
    const p = P(d);
    fill(c, p, '#7a1f44');
    clipTo(c, p, () => {
      fill(c, E(x + w * 0.1, y + w * 1.05, w * 0.62, w * 0.5), '#ff7f9f');
      inside?.();
    });
    stroke(c, p, k, l);
  };
  const D = `M${x - w} ${y}Q${x} ${y + w * 0.28} ${x + w} ${y - w * 0.12}Q${x + w * 0.8} ${y + w * 1.15} ${x} ${y + w * 1.1}Q${x - w * 0.85} ${y + w} ${x - w} ${y}Z`;
  if (kind === 'grin') open(D, () => fill(c, P(`M${x - w} ${y}Q${x} ${y + w * 0.28} ${x + w} ${y - w * 0.12}L${x + w} ${y + w * 0.14}Q${x} ${y + w * 0.6} ${x - w} ${y + w * 0.26}Z`), '#fff'));
  else if (kind === 'teeth')
    open(D, () => {
      for (const i of [-0.6, 0, 0.6]) fill(c, P(`M${x + (i - 0.22) * w} ${y - w * 0.2}h${w * 0.44}l${-w * 0.22} ${w * 0.75}Z`), '#fff');
    });
  else if (kind === 'fang') {
    open(`M${x - w} ${y}Q${x} ${y + w * 0.3} ${x + w * 1.1} ${y - w * 0.4}Q${x + w * 0.4} ${y + w * 1.05} ${x - w} ${y}Z`);
    fill(c, P(`M${x + w * 0.3} ${y + w * 0.06}l${w * 0.42} ${-w * 0.14}l${-w * 0.13} ${w * 0.56}Z`), '#fff');
  } else if (kind === 'tongue') {
    stroke(c, P(`M${x - w} ${y}Q${x} ${y + w * 0.6} ${x + w} ${y - w * 0.1}`), k, l);
    const t = P(`M${x - w * 0.1} ${y + w * 0.28}q${-w * 0.1} ${w * 1.1} ${w * 0.4} ${w * 1.05}q${w * 0.48} ${-w * 0.1} ${w * 0.3} ${-w * 1.2}Z`);
    fill(c, t, '#ff7f9f');
    stroke(c, t, k, l * 0.8);
  } else if (kind === 'frown') stroke(c, P(`M${x - w * 0.85} ${y + w * 0.5}Q${x} ${y - w * 0.4} ${x + w * 0.85} ${y + w * 0.5}`), k, l);
  else if (kind === 'wobble') stroke(c, P(`M${x - w} ${y + w * 0.2}q${w * 0.35} ${-w * 0.5} ${w * 0.68} 0t${w * 0.68} 0t${w * 0.6} ${-w * 0.1}`), k, l);
  else if (kind === 'oh') {
    fill(c, E(x, y + w * 0.3, w * 0.5, w * 0.66), '#7a1f44');
    stroke(c, E(x, y + w * 0.3, w * 0.5, w * 0.66), k, l * 0.8);
  } else stroke(c, P(`M${x - w * 0.85} ${y}Q${x} ${y + w * 0.85} ${x + w * 0.85} ${y - w * 0.05}`), k, l);
}
/** A proper jewelled crown, w wide, sitting at (x, y). */
export function crown2(c: Ctx, x: number, y: number, w: number, tilt = 0): void {
  at(c, x, y, tilt, () => {
    const h = w * 0.62;
    form(c, P(`M${-w / 2} 0L${-w * 0.58} ${-h * 0.95}L${-w * 0.27} ${-h * 0.5}L0 ${-h * 1.25}L${w * 0.27} ${-h * 0.5}L${w * 0.58} ${-h * 0.95}L${w / 2} 0Q0 ${h * 0.3} ${-w / 2} 0Z`), '#ffce38', {
      y0: -h,
      s: w * 0.1,
      line: 1.3,
    });
    for (const [a, b] of [
      [-0.58, -0.98],
      [0, -1.3],
      [0.58, -0.98],
    ])
      form(c, E(a * w, b * h, w * 0.085), '#fff3c0', { y0: b * h - 2, y1: b * h + 2, s: 0.6, line: 0.9 });
    stroke(c, P(`M${-w * 0.5} ${-h * 0.17}Q0 ${h * 0.12} ${w * 0.5} ${-h * 0.17}`), '#d8912a', w * 0.05);
    for (const [col, a] of [
      ['#ff4f74', -0.3],
      ['#39b6ff', 0],
      ['#5fd968', 0.3],
    ] as const) {
      fill(c, E(a * w, -h * 0.3, w * 0.085, w * 0.1), col);
      shine(c, a * w - w * 0.025, -h * 0.35, w * 0.03, w * 0.025, 0.95);
    }
  });
}
export function feet2(c: Ctx, t: number, gap: number, col: string, rx = 5.4, ry = 3.5): void {
  for (const s of [-1, 1]) form(c, E(s * gap + S(t) * s * 2.5 + 1, -2.6 - Math.max(0, S(t, 1, s * 0.25)) * 3, rx, ry), col, { y0: -7, s: 1.4, line: 1.2 });
}
