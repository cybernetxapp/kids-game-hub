/** Colour helpers and the little drawing kit every picture in the game is built from. */

export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

const cache = new Map<string, [number, number, number]>();
function parse(c: string): [number, number, number] {
  const hit = cache.get(c);
  if (hit) return hit;
  const h = c.slice(1);
  const f = h.length === 3 ? h.replace(/./g, '$&$&') : h;
  const out: [number, number, number] = [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  cache.set(c, out);
  return out;
}
const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

/** Mix two #hex colours. */
export function mix(a: string, b: string, k: number): string {
  const p = parse(a);
  const q = parse(b);
  return `#${hex(p[0] + (q[0] - p[0]) * k)}${hex(p[1] + (q[1] - p[1]) * k)}${hex(p[2] + (q[2] - p[2]) * k)}`;
}
/** Lighter (amt > 0, warm white) or darker (amt < 0, towards plum so shadows never look dirty). */
export const shade = (c: string, amt: number): string => (amt > 0 ? mix(c, '#fffdf2', amt) : mix(c, '#2a1440', -amt));
export function alpha(c: string, a: number): string {
  const [r, g, b] = parse(c);
  return `rgba(${r},${g},${b},${a})`;
}

/** Soft, round, lit-from-the-top-left shading. */
export function glow3d(c: Ctx, x: number, y: number, r: number, col: string): CanvasGradient {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r * 1.12);
  g.addColorStop(0, shade(col, 0.45));
  g.addColorStop(0.42, shade(col, 0.06));
  g.addColorStop(0.8, shade(col, -0.16));
  g.addColorStop(1, shade(col, -0.3));
  return g;
}

/** A shaded ellipse with a soft dark outline: most bodies are made of these. */
export function ball(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, line = 1.6, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = glow3d(c, x, y, Math.max(rx, ry), col);
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = shade(col, -0.55);
    c.stroke();
  }
}

/** Any path with the same shading. (x, y, r) is roughly its middle and size. */
export function shape(c: Ctx, x: number, y: number, r: number, col: string, path: () => void, line = 1.6): void {
  c.beginPath();
  path();
  c.fillStyle = glow3d(c, x, y, r, col);
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.lineJoin = 'round';
    c.strokeStyle = shade(col, -0.55);
    c.stroke();
  }
}

export function flat(c: Ctx, col: string, path: () => void): void {
  c.beginPath();
  path();
  c.fillStyle = col;
  c.fill();
}

export function line(c: Ctx, col: string, w: number, path: () => void): void {
  c.beginPath();
  path();
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = col;
  c.stroke();
}

/** White shine on something glossy. */
export function shine(c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.55, rot = -0.5): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = `rgba(255,255,255,${a})`;
  c.fill();
}

export type Mood = 'mischief' | 'grumpy' | 'silly' | 'happy' | 'shy' | 'ooh';

export interface FaceOpts {
  /** Distance between the eyes. */
  gap?: number;
  /** Eye size. */
  r?: number;
  mood?: Mood;
  /** Where the pupils look, -1..1. */
  lx?: number;
  ly?: number;
  blink?: boolean;
  iris?: string;
  skin?: string;
  ink?: string;
  mouth?: boolean;
  mouthY?: number;
  mouthW?: number;
}

/** Big expressive eyes, brows and a mouth, centred on (x, y). */
export function face(c: Ctx, x: number, y: number, o: FaceOpts = {}): void {
  const { gap = 9, r = 5, mood = 'happy', lx = 0.25, ly = 0.1, blink = false, iris = '#3a2350', skin = '#ffffff', ink = '#3a2040', mouth = true } = o;
  for (const s of [-1, 1]) {
    const ex = x + (s * gap) / 2 + s * r * 0.35;
    const er = mood === 'silly' && s > 0 ? r * 1.18 : r;
    if (blink) {
      line(c, ink, Math.max(1.4, r * 0.28), () => c.arc(ex, y - r * 0.1, er * 0.75, 0.15 * Math.PI, 0.85 * Math.PI));
      continue;
    }
    c.beginPath();
    c.ellipse(ex, y, er * 0.92, er * 1.12, 0, 0, TAU);
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineWidth = Math.max(1, r * 0.2);
    c.strokeStyle = ink;
    c.stroke();
    const px = ex + lx * er * 0.34;
    const py = y + ly * er * 0.4;
    const pr = er * (mood === 'ooh' ? 0.42 : mood === 'silly' ? (s > 0 ? 0.42 : 0.6) : 0.66);
    flat(c, iris, () => c.ellipse(px, py, pr * 0.92, pr * 1.08, 0, 0, TAU));
    flat(c, '#ffffff', () => c.arc(px - pr * 0.3, py - pr * 0.42, pr * 0.36, 0, TAU));
    flat(c, 'rgba(255,255,255,.75)', () => c.arc(px + pr * 0.34, py + pr * 0.4, pr * 0.18, 0, TAU));
    if (mood === 'mischief' || mood === 'grumpy') {
      // a heavy lid slanting in towards the nose
      c.save();
      c.beginPath();
      c.ellipse(ex, y, er * 0.98, er * 1.18, 0, 0, TAU);
      c.clip();
      const inner = mood === 'grumpy' ? 0.02 : -0.2;
      const outer = mood === 'grumpy' ? -0.95 : -0.75;
      c.beginPath();
      c.moveTo(ex - s * er * 1.3, y + er * inner);
      c.lineTo(ex + s * er * 1.3, y + er * outer);
      c.lineTo(ex + s * er * 1.3, y - er * 2);
      c.lineTo(ex - s * er * 1.3, y - er * 2);
      c.closePath();
      c.fillStyle = skin;
      c.fill();
      c.restore();
      line(c, ink, Math.max(1.5, r * 0.34), () => {
        c.moveTo(ex - s * er * 1.05, y + er * (inner + 0.02));
        c.lineTo(ex + s * er * 1.1, y + er * (outer - 0.05));
      });
    } else if (mood === 'shy') {
      line(c, ink, Math.max(1.2, r * 0.24), () => {
        c.moveTo(ex - s * er * 0.6, y - er * 1.75);
        c.lineTo(ex + s * er * 0.6, y - er * 1.35);
      });
    }
  }
  if (!mouth) return;
  const my = y + r * 1.1 + (o.mouthY ?? r * 0.75);
  const mw = o.mouthW ?? r * 0.9;
  const lw = Math.max(1.3, r * 0.26);
  if (mood === 'grumpy') line(c, ink, lw, () => c.arc(x, my + mw * 0.8, mw * 0.85, 1.2 * Math.PI, 1.8 * Math.PI));
  else if (mood === 'mischief') {
    flat(c, '#8c2a4a', () => {
      c.moveTo(x - mw, my - mw * 0.1);
      c.quadraticCurveTo(x + mw * 0.2, my + mw * 1.3, x + mw * 1.15, my - mw * 0.45);
      c.quadraticCurveTo(x, my + mw * 0.3, x - mw, my - mw * 0.1);
    });
    line(c, ink, lw, () => {
      c.moveTo(x - mw, my - mw * 0.1);
      c.quadraticCurveTo(x, my + mw * 0.3, x + mw * 1.15, my - mw * 0.45);
    });
    flat(c, '#ffffff', () => {
      c.moveTo(x + mw * 0.3, my + mw * 0.06);
      c.lineTo(x + mw * 0.75, my - mw * 0.12);
      c.lineTo(x + mw * 0.6, my + mw * 0.38);
    });
  } else if (mood === 'silly') {
    flat(c, '#8c2a4a', () => c.arc(x, my, mw, 0, Math.PI));
    flat(c, '#ff8aa8', () => c.ellipse(x + mw * 0.2, my + mw * 0.75, mw * 0.5, mw * 0.65, 0, 0, TAU));
    line(c, ink, lw * 0.8, () => {
      c.moveTo(x - mw, my);
      c.lineTo(x + mw, my);
    });
  } else if (mood === 'ooh') flat(c, '#8c2a4a', () => c.ellipse(x, my + mw * 0.2, mw * 0.5, mw * 0.65, 0, 0, TAU));
  else if (mood === 'shy') line(c, ink, lw, () => c.arc(x, my - mw * 0.35, mw * 0.5, 0.15 * Math.PI, 0.85 * Math.PI));
  else {
    flat(c, '#8c2a4a', () => {
      c.arc(x, my - mw * 0.1, mw * 0.95, 0, Math.PI);
      c.closePath();
    });
    flat(c, '#ff8aa8', () => c.ellipse(x, my + mw * 0.55, mw * 0.5, mw * 0.3, 0, 0, TAU));
  }
}

export function cheeks(c: Ctx, x: number, y: number, gap: number, r: number, col = '#ff7a9a', a = 0.45): void {
  for (const s of [-1, 1]) flat(c, alpha(col, a), () => c.ellipse(x + s * gap, y, r, r * 0.65, 0, 0, TAU));
}

export function starPath(c: Ctx, x: number, y: number, r: number, inner = 0.52, n = 5, rot = 0): void {
  for (let i = 0; i < n * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / n;
    const rr = i % 2 ? r * inner : r;
    if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

/** A puffy star: the corners are rounded by a fat outline in the same colour. */
export function puffyStar(c: Ctx, x: number, y: number, r: number, col: string, rot = 0): void {
  c.beginPath();
  starPath(c, x, y, r * 0.86, 0.55, 5, rot);
  c.lineJoin = 'round';
  c.lineWidth = r * 0.42;
  c.strokeStyle = shade(col, -0.42);
  c.stroke();
  c.lineWidth = r * 0.22;
  c.strokeStyle = col;
  c.stroke();
  c.fillStyle = glow3d(c, x, y, r, col);
  c.fill();
}

export function crown(c: Ctx, x: number, y: number, w: number, col = '#ffd23f'): void {
  const h = w * 0.62;
  shape(c, x, y - h / 2, w * 0.6, col, () => {
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w * 0.56, y - h);
    c.lineTo(x - w * 0.24, y - h * 0.5);
    c.lineTo(x, y - h * 1.2);
    c.lineTo(x + w * 0.24, y - h * 0.5);
    c.lineTo(x + w * 0.56, y - h);
    c.lineTo(x + w / 2, y);
    c.quadraticCurveTo(x, y + h * 0.2, x - w / 2, y);
  });
  const jewels = ['#ff5a7a', '#5ac8ff', '#7cf06a'];
  [-0.28, 0, 0.28].forEach((k, i) => flat(c, jewels[i], () => c.arc(x + k * w, y - h * 0.2, w * 0.07, 0, TAU)));
}
