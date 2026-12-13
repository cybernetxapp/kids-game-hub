import { isBossId, type BossId, type CreatureId, type EnemyId } from '../data/creatures';
import { alpha, ball, cheeks, crown, face, flat, line, puffyStar, shade, shape, shine, starPath, TAU, type Ctx, type Mood } from './kit';

/**
 * Every creature, drawn facing right with its feet at (0, 0) and a body radius of about 20.
 * `t` runs 0..1 and loops, so a handful of frames can be cached for the crowd. Bosses are drawn
 * fresh every frame with extra details.
 */

const S = (t: number, n = 1, o = 0) => Math.sin((t * n + o) * TAU);

/** Little shuffling feet. */
function feet(c: Ctx, t: number, gap: number, col: string, rx = 5, ry = 3.2) {
  for (const s of [-1, 1]) ball(c, s * gap + S(t) * s * 2.5, -2 - Math.max(0, S(t, 1, s * 0.25)) * 3, rx, ry, col, 1.3);
}

type Draw = (c: Ctx, t: number) => void;

const slimeBody = (c: Ctx, col: string, t: number, w = 21, h = 27) => {
  const k = S(t) * 1.6;
  shape(c, 0, -h * 0.5, 22, col, () => {
    c.moveTo(-w - k, -3);
    c.bezierCurveTo(-w - k, -h * 0.8, -w * 0.6, -h - k, 0, -h - k);
    c.bezierCurveTo(w * 0.6, -h - k, w + k, -h * 0.8, w + k, -3);
    c.quadraticCurveTo(w * 0.75, 2, w * 0.5, -0.5);
    c.quadraticCurveTo(w * 0.2, 3, 0, 0);
    c.quadraticCurveTo(-w * 0.3, 3.5, -w * 0.55, 0);
    c.quadraticCurveTo(-w * 0.85, 2.5, -w - k, -3);
  }, 1.8);
  shine(c, -w * 0.42, -h * 0.74, 5, 3.2, 0.8);
  shine(c, -w * 0.62, -h * 0.5, 1.8, 2.2, 0.6);
};

const ENEMY: Record<EnemyId, Draw> = {
  slime(c, t) {
    slimeBody(c, '#6fd65a', t);
    cheeks(c, 4, -8, 11, 2.8, '#2f9a3a', 0.35);
    face(c, 4, -14, { gap: 11, r: 4.8, mood: 'silly', skin: '#6fd65a', ink: '#1f5a2a' });
  },
  mushling(c, t) {
    c.rotate(S(t) * 0.09);
    feet(c, t, 6, '#e8c8a0');
    shape(c, 0, -11, 13, '#fff0d8', () => {
      c.moveTo(-9, -20);
      c.bezierCurveTo(-13, -4, -11, -2, 0, -2);
      c.bezierCurveTo(11, -2, 13, -4, 9, -20);
    });
    face(c, 2, -12, { gap: 7.5, r: 3.6, mood: 'mischief', skin: '#fff0d8', mouthY: 2 });
    shape(c, 0, -26, 23, '#f0626a', () => {
      c.moveTo(-23, -18);
      c.bezierCurveTo(-24, -46, 24, -46, 23, -18);
      c.quadraticCurveTo(0, -12, -23, -18);
    }, 1.8);
    for (const [x, y, r] of [[-12, -26, 4.4], [1, -33, 5], [12, -25, 4], [-2, -21, 2.6]]) flat(c, '#fff8ec', () => c.ellipse(x, y, r, r * 0.8, 0, 0, TAU));
    shine(c, -10, -35, 5, 2.4, 0.5);
  },
  acornling(c, t) {
    c.rotate(S(t) * 0.12);
    feet(c, t, 6, '#8a5a34', 5.5, 3.6);
    shape(c, 0, -14, 17, '#d8954c', () => {
      c.moveTo(-15, -20);
      c.bezierCurveTo(-16, -5, -6, -2, 0, -1);
      c.bezierCurveTo(6, -2, 16, -5, 15, -20);
    }, 1.8);
    face(c, 2, -15, { gap: 8.5, r: 4.2, mood: 'grumpy', skin: '#d8954c', mouthY: 3 });
    shape(c, 0, -26, 19, '#7a4a2c', () => {
      c.moveTo(-19, -20);
      c.bezierCurveTo(-18, -40, 18, -40, 19, -20);
      c.quadraticCurveTo(0, -14, -19, -20);
    }, 1.8);
    line(c, shade('#7a4a2c', 0.22), 1.6, () => {
      for (const x of [-10, -2, 6]) {
        c.moveTo(x, -31);
        c.lineTo(x + 5, -22);
      }
    });
    line(c, '#5a3420', 4.2, () => {
      c.moveTo(0, -34);
      c.quadraticCurveTo(0, -40, 5, -41);
    });
  },
  beetle(c, t) {
    for (const x of [-11, 0, 11]) line(c, '#2f3f70', 3.6, () => {
      c.moveTo(x, -6);
      c.lineTo(x + S(t, 1, x * 0.03) * 4, 0);
    });
    ball(c, 14, -13, 9.5, 9, '#33447a', 1.6);
    c.save();
    c.rotate(S(t) * 0.04);
    shape(c, -3, -15, 22, '#5c8fe0', () => {
      c.moveTo(-23, -5);
      c.bezierCurveTo(-24, -33, 12, -34, 15, -6);
      c.quadraticCurveTo(-4, -1, -23, -5);
    }, 1.8);
    line(c, '#2f4f9a', 1.8, () => {
      c.moveTo(-3, -27);
      c.quadraticCurveTo(-6, -14, -4, -4);
    });
    for (const [x, y, r] of [[-13, -14, 3.6], [5, -18, 3.2], [-9, -22, 2.4], [6, -9, 2.2]]) flat(c, '#bfe0ff', () => c.arc(x, y, r, 0, TAU));
    shine(c, -11, -24, 5, 2.4, 0.6);
    c.restore();
    face(c, 15, -15, { gap: 6, r: 3.6, mood: 'grumpy', skin: '#33447a', mouth: false });
    for (const s of [0, 1]) line(c, '#2f3f70', 2, () => {
      c.moveTo(15 + s * 4, -21);
      c.quadraticCurveTo(18 + s * 5, -29, 22 + s * 5, -28 + S(t) * 2);
    });
  },
  snail(c, t) {
    const st = S(t) * 2;
    shape(c, 2, -6, 22, '#ffe0a8', () => {
      c.moveTo(-23 + st, 0);
      c.quadraticCurveTo(-18, -9, 0, -9);
      c.quadraticCurveTo(10, -10, 11, -20);
      c.bezierCurveTo(12, -29, 24, -28, 23, -16);
      c.bezierCurveTo(23, -4, 20, 0, 14, 0);
      c.closePath();
    });
    ball(c, -4, -17, 15, 14.5, '#e8a0c8', 1.8);
    line(c, '#b0608e', 2.6, () => {
      for (let i = 0; i < 26; i++) {
        const a = i * 0.42;
        const r = 12.5 - i * 0.46;
        const x = -4 + Math.cos(a) * r;
        const y = -17 + Math.sin(a) * r;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
    });
    shine(c, -9, -25, 4, 2.2, 0.6);
    for (const x of [14, 21]) line(c, '#e8b878', 2.6, () => {
      c.moveTo(x, -24);
      c.lineTo(x + 1 + S(t) * 1, -31);
    });
    face(c, 17, -32, { gap: 5, r: 3.8, mood: 'mischief', skin: '#ffe0a8', mouth: false });
    line(c, '#8a5a3a', 1.6, () => c.arc(19, -16, 3, 0.2, 2.2));
  },
  bee(c, t) {
    c.translate(0, -8 + S(t) * 3);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(-3, -22);
      c.rotate(s * 0.5 + S(t, 4) * 0.35);
      c.beginPath();
      c.ellipse(0, -9, 6.5, 12, 0, 0, TAU);
      c.fillStyle = 'rgba(225,245,255,.85)';
      c.fill();
      c.lineWidth = 1.3;
      c.strokeStyle = '#8ab4d8';
      c.stroke();
      c.restore();
    }
    shape(c, -20, -12, 5, '#4a3a4a', () => {
      c.moveTo(-18, -17);
      c.lineTo(-26, -12);
      c.lineTo(-18, -8);
    }, 1.2);
    ball(c, 0, -13, 20, 14.5, '#ffcf3a', 1.8);
    c.save();
    c.beginPath();
    c.ellipse(0, -13, 19.2, 13.7, 0, 0, TAU);
    c.clip();
    for (const x of [-13, -4]) line(c, '#4a3040', 5, () => {
      c.moveTo(x, -30);
      c.quadraticCurveTo(x - 3, -13, x, 4);
    });
    c.restore();
    shine(c, -7, -21, 6, 2.4, 0.6);
    cheeks(c, 10, -8, 7, 2.2);
    face(c, 9, -14, { gap: 7.5, r: 4.2, mood: 'grumpy', skin: '#ffcf3a', mouthY: 2 });
    for (const s of [0, 1]) line(c, '#4a3040', 1.8, () => {
      c.moveTo(6 + s * 5, -25);
      c.quadraticCurveTo(8 + s * 6, -33, 12 + s * 6, -33);
    });
  },
  goblin(c, t) {
    feet(c, t, 6, '#5a8a34');
    for (const s of [-1, 1]) shape(c, s * 20, -24, 9, '#8fd05a', () => {
      c.moveTo(s * 11, -19);
      c.quadraticCurveTo(s * 20, -33, s * 30, -29 + S(t) * 2);
      c.quadraticCurveTo(s * 26, -18, s * 12, -14);
    });
    shape(c, 0, -8, 12, '#b0683a', () => {
      c.moveTo(-9, -15);
      c.lineTo(-11, -3);
      c.quadraticCurveTo(0, 1, 11, -3);
      c.lineTo(9, -15);
    });
    ball(c, 0, -21, 15.5, 13.5, '#8fd05a', 1.7);
    face(c, 3, -21, { gap: 9, r: 4.4, mood: 'mischief', skin: '#8fd05a', mouthY: 2.6, mouthW: 5 });
    shape(c, -1, -36, 13, '#4fae4a', () => {
      c.moveTo(-15, -27);
      c.bezierCurveTo(-12, -42, -2, -44, 4, -50);
      c.bezierCurveTo(7, -40, 14, -36, 15, -27);
      c.quadraticCurveTo(0, -33, -15, -27);
    });
    line(c, '#b8f090', 1.5, () => {
      c.moveTo(0, -31);
      c.quadraticCurveTo(0, -40, 3, -46);
    });
  },
  shadow(c, t) {
    const col = '#7767b8';
    shape(c, -18, -20, 18, shade(col, -0.1), () => {
      c.moveTo(-6, -4);
      c.bezierCurveTo(-32, 0, -34, -24, -24, -36 + S(t) * 3);
      c.bezierCurveTo(-14, -42, -10, -28, -18, -28);
      c.bezierCurveTo(-20, -18, -10, -14, -5, -14);
    });
    feet(c, t, 6, shade(col, -0.25), 5.5);
    ball(c, -1, -11, 10, 10, col, 1.6);
    for (const s of [-1, 1]) shape(c, 3 + s * 8, -34, 7, col, () => {
      c.moveTo(3 + s * 4, -31);
      c.lineTo(3 + s * 11, -42);
      c.lineTo(3 + s * 13, -28);
    });
    ball(c, 3, -24, 14, 12.5, col, 1.7);
    flat(c, '#b9aef0', () => c.ellipse(8, -19, 8, 5.6, 0, 0, TAU));
    flat(c, '#463a78', () => {
      c.ellipse(5, -26, 13, 5.6, 0.05, 0, TAU);
    });
    face(c, 6, -26, { gap: 9, r: 4, mood: 'mischief', skin: '#463a78', mouthY: 4.4, iris: '#e8a020', ink: '#2a2050' });
  },
  gummy(c, t) {
    const col = '#ff5e7e';
    c.globalAlpha = 0.95;
    feet(c, t, 8, col, 7, 5);
    for (const s of [-1, 1]) {
      ball(c, s * 10, -37, 5.6, 5.6, col, 1.5);
      ball(c, s * 14, -15 + S(t, 1, s * 0.25) * 2, 5, 6.4, col, 1.5);
    }
    ball(c, 0, -13, 13.5, 12.5, col, 1.6);
    flat(c, 'rgba(255,255,255,.25)', () => c.ellipse(1, -11, 8, 7, 0, 0, TAU));
    ball(c, 0, -28, 14.5, 12.5, col, 1.6);
    c.globalAlpha = 1;
    face(c, 2, -28, { gap: 8.5, r: 4.2, mood: 'grumpy', skin: col, mouthY: 3, ink: '#7a1c3a' });
    shine(c, -7, -35, 4, 2.4, 0.85);
    shine(c, -6, -17, 2.4, 3.4, 0.6);
  },
  jellybean(c, t) {
    const cols = ['#59c7f0'];
    c.rotate(S(t) * 0.2);
    feet(c, t, 7, '#2f8ab8', 5, 3.4);
    shape(c, 0, -16, 19, cols[0], () => {
      c.moveTo(-16, -20);
      c.bezierCurveTo(-18, -36, 2, -37, 6, -27);
      c.bezierCurveTo(9, -22, 22, -24, 19, -10);
      c.bezierCurveTo(16, 2, -14, 2, -16, -20);
    }, 1.9);
    shine(c, -8, -27, 5, 3, 0.85);
    face(c, 3, -15, { gap: 8.5, r: 4.4, mood: 'silly', mouthY: 2, ink: '#1a4a70' });
  },
  cupcake(c, t) {
    c.rotate(S(t) * 0.04);
    feet(c, t, 8, '#b06a3a', 6, 4);
    shape(c, 0, -11, 18, '#ffb85a', () => {
      c.moveTo(-18, -22);
      c.lineTo(-13, -2);
      c.quadraticCurveTo(0, 1, 13, -2);
      c.lineTo(18, -22);
    }, 1.8);
    line(c, shade('#ffb85a', -0.25), 1.6, () => {
      for (const x of [-9, 0, 9]) {
        c.moveTo(x * 1.2, -20);
        c.lineTo(x, -2);
      }
    });
    for (const [x, y, rx, ry] of [[0, -23, 22, 8], [0, -32, 16, 7.5], [1, -40, 9.5, 6]]) ball(c, x, y, rx, ry, '#f7a6cf', 1.7);
    for (const [x, y, col, r] of [[-14, -24, '#5ac8ff', 0.4], [12, -26, '#ffe04a', -0.5], [-6, -35, '#7cf06a', 0.9], [8, -35, '#ff5a7a', 0.2], [-1, -24, '#ffffff', -0.8]] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      flat(c, col, () => c.roundRect(-3, -1.1, 6, 2.2, 1.1));
      c.restore();
    }
    ball(c, 2, -47, 4.6, 4.6, '#f0485e', 1.4);
    shine(c, 0.6, -48.6, 1.4, 1, 0.9);
    face(c, 3, -13, { gap: 9, r: 4.2, mood: 'grumpy', skin: '#ffb85a', mouthY: 1.6 });
  },
  lolly(c, t) {
    line(c, '#e8e0f0', 4.4, () => {
      c.moveTo(0, -12);
      c.lineTo(S(t) * 2, 0);
    });
    c.save();
    c.translate(0, -27);
    c.save();
    c.rotate(t * TAU);
    ball(c, 0, 0, 18.5, 18.5, '#ff8a3d', 1.9);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate((i / 3) * TAU);
      flat(c, '#fff0d0', () => {
        c.moveTo(0, 0);
        c.quadraticCurveTo(6, -13, 17, -6);
        c.quadraticCurveTo(17.5, 0, 16, 5);
        c.quadraticCurveTo(9, -5, 0, 0);
      });
      c.restore();
    }
    c.restore();
    shine(c, -8, -10, 5, 3, 0.7);
    face(c, 2, 0, { gap: 10, r: 4.6, mood: 'silly', mouthY: 2.6 });
    c.restore();
  },
  choco(c, t) {
    slimeBody(c, '#8a5232', t, 20, 28);
    flat(c, '#fff4e0', () => {
      c.moveTo(-15, -23);
      c.bezierCurveTo(-8, -32, 10, -32, 15, -22);
      c.quadraticCurveTo(10, -17, 7, -22);
      c.quadraticCurveTo(2, -13, -3, -22);
      c.quadraticCurveTo(-9, -16, -15, -23);
    });
    face(c, 4, -11, { gap: 10, r: 4.4, mood: 'ooh', mouthY: 0.4, ink: '#3a1c10' });
  },
  peppermint(c, t) {
    c.save();
    c.translate(0, -19);
    c.rotate(t * TAU);
    ball(c, 0, 0, 19, 19, '#ffffff', 2);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i / 6) * TAU);
      flat(c, '#f04a5a', () => {
        c.moveTo(0, 0);
        c.quadraticCurveTo(4, -11, 1, -18.2);
        c.arc(0, 0, 18.2, -1.52, -1.0);
        c.quadraticCurveTo(9, -8, 0, 0);
      });
      c.restore();
    }
    c.restore();
    shine(c, -8, -29, 5, 3, 0.8);
    flat(c, '#ffffff', () => c.ellipse(2, -18, 12, 9.5, 0, 0, TAU));
    face(c, 2, -20, { gap: 9, r: 4.2, mood: 'mischief', mouthY: 2 });
  },
  fish(c, t) {
    c.translate(0, -6 + S(t) * 2);
    const col = '#ff8e4a';
    shape(c, -22, -14, 10, shade(col, 0.1), () => {
      c.moveTo(-14, -14);
      c.quadraticCurveTo(-24, -28 + S(t, 2) * 3, -31, -25 + S(t, 2) * 3);
      c.quadraticCurveTo(-26, -14, -31, -3 - S(t, 2) * 3);
      c.quadraticCurveTo(-24, -2, -14, -14);
    });
    shape(c, 0, -30, 8, '#ffd23f', () => {
      c.moveTo(-9, -25);
      c.quadraticCurveTo(-4, -39, 8, -34);
      c.lineTo(10, -24);
    });
    ball(c, 1, -14, 18.5, 14, col, 1.8);
    c.save();
    c.beginPath();
    c.ellipse(1, -14, 17.8, 13.3, 0, 0, TAU);
    c.clip();
    for (const x of [-9, 0]) line(c, '#fff6e6', 4, () => {
      c.moveTo(x, -32);
      c.quadraticCurveTo(x + 4, -14, x, 4);
    });
    c.restore();
    shape(c, -1, -9, 6, '#ffd23f', () => c.ellipse(-2, -8, 6, 3.6, 0.5 + S(t, 2) * 0.3, 0, TAU), 1.3);
    face(c, 10, -17, { gap: 7, r: 4, mood: 'grumpy', skin: col, mouthY: 3 });
  },
  jelly(c, t) {
    const col = '#c28bff';
    c.translate(0, -5 + S(t) * 2.5);
    for (let i = 0; i < 5; i++) line(c, i % 2 ? '#ff9ae0' : shade(col, 0.1), 4, () => {
      const x = -12 + i * 6;
      c.moveTo(x, -14);
      c.quadraticCurveTo(x + S(t, 1, i * 0.2) * 5, -5, x - S(t, 1, i * 0.2) * 4, 4);
    });
    shape(c, 0, -24, 20, col, () => {
      c.moveTo(-19 - S(t), -13);
      c.bezierCurveTo(-21, -42, 21, -42, 19 + S(t), -13);
      c.quadraticCurveTo(14, -8, 9.5, -13);
      c.quadraticCurveTo(5, -8, 0, -13);
      c.quadraticCurveTo(-5, -8, -9.5, -13);
      c.quadraticCurveTo(-14, -8, -19 - S(t), -13);
    }, 1.8);
    shine(c, -8, -30, 5, 3, 0.8);
    cheeks(c, 3, -17, 10, 2.8);
    face(c, 3, -22, { gap: 9.5, r: 4.4, mood: 'ooh', mouthY: 1 });
  },
  crab(c, t) {
    const col = '#f0533e';
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) line(c, shade(col, -0.2), 3.2, () => {
        c.moveTo(s * 11, -9);
        c.quadraticCurveTo(s * (19 + i * 2), -14 + i * 4, s * (19 + i * 3), -1 + S(t, 2, i * 0.3) * 2);
      });
      c.save();
      c.translate(s * 20, -21 + S(t, 1, s * 0.25) * 2);
      c.rotate(s * 0.3);
      ball(c, 0, -3, 8, 8.4, col, 1.7);
      flat(c, shade(col, -0.62), () => {
        c.moveTo(0, -3);
        c.lineTo(-3 - S(t) * 1.5, -13);
        c.lineTo(3 + S(t) * 1.5, -13);
      });
      c.restore();
    }
    ball(c, 0, -13, 18, 12, col, 1.8);
    shine(c, -8, -19, 5, 2.4, 0.6);
    for (const s of [-1, 1]) line(c, col, 3.4, () => {
      c.moveTo(s * 5, -22);
      c.lineTo(s * 6, -29);
    });
    face(c, 0, -31, { gap: 10, r: 4.8, mood: 'mischief', skin: col, mouth: false });
    line(c, '#7a1c1c', 1.8, () => c.arc(0, -14, 5, 0.2, 2.94));
  },
  puffer(c, t) {
    const col = '#ffd15c';
    c.translate(0, -3);
    const r = 20 + S(t) * 1.6;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      flat(c, '#e09a2c', () => {
        c.moveTo(Math.cos(a - 0.12) * (r - 1), -19 + Math.sin(a - 0.12) * (r - 1));
        c.lineTo(Math.cos(a) * (r + 6), -19 + Math.sin(a) * (r + 6));
        c.lineTo(Math.cos(a + 0.12) * (r - 1), -19 + Math.sin(a + 0.12) * (r - 1));
      });
    }
    for (const s of [-1, 1]) shape(c, s * 20, -18, 6, '#ff9a4a', () => c.ellipse(s * 21, -18, 6, 4, s * (0.4 + S(t, 2) * 0.4), 0, TAU), 1.4);
    ball(c, 0, -19, r, r, col, 1.9);
    flat(c, '#fff6da', () => c.ellipse(2, -9, r * 0.66, r * 0.4, 0, 0, TAU));
    shine(c, -9, -31, 5, 3, 0.7);
    face(c, 4, -22, { gap: 13, r: 5, mood: 'grumpy', skin: col, mouth: false });
    ball(c, 4, -12, 4, 3, '#ff8a6a', 1.4);
    flat(c, '#7a2c3a', () => c.ellipse(4, -12, 2, 1.2, 0, 0, TAU));
  },
  seahorse(c, t) {
    const col = '#4fd0b8';
    c.translate(0, -2 + S(t) * 2.5);
    line(c, shade(col, -0.4), 9, () => {
      c.moveTo(-2, -16);
      c.bezierCurveTo(-12, -4, 2, 6, 4, -2);
    });
    line(c, col, 6, () => {
      c.moveTo(-2, -16);
      c.bezierCurveTo(-12, -4, 2, 6, 4, -2);
    });
    shape(c, -13, -20, 8, '#ffd23f', () => c.ellipse(-12, -20, 7, 5, 0.4 + S(t, 3) * 0.3, 0, TAU), 1.3);
    ball(c, -2, -20, 10, 13, col, 1.7);
    flat(c, '#e8fff0', () => c.ellipse(2, -18, 5, 8.6, 0, 0, TAU));
    shape(c, 2, -38, 12, col, () => {
      c.moveTo(-9, -32);
      c.bezierCurveTo(-14, -50, 8, -52, 10, -41);
      c.lineTo(21, -38);
      c.quadraticCurveTo(24, -34, 20, -32);
      c.lineTo(8, -31);
      c.quadraticCurveTo(0, -26, -9, -32);
    }, 1.7);
    for (const [x, y] of [[-12, -40], [-8, -48], [0, -51]]) ball(c, x, y, 3.2, 3.2, '#ffd23f', 1.1);
    face(c, 3, -40, { gap: 7, r: 3.8, mood: 'mischief', skin: col, mouth: false });
  },
  shrimp(c, t) {
    const col = '#ff9da8';
    c.translate(0, -6 + S(t) * 2);
    for (let i = 4; i >= 0; i--) {
      const a = 2.6 - i * 0.62;
      ball(c, -2 + Math.cos(a) * 14 * -1 - i * 1.2, -10 - Math.sin(a) * 11, 9 - i * 1.1, 9 - i * 1.1, i % 2 ? shade(col, 0.2) : col, 1.5);
    }
    line(c, '#e0607a', 1.8, () => {
      c.moveTo(15, -24);
      c.quadraticCurveTo(22, -36, 6 + S(t) * 3, -40);
      c.moveTo(17, -22);
      c.quadraticCurveTo(28, -30, 20 + S(t) * 3, -38);
    });
    ball(c, 8, -17, 11, 10, col, 1.7);
    face(c, 11, -18, { gap: 7.5, r: 4.2, mood: 'silly', mouthY: 1.6 });
  },
  spaceblob(c, t) {
    for (const s of [-1, 1]) {
      line(c, '#3fae88', 2.6, () => {
        c.moveTo(s * 8, -24);
        c.quadraticCurveTo(s * 11, -36, s * 14 + S(t) * 2, -38);
      });
      ball(c, s * 14 + S(t) * 2, -39, 3.8, 3.8, '#ff8ae2', 1.2);
    }
    slimeBody(c, '#7cf0c0', t, 20, 27);
    face(c, 1, -16, { gap: 18, r: 4.2, mood: 'silly', mouth: false, ink: '#1f6a58' });
    face(c, 3, -19, { gap: 0, r: 4.6, mood: 'happy', mouth: false, ink: '#1f6a58' });
    flat(c, '#7cf0c0', () => c.rect(0, 0, 0, 0));
    flat(c, '#1f6a58', () => c.arc(3, -9, 4, 0, Math.PI));
    flat(c, '#ff8aa8', () => c.ellipse(3, -6.6, 2, 1.4, 0, 0, TAU));
  },
  sprout(c, t) {
    const col = '#8be04e';
    feet(c, t, 7, '#4fa03a', 6, 4);
    shape(c, 0, -14, 16, col, () => {
      c.moveTo(-14, -4);
      c.bezierCurveTo(-18, -22, -10, -30, 0, -30);
      c.bezierCurveTo(10, -30, 18, -22, 14, -4);
      c.quadraticCurveTo(0, 1, -14, -4);
    }, 1.7);
    for (const s of [-1, 1]) shape(c, s * 10, -38, 10, '#c86af0', () => {
      c.moveTo(0, -28);
      c.quadraticCurveTo(s * 4, -46 + S(t) * 2, s * 20, -42 + S(t, 1, 0.2) * 2);
      c.quadraticCurveTo(s * 17, -28, 0, -28);
    });
    ball(c, 0, -31, 4.6, 4.6, '#ffe04a', 1.3);
    face(c, 3, -17, { gap: 10, r: 4.8, mood: 'mischief', skin: col, mouthY: 2 });
  },
  ufo(c, t) {
    c.translate(0, -9 + S(t) * 3);
    c.rotate(S(t, 1, 0.25) * 0.1);
    flat(c, 'rgba(190,255,200,.4)', () => {
      c.moveTo(-9, -6);
      c.lineTo(-15, 9);
      c.lineTo(15, 9);
      c.lineTo(9, -6);
    });
    c.beginPath();
    c.arc(0, -17, 12.5, Math.PI, 0);
    c.closePath();
    c.fillStyle = 'rgba(190,240,255,.75)';
    c.fill();
    ball(c, 0, -20, 8.6, 7.6, '#a8f06a', 1.4);
    face(c, 1, -21, { gap: 6, r: 3.4, mood: 'silly', mouthY: 0.4 });
    line(c, '#6a86b0', 1.8, () => c.arc(0, -17, 12.5, Math.PI, 0));
    ball(c, 0, -11, 22, 7, '#a8b8d8', 1.8);
    for (let i = 0; i < 5; i++) flat(c, ['#ff5a7a', '#ffe04a', '#5ac8ff'][(i + Math.floor(t * 6)) % 3], () => c.arc(-14 + i * 7, -10 + Math.abs(i - 2) * -0.8, 2.4, 0, TAU));
    shine(c, -5, -26, 3, 2, 0.9);
  },
  comet(c, t) {
    c.translate(0, -4);
    for (const [w, col, l] of [[15, '#ff5a4a', 34], [11, '#ff9a3d', 28], [6, '#ffe04a', 21]] as const) shape(c, -12, -17, 20, col, () => {
      c.moveTo(0, -17 - w);
      c.quadraticCurveTo(-l * 0.6, -17 - w * 0.9 + S(t, 2) * 3, -l, -20 + S(t, 2, 0.3) * 4);
      c.quadraticCurveTo(-l * 0.6, -14 + S(t, 2, 0.6) * 3, -l * 0.8, -10 + S(t, 2) * 3);
      c.quadraticCurveTo(-l * 0.4, -17 + w, 0, -17 + w);
    }, 0);
    ball(c, 2, -17, 16, 15.5, '#ffb84a', 1.8);
    shine(c, -5, -26, 4.4, 2.6, 0.7);
    for (const [x, y, r] of [[-6, -12, 2.6], [-2, -6, 1.8]]) flat(c, '#e08a2c', () => c.arc(x, y, r, 0, TAU));
    face(c, 6, -18, { gap: 9.5, r: 4.6, mood: 'mischief', skin: '#ffb84a', mouthY: 2.2 });
  },
  moonmouse(c, t) {
    const col = '#c9c4e8';
    line(c, '#ff9ab8', 2.8, () => {
      c.moveTo(-13, -5);
      c.bezierCurveTo(-24, -2, -22, -14 + S(t) * 4, -30, -15 + S(t) * 5);
    });
    feet(c, t, 7, '#ff9ab8', 5, 3);
    for (const s of [-1, 1]) {
      ball(c, 3 + s * 11, -29, 9, 9, col, 1.6);
      flat(c, '#ffb8cc', () => c.arc(3 + s * 11, -28.5, 5.6, 0, TAU));
    }
    ball(c, 0, -14, 16, 14, col, 1.7);
    flat(c, '#ffffff', () => c.ellipse(6, -9, 9, 6.6, 0, 0, TAU));
    face(c, 5, -17, { gap: 9, r: 4.4, mood: 'happy', mouthY: 4.4 });
    flat(c, '#ff6a8a', () => c.ellipse(8, -11, 2.6, 2, 0, 0, TAU));
  },
  rocky(c, t) {
    const col = '#8e7cc0';
    c.rotate(S(t) * 0.04);
    feet(c, t, 9, shade(col, -0.2), 7.5, 5);
    for (const [x, y, h, r, cc] of [[-9, -32, 15, -0.45, '#5ae8ff'], [0, -35, 20, 0.02, '#ff8ae2'], [10, -32, 14, 0.45, '#ffe04a']] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      shape(c, 0, -h / 2, h * 0.6, cc, () => {
        c.moveTo(-5, 4);
        c.lineTo(-5.5, -h * 0.5);
        c.lineTo(0, -h);
        c.lineTo(5.5, -h * 0.5);
        c.lineTo(5, 4);
      }, 1.4);
      c.restore();
    }
    shape(c, 0, -18, 22, col, () => {
      c.moveTo(-20, -6);
      c.lineTo(-22, -22);
      c.lineTo(-12, -35);
      c.lineTo(8, -37);
      c.lineTo(21, -25);
      c.lineTo(21, -8);
      c.lineTo(11, -1);
      c.lineTo(-11, -1);
      c.closePath();
    }, 2);
    flat(c, 'rgba(255,255,255,.2)', () => {
      c.moveTo(-12, -35);
      c.lineTo(8, -37);
      c.lineTo(0, -27);
      c.lineTo(-16, -24);
    });
    line(c, shade(col, -0.35), 1.6, () => {
      c.moveTo(-18, -12);
      c.lineTo(-12, -10);
      c.lineTo(-10, -5);
    });
    face(c, 4, -19, { gap: 11, r: 4.8, mood: 'grumpy', skin: col, mouthY: 3, mouthW: 5 });
  },
};

/** Extra information for drawing a boss. */
export interface BossPose {
  /** Seconds, free running. */
  t: number;
  /** 0..1 winding up for a big move. */
  wind: number;
  /** Doing the move. */
  busy: boolean;
  /** Turning angle for rolling. */
  roll: number;
  angry: boolean;
}

type BossDraw = (c: Ctx, p: BossPose, mood: Mood) => void;

const BOSS: Record<BossId, BossDraw> = {
  giantslime(c, p, mood) {
    const t = p.t * 0.8;
    slimeBody(c, '#6fd65a', t, 23, 32);
    for (const [x, y, r] of [[-13, -8, 2.4], [14, -18, 1.8], [-4, -5, 1.6], [9, -6, 2.2]]) {
      flat(c, 'rgba(255,255,255,.28)', () => c.arc(x + S(t, 1, x) * 0.6, y + S(t, 1, y) * 0.8, r, 0, TAU));
    }
    cheeks(c, 2, -10, 13, 3, '#2f9a3a', 0.4);
    face(c, 2, -18, { gap: 12, r: 5.4, mood, skin: '#6fd65a', ink: '#1f5a2a', mouthW: 6, mouthY: 3.4 });
    crown(c, 0, -30 - S(t) * 1.6, 17);
  },
  mushking(c, p, mood) {
    const t = p.t * 0.9;
    feet(c, t, 8, '#e8c8a0', 6, 4);
    shape(c, 0, -2, 22, '#8a4ac8', () => {
      c.moveTo(-9, -18);
      c.quadraticCurveTo(-22, -8, -21, 0);
      c.quadraticCurveTo(0, 3, 21, 0);
      c.quadraticCurveTo(22, -8, 9, -18);
    });
    line(c, '#fff4f8', 3.2, () => {
      c.moveTo(-20, -1);
      c.quadraticCurveTo(0, 2, 20, -1);
    });
    shape(c, 0, -13, 13, '#fff0d8', () => {
      c.moveTo(-10, -22);
      c.bezierCurveTo(-15, -3, -11, -2, 0, -2);
      c.bezierCurveTo(11, -2, 15, -3, 10, -22);
    });
    face(c, 1, -14, { gap: 8.5, r: 3.8, mood, skin: '#fff0d8', mouth: false });
    for (const s of [-1, 1]) flat(c, '#ffffff', () => {
      c.moveTo(1, -8);
      c.quadraticCurveTo(1 + s * 6, -11, 1 + s * 11, -5 + S(t) * 0.6);
      c.quadraticCurveTo(1 + s * 5, -4, 1, -6.4);
    });
    c.save();
    c.translate(0, -20);
    c.scale(1 + p.wind * 0.08, 1 - p.wind * 0.12 + S(t) * 0.02);
    shape(c, 0, -8, 25, '#f0626a', () => {
      c.moveTo(-25, 0);
      c.bezierCurveTo(-26, -29, 26, -29, 25, 0);
      c.quadraticCurveTo(0, 6, -25, 0);
    }, 1.8);
    for (const [x, y, r] of [[-14, -8, 4.6], [0, -14, 5], [14, -7, 4.2], [-3, -3, 2.6], [8, -15, 2.2]]) flat(c, '#fff8ec', () => c.ellipse(x, y, r, r * 0.8, 0, 0, TAU));
    shine(c, -11, -17, 5, 2, 0.5);
    crown(c, 0, -19, 17);
    c.restore();
  },
  greatacorn(c, p, mood) {
    const spin = p.roll;
    c.save();
    c.translate(0, -20);
    c.rotate(spin);
    c.translate(0, 20);
    if (!spin) feet(c, p.t, 8, '#6a4020', 6, 4);
    shape(c, 0, -16, 21, '#d8954c', () => {
      c.moveTo(-20, -23);
      c.bezierCurveTo(-22, -6, -8, -2, 0, 0);
      c.bezierCurveTo(8, -2, 22, -6, 20, -23);
    }, 1.8);
    line(c, alpha('#9a5a24', 0.5), 1.3, () => {
      c.moveTo(-13, -20);
      c.quadraticCurveTo(-14, -9, -6, -4);
      c.moveTo(14, -20);
      c.quadraticCurveTo(14, -10, 8, -5);
    });
    face(c, 1, -17, { gap: 10, r: 4.8, mood, skin: '#d8954c', mouthW: 6, mouthY: 2 });
    shape(c, 0, -30, 24, '#7a4a2c', () => {
      c.moveTo(-24, -22);
      c.bezierCurveTo(-23, -45, 23, -45, 24, -22);
      c.quadraticCurveTo(0, -15, -24, -22);
    }, 1.8);
    line(c, shade('#7a4a2c', 0.24), 1.5, () => {
      for (let i = -3; i <= 3; i++) {
        c.moveTo(i * 6 - 3, -35 + Math.abs(i) * 1.6);
        c.lineTo(i * 6 + 2, -24);
        c.moveTo(i * 6 + 3, -35 + Math.abs(i) * 1.6);
        c.lineTo(i * 6 - 2, -24);
      }
    });
    line(c, '#5a3420', 4.6, () => {
      c.moveTo(0, -39);
      c.quadraticCurveTo(0, -46, 5, -47);
    });
    c.save();
    c.translate(5, -46);
    c.rotate(0.3 + Math.sin(p.t * 3) * 0.12);
    shape(c, 8, -2, 9, '#63cf5c', () => {
      c.moveTo(0, 0);
      c.bezierCurveTo(4, -9, 14, -8, 18, -1);
      c.bezierCurveTo(13, 5, 5, 5, 0, 0);
    }, 1.2);
    c.restore();
    c.restore();
  },
  queenbee(c, p, mood) {
    const t = p.t;
    c.translate(0, -7 + Math.sin(t * 5) * 1.6);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(-5, -21);
      c.rotate(s * 0.55 - 0.2 + Math.sin(t * 40) * 0.22);
      c.beginPath();
      c.ellipse(0, -11, 7.5, 14, 0, 0, TAU);
      c.fillStyle = 'rgba(230,245,255,.85)';
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = '#8ab4d8';
      c.stroke();
      c.restore();
    }
    ball(c, -6, -10, 18, 12.5, '#ffcf3a', 1.7);
    c.save();
    c.beginPath();
    c.ellipse(-6, -10, 17.4, 12, 0, 0, TAU);
    c.clip();
    for (const x of [-19, -11, -3]) line(c, '#4a3040', 4.4, () => {
      c.moveTo(x, -26);
      c.quadraticCurveTo(x - 3, -10, x, 6);
    });
    c.restore();
    for (let i = 0; i < 9; i++) ball(c, -1 + i * 2.5, -13.5 + Math.abs(i - 4) * -0.8, 3, 3, '#fff6e0', 0.9);
    ball(c, 8, -22, 12.5, 11.5, '#ffdc5a', 1.7);
    cheeks(c, 10, -17, 7, 2.4);
    face(c, 11, -23, { gap: 8, r: 4, mood, skin: '#ffdc5a', mouthY: 2.2 });
    for (const s of [-1, 1]) {
      line(c, '#4a3040', 1.6, () => {
        c.moveTo(9 + s * 6, -32);
        c.quadraticCurveTo(10 + s * 10, -40, 13 + s * 11, -40);
      });
      ball(c, 13 + s * 11, -40, 2, 2, '#ff8ab8', 0.8);
    }
    crown(c, 8, -31, 13);
  },
  gummygoliath(c, p, mood) {
    const col = '#ff5e7e';
    const t = p.t * 0.8;
    c.globalAlpha = 0.96;
    feet(c, t, 10, col, 8, 6);
    for (const s of [-1, 1]) {
      ball(c, s * 12, -42, 6, 6, col, 1.6);
      flat(c, shade(col, 0.3), () => c.arc(s * 12, -42, 3, 0, TAU));
      c.save();
      c.translate(s * 15, -22);
      c.rotate(s * (-0.5 - p.wind * 1.8) + S(t, 1, s * 0.25) * 0.1);
      ball(c, 0, 7, 5.6, 9, col, 1.6);
      c.restore();
    }
    ball(c, 0, -15, 17, 15, col, 1.7);
    flat(c, 'rgba(255,255,255,.28)', () => c.ellipse(0, -13, 10.5, 9.4, 0, 0, TAU));
    ball(c, 0, -32, 16.5, 13.5, col, 1.7);
    c.globalAlpha = 1;
    flat(c, 'rgba(255,255,255,.3)', () => c.ellipse(2, -27, 7, 5, 0, 0, TAU));
    face(c, 1, -33, { gap: 9.5, r: 4.5, mood, skin: col, ink: '#7a1c3a', mouthY: 2.4, mouthW: 5 });
    shine(c, -8, -40, 4.6, 2.6, 0.85);
    shine(c, -9, -20, 2.6, 4, 0.6);
    for (let i = 0; i < 9; i++) flat(c, ['#ffe04a', '#5ac8ff', '#7cf06a'][i % 3], () => c.arc(-12 + ((i * 7.3) % 24), -5 - ((i * 5.1) % 18), 0.9, 0, TAU));
    crown(c, 0, -44, 15);
  },
  captainpinch(c, p, mood) {
    const col = '#f0533e';
    const t = p.t;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) line(c, shade(col, -0.22), 3.4, () => {
        c.moveTo(s * 12, -9);
        c.quadraticCurveTo(s * (21 + i * 2), -15 + i * 4, s * (21 + i * 3), -1 + S(t, 2, i * 0.3) * 1.6);
      });
      c.save();
      c.translate(s * 23, -22 - p.wind * 9 + S(t, 1, s * 0.25) * 1.5);
      c.rotate(s * 0.35);
      const open = 0.15 + (p.wind > 0 ? Math.abs(Math.sin(t * 14)) * 0.35 : Math.abs(S(t)) * 0.15);
      for (const q of [-1, 1]) {
        c.save();
        c.rotate(q * open);
        shape(c, q * 4, -8, 9, col, () => {
          c.moveTo(0, 2);
          c.bezierCurveTo(q * 11, 0, q * 11, -14, q * 2, -17);
          c.quadraticCurveTo(q * 3, -8, 0, 2);
        }, 1.5);
        c.restore();
      }
      c.restore();
    }
    ball(c, 0, -13, 20, 13, col, 1.8);
    flat(c, shade(col, 0.45), () => c.ellipse(1, -7, 13, 6, 0, 0, TAU));
    shine(c, -10, -20, 5, 2.4, 0.6);
    for (const s of [-1, 1]) line(c, col, 4, () => {
      c.moveTo(s * 6, -23);
      c.lineTo(s * 6.5, -29);
    });
    face(c, 0, -31, { gap: 10.5, r: 4.8, mood, skin: col, mouth: false });
    // eye patch and hat
    flat(c, '#3a3452', () => c.ellipse(-6.6, -31, 5.4, 5.8, 0, 0, TAU));
    line(c, '#3a3452', 1.5, () => {
      c.moveTo(-11, -33);
      c.lineTo(12, -37);
    });
    line(c, '#7a1c1c', 1.9, () => c.arc(2, -15, 5.5, 0.15, 2.8));
    shape(c, 0, -41, 17, '#3a3452', () => {
      c.moveTo(-19, -36);
      c.quadraticCurveTo(-11, -53, 0, -50);
      c.quadraticCurveTo(11, -53, 19, -36);
      c.quadraticCurveTo(0, -42, -19, -36);
    });
    flat(c, '#ffffff', () => {
      c.arc(0, -45, 3.2, 0, TAU);
      c.rect(-1.8, -43.6, 3.6, 3);
    });
  },
  grandpuffer(c, p, mood) {
    const col = '#ffd15c';
    c.save();
    c.translate(0, -21);
    c.rotate(p.roll);
    const r = 21 + Math.sin(p.t * 3) * 0.8 + p.wind * 3;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      flat(c, '#e08a2c', () => {
        c.moveTo(Math.cos(a - 0.1) * (r - 1), Math.sin(a - 0.1) * (r - 1));
        c.lineTo(Math.cos(a) * (r + 6 + p.wind * 3), Math.sin(a) * (r + 6 + p.wind * 3));
        c.lineTo(Math.cos(a + 0.1) * (r - 1), Math.sin(a + 0.1) * (r - 1));
      });
    }
    for (const s of [-1, 1]) shape(c, s * 22, 1, 8, '#ff9a4a', () => c.ellipse(s * 24, 1, 7.5, 4.6, s * (0.4 + Math.sin(p.t * 8) * 0.35), 0, TAU), 1.3);
    ball(c, 0, 0, r, r, col, 1.9);
    flat(c, '#fff6da', () => c.ellipse(1, 11, r * 0.68, r * 0.4, 0, 0, TAU));
    for (const [x, y, q] of [[-11, -10, 2.6], [-5, -15, 2], [12, -12, 2.2], [-15, -3, 1.7]]) flat(c, '#e8a83a', () => c.arc(x, y, q, 0, TAU));
    shine(c, -9, -12, 5, 2.8, 0.65);
    face(c, 2, -4, { gap: 14, r: 5.4, mood, skin: col, mouth: false });
    ball(c, 2, 6.4, 5, 3.8, '#ff8a6a', 1.4);
    flat(c, '#7a2c3a', () => c.ellipse(2, 6.4, 2.6, 1.6 + p.wind * 0.8, 0, 0, TAU));
    if (!p.roll) crown(c, 0, -r - 1, 15);
    c.restore();
  },
  cosmicjelly(c, p, mood) {
    const t = p.t * 0.9;
    c.translate(0, -5 + S(t, 0.6) * 2);
    for (let i = 0; i < 7; i++) line(c, ['#ff8ae2', '#8adcff', '#c8a0ff'][i % 3], 3.6, () => {
      const x = -15 + i * 5;
      c.moveTo(x, -14);
      c.bezierCurveTo(x + S(t, 1, i * 0.17) * 6, -8, x - S(t, 1, i * 0.17) * 6, 0, x + S(t, 1, i * 0.17 + 0.2) * 4, 5);
    });
    shape(c, 0, -26, 24, '#7c8bff', () => {
      c.moveTo(-23, -13);
      c.bezierCurveTo(-26, -48, 26, -48, 23, -13);
      for (let i = 0; i < 5; i++) c.quadraticCurveTo(23 - (i + 0.5) * 9.2, -7, 23 - (i + 1) * 9.2, -13);
    }, 1.9);
    c.save();
    c.beginPath();
    c.ellipse(0, -25, 20, 16, 0, 0, TAU);
    c.clip();
    for (let i = 0; i < 10; i++) flat(c, i % 3 ? '#ffffff' : '#fff0a0', () => starPath(c, -17 + ((i * 7.9) % 34), -39 + ((i * 5.7) % 24), 1.1 + 0.7 * Math.abs(Math.sin(p.t * 2 + i)), 0.4, 4));
    c.restore();
    shine(c, -11, -35, 5, 3, 0.7);
    cheeks(c, 2, -17, 12, 3);
    face(c, 2, -23, { gap: 11.5, r: 5, mood, skin: '#7c8bff', mouthW: 5 });
    line(c, 'rgba(255,220,120,.9)', 2, () => c.ellipse(0, -27, 31, 6, -0.18, 0.15, Math.PI - 0.15));
  },
  grumpymoon(c, p, mood) {
    c.save();
    c.translate(0, -22);
    const g = c.createRadialGradient(0, 0, 18, 0, 0, 34);
    g.addColorStop(0, 'rgba(255,245,180,.6)');
    g.addColorStop(1, 'rgba(255,245,180,0)');
    c.fillStyle = g;
    c.fillRect(-35, -35, 70, 70);
    c.rotate(p.roll);
    ball(c, 0, 0, 22, 22, '#f2e6b0', 1.8);
    for (const [x, y, r] of [[-13, -8, 4], [12, 11, 3.6], [-10, 11, 2.8], [14, -9, 2.4], [-2, -16, 2.4]]) {
      flat(c, '#d8c88a', () => c.arc(x, y, r, 0, TAU));
      flat(c, '#c8b87a', () => c.arc(x - 0.5, y - 0.6, r * 0.72, 0, TAU));
    }
    shine(c, -9, -13, 5, 2.8, 0.6);
    cheeks(c, 1, 5, 12, 3.2);
    face(c, 1, -1, { gap: 12, r: 5.4, mood, skin: '#f2e6b0', mouthW: 6, mouthY: 2.4 });
    // night cap
    shape(c, 2, -20, 15, '#6a5af0', () => {
      c.moveTo(-17, -13);
      c.bezierCurveTo(-12, -34, 8, -36, 22, -24);
      c.quadraticCurveTo(28, -18, 27, -9);
      c.quadraticCurveTo(21, -17, 15, -15);
      c.quadraticCurveTo(0, -21, -17, -13);
    });
    line(c, '#fffaf0', 5, () => {
      c.moveTo(-17, -13);
      c.quadraticCurveTo(0, -21, 16, -15);
    });
    ball(c, 27, -7, 4, 4, '#fffaf0', 1);
    puffyStar(c, 5, -25, 3.4, '#ffe04a');
    c.restore();
  },
};

/** Calm, general-purpose drawing for cards and the collection book. */
export function drawCreature(c: Ctx, id: CreatureId, t: number): void {
  c.save();
  if (isBossId(id)) BOSS[id](c, { t: t * 2, wind: 0, busy: false, roll: 0, angry: false }, 'mischief');
  else ENEMY[id](c, t);
  c.restore();
}

export function drawEnemy(c: Ctx, id: EnemyId, t: number): void {
  c.save();
  ENEMY[id](c, t);
  c.restore();
}

export function drawBoss(c: Ctx, id: BossId, p: BossPose): void {
  c.save();
  BOSS[id](c, p, p.wind > 0.5 || p.busy ? 'mischief' : p.angry ? 'grumpy' : 'mischief');
  c.restore();
}
