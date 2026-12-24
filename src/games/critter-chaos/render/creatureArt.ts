import { isBossId, type BossId, type CreatureId, type EnemyId } from '../data/creatures';
import { alpha, at, blush, clipTo, crown2, E, eye, eyes, feet2, fill, form, mouth, P, S, shade, shine, sparkle, stroke, TAU, tube, type Ctx } from './ink';
import { POSES, shrimp, TRICKSTERS, type Trickster } from './trickArt';

/**
 * Every creature, drawn facing right with its feet at (0, 0) and a body radius of about 20.
 * `t` runs 0..1 and loops, so a handful of frames can be cached for the crowd. Bosses are drawn
 * fresh every frame with extra details. The ones with a trick live in trickArt.ts.
 */

type Draw = (c: Ctx, t: number) => void;

const ENEMY: Record<Exclude<EnemyId, Trickster>, Draw> = {
  slime(c, t) {
    const k = S(t) * 1.5,
      g = '#62cf4e';
    fill(c, P(`M${-24 - k} -1Q-12 4 0 3.4T${24 + k} -1Q14 -5 0 -5T${-24 - k} -1Z`), alpha('#4fb83e', 0.55));
    const p = P(
      `M${-21 - k} -3C${-22 - k} -19 -14 ${-27 - k} -6 ${-29 - k}C-1 ${-30 - k} 0 ${-35 - k} 6 ${-37 - k}C8 ${-33 - k} 5 ${-30 - k} 9 ${-28 - k}C18 ${-24 - k} ${22 + k} -15 ${21 + k} -3Q19 2 14 0Q10 -2 6 1Q1 4 -4 1Q-9 -2 -13 1Q-19 3 ${-21 - k} -3Z`,
    );
    form(c, p, g, { y0: -36, s: 3.6 });
    clipTo(c, p, () => {
      const r = c.createRadialGradient(6, -4, 2, 4, -8, 22);
      r.addColorStop(0, 'rgba(225,255,150,.75)');
      r.addColorStop(1, 'rgba(225,255,150,0)');
      c.fillStyle = r;
      c.fillRect(-26, -36, 52, 40);
    });
    for (const [x, y, r] of [
      [-13, -8, 2.3],
      [15, -18, 1.7],
      [-9, -4.5, 1.2],
      [12, -5, 1.5],
    ]) {
      fill(c, E(x, y + S(t, 1, x * 0.1), r), 'rgba(255,255,255,.35)');
      shine(c, x - r * 0.3, y - r * 0.3 + S(t, 1, x * 0.1), r * 0.35, r * 0.3, 0.9);
    }
    shine(c, -11, -22 - k, 5.2, 3, 0.85);
    shine(c, -16, -15.5, 1.7, 2.4, 0.7, 0.3);
    blush(c, 4, -9, 11.5, 3, '#1f9a4a', 0.35);
    eyes(c, 4, -15.5, { gap: 10.5, r: 5, look: 'silly', iris: '#2e8a3e', ink: '#1c5328' });
    mouth(c, 4, -8.6, 4.2, 'tongue', '#1c5328');
  },
  goblin(c, t) {
    const g = '#8ccc52';
    feet2(c, t, 6, '#5d8f37');
    for (const s of [-1, 1])
      at(c, s * 11, -20, s * S(t) * 0.1, () => {
        form(c, P(`M0 4C${s * 8} -8 ${s * 17} -11 ${s * 21} -8C${s * 18} 2 ${s * 9} 6 0 4Z`), g, { y0: -12, y1: 6, s: 2 });
        fill(c, P(`M${s * 3} 2C${s * 9} -5 ${s * 14} -7 ${s * 17.5} -6.4C${s * 14} 0 ${s * 8} 3 ${s * 3} 2Z`), '#f5a58e');
      });
    for (const [x, r] of [
      [-7, 0.3],
      [7, -0.3],
      [0, 0],
    ])
      at(c, x, -13, r, () => form(c, P('M-5 0C-7 8 -2 11 0 12C2 11 7 8 5 0Z'), x ? '#c9813e' : '#de9a4c', { y0: 0, y1: 12, s: 1.6, line: 1.1 }));
    form(c, E(0, -20.5, 15.5, 13), g, { y0: -34, y1: -8, s: 3 });
    eyes(c, 3, -21, { gap: 9.5, r: 4.7, look: 'cheeky', skin: g, iris: '#c77a14', ink: '#274a22' });
    fill(c, E(4.5, -15.6, 2.2, 1.6), '#6da53c');
    mouth(c, 3, -12.8, 5, 'teeth', '#274a22');
    form(c, P('M-17 -25C-14 -41 -4 -42 1 -50C4 -53 8 -51 7 -47C7 -41 15 -38 17 -25Q10 -31 5 -27Q0 -32 -5 -27Q-11 -31 -17 -25Z'), '#45a848', { y0: -50, y1: -26, s: 2.6 });
    stroke(c, 'M1 -30Q0 -40 4 -47M0 -35L-7 -32M1 -39L9 -35', '#a9e58a', 1.2);
    tube(c, `M13 -10L${20 + S(t)} -15`, g, 3.4, 1.1);
    at(c, 21 + S(t), -17, 0.5 + S(t) * 0.2, () => {
      form(c, P('M0 3C-6 -3 -4 -10 2 -13C7 -8 6 -1 0 3Z'), '#b7f06a', { y0: -13, y1: 3, s: 1.4, line: 1.1 });
      sparkle(c, 3, -15, 4 + S(t, 2), '#fff6a0');
    });
  },
  beetle(c, t) {
    for (const x of [-12, -1, 10]) tube(c, `M${x} -8Q${x + 1} -5 ${x + S(t, 1, x * 0.03) * 4} -1`, '#33447a', 3, 1);
    at(c, 14, -13, 0, () => {
      for (const s of [0, 1]) {
        stroke(c, `M${s * 4} -7Q${3 + s * 5} -16 ${8 + s * 6} ${-15 + S(t) * 2}`, '#26335f', 1.8);
        fill(c, E(8 + s * 6, -15 + S(t) * 2, 2.1), '#ffd84a');
      }
      form(c, E(0, 0, 10, 9.4), '#3d5190', { y0: -10, y1: 9, s: 2 });
    });
    const p = P('M-24 -5C-25 -34 11 -37 15 -6Q-4 0 -24 -5Z');
    form(c, p, '#4f86e6', { y0: -32, s: 3.6 });
    clipTo(c, p, () => {
      for (const [x, y, r] of [
        [-15, -13, 4.4],
        [6, -18, 3.8],
        [-8, -24, 3],
        [5, -8, 2.6],
        [-19, -22, 2.4],
      ]) {
        fill(c, E(x, y, r), '#2f57ae');
        fill(c, E(x - 0.6, y - 0.7, r * 0.72), '#a5d8ff');
      }
    });
    stroke(c, 'M-2 -29Q-6 -15 -4 -3', '#26458f', 1.6);
    stroke(c, 'M-0.6 -28Q-4.4 -15 -2.6 -4', 'rgba(255,255,255,.35)', 1);
    shine(c, -13, -25.5, 5.4, 2.5);
    eyes(c, 16, -15, { gap: 6.4, r: 4, look: 'grumpy', skin: '#3d5190', iris: '#2f6ab8', ink: '#1c2650' });
    blush(c, 16, -9, 5, 1.8);
    mouth(c, 17, -7.6, 2.2, 'wobble', '#151d40');
  },
  gummy(c, t) {
    const g = '#ff5277',
      lim = { s: 2, line: 1.3, lo: 0.3, rim: '#ffd0a8' };
    for (const s of [-1, 1]) {
      form(c, E(s * 8.5 + S(t) * s * 2, -4 - Math.max(0, S(t, 1, s * 0.25)) * 3, 7, 5.6), g, { ...lim, y0: -10 });
      form(c, E(s * 10, -38, 5.8), g, { ...lim, y0: -44, y1: -32 });
      fill(c, E(s * 10, -37.4, 2.8), '#ff9aa8');
    }
    const b = P('M-10 -24C-17 -20 -17 -2 0 -1.5C17 -2 17 -20 10 -24Z');
    form(c, b, g, { y0: -24, s: 2.8, lo: 0.32, rim: '#ffd0a8' });
    clipTo(c, b, () => {
      const r = c.createRadialGradient(4, -6, 1, 3, -8, 14);
      r.addColorStop(0, 'rgba(255,214,130,.85)');
      r.addColorStop(1, 'rgba(255,190,140,0)');
      c.fillStyle = r;
      c.fillRect(-18, -26, 36, 26);
    });
    stroke(c, E(1, -11.5, 7.6, 6.8), 'rgba(255,255,255,.35)', 1.4);
    for (const s of [-1, 1]) at(c, s * 11.5, -20, s * (-0.55 + S(t, 1, s * 0.25) * 0.2), () => form(c, E(0, 5, 4.8, 7), g, { ...lim, y0: -2, y1: 12 }));
    form(c, P('M-15 -29C-15 -42 15 -42 15 -29C15 -20 8 -17 0 -17C-8 -17 -15 -20 -15 -29Z'), g, { y0: -40, y1: -17, s: 3, lo: 0.32, rim: '#ffd0a8' });
    fill(c, E(4, -23.4, 7.6, 5), 'rgba(255,214,190,.75)');
    eyes(c, 3, -30, { gap: 9, r: 4.6, look: 'grumpy', skin: g, iris: '#a02a5a', ink: '#701838' });
    fill(c, E(4.6, -25.6, 2.3, 1.7), '#8a1c42');
    mouth(c, 4.4, -22.8, 3.2, 'frown', '#701838');
    shine(c, -7.5, -35.5, 4.4, 2.4, 0.9);
    shine(c, -8, -17, 1.8, 3.2, 0.75, 0.3);
    for (const [x, y] of [
      [-3, -5],
      [8, -18],
      [11, -8],
      [-11, -29],
      [11, -33],
    ])
      sparkle(c, x, y, 1.5, 'rgba(255,255,255,.85)');
  },
  choco(c, t) {
    const k = S(t);
    for (const [x, y, col, r] of [
      [-9, -32, '#59c7f0', -0.4],
      [1, -35, '#ff6a9a', 0.2],
      [10, -31, '#8be06a', 0.6],
    ] as const)
      at(c, x, y + k * (x > 0 ? 2 : 1), r, () => form(c, E(0, 0, 5, 6.6), col, { y0: -7, y1: 7, s: 1.6, line: 1.2 }));
    form(c, P(`M${-18 - k} -11C${-19 - k} -27 -11 -32 0 -32C11 -32 ${19 + k} -27 ${18 + k} -11L14 0H-14Z`), '#8a5030', { y0: -32, y1: -4, s: 3.4, rim: '#e8a070' });
    form(c, P('M-16.5 -19C-14 -29 -8 -32.6 0 -32.6C8 -32.6 14 -29 16.5 -19Q15 -14.5 12.6 -19Q10 -23 8 -20Q6 -17 3.6 -20Q1 -23 -2 -20.6Q-4 -18 -6 -20Q-8.4 -23 -10 -18Q-14 -13 -16.5 -19Z'), '#fff0d6', {
      y0: -32,
      y1: -16,
      s: 1.6,
      line: 1.1,
    });
    for (const [x, y, r, col] of [
      [-9, -25, 0.5, '#ff6a9a'],
      [5, -27, -0.5, '#59c7f0'],
      [-2, -25, 1, '#ffc93c'],
      [11, -24, 0.2, '#8be06a'],
    ] as const)
      at(c, x, y, r, () => {
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(-2.4, -0.9, 4.8, 1.8, 0.9);
        c.fill();
      });
    eyes(c, 3, -14, { gap: 10, r: 4.7, look: 'wide', iris: '#7a4020', ink: '#35180c' });
    form(c, P('M-21 -8L-18.6 -5L-16 -8.6L-12.4 -4.6L-8.6 -7L-4.4 -3.6L0 -6L4.4 -3.6L8.6 -7L12.4 -4.6L16 -8.6L18.6 -5L21 -8L16 1Q0 4 -16 1Z'), '#ff9ac4', { y0: -9, y1: 3, s: 1.5 });
    stroke(c, 'M-12.4 -3L-10 1M-4.4 -2.4L-3.6 2M4.4 -2.4L3.6 2M12.4 -3L10 1', '#d8588e', 1.1);
    mouth(c, 3.4, -8.4, 2.2, 'oh', '#35180c');
  },
  crab(c, t) {
    const g = '#f2543c';
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) tube(c, `M${s * 12} ${-10 + i}L${s * (20 + i * 2)} ${-13 + i * 3.4}L${s * (22 + i * 3)} ${-1.5 + S(t, 2, i * 0.3) * 1.6}`, shade(g, -0.12), 2.6, 1);
      tube(c, `M${s * 13} -15Q${s * 24} -13 ${s * 24} ${-19 + S(t, 1, s * 0.25) * 2}`, g, 4, 1.1);
      at(c, s * 24, -20 + S(t, 1, s * 0.25) * 2, s * 0.24, () => {
        const o = 0.1 + Math.abs(S(t, 1, 0.1)) * 0.22,
          k = s < 0 ? 1.1 : 0.95;
        c.scale(s * k, k);
        at(c, 0, 0, -o, () => form(c, P('M1 2C-9 1 -11 -9 -5 -16C-5 -9 -1 -8 1 -5Z'), g, { y0: -16, y1: 2, s: 1.6, line: 1.2 }));
        at(c, 0, 0, o, () => form(c, P('M-3 2C9 4 12 -8 5 -17C5 -9 2 -8 -1 -6Z'), g, { y0: -16, y1: 2, s: 1.8, line: 1.2 }));
      });
      tube(c, `M${s * 5.6} -21V-28`, g, 3, 1);
    }
    form(c, P('M-19 -13C-20 -25 20 -25 19 -13C18 -3 9 -1 0 -1C-9 -1 -18 -3 -19 -13Z'), g, { y0: -24, s: 3.2 });
    fill(c, P('M-15 -8C-9 -4 9 -4 15 -8C13 -3 7 -2 0 -2C-7 -2 -13 -3 -15 -8Z'), '#ffc79a');
    for (const [x, y, r] of [
      [-11, -16, 2],
      [-7, -19.4, 1.3],
      [12, -17, 1.8],
      [8, -20, 1.1],
    ])
      fill(c, E(x, y, r, r * 0.8), '#ffa27a');
    shine(c, -5, -21, 4.6, 1.6, 0.7, -0.15);
    for (const s of [-1, 1]) eye(c, s * 6.2, -31, 5.2, s, 'cheeky', { skin: g, iris: '#2b7f9a', ink: '#5e1414' });
    mouth(c, 1, -13, 5.4, 'grin', '#5e1414');
    blush(c, 1, -12, 10.5, 2.4, '#ffb03c', 0.7);
  },
  shrimp,
  seahorse(c, t) {
    const g = '#3cc9b0',
      y = '#ffc93c';
    c.translate(0, -1 + S(t) * 2.4);
    tube(c, 'M-3 -14C-13 -8 -9 3 0 2C6 1 5 -6 0 -5', g, 5, 1.3);
    at(c, -11, -22, S(t, 3) * 0.14, () => {
      form(c, P('M2 -7C-7 -10 -11 -3 -9 0C-11 4 -6 9 2 6Z'), y, { y0: -8, y1: 7, s: 1.6, line: 1.1 });
      stroke(c, 'M0 -4L-6 -5M0 0H-7M0 3L-5 4.4', '#d8912a', 1);
    });
    form(c, P('M-10 -32C-15 -22 -11 -9 -2 -9C9 -9 11 -20 7 -31Z'), g, { y0: -32, y1: -9, s: 2.6 });
    const b = P('M1 -29C-4 -22 -3 -12 1 -11C8 -12 9 -22 6 -29Z');
    fill(c, b, '#e9fbd8');
    clipTo(c, b, () => stroke(c, 'M-5 -25Q3 -22 11 -25M-5 -20.6Q3 -17.6 11 -20.6M-5 -16Q3 -13 11 -16', '#a8dcb0', 1.2));
    form(c, P('M-9 -31C-6 -34 -12 -37 -9 -41L-13 -44L-7 -45L-8 -51L-2 -48L2 -52L4 -47C9 -45 10 -42 12 -40L21 -38.4C24.6 -38 24.6 -31.6 21 -31.4L11 -31C6 -26 -4 -26 -9 -31Z'), g, {
      y0: -50,
      y1: -28,
      s: 2.2,
    });
    fill(c, E(21.6, -35, 1.3, 2.1), '#166a60');
    blush(c, 4, -32.6, 5, 2, '#ff7fa0', 0.6);
    eyes(c, 3, -39, { gap: 7.4, r: 4.3, look: 'cheeky', skin: g, iris: '#c06a18', ink: '#145048' });
    for (const [x, q] of [
      [27, -40],
      [31, -44],
    ]) {
      fill(c, E(x, q + S(t, 1, x), 1.9), 'rgba(220,250,255,.65)');
      stroke(c, E(x, q + S(t, 1, x), 1.9), '#ffffff', 0.7);
    }
  },
  spaceblob(c, t) {
    const g = '#55dfb0',
      k = S(t) * 1.4,
      i = '#145f52';
    for (const s of [-1, 1]) {
      const x = s * 15 + S(t) * 2,
        y = -37 + S(t, 1, s * 0.2) * 1.5;
      tube(c, `M${s * 8} -21Q${s * 9} -31 ${x} ${y}`, g, 3.4, 1.1);
      form(c, E(x, y - 1, 7), g, { y0: y - 8, y1: y + 6, s: 1.8, line: 1.2 });
      eye(c, x + 0.8, y - 1, 4.5, s, 'wide', { iris: '#c04ac8', ink: i, lx: s * 0.5 });
    }
    form(c, P(`M${-19 - k} -4C${-21 - k} -18 -12 ${-28 - k} 0 ${-28 - k}C12 ${-28 - k} ${21 + k} -18 ${19 + k} -4Q${23 + k} 1 17 1Q12 -2 8 1.4Q3 3.6 -2 0.8Q-7 -1.6 -11 1.4Q-20 3 ${-19 - k} -4Z`), g, {
      y0: -28,
      s: 3.4,
      rim: '#d8a0ff',
    });
    for (const [x, y, r] of [
      [-14, -12, 2.6],
      [-11, -18, 1.6],
      [15.4, -9, 2.2],
      [13, -16, 1.4],
    ]) {
      fill(c, E(x, y, r, r * 0.85), '#ff9ae6');
      shine(c, x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.3);
    }
    eye(c, 2.4, -16, 7, 1, 'wide', { iris: '#c04ac8', ink: i, lx: 0.3 });
    mouth(c, 2.6, -6.6, 4.4, 'grin', i);
    shine(c, -7, -24 - k, 4, 1.8);
  },
  comet(c, t) {
    c.translate(0, -3);
    const fl = (w: number, l: number, col: string, o: number, ln = 0) => {
      const a = S(t, 2, o) * 3,
        b = S(t, 2, o + 0.4) * 3;
      const p = P(
        `M4 ${-18 - w}C-10 ${-21 - w} ${-l * 0.5} ${-22 - w * 0.8} ${-l} ${-29 - w * 0.3 + a}C${-l * 0.74} -24 ${-l * 0.8} -21 ${-l - 3} ${-18 + b}C${-l * 0.74} -16 ${-l * 0.7} -13 ${-l + 4} ${-5 + a}C${-l * 0.4} ${-14 + w * 0.7} -8 ${-17 + w} 4 ${-18 + w}Z`,
      );
      if (ln) form(c, p, col, { y0: -38, y1: 0, s: 2, line: 1.4 });
      else fill(c, p, col);
    };
    fl(15.5, 31, '#ff5d3f', 0, 1);
    fl(11, 24, '#ff9a34', 0.2);
    fl(6.5, 17, '#ffe25a', 0.4);
    form(c, E(5, -18, 15.4, 15), '#ffb23e', { y0: -33, y1: -3, s: 3.4, rim: '#fff0a0' });
    for (const [x, y, r] of [
      [-4, -13, 2.6],
      [1, -6.6, 1.8],
      [-3, -24, 1.6],
    ]) {
      fill(c, E(x, y, r, r * 0.85), '#d97a1e');
      fill(c, E(x + 0.5, y + 0.5, r * 0.6, r * 0.5), '#f09a30');
    }
    for (const [x, y, r, h] of [
      [-3, -31, -0.5, 9],
      [4, -33, -0.1, 12],
      [10, -31.6, 0.35, 8],
    ])
      at(c, x, y + 2, r - 0.3 + S(t, 2, x * 0.1) * 0.1, () =>
        form(c, P(`M-4 1C-4 ${-h * 0.5} 0 ${-h * 0.7} -1 ${-h}C4 ${-h * 0.7} 5 ${-h * 0.4} 4 1Z`), '#ff7a3a', { y0: -h, y1: 1, s: 1.2, line: 1.1 }),
      );
    eyes(c, 9, -19.4, { gap: 9.4, r: 4.8, look: 'cheeky', skin: '#ffb23e', iris: '#c0401c', ink: '#6a2410' });
    mouth(c, 9, -11.4, 4.4, 'grin', '#6a2410');
    shine(c, -3, -27.6, 3.6, 1.8);
    sparkle(c, -26 + S(t) * 2, -34, 3, '#fff3b0');
    sparkle(c, -30, -3 + S(t) * 2, 2.2, '#fff3b0');
  },
  sprout(c, t) {
    const g = '#86d948',
      v = '#b95cf0';
    for (const s of [-1, 1]) {
      tube(c, `M${s * 5} -5Q${s * 9} -1 ${s * 13 + S(t) * s * 2} -1.6`, '#5aa838', 3.4, 1.1);
      at(c, s * 12, -14, s * (0.5 + S(t, 1, s * 0.25) * 0.18), () => {
        form(c, P(`M0 2C${s * 3} -7 ${s * 11} -8 ${s * 14} -5C${s * 12} 2 ${s * 6} 5 0 2Z`), '#5fb83e', { y0: -8, y1: 5, s: 1.5, line: 1.1 });
        stroke(c, `M${s * 2} 1L${s * 10} -4`, '#b4ee7c', 1);
      });
    }
    for (let i = 0; i < 5; i++) {
      const a = -0.5 - ((i + 0.5) / 5) * (Math.PI - 1) + S(t) * 0.04;
      at(c, 0, -28, a + Math.PI / 2, () => form(c, P('M-5 0C-9 -9 -5 -18 0 -19C5 -18 9 -9 5 0Z'), i % 2 ? '#e06af0' : v, { y0: -19, y1: 0, s: 2, line: 1.2 }));
    }
    form(c, P('M-14 -6C-19 -22 -10 -33 0 -33C10 -33 19 -22 14 -6Q0 2 -14 -6Z'), g, { y0: -33, s: 3 });
    for (const [x, y] of [
      [-10, -24],
      [-12, -17],
      [12.4, -20],
    ])
      fill(c, E(x, y, 1.6), '#5fb83e');
    eyes(c, 2, -21, { gap: 9.6, r: 4.8, look: 'sly', skin: g, iris: v, ink: '#2c5220' });
    fill(c, E(2.6, -10.4, 5, 4.6), '#c9f59a');
    mouth(c, 2.6, -11.6, 4, 'oh', '#2c5220');
    sparkle(c, 19, -17 + S(t) * 2, 3.4, '#ffe86a');
    sparkle(c, 24, -24 - S(t), 2, '#ffb0f0');
    shine(c, -5, -29, 3.4, 1.6);
  },
  mushling(c, t) {
    c.rotate(S(t) * 0.09);
    feet2(c, t, 6, '#e8c8a0');
    form(c, P('M-9 -21C-13 -5 -11 -2 0 -2C11 -2 13 -5 9 -21Z'), '#fff0d8', { y0: -21, y1: -2, s: 2.2 });
    eyes(c, 2, -12.6, { gap: 8, r: 4, look: 'cheeky', skin: '#fff0d8', iris: '#b0344e', brow: false });
    blush(c, 2, -7.6, 7.6, 2);
    mouth(c, 2.4, -6.8, 2.6, 'grin');
    const rim = P('M-22 -20Q0 -27 22 -20Q12 -15.4 0 -15.4T-22 -20Z');
    form(c, rim, '#ffd9b8', { y0: -24, y1: -15, s: 1, line: 1.3 });
    clipTo(c, rim, () => {
      for (let i = -6; i <= 6; i++) stroke(c, `M${i * 1.6} -26L${i * 4} -14`, '#d99a78', 0.9);
    });
    const cap = P('M-24 -19C-25 -47 25 -47 24 -19Q12 -22.6 0 -22.6T-24 -19Z');
    form(c, cap, '#ee5563', { y0: -42, y1: -19, s: 3.4, line: 1.6 });
    clipTo(c, cap, () => {
      for (const [x, y, rx, ry, r] of [
        [-15, -26, 4.6, 4.4, 0.3],
        [-3, -34, 5, 3.8, 0],
        [12, -32, 3.8, 3.2, -0.3],
        [19, -24, 3, 3.8, -0.3],
        [4, -26, 2.6, 2, 0],
      ]) {
        fill(c, E(x + 0.5, y + 0.8, rx, ry, r), 'rgba(140,20,60,.32)');
        fill(c, E(x, y, rx, ry, r), '#fff6e6');
      }
    });
    shine(c, -11, -36, 4.4, 1.8, 0.6);
  },
  acornling(c, t) {
    c.rotate(S(t) * 0.12);
    feet2(c, t, 6, '#8a5a34', 5.6, 3.6);
    form(c, P('M-15 -21C-16 -6 -6 -3 0 0C6 -3 16 -6 15 -21Z'), '#dd9a4e', { y0: -22, y1: 0, s: 2.8 });
    eyes(c, 2, -15, { gap: 8.6, r: 4.5, look: 'grumpy', skin: '#dd9a4e', iris: '#7a3f18', ink: '#4a2412' });
    mouth(c, 2.4, -8.6, 3, 'frown', '#4a2412');
    const cap = P('M-20 -20C-19 -42 19 -42 20 -20Q10 -16 0 -16T-20 -20Z');
    form(c, cap, '#87512f', { y0: -37, y1: -16, s: 2.8, line: 1.6 });
    clipTo(c, cap, () => {
      for (let i = -4; i <= 4; i++) stroke(c, `M${i * 6 - 6} -40L${i * 6 + 5} -14M${i * 6 + 6} -40L${i * 6 - 5} -14`, 'rgba(60,28,14,.4)', 1.2);
    });
    shine(c, -9, -31.4, 4.4, 1.7, 0.4);
    tube(c, 'M0 -35Q0 -41 5 -42', '#6a3f22', 2.8, 1.1);
    at(c, 5, -41, 0.2 + S(t) * 0.12, () => {
      form(c, P('M0 0C3 -7 11 -7 14 -1C10 4 4 4 0 0Z'), '#6fcf4e', { y0: -6, y1: 3, s: 1, line: 1 });
      stroke(c, 'M1.4 -0.4L11 -1.4', '#c4f09a', 0.8);
    });
  },
  snail(c, t) {
    const k = S(t) * 2;
    const g = '#ffd79a';
    form(c, P(`M${-24 + k} 0.6Q-19 -8 -2 -8.6Q9 -9 10 -20C11 -30 25 -29 24 -16C24 -4 21 1 14 1Q-4 2 ${-24 + k} 0.6Z`), g, { y0: -27, y1: 1, s: 2.2 });
    stroke(c, 'M-12 -1.4H14', 'rgba(170,100,50,.35)', 1.4);
    const sh = E(-5, -18, 15.6, 15);
    form(c, sh, '#e88fc4', { y0: -33, y1: -3, s: 3.4, line: 1.6 });
    clipTo(c, sh, () => {
      let d = '';
      for (let i = 0; i < 30; i++) {
        const a = i * 0.4 + 0.4;
        const r = 13.6 - i * 0.45;
        d += `${i ? 'L' : 'M'}${(-5 + Math.cos(a) * r).toFixed(1)} ${(-18 + Math.sin(a) * r).toFixed(1)}`;
      }
      stroke(c, d, '#b34f94', 3);
      c.save();
      c.translate(-0.7, -0.8);
      stroke(c, d, '#ffd0ea', 1);
      c.restore();
    });
    shine(c, -11, -27.4, 4, 2, 0.8);
    for (const x of [14, 21]) tube(c, `M${x - 1} -24L${x + 1 + S(t)} -32`, g, 2.4, 0.9);
    eyes(c, 18, -33, { gap: 5.8, r: 4.2, look: 'cheeky', skin: g, iris: '#8a4ab8', ink: '#6a3a24' });
    mouth(c, 19.4, -17.6, 3, 'smile', '#6a3a24');
    blush(c, 19, -19.6, 4.6, 1.7);
  },
  bee(c, t) {
    c.translate(0, -7 + S(t) * 3);
    for (const s of [-1, 1])
      at(c, -3, -23, s * 0.5 + S(t, 4) * 0.35, () => {
        const w = P('M0 1C-8 -5 -8 -20 0 -21C8 -20 8 -5 0 1Z');
        fill(c, w, 'rgba(222,244,255,.88)');
        stroke(c, 'M0 -1V-15M0 -8L-4 -13M0 -8L4 -13', 'rgba(120,170,215,.7)', 0.9);
        stroke(c, w, '#6f9cc8', 1.3);
      });
    form(c, P('M-18 -17L-27 -12L-18 -8Z'), '#5a4658', { y0: -17, y1: -8, s: 1, line: 1.1 });
    const b = E(0, -13, 20, 14.4);
    form(c, b, '#ffc930', { y0: -28, y1: 1, s: 3.2 });
    clipTo(c, b, () => {
      for (const x of [-14, -5]) {
        stroke(c, `M${x} -30Q${x - 3} -13 ${x} 4`, '#4a3040', 5);
        stroke(c, `M${x - 1.6} -27Q${x - 4} -18 ${x - 4} -14`, 'rgba(255,255,255,.22)', 1.2);
      }
    });
    // a fluffy collar
    form(c, P('M1 -26L3 -22.6L0 -20L3 -17L0 -13.6L3 -10L0 -7L2.6 -3.6L1.6 -0.6Q-3 -6 -2.6 -13.4T1 -26Z'), '#fff0b8', { y0: -26, y1: 0, s: 0.8, line: 0.9 });
    shine(c, -8, -22, 5, 1.9, 0.75);
    for (const s of [0, 1]) {
      stroke(c, `M${7 + s * 5} -25Q${8 + s * 6} -33 ${13 + s * 6} -34`, '#4a3040', 1.7);
      fill(c, E(13 + s * 6, -34, 2), '#4a3040');
    }
    eyes(c, 10.4, -14.4, { gap: 7.6, r: 4.5, look: 'grumpy', skin: '#ffc930', iris: '#a0521c', ink: '#4a3040' });
    blush(c, 11, -8.4, 7, 2);
    mouth(c, 11.4, -8, 2.6, 'wobble', '#4a3040');
  },
  shadow(c, t) {
    const g = '#7a68c2';
    form(c, P(`M-4 -4C-16 4 -35 -4 -32 ${-24 + S(t) * 2}C-31 -37 -17 ${-44 + S(t) * 3} -10 -35C-5 -28 -12 -22 -17 -25C-19 -16 -11 -12 -4 -13Z`), shade(g, -0.1), { y0: -42, y1: 0, s: 3 });
    stroke(c, `M-9 -5C-22 -4 -28 -14 -26 ${-25 + S(t)}C-25 -32 -18 -36 -14 -33`, '#a99ae6', 2);
    feet2(c, t, 6, shade(g, -0.25), 5.6);
    form(c, P('M-9 -18C-13 -4 -8 -1.6 -1 -1.6C7 -1.6 11 -5 8 -18Z'), g, { y0: -18, y1: -2, s: 2 });
    fill(c, E(2, -8, 5, 5.4), '#b9aef0');
    for (const s of [-1, 1])
      at(c, 3 + s * 8, -31, s * 0.3, () => {
        form(c, P('M-5 3Q-5 -8 0 -13Q5 -8 5 3Z'), g, { y0: -13, y1: 3, s: 1.3, line: 1.3 });
        fill(c, P('M-2.4 2Q-2.4 -5 0 -8Q2.4 -5 2.4 2Z'), '#4a3d82');
      });
    form(c, E(3, -23.6, 14.4, 12.6), g, { y0: -36, y1: -11, s: 2.8 });
    fill(c, E(8, -18, 8, 5.6), '#c8bef6');
    form(c, P('M-11 -27Q-12 -32 -6 -32Q4 -30 13 -32Q18.6 -31 17 -26Q16 -20.6 9.6 -21Q5 -21.4 3.6 -23.6Q1 -20.6 -4 -21Q-10 -21.4 -11 -27Z'), '#3f3470', { y0: -32, y1: -21, s: 1, line: 0 });
    eyes(c, 5.4, -26, { gap: 9.2, r: 4.2, look: 'cheeky', skin: '#3f3470', iris: '#ffb02c', ink: '#251c4a' });
    fill(c, E(10, -19.6, 2.2, 1.6), '#2a2050');
    mouth(c, 9, -16.8, 3.4, 'fang', '#251c4a');
  },
  jellybean(c, t) {
    const g = '#3fbdf0';
    c.rotate(S(t) * 0.2);
    feet2(c, t, 7, '#2482b8', 5.2, 3.5);
    const p = P('M-17 -20C-19 -37 2 -38 7 -27.6C10 -22 23 -24 20 -10C17 3 -15 3 -17 -20Z');
    form(c, p, g, { y0: -34, y1: 0, s: 3.4, line: 1.7, rim: '#d8c8ff' });
    for (const [x, y, r] of [
      [-11, -12, 1.1],
      [-6, -6, 0.9],
      [14, -16, 1],
      [8, -3.6, 0.9],
      [-13, -24, 0.8],
    ])
      fill(c, E(x, y, r), '#1f88c4');
    shine(c, -8.6, -28, 5, 2.8, 0.9);
    shine(c, -13.6, -20.6, 1.6, 2.6, 0.7, 0.2);
    eyes(c, 3, -15.4, { gap: 8.8, r: 4.6, look: 'silly', iris: '#1c5f96', ink: '#143f64' });
    blush(c, 3, -9.6, 9.6, 2.2);
    mouth(c, 3.4, -8.8, 3.2, 'grin', '#143f64');
  },
  cupcake(c, t) {
    c.rotate(S(t) * 0.04);
    feet2(c, t, 8, '#a85f34', 6.2, 4);
    form(c, P('M-19 -23L-13.4 -2Q0 1.6 13.4 -2L19 -23Z'), '#ffb04c', { y0: -23, y1: 0, s: 2.8, line: 1.6 });
    stroke(c, 'M-12 -22L-9 -4.4M-4 -22L-3.2 -3.4M4 -22L3.2 -3.4M12 -22L9 -4.4', '#d98526', 1.3);
    const g = '#ff9ecb';
    const layer = (y: number, w: number, h: number) =>
      form(
        c,
        P(
          `M${-w} ${y}C${-w} ${y - h * 1.4} ${w} ${y - h * 1.6} ${w} ${y - 1}C${w} ${y + h * 0.7} ${w * 0.66} ${y + h * 0.7} ${w * 0.45} ${y + h * 0.35}Q${w * 0.2} ${y + h} ${-w * 0.1} ${y + h * 0.4}Q${-w * 0.4} ${y + h} ${-w * 0.62} ${y + h * 0.4}Q${-w} ${y + h * 0.5} ${-w} ${y}Z`,
        ),
        g,
        { y0: y - h, y1: y + h * 0.7, s: 2, line: 1.5 },
      );
    layer(-24, 23, 8);
    layer(-32.6, 16, 7.4);
    layer(-40, 9.6, 6);
    for (const [x, y, col, r] of [
      [-15, -26, '#3fb7f0', 0.4],
      [12, -27, '#ffd83a', -0.5],
      [-7, -35, '#66d858', 0.9],
      [8, -36, '#ff4f74', 0.2],
      [-1, -26, '#ffffff', -0.8],
    ] as const)
      at(c, x, y, r, () => stroke(c, 'M-2 0H2', col, 2.1));
    form(c, E(2, -46.6, 4.6), '#f0405c', { y0: -51, y1: -42, s: 1.3, line: 1.3 });
    stroke(c, 'M2 -50Q3 -54 7 -54', '#5c9a3c', 1.5);
    eyes(c, 3, -12.6, { gap: 9.4, r: 4.5, look: 'grumpy', skin: '#ffb04c', iris: '#8a3a5a', ink: '#5a2c14' });
    mouth(c, 3, -6.6, 3, 'frown', '#5a2c14');
  },
  lolly(c, t) {
    tube(c, `M0 -12L${S(t) * 2} -0.6`, '#fff6fa', 3.6, 1.1);
    at(c, 0, -27.6, 0, () => {
      const d = E(0, 0, 18.6);
      at(c, 0, 0, t * TAU, () => {
        fill(c, d, '#fff3da');
        clipTo(c, d, () => {
          for (let i = 0; i < 5; i++) at(c, 0, 0, (i / 5) * TAU, () => fill(c, P('M0 0C3 -8 12 -9 13 -21L27 -12C19 -4 11 -5 0 0Z'), '#ff8430'));
        });
      });
      clipTo(c, d, () => {
        const q = new Path2D();
        q.rect(-40, -40, 80, 80);
        q.addPath(d, { e: -2.8, f: -3.2 });
        c.fillStyle = 'rgba(150,50,20,.38)';
        c.fill(q, 'evenodd');
      });
      stroke(c, d, '#7a3414', 1.7);
      shine(c, -8, -11, 4.8, 2.6, 0.85);
      fill(c, E(2, 2, 12, 9.4), 'rgba(255,246,226,.88)');
      eyes(c, 2, 0, { gap: 9.6, r: 4.6, look: 'silly', iris: '#c24a1c', ink: '#5a2410' });
      mouth(c, 2.4, 6, 3.4, 'tongue', '#5a2410');
    });
    at(c, 0, -8.6, 0, () => {
      for (const s of [-1, 1]) form(c, P(`M0 0L${s * 8} -4Q${s * 9.6} 0 ${s * 8} 4Z`), '#3fb7f0', { y0: -4, y1: 4, s: 0.9, line: 1 });
      form(c, E(0, 0, 2.2), '#3fb7f0', { y0: -2, y1: 2, s: 0.6, line: 1 });
    });
  },
  peppermint(c, t) {
    at(c, 0, -19.4, 0, () => {
      const d = E(0, 0, 19);
      at(c, 0, 0, t * TAU, () => {
        fill(c, d, '#ffffff');
        clipTo(c, d, () => {
          for (let i = 0; i < 6; i++) at(c, 0, 0, (i / 6) * TAU, () => fill(c, P('M0 0C3 -7 10 -9 10 -21L22 -13C15 -4 9 -5 0 0Z'), i % 2 ? '#35c08a' : '#f03f54'));
        });
      });
      clipTo(c, d, () => {
        const q = new Path2D();
        q.rect(-40, -40, 80, 80);
        q.addPath(d, { e: -3, f: -3.4 });
        c.fillStyle = 'rgba(90,40,90,.3)';
        c.fill(q, 'evenodd');
      });
      stroke(c, d, '#7a2440', 1.8);
      shine(c, -8, -11.4, 5, 2.6, 0.9);
      fill(c, E(2, 1, 12.4, 10), 'rgba(255,255,255,.94)');
      eyes(c, 2, -1.4, { gap: 9.2, r: 4.5, look: 'cheeky', skin: '#ffffff', iris: '#c22c4a', ink: '#4a1c38' });
      mouth(c, 2.6, 5.4, 3.8, 'fang', '#4a1c38');
    });
  },
  fish(c, t) {
    c.translate(0, -6 + S(t) * 2);
    const g = '#ff8636';
    const f = S(t, 2) * 3;
    form(c, P(`M-12 -14C-20 -26 -28 ${-30 + f} -34 ${-27 + f}C-30 -20 -27 -17 -30 -13C-27 -10 -30 -6 -34 ${-1 - f}C-27 ${1 - f} -19 -4 -12 -14Z`), '#ffb04a', { y0: -30, y1: 1, s: 2.2, line: 1.4 });
    stroke(c, `M-17 -15L-29 ${-23 + f}M-17 -13L-29 ${-5 - f}`, '#d97a1e', 1.1);
    form(c, P('M-9 -25C-8 -37 4 -40 12 -34Q8 -31 11 -24Z'), '#ffcb3a', { y0: -37, y1: -24, s: 1.5, line: 1.2 });
    stroke(c, 'M-4 -27Q-2 -33 3 -35M2 -27Q4 -31 7 -32.6', '#d99a1e', 1);
    const b = E(1, -14, 18.6, 14);
    form(c, b, g, { y0: -28, y1: 0, s: 3 });
    clipTo(c, b, () => {
      for (const x of [-10, 0]) {
        stroke(c, `M${x} -32Q${x + 4} -14 ${x} 4`, '#b04a14', 5.4);
        stroke(c, `M${x} -32Q${x + 4} -14 ${x} 4`, '#fff6e6', 4);
      }
      fill(c, E(6, -1, 14, 5), 'rgba(255,232,190,.6)');
    });
    at(c, -3, -8, 0.4 + S(t, 2) * 0.3, () => form(c, P('M4 -2C-1 -6 -8 -4 -9 1C-6 4 0 4 4 2Z'), '#ffcb3a', { y0: -5, y1: 4, s: 1, line: 1.1 }));
    eyes(c, 11, -16.6, { gap: 7.2, r: 4.4, look: 'grumpy', skin: g, iris: '#2f7ab0', ink: '#5a2410' });
    mouth(c, 13.4, -9.6, 2.8, 'frown', '#5a2410');
    shine(c, -4, -24.6, 4.4, 1.6, 0.7, -0.2);
  },
  jelly(c, t) {
    const g = '#b77bff';
    c.translate(0, -5 + S(t) * 2.5);
    for (let i = 0; i < 5; i++) {
      const x = -12 + i * 6;
      const w = S(t, 1, i * 0.2);
      tube(c, `M${x} -15C${x + w * 6} -8 ${x - w * 6} -3 ${x + w * 3} 4`, i % 2 ? '#ff8fdc' : '#c9a0ff', 3, 0.9);
    }
    const p = P(`M${-19.6 - S(t)} -14C${-23} -44 23 -44 ${19.6 + S(t)} -14Q14.6 -8 9.8 -13.4Q5 -8 0 -13.4Q-5 -8 -9.8 -13.4Q-14.6 -8 ${-19.6 - S(t)} -14Z`);
    form(c, p, g, { y0: -38, y1: -10, s: 3.4, rim: '#ffd0ff' });
    clipTo(c, p, () => {
      const r = c.createRadialGradient(4, -16, 1, 3, -18, 18);
      r.addColorStop(0, 'rgba(255,200,255,.6)');
      r.addColorStop(1, 'rgba(255,200,255,0)');
      c.fillStyle = r;
      c.fillRect(-24, -40, 48, 34);
    });
    for (const [x, y, r] of [
      [-13, -22, 2],
      [-8, -33, 1.5],
      [12, -31, 2.2],
      [16, -21, 1.5],
    ])
      fill(c, E(x, y, r, r * 0.85), '#e6c8ff');
    shine(c, -8.6, -30, 4.8, 2.6, 0.85);
    eyes(c, 3, -23, { gap: 9.8, r: 4.8, look: 'wide', iris: '#7a3ad0', ink: '#42206e' });
    blush(c, 3, -17.4, 10.6, 2.6);
    mouth(c, 3, -16.6, 3, 'oh', '#42206e');
  },
  puffer(c, t) {
    const g = '#ffca48';
    c.translate(0, -3);
    const r = 20 + S(t) * 1.6;
    spikes2(c, 0, -19, r, 14, 6.4, '#f08e2c');
    for (const s of [-1, 1])
      at(c, s * (r - 1), -18, s * S(t, 2) * 0.4, () => {
        form(c, P(`M0 -4C${s * 5} -9 ${s * 11} -7 ${s * 11} 0C${s * 11} 6 ${s * 5} 7 0 4Z`), '#ff9440', { y0: -8, y1: 6, s: 1.2, line: 1.2 });
        stroke(c, `M${s * 2} 0H${s * 8}M${s * 2} -2L${s * 7} -4`, '#c4601c', 0.9);
      });
    form(c, E(0, -19, r), g, { y0: -39, y1: 1, s: 4, line: 1.7 });
    clipTo(c, E(0, -19, r - 0.6), () => fill(c, E(2, -3, r * 0.8, r * 0.5), '#fff4d2'));
    for (const [x, y, q] of [
      [-12, -28, 2.4],
      [-7, -33, 1.7],
      [12, -31, 2],
      [-15, -20, 1.5],
    ])
      fill(c, E(x, y, q, q * 0.85), '#e89a2c');
    shine(c, -8, -32, 4.6, 2.2, 0.75);
    eyes(c, 4, -22, { gap: 13, r: 5.2, look: 'grumpy', skin: g, iris: '#2b8f8a', ink: '#5a3410' });
    blush(c, 4, -14.6, 13, 2.8);
    form(c, E(4, -11.4, 4.4, 3.4), '#ff8a6a', { y0: -15, y1: -8, s: 1, line: 1.2 });
    fill(c, E(4, -11.4, 2.2, 1.4), '#7a2440');
  },
  ufo(c, t) {
    c.translate(0, -8 + S(t) * 3);
    c.rotate(S(t, 1, 0.25) * 0.1);
    const g = c.createLinearGradient(0, -6, 0, 9);
    g.addColorStop(0, 'rgba(200,255,170,.7)');
    g.addColorStop(1, 'rgba(200,255,170,.1)');
    c.fillStyle = g;
    c.fill(P('M-9 -6L-16 9H16L9 -6Z'));
    const dome = P('M-13 -16C-13 -36 13 -36 13 -16Z');
    fill(c, dome, 'rgba(180,236,255,.55)');
    for (const s of [-1, 1]) {
      stroke(c, `M${s * 3} -26L${s * 5} -30`, '#4f9a34', 1.3);
      fill(c, E(s * 5, -30, 1.5), '#ffe04a');
    }
    form(c, E(0, -19.6, 8.8, 7.8), '#9be85a', { y0: -27, y1: -12, s: 1.6, line: 1.2 });
    eyes(c, 1, -20.6, { gap: 6.2, r: 3.7, look: 'silly', iris: '#2f6a9a', ink: '#1f4a24' });
    mouth(c, 1.4, -15.8, 2.2, 'grin', '#1f4a24');
    stroke(c, dome, '#56789f', 1.5);
    shine(c, -7, -26, 2.2, 4, 0.9, 0.5);
    form(c, P('M-23 -11C-18 -18 18 -18 23 -11C18 -3 -18 -3 -23 -11Z'), '#a3b6dc', { y0: -17, y1: -4, s: 2, line: 1.6 });
    for (let i = 0; i < 5; i++) {
      const on = (i + Math.floor(t * 6)) % 3;
      const x = -15 + i * 7.5;
      const y = -9.6 - Math.abs(i - 2) * 0.9;
      fill(c, E(x, y, 2.7), '#4a5a84');
      fill(c, E(x, y, 2), ['#ff5a7a', '#ffe04a', '#5ad0ff'][on]);
      shine(c, x - 0.7, y - 0.7, 0.6, 0.5, 0.9);
    }
  },
  moonmouse(c, t) {
    const g = '#c5bfea';
    tube(c, `M-12 -5C-24 -2 -22 ${-14 + S(t) * 4} -30 ${-15 + S(t) * 5}`, '#ff9ab8', 2, 0.9);
    feet2(c, t, 7, '#ff9ab8', 5.2, 3.2);
    for (const s of [-1, 1]) {
      form(c, E(3 + s * 11.4, -29, 9.4), g, { y0: -38, y1: -20, s: 1.8, line: 1.4 });
      fill(c, E(3.4 + s * 11.4, -28.4, 5.8), '#ffb4cc');
    }
    form(c, P('M-16 -13C-16 -29 17 -30 18 -14C18 -4 10 -1 1 -1C-9 -1 -16 -4 -16 -13Z'), g, { y0: -27, y1: -1, s: 2.8 });
    fill(c, E(6.6, -8.6, 9.4, 6.4), '#ffffff');
    for (const [x, y, r] of [
      [-11, -17, 2.2],
      [-8, -22, 1.4],
      [-12, -10, 1.3],
    ])
      fill(c, E(x, y, r, r * 0.8), '#a59cd4');
    eyes(c, 5, -17.4, { gap: 9.2, r: 4.6, look: 'wide', iris: '#5f55c8', ink: '#38305e' });
    stroke(c, 'M14 -10L22 -12M14 -8.4L22 -8', 'rgba(70,60,110,.6)', 0.9);
    fill(c, E(8.4, -11.4, 2.7, 2), '#ff5f86');
    shine(c, 7.6, -12, 0.8, 0.5, 0.9);
    mouth(c, 7.4, -8, 2.8, 'grin', '#38305e');
    blush(c, 5.4, -11, 10, 2);
  },
  rocky(c, t) {
    const g = '#8a76c4';
    c.rotate(S(t) * 0.04);
    feet2(c, t, 9, shade(g, -0.2), 7.6, 5);
    for (const [x, y, h, r, cc] of [
      [-10, -32, 16, -0.45, '#4fdcff'],
      [0, -35, 21, 0.02, '#ff7ddc'],
      [11, -32, 15, 0.45, '#ffd83a'],
    ] as const)
      at(c, x, y, r, () => {
        const p = P(`M-5 4L-5.8 ${-h * 0.55}L-0.6 ${-h}L5.8 ${-h * 0.6}L5 4Z`);
        fill(c, p, cc);
        clipTo(c, p, () => {
          fill(c, P(`M-6 ${-h * 0.55}L-0.6 ${-h}L-1 ${-h * 0.45}L-1.6 5H-6Z`), shade(cc, 0.5));
          fill(c, P(`M6 ${-h * 0.6}L2 ${-h * 0.5}L1.8 5H6Z`), shade(cc, -0.28));
        });
        stroke(c, p, shade(cc, -0.6), 1.3);
      });
    const b = P('M-20 -6L-23 -21L-13 -35L8 -38L22 -26L22 -8L12 0H-12Z');
    form(c, b, g, { y0: -38, y1: 0, s: 3.6, line: 1.8 });
    clipTo(c, b, () => {
      fill(c, P('M-13 -35L8 -38L3 -30L-12 -27L-23 -21Z'), 'rgba(255,255,255,.24)');
      fill(c, P('M22 -26L13 -19L14 -4L22 -8Z'), 'rgba(50,30,100,.22)');
      for (const [x, y, r] of [
        [-16, -12, 2.2],
        [-12, -6, 1.4],
        [16, -14, 1.6],
      ])
        fill(c, E(x, y, r, r * 0.8), shade(g, -0.28));
    });
    stroke(c, 'M-21 -17L-15 -18L-13 -22M10 -3L13 -7L18 -8', shade(g, -0.45), 1.3);
    eyes(c, 3.6, -19.4, { gap: 11.4, r: 5, look: 'grumpy', skin: g, iris: '#d04ac0', ink: '#33255e' });
    mouth(c, 4, -11, 4.6, 'teeth', '#33255e');
  },
};

/** A ring of soft spikes round a ball. */
function spikes2(c: Ctx, x: number, y: number, r: number, n: number, len: number, col: string): void {
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const q = (d: number, l: number): [number, number] => [x + Math.cos(a + d) * l, y + Math.sin(a + d) * l];
    p.moveTo(...q(-0.17, r - 2));
    p.quadraticCurveTo(...q(-0.05, r + 1), ...q(0, r + len));
    p.quadraticCurveTo(...q(0.05, r + 1), ...q(0.17, r - 2));
  }
  fill(c, p, col);
  stroke(c, p, shade(col, -0.5), 1);
}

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

type BossDraw = (c: Ctx, p: BossPose, cross: boolean) => void;

const BOSS: Record<BossId, BossDraw> = {
  giantslime(c, p, cross) {
    const t = p.t * 0.8;
    const k = S(t) * 1.4;
    const g = '#5ecb4b';
    fill(c, P(`M${-30 - k} -1Q-14 5 0 4.2T${30 + k} -1Q16 -6 0 -6T${-30 - k} -1Z`), alpha('#4fb83e', 0.55));
    const b = P(`M${-24 - k} -3C${-26 - k} -23 -18 ${-33 - k} -7 ${-35 - k}C8 ${-38 - k} ${26 + k} -24 ${24 + k} -3Q22 2.4 16 0Q11 -2.4 7 1Q1 4.4 -4 1Q-10 -2.4 -15 1Q-22 3 ${-24 - k} -3Z`);
    form(c, b, g, { y0: -37, s: 4.6, line: 1.6 });
    clipTo(c, b, () => {
      const r = c.createRadialGradient(5, -6, 2, 3, -10, 26);
      r.addColorStop(0, 'rgba(228,255,150,.85)');
      r.addColorStop(1, 'rgba(228,255,150,0)');
      c.fillStyle = r;
      c.fillRect(-30, -38, 60, 42);
      // today's snacks, still bobbing about inside
      const snack = (x: number, y: number, rot: number, o: number, draw: () => void) =>
        at(c, x, y + S(t, 1, o), rot + S(t, 1, o) * 0.2, () => {
          c.globalAlpha = 0.6;
          draw();
        });
      snack(-15.5, -7.6, 0.4, 0, () => {
        form(c, P('M-3 -1C-3 4 -1 5 0 6C1 5 3 4 3 -1Z'), '#dc9648', { y0: -2, y1: 6, s: 0.6, line: 0.7 });
        form(c, P('M-4 0C-4 -5 4 -5 4 0Z'), '#7a4a2a', { y0: -4, y1: 0, s: 0.6, line: 0.7 });
      });
      snack(16.5, -5.6, -0.4, 0.4, () => form(c, P('M0 0C-5 -5 -4 -10 0 -11C4 -10 5 -5 0 0Z'), '#ffd23f', { y0: -11, y1: 0, s: 0.6, line: 0.7 }));
    });
    stroke(c, b, '#1c5328', 1.7);
    for (const [x, y, r] of [
      [-19, -15, 1.6],
      [8, -3, 1.2],
      [20, -10, 1.2],
      [-6, -4, 1.5],
    ]) {
      fill(c, E(x, y + S(t, 1, x) * 0.8, r), 'rgba(255,255,255,.4)');
      shine(c, x - r * 0.3, y - r * 0.3 + S(t, 1, x) * 0.8, r * 0.35, r * 0.3, 0.95);
    }
    shine(c, -13, -27 - k, 5.4, 2.8, 0.85);
    shine(c, -19.6, -20.6, 1.6, 2.6, 0.75, 0.4);
    blush(c, 2, -13, 13.6, 3, '#1f9a4a', 0.4);
    eyes(c, 2, -19, { gap: 12, r: 5.6, look: cross ? 'grumpy' : 'cheeky', skin: g, iris: '#2e8a3e', ink: '#1c5328' });
    mouth(c, 2.4, -11.4, 6, cross ? 'teeth' : 'grin', '#1c5328');
    crown2(c, -1, -34 - S(t) * 1.6, 18, -0.08 + S(t) * 0.03);
  },
  greatacorn(c, p, cross) {
    c.save(); c.translate(0, -20); c.rotate(p.roll); c.translate(0, 20);
    const wood = '#8a5630', ink = '#4a2412';
    if (!p.roll) {
      feet2(c, p.t, 8.6, '#6a4020', 7, 4.2);
      // knobbly branch arms, fists on hips
      for (const s of [-1, 1]) {
        const l = p.wind * 13;
        tube(c, `M${s * 17} -17Q${s * 29} ${-19 - l * 0.6} ${s * 25} ${-8 - l}`, wood, 4, 1.3);
        stroke(c, `M${s * 26} ${-16 - l * 0.5}L${s * 30.6} ${-20 - l * 0.5}`, ink, 4); stroke(c, `M${s * 26} ${-16 - l * 0.5}L${s * 30} ${-19.6 - l * 0.5}`, wood, 2);
        form(c, E(s * 30.4, -21.4 - l * 0.5, 2.4, 1.6, s * -0.7), '#63c850', { y0: -24, y1: -19, s: 0.5, line: 0.8 });
        form(c, E(s * 24, -7 - l, 4.4, 4), wood, { y0: -11 - l, y1: -3 - l, s: 1.1, line: 1.2 });
      }
    }
    const b = P('M-20 -25C-23 -8 -10 -3 0 1.4C10 -3 23 -8 20 -25Z');
    form(c, b, '#dd9444', { y0: -26, y1: 1, s: 3.6, line: 1.6 });
    clipTo(c, b, () => { for (const x of [-15, -8.6, 9.6, 16]) stroke(c, `M${x} -22Q${x * 1.04} -11 ${x * 0.4} 1`, 'rgba(130,66,20,.28)', 1.4); });
    stroke(c, 'M13.4 -6L10.4 -9.4L12 -11.4L9.6 -14', 'rgba(90,40,14,.75)', 1.1);
    eyes(c, 1, -17.2, { gap: 10.6, r: 5, look: cross ? 'grumpy' : 'cheeky', skin: '#dd9444', iris: '#5c8a2c', ink, brow: false });
    blush(c, 1, -11.8, 12.4, 2.4);
    mouth(c, 1.4, -7.6, 4.4, 'teeth', ink);
    // a big curly root moustache
    for (const s of [-1, 1]) form(c, P(`M1.4 -10.8C${1.4 + s * 4} -13 ${1.4 + s * 9} -10.6 ${1.4 + s * 12} -12.4C${1.4 + s * 15} -13.8 ${1.4 + s * 16.6} -10.4 ${1.4 + s * 14} -8.8C${1.4 + s * 10} -6.4 ${1.4 + s * 5} -6.4 1.4 -8.8Z`), '#7a4624', { y0: -15, y1: -7, s: 0.9, line: 1.1 });
    c.translate(0, -2.4);
    const cap = P('M-26 -24C-26 -47 26 -47 26 -24Q13 -19 0 -19T-26 -24Z');
    form(c, cap, '#84502e', { y0: -43, y1: -19, s: 4, line: 1.7 });
    clipTo(c, cap, () => {
      // rows of chunky scales
      for (let r = 0; r < 4; r++) for (let i = -5; i <= 5; i++) { const x = i * 6.4 + (r % 2) * 3.2, y = -21.6 - r * 5.4; const q = P(`M${x - 3.4} ${y - 4}Q${x - 3.4} ${y + 2} ${x} ${y + 2.8}Q${x + 3.4} ${y + 2} ${x + 3.4} ${y - 4}`); fill(c, q, r % 2 ? 'rgba(255,214,160,.10)' : 'rgba(40,16,8,.10)'); stroke(c, q, 'rgba(56,24,12,.6)', 1.1); }
      fill(c, P('M-25 -30Q-14 -43 3 -43Q-12 -37 -20 -24Z'), 'rgba(255,230,190,.2)');
    });
    stroke(c, cap, '#33190e', 1.7);
    for (const s of [-1, 1]) at(c, 1 + s * 8, -23, s * (cross ? 0.5 : 0.12), () => form(c, P(`M${-s * 6.4} 1.6Q${-s * 2} -4.2 ${s * 8.4} -3.4Q${s * 5} 2.6 ${-s * 6.4} 1.6Z`), '#5cb84a', { y0: -4, y1: 2, s: 0.9, line: 1.1 }));
    tube(c, 'M0 -41Q0 -46 3 -48', '#6a3f22', 3.6, 1.2);
    // an oak-leaf crown with a golden acorn in the middle
    for (const [x, y, r, k] of [[-13, -38, -2.1, 0.8], [13, -38, -1, 0.8], [-6, -41, -1.9, 0.95], [7, -41, -1.2, 0.95]] as const)
      at(c, x, y, r + Math.sin(p.t * 3 + x) * 0.05, () => { form(c, P('M0 0C2 -5 4 -6 6 -4Q9 -7 11 -3.4Q15 -3.4 16 0Q15 3.4 11 3.4Q9 7 6 4C4 6 2 5 0 0Z'), '#63c850', { y0: -6, y1: 6, s: 1.2, line: 1.1 }); stroke(c, 'M1.4 0H13M6 0L8.4 -3M6 0L8.4 3', '#c9f3a0', 0.8); }, k);
    at(c, 0.6, -40, 0, () => { form(c, P('M-4 -1C-4 4 -1.4 5 0 6.4C1.4 5 4 4 4 -1Z'), '#ffd84a', { y0: -1, y1: 6, s: 0.8, line: 1 }); form(c, P('M-5 0C-5 -6 5 -6 5 0Z'), '#f0a52c', { y0: -5, y1: 0, s: 0.8, line: 1 }); sparkle(c, 3, -3.4, 2.2 + Math.sin(p.t * 3) * 0.5); });
    c.restore();
  },
  queenbee(c, p, cross) {
    const t = p.t, ink = '#4a2a40', g = '#ffd146';
    c.translate(0, -6 + Math.sin(t * 5) * 1.6);
    // four stained-glass wings
    for (const s of [-1, 1])
      for (const [r, k, col] of [[0.95, 1, '#c9f1ff'], [1.75, 0.68, '#ffd3ee']] as const)
        at(c, s * 5, -19, s * (r + Math.sin(t * 40) * 0.16), () => {
          const w = P('M0 1C-9 -5 -10 -25 0 -29C10 -25 9 -5 0 1Z');
          fill(c, w, alpha(col, 0.92));
          stroke(c, 'M0 -2V-24M0 -10L-5 -17M0 -10L5 -17', 'rgba(150,110,200,.6)', 0.9);
          fill(c, E(0, -22, 2.4, 3), 'rgba(255,255,255,.9)');
          stroke(c, w, '#7f78c8', 1.2);
        }, k);
    // a striped ball gown
    form(c, P('M-3 1L0 8L4 1Z'), '#5a4058', { y0: 0, y1: 8, s: 0.6, line: 1 });
    const b = P('M-6 -20C-15 -16 -19 -8 -17 -1.6Q-13.6 3.4 -9 0.6Q-4.6 5 0.4 1.4Q5 5 9.6 0.6Q14 3.4 17.6 -1.6C19 -8 15 -16 6.6 -20Z');
    form(c, b, '#ffc62c', { y0: -20, y1: 4, s: 2.8, line: 1.6 });
    clipTo(c, b, () => { stroke(c, 'M-20 -13Q0 -7 20 -13M-22 -5Q0 1.4 22 -5', ink, 4.2); fill(c, 'M-20 -2.4Q0 4 20 -2.4V8H-20Z', '#ff6fb4'); });
    stroke(c, b, ink, 1.6);
    for (const s of [-1, 1]) {
      tube(c, s < 0 ? `M-8 -17Q-19 -14 -14 -8.4` : `M8.6 -17Q19 -15 20.4 ${-21 - p.wind * 6}`, ink, 2.8, 1);
      form(c, E(s < 0 ? -13.6 : 20.6, s < 0 ? -8 : -21.6 - p.wind * 6, 2.6), '#ff8ac4', { y0: -10, y1: -6, s: 0.6, line: 0.9 });
    }
    // honey-dipper sceptre
    at(c, 20.8, -22 - p.wind * 6, 0.2 + Math.sin(t * 2) * 0.05, () => {
      tube(c, 'M0 9V-9', '#c98a3c', 1.8, 0.9);
      for (const y of [-10, -13, -16]) form(c, E(0, y, 4.2 - Math.abs(y + 13) * 0.3, 1.8), '#ffb52e', { y0: y - 2, y1: y + 2, s: 0.5, line: 0.9 });
      sparkle(c, 3, -18, 2.4 + Math.sin(t * 4) * 0.6);
    });
    // a fluffy ermine collar
    form(c, P('M-10 -20Q-13 -17 -9.4 -15.6Q-8 -12.6 -4.6 -14.4Q-2 -11 1 -14Q4 -11 6 -14.4Q9.4 -12.6 10.4 -15.6Q14 -17 10.6 -20Z'), '#fff8ee', { y0: -20, y1: -12, s: 0.9, line: 1.1 });
    for (const x of [-6, 0.6, 7]) fill(c, E(x, -16.4, 0.7, 1.4), ink);
    // hair piled up like a beehive
    const hive = P('M-11 -34C-14 -38 -11 -41 -8.4 -41C-9.4 -45 -5.6 -47.4 -3 -46.4C-1.6 -50 4 -50 5.4 -46.4C8.4 -47.4 11.6 -45 10.6 -41C13.4 -41 16 -38 13 -34Z');
    form(c, hive, '#e8902a', { y0: -50, y1: -34, s: 1.8, line: 1.5 });
    stroke(c, 'M-7.6 -41Q1 -38.4 9.8 -41M-2.4 -46Q1 -44.6 4.8 -46', alpha('#7a3a10', 0.7), 1.1);
    const h = P('M1 -39.4C10 -39.4 15.6 -34 15.8 -27.6C15.8 -20.6 9.6 -16.4 1 -16.4C-7.6 -16.4 -13.8 -20.6 -13.8 -27.6C-13.6 -34 -8 -39.4 1 -39.4Z');
    form(c, h, g, { y0: -39, y1: -16, s: 2.6, line: 1.6 });
    fill(c, 'M-12.6 -31C-9 -40 -1 -40 1.4 -37.4C4 -40 11.6 -40 14.6 -31C11 -34.6 5 -35.6 1.4 -33C-2 -35.6 -9 -34.6 -12.6 -31Z', '#e8902a');
    for (const s of [-1, 1]) { stroke(c, `M${1 + s * 9} -36Q${1 + s * 15} -45 ${1 + s * 19} -42.6`, ink, 1.6); form(c, E(1 + s * 19.4, -42, 2.5), '#ff6fb4', { y0: -45, y1: -40, s: 0.6, line: 0.9 }); }
    eyes(c, 2, -27.4, { gap: 10, r: 4.7, look: cross ? 'grumpy' : 'sly', skin: g, iris: '#c0328a', ink });
    for (const s of [-1, 1]) stroke(c, `M${2 + s * 10} -30l${s * 3} -1.8M${2 + s * 10.8} -27.8l${s * 3} -0.4`, ink, 1.1);
    blush(c, 2, -21, 10, 2.3);
    if (cross) mouth(c, 2.2, -20.8, 3.4, 'teeth', ink); else { fill(c, 'M-1 -20.4Q0.8 -22 2.2 -21Q3.6 -22 5.4 -20.4Q2.2 -17 -1 -20.4Z', '#e0306a'); stroke(c, 'M-1 -20.4Q2.2 -19 5.4 -20.4', ink, 0.8); }
    crown2(c, 1, -46.6, 13, -0.05 + Math.sin(t * 2) * 0.03);
  },
  grandpuffer(c, p, cross) {
    const g = '#ffc23c', ink = '#5a3410', r = 21.4 + Math.sin(p.t * 3) * 0.7 + p.wind * 3;
    c.save(); c.translate(0, -21); c.rotate(p.roll);
    // a ring of fat two-tone spikes
    const n = 15;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.1; if (!p.roll && a > 4.2 && a < 5.3) continue; at(c, Math.cos(a) * (r - 2), Math.sin(a) * (r - 2), a + Math.PI / 2, () => { const l = 9 + p.wind * 4; const q = P(`M-4.4 1Q-2 ${-l * 0.5} 0 ${-l}Q2 ${-l * 0.5} 4.4 1Z`); form(c, q, '#f07f2c', { y0: -l, y1: 1, s: 1, line: 1.2 }); clipTo(c, q, () => fill(c, `M-5 ${-l}H5V${-l * 0.58}H-5Z`, '#fff0c4')); stroke(c, q, ink, 1.2); }); }
    for (const s of [-1, 1])
      at(c, s * (r - 1), 2, s * Math.sin(p.t * 8) * 0.35, () => { form(c, P(`M0 -5C${s * 5} -13 ${s * 14} -11 ${s * 13} -5Q${s * 16} -2 ${s * 13} 1.4Q${s * 14} 5.4 ${s * 9} 6.4C${s * 5} 8 ${s * 2} 6 0 4Z`), '#ff8636', { y0: -11, y1: 8, s: 1.5, line: 1.3 }); stroke(c, `M${s * 2} -1H${s * 11}M${s * 2} -3L${s * 10} -7M${s * 2} 1L${s * 9} 4`, '#b8541a', 1); });
    const b = E(0, 0, r);
    form(c, b, g, { y0: -r, y1: r, s: 5, line: 1.7 });
    clipTo(c, E(0, 0, r - 0.7), () => {
      fill(c, `M-30 9Q-15 3 0 5T30 9V30H-30Z`, '#fff2cf');
      for (const [x, y, q] of [[-15, -8, 2.8], [-18, -1, 1.6], [16, -9, 2.4], [18, -2, 1.6], [-9, -15, 1.8]]) fill(c, E(x, y, q, q * 0.85), '#e8962a');
      stroke(c, 'M-9 17.4Q0 20.6 10 17.4M-6 13.6Q-7.6 15 -6 16.6', 'rgba(200,140,70,.6)', 1);
    });
    shine(c, -11, -12, 4.4, 2, 0.8);
    eyes(c, 2, -3.8, { gap: 13.4, r: 5.3, look: cross ? 'grumpy' : 'sly', skin: g, iris: '#1f8f94', ink });
    // a gold monocle on a chain
    if (!p.roll) stroke(c, 'M16.4 -1Q21 8 15 15', '#c98a1c', 1);
    stroke(c, E(10.6, -3.8, 7.4, 7.8), ink, 3); stroke(c, E(10.6, -3.8, 7.4, 7.8), '#ffd84a', 1.7);
    stroke(c, 'M6.6 -8.4Q8 -10 10 -10.4', 'rgba(255,255,255,.9)', 1.2);
    blush(c, 2, 4.4, 15, 2.6);
    form(c, E(2, 9.4, 4.4, 2.8 + p.wind), '#ff8a6a', { y0: 6, y1: 12, s: 0.9, line: 1.2 });
    fill(c, E(2, 9.6, 2.2, 1.1 + p.wind * 0.8), '#7a2440');
    for (const s of [-1, 1]) form(c, P(`M2 3.4C${2 + s * 4} 0.4 ${2 + s * 9} 3 ${2 + s * 13} 1C${2 + s * 15} -0.4 ${2 + s * 14} -3 ${2 + s * 12.4} -2.4C${2 + s * 15} -6.4 ${2 + s * 20} -2 ${2 + s * 17} 3C${2 + s * 14} 8 ${2 + s * 6} 9.4 2 6.4Z`), '#ffffff', { y0: -4, y1: 8, s: 1, line: 1.1 });
    if (!p.roll) {
      // a smart bow tie, and a top hat that puffs steam
      for (const s of [-1, 1]) form(c, P(`M1 17.4L${1 + s * 9} 13.4Q${1 + s * 11} 17.4 ${1 + s * 9} 21.4Z`), '#3b6fd8', { y0: 13, y1: 21, s: 1, line: 1.2 });
      form(c, E(1, 17.4, 2.2, 2.4), '#ffd84a', { y0: 15, y1: 20, s: 0.6, line: 1 });
      for (const i of [0, 1, 2]) { const q = (p.t * 0.5 + i / 3) % 1; c.save(); c.globalAlpha *= (1 - q) * 0.8; fill(c, E(-3 + Math.sin(q * 6 + i) * 3, -r - 20 - q * 8, 2 + q * 3.4), '#ffffff'); c.restore(); }
      at(c, -2, -r + 1.6, -0.1 + Math.sin(p.t * 2) * 0.03, () => {
        const hat = P('M-10 -1C-10.6 -8 -12 -13 -12 -18Q0 -21.4 12 -18C12 -13 10.6 -8 10 -1Z');
        form(c, hat, '#4a3a78', { y0: -20, y1: 0, s: 2.2, line: 1.6 });
        clipTo(c, hat, () => fill(c, 'M-14 -7.4Q0 -4.4 14 -7.4V-1Q0 2 -14 -1Z', '#f0405a'));
        stroke(c, hat, '#221640', 1.6);
        form(c, P('M-17 -2.4C-16 -5 -12 -3 0 -1.4C12 -3 16 -5 17 -2.4C16.4 2.4 8 3.6 0 3.6C-8 3.6 -16.4 2.4 -17 -2.4Z'), '#4a3a78', { y0: -4, y1: 3, s: 1.1, line: 1.5 });
        crown2(c, 0, -3.4, 8.6);
      });
    }
    c.restore();
  },
  cosmicjelly(c, p, cross) {
    const t = p.t * 0.9;
    c.translate(0, -5 + S(t, 0.6) * 2);
    const ring = (from: number, to: number) => {
      for (const [w, col] of [
        [4.4, '#7a5a2c'],
        [2.8, '#ffd45a'],
        [0.9, '#fff4c0'],
      ] as const) {
        c.beginPath();
        c.ellipse(0, -25, 32, 7, -0.16, from, to);
        c.lineWidth = w;
        c.lineCap = 'butt';
        c.strokeStyle = col;
        c.stroke();
      }
    };
    ring(Math.PI, TAU);
    for (let i = 0; i < 7; i++) {
      const x = -15 + i * 5;
      const w = S(t, 1, i * 0.17);
      tube(c, `M${x} -15C${x + w * 6} -8 ${x - w * 6} 0 ${x + w * 4} 5`, ['#ff7ddc', '#6fd4ff', '#b99aff'][i % 3], 2.6, 0.8);
    }
    const b = P('M-23 -14C-27 -50 27 -50 23 -14Q18.4 -7 13.8 -13Q9.2 -7 4.6 -13Q0 -7 -4.6 -13Q-9.2 -7 -13.8 -13Q-18.4 -7 -23 -14Z');
    form(c, b, '#6c78f4', { y0: -42, y1: -9, s: 4.2, line: 1.7, rim: '#ff9aec' });
    clipTo(c, b, () => {
      // a small galaxy swirls inside
      const r = c.createRadialGradient(-5, -32, 1, -4, -30, 20);
      r.addColorStop(0, 'rgba(255,170,240,.75)');
      r.addColorStop(0.5, 'rgba(150,120,255,.4)');
      r.addColorStop(1, 'rgba(90,90,230,0)');
      c.fillStyle = r;
      c.fillRect(-26, -46, 52, 38);
      for (let i = 0; i < 12; i++) sparkle(c, -20 + ((i * 7.9) % 41), -41 + ((i * 5.7) % 27), 1.5 + 0.9 * Math.abs(Math.sin(p.t * 2 + i)), i % 3 ? '#ffffff' : '#ffe98a');
    });
    shine(c, -11, -36, 4.6, 2.2, 0.8);
    eyes(c, 2, -21, { gap: 11.6, r: 5.2, look: cross ? 'grumpy' : 'sly', skin: '#6c78f4', iris: '#d04ac0', ink: '#262a78' });
    blush(c, 2, -14.4, 12.4, 2.8);
    mouth(c, 2.6, -13.6, 4.4, cross ? 'teeth' : 'grin', '#262a78');
    ring(0.25, Math.PI - 0.25);
    crown2(c, 0, -40.6, 14, S(t) * 0.04);
  },
  mushking(c, { t, wind }, cross) {
    const q = t * 0.9;
    feet2(c, q, 8, '#e8c8a0', 6.4, 4);
    form(c, P('M-10 -20C-22 -14 -25 -4 -24 0Q-12 4 0 2.4T24 0C25 -4 22 -14 10 -20Z'), '#7d3fc4', { y0: -20, y1: 3, s: 3 });
    stroke(c, 'M-15 -13Q-18 -6 -17 0M15 -13Q18 -6 17 0', '#59289a', 1.2);
    form(c, P('M-24.6 -3Q-12 1 0 -0.6T24.6 -3L25 1.4Q12 5.6 0 3.8T-25 1.4Z'), '#fff6f0', { y0: -3, y1: 5, s: 1, line: 1.2 });
    for (const x of [-19, -11, 11, 19]) fill(c, E(x, 1.4, 0.8, 1.5), '#4a3050');
    form(c, P('M-11 -28C-15 -8 -12 -2 0 -2C12 -2 15 -8 11 -28Z'), '#ffeccb', { y0: -28, s: 2.6 });
    eyes(c, 1, -16.6, { gap: 9, r: 4.3, look: cross ? 'grumpy' : 'cheeky', skin: '#ffeccb', iris: '#8a2c5a', brow: false });
    fill(c, E(2, -11.6, 2.5, 2), '#f4a48c');
    for (const s of [-1, 1])
      form(c, P(`M1.6 -10.6C${1.6 + s * 5} -13 ${1.6 + s * 10} -11 ${1.6 + s * 14} ${-14 + S(q, 1, s * 0.2) * 0.8}C${1.6 + s * 12} -5 ${1.6 + s * 4} -4 1.6 -8.6Z`), '#ffffff', {
        y0: -13,
        y1: -5,
        s: 1,
        line: 1,
      });
    at(c, 0, -25.5, S(q) * 0.015, () => {
      c.scale(1 + wind * 0.08, 1 - wind * 0.1 + S(q) * 0.018);
      const rim = P('M-26 -1Q0 -9 26 -1Q14 4.6 0 4.4T-26 -1Z');
      form(c, rim, '#ffd9b8', { y0: -5, y1: 6, s: 1.2, line: 1.4 });
      clipTo(c, rim, () => {
        for (let i = -7; i <= 7; i++) stroke(c, `M${i * 1.2} -8L${i * 4.4} 8`, '#d99a78', 0.9);
      });
      const cap = P('M-28 -1C-29 -33 29 -33 28 -1Q14 -5 0 -5T-28 -1Z');
      form(c, cap, '#ee4f5e', { y0: -27, y1: 0, s: 4.4, line: 1.7 });
      clipTo(c, cap, () => {
        for (const [x, y, rx, ry, r] of [
          [-19, -9, 5, 5.4, 0.4],
          [-7, -18, 5.4, 4.2, 0.1],
          [12, -17, 4.4, 3.6, -0.3],
          [21, -8, 4, 5, -0.4],
          [4, -9.6, 3.4, 2.5, 0],
          [-9, -8, 2, 1.6, 0],
          [15, -9, 1.6, 1.2, 0],
        ]) {
          fill(c, E(x + 0.6, y + 0.9, rx, ry, r), 'rgba(140,20,60,.35)');
          fill(c, E(x, y, rx, ry, r), '#fff6e6');
        }
      });
      shine(c, -15, -19, 4.6, 1.7, 0.6);
      crown2(c, 0, -23, 19, S(q) * 0.03);
    });
    tube(c, 'M20 -15L24 2', '#e0a02c', 2, 0.9);
    at(c, 19.6, -17, S(q) * 0.1, () => {
      form(c, E(0, 0, 4), '#39b6ff', { y0: -4, y1: 4, s: 1.2, line: 1 });
      sparkle(c, 2, -3, 3, '#ffffff');
    });
    form(c, E(21, -9, 3.4, 3), '#ffeccb', { y0: -12, y1: -6, s: 1, line: 1.1 });
  },
  gummygoliath(c, { t, wind }, cross) {
    const g = '#ff4f76',
      q = t * 0.8,
      l = { lo: 0.3, rim: '#ffd0a0' };
    form(c, P(`M-13 -33C-26 -20 -27 -4 ${-25 + S(q)} -1Q-12 3 0 1T${25 + S(q)} -1C27 -4 26 -20 13 -33Z`), '#3fb7e8', { y0: -30, s: 2.6 });
    stroke(c, 'M-19 -20L-21 -2M19 -20L21 -2', '#ffffff', 2.2);
    for (const s of [-1, 1]) {
      form(c, E(s * 10.5 + S(q) * s, -4.4, 8.6, 6.4), g, { ...l, y0: -11, s: 2.2 });
      for (const [a, b, r] of [
        [0, 0.4, 2.8],
        [-4, -3, 1.2],
        [0, -4.4, 1.2],
        [4, -3, 1.2],
      ])
        fill(c, E(s * 10.5 + a, -4 + b, r, r * 0.85), '#ffa0ac');
      form(c, E(s * 12.4, -43.6, 6.4), g, { ...l, y0: -50, y1: -37, s: 1.8 });
      fill(c, E(s * 12.4, -43, 3.2), '#ffa0ac');
    }
    const b = P('M-12 -30C-21 -25 -20 -2 0 -1.5C20 -2 21 -25 12 -30Z');
    form(c, b, g, { ...l, y0: -30, s: 3.6 });
    clipTo(c, b, () => {
      const r = c.createRadialGradient(3, -10, 2, 1, -12, 17);
      r.addColorStop(0, 'rgba(255,224,150,.9)');
      r.addColorStop(1, 'rgba(255,170,130,0)');
      c.fillStyle = r;
      c.fillRect(-20, -32, 40, 32);
    });
    (
      [
        ['#7fe06a', -6, -14, 0.5],
        ['#59c7f0', 4, -15, -0.5],
        ['#ffd23f', 0, -7, 1.2],
        ['#c79aff', 8, -9, 0.2],
        ['#ff9a3c', -8, -7, -0.3],
      ] as const
    ).forEach(([col, x, y, r], i) =>
      at(c, x, y + S(q, 1, i * 0.2) * 0.9, r, () => {
        c.globalAlpha = 0.82;
        form(c, E(0, 0, 2.6, 3.4), col, { y0: -4, y1: 4, s: 0.9, line: 0.7 });
      }),
    );
    stroke(c, E(0, -11.6, 13, 9.4), 'rgba(255,255,255,.4)', 1.2);
    for (const s of [-1, 1]) at(c, s * 15, -26, s * (-0.5 - wind * 1.8) + S(q, 1, s * 0.25) * 0.1, () => form(c, E(0, 7.6, 5.8, 9.6), g, { ...l, y0: -2, y1: 17, s: 2 }));
    form(c, P('M-17.5 -34C-18 -49 18 -49 17.5 -34C17 -23 9 -20 0 -20C-9 -20 -17 -23 -17.5 -34Z'), g, { ...l, y0: -46, y1: -20, s: 3.8 });
    fill(c, E(2, -27.4, 9, 6), 'rgba(255,216,190,.82)');
    eyes(c, 1.4, -35.6, { gap: 10.4, r: 4.8, look: cross ? 'grumpy' : 'cheeky', skin: g, iris: '#a02a5a', ink: '#701838' });
    form(c, E(3, -30.4, 2.8, 2), '#a8264e', { y0: -32, y1: -28, s: 0.7, line: 0.8 });
    mouth(c, 2.4, -26.6, 5, 'teeth', '#701838');
    shine(c, -9, -42, 4.6, 2.2, 0.9);
    shine(c, -13, -21, 1.8, 4, 0.75, 0.3);
    for (const [x, y, r] of [
      [-15, -33, 1.4],
      [13, -39, 1.5],
      [15, -20, 1.4],
      [-14, -11, 1.2],
      [-4, -45, 1.2],
      [10, -3, 1.2],
    ])
      sparkle(c, x, y, r + Math.sin(t * 3 + x) * 0.3, 'rgba(255,255,255,.95)');
    crown2(c, 0, -45, 16, 0.06);
  },
  captainpinch(c, { t, wind }, cross) {
    const g = '#ee4c38';
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) tube(c, `M${s * 13} ${-10 + i}L${s * (22 + i * 2)} ${-14 + i * 3.6}L${s * (24 + i * 3)} ${-1.4 + S(t, 2, i * 0.3) * 1.2}`, shade(g, -0.14), 2.8, 1);
    const claw = (s: number, k: number) => {
      const y = -21 - wind * 9 + S(t, 1, s * 0.25) * 1.2;
      tube(c, `M${s * 14} -15Q${s * 25} -11 ${s * 24} ${y}`, g, 4.6, 1.2);
      at(c, s * 24, y, s * 0.12, () => {
        const o = 0.08 + (wind > 0 ? Math.abs(Math.sin(t * 14)) * 0.4 : Math.abs(S(t, 0.5)) * 0.16);
        c.scale(s * k, k);
        at(c, 0, 0, -o, () => form(c, P('M1 3C-12 2 -13 -11 -6 -20C-6.6 -14 -4.6 -14 -4.4 -11C-2 -12 -1 -8 1 -6Z'), g, { y0: -20, y1: 3, s: 2.2, line: 1.3 }));
        at(c, 0, 0, o, () => form(c, P('M-4 3C11 5 15 -11 6 -21C6.4 -14 3.6 -14 3.4 -11C1.4 -12 0 -9 -1 -7Z'), g, { y0: -20, y1: 3, s: 2.4, line: 1.3 }));
        for (const [x, yy] of [
          [6.4, -3],
          [8, -7.4],
          [4, 0],
        ])
          fill(c, E(x, yy, 1), '#ffb088');
        form(c, P('M-5 2h10l0.6 4h-11.2Z'), '#31508f', { y0: 2, y1: 6, s: 0.8, line: 1 });
        stroke(c, 'M-5 2.2h10', '#ffce38', 1.3);
      });
    };
    claw(1, 0.95);
    claw(-1, 1.25);
    form(c, P('M-21 -12C-22 -27 22 -27 21 -12C20 -2 10 0 0 0C-10 0 -20 -2 -21 -12Z'), g, { y0: -25, s: 3.6, line: 1.6 });
    fill(c, P('M-17 -7C-10 -2.6 10 -2.6 17 -7C15 -1.6 8 -1 0 -1C-8 -1 -15 -1.6 -17 -7Z'), '#ffc79a');
    for (const [x, y, r] of [
      [-14, -16, 2],
      [-10, -20, 1.3],
      [15, -16, 1.9],
    ])
      fill(c, E(x, y, r, r * 0.8), '#ffa27a');
    for (const s of [-1, 1]) tube(c, `M${s * 6} -22L${s * 6.6} -30`, g, 3.4, 1.1);
    mouth(c, 2, -13, 6, 'grin', '#5e1414');
    for (const s of [-1, 1]) form(c, P(`M2 -16C${2 + s * 4} -19 ${2 + s * 9} -18 ${2 + s * 12} -21C${2 + s * 11} -14 ${2 + s * 5} -13 2 -15Z`), '#5a3a34', { y0: -20, y1: -13, s: 0.9, line: 0.9 });
    eye(c, 7, -30.6, 5.4, 1, cross ? 'grumpy' : 'sly', { skin: g, iris: '#2b7f9a', ink: '#5e1414' });
    form(c, E(-7, -30.6, 5.6, 5.8), '#2e2945', { y0: -37, y1: -26, s: 1.6, line: 1 });
    stroke(c, 'M-12 -33Q0 -37.4 13 -36', '#2e2945', 1.3);
    at(c, 0, -37, 0.03, () => {
      at(c, 13, -9, 0.3 + S(t, 0.6) * 0.08, () => {
        form(c, P('M0 2C1 -8 8 -15 16 -13C17 -6 9 1 0 2Z'), '#4ad0c0', { y0: -14, y1: 2, s: 1.4, line: 1 });
        stroke(c, 'M1 1Q6 -7 14 -11', '#d8fff0', 0.9);
      });
      form(c, P('M-23 2C-21 -8 -13 -18 0 -16C13 -18 21 -8 23 2Q12 -4.4 0 -4.4T-23 2Z'), '#3b3560', { y0: -17, y1: 2, s: 2.4, line: 1.5 });
      stroke(c, 'M-21.4 0.6Q-11 -6 0 -6T21.4 0.6', '#ffce38', 1.6);
      fill(c, E(0, -10.6, 3.4, 3), '#fff');
      fill(c, 'M-1.8 -9.4h3.6v2.4h-3.6Z', '#fff');
      for (const s of [-1, 1]) fill(c, E(s * 1.3, -10.6, 0.9), '#3b3560');
    });
  },
  grumpymoon(c, { t, roll }, cross) {
    const g = '#f4e3a1';
    c.translate(0, -23);
    const gl = c.createRadialGradient(0, 0, 18, 0, 0, 36);
    gl.addColorStop(0, 'rgba(255,244,180,.75)');
    gl.addColorStop(1, 'rgba(255,244,180,0)');
    c.fillStyle = gl;
    c.fillRect(-37, -37, 74, 74);
    c.rotate(roll);
    const m = E(0, 0, 23);
    form(c, m, g, { y0: -23, y1: 23, s: 5, line: 1.7, lo: 0.34, rim: '#fff8d8' });
    clipTo(c, m, () => {
      for (const [x, y, r] of [
        [-16, 6, 5],
        [13, 14, 4.4],
        [-8, 16, 3],
        [19, -3, 3.4],
        [-19, -7, 2.4],
        [5, 19, 2],
      ]) {
        fill(c, E(x, y, r, r * 0.86), '#cdb468');
        fill(c, E(x + 0.7, y + 0.9, r * 0.84, r * 0.66), '#e3cf88');
        stroke(c, P(`M${x - r * 0.8} ${y + r * 0.5}Q${x} ${y + r * 1.1} ${x + r * 0.8} ${y + r * 0.4}`), 'rgba(255,255,240,.8)', 0.8);
      }
    });
    for (const s of [-1, 1]) stroke(c, `M${1 + s * 5} 6.6Q${1 + s * 8.4} 8.6 ${1 + s * 12} 5.6`, '#b99a5c', 1.1);
    blush(c, 1, 9, 13.6, 3.2, '#ff8f7a', 0.5);
    eyes(c, 1, -1, { gap: 12.6, r: 5.6, look: cross ? 'grumpy' : 'sleepy', skin: g, iris: '#5f55c8', ink: '#4c3a50' });
    if (!cross) for (const s of [-1, 1]) stroke(c, `M${1 + s * 4} -7L${1 + s * 13} -9.6`, '#4c3a50', 2);
    mouth(c, 1, 10, 4.6, cross ? 'teeth' : 'wobble', '#4c3a50');
    const cap = P('M-20 -11C-16 -33 4 -38 20 -27C29 -21 31 -11 29 -4C26 -10 22 -13 18 -12.6Q0 -20 -20 -11Z');
    form(c, cap, '#6558e8', { y0: -34, y1: -8, s: 3, line: 1.5 });
    clipTo(c, cap, () => {
      for (const [x, y, r] of [
        [-8, -22, 2.6],
        [5, -26, 3.2],
        [15, -20, 2.4],
        [-2, -30, 1.6],
        [24, -15, 1.7],
      ])
        sparkle(c, x, y, r + Math.sin(t * 2 + x) * 0.4, '#ffe98a');
    });
    form(c, P('M-22.6 -10C-22 -15.4 -18 -15.6 -15 -15.6Q0 -22 17 -16.4C21 -16 22 -11 18.6 -9.6Q0 -15.6 -18 -8.4C-21 -7 -22.6 -8 -22.6 -10Z'), '#fffaf0', { y0: -20, y1: -8, s: 1.4, line: 1.2 });
    form(c, E(29 + Math.sin(t * 2) * 0.8, -2, 4.4), '#fffaf0', { y0: -6, y1: 2, s: 1.2, line: 1.1 });
    at(c, -17, 15, -0.35 + Math.sin(t * 2) * 0.05, () => {
      form(c, P('M-9 -5Q0 -7.4 9 -5Q11.4 0 9 5Q0 7.4 -9 5Q-11.4 0 -9 -5Z'), '#8fd4ff', { y0: -6, y1: 6, s: 1.5, line: 1.2 });
      stroke(c, 'M-5 -5.4V5.4M0 -6V6M5 -5.4V5.4', 'rgba(255,255,255,.65)', 1);
    });
    form(c, E(-13, 10.6, 3.4, 2.8, 0.4), g, { y0: 7, y1: 13, s: 1, line: 1.1 });
    ['Z', 'z'].forEach((z, i) => {
      if (cross || roll) return;
      const k = (t * 0.35 + i * 0.5) % 1;
      c.save();
      c.globalAlpha *= Math.sin(k * Math.PI);
      c.font = `800 ${9 - i * 2}px Fredoka,sans-serif`;
      c.lineWidth = 2;
      c.strokeStyle = '#4238b0';
      c.fillStyle = '#fff';
      c.strokeText(z, -27 - k * 5, -12 - k * 12);
      c.fillText(z, -27 - k * 5, -12 - k * 12);
      c.restore();
    });
  },
};

const isTrickster = (id: EnemyId): id is Trickster => id in TRICKSTERS;

/** Calm, general-purpose drawing for cards and the collection book. */
export function drawCreature(c: Ctx, id: CreatureId, t: number): void {
  if (isBossId(id)) drawBoss(c, id, { t: t * 2, wind: 0, busy: false, roll: 0, angry: false });
  else drawEnemy(c, id, t);
}

/** `pose` picks a look from POSES: an owl awake or asleep, a sheep with more or less fluff... */
export function drawEnemy(c: Ctx, id: EnemyId, t: number, pose = 0): void {
  c.save();
  if (isTrickster(id)) TRICKSTERS[id](c, t, POSES[id][pose] ?? 0);
  else ENEMY[id](c, t);
  c.restore();
}

export function drawBoss(c: Ctx, id: BossId, p: BossPose): void {
  c.save();
  BOSS[id](c, p, p.wind > 0.4 || p.busy || p.angry);
  c.restore();
}
