import type { CritterId } from '../data/critters';
import type { HatId, OutfitId } from '../data/outfits';
import { alpha, flat, line, puffyStar, shade, shine, TAU, type Ctx } from './kit';
import { at, clipTo, crown2, E, fill, form, P, stroke, tube } from './ink';

// the same two helpers the game uses, with the crisper shading
function ball(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, line = 1.6, rot = 0): void {
  form(c, E(x, y, rx, ry, rot), col, { y0: y - ry, y1: y + ry, s: Math.min(3.4, Math.max(0.8, Math.min(rx, ry) * 0.22)), line });
}
function shape(c: Ctx, x: number, y: number, r: number, col: string, path: (p: Path2D) => void, line = 1.6): void {
  const p = new Path2D();
  path(p);
  void x;
  form(c, p, col, { y0: y - r * 0.8, y1: y + r * 0.8, s: Math.min(3, Math.max(0.9, r * 0.13)), line });
}


/**
 * The four heroes. They share one small "rig" (feet at y = 0, about 62 units tall, facing right)
 * so every hat, outfit and animation works on every animal, but each has its own head, body and tail.
 */
export interface Pose {
  /** Seconds, for breathing, blinking and tails. */
  t: number;
  /** 0 standing .. 1 running. */
  run: number;
  /** Throwing an attack, 0..1. */
  cast: number;
  /** Just got bumped, 0..1. */
  hurt: number;
  /** Victory dance. */
  win: boolean;
  /** Out of puff (end of a run). */
  sleepy?: boolean;
  hat?: HatId | null;
  outfit?: OutfitId | null;
}

export const IDLE: Pose = { t: 0, run: 0, cast: 0, hurt: 0, win: false };

interface Coat {
  fur: string;
  belly: string;
  dark: string;
  ink: string;
  iris: string;
  nose: string;
  /** Head and body outlines. The head is centred on (0, 0), the body stands on y = 0. */
  head: string;
  body: string;
  tummy: string;
  /** Middle of the face, and how big the eyes are. */
  fx: number;
  eye: number;
  hand: string;
  foot: string;
  footW: number;
}
const COATS: Record<CritterId, Coat> = {
  nutty: {
    fur: '#ea8234', belly: '#ffe9c4', dark: '#a84c1e', ink: '#4a2015', iris: '#b0601c', nose: '#5a2a22',
    head: 'M0 -16.4C10 -16.6 16.6 -10.6 17.8 -2.4C20.4 3 19.6 10.6 14 13.8C7 17.4 -8 17.4 -14.6 13.8C-20 10.6 -20.4 3 -17.8 -2.4C-16.6 -10.6 -10 -16.4 0 -16.4Z',
    body: 'M-5 -25C-11 -21 -12.6 -13 -11.4 -8C-10 -2.4 -5 -1.4 0.4 -1.4C6 -1.4 10.8 -2.6 11.8 -8C12.8 -14 10.6 -21 6 -25Z',
    tummy: 'M-1 -24C-5 -17 -5 -5 1.6 -3.2C8 -2.8 10.6 -8 9.6 -14C9 -18.4 7.6 -21.6 6 -24Z',
    fx: 4.4, eye: 5.5, hand: '#ea8234', foot: '#b9561f', footW: 6.6,
  },
  bubbles: {
    fur: '#ffc3da', belly: '#fffafc', dark: '#f084b0', ink: '#6a2c58', iris: '#8a4be0', nose: '#ff5f95',
    head: 'M0 -17C9.8 -17 16.8 -10 17.4 -1.4C18.4 4 17.6 10.4 12.6 13.6C6.4 17.2 -7 17.2 -13 13.6C-18 10.4 -18.8 4 -17.6 -1.4C-16.8 -10 -9.8 -17 0 -17Z',
    body: 'M-4.6 -25C-10 -20 -13.4 -13 -12.4 -7.6C-11 -2 -5 -1.2 0.4 -1.2C6 -1.2 11.4 -2.2 12.4 -7.6C13.2 -13 10.4 -20 5.4 -25Z',
    tummy: 'M-0.6 -21C-5 -16 -5 -4.8 1.8 -3C8 -2.6 10.8 -7.4 9.8 -13C9 -17.4 7 -20 5 -22Z',
    fx: 4, eye: 5.7, hand: '#ffd7e6', foot: '#ffdcea', footW: 8.4,
  },
  flick: {
    fur: '#ff7430', belly: '#fff6e8', dark: '#4b2a3c', ink: '#4a1f22', iris: '#2f9d72', nose: '#3a1f30',
    head: 'M0 -15.4C9 -15.6 15 -10.6 16.6 -3.4Q18.4 1.4 23 3.6Q20.6 6.4 17.6 6.6Q19 9 18 11.4Q13 11.6 9.6 14.6Q5.4 17.4 1.4 16.6Q-6 16.6 -10.4 13Q-14 11.4 -17.6 11.6Q-18.6 9 -17.2 6.8Q-20.4 6.6 -23 4Q-18.4 1.4 -16.8 -3.4C-15 -10.6 -9 -15.2 0 -15.4Z',
    body: 'M-4.4 -26C-9.4 -21 -11 -13 -10 -8C-8.8 -2.6 -4.4 -1.6 0.4 -1.6C5.4 -1.6 9.6 -2.8 10.6 -8C11.4 -13 9.8 -21 5.6 -26Z',
    tummy: 'M-3 -25L-3.6 -18L-1 -19.4L-1.6 -13L1.6 -15L3 -9L5.4 -14L8 -12L7.8 -18L9.4 -18L5.8 -25Z',
    fx: 4.4, eye: 5.1, hand: '#4b2a3c', foot: '#4b2a3c', footW: 6.2,
  },
  pip: {
    fur: '#f4d2a4', belly: '#fff3de', dark: '#7c5241', ink: '#4b2c28', iris: '#7a4a24', nose: '#4b2c34',
    head: 'M0 -15.4C9 -15.6 15.4 -10 16.8 -2.6Q17.4 0.6 19.6 2.2Q22 4.6 20.4 7.4C17.6 12.6 10 15.8 1 15.8C-10.4 15.8 -17.6 10.6 -17.8 1.6C-17.6 -8.4 -10 -15.2 0 -15.4Z',
    body: 'M-5 -24C-11.4 -20 -13.6 -13 -12.6 -8C-11 -2 -5 -1.2 0.4 -1.2C6.4 -1.2 11.6 -2.2 12.6 -8C13.4 -13 11 -20 6 -24Z',
    tummy: 'M-1 -22C-5.4 -16 -5.4 -5 1.8 -3C8.6 -2.6 11.4 -8 10.4 -13.4C9.6 -17.6 7.6 -20 6 -22Z',
    fx: 3, eye: 5.6, hand: '#f4d2a4', foot: '#d9a878', footW: 6.4,
  },
};

export function drawCritter(c: Ctx, id: CritterId, p: Pose): void {
  const k = COATS[id];
  const step = p.t * 15;
  const run = p.run;
  const jump = p.win ? Math.abs(Math.sin(p.t * 6)) * 14 : 0;
  const bounce = run > 0 ? Math.abs(Math.sin(step)) * 4 * run : 0;
  const breathe = Math.sin(p.t * 3) * 0.6;
  const squash = p.hurt > 0 ? 1 + Math.sin(p.hurt * 18) * 0.12 * p.hurt : 1;

  c.save();
  c.translate(0, -jump);
  c.scale(1 / squash, squash);
  c.rotate(run * 0.09 + (p.win ? Math.sin(p.t * 6) * 0.1 : 0) - p.cast * 0.1);
  c.translate(0, -bounce);

  const f1 = Math.sin(step) * 8.5 * run;
  const l1 = Math.max(0, Math.cos(step)) * 5.5 * run;
  const l2 = Math.max(0, -Math.cos(step)) * 5.5 * run;

  leg(c, k, -5, -5.6 - f1, bounce - l2, -f1, true);
  drawTail(c, id, k, p);
  if (id === 'pip') spines(c, p);
  if (p.outfit) outfitBack(c, p.outfit, p);

  // ---- far arm
  const wave = p.win ? -2.3 + Math.sin(p.t * 12) * 0.3 : 0;
  arm(c, k, -8.4, -18, p.win ? wave : -Math.sin(step) * 1 * run + 0.42, true);

  // ---- body
  c.save();
  c.scale(1, 1 + breathe * 0.012);
  const body = P(k.body);
  form(c, body, k.fur, { y0: -26, y1: 0, s: 2.6, line: 1.6 });
  clipTo(c, body, () => {
    fill(c, k.tummy, k.belly);
    // the head's own shadow
    fill(c, E(1, -24, 13, 4.6), alpha(k.ink, 0.2));
  });
  c.restore();
  leg(c, k, 4.6, 5.8 + f1, bounce - l1, f1, false);
  if (id === 'bubbles') form(c, P('M-5 -23Q-6.4 -19.6 -3.4 -18.6Q-2.6 -15.6 0.6 -16.4Q3 -13.6 5.4 -16.2Q8.4 -15.8 8.6 -19Q10.6 -20.6 8.6 -23.6Z'), '#ffffff', { y0: -24, y1: -14, s: 0.9, line: 1.1 });
  const neckwear = p.outfit && p.outfit !== 'ring' && p.outfit !== 'backpack' && p.outfit !== 'wings';
  if (p.outfit && !neckwear) outfitFront(c, p.outfit, p);

  const cast = p.cast > 0 ? -1.75 * Math.min(1, p.cast * 1.6) : 0;
  const near = () => arm(c, k, 8.6, -17.4, p.win ? -wave - 3.1 : cast || Math.sin(step) * 1 * run - 0.3, false);
  if (!cast && !p.win) near();

  // ---- head
  c.save();
  c.translate(1 + run * 1.4, -35.6 + breathe + (p.sleepy ? 1.6 : 0));
  c.rotate((p.hurt > 0 ? -0.15 : 0) + Math.sin(p.t * 2) * 0.02 - run * 0.05 + (p.sleepy ? 0.1 : 0));
  ears(c, id, k, p);
  if (id === 'pip') headSpines(c);
  const head = P(k.head);
  form(c, head, k.fur, { y0: -17, y1: 16, s: 3, line: 1.7 });
  clipTo(c, head, () => markings(c, id, k));
  stroke(c, head, k.ink, 1.7);
  quiff(c, id, k);
  drawFace(c, id, k, p);
  if (p.hat) hat(c, p.hat, p);
  c.restore();

  // scarves, bow ties and cape clasps sit just under the chin, where you can see them
  if (p.outfit && neckwear) {
    c.save();
    c.translate(1, 4.5);
    outfitFront(c, p.outfit, p);
    c.restore();
  }

  if (cast || p.win) near();
  c.restore();
}

/** A leg that reaches from the hip to the foot, so nothing comes loose on a long stride. */
function leg(c: Ctx, k: Coat, hip: number, x: number, y: number, tilt: number, far: boolean) {
  const col = far ? shade(k.foot, -0.14) : k.foot;
  const reach = Math.abs(x - hip) + Math.abs(y);
  if (reach > 2) tube(c, `M${hip} -7Q${(hip + x) / 2 + 1.5} ${-5 + y * 0.5} ${x - 1} ${-3 + y}`, far ? shade(k.fur, -0.14) : k.fur, 5.4, 1.3);
  at(c, x + 0.8, y - 3.2, -tilt * 0.035, () => {
    const w = k.footW;
    form(c, P(`M${-w} 1C${-w - 0.6} -3 ${-w * 0.3} -4.2 ${w * 0.3} -3.8C${w * 0.9} -3.4 ${w * 1.15} -1 ${w * 1.05} 1.2C${w} 3.2 ${-w * 0.9} 3.4 ${-w} 1Z`), col, { y0: -4, y1: 3.4, s: 1.4, line: 1.3 });
    if (!far) stroke(c, `M${w * 0.5} 2.4V0.4M${w * 0.84} 1.8V0`, alpha(k.ink, 0.6), 0.9);
  });
}

function arm(c: Ctx, k: Coat, x: number, y: number, a: number, far: boolean) {
  at(c, x, y, a, () => {
    const col = far ? shade(k.fur, -0.13) : k.fur;
    const p = P('M-3.1 0C-4 3 -4.2 6 -4 8C-3.4 12.2 3.6 12.4 4.2 8.2C4.6 5 4.1 2.6 3.1 0C2.4 -2.4 -2.4 -2.4 -3.1 0Z');
    form(c, p, col, { y0: -2, y1: 12, s: 1.6, line: 1.4 });
    if (k.hand !== k.fur) {
      clipTo(c, p, () => fill(c, 'M-6 5L-2 6.4L0 4.6L2.4 6.4L6 4.8V16H-6Z', far ? shade(k.hand, -0.13) : k.hand));
      stroke(c, p, k.ink, 1.4);
    }
    if (!far) stroke(c, 'M-0.8 10.6V8.8M1.6 10.4V8.6', alpha(k.hand === k.dark ? '#ffffff' : k.ink, 0.5), 0.8);
  });
}

function drawTail(c: Ctx, id: CritterId, k: Coat, p: Pose) {
  const sway = Math.sin(p.t * (p.run > 0 ? 9 : 3)) * (p.run > 0 ? 0.12 : 0.06) - p.run * 0.1 + (p.sleepy ? -0.12 : 0);
  at(c, -7, -8, sway, () => {
    if (id === 'nutty') {
      // one big fluffy plume that curls over at the top
      const t = P('M5 5C-6 9 -17 8 -22.6 2.6L-27.6 3.4L-26.6 -2.4C-29.6 -7 -30.6 -11 -30.8 -15L-35 -17.6L-31.8 -21.4C-32.4 -27 -31.8 -31.6 -29.8 -35.6L-32 -40.4L-26.6 -40.4C-22 -45.8 -14 -47.2 -8.4 -43.6C-2.4 -39.6 -2.6 -31.6 -8 -29.4C-12.4 -27.8 -14 -23 -11.6 -18.4C-9 -13 -3 -9.6 4 -9Z');
      form(c, t, k.fur, { y0: -46, y1: 7, s: 3.4, line: 1.7 });
      clipTo(c, t, () => {
        fill(c, 'M-34 -44C-22 -52 -2 -50 -1 -36C-3 -28 -7 -29 -9 -29.4C-11 -36 -16 -38 -21 -34C-25 -31 -26 -36 -34 -34Z', k.belly);
        stroke(c, 'M-24.6 -28C-26 -14 -19 -1 -5 -0.6', shade(k.fur, 0.42), 3.6);
        stroke(c, 'M-18 -27C-20.6 -15 -14 -6.6 -4 -5.4', alpha(k.dark, 0.5), 1.8);
      });
      stroke(c, t, k.ink, 1.7);
    } else if (id === 'bubbles') {
      form(c, P('M1 4C-2 9 -8 8.6 -9 5C-13.6 5.4 -15 0 -12 -2.4C-13.6 -7 -8 -10 -5 -7.4C-2 -10.4 3 -7 2 -3Z'), '#ffffff', { y0: -9, y1: 8, s: 1.8, line: 1.4 });
      stroke(c, 'M-8.6 -1.6Q-6.6 -3.4 -5 -1.4M-7 3.4Q-4.6 2.8 -4.4 0.8', alpha(k.dark, 0.7), 1);
    } else if (id === 'flick') {
      const t = P('M4 5C-7 10 -20 8.6 -27 1.6C-33 -4.6 -35.6 -14 -33 -27.4C-28.6 -22.4 -24.6 -21.6 -20 -20.6C-11 -18.6 -4 -12 4 -8Z');
      form(c, t, k.fur, { y0: -26, y1: 8, s: 3.2, line: 1.7 });
      clipTo(c, t, () => {
        fill(c, 'M-40 -32H-14L-16.6 -17L-20.4 -13L-21.6 -17.4L-25.6 -9.4L-27.4 -14L-31.6 -5.4L-40 -7Z', k.belly);
        stroke(c, 'M-20 -3C-14 0 -8 0.4 -2 -1.4', shade(k.fur, 0.4), 2.6);
      });
      stroke(c, t, k.ink, 1.7);
    }
  });
}

/** One spiky outline instead of dozens of separate prickles, so it stays tidy at phone size. */
function prickles(c: Ctx, x: number, y: number, r0: number, r1: number, from: number, to: number, n: number, col: string, tip?: string) {
  const on = (r: number, a: number) => `${(x + Math.cos(a) * r).toFixed(2)} ${(y + Math.sin(a) * r).toFixed(2)}`;
  const st = (to - from) / n;
  const mid = r0 + (r1 - r0) * 0.66;
  let d = `M${on(r0, from)}`;
  let tips = '';
  for (let i = 0; i < n; i++) {
    const a = from + st * i;
    const m = a + st * 0.66;
    d += `Q${on(mid, a + st * 0.08)} ${on(r1, m)}Q${on(mid, a + st * 1.02)} ${on(r0, a + st)}`;
    const e = r1 - r0;
    tips += `M${on(r1, m)}L${on(r1 - e * 0.44, m - st * 0.36)}L${on(r1 - e * 0.32, m - st * 0.02)}L${on(r1 - e * 0.44, m + st * 0.24)}Z`;
  }
  const s = P(`${d}L${x} ${y}Z`);
  form(c, s, col, { y0: y - r1, y1: y + r1, s: 1.8, line: 1.5 });
  if (tip) {
    clipTo(c, s, () => fill(c, tips, tip));
    stroke(c, s, shade(col, -0.6), 1.5);
  }
}
function spines(c: Ctx, p: Pose) {
  const puff = p.hurt > 0 || p.cast > 0 ? 3 : Math.sin(p.t * 3) * 0.3;
  prickles(c, -3, -13.4, 14, 23.6 + puff, 2.2, 5, 5, '#8a5a45', '#f2d6ac');
}
function headSpines(c: Ctx) {
  prickles(c, -1.6, 0, 18, 28, 2.1, 5.7, 9, '#8a5a45', '#f2d6ac');
  prickles(c, -1, 0, 16, 21.4, 2.3, 5.5, 8, '#b07c5c');
}

function ears(c: Ctx, id: CritterId, k: Coat, p: Pose) {
  const droop = p.sleepy ? 0.5 : p.hurt > 0 ? 0.3 : 0;
  const flop = p.run * Math.sin(p.t * 15) * 0.14 + Math.sin(p.t * 2.2) * 0.03;
  // a quick twitch now and then
  const tw = p.t % 4.3 < 0.3 ? Math.sin((p.t % 4.3) * 42) * 0.09 : 0;
  if (id === 'bubbles') {
    for (const s of [-1, 1])
      at(c, s * 7, -12.6, s * (0.17 + droop) - p.run * 0.45 + flop * (s > 0 ? 1 : 1.4) + (s > 0 ? tw : 0), () => {
        if (s < 0) {
          form(c, P('M-5 3C-8 -10 -7 -30 0 -32C7 -30 7 -10 5 3Z'), k.fur, { y0: -32, y1: 3, s: 2, line: 1.6 });
          fill(c, 'M-2.4 -1C-4.4 -11 -4 -25 0.2 -27C4 -25 4 -11 2.8 -1Z', k.dark);
        } else {
          // this one always flops over at the tip
          form(c, P('M-5 3C-7.6 -8 -7 -22 -1 -27C4 -31 11 -29 15 -23C18.6 -17.4 17.4 -12.6 13.6 -13.4C10 -14.2 8.6 -18 6.8 -17.4C5.4 -11 6 -3 5 3Z'), k.fur, { y0: -30, y1: 3, s: 2, line: 1.6 });
          fill(c, 'M-2.4 -1C-4.4 -10 -3.6 -18 0.6 -22.6C3.6 -21.6 4.4 -18.4 3.4 -12.6C2.8 -8 3 -4 2.8 -1Z', k.dark);
          stroke(c, 'M2 -25.4Q6.6 -23 6.8 -17.4', alpha(k.ink, 0.55), 1.1);
        }
      });
    return;
  }
  for (const s of [-1, 1])
    at(c, s * 11, -10.4, s * (0.32 + droop) + flop + (s < 0 ? tw : 0), () => {
      if (id === 'pip') {
        form(c, E(0, -1, 5.2, 5.4), k.fur, { y0: -6, y1: 4, s: 1.4, line: 1.5 });
        fill(c, E(0.3, -0.2, 2.7, 3), '#ef9f8c');
      } else if (id === 'flick') {
        const e = P('M-8.4 4C-8.4 -8 -5.6 -17 0.6 -22C6.4 -16 8.8 -7 8.4 4Z');
        form(c, e, k.fur, { y0: -22, y1: 4, s: 2, line: 1.6 });
        clipTo(c, e, () => {
          fill(c, 'M-4.6 4C-4.8 -4 -2.8 -10.4 0.6 -14C4 -10 5.4 -4 5 4Z', '#ffd9c4');
          fill(c, 'M-10 -26H10V-10.6L4 -13.4L0.6 -10.4L-3 -13.2L-10 -10Z', k.dark);
        });
        stroke(c, e, k.ink, 1.6);
      } else {
        // round ears with a soft brush of fur on the tip
        form(c, P('M-6.4 4C-7.4 -3 -6.4 -8 -4 -11.4Q-5 -15 -4.4 -18.4Q-2 -17.4 -0.8 -15.6Q0.4 -19.4 3.4 -21.4Q4.4 -17 4 -12.4C6.4 -8.4 7.2 -3 6.4 4Z'), k.fur, { y0: -20, y1: 4, s: 1.8, line: 1.6 });
        fill(c, 'M-4.4 -18.4Q-2 -17.4 -0.8 -15.6Q0.4 -19.4 3.4 -21.4Q4.2 -17 3.4 -12.8Q0 -10.6 -3.6 -12Q-5 -15 -4.4 -18.4Z', k.dark);
        fill(c, 'M-3.4 3C-4 -3 -2.6 -7 0 -8.6C2.8 -7 4 -3 3.6 3Z', '#ffc0a4');
      }
    });
}

function markings(c: Ctx, id: CritterId, k: Coat) {
  if (id === 'nutty') {
    // cream cheeks and chin, and three little stripes
    fill(c, 'M-21 5C-13 3 -7 5.4 -3.4 8C-1.6 2.6 9 2 11 7C14 4.4 18 4 22 5V20H-21Z', k.belly);
    stroke(c, 'M-3.4 -17L-2.6 -11.4M1 -17V-10M5.4 -17L4.6 -11.4', k.dark, 2.2);
  } else if (id === 'bubbles') {
    fill(c, E(7, 9.4, 10.4, 7.6), k.belly);
    fill(c, 'M-1.6 -18C-1 -11 1 -6 3.8 -3.4C6.4 -6 8 -11 8 -18Z', alpha(k.belly, 0.85));
  } else if (id === 'flick') {
    fill(c, 'M-26 2C-15 1 -9 5 -5 9.4C-3 6 1 5.6 3 1.6L5 -4.4L7.4 1.6C9 5.4 12 6 13.4 8.6C16 4.6 20 2.6 26 2V20H-26Z', k.belly);
  } else {
    fill(c, 'M26 0C20 2 17 -1 13 1C10 3 6 4 2 8C-3 12 -9 9 -20 12V22H26Z', k.belly);
    fill(c, E(3.4, -3, 13, 10), alpha(k.belly, 0.45));
  }
}

function quiff(c: Ctx, id: CritterId, k: Coat) {
  if (id === 'pip') return;
  const d =
    id === 'bubbles'
      ? 'M-5 -14.6C-8.4 -18 -5 -22 -1.6 -20.4C-0.6 -24 5 -24 5.6 -20.4C9 -21.4 11 -17.6 8 -14.6C4.6 -11.6 -1.6 -11.6 -5 -14.6Z'
      : id === 'flick'
        ? 'M-6 -14C-7 -18.6 -4 -21.6 1.6 -23.4C1 -21.4 1.4 -20.4 2.6 -19.8C4.6 -20.4 6.6 -21.6 8.4 -23.4C9.4 -19 8.4 -15.6 5 -13.4C1.4 -11.4 -3 -11.6 -6 -14Z'
        : 'M-5.4 -14.4C-8 -18 -6.4 -21.4 -3.4 -22.4C-3.4 -20.4 -2.6 -19.4 -1.2 -19C-0.6 -22 1.6 -24.4 5.2 -24.6C4 -22 4.4 -20.6 5.4 -19.6C6.6 -20 7.4 -20.6 8 -21.4C9.2 -18.4 8 -15.6 5.6 -14C2 -12 -2.4 -12.4 -5.4 -14.4Z';
  form(c, P(d), k.fur, { y0: -23, y1: -12, s: 1.2, line: 1.3 });
}

type Mood = 'open' | 'blink' | 'joy' | 'ouch' | 'tired' | 'brave';

function drawFace(c: Ctx, id: CritterId, k: Coat, p: Pose) {
  const mood: Mood = p.sleepy ? 'tired' : p.win ? 'joy' : p.hurt > 0.1 ? 'ouch' : p.t % 3.1 < 0.13 ? 'blink' : p.cast > 0 ? 'brave' : 'open';
  const { fx } = k;
  for (const s of [-1, 1]) fill(c, E(fx + s * 10.8 - (s > 0 ? 0.6 : 0), 6.2, 3.3, 2.1), alpha('#ff5f7e', 0.42));
  for (const s of [-1, 1]) heroEye(c, fx + s * 6.5, -0.6, s > 0 ? k.eye * 0.94 : k.eye, s, mood, k);
  if (mood === 'open' || mood === 'brave') {
    // little brows carry the personality
    const y = -0.6 - k.eye * 1.62;
    for (const s of [-1, 1]) {
      const x = fx + s * 6.7;
      const [a, b] = mood === 'brave' ? [1.4, -0.9] : id === 'pip' ? [-1.1, 0.8] : id === 'flick' && s > 0 ? [-0.4, -2.2] : id === 'flick' ? [1.2, 0.2] : [0, 0.2];
      stroke(c, `M${x - s * 2.8} ${y + a}Q${x + s * 0.4} ${y + Math.min(a, b) - 1} ${x + s * 2.8} ${y + b}`, alpha(k.ink, 0.85), 1.3);
    }
  }
  const [nx, ny] = id === 'pip' ? [19.2, 3.2] : [fx + 1.6, 5];
  const mx = id === 'pip' ? 11.4 : fx + 1.8;
  const my = id === 'pip' ? 8.6 : 8;
  smile(c, id, mx, my, mood, k);
  const nose = id === 'pip' ? E(nx, ny, 2.9, 2.6) : P(`M${nx - 2.6} ${ny - 0.9}Q${nx} ${ny - 2.4} ${nx + 2.6} ${ny - 0.9}Q${nx + 1.8} ${ny + 1.6} ${nx} ${ny + 1.9}Q${nx - 1.8} ${ny + 1.6} ${nx - 2.6} ${ny - 0.9}Z`);
  fill(c, nose, k.nose);
  shine(c, nx - 0.8, ny - 0.8, 0.9, 0.5, 0.85);
}

function heroEye(c: Ctx, x: number, y: number, r: number, s: number, mood: Mood, k: Coat) {
  if (mood === 'joy') return stroke(c, `M${x - r * 0.8} ${y + r * 0.35}Q${x} ${y - r * 0.95} ${x + r * 0.8} ${y + r * 0.35}`, k.ink, 2);
  if (mood === 'blink') return stroke(c, `M${x - r * 0.8} ${y + r * 0.1}Q${x} ${y + r * 0.75} ${x + r * 0.8} ${y + r * 0.1}`, k.ink, 1.9);
  if (mood === 'ouch') return stroke(c, `M${x + s * r * 0.7} ${y - r * 0.6}L${x - s * r * 0.55} ${y + r * 0.1}L${x + s * r * 0.7} ${y + r * 0.75}`, k.ink, 2);
  const o = E(x, y, r * 0.86, r * 1.14);
  fill(c, o, '#ffffff');
  clipTo(c, o, () => {
    const ix = x + r * 0.16;
    const iy = y + r * 0.08;
    const g = c.createLinearGradient(0, iy - r, 0, iy + r);
    g.addColorStop(0, shade(k.iris, -0.6));
    g.addColorStop(0.55, k.iris);
    g.addColorStop(1, shade(k.iris, 0.45));
    c.fillStyle = g;
    c.fill(E(ix, iy, r * 0.7, r * 0.94));
    fill(c, E(ix + r * 0.03, iy - r * 0.02, r * 0.4, r * 0.56), '#24121f');
    fill(c, E(ix - r * 0.24, iy - r * 0.42, r * 0.29, r * 0.34), '#ffffff');
    fill(c, E(ix + r * 0.28, iy + r * 0.44, r * 0.14), 'rgba(255,255,255,.9)');
    if (mood === 'tired') fill(c, P(`M${x - r * 1.3} ${y - r * 2}H${x + r * 1.3}V${y + r * 0.22}Q${x} ${y + r * 0.42} ${x - r * 1.3} ${y + r * 0.22}Z`), shade(k.fur, -0.08));
    if (mood === 'brave') fill(c, P(`M${x - s * r * 1.3} ${y - r * 0.42}L${x + s * r * 1.3} ${y - r * 1.15}V${y - r * 2}H${x - s * r * 1.3}Z`), shade(k.fur, -0.08));
  });
  if (mood === 'tired') stroke(c, `M${x - r * 0.84} ${y + r * 0.3}Q${x} ${y + r * 1.9} ${x + r * 0.84} ${y + r * 0.3}`, alpha(k.ink, 0.55), 0.8);
  else stroke(c, o, alpha(k.ink, 0.55), 0.8);
  if (mood === 'tired') stroke(c, `M${x - r * 0.88} ${y + r * 0.2}Q${x} ${y + r * 0.44} ${x + r * 0.88} ${y + r * 0.2}`, k.ink, 1.8);
  else if (mood === 'brave') stroke(c, `M${x - s * r * 0.8} ${y - r * 0.52}L${x + s * r * 0.72} ${y - r * 0.95}`, k.ink, 2);
  // a thick top lash, flicked outwards
  else stroke(c, `M${x - r * 0.84} ${y - r * 0.42}Q${x - r * 0.5} ${y - r * 1.2} ${x} ${y - r * 1.16}Q${x + r * 0.5} ${y - r * 1.2} ${x + r * 0.84} ${y - r * 0.42}${k === COATS.bubbles ? `M${x + s * r * 0.8} ${y - r * 0.6}L${x + s * r * 1.2} ${y - r * 0.8}` : ''}`, k.ink, 1.8);
}

function smile(c: Ctx, id: CritterId, x: number, y: number, mood: Mood, k: Coat) {
  if (mood === 'ouch') {
    fill(c, E(x, y + 2.2, 2, 2.6), '#7a1f44');
    stroke(c, E(x, y + 2.2, 2, 2.6), k.ink, 1.1);
    return;
  }
  if (mood === 'tired') return stroke(c, `M${x - 2.8} ${y + 1.8}Q${x - 1.2} ${y + 3.4} ${x} ${y + 2}T${x + 2.8} ${y + 1.8}`, k.ink, 1.3);
  const big = mood === 'joy' || mood === 'brave';
  if (id === 'pip' && !big) return stroke(c, `M${x - 3.4} ${y + 0.2}Q${x} ${y + 3.2} ${x + 3.8} ${y - 0.4}`, k.ink, 1.4);
  if (id === 'flick' && !big) {
    stroke(c, `M${x - 4.6} ${y + 0.6}Q${x - 1} ${y + 3.8} ${x + 2} ${y + 2.4}Q${x + 4.6} ${y + 1.4} ${x + 5.4} ${y - 1.4}`, k.ink, 1.4);
    fill(c, `M${x + 1.4} ${y + 2.6}L${x + 3.8} ${y + 1.4}L${x + 3.2} ${y + 4.6}Z`, '#ffffff');
    stroke(c, `M${x + 1.4} ${y + 2.6}L${x + 3.2} ${y + 4.6}L${x + 3.8} ${y + 1.4}`, k.ink, 0.7);
    return;
  }
  const w = big ? 4.8 : 3.8;
  const h = big ? 6.2 : 4.6;
  const m = P(`M${x - w} ${y}Q${x} ${y + 1.8} ${x + w} ${y - 0.3}Q${x + w * 0.9} ${y + h} ${x} ${y + h}Q${x - w * 0.9} ${y + h} ${x - w} ${y}Z`);
  fill(c, m, '#8a2348');
  clipTo(c, m, () => {
    fill(c, E(x + 0.4, y + h, w * 0.7, h * 0.42), '#ff8aa6');
    if (id === 'nutty' || id === 'bubbles') {
      const t = id === 'nutty' ? 2.1 : 1.6;
      fill(c, P(`M${x - t} ${y}h${t * 2}v${2 + t * 0.5}q${-t} 0.8 ${-t * 2} 0Z`), '#ffffff');
      stroke(c, `M${x} ${y}v3`, alpha(k.ink, 0.45), 0.6);
    }
  });
  stroke(c, m, k.ink, 1.2);
}

// ---- Dressing up --------------------------------------------------------------------------------

function cape(c: Ctx, p: Pose, col: string, lining: string, stars: boolean) {
  const fl = Math.sin(p.t * (p.run > 0 ? 13 : 3)) * (p.run > 0 ? 3 : 1.2);
  const b = p.run * 11;
  // the bright lining peeps out along the bottom edge
  const lift = p.run * 9;
  const inner = P(`M4 -25C-14 -25 ${-25 - b} -16 ${-31 - b} ${-1 + fl - lift}Q${-22 - b * 0.8} ${3 - fl - lift * 0.6} ${-15 - b * 0.5} ${0.4 - lift * 0.3}Q-7 3 6 -1Z`);
  form(c, inner, lining, { y0: -25, y1: 2, s: 1.6, line: 1.5 });
  const outer = P(`M6 -28C-16 -31 ${-30 - b} -21 ${-37 - b} ${-6 + fl - lift}Q${-29 - b} ${-2 + fl - lift} ${-23 - b * 0.8} ${-5 - lift * 0.6}Q${-14 - b * 0.4} 0 -8 -4Q0 -1 8 -6Z`);
  form(c, outer, col, { y0: -28, y1: 0, s: 2.4, line: 1.6 });
  stroke(c, `M-10 -24Q${-20 - b * 0.7} -18 ${-24 - b * 0.8} ${-8 - lift * 0.6}M-5 -22Q-11 -14 -11.6 -5`, alpha(shade(col, -0.5), 0.45), 1.3);
  if (stars)
    for (const [x, y, s] of [
      [-17, -20, 2.6],
      [-26, -12, 2.2],
      [-16, -9.4, 2],
    ])
      puffyStar(c, x - b * 0.75, y - p.run, s, '#fff0a0');
}

function outfitBack(c: Ctx, o: OutfitId, p: Pose) {
  if (o === 'cape') cape(c, p, '#f0405a', '#ffc930', false);
  else if (o === 'starcape') cape(c, p, '#5846cc', '#ff8ad8', true);
  else if (o === 'wings') {
    const flap = Math.sin(p.t * 16) * 0.13;
    for (const s of [1, -1]) {
      c.save();
      c.translate(s > 0 ? -3 : -8, -20);
      c.scale(s > 0 ? 0.86 : -1, 1);
      c.rotate(flap);
      for (const [d, col, y0, y1] of [
        ['M0 2C6 14 20 20 25 12C28 5 14 0 0 0Z', '#ffc8ee', 0, 18],
        ['M0 1C2 -16 18 -32 30 -26C38 -20 28 -2 0 3Z', '#c4f1ff', -28, 3],
      ] as const) {
        const w = P(d);
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, shade(col, 0.5));
        g.addColorStop(1, col);
        c.globalAlpha *= 0.94;
        c.fillStyle = g;
        c.fill(w);
        stroke(c, w, '#9a6be0', 1.5);
      }
      stroke(c, 'M4 -2Q12 -16 25 -21M6 -1Q18 -8 28 -12M6 4Q14 10 20 11', 'rgba(255,255,255,.95)', 1.3);
      for (const [x, y] of [[24, -16], [16, -12], [17, 8]]) fill(c, E(x, y, 1.7), '#ffffff');
      c.restore();
    }
  } else if (o === 'backpack') {
    // sits outside everything on the back, even Pip's prickles
    at(c, -17, -16, -0.1, () => {
      form(c, E(0, -13, 9, 3.8), '#7cc85c', { y0: -17, y1: -9, s: 1.2, line: 1.4 });
      stroke(c, 'M-4 -16.4V-9.8M4 -16.4V-9.8', '#c98a3c', 1.8);
      form(c, P('M-9 -7C-9 -12 9 -12 9 -7L10 6C10 11 -10 11 -10 6Z'), '#3f97e4', { y0: -11, y1: 10, s: 2.2, line: 1.6 });
      form(c, P('M-7 1.4H5Q6.4 8.4 -1 8.4T-7 1.4Z'), '#ffcf3a', { y0: 1, y1: 8, s: 1, line: 1.2 });
      stroke(c, 'M-9.4 -3.4Q0 0 9 -3.4', '#1f5f9e', 1.4);
      fill(c, E(-1, -2, 1.7), '#ffcf3a');
    });
  }
}

function outfitFront(c: Ctx, o: OutfitId, p: Pose) {
  if (o === 'scarf') {
    const fl = Math.sin(p.t * 9) * 3 * p.run;
    const b = p.run * 9;
    const tail = P(`M-6 -23C${-13 - b * 0.7} ${-20 + fl} ${-15 - b} -14 ${-16 - b} ${-6 + fl - p.run * 6}L${-9.6 - b} ${-4.6 + fl - p.run * 6}C${-8 - b * 0.5} -12 -5 -16 0 -19Z`);
    form(c, tail, '#35a5f5', { y0: -23, y1: -5, s: 1.4, line: 1.4 });
    clipTo(c, tail, () => stroke(c, `M${-19 - b} ${-11 + fl - p.run * 5}L${-6 - b * 0.6} ${-9 + fl - p.run * 5}`, '#ffffff', 2.4));
    const wrap = P('M-11 -24.6C-6 -21.6 8 -21.6 13 -25C15 -21.6 13.6 -18.6 11 -17.6C5 -15.6 -5 -15.6 -9.4 -17.6C-12.4 -19 -12.8 -22 -11 -24.6Z');
    form(c, wrap, '#4ab8ff', { y0: -25, y1: -16, s: 1.4, line: 1.4 });
    clipTo(c, wrap, () => stroke(c, 'M-6.4 -26L-5.6 -14M0.6 -26V-14M7.6 -26L6.8 -14', '#ffffff', 2.2));
    stroke(c, wrap, '#174a78', 1.4);
  } else if (o === 'bowtie') {
    for (const s of [-1, 1]) {
      const w = P(`M4 -20.4C${4 + s * 4} -26 ${4 + s * 9} -27 ${4 + s * 10} -24.6Q${4 + s * 11} -20 ${4 + s * 10} -16.4C${4 + s * 9} -14 ${4 + s * 4} -15 4 -20.4Z`);
      form(c, w, '#f0405a', { y0: -26, y1: -14, s: 1.4, line: 1.4 });
      for (const [x, y] of [[6.4, -22.6], [7.6, -18]]) fill(c, E(4 + s * x, y, 1), '#ffd7de');
    }
    form(c, E(4, -20.4, 2.7, 3.1), '#ffcf3a', { y0: -23, y1: -17, s: 0.8, line: 1.2 });
  } else if (o === 'ring') {
    for (const [w, col] of [
      [10, '#8a3a1c'],
      [7.6, '#ff8f34'],
    ] as const)
      line(c, col, w, () => c.ellipse(0.5, -10.4, 14.4, 5, 0, 0, TAU));
    c.save();
    c.setLineDash([7, 7.6]);
    c.lineCap = 'butt';
    c.lineWidth = 7.6;
    c.strokeStyle = '#ffffff';
    c.stroke(E(0.5, -10.4, 14.4, 5));
    c.restore();
    line(c, 'rgba(255,255,255,.75)', 1.4, () => c.ellipse(0.5, -12, 14, 5, 0, 0.5, 2.4));
    // a small duck rides on the front
    at(c, 14.6, -14.6, 0.05, () => {
      form(c, P('M-4.6 5C-6 0 -5 -7 0.6 -7C4.4 -7 5.6 -3.6 4.6 -1C5.4 1.4 5 3.8 4 5.4Z'), '#ffd63e', { y0: -7, y1: 5, s: 1.1, line: 1.2 });
      form(c, P('M4.2 -3.6Q8.6 -3.4 8.2 -1.6Q6 -0.2 4 -1Z'), '#ff7f34', { y0: -4, y1: 0, s: 0.5, line: 0.9 });
      fill(c, E(1.8, -3.6, 0.95, 1.2), '#2a1830');
    });
  } else if (o === 'cape' || o === 'starcape') {
    form(c, P('M-10.6 -24.6C-5 -22 7 -22 12 -25Q13.6 -20.6 11 -18.8C5 -17 -5 -17 -9.4 -18.8Q-12 -21 -10.6 -24.6Z'), o === 'cape' ? '#f0405a' : '#5846cc', { y0: -25, y1: -17, s: 1.1, line: 1.3 });
    puffyStar(c, 5, -19.6, 4, '#ffcf3a');
  } else if (o === 'backpack') {
    stroke(c, 'M-5.4 -24Q-1 -15 -8 -5.6', '#173f68', 4.6);
    stroke(c, 'M-5.4 -24Q-1 -15 -8 -5.6', '#2f7cc4', 2.6);
  }
}

function hat(c: Ctx, h: HatId, p: Pose) {
  c.save();
  c.translate(0, -13);
  switch (h) {
    case 'leafcap':
      shape(c, 2, -5, 15, '#63cf5c', (c) => {
        c.moveTo(-17, 3);
        c.bezierCurveTo(-12, -16, 12, -18, 25, 1);
        c.quadraticCurveTo(6, -4, -17, 3);
      });
      line(c, '#c8f0a0', 1.6, () => {
        c.moveTo(-11, -1);
        c.quadraticCurveTo(4, -11, 19, -2);
      });
      line(c, '#3f8a3c', 2.6, () => {
        c.moveTo(0, -11);
        c.quadraticCurveTo(-2, -17, -6, -18);
      });
      break;
    case 'flower':
      [
        [-13, 0, '#ff8ac0'],
        [-5, -5, '#ffd23f'],
        [4, -6, '#a98cff'],
        [12, -2, '#ff8a5a'],
      ].forEach(([x, y, col]) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          flat(c, col as string, () => c.arc((x as number) + Math.cos(a) * 3.4, (y as number) + Math.sin(a) * 3.4, 2.9, 0, TAU));
        }
        flat(c, '#fff6c8', () => c.arc(x as number, y as number, 2.3, 0, TAU));
      });
      break;
    case 'bow':
      c.translate(-6, -3);
      c.rotate(-0.25);
      for (const s of [-1, 1])
        shape(c, s * 8, 0, 10, '#ff5a9a', (c) => {
          c.moveTo(0, 0);
          c.bezierCurveTo(s * 4, -12, s * 17, -13, s * 16, 0);
          c.bezierCurveTo(s * 17, 10, s * 5, 9, 0, 0);
        });
      ball(c, 0, -0.5, 3.8, 4.2, '#ff8ab8', 1.4);
      break;
    case 'party':
      shape(c, 0, -10, 14, '#4ab4ff', (c) => {
        c.moveTo(-11, 2);
        c.lineTo(1, -25);
        c.lineTo(13, 1);
        c.quadraticCurveTo(1, 6, -11, 2);
      });
      [
        [-3, -4, '#ffd23f'],
        [4, -8, '#ff6a8a'],
        [0, -14, '#ffffff'],
        [7, -1, '#7cf06a'],
      ].forEach(([x, y, col]) => flat(c, col as string, () => c.arc(x as number, y as number, 2, 0, TAU)));
      ball(c, 1, -26, 4.4, 4.4, '#ff6a8a', 1.2);
      break;
    case 'propeller':
      shape(c, 0, -4, 14, '#f0485e', (c) => {
        c.moveTo(-15, 3);
        c.bezierCurveTo(-15, -15, 15, -15, 15, 3);
        c.quadraticCurveTo(0, -2, -15, 3);
      });
      flat(c, '#ffd23f', () => {
        c.moveTo(-5, 0);
        c.quadraticCurveTo(-5, -11, 0, -11);
        c.quadraticCurveTo(5, -11, 5, 0);
      });
      shape(c, 15, 2, 8, '#4ab4ff', (c) => c.ellipse(15, 2, 9, 3, 0.1, 0, TAU), 1.3);
      line(c, '#6a6a8a', 2, () => {
        c.moveTo(0, -11);
        c.lineTo(0, -16);
      });
      {
        const w = Math.cos(p.t * (8 + p.run * 18)) * 13;
        shape(c, 0, -17, 10, '#ffd23f', (c) => c.ellipse(0, -17, Math.max(2, Math.abs(w)), 2.6, 0, 0, TAU), 1.2);
      }
      break;
    case 'pirate':
      shape(c, 0, -6, 20, '#3a3452', (c) => {
        c.moveTo(-24, 2);
        c.quadraticCurveTo(-14, -20, 0, -17);
        c.quadraticCurveTo(14, -20, 24, 2);
        c.quadraticCurveTo(0, -5, -24, 2);
      });
      line(c, '#ffd23f', 2, () => {
        c.moveTo(-21, 0);
        c.quadraticCurveTo(0, -7, 21, 0);
      });
      flat(c, '#ffffff', () => {
        c.arc(1, -10, 3.8, 0, TAU);
        c.rect(-1, -8, 4, 3.4);
      });
      flat(c, '#3a3452', () => {
        c.arc(-0.4, -10, 1, 0, TAU);
        c.arc(2.6, -10, 1, 0, TAU);
      });
      break;
    case 'wizard':
      shape(c, 0, -14, 18, '#7a5af0', (c) => {
        c.moveTo(-13, 0);
        c.quadraticCurveTo(-6, -22, -9, -32);
        c.quadraticCurveTo(6, -26, 13, 0);
        c.quadraticCurveTo(0, 5, -13, 0);
      });
      ball(c, 0, 1, 20, 4.4, '#7a5af0', 1.6);
      for (const [x, y, s] of [
        [-2, -8, 3.6],
        [4, -15, 2.4],
        [-5, -20, 2.2],
      ])
        puffyStar(c, x, y, s, '#ffe04a');
      break;
    case 'space': {
      c.translate(0, 13);
      ball(c, -19, 1, 3.4, 5, '#ff8a4a', 1.4);
      c.beginPath();
      c.arc(0, 0, 22, 0, TAU);
      c.fillStyle = 'rgba(190,235,255,.16)';
      c.fill();
      line(c, '#f4f6ff', 3.2, () => c.arc(0, 0, 22, 0, TAU));
      line(c, '#8a94c8', 1.2, () => c.arc(0, 0, 23.6, 0, TAU));
      shine(c, -9, -12, 6, 3, 0.85);
      line(c, '#8a94c8', 2, () => {
        c.moveTo(6, -22);
        c.lineTo(9, -30);
      });
      ball(c, 9, -31, 2.8, 2.8, '#ff5a7a', 1);
      break;
    }
    case 'crown':
      crown2(c, 1, 3, 25, 0.04);
      break;
  }
  c.restore();
}

/** Just the hat or outfit on its own, for the wardrobe buttons (radius about 20). */
export function wearableIcon(c: Ctx, id: HatId | OutfitId, slot: 'hat' | 'outfit'): void {
  c.save();
  const p: Pose = { ...IDLE, t: 0.4 };
  if (slot === 'hat') {
    if (id === 'space') {
      c.scale(0.8, 0.8);
      c.translate(0, 3);
    } else c.translate(-1, id === 'party' || id === 'wizard' ? 27 : 20);
    hat(c, id as HatId, p);
  } else {
    // scale and centre for each piece, so they all fill the picture
    const [k, x, y] = ({ scarf: [1.35, 3, 16], bowtie: [1.9, -4, 20.4], ring: [1.2, -2, 12], backpack: [1.35, 17, 19], cape: [0.88, 14.5, 14], starcape: [0.88, 14.5, 14], wings: [0.66, 8, 25] } as const)[
      id as OutfitId
    ];
    c.scale(k, k);
    c.translate(x, y);
    if (id === 'bowtie' || id === 'ring' || id === 'scarf') outfitFront(c, id, p);
    else outfitBack(c, id as OutfitId, p);
  }
  c.restore();
}

