import type { EnemyId } from '../data/creatures';
import { alpha, at, blush, clipTo, E, eye, eyes, feet2, fill, form, mouth, P, S, shade, shine, sparkle, stroke, TAU, tube, type Ctx } from './ink';

/**
 * The creatures with a trick (engine/tricks.ts), drawn like the others: facing right, feet at (0, 0),
 * about 20 units in radius. `k` says how far into the trick they are; POSES lists the values used.
 */

export type Trickster = Extract<EnemyId, 'frog' | 'stump' | 'owl' | 'ginger' | 'sheep' | 'fizz' | 'hermit' | 'octo' | 'turtle' | 'bot' | 'star' | 'egg' | 'chick'>;
type Draw = (c: Ctx, t: number, k: number) => void;

/** Sprites are made for these moments only, so each stays a cheap stamp. The first is the usual look. */
export const POSES: Record<Trickster, readonly number[]> = {
  /** On the ground, in the air. */
  frog: [0, 1],
  /** Up and running, pretending. */
  stump: [1, 0],
  /** Awake, asleep. */
  owl: [1, 0],
  /** Marching, in a panic. */
  ginger: [0, 1],
  /** Fluff left. */
  sheep: [1, 0.55, 0.08],
  /** Walking, shaking, whizzing. */
  fizz: [0, 0.5, 1],
  /** Out, tucked in. */
  hermit: [0, 1],
  /** Calm, about to squirt. */
  octo: [0, 1],
  turtle: [1],
  /** Walking, beeping. */
  bot: [0, 1],
  star: [1],
  /** Quiet, cracking, peeping out. */
  egg: [0.04, 0.5, 0.95],
  chick: [0],
};

const cl = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = (n: number) => {
  const k = cl(n);
  return k * k * (3 - 2 * k);
};

/** A Zippy Shrimp. It also rides on the Turtle Taxi. */
export function shrimp(c: Ctx, t: number): void {
  const g = '#ff8f9c';
  c.translate(0, -3 + S(t) * 2);
  stroke(c, `M12 -24C20 -38 6 -44 ${-4 + S(t) * 3} -42M15 -22C28 -32 24 -42 ${14 + S(t) * 3} -46`, '#c74a68', 1.5);
  for (const [r, l] of [
    [-0.75, 10],
    [0.15, 11],
  ])
    at(c, -15, -3, r + 2.5 - 2.2 + S(t, 2) * 0.12, () => form(c, P(`M0 0C-4 4 -5 ${l} 0 ${l + 1}C5 ${l} 4 4 0 0Z`), '#ffc04a', { y0: 0, y1: l, s: 1.2, line: 1.1 }));
  for (let i = 0; i < 4; i++) stroke(c, `M${-9 + i * 4.6} -12Q${-9 + i * 5 + S(t, 2, i * 0.2) * 2} -6 ${-6 + i * 5 + S(t, 2, i * 0.2) * 3} -2`, '#d8607a', 2);
  const seg: [number, number, number][] = [
    [-15, -6, 5],
    [-16, -13, 6.4],
    [-11, -20, 7.8],
    [-3, -23, 9],
    [5, -20, 10],
  ];
  seg.forEach(([x, y, r], i) => form(c, E(x, y, r), i % 2 ? shade(g, 0.22) : g, { y0: y - r, y1: y + r, s: 1.9, line: 1.2 }));
  form(c, P('M-3 -19C-3 -31 13 -32 19 -22C23 -17 19 -9 10 -9C2 -9 -3 -12 -3 -19Z'), g, { y0: -30, y1: -9, s: 2.4 });
  eyes(c, 10, -19.4, { gap: 7.4, r: 4.5, look: 'silly', iris: '#a83a6a', ink: '#6a1c38' });
  mouth(c, 11, -13.6, 2.8, 'grin', '#6a1c38');
  shine(c, -5, -28.4, 3.6, 1.5, 0.8, -0.2);
}

export const TRICKSTERS: Record<Trickster, Draw> = {
  // ---- Whispering Woods
  frog(c, t, k) {
    const g = '#6cc644',
      b = '#f6f2b8';
    const up = k;
    for (const s of [-1, 1]) {
      if (up > 0.1) {
        tube(c, `M${s * 9} -9Q${s * 20 - 5} -4 ${s * 13 - 11} ${4 + up * 5}`, g, 5, 1.2);
        form(c, E(s * 13 - 14, 5 + up * 5, 6.4, 3), '#f2a63a', { y0: 2, y1: 13, s: 1, line: 1.1 });
      } else {
        form(c, E(s * 14, -8, 8.4, 8), g, { y0: -16, y1: 0, s: 2, line: 1.3 });
        form(c, P(`M${s * 8} -1L${s * 20} -5Q${s * 24} -3 ${s * 21} 0Q${s * 14} 2.4 ${s * 8} 1.4Z`), '#f2a63a', { y0: -5, y1: 2, s: 1, line: 1.1 });
      }
    }
    const q = S(t) * 0.8;
    form(c, P(`M-16 -15C-18 -3 -8 -1 0 -1C8 -1 18 -3 16 -15C${15 + q} -25 -15 ${-25 - q} -16 -15Z`), g, { y0: -24, s: 3 });
    fill(c, P('M-9 -11C-11 -3 11 -3 11 -11Q1 -6 -9 -11Z'), b);
    for (const s of [-1, 1]) {
      form(c, E(s * 9, -27, 7.4), g, { y0: -34, y1: -20, s: 1.8, line: 1.3 });
    }
    form(c, P('M-17 -19C-17 -28 17 -28 18 -19C18 -13 10 -11 1 -11C-9 -11 -17 -13 -17 -19Z'), g, { y0: -26, y1: -11, s: 2, line: 0 });
    for (const s of [-1, 1]) eye(c, s * 9 + 0.8, -27.6, 5.4, s, up > 0.1 ? 'wide' : 'cheeky', { skin: g, iris: '#e0801c', ink: '#24461a', brow: false });
    stroke(c, 'M-12 -17.4Q1 -8.6 15 -18', '#24461a', 1.6);
    fill(c, E(4, -19.6, 0.7), '#24461a');
    fill(c, E(0.6, -19.6, 0.7), '#24461a');
    blush(c, 1.4, -15.6, 12.6, 2.6);
    for (const [x, y, r] of [
      [-11, -21, 1.6],
      [-15, -12, 1.5],
      [14.4, -13, 1.4],
    ])
      fill(c, E(x, y, r), shade(g, -0.2));
    for (const s of [-1, 1]) tube(c, up > 0.1 ? `M${s * 10} -9L${s * 14 + 7} -15` : `M${s * 8} -8L${s * 8 + 1} -2`, g, 3.6, 1.1);
    at(c, 0, -34, 0.16 + S(t) * 0.04, () => {
      form(c, P('M0 0L-10 -3C-13 -8 -4 -11 2 -9C9 -10 14 -6 11 -2C7 1 2 2 0 0Z'), '#3fa06a', { y0: -10, y1: 2, s: 1.4, line: 1.2 });
      form(c, E(1, -9.6, 3), '#ff8ac0', { y0: -13, y1: -7, s: 0.9, line: 0.9 });
    });
  },
  stump(c, t, k) {
    const w = '#b57a48',
      e = ease(k) * 11; // k: 0 pretending, 1 up on its feet
    if (k > 0.1) {
      for (const s of [-1, 1]) {
        tube(c, `M${s * 7} ${-e}L${s * 7 + S(t) * s * 5} -2`, '#7a4c2a', 4, 1.1);
        form(c, E(s * 7 + S(t) * s * 5 + 1.6, -2, 5.4, 3), '#7a4c2a', { y0: -5, s: 1, line: 1.1 });
      }
    }
    c.translate(0, -e);
    if (k > 0.1) c.rotate(S(t) * 0.07);
    if (k > 0.1)
      for (const s of [-1, 1]) {
        tube(c, `M${s * 15} -14Q${s * 22} -18 ${s * 25} ${-25 + S(t, 1, s * 0.25) * 4}`, w, 3.6, 1.2);
        stroke(c, `M${s * 23} -22L${s * 28} -22`, shade(w, -0.5), 2.4);
      }
    form(c, P('M-15 -28C-14 -16 -16 -8 -21 -1Q-15 -2 -12 2Q-7 -2 -3 2.4Q2 -2 6 2Q10 -2 14 1.6Q16 -2 21 -1C16 -8 14 -16 15 -28Z'), w, { y0: -28, y1: 2, s: 3.4 });
    stroke(c, 'M-11 -24Q-11 -14 -14 -7M11.6 -24Q11.4 -12 14.4 -6M-4 -4Q-5 -2 -4 0M6 -5V-1', '#7a4c2a', 1.2);
    form(c, E(0, -28, 15.4, 6), '#f0cb92', { y0: -34, y1: -22, s: 1.2, line: 1.5 });
    stroke(c, E(0.6, -28, 10, 3.8), '#cf9c5c', 1.1);
    stroke(c, E(1, -28, 5, 1.9), '#cf9c5c', 1);
    const gap = cl(k * 3);
    if (gap < 0.5) {
      for (const s of [-1, 1]) stroke(c, `M${2 + s * 5 - 2.6} -16q2.6 1.8 5.2 0`, '#4a2a18', 1.4);
    } else {
      eyes(c, 2, -15.6, { gap: 9.4, r: 4.8, look: 'cheeky', skin: w, iris: '#3f8a3c', ink: '#4a2a18' });
      mouth(c, 2, -8, 4.8, 'grin', '#4a2a18');
    }
    at(c, -8, -32, -0.16 + S(t) * 0.06 * gap, () => {
      tube(c, 'M0 1Q-1 -6 1 -9', '#5c9a3c', 1.6, 0.8);
      for (const s of [-1, 1]) form(c, P(`M1 -8C${s * 3 + 1} -15 ${s * 10 + 1} -15 ${s * 12 + 1} -11C${s * 9 + 1} -6 ${s * 4 + 1} -5 1 -8Z`), '#7cd04e', { y0: -15, y1: -5, s: 1.1, line: 1.1 });
    });
    at(c, 9, -30, 0.1, () => {
      form(c, P('M-2 -5h4V1h-4Z'), '#fff0d8', { y0: -5, y1: 1, s: 0.6, line: 1 });
      form(c, P('M-6 -4C-6 -11 6 -11 6 -4Q0 -2 -6 -4Z'), '#f0626a', { y0: -10, y1: -3, s: 1.1, line: 1.1 });
      fill(c, E(-1.6, -7, 1.2), '#fff');
      fill(c, E(2.6, -6, 0.9), '#fff');
    });
  },
  owl(c, t, k) {
    const g = '#a9764e',
      l = '#f4dcb0'; // k: 0 asleep on the ground, 1 gliding
    if (k > 0.5) c.translate(0, S(t) * 2);
    for (const s of [-1, 1])
      if (k > 0.5)
        at(c, s * 12, -22, s * (S(t) * 0.3 - 0.1), () => {
          form(c, P(`M0 -4C${s * 12} -14 ${s * 23} -10 ${s * 24} -3C${s * 23} 0 ${s * 21} 2 ${s * 19} 1C${s * 18} 5 ${s * 15} 6 ${s * 13} 4C${s * 11} 8 ${s * 5} 9 0 7Z`), shade(g, -0.12), {
            y0: -12,
            y1: 8,
            s: 2.2,
            line: 1.3,
          });
          stroke(c, `M${s * 5} -2Q${s * 12} -6 ${s * 19} -4M${s * 5} 3Q${s * 10} 0 ${s * 15} 1`, '#f0c898', 1.1);
        });
    for (const s of [-1, 1]) form(c, P(`M${s * 6 - 4} -2q4 -4 8 0q-1 3 -2.6 1q-1.4 2 -2.8 0q-1.8 2 -2.6 -1Z`), '#f5a83a', { y0: -5, y1: 1, s: 0.7, line: 1 });
    form(c, P('M-16 -36Q-15 -42 -17 -46Q-9 -44 -5 -40Q0 -41.6 5 -40Q9 -44 17 -46Q15 -42 16 -36C21 -18 17 -2 0 -2C-17 -2 -21 -18 -16 -36Z'), g, { y0: -44, y1: -2, s: 3.4 });
    const b = P('M-10 -18C-12 -4 12 -4 11 -18Q0 -24 -10 -18Z');
    fill(c, b, l);
    clipTo(c, b, () => {
      for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) stroke(c, `M${-11 + x * 5 + (y % 2) * 2.5} ${-16 + y * 4.4}q2.5 3 5 0`, '#d0a06a', 1.1);
    });
    for (const s of [-1, 1]) form(c, E(1 + s * 7, -28, 8.6, 8.8), l, { y0: -37, y1: -19, s: 1.6, line: 1.1 });
    if (k > 0.5) eyes(c, 1.6, -28, { gap: 9.4, r: 5.6, look: 'wide', iris: '#e89a1c', ink: '#4a2a1c' });
    else for (const s of [-1, 1]) stroke(c, `M${1 + s * 7 - 4.6} -28q4.6 4.6 9.2 0`, '#4a2a1c', 1.8);
    form(c, P('M-1.6 -25Q2 -27 5.4 -25Q4 -19 2 -18.6Q0 -19 -1.6 -25Z'), '#f5a83a', { y0: -26, y1: -19, s: 0.9, line: 1.1 });
    if (k <= 0.5) {
      for (const s of [-1, 1]) form(c, P(`M${s * 17} -27C${s * 22} -16 ${s * 18} -7 ${s * 10} -4C${s * 12} -12 ${s * 12} -20 ${s * 17} -27Z`), shade(g, -0.12), { y0: -27, y1: -4, s: 1.8, line: 1.2 });
      form(c, P('M-15 -37C-10 -50 4 -53 18 -44Q22 -40 21 -36Q16 -41 11 -39Q-2 -42 -15 -37Z'), '#6a8cf0', { y0: -50, y1: -36, s: 1.6, line: 1.2 });
      form(c, E(21.4, -34.6, 3), '#fff6e0', { y0: -38, y1: -32, s: 0.8, line: 1 });
    }
  },
  // ---- Sugarland
  ginger(c, t, k) {
    const g = '#c9803f',
      m = S(t); // k: 0 marching, 1 in a panic
    for (const s of [-1, 1]) form(c, P(`M${s * 3} -14L${s * 12 + m * s * 4} -5Q${s * 14 + m * s * 4} 1 ${s * 7 + m * s * 4} 1Q${s * 3} 0 ${s * 1} -8Z`), g, { y0: -14, s: 1.6, line: 1.3 });
    for (const s of [-1, 1])
      at(c, s * 9, -20, s * (k > 0.5 ? -2.1 + S(t, 2) * 0.3 : -0.2 + m * s * 0.6), () => {
        form(c, P('M-4 -1Q-5.4 10 0 11Q5.4 10 4 -1Z'), g, { y0: -2, y1: 11, s: 1.5, line: 1.3 });
        stroke(c, 'M-3 7.4q1.5 -1.6 3 0t3 0', '#fff', 1.2);
      });
    form(c, P('M-9 -23C-12 -10 -8 -5 0 -5C8 -5 12 -10 9 -23Z'), g, { y0: -23, y1: -5, s: 2, line: 1.4 });
    for (const [y, col] of [
      [-16, '#ff5a7a'],
      [-10.4, '#5fd968'],
    ] as const) {
      form(c, E(1, y, 2.2), col, { y0: y - 2, y1: y + 2, s: 0.7, line: 0.8 });
    }
    form(c, P('M-15 -33C-15 -46 15 -46 15 -33C15 -23 8 -21 0 -21C-8 -21 -15 -23 -15 -33Z'), g, { y0: -43, y1: -21, s: 2.8 });
    stroke(c, 'M-11 -39q2.4 -3 4.6 -1.4t4.6 -0.4t4.6 0t4.6 0.4t3 2', '#fffaf0', 1.8);
    eyes(c, 2, -32, { gap: 9, r: 4.3, look: k > 0.5 ? 'worried' : 'cheeky', skin: g, iris: '#6a3a1c', ink: '#4a2412' });
    blush(c, 2, -27, 9, 2.4);
    mouth(c, 2, -26.4, k > 0.5 ? 3.4 : 4, k > 0.5 ? 'oh' : 'grin', '#4a2412');
    at(c, 1, -20.6, 0, () => {
      for (const s of [-1, 1]) form(c, P(`M0 0L${s * 7} -3.6Q${s * 8.4} 0 ${s * 7} 3.6Z`), '#59c7f0', { y0: -4, y1: 4, s: 0.9, line: 1 });
      form(c, E(0, 0, 2), '#ffd23f', { y0: -2, y1: 2, s: 0.6, line: 0.9 });
    });
  },
  sheep(c, t, k) {
    const w = '#ffb3dc',
      f = '#7a5a8c';
    const r = 7 + 12 * k; // k: how much candyfloss is left
    for (const s of [-1, 1]) for (const q of [0, 1]) tube(c, `M${s * 5.4 + q * 3 - 2} -9L${s * 5.4 + q * 3 - 2 + S(t, 1, q * 0.5 + (s > 0 ? 0.25 : 0)) * 3.4} -1.4`, f, 3.2, 1);
    if (k < 0.2) form(c, E(-2, -13, 11, 8.6), '#fff0f8', { y0: -22, y1: -4, s: 2 });
    else {
      const p = new Path2D();
      const n = 9;
      const cy = -11 - r * 0.62;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU + S(t) * 0.02;
        const x = -2 + Math.cos(a) * r,
          y = cy + Math.sin(a) * r * 0.82;
        if (!i) p.moveTo(x, y);
        else {
          const b = a - TAU / n / 2;
          p.quadraticCurveTo(-2 + Math.cos(b) * r * 1.42, cy + Math.sin(b) * r * 1.2, x, y);
        }
      }
      p.closePath();
      form(c, p, w, { y0: cy - r, y1: cy + r, s: 3.2, rim: '#c8e8ff' });
      for (const [a, q, z] of [
        [2.2, 0.5, 1],
        [3.7, 0.55, 1.1],
        [5, 0.5, 0.9],
        [0.9, 0.55, 0.8],
      ]) {
        c.beginPath();
        c.arc(-2 + Math.cos(a) * r * q, cy + Math.sin(a) * r * q * 0.8, r * 0.24 * z, 2.6, 6);
        c.lineWidth = 1.6;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.stroke();
      }
      for (const [x, y, col] of [
        [-0.5, -0.5, '#59c7f0'],
        [0.1, -0.75, '#ffd23f'],
        [-0.7, 0.1, '#ff5a9a'],
      ] as const)
        fill(c, E(-2 + x * r, cy + y * r * 0.8, 1.5), col);
    }
    const hx = 5 + k * 7,
      hy = -16 - k * 3;
    for (const s of [-1, 1])
      at(c, hx + s * 8.6, hy - 3, s * (0.35 + S(t) * 0.08), () => {
        form(c, E(s * 3, 1, 5.4, 3), f, { y0: -2, y1: 4, s: 0.9, line: 1.1 });
        fill(c, E(s * 3.2, 1.3, 3, 1.4), '#f7a0c4');
      });
    form(
      c,
      P(
        `M${hx - 9} ${hy - 3}C${hx - 9} ${hy - 12} ${hx + 9} ${hy - 12} ${hx + 9} ${hy - 3}C${hx + 9} ${hy + 6} ${hx + 5} ${hy + 9} ${hx} ${hy + 9}C${hx - 5} ${hy + 9} ${hx - 9} ${hy + 6} ${hx - 9} ${hy - 3}Z`,
      ),
      f,
      { y0: hy - 10, y1: hy + 9, s: 2, line: 1.4 },
    );
    eyes(c, hx + 0.8, hy - 1.4, { gap: 6.6, r: 4.1, look: k < 0.4 ? 'worried' : 'sly', skin: f, iris: '#e05aa0', ink: '#3c2450' });
    mouth(c, hx + 1, hy + 5, 2.6, k < 0.4 ? 'wobble' : 'smile', '#2c1840');
    for (const [x, y, q] of [
      [-3.4, -9, 3],
      [0.6, -11, 3.6],
      [4, -9, 2.8],
    ])
      form(c, E(hx + x, hy + y, q), k < 0.2 ? '#fff0f8' : w, { y0: hy + y - q, y1: hy + y + q, s: 1, line: 1 });
  },
  fizz(c, t, k) {
    const g = '#ff8a2c'; // k: 0 walking, up to 0.5 shaking, 1 whooshing
    if (k < 0.9) feet2(c, t, 5, '#c8561c', 5, 3.2);
    const sh = k > 0.1 && k < 0.9 ? Math.sin(t * 90) * 1.6 : 0;
    c.translate(sh, 0);
    if (k >= 0.9) {
      c.translate(0, -19);
      c.rotate(-Math.PI / 2);
      c.translate(0, 22);
      for (let i = 0; i < 5; i++) {
        const a = (i * 0.37 + t * 3) % 1;
        fill(c, E(Math.sin(i * 2.4) * (2 + a * 5), -42 - a * 12, 4 * (1 - a) + 1), i % 2 ? '#fff' : '#ffd8a0');
      }
    }
    const b = P('M-5 -40C-5 -34 -14 -32 -14 -23V-5Q-14 -1 -10 -1H10Q14 -1 14 -5V-23C14 -32 5 -34 5 -40Z');
    form(c, b, g, { y0: -40, y1: -1, s: 3, rim: '#ffe48a' });
    clipTo(c, b, () => {
      fill(c, P(`M-16 -30Q-8 ${-32 + S(t) * 2} 0 -30T16 -30V-40H-16Z`), 'rgba(255,248,220,.9)');
      for (const [x, o, r] of [
        [-9, 0, 1.5],
        [-3, 0.4, 1],
        [8, 0.7, 1.4],
        [11, 0.2, 1],
      ]) {
        const y = -4 - ((t + o) % 1) * 24;
        fill(c, E(x, y, r), 'rgba(255,255,255,.75)');
      }
    });
    fill(c, P('M-14 -22Q0 -18 14 -22V-5Q0 -1 -14 -5Z'), '#fff3dc');
    stroke(c, 'M-14 -22Q0 -18 14 -22M-14 -5Q0 -1 14 -5', '#e0552c', 1.4);
    stroke(c, b, shade(g, -0.64), 1.5);
    eyes(c, 2, -14.6, { gap: 8.8, r: 4.6, look: k > 0.1 ? 'wide' : 'silly', iris: '#d84a1c', ink: '#5a2410' });
    mouth(c, 2, -8, 3.8, k >= 0.9 ? 'grin' : k > 0.1 ? 'wobble' : 'tongue', '#5a2410');
    blush(c, 2, -9.4, 10, 2.2);
    if (k < 0.9) form(c, P('M-7 -44L-6 -39H6L7 -44L4.6 -43L3 -45L0 -43.4L-3 -45L-4.6 -43Z'), '#ff4f74', { y0: -45, y1: -39, s: 1, line: 1.2 });
    shine(c, -9.4, -27, 1.8, 4, 0.85, 0.3);
    if (k > 0.1 && k < 0.9) for (const s of [-1, 1]) stroke(c, `M${s * 19} -32l${s * 4} -3M${s * 20} -20h${s * 5}M${s * 19} -8l${s * 4} 3`, '#fff', 2);
  },
  // ---- Bubble Bay
  hermit(c, t, k) {
    const b = '#ff9d6a',
      sh = '#8f74e8';
    const o = 1 - ease(k); // k: 1 = tucked inside
    if (o > 0.1) {
      for (let i = 0; i < 3; i++) tube(c, `M${3 + i * 5} -8L${6 + i * 7} ${-9}L${6 + i * 7.4 + S(t, 2, i * 0.3) * 2} -1`, shade(b, -0.1), 2.8, 1);
      tube(c, `M14 -11Q21 -12 ${22} -17`, b, 3.4, 1.1);
      at(c, 22, -18, 0.3, () => {
        form(c, P('M1 2C-8 1 -8 -9 -2 -13C-3 -8 0 -8 1 -5Z'), b, { y0: -13, y1: 2, s: 1.2, line: 1.1 });
        form(c, P('M-2 2C8 4 10 -7 4 -14C4 -8 2 -7 0 -5Z'), b, { y0: -13, y1: 2, s: 1.4, line: 1.1 });
      });
      for (const s of [0, 1]) {
        tube(c, `M${9 + s * 6} -16L${10 + s * 8} ${-25 + S(t, 1, s * 0.3)}`, b, 2.6, 1);
      }
    }
    c.save();
    form(c, P('M-22 -4C-27 -18 -20 -33 -6 -36C-5 -40 -1 -42 2 -40C2 -38 3 -36 4 -34C13 -30 15 -18 13 -6Q10 0 2 0H-15Q-20 0 -22 -4Z'), sh, { y0: -38, s: 3.6 });
    stroke(c, 'M4 -33Q-4 -29 -14 -33M11 -24Q-2 -18 -21 -26M13.6 -13Q-4 -8 -23.6 -16', shade(sh, -0.35), 1.6);
    stroke(c, 'M4 -31.4Q-4 -27.4 -14 -31.4M11.4 -22.4Q-2 -16.4 -21 -24.4', 'rgba(255,255,255,.4)', 1.1);
    for (const [x, y, r, col] of [
      [-12, -22.6, 2.4, '#ffd23f'],
      [0, -25, 2, '#ff9ae0'],
      [-15, -8, 2.2, '#7ae0ff'],
      [-3, -12, 1.8, '#ffd23f'],
    ] as const)
      form(c, E(x, y, r), col, { y0: y - r, y1: y + r, s: 0.7, line: 0.8 });
    shine(c, -14, -28.4, 4, 1.8);
    fill(c, E(8, -8, 7, 8), '#3a2470');
    c.restore();
    if (o > 0.1) {
      form(c, E(11, -10, 9, 8.4), b, { y0: -19, y1: -2, s: 2, line: 1.3 });
      mouth(c, 12.6, -10, 3.4, 'fang', '#6a2a14');
      blush(c, 12, -8, 6.6, 2);
      eye(c, 10.4, -27, 4.4, -1, 'cheeky', { skin: b, iris: '#2f8fb8', ink: '#6a2a14' });
      eye(c, 19, -26, 4.4, 1, 'cheeky', { skin: b, iris: '#2f8fb8', ink: '#6a2a14' });
    } else if (k < 1.01) {
      for (const s of [0, 1]) if (k > 0.97) fill(c, E(6 + s * 5, -9, 1.7, 2.2), '#fff');
    }
  },
  octo(c, t, k) {
    const g = '#ff6fa8';
    c.translate(0, -2 + S(t) * 1.6); // k: puffing up to squirt
    for (const i of [-3, -1.8, -0.6, 0.6, 1.8, 3]) {
      const s = Math.sign(i);
      tube(c, `M${i * 4} -9Q${i * 6.4} -1 ${i * 6.6 + S(t, 1, i * 0.2) * 3} 0q${s * 4} 1 ${s * 4} -4`, Math.abs(i) < 1 ? g : shade(g, -0.1), 4.6, 1.1);
    }
    const q = k * 2.4;
    form(c, P(`M-13 -10C-15 -17 ${-19 - q} -20 ${-18 - q} -30C${-17 - q} ${-45 - q} ${17 + q} ${-45 - q} ${18 + q} -30C${19 + q} -20 15 -17 13 -10Q0 -5 -13 -10Z`), g, {
      y0: -42 - q,
      y1: -8,
      s: 3.6,
      rim: '#ffd0f0',
    });
    for (const [x, y, r] of [
      [-11, -34, 2.6],
      [-5, -39, 1.8],
      [12, -35, 2.2],
      [-14, -26, 1.6],
    ])
      fill(c, E(x, y, r, r * 0.85), '#ffa8cc');
    shine(c, -7.6, -35, 4, 2.2);
    eyes(c, 2, -24, { gap: 10.6, r: 5.2, look: k > 0.3 ? 'grumpy' : 'sly', skin: g, iris: '#5a48c8', ink: '#6a1c48' });
    blush(c, 2, -16.6, 11.4, 2.8, '#d82a7a', 0.45);
    form(c, E(3, -13.4, 3.6 + k, 3 + k), '#ff9cc4', { y0: -17, y1: -10, s: 0.9, line: 1.1 });
    fill(c, E(3.2, -13.4, 1.8 + k, 1.4 + k), '#5a1a50');
    at(c, 2, -42 - q, 0.08, () => {
      form(c, P('M-13 2Q-12 -7 -1 -7Q11 -7 13 0Q3 5 -13 2Z'), '#3f9be0', { y0: -7, y1: 3, s: 1.4, line: 1.2 });
      tube(c, 'M0 -7L1 -10', '#3f9be0', 1.4, 0.8);
    });
  },
  turtle(c, t, k) {
    const g = '#7fcf6a',
      sh = '#3f9a86'; // k: passengers still aboard
    if (k > 0.5) [-13, 8].forEach((x, i) => at(c, x, -29 + i * 2 + S(t, 2, i * 0.4) * 1, 0, () => shrimp(c, (t + i * 0.4) % 1), 0.5));
    for (const x of [-13, 9])
      form(c, P(`M${x - 5} -8L${x - 6 + S(t, 1, x * 0.04) * 4} -1Q${x + 1 + S(t, 1, x * 0.04) * 4} 3 ${x + 5 + S(t, 1, x * 0.04) * 4} -1L${x + 5} -8Z`), g, { y0: -8, y1: 1, s: 1.4, line: 1.2 });
    form(c, P('M-21 -8L-28 -4L-21 -3Z'), g, { y0: -8, y1: -3, s: 0.8, line: 1.1 });
    tube(c, `M12 -12Q18 -12 20 ${-17 + S(t)}`, g, 7, 1.2);
    form(c, E(22, -20 + S(t), 8.6, 8), g, { y0: -28, y1: -12, s: 1.8, line: 1.3 });
    const p = P('M-22 -8C-21 -34 14 -34 15 -8Q-4 -3 -22 -8Z');
    form(c, p, sh, { y0: -28, y1: -6, s: 3.2 });
    clipTo(c, p, () => {
      for (const [x, y, r] of [
        [-4, -19, 7],
        [-17, -15, 5.4],
        [9, -15, 5.4],
        [-11, -7, 4.6],
        [3, -7, 4.6],
      ]) {
        let d = '';
        for (let i = 0; i < 6; i++) d += `${i ? 'L' : 'M'}${x + Math.cos((i / 6) * TAU) * r} ${y + Math.sin((i / 6) * TAU) * r * 0.8}`;
        fill(c, P(`${d}Z`), '#8fdca0');
        stroke(c, P(`${d}Z`), '#2a6a60', 1.1);
      }
    });
    form(c, P('M-24 -8Q-4 -2 17 -8L16.6 -4.6Q-4 1 -23.6 -4.6Z'), '#f2d68a', { y0: -8, y1: 0, s: 0.9, line: 1.2 });
    eyes(c, 23, -21 + S(t), { gap: 5.6, r: 3.8, look: 'sleepy', skin: g, iris: '#2f6ab8', ink: '#234a30' });
    mouth(c, 24, -15.6 + S(t), 2.6, 'smile', '#234a30');
    at(c, 22, -27 + S(t), 0.1, () => {
      form(c, P('M-8 1Q-7 -6 0 -6Q7 -6 8 1Z'), '#ffd23f', { y0: -6, y1: 1, s: 1.1, line: 1.1 });
      fill(c, P('M-8 0h16v-2h-16Z'), '#3a3452');
      for (const x of [-6, -2, 2, 6]) fill(c, P(`M${x - 1} 0h2v-2h-2Z`), '#fff');
    });
    if (k > 0.5)
      at(c, -19, -20, -0.1, () => {
        tube(c, 'M0 4V-18', '#e8e0d0', 1.2, 0.7);
        form(c, P('M0 -18L-12 -14.6L0 -11Z'), '#ff6a8a', { y0: -18, y1: -11, s: 0.9, line: 1 });
      });
  },
  // ---- Starfall Valley
  bot(c, t, k) {
    const g = '#8fb4e8',
      d = '#3c4f86'; // k: 1 = about to turn
    for (const s of [-1, 1]) form(c, P(`M${s * 8 - 6} -6h12q3 0 3 3t-3 3h-12q-3 0 -3 -3t3 -3Z`), d, { y0: -6, s: 1, line: 1.2 });
    for (const x of [-11, -5, 5, 11]) fill(c, E(x + ((t * 6) % 2) - 1, -3, 1.1), '#a8c4f0');
    for (const s of [-1, 1]) {
      tube(c, `M${s * 14} -18Q${s * 21} -17 ${s * 21} ${-11 + S(t, 1, s * 0.25) * 2}`, d, 2.6, 0.9);
      at(c, s * 21, -9 + S(t, 1, s * 0.25) * 2, 0, () => stroke(c, 'M-3 3A3.6 3.6 0 1 1 3 3', '#ff8a3c', 2.6));
    }
    form(c, P('M-14 -20Q-14 -24 -10 -24H10Q14 -24 14 -20V-9Q14 -5 10 -5H-10Q-14 -5 -14 -9Z'), g, { y0: -24, y1: -5, s: 2.4 });
    form(c, P('M-8 -18h16v8h-16Z'), d, { y0: -18, y1: -10, s: 0.8, line: 1 });
    stroke(c, `M-7 -14h3l1.6 ${-3 * S(t, 2)}l2 ${5 * S(t, 2)}l1.6 -2h5.6`, '#7cf0a0', 1.2);
    at(c, 0, -24, S(t) * 0.05 + (k ? Math.sin(t * 12) * 0.06 : 0), () => {
      tube(c, 'M0 1V-1', d, 4, 0.8);
      tube(c, 'M0 -20V-25', d, 1.6, 0.7);
      form(c, E(0, -27, 3.2), k > 0.5 ? '#ffe04a' : '#ff5a7a', { y0: -30, y1: -24, s: 0.9, line: 1 });
      if (k > 0.5) for (const s of [-1, 1]) stroke(c, `M${s * 6} -27q${s * 2} -3 0 -5M${s * 10} -26q${s * 4} -5 0 -9`, '#ffe04a', 1.5);
      for (const s of [-1, 1]) form(c, E(s * 17, -10, 3, 4.6), '#ff8a3c', { y0: -15, y1: -5, s: 0.9, line: 1.1 });
      form(c, P('M-17 -15Q-17 -21 -11 -21H11Q17 -21 17 -15V-6Q17 -1 11 -1H-11Q-17 -1 -17 -6Z'), g, { y0: -21, y1: -1, s: 2.6 });
      const f = P('M-13 -14Q-13 -18 -9 -18H10Q14 -18 14 -14V-7Q14 -3.4 10 -3.4H-9Q-13 -3.4 -13 -7Z');
      fill(c, f, '#26335f');
      stroke(c, f, '#1c2650', 1.1);
      c.save();
      c.shadowColor = '#7cf6ff';
      c.shadowBlur = 5;
      for (const s of [-1, 1]) {
        if (k > 0.5) stroke(c, `M${1.6 + s * 6 - 2.4} -14l${s > 0 ? 0 : 4.8} 2.6l${s > 0 ? 4.8 : -4.8} 2.4`, '#8ff6ff', 2);
        else fill(c, E(1.6 + s * 5.6, -11.6, 2.6, t % 1 > 0.92 ? 0.5 : 3.4), '#8ff6ff');
      }
      stroke(c, 'M-1 -6.6q2.6 2 5.2 0', '#8ff6ff', 1.5);
      c.restore();
      shine(c, -9, -15.4, 3, 1.1, 0.4);
    });
  },
  star(c, t, k) {
    const g = '#ffd447';
    c.translate(0, -5 + S(t) * 2.4);
    const s = 0.35 + k * 0.65; // k: how "here" it is
    c.translate(0, -21);
    c.scale(s, s);
    c.rotate(S(t) * 0.09 + (1 - k) * 2.4);
    const gl = c.createRadialGradient(0, 0, 6, 0, 0, 30);
    gl.addColorStop(0, 'rgba(255,240,150,.75)');
    gl.addColorStop(1, 'rgba(255,240,150,0)');
    c.fillStyle = gl;
    c.fillRect(-30, -30, 60, 60);
    const p = new Path2D();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2,
        b = a + TAU / 10,
        q = a + TAU / 5;
      const A = [Math.cos(a) * 21, Math.sin(a) * 21],
        B = [Math.cos(b) * 11.4, Math.sin(b) * 11.4];
      const l = 0.2;
      if (!i) p.moveTo(Math.cos(a - 0.2) * 18.4, Math.sin(a - 0.2) * 18.4);
      p.quadraticCurveTo(A[0] * 1.06, A[1] * 1.06, Math.cos(a + l) * 18.4, Math.sin(a + l) * 18.4);
      p.quadraticCurveTo(B[0], B[1], Math.cos(q - l) * 18.4, Math.sin(q - l) * 18.4);
    }
    p.closePath();
    form(c, p, g, { y0: -20, y1: 18, s: 3, rim: '#fff6c0' });
    shine(c, -3.4, -12, 2, 3.4, 0.85, 0.2);
    eyes(c, 1, -1, { gap: 8.4, r: 4.6, look: 'cheeky', skin: g, iris: '#a04ae0', ink: '#6a3c10' });
    blush(c, 1, 4.6, 8.6, 2.4, '#ff7a5a', 0.6);
    mouth(c, 1, 5.4, 3.8, 'grin', '#6a3c10');
    sparkle(c, 19, -14, 3.4 + S(t, 2), '#fff');
    sparkle(c, -20, 8, 2.4 - S(t, 2), '#fff');
  },
  egg(c, t, k) {
    const g = '#c8a4ff';
    const wob = k > 0.05 && k < 1 ? Math.sin(t * 40) * 0.1 * k : S(t) * 0.03; // k: how close to hatching
    c.rotate(wob);
    const p = P('M-16 -15C-16 -30 -8 -42 0 -42C8 -42 16 -30 16 -15C16 -5 9 -1 0 -1C-9 -1 -16 -5 -16 -15Z');
    form(c, p, g, { y0: -42, y1: -1, s: 3.6, rim: '#a8f4ff' });
    clipTo(c, p, () => {
      for (const [x, y, r, col] of [
        [-10, -28, 4, '#7ce8d8'],
        [8, -33, 3, '#ffb0ea'],
        [12, -19, 4, '#7ce8d8'],
        [-12, -10, 3.4, '#ffb0ea'],
        [2, -6, 3, '#7ce8d8'],
        [-1, -38, 2, '#ffe98a'],
      ] as const) {
        fill(c, E(x, y, r), alpha(shade(col, -0.25), 0.6));
        fill(c, E(x - 0.5, y - 0.6, r * 0.78), col);
      }
      if (k > 0.35) {
        stroke(c, 'M-17 -24l6 4l4 -5l5 6l5 -5l5 5l4 -5l5 4', '#4a2c78', 1.8);
      }
      if (k > 0.65) stroke(c, 'M-7 -25l-2 -6M3 -19l1 6M8 -24l3 -5', '#4a2c78', 1.5);
    });
    shine(c, -7, -33, 2.6, 4.6, 0.85, 0.4);
    if (k > 0.5) {
      fill(c, P('M-7 -22l4 -4l5 5l5 -4l3 4l-2 6q-7 4 -13 0Z'), '#2c1a50');
      for (const s of [0, 1]) {
        fill(c, E(-1.6 + s * 6, -18.6, 2.4, 2.8), '#fff');
        fill(c, E(-1.2 + s * 6, -18.4, 1.3, 1.7), '#2a1440');
      }
    }
  },
  chick(c, t) {
    const g = '#7ce8d8';
    feet2(c, t, 5, '#ff9a3c', 4.4, 2.6);
    form(c, E(0, -12, 12, 10.6), g, { y0: -22, y1: -2, s: 2.4 });
    for (const s of [-1, 1]) at(c, s * 11, -13, s * (0.5 + S(t, 2) * 0.6), () => form(c, E(s * 2, 2, 3.4, 5.4), g, { y0: -3, y1: 7, s: 1, line: 1.1 }));
    form(c, E(1, -24, 12, 11), g, { y0: -35, y1: -13, s: 2.4 });
    for (const s of [-1, 1]) {
      stroke(c, `M${1 + s * 3} -34Q${1 + s * 5} -40 ${1 + s * 8} -41`, '#2c7a70', 1.6);
      fill(c, E(1 + s * 8, -41.4, 2.2), '#ffb0ea');
    }
    eyes(c, 3, -25, { gap: 8, r: 4.3, look: 'wide', iris: '#8a4ae0', ink: '#1c5a54' });
    form(c, P('M0 -20Q4 -23 8 -20Q4 -15 0 -20Z'), '#ffb03c', { y0: -22, y1: -17, s: 0.8, line: 1 });
    blush(c, 3, -19, 8.4, 2);
    form(c, P('M-9 -32l4 3l3 -4l4 4l4 -4l4 4l3 -3Q12 -40 1 -40Q-9 -40 -9 -32Z'), '#c8a4ff', { y0: -40, y1: -29, s: 1.4, line: 1.2 });
  },
};
