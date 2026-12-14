import type { CritterId } from '../data/critters';
import type { HatId, OutfitId } from '../data/outfits';
import { alpha, cheeks, crown, flat, line, puffyStar, shade, shine, TAU, type Ctx } from './kit';
import { E, eyes, fill, form, mouth, P, stroke, type Look } from './ink';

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
 * so every hat, outfit and animation works on every animal.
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
}
const COATS: Record<CritterId, Coat> = {
  nutty: { fur: '#e8863c', belly: '#ffe6bf', dark: '#b55a24' },
  bubbles: { fur: '#fbc4da', belly: '#fff6fa', dark: '#ee8fb8' },
  flick: { fur: '#ff7a3a', belly: '#fff4e6', dark: '#4a2c3a' },
  pip: { fur: '#f2cfa0', belly: '#fff0d8', dark: '#8a6248' },
};

export function drawCritter(c: Ctx, id: CritterId, p: Pose): void {
  const k = COATS[id];
  const step = p.t * 15;
  const run = p.run;
  const jump = p.win ? Math.abs(Math.sin(p.t * 6)) * 14 : 0;
  const bounce = run > 0 ? Math.abs(Math.sin(step)) * 4 * run : 0;
  const breathe = Math.sin(p.t * 3) * 0.6;
  const blink = p.sleepy || (p.t % 3.1 < 0.13 && !p.hurt);
  const squash = p.hurt > 0 ? 1 + Math.sin(p.hurt * 18) * 0.12 * p.hurt : 1;

  c.save();
  c.translate(0, -jump);
  c.scale(1 / squash, squash);
  c.rotate(run * 0.07 + (p.win ? Math.sin(p.t * 6) * 0.1 : 0) - p.cast * 0.1);

  // ---- feet
  const f1 = Math.sin(step) * 7 * run;
  const f2 = -f1;
  const l1 = Math.max(0, Math.cos(step)) * 5 * run;
  const l2 = Math.max(0, -Math.cos(step)) * 5 * run;
  const foot = id === 'flick' ? k.dark : id === 'pip' ? k.fur : shade(k.fur, -0.08);
  ball(c, -6 + f2, -2.5 - l2, id === 'bubbles' ? 7.5 : 6, 3.6, foot, 1.4);

  c.translate(0, -bounce);
  drawTail(c, id, k, p);
  if (p.outfit) outfitBack(c, p.outfit, p);

  // ---- back arm
  const wave = p.win ? -2.3 + Math.sin(p.t * 12) * 0.3 : 0;
  arm(c, -9, -19, p.win ? wave : Math.sin(step) * 0.9 * run + 0.35, shade(k.fur, -0.12), id === 'flick' ? k.dark : undefined);

  // ---- body
  if (id === 'pip') spines(c, p);
  ball(c, 0, -14, 11.5, 12 + breathe * 0.4, k.fur, 1.6);
  fill(c, P('M-4 -17L-2 -20L0.4 -18.4L3 -21L5 -18.4L8 -20L9.4 -16C11 -8 8 -3 3 -3C-3 -3 -6 -9 -4 -17Z'), k.belly);
  ball(c, 6 + f1, -2.5 - l1 + bounce, id === 'bubbles' ? 7.5 : 6, 3.6, foot, 1.4);
  const neckwear = p.outfit && p.outfit !== 'ring' && p.outfit !== 'backpack' && p.outfit !== 'wings';
  if (p.outfit && !neckwear) outfitFront(c, p.outfit, p);

  // ---- head
  c.save();
  c.translate(1, -35 + breathe);
  c.rotate((p.hurt > 0 ? -0.15 : 0) + Math.sin(p.t * 2) * 0.02 - run * 0.03);
  ears(c, id, k, p);
  if (id === 'pip') headSpines(c);
  ball(c, 0, 0, 18, 16.5, k.fur, 1.7);
  markings(c, id, k);
  cheeks(c, 4, 6, 11, 3.6, id === 'bubbles' ? '#ff6a9c' : '#ff6a6a', 0.5);
  const look: Look = blink ? 'joy' : p.win ? 'joy' : p.hurt > 0.1 ? 'wide' : p.cast > 0 ? 'cheeky' : id === 'pip' ? 'worried' : id === 'flick' ? 'cheeky' : 'wide';
  fluff(c, id, k);
  eyes(c, 4, -1, {
    gap: 11,
    r: 5.9,
    look,
    lx: 0.35,
    iris: id === 'bubbles' ? '#9a4ae0' : id === 'flick' ? '#3fa06a' : id === 'pip' ? '#8a5a2c' : '#a8602a',
    ink: id === 'bubbles' ? '#5c2c58' : '#43202c',
    skin: k.fur,
  });
  mouth(c, 6.4, 8, id === 'pip' && !p.win ? 2.6 : 3.8, p.hurt > 0.1 ? 'oh' : id === 'pip' && !p.win ? 'smile' : id === 'flick' ? 'fang' : 'grin', '#43202c');
  flat(c, id === 'bubbles' ? '#ff6a9c' : '#4a2434', () => c.ellipse(6.5, 5, 2.6, 1.9, 0, 0, TAU));
  shine(c, 5.8, 4, 0.8, 0.5, 0.8);
  if (id === 'nutty' && !p.hurt) {
    const q = P('M4.6 8.2h4v3q-2 1 -4 0Z');
    fill(c, q, '#ffffff');
    stroke(c, q, '#43202c', 0.6);
  }
  if (p.hat) hat(c, p.hat, p);
  c.restore();

  // scarves, bow ties and cape clasps sit just under the chin, where you can see them
  if (p.outfit && neckwear) {
    c.save();
    c.translate(1, 4.5);
    outfitFront(c, p.outfit, p);
    c.restore();
  }

  // ---- front arm
  const cast = p.cast > 0 ? -1.9 * Math.min(1, p.cast * 1.6) : 0;
  arm(c, 8, -19, p.win ? -wave - 3.1 : cast || -Math.sin(step) * 0.9 * run - 0.35, k.fur, id === 'flick' ? k.dark : undefined);
  c.restore();
}

function arm(c: Ctx, x: number, y: number, a: number, col: string, glove?: string) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  ball(c, 0, 6, 4, 7, col, 1.4);
  if (glove) flat(c, glove, () => c.ellipse(0, 10, 3.6, 3.4, 0, 0, TAU));
  c.restore();
}

function drawTail(c: Ctx, id: CritterId, k: Coat, p: Pose) {
  const sway = Math.sin(p.t * (p.run > 0 ? 9 : 3)) * (p.run > 0 ? 0.12 : 0.07);
  c.save();
  c.translate(-8, -9);
  c.rotate(sway);
  if (id === 'nutty') {
    shape(c, -13, -20, 26, k.fur, (c) => {
      c.moveTo(2, 4);
      c.bezierCurveTo(-20, 10, -36, -8, -30, -28);
      c.bezierCurveTo(-26, -46, -4, -46, -4, -32);
      c.bezierCurveTo(-4, -24, -14, -25, -13, -31);
      c.bezierCurveTo(-22, -20, -12, -8, 4, -8);
    });
    stroke(c, P('M-29 -22L-23 -21M-29 -13L-22.6 -14.4M-25 -5L-20 -9M-28 -32L-22.6 -29M-21 -39L-18.4 -34.6'), k.dark, 2.4);
    line(c, shade(k.belly, -0.02), 3, () => {
      c.moveTo(-7, 0);
      c.bezierCurveTo(-22, -2, -28, -16, -24, -28);
      c.bezierCurveTo(-22, -36, -14, -38, -11, -35);
    });
  } else if (id === 'bubbles') ball(c, -4, 0, 7, 7, '#ffffff', 1.4);
  else if (id === 'flick') {
    shape(c, -18, -8, 22, k.fur, (c) => {
      c.moveTo(3, 4);
      c.bezierCurveTo(-12, 12, -34, 4, -36, -16);
      c.bezierCurveTo(-28, -10, -24, -16, -20, -18);
      c.bezierCurveTo(-10, -20, 0, -10, 4, -6);
    });
    flat(c, k.belly, () => {
      c.moveTo(-36, -16);
      c.bezierCurveTo(-36, -4, -30, 2, -25, 2);
      c.quadraticCurveTo(-27, -5, -21, -8);
      c.quadraticCurveTo(-25, -12, -22, -17);
      c.bezierCurveTo(-26, -13, -30, -11, -36, -16);
    });
  }
  c.restore();
}

function spikes(c: Ctx, cx: number, cy: number, r0: number, r1: number, from: number, to: number, n: number, col: string) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n;
    c.save();
    c.translate(cx + Math.cos(a) * (r0 - 3), cy + Math.sin(a) * (r0 - 3));
    c.rotate(a + Math.PI / 2 + 0.18);
    const l = r1 - r0 + 4;
    form(c, P(`M-5 2Q-4.6 ${-l * 0.6} 0.6 ${-l}Q4.6 ${-l * 0.6} 5 2Z`), col, { y0: -l, y1: 2, s: 1.3, line: 1.3 });
    c.restore();
  }
}
function spines(c: Ctx, p: Pose) {
  const puff = p.hurt > 0 || p.cast > 0 ? 3 : 0;
  spikes(c, -3, -15, 13, 21 + puff, 1.9, 5, 8, '#7a5240');
  spikes(c, -2, -15, 11, 16 + puff, 2, 4.9, 7, '#a57a5c');
}
function headSpines(c: Ctx) {
  spikes(c, -2, 0, 17, 27, 2.1, 5.65, 10, '#7a5240');
  spikes(c, -1, 0, 16, 21.5, 2.25, 5.55, 9, '#a57a5c');
}

function ears(c: Ctx, id: CritterId, k: Coat, p: Pose) {
  const flop = p.run * Math.sin(p.t * 15) * 0.14 + Math.sin(p.t * 2.2) * 0.03;
  if (id === 'bubbles') {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 7, -13);
      c.rotate(s * 0.2 - p.run * 0.42 + flop * (s > 0 ? 1 : 1.4));
      ball(c, 0, -14, 5.8, 17, k.fur, 1.6);
      flat(c, k.dark, () => c.ellipse(0.8, -13, 2.9, 12, 0, 0, TAU));
      c.restore();
    }
    return;
  }
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 11, -11);
    c.rotate(s * 0.35 + flop);
    if (id === 'pip') {
      ball(c, 0, -1, 5.4, 5.6, k.fur, 1.5);
      flat(c, '#e8a48a', () => c.ellipse(0, 0, 2.8, 3, 0, 0, TAU));
    } else {
      const big = id === 'flick';
      shape(c, 0, -6, big ? 13 : 9, k.fur, (c) => {
        c.moveTo(big ? -8 : -6, 4);
        c.quadraticCurveTo(big ? -6 : -6, big ? -14 : -10, 0, big ? -20 : -13);
        c.quadraticCurveTo(big ? 7 : 6, big ? -12 : -9, big ? 8 : 6, 4);
      });
      if (big)
        flat(c, k.dark, () => {
          c.moveTo(-5, -10);
          c.quadraticCurveTo(-4, -16, 0, -20);
          c.quadraticCurveTo(4, -15, 5.5, -10);
          c.quadraticCurveTo(0, -7, -5, -10);
        });
      else
        line(c, k.dark, 2.4, () => {
          c.moveTo(-1, -12);
          c.lineTo(-2, -17);
          c.moveTo(1, -12);
          c.lineTo(3, -16);
        });
      flat(c, '#ffc2b0', () => c.ellipse(0, -1.5, 2.8, 4, 0, 0, TAU));
    }
    c.restore();
  }
}

function markings(c: Ctx, id: CritterId, k: Coat) {
  c.save();
  c.beginPath();
  c.ellipse(0, 0, 17.4, 15.9, 0, 0, TAU);
  c.clip();
  if (id === 'flick') {
    flat(c, k.belly, () => {
      c.moveTo(-18, 3);
      c.quadraticCurveTo(-5, 3, 0, 8);
      c.quadraticCurveTo(5, -4, 8, 3);
      c.quadraticCurveTo(14, 8, 20, 3);
      c.lineTo(20, 20);
      c.lineTo(-18, 20);
    });
  } else {
    flat(c, k.belly, () => {
      c.ellipse(7, 8, 11.5, 9, 0, 0, TAU);
    });
    if (id === 'nutty')
      line(c, k.dark, 2.2, () => {
        for (const x of [-3, 1, 5]) {
          c.moveTo(x, -16);
          c.lineTo(x * 0.9, -11);
        }
      });
  }
  c.restore();
}

// ---- Dressing up --------------------------------------------------------------------------------

function cape(c: Ctx, p: Pose, col: string, lining: string, stars: boolean) {
  const fl = Math.sin(p.t * (p.run > 0 ? 13 : 3)) * (p.run > 0 ? 4 : 1.5);
  const back = p.run * 13;
  shape(c, -10, -12, 20, col, (c) => {
    c.moveTo(6, -24);
    c.quadraticCurveTo(-20 - back, -22, -29 - back, -1 + fl - p.run * 5);
    c.quadraticCurveTo(-18 - back * 0.5, 3 - fl, -8, 1);
    c.quadraticCurveTo(0, 2, 10, -1);
    c.closePath();
  });
  flat(c, alpha(lining, 0.5), () => {
    c.moveTo(0, -20);
    c.quadraticCurveTo(-13 - back, -14, -20 - back, -1 + fl);
    c.lineTo(-7, 0);
  });
  if (stars)
    for (const [x, y, s] of [
      [-11, -13, 2.4],
      [-15, -5, 1.8],
      [-5, -6, 2],
    ])
      puffyStar(c, x - back * 0.7, y, s, '#fff0a0');
}

function outfitBack(c: Ctx, o: OutfitId, p: Pose) {
  if (o === 'cape') cape(c, p, '#f0485e', '#ffd23f', false);
  else if (o === 'starcape') cape(c, p, '#5a48c8', '#ff8ad8', true);
  else if (o === 'wings') {
    const flap = 0.75 + Math.sin(p.t * 16) * 0.25;
    for (const s of [-1, 0.75]) {
      c.save();
      c.translate(-8, -20);
      c.scale(s * flap * 1.75, 1.5);
      c.beginPath();
      c.ellipse(16, -8, 15, 9, -0.6, 0, TAU);
      c.ellipse(12, 7, 10, 6.5, 0.5, 0, TAU);
      c.fillStyle = 'rgba(215,245,255,.85)';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#b98cff';
      c.stroke();
      c.restore();
    }
  } else if (o === 'backpack') {
    ball(c, -12, -17, 9, 10, '#4a9ae0', 1.6);
    flat(c, '#ffd23f', () => c.roundRect(-17, -16, 8, 5, 1.6));
    ball(c, -11, -28, 8, 3.4, '#7cc46b', 1.4);
  }
}

function outfitFront(c: Ctx, o: OutfitId, p: Pose) {
  if (o === 'scarf') {
    const fl = Math.sin(p.t * 9) * 3 * p.run;
    shape(
      c,
      -11,
      -14,
      9,
      '#4ab4ff',
      (c) => {
        c.moveTo(-5, -23);
        c.quadraticCurveTo(-14 - p.run * 8, -18 + fl, -15 - p.run * 9, -9 + fl);
        c.lineTo(-9 - p.run * 8, -8 + fl);
        c.quadraticCurveTo(-7, -16, -1, -20);
      },
      1.4,
    );
    ball(c, 1, -22, 11, 4, '#4ab4ff', 1.5);
    line(c, '#ffffff', 1.8, () => {
      for (const x of [-5, 0, 5]) {
        c.moveTo(x, -25);
        c.lineTo(x + 1, -19);
      }
    });
  } else if (o === 'bowtie') {
    for (const s of [-1, 1])
      shape(
        c,
        4 + s * 4,
        -20,
        5,
        '#f0485e',
        (c) => {
          c.moveTo(4, -20);
          c.lineTo(4 + s * 8, -24.5);
          c.lineTo(4 + s * 8, -15.5);
          c.closePath();
        },
        1.3,
      );
    ball(c, 4, -20, 2.4, 2.6, '#ffd23f', 1.2);
  } else if (o === 'ring') {
    c.save();
    for (const [w, col] of [
      [8.4, '#8a3a1c'],
      [6.4, '#ff9a3c'],
    ] as const)
      line(c, col, w, () => c.ellipse(0, -11, 14, 5, 0, 0, TAU));
    c.setLineDash([7, 8]);
    line(c, '#ffffff', 6, () => c.ellipse(0, -11, 14, 5, 0, 0, TAU));
    c.restore();
  } else if (o === 'cape' || o === 'starcape') {
    ball(c, 1, -22.5, 10, 3, o === 'cape' ? '#f0485e' : '#5a48c8', 1.3);
    puffyStar(c, 5, -21.5, 3.4, '#ffd23f');
  } else if (o === 'backpack')
    line(c, '#2f6ab0', 3, () => {
      c.moveTo(-5, -24);
      c.quadraticCurveTo(-2, -16, -7, -8);
    });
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
      c.fillStyle = 'rgba(190,235,255,.28)';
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
      crown(c, 1, 2, 25);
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
    const [k, x, y] = ({ scarf: [1.5, 3, 17], bowtie: [2.3, -4, 20], ring: [1.5, 0, 11], backpack: [1.45, 12, 20], cape: [1.35, 10, 11], starcape: [1.35, 10, 11], wings: [0.62, 10, 20] } as const)[
      id as OutfitId
    ];
    c.scale(k, k);
    c.translate(x, y);
    if (id === 'bowtie' || id === 'ring' || id === 'scarf') outfitFront(c, id, p);
    else outfitBack(c, id as OutfitId, p);
  }
  c.restore();
}

/** Cheek tufts and a little quiff, so heads are not perfect circles. */
function fluff(c: Ctx, id: CritterId, k: Coat) {
  if (id === 'pip') return;
  const dark = shade(k.fur, -0.64);
  const tuft = P(id === 'bubbles' ? 'M-4 -15C-6 -20 -1 -21 0 -18C1 -22 6 -21 5 -17C8 -19 9 -16 7 -14.6Z' : 'M-6 -15Q-7 -20 -3 -21Q-3 -18.6 -0.6 -18Q0 -22.6 5 -22Q3.6 -19 6 -15Z');
  form(c, tuft, k.fur, { y0: -22, y1: -13, s: 1, line: 1.3 });
  fill(c, E(0.6, -13.6, 7, 2.4), shade(k.fur, 0.16));
  const l = P('M-16 3L-21.6 4.6L-17 7L-20 11L-14 10.4');
  fill(c, l, k.belly);
  stroke(c, l, dark, 1.4);
}
