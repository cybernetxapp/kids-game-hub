import type { AbilityId } from '../data/abilities';
import type { PassiveId } from '../data/passives';
import { alpha, ball, cheeks, crown, face, flat, line, puffyStar, shade, shape, shine, starPath, TAU, type Ctx } from './kit';

/**
 * Small things: acorns, berries, stars, fairies, treats and the ability / item icons. Everything
 * is drawn around (0, 0) at a radius of about 20, and the sprite cache scales it.
 */

export const RAINBOW = ['#ff5a6e', '#ff9a3c', '#ffd93c', '#63d86a', '#4ab4ff', '#a679ff'];
export const BERRIES = ['#f0527a', '#5a7cf0', '#b45af0', '#ff7a3c', '#48c078', '#f0c040'];

export function acorn(c: Ctx, gold = false): void {
  const nut = gold ? '#ffc93c' : '#d08a45';
  const cap = gold ? '#e89a1c' : '#7a4a2c';
  shape(c, 0, 4, 15, nut, () => {
    c.moveTo(-13, -3);
    c.bezierCurveTo(-13, 10, -5, 15, 0, 20);
    c.bezierCurveTo(5, 15, 13, 10, 13, -3);
    c.closePath();
  });
  shine(c, -5, 4, 2.4, 6, 0.55, 0.2);
  shape(c, 0, -6, 16, cap, () => {
    c.moveTo(-16, -2);
    c.bezierCurveTo(-16, -17, 16, -17, 16, -2);
    c.quadraticCurveTo(0, 4, -16, -2);
  });
  line(c, shade(cap, -0.3), 1.2, () => {
    for (let i = -2; i <= 2; i++) {
      c.moveTo(i * 5 - 3, -10);
      c.lineTo(i * 5 + 1, -2);
      c.moveTo(i * 5 + 3, -10);
      c.lineTo(i * 5 - 1, -2);
    }
  });
  line(c, shade(cap, -0.2), 4, () => {
    c.moveTo(0, -13);
    c.quadraticCurveTo(0, -18, 4, -20);
  });
}

export function leaf(c: Ctx, col = '#5fce5a'): void {
  shape(c, 0, 0, 17, col, () => {
    c.moveTo(-19, 0);
    c.bezierCurveTo(-10, -14, 8, -13, 20, 0);
    c.bezierCurveTo(8, 13, -10, 14, -19, 0);
  });
  line(c, shade(col, 0.5), 2, () => {
    c.moveTo(-15, 0);
    c.lineTo(14, 0);
    for (const x of [-7, 0, 7]) {
      c.moveTo(x, 0);
      c.lineTo(x + 5, -5);
      c.moveTo(x, 0);
      c.lineTo(x + 5, 5);
    }
  });
}

export function berry(c: Ctx, col: string): void {
  ball(c, 0, 1, 16, 16, col, 2);
  shine(c, -6, -5, 5, 3.4, 0.75);
  c.save();
  c.translate(0, -13);
  for (const a of [-0.9, 0, 0.9]) {
    c.save();
    c.rotate(a);
    flat(c, '#4fae4a', () => c.ellipse(0, -4, 3.4, 7, 0, 0, TAU));
    c.restore();
  }
  c.restore();
}

export function star(c: Ctx, col = '#ffd84a', smile = false): void {
  puffyStar(c, 0, 0, 18, col);
  shine(c, -5, -6, 4, 2.4, 0.7);
  if (smile) face(c, 0, 0, { gap: 6, r: 3.2, mood: 'happy', mouthY: 1 });
}

export function bubble(c: Ctx, col = '#8fe6ff'): void {
  const g = c.createRadialGradient(-5, -6, 2, 0, 0, 19);
  g.addColorStop(0, 'rgba(255,255,255,.55)');
  g.addColorStop(0.5, alpha(col, 0.22));
  g.addColorStop(0.88, alpha(col, 0.5));
  g.addColorStop(1, 'rgba(255,255,255,.95)');
  c.beginPath();
  c.arc(0, 0, 18, 0, TAU);
  c.fillStyle = g;
  c.fill();
  line(c, alpha(shade(col, -0.15), 0.8), 1.4, () => c.arc(0, 0, 18, 0, TAU));
  line(c, 'rgba(255,170,230,.7)', 2, () => c.arc(0, 0, 14.5, 0.3, 1.5));
  shine(c, -7, -8, 5, 3, 0.95);
  shine(c, 7, 8, 2, 1.5, 0.8);
}

export function mushroom(c: Ctx, col = '#ff6a50', happy = true): void {
  shape(c, 0, 10, 10, '#fff0d8', () => {
    c.moveTo(-8, 2);
    c.bezierCurveTo(-9, 12, -11, 19, 0, 19);
    c.bezierCurveTo(11, 19, 9, 12, 8, 2);
  });
  if (happy) face(c, 0, 8, { gap: 5, r: 2.5, mood: 'happy', mouthY: 0.5 });
  shape(c, 0, -6, 18, col, () => {
    c.moveTo(-19, 2);
    c.bezierCurveTo(-20, -24, 20, -24, 19, 2);
    c.quadraticCurveTo(0, 8, -19, 2);
  });
  for (const [x, y, r] of [[-9, -6, 4], [2, -12, 4.6], [10, -3, 3.4], [-1, -1, 2.4]]) flat(c, '#fff8ec', () => c.ellipse(x, y, r, r * 0.82, 0, 0, TAU));
  shine(c, -8, -13, 4.4, 2.2, 0.5);
}

/** t is 0..1, one wing flap. */
export function fairy(c: Ctx, t: number, squad = false): void {
  const flap = 0.65 + Math.sin(t * TAU) * 0.35;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s * flap, 1);
    c.beginPath();
    c.ellipse(13, -8, 12, 8, -0.6, 0, TAU);
    c.ellipse(10, 5, 8, 5.5, 0.6, 0, TAU);
    c.fillStyle = squad ? 'rgba(255,225,130,.8)' : 'rgba(200,240,255,.85)';
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.stroke();
    c.restore();
  }
  shape(c, 0, 9, 8, squad ? '#ff8ad0' : '#9a7cf0', () => {
    c.moveTo(-4, 2);
    c.lineTo(-8, 15);
    c.quadraticCurveTo(0, 19, 8, 15);
    c.lineTo(4, 2);
  }, 1.2);
  ball(c, 0, -4, 8.5, 8, '#ffe0c8', 1.2);
  flat(c, squad ? '#ffcf4a' : '#ff9ac8', () => {
    c.moveTo(-9, -3);
    c.bezierCurveTo(-11, -18, 11, -18, 9, -3);
    c.quadraticCurveTo(5, -9, 0, -9);
    c.quadraticCurveTo(-6, -9, -9, -3);
  });
  face(c, 0, -3, { gap: 4.4, r: 2.1, mood: 'happy', mouthY: 0.4, mouthW: 1.8 });
  if (squad) crown(c, 0, -12, 9);
}

export function firefly(c: Ctx, t: number): void {
  const flap = 0.55 + Math.sin(t * TAU) * 0.45;
  ball(c, -3, 4, 8, 9.5, '#f2ff6a', 1.2);
  shine(c, -6, 1, 2.6, 2, 0.9);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(0, -3);
    c.rotate(s * (0.4 + flap * 0.5) - 0.3);
    c.beginPath();
    c.ellipse(0, -10, 4, 9, 0, 0, TAU);
    c.fillStyle = 'rgba(230,250,255,.85)';
    c.fill();
    c.restore();
  }
  ball(c, 3, -4, 6.5, 6, '#6a5a9a', 1.2);
  face(c, 4, -4, { gap: 4, r: 2.1, mood: 'happy', mouth: false });
}

export function mine(c: Ctx, hot = 0): void {
  acorn(c, false);
  face(c, 0, 5, { gap: 6, r: 3, mood: hot ? 'ooh' : 'mischief', skin: '#d08a45', mouthY: 0.4, mouthW: 2.4 });
  line(c, '#fff3b0', 2, () => {
    c.moveTo(4, -20);
    c.quadraticCurveTo(8, -24, 12, -22);
  });
  flat(c, '#ff9a3c', () => c.arc(12, -22, 3.4 + hot * 2, 0, TAU));
  flat(c, '#fff3b0', () => c.arc(12, -22, 1.8 + hot, 0, TAU));
}

export function heart(c: Ctx, col = '#ff5a7e'): void {
  shape(c, 0, 0, 18, col, () => {
    c.moveTo(0, 17);
    c.bezierCurveTo(-26, 0, -18, -18, -8, -16);
    c.quadraticCurveTo(-2, -15, 0, -8);
    c.quadraticCurveTo(2, -15, 8, -16);
    c.bezierCurveTo(18, -18, 26, 0, 0, 17);
  }, 2);
  shine(c, -8, -8, 4.4, 3, 0.8);
}

export function magnet(c: Ctx): void {
  c.save();
  c.rotate(0.5);
  for (const [w, col] of [[14, '#8a1e3c'], [10.5, '#f0485e']] as const) line(c, col, w, () => {
    c.moveTo(-10, -14);
    c.lineTo(-10, 2);
    c.arc(0, 2, 10, Math.PI, 0, true);
    c.lineTo(10, -14);
  });
  c.lineCap = 'butt';
  for (const x of [-10, 10]) {
    c.beginPath();
    c.moveTo(x, -20);
    c.lineTo(x, -11);
    c.lineWidth = 10.5;
    c.strokeStyle = '#eef2ff';
    c.stroke();
  }
  shine(c, -11, 4, 2, 5, 0.6, 0.2);
  c.restore();
}

export function bomb(c: Ctx): void {
  for (let i = 5; i >= 0; i--) flat(c, RAINBOW[i], () => c.arc(0, 0, 8 + i * 2.1, 0, TAU));
  ball(c, 0, 0, 10, 10, '#ffffff', 1.4);
  puffyStar(c, 0, 0, 6.5, '#ffd84a');
  line(c, shade('#ff5a6e', -0.4), 1.6, () => c.arc(0, 0, 19, 0, TAU));
  shine(c, -8, -10, 5, 3, 0.8);
}

export function snow(c: Ctx): void {
  ball(c, 0, 0, 18, 18, '#9fe4ff', 1.8);
  line(c, '#ffffff', 3, () => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      c.lineTo(-Math.cos(a) * 12, -Math.sin(a) * 12);
    }
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    flat(c, '#ffffff', () => c.arc(Math.cos(a) * 12, Math.sin(a) * 12, 2.6, 0, TAU));
  }
  shine(c, -8, -9, 5, 3, 0.8);
}

export function coin(c: Ctx): void {
  ball(c, 0, 0, 17, 17, '#ffc933', 2);
  line(c, '#e8961a', 2, () => c.arc(0, 0, 12.5, 0, TAU));
  c.save();
  c.scale(0.52, 0.52);
  c.translate(0, 1);
  acorn(c, true);
  c.restore();
  shine(c, -8, -8, 4, 2.4, 0.85);
}

/** open is 0..1 */
export function chest(c: Ctx, open = 0, royal = false): void {
  const wood = royal ? '#b05af0' : '#c9824a';
  const gold = '#ffd23f';
  if (open > 0) {
    const g = c.createRadialGradient(0, -4, 2, 0, -8, 30);
    g.addColorStop(0, `rgba(255,250,200,${open})`);
    g.addColorStop(1, 'rgba(255,240,150,0)');
    c.fillStyle = g;
    c.fillRect(-32, -42, 64, 50);
  }
  shape(c, 0, 8, 20, wood, () => c.roundRect(-20, -3, 40, 21, 4), 2);
  c.save();
  c.translate(0, -3);
  c.scale(1, 1 - open * 1.55);
  shape(c, 0, -5, 20, shade(wood, 0.1), () => {
    c.moveTo(-21, 1);
    c.bezierCurveTo(-21, -20, 21, -20, 21, 1);
    c.closePath();
  }, 2);
  for (const x of [-13, 13]) line(c, gold, 4, () => {
    c.moveTo(x, -1);
    c.lineTo(x * 0.9, -12);
  });
  c.restore();
  for (const x of [-13, 13]) line(c, gold, 4, () => {
    c.moveTo(x, 0);
    c.lineTo(x, 15);
  });
  line(c, shade(gold, -0.15), 3.5, () => {
    c.moveTo(-20, -2);
    c.lineTo(20, -2);
  });
  ball(c, 0, 2, 5.5, 6.5, gold, 1.6);
  flat(c, '#7a4a1c', () => {
    c.arc(0, 1, 1.7, 0, TAU);
    c.rect(-0.8, 1, 1.6, 4);
  });
}

// ---- Icons ------------------------------------------------------------------------------------

const small = (c: Ctx, x: number, y: number, s: number, rot: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  draw();
  c.restore();
};

function rays(c: Ctx, col: string) {
  for (let i = 0; i < 12; i++) {
    c.save();
    c.rotate((i / 12) * TAU);
    flat(c, alpha(col, i % 2 ? 0.35 : 0.6), () => {
      c.moveTo(-3, -8);
      c.lineTo(-5.5, -31);
      c.lineTo(5.5, -31);
      c.lineTo(3, -8);
    });
    c.restore();
  }
}

function rainbowArc(c: Ctx, x: number, y: number, r: number, w: number) {
  for (let i = 0; i < 6; i++) line(c, RAINBOW[i], w + 0.6, () => c.arc(x, y, r - i * w, Math.PI, 0));
}

function tornado(c: Ctx, col: string, s = 1) {
  c.save();
  c.scale(s, s);
  for (let i = 0; i < 5; i++) {
    const w = 20 - i * 3.6;
    const y = -15 + i * 7.5;
    ball(c, Math.sin(i * 1.3) * 2.5, y, w, 5.4, shade(col, 0.22 - i * 0.07), 1.5);
    line(c, 'rgba(255,255,255,.75)', 1.6, () => c.ellipse(Math.sin(i * 1.3) * 2.5, y, w * 0.7, 3, 0, 0.3, 2.2));
  }
  c.restore();
}

export function abilityIcon(c: Ctx, id: AbilityId, evolved: boolean): void {
  if (evolved) rays(c, '#fff0a0');
  switch (id) {
    case 'acorn':
      if (evolved) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - 0.3;
          small(c, Math.cos(a) * 17, Math.sin(a) * 17, 0.5, a + 1.57, () => acorn(c, true));
        }
        small(c, 0, 0, 0.8, 0.3, () => acorn(c, true));
      } else {
        line(c, 'rgba(255,255,255,.7)', 3, () => {
          c.moveTo(-24, 16);
          c.lineTo(-14, 8);
          c.moveTo(-20, 24);
          c.lineTo(-8, 14);
        });
        small(c, 4, -2, 1.05, 0.7, () => acorn(c));
      }
      break;
    case 'leaf':
      if (evolved) {
        tornado(c, '#4fe3b0', 1.15);
        small(c, -19, -6, 0.45, 0.6, () => leaf(c));
        small(c, 19, 4, 0.45, -0.7, () => leaf(c, '#b8e85a'));
      } else
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU - 0.5;
          small(c, Math.cos(a) * 13, Math.sin(a) * 13, 0.72, a + 1.8, () => leaf(c, i === 1 ? '#9fdc4a' : '#5fce5a'));
        }
      break;
    case 'rainbow':
      rainbowArc(c, 0, evolved ? 8 : 10, 25, evolved ? 3.2 : 3);
      if (evolved) {
        c.save();
        c.scale(1, -1);
        rainbowArc(c, 0, -8, 25, 3.2);
        c.restore();
        small(c, 0, 8, 0.75, 0, () => star(c, '#fff0a0'));
      } else for (const s of [-1, 1]) {
        flat(c, '#ffffff', () => {
          c.arc(s * 17, 12, 7, 0, TAU);
          c.arc(s * 10, 14, 5, 0, TAU);
          c.arc(s * 23, 14, 4.5, 0, TAU);
        });
      }
      break;
    case 'fairy':
      if (evolved) {
        small(c, -16, 6, 0.75, -0.2, () => fairy(c, 0.2, true));
        small(c, 16, 6, 0.75, 0.2, () => fairy(c, 0.2, true));
        small(c, 0, -5, 1, 0, () => fairy(c, 0.25, true));
      } else small(c, 0, 0, 1.25, 0.08, () => fairy(c, 0.2));
      break;
    case 'bubble':
      if (evolved) {
        small(c, 0, 0, 1.45, 0, () => bubble(c));
        small(c, 0, 0, 1.05, 0, () => bubble(c, '#c8a0ff'));
        small(c, 0, 0, 0.55, 0, () => star(c, '#fff0a0'));
      } else {
        small(c, 0, 0, 1.3, 0, () => bubble(c));
        small(c, 1, 2, 0.6, 0, () => heart(c));
      }
      break;
    case 'star':
      if (evolved) {
        small(c, -16, 10, 0.55, 0.3, () => star(c, '#8adcff'));
        small(c, 17, 11, 0.5, -0.3, () => star(c, '#ff9ad8'));
        small(c, 0, -3, 1.1, 0.1, () => star(c, '#ffe04a', true));
      } else {
        for (let i = 0; i < 3; i++) line(c, ['#ff9ad8', '#8adcff', '#fff0a0'][i], 3, () => {
          c.moveTo(16 + i * 4, -24 + i * 7);
          c.lineTo(5 + i * 3, -9 + i * 6);
        });
        small(c, -5, 6, 1, -0.3, () => star(c));
      }
      break;
    case 'berry':
      if (evolved) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - 1.57;
        small(c, Math.cos(a) * 15, Math.sin(a) * 15, 0.62, 0, () => berry(c, BERRIES[i]));
      }
      else {
        line(c, 'rgba(255,255,255,.8)', 2.4, () => {
          c.moveTo(-25, 16);
          c.quadraticCurveTo(-18, -12, -8, 14);
          c.quadraticCurveTo(-2, -6, 4, 0);
        });
        small(c, 8, -2, 1, 0.2, () => berry(c, '#f0527a'));
      }
      break;
    case 'firefly':
      if (evolved) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        small(c, Math.cos(a) * 17, Math.sin(a) * 17, 0.72, 0, () => firefly(c, 0.2));
      }
      else {
        const g = c.createRadialGradient(0, 2, 2, 0, 2, 27);
        g.addColorStop(0, 'rgba(255,255,170,.95)');
        g.addColorStop(1, 'rgba(230,255,90,0)');
        flat(c, '#4a3f7a', () => c.arc(0, 0, 25, 0, TAU));
        c.fillStyle = g;
        c.fillRect(-27, -27, 54, 54);
      }
      small(c, 0, 1, evolved ? 1 : 1.25, 0, () => firefly(c, 0.2));
      break;
    case 'mushroom':
      if (evolved) {
        small(c, -16, 9, 0.6, -0.3, () => mushroom(c, '#b45af0'));
        small(c, 16, 9, 0.6, 0.3, () => mushroom(c, '#4ab4ff'));
      } else line(c, '#ffffff', 2.4, () => {
        c.moveTo(-18, 24);
        c.quadraticCurveTo(0, 19, 18, 24);
        c.moveTo(-11, 28);
        c.quadraticCurveTo(0, 25, 11, 28);
      });
      small(c, 0, -2, evolved ? 1.15 : 1.1, 0.06, () => mushroom(c));
      break;
    case 'mine':
      if (evolved) {
        flat(c, '#ff7a3c', () => starPath(c, 0, 0, 28, 0.62, 9));
        flat(c, '#ffd84a', () => starPath(c, 0, 0, 21, 0.62, 9, 0.3));
      }
      small(c, 0, 2, evolved ? 1.05 : 1.15, evolved ? 0 : 0.12, () => mine(c, evolved ? 1 : 0));
      break;
  }
}

export function passiveIcon(c: Ctx, id: PassiveId): void {
  switch (id) {
    case 'power':
      for (const [x, y, r, col] of [[-10, 4, -0.5, '#ff9a4a'], [10, 4, 0.5, '#ff6a4a'], [0, -6, 0, '#ffc04a']] as const)
        small(c, x, y, 1, r, () => {
          shape(c, 0, 0, 14, col, () => {
            c.moveTo(0, -18);
            c.bezierCurveTo(14, -4, 10, 16, 0, 16);
            c.bezierCurveTo(-10, 16, -14, -4, 0, -18);
          });
          shine(c, -3, 0, 2, 6, 0.6, 0.1);
        });
      break;
    case 'wind':
      for (const [y, w, col] of [[-12, 18, '#bff5e4'], [0, 24, '#7fe0c8'], [12, 14, '#bff5e4']] as const)
        for (const [lw, cc] of [[8.5, shade('#4fb8a0', -0.3)], [5.5, col]] as const) line(c, cc, lw, () => {
          c.moveTo(-24, y);
          c.lineTo(w - 12, y);
          c.arc(w - 12, y - 6, 6, Math.PI / 2, -Math.PI * 0.75, true);
        });
      break;
    case 'clover':
      line(c, '#3f9a44', 4, () => {
        c.moveTo(0, 4);
        c.quadraticCurveTo(2, 16, 8, 24);
      });
      for (let i = 0; i < 4; i++) small(c, 0, -2, 0.72, (i / 4) * TAU + 0.78, () => {
        c.translate(0, -16);
        heart(c, '#5ccb5f');
      });
      break;
    case 'crown':
      crown(c, 0, 14, 42, '#ffb3e6');
      small(c, 0, -20, 0.3, 0, () => star(c, '#fff0a0'));
      break;
    case 'pearl':
      for (const s of [1, -1]) {
        c.save();
        c.scale(1, s);
        shape(c, 0, 12, 24, s > 0 ? '#ff9ac0' : '#ffb4d0', () => {
          c.moveTo(-24, 4);
          c.bezierCurveTo(-24, 26, 24, 26, 24, 4);
          c.quadraticCurveTo(0, 12, -24, 4);
        });
        line(c, 'rgba(255,255,255,.6)', 1.8, () => {
          for (const x of [-12, 0, 12]) {
            c.moveTo(x * 0.8, 10);
            c.lineTo(x * 1.1, 18);
          }
        });
        c.restore();
      }
      ball(c, 0, 0, 10.5, 10.5, '#d8ecff', 1.6);
      shine(c, -3.5, -4, 3.4, 2.4, 0.95);
      break;
    case 'moon':
      shape(c, 0, 0, 20, '#a99bff', () => {
        c.moveTo(0, -26);
        c.lineTo(14, -10);
        c.lineTo(11, 18);
        c.lineTo(0, 26);
        c.lineTo(-11, 18);
        c.lineTo(-14, -10);
        c.closePath();
      }, 2);
      flat(c, 'rgba(255,255,255,.4)', () => {
        c.moveTo(0, -26);
        c.lineTo(-14, -10);
        c.lineTo(-3, -6);
      });
      flat(c, '#fff3b0', () => {
        c.arc(1, 3, 8.5, 0.9, 5.1);
        c.arc(4, 1.5, 7, 4.9, 0.7, true);
      });
      break;
    case 'basket':
      for (const [x, y, i] of [[-10, -4, 0], [10, -4, 1], [0, -10, 2]]) small(c, x, y, 0.62, 0, () => berry(c, BERRIES[i]));
      shape(c, 0, 10, 22, '#d89a56', () => {
        c.moveTo(-22, 0);
        c.lineTo(-16, 22);
        c.quadraticCurveTo(0, 26, 16, 22);
        c.lineTo(22, 0);
        c.quadraticCurveTo(0, 6, -22, 0);
      }, 2);
      line(c, shade('#d89a56', -0.3), 1.6, () => {
        for (const x of [-12, -4, 4, 12]) {
          c.moveTo(x, 4);
          c.lineTo(x * 0.8, 22);
        }
        c.moveTo(-19, 11);
        c.quadraticCurveTo(0, 16, 19, 11);
      });
      break;
    case 'boots':
      shape(c, 0, -4, 20, '#ffcb3d', () => {
        c.moveTo(-12, -24);
        c.lineTo(5, -24);
        c.lineTo(6, -6);
        c.bezierCurveTo(20, -6, 24, 2, 22, 8);
        c.lineTo(-13, 8);
        c.closePath();
      }, 2);
      line(c, '#ffffff', 3.4, () => {
        c.moveTo(-11, -19);
        c.lineTo(4, -19);
      });
      for (const [w, col] of [[5, '#6a6a8a'], [2.6, '#d8dcf0']] as const) line(c, col, w, () => {
        for (let i = 0; i < 3; i++) {
          c.moveTo(-9, 12 + i * 5);
          c.lineTo(17, 10 + i * 5);
        }
      });
      break;
    case 'glow': {
      const g = c.createRadialGradient(0, 0, 4, 0, 0, 29);
      g.addColorStop(0, 'rgba(240,255,140,.95)');
      g.addColorStop(1, 'rgba(220,255,90,0)');
      c.fillStyle = g;
      c.fillRect(-29, -29, 58, 58);
      shape(c, 0, 2, 18, '#d8f26a', () => {
        c.moveTo(-16, 6);
        c.lineTo(-11, -10);
        c.lineTo(2, -17);
        c.lineTo(15, -7);
        c.lineTo(16, 8);
        c.lineTo(5, 17);
        c.lineTo(-9, 16);
        c.closePath();
      }, 2);
      flat(c, 'rgba(255,255,255,.6)', () => {
        c.moveTo(-11, -10);
        c.lineTo(2, -17);
        c.lineTo(1, -4);
        c.lineTo(-7, -1);
      });
      break;
    }
    case 'golden':
      rays(c, '#ffe88a');
      small(c, 0, 0, 1.15, 0.12, () => acorn(c, true));
      break;
    case 'stardust':
      for (const [x, y, s, col] of [[0, -4, 0.85, '#fff09a'], [-17, 12, 0.42, '#ffb0e0'], [17, 11, 0.5, '#a0e8ff'], [15, -17, 0.34, '#c8ffb0']] as const) small(c, x, y, s, 0.2, () => star(c, col));
      break;
    case 'sap':
      shape(c, 0, 4, 20, '#ff9c40', () => {
        c.moveTo(0, -24);
        c.bezierCurveTo(6, -8, 19, 0, 19, 9);
        c.bezierCurveTo(19, 28, -19, 28, -19, 9);
        c.bezierCurveTo(-19, 0, -6, -8, 0, -24);
      }, 2);
      flat(c, '#ffe08a', () => starPath(c, 0, 9, 11, 0.55, 8));
      shine(c, -8, 2, 3, 6, 0.7, 0.3);
      break;
  }
}

/** Snack card (heal) and coins card. */
export function snackIcon(c: Ctx): void {
  small(c, 0, 0, 1.2, 0, () => {
    heart(c);
    cheeks(c, 0, 3, 8, 2.6, '#ffffff', 0.4);
    face(c, 0, -1, { gap: 8, r: 3.2, mood: 'happy', mouthY: 0.6 });
  });
}
export function coinsIcon(c: Ctx): void {
  small(c, -10, 8, 0.8, 0, () => coin(c));
  small(c, 11, 7, 0.8, 0, () => coin(c));
  small(c, 0, -8, 0.9, 0, () => coin(c));
}
