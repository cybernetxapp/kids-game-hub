import { worldById, type WorldId } from '../data/worlds';
import { cellHash, Rng } from '../engine/rng';
import { alpha, at, clipTo, E, fill, form, P, shade, shine, sparkle, stroke, TAU, tube, type Ctx } from './ink';
import { mix, puffyStar } from './kit';
import type { Box } from './sprites';

/** Ground, scenery and the helpful things on the floor of each world. */

export const TILE = 512;

const blobPath = (x: number, y: number, r: number, rng: Rng, sq = 0.72, rough = 0.16) => {
  const n = 9,
    o = rng.next() * TAU;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = o + (i / n) * TAU,
      q = r * (1 - rough + rng.next() * rough * 2);
    return [x + Math.cos(a) * q, y + Math.sin(a) * q * sq];
  });
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const a = pts[i % n],
      b = pts[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2,
      my = (a[1] + b[1]) / 2;
    if (!i) p.moveTo(mx, my);
    else p.quadraticCurveTo(a[0], a[1], mx, my);
  }
  p.closePath();
  return p;
};

/**
 * One seamless square of ground (drawn so that everything wraps round the edges). Soft and low in contrast,
 * so the creatures stand out.
 */
export function drawGround(c: Ctx, world: WorldId): void {
  const base = worldById(world).colors.ground;
  const rng = new Rng(411 + world.length * 7);
  c.fillStyle = base;
  c.fillRect(0, 0, TILE, TILE);
  const wrap = (r: number, draw: () => void) => {
    const x = rng.next() * TILE,
      y = rng.next() * TILE;
    for (const ox of [-TILE, 0, TILE])
      for (const oy of [-TILE, 0, TILE])
        if (x + ox > -r && x + ox < TILE + r && y + oy > -r && y + oy < TILE + r) {
          c.save();
          c.translate(x + ox, y + oy);
          draw();
          c.restore();
        }
  };
  const patch = (r: number, col: string, edge: string | null, w = 3) => {
    const p = blobPath(0, 0, r, rng);
    wrap(r * 1.3, () => {
      fill(c, p, col);
      if (edge) stroke(c, p, edge, w);
    });
  };
  if (world === 'woods') {
    for (let i = 0; i < 9; i++) patch(rng.range(55, 105), alpha('#7ac257', 0.55), null);
    for (let i = 0; i < 8; i++) patch(rng.range(30, 62), alpha('#a3de7c', 0.5), null);
    for (let i = 0; i < 3; i++) patch(rng.range(20, 32), alpha('#b3a86a', 0.32), alpha('#6fb04e', 0.35), 4);
    for (let i = 0; i < 46; i++) {
      const v = rng.next(),
        col = v < 0.55 ? '#62ad45' : '#b4ea8c';
      wrap(14, () => stroke(c, P('M-5 0Q-6 -5 -9 -7M-1.6 0Q-2 -7 -3 -10M2 0Q3 -6 5 -9M5 0Q7 -4 10 -5'), alpha(col, 0.6), 1.9));
    }
    for (let i = 0; i < 11; i++) {
      const r = rng.next() * 6;
      wrap(12, () => {
        for (const [x, y] of [
          [0, 0],
          [9, 4],
          [3, 8],
        ])
          for (let q = 0; q < 3; q++) at(c, x, y, r + (q / 3) * TAU, () => fill(c, E(0, -2.6, 2.1, 2.6), alpha('#58a843', 0.6)));
      });
    }
    for (let i = 0; i < 9; i++) {
      const col = ['#ffffff', '#fff0a0', '#ffd0e6'][i % 3];
      wrap(8, () => {
        for (let q = 0; q < 5; q++) fill(c, E(Math.cos((q / 5) * TAU) * 2.5, Math.sin((q / 5) * TAU) * 2.1, 1.7), alpha(col, 0.9));
        fill(c, E(0, 0, 1.5), '#f2b632');
      });
    }
    for (let i = 0; i < 8; i++) {
      const r = rng.next() * 6,
        col = ['#e8a24a', '#d98245', '#c8c050'][i % 3];
      wrap(8, () =>
        at(c, 0, 0, r, () => {
          fill(c, P('M-6 0Q0 -5 6 0Q0 5 -6 0Z'), alpha(col, 0.7));
          stroke(c, 'M-5 0H7', alpha('#8a5a28', 0.6), 0.9);
        }),
      );
    }
  } else if (world === 'sugar') {
    for (let i = 0; i < 8; i++) patch(rng.range(50, 95), alpha('#ffbad5', 0.6), null);
    for (let i = 0; i < 6; i++) {
      const r = rng.range(30, 55);
      patch(r, alpha('#fff0f7', 0.62), alpha('#ff9fc6', 0.4), 2.4);
    }
    for (let i = 0; i < 7; i++) {
      const s = rng.range(0.8, 1.4),
        r = rng.next() * 6;
      wrap(30, () => {
        c.rotate(r);
        c.scale(s, s);
        stroke(c, 'M0 0C4 -5 10 0 6 7C1 14 -11 10 -11 -1C-11 -14 5 -18 14 -9', 'rgba(255,255,255,.6)', 3.4);
      });
    }
    for (let i = 0; i < 44; i++) {
      const r = rng.next() * 6,
        col = ['#ff6a9a', '#63c8f2', '#ffd84a', '#8fe07a', '#c08cff'][i % 5];
      wrap(8, () => {
        c.rotate(r);
        stroke(c, 'M-4 0H4', col, 3.2);
      });
    }
    for (let i = 0; i < 14; i++) {
      const r = rng.range(1.6, 3);
      wrap(6, () => {
        fill(c, E(0.6, 1, r), alpha('#d86a9a', 0.35));
        fill(c, E(0, 0, r), '#fff');
      });
    }
  } else if (world === 'bay') {
    for (let i = 0; i < 8; i++) patch(rng.range(55, 100), alpha('#3fa6c6', 0.5), null);
    for (let i = 0; i < 5; i++) patch(rng.range(34, 58), alpha('#f0dca4', 0.26), null);
    for (let i = 0; i < 18; i++) {
      const s = rng.range(0.7, 1.3);
      wrap(40, () => {
        c.scale(s, s);
        stroke(c, 'M-26 0Q-18 -6 -10 -1T8 -1T26 -2M-16 8Q-8 3 0 7T18 6', 'rgba(225,255,255,.2)', 2.6);
      });
    }
    for (let i = 0; i < 12; i++) {
      const r = rng.range(2, 4.4);
      wrap(8, () => {
        fill(c, E(0.7, 1, r, r * 0.74), 'rgba(16,80,120,.3)');
        fill(c, E(0, 0, r, r * 0.74), ['#a8d8e0', '#f3dfae', '#ffb9b0'][i % 3]);
      });
    }
    for (let i = 0; i < 7; i++) {
      const r = rng.range(2.4, 4.6);
      wrap(8, () => {
        stroke(c, E(0, 0, r), 'rgba(255,255,255,.45)', 1.2);
        shine(c, -r * 0.35, -r * 0.35, r * 0.25, r * 0.2, 0.7);
      });
    }
  } else {
    for (let i = 0; i < 8; i++) patch(rng.range(55, 100), alpha('#3c3180', 0.55), null);
    for (let i = 0; i < 6; i++) patch(rng.range(35, 60), alpha('#6a53bd', 0.42), null);
    for (let i = 0; i < 9; i++) {
      const r = rng.range(9, 24);
      wrap(r + 6, () => {
        fill(c, E(0, 0, r, r * 0.6), '#7362c2');
        fill(c, E(0, r * 0.07, r * 0.86, r * 0.48), '#352a74');
        fill(c, E(r * 0.08, r * 0.16, r * 0.66, r * 0.33), '#40348a');
        stroke(c, P(`M${-r * 0.9} ${-r * 0.2}Q0 ${-r * 0.8} ${r * 0.9} ${-r * 0.2}`), 'rgba(190,170,255,.5)', 1.5);
      });
    }
    for (let i = 0; i < 3; i++) {
      const col = ['#5ff0e0', '#ff8ae2'][i % 2],
        r = rng.next() * 6;
      wrap(34, () => {
        c.rotate(r);
        const d = P('M-26 2L-14 -5L-5 4L6 -3L14 5L25 -1M-5 4L-9 13M6 -3L9 -12');
        stroke(c, d, alpha(col, 0.16), 8);
        stroke(c, d, alpha(col, 0.55), 1.8);
      });
    }
    for (let i = 0; i < 44; i++) {
      const v = rng.range(1.4, 3.8),
        col = ['#ffffff', '#ffe9a0', '#a0f0ff', '#ffb6f0'][i % 4];
      wrap(6, () => sparkle(c, 0, 0, v, alpha(col, 0.65)));
    }
  }
}

export type DecorKind =
  | 'tree'
  | 'pine'
  | 'log'
  | 'shroom'
  | 'flowers'
  | 'bush'
  | 'stone'
  | 'lolly'
  | 'cane'
  | 'gumdrop'
  | 'cupcakeTree'
  | 'cookie'
  | 'icecream'
  | 'coral'
  | 'seaweed'
  | 'shell'
  | 'starfish'
  | 'fan'
  | 'rock'
  | 'crystal'
  | 'alien'
  | 'planet'
  | 'islet'
  | 'glowshroom'
  | 'moonrock';

interface DecorDef {
  kind: DecorKind;
  w: number;
  /** Tall things are sorted with the creatures so you can walk behind them. */
  tall: boolean;
  box: Box;
}

const flatBox: Box = { l: 34, r: 34, t: 40, b: 14 };
const tallBox: Box = { l: 60, r: 60, t: 136, b: 24 };
const midBox: Box = { l: 44, r: 44, t: 70, b: 14 };

const DECOR: Record<WorldId, DecorDef[]> = {
  woods: [
    { kind: 'tree', w: 3, tall: true, box: tallBox },
    { kind: 'pine', w: 2, tall: true, box: tallBox },
    { kind: 'log', w: 1.4, tall: true, box: { l: 56, r: 56, t: 44, b: 12 } },
    { kind: 'bush', w: 2, tall: true, box: midBox },
    { kind: 'shroom', w: 2, tall: false, box: flatBox },
    { kind: 'flowers', w: 5, tall: false, box: flatBox },
    { kind: 'stone', w: 1.6, tall: false, box: flatBox },
  ],
  sugar: [
    { kind: 'lolly', w: 3, tall: true, box: tallBox },
    { kind: 'cane', w: 2, tall: true, box: tallBox },
    { kind: 'cupcakeTree', w: 1.6, tall: true, box: tallBox },
    { kind: 'icecream', w: 1.4, tall: true, box: midBox },
    { kind: 'gumdrop', w: 4, tall: false, box: flatBox },
    { kind: 'cookie', w: 3, tall: false, box: flatBox },
  ],
  bay: [
    { kind: 'coral', w: 3, tall: true, box: midBox },
    { kind: 'seaweed', w: 3, tall: true, box: tallBox },
    { kind: 'fan', w: 2, tall: true, box: midBox },
    { kind: 'rock', w: 1.4, tall: true, box: midBox },
    { kind: 'shell', w: 3, tall: false, box: flatBox },
    { kind: 'starfish', w: 3, tall: false, box: flatBox },
  ],
  starfall: [
    { kind: 'crystal', w: 3, tall: true, box: tallBox },
    { kind: 'alien', w: 2.4, tall: true, box: tallBox },
    { kind: 'planet', w: 1, tall: true, box: tallBox },
    { kind: 'islet', w: 1.2, tall: true, box: tallBox },
    { kind: 'glowshroom', w: 3, tall: false, box: { l: 46, r: 36, t: 52, b: 18 } },
    { kind: 'moonrock', w: 3, tall: false, box: flatBox },
  ],
};

export const DECOR_CELL = 168;

export interface Decor {
  def: DecorDef;
  x: number;
  y: number;
  v: number;
  flip: boolean;
}

/** What stands in a map cell. The same cell always gives the same thing. */
export function decorAt(world: WorldId, cx: number, cy: number): Decor | null {
  if (cellHash(cx, cy, 1) > 0.62) return null;
  const list = DECOR[world];
  let total = 0;
  for (const d of list) total += d.w;
  let r = cellHash(cx, cy, 2) * total;
  let def = list[0];
  for (const d of list) {
    r -= d.w;
    if (r < 0) {
      def = d;
      break;
    }
  }
  const x = (cx + 0.15 + cellHash(cx, cy, 3) * 0.7) * DECOR_CELL;
  const y = (cy + 0.15 + cellHash(cx, cy, 4) * 0.7) * DECOR_CELL;
  // leave a clearing where the run starts
  if (def.tall && Math.hypot(x, y) < 120) return null;
  return { def, x, y, v: Math.floor(cellHash(cx, cy, 5) * 3), flip: cellHash(cx, cy, 6) > 0.5 };
}

const shadow = (c: Ctx, rx: number, ry = rx * 0.34, a = 0.22) => fill(c, E(3, 1, rx, ry), `rgba(40,20,60,${a})`);
const cloud = (list: number[][]) => {
  const p = new Path2D();
  for (const [x, y, r] of list) {
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, TAU);
  }
  return p;
};
/** One leafy clump: outline first, then each puff lit on its own. */
function leafy(c: Ctx, list: number[][], col: string) {
  stroke(c, cloud(list), shade(col, -0.62), 4);
  fill(c, cloud(list), shade(col, -0.16));
  clipTo(c, cloud(list), () => {
    for (const [x, y, r] of list) {
      const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
      g.addColorStop(0, shade(col, 0.4));
      g.addColorStop(0.55, col);
      g.addColorStop(1, alpha(shade(col, -0.12), 0));
      c.fillStyle = g;
      c.fill(E(x, y, r));
    }
    for (const [x, y, r] of list)
      for (let i = 0; i < 3; i++)
        at(c, x - r * 0.45 + i * r * 0.42, y - r * 0.4 + (i % 2) * r * 0.4, 0, () => stroke(c, `M${-r * 0.13} 0q${r * 0.13} ${r * 0.14} ${r * 0.26} 0`, alpha(shade(col, 0.55), 0.75), 1.8));
  });
}
/** v is 0, 1 or 2: a colour variation. */
export function drawDecor(c: Ctx, kind: DecorKind, v: number): void {
  switch (kind) {
    case 'tree': {
      const col = ['#55b948', '#86c93f', '#3fae66'][v];
      shadow(c, 36);
      form(c, P('M-9 -48C-7 -24 -9 -8 -19 1Q-10 0 -7 4Q-1 -1 4 4Q10 -1 20 1C10 -8 7 -24 9 -48Z'), '#a9693c', { y0: -48, y1: 4, s: 3.6, line: 2 });
      stroke(c, 'M-4 -40Q-4 -20 -9 -6M5 -38Q4 -22 8 -8', '#7c4826', 1.5);
      leafy(
        c,
        [
          [-25, -62, 22],
          [25, -62, 22],
          [0, -54, 22],
          [-16, -84, 23],
          [17, -84, 23],
          [0, -100, 21],
        ],
        col,
      );
      for (const [x, y] of [
        [-27, -60],
        [12, -56],
        [24, -78],
        [-8, -96],
      ]) {
        form(c, E(x, y, 3.6), v === 1 ? '#ffb53a' : '#f0485e', { y0: y - 4, y1: y + 4, s: 1.1, line: 1.1 });
      }
      for (const s of [-1, 1]) stroke(c, `M${s * 4.6 - 2.6} -27q2.6 2.6 5.2 0`, '#4a2818', 1.8);
      stroke(c, 'M-3 -20q3 3.4 6.4 0', '#4a2818', 1.8);
      for (const s of [-1, 1]) fill(c, E(s * 7, -21.6, 1.8, 1.2), 'rgba(255,130,110,.6)');
      break;
    }
    case 'pine': {
      const col = ['#3a9f5c', '#4db06c', '#2f9478'][v];
      shadow(c, 28);
      form(c, P('M-6 -22L-8 1Q0 4 8 1L6 -22Z'), '#8f5c38', { y0: -22, y1: 3, s: 2.2, line: 2 });
      for (let i = 0; i < 4; i++) {
        const w = 37 - i * 7.6,
          y = -13 - i * 23;
        form(
          c,
          P(
            `M0 ${y - 38}Q${w * 0.25} ${y - 14} ${w} ${y - 1}Q${w * 0.82} ${y + 7} ${w * 0.62} ${y + 1}Q${w * 0.42} ${y + 10} ${w * 0.2} ${y + 3}Q0 ${y + 11} ${-w * 0.2} ${y + 3}Q${-w * 0.42} ${y + 10} ${-w * 0.62} ${y + 1}Q${-w * 0.82} ${y + 7} ${-w} ${y - 1}Q${-w * 0.25} ${y - 14} 0 ${y - 38}Z`,
          ),
          shade(col, i * 0.07),
          { y0: y - 38, y1: y + 8, s: 3.4, line: 2 },
        );
        stroke(c, P(`M${-w * 0.45} ${y - 4}q3 3 6 0M${w * 0.1} ${y - 6}q3 3 6 0`), alpha(shade(col, 0.5), 0.6), 1.6);
      }
      break;
    }
    case 'bush': {
      const col = ['#5dbf50', '#4bb062', '#8ccc46'][v],
        b = ['#f0485e', '#6a7cf0', '#ffb03c'][v];
      shadow(c, 34, 9);
      leafy(
        c,
        [
          [-19, -12, 14],
          [19, -12, 14],
          [-9, -24, 14],
          [10, -24, 14],
          [0, -12, 14],
        ],
        col,
      );
      for (const [x, y] of [
        [-18, -16],
        [4, -28],
        [19, -13],
        [-3, -10],
        [10, -18],
      ])
        form(c, E(x, y, 3.8), b, { y0: y - 4, y1: y + 4, s: 1.2, line: 1.1 });
      break;
    }
    case 'flowers':
      for (const [x, y, i, s] of [
        [-16, 0, 0, 1],
        [5, 6, 1, 1.15],
        [17, -5, 2, 0.95],
        [-3, -11, 3, 0.85],
      ])
        at(
          c,
          x,
          y,
          0,
          () => {
            const col = ['#ffffff', '#ffd23f', '#ff8ac0', '#a98cff', '#ff8a5a'][(i + v * 2) % 5];
            tube(c, 'M0 0Q-1.4 -5 0 -10', '#58ab48', 1.6, 0.7);
            fill(c, P('M0 -3Q6 -8 9 -4Q5 0 0 -3Z'), '#62bb4e');
            for (let k = 0; k < 5; k++) at(c, 0, -12, (k / 5) * TAU, () => form(c, E(0, -4.2, 2.9, 3.6), col, { y0: -8, y1: 0, s: 0.9, line: 1 }));
            form(c, E(0, -12, 2.6), col === '#ffd23f' ? '#ff9a3c' : '#ffcc33', { y0: -15, y1: -9, s: 0.8, line: 0.9 });
          },
          s,
        );
      break;
    case 'lolly': {
      const col = ['#ff4f86', '#7a6aff', '#25b4e0'][v];
      shadow(c, 24);
      tube(c, 'M0 0V-58', '#fff6fa', 6, 1.6);
      const d = E(0, -90, 35);
      fill(c, d, '#fff6fa');
      clipTo(c, d, () => {
        for (let i = 0; i < 6; i++) at(c, 0, -90, (i / 6) * TAU, () => fill(c, P('M0 0C6 -14 22 -16 24 -38L48 -20C34 -6 20 -8 0 0Z'), col));
      });
      c.save();
      c.globalAlpha = 1;
      clipTo(c, d, () => {
        const q = new Path2D();
        q.rect(-99, -200, 198, 300);
        q.addPath(d, { e: -5, f: -6 });
        c.fillStyle = alpha(shade(col, -0.5), 0.35);
        c.fill(q, 'evenodd');
      });
      c.restore();
      stroke(c, d, shade(col, -0.55), 2.4);
      shine(c, -15, -108, 9, 4.6, 0.8);
      shine(c, -26, -94, 2.2, 4, 0.7, 0.2);
      at(c, 0, -52, 0, () => {
        for (const s of [-1, 1]) form(c, P(`M0 0C${s * 5} -10 ${s * 16} -11 ${s * 15} -1C${s * 16} 8 ${s * 6} 8 0 0Z`), '#ffd23f', { y0: -9, y1: 7, s: 1.6, line: 1.5 });
        form(c, E(0, 0, 3.6), '#ffd23f', { y0: -4, y1: 4, s: 1, line: 1.4 });
      });
      break;
    }
    case 'cupcakeTree': {
      const col = ['#ff94c6', '#8fe3c8', '#bd9bff'][v];
      shadow(c, 32);
      form(c, P('M-27 -44L-18 1Q0 7 18 1L27 -44Z'), '#f0b066', { y0: -44, y1: 5, s: 3.4, line: 2 });
      stroke(c, 'M-17 -42L-11.4 2M-6 -42L-4 4M6 -42L4 4M17 -42L11.4 2', '#c8803c', 1.6);
      for (const [y, w, h] of [
        [-46, 37, 15],
        [-63, 28, 14],
        [-79, 18, 13],
      ])
        form(
          c,
          P(
            `M${-w} ${y}C${-w} ${y - h * 1.3} ${w} ${y - h * 1.5} ${w} ${y - 2}C${w} ${y + h * 0.5} ${w * 0.6} ${y + h * 0.5} ${w * 0.4} ${y + h * 0.3}Q${w * 0.1} ${y + h * 0.9} ${-w * 0.2} ${y + h * 0.4}Q${-w * 0.5} ${y + h * 0.9} ${-w * 0.7} ${y + h * 0.4}Q${-w} ${y + h * 0.4} ${-w} ${y}Z`,
          ),
          col,
          { y0: y - h, y1: y + h * 0.7, s: 3, line: 2 },
        );
      form(c, E(1, -97, 7.6), '#f0405c', { y0: -105, y1: -89, s: 2, line: 1.7 });
      stroke(c, 'M1 -104Q2 -112 9 -114', '#5c9a3c', 2);
      for (const [x, y, r, col] of [[-26, -50, 0.5, '#fff'], [-10, -45, -0.4, '#ffe04a'], [8, -50, 1, '#4cc0f0'], [25, -46, -0.7, '#fff'], [-15, -66, -0.6, '#4cc0f0'], [2, -62, 0.3, '#fff'], [17, -67, 0.9, '#ffe04a'], [-6, -81, 0.4, '#ffe04a'], [9, -82, -0.5, '#fff']] as const) at(c, x, y, r, () => stroke(c, 'M-2.4 0H2.4', col, 2.6));
      break;
    }
    case 'gumdrop':
      shadow(c, 26, 7, 0.16);
      for (const [x, y, s, i] of [
        [-13, 0, 1.08, 0],
        [10, -2, 0.84, 1],
        [1, 6, 0.64, 2],
      ])
        at(
          c,
          x,
          y,
          0,
          () => {
            const col = ['#ff5f86', '#6fd85e', '#ffb836', '#57b2ff', '#b07cff'][(i + v * 2) % 5];
            const p = P('M-12 -1C-12 -24 12 -24 12 -1Q0 4 -12 -1Z');
            form(c, p, col, { y0: -19, y1: 2, s: 2.4, line: 1.5, rim: '#fff0b0' });
            for (const [a, b] of [
              [-6, -5],
              [0, -9],
              [5, -4],
              [7, -11],
              [-2, -2],
              [-7, -11],
              [2, -15],
            ])
              fill(c, E(a, b, 0.8), 'rgba(255,255,255,.85)');
            shine(c, -4.6, -13, 2.2, 3.4, 0.75, 0.4);
          },
          s,
        );
      break;
    case 'coral': {
      const col = ['#ff6a80', '#ff9a3e', '#cf6cf0'][v];
      shadow(c, 28);
      for (const d of ['M-5 0Q-13 -18 -11 -33M-11 -18Q-22 -22 -25 -32', 'M7 0Q16 -14 15 -38M15 -20Q25 -20 28 -31', 'M0 1Q-3 -28 2 -54M0 -28Q9 -36 10 -46M0 -24Q-8 -34 -8 -44']) {
        stroke(c, d, shade(col, -0.6), 13);
        stroke(c, d, shade(col, -0.1), 9.6);
        c.save();
        c.translate(-1.4, -1.4);
        stroke(c, d, alpha(shade(col, 0.42), 0.85), 4);
        c.restore();
      }
      for (const [x, y] of [
        [-11, -34],
        [-25, -33],
        [15, -39],
        [28, -32],
        [2, -55],
        [10, -47],
        [-8, -45],
      ]) {
        fill(c, E(x, y, 3.2), shade(col, 0.62));
        fill(c, E(x, y, 1.3), shade(col, -0.2));
      }
      form(c, E(-14, -1, 8, 4.6), '#f0dca8', { y0: -6, y1: 4, s: 1.2, line: 1.2 });
      break;
    }
    case 'seaweed': {
      const col = ['#37bf74', '#62c63e', '#25a896'][v];
      shadow(c, 24);
      for (const [x, h, s] of [
        [-15, 68, 1],
        [15, 78, 1],
        [0, 102, -1],
      ]) {
        const p = P(`M${x - 6} 1C${x - 18 * s} ${-h * 0.3} ${x + 12 * s} ${-h * 0.55} ${x - 3} ${-h}C${x + 24 * s} ${-h * 0.6} ${x - 4 * s} ${-h * 0.3} ${x + 8} 1Z`);
        form(c, p, shade(col, x ? -0.06 : 0.08), { y0: -h, y1: 0, s: 2.8, line: 1.8 });
        stroke(c, P(`M${x} -3C${x - 9 * s} ${-h * 0.3} ${x + 13 * s} ${-h * 0.55} ${x} ${-h * 0.86}`), alpha(shade(col, 0.5), 0.6), 1.7);
      }
      for (const [x, y, r] of [
        [-24, -52, 3],
        [25, -60, 3.6],
        [13, -96, 2.6],
      ]) {
        stroke(c, E(x, y, r), 'rgba(255,255,255,.75)', 1.2);
        shine(c, x - 1, y - 1, 0.9, 0.7, 0.9);
      }
      break;
    }
    case 'shell': {
      const col = ['#ff9fbe', '#ffcb84', '#bba0ff'][v];
      shadow(c, 20, 6, 0.18);
      const p = P('M-5 1L-8 4Q0 6 8 4L5 1C24 -4 22 -22 11 -22Q8 -27 0 -27Q-8 -27 -11 -22C-22 -22 -24 -4 -5 1Z');
      form(c, p, col, { y0: -26, y1: 5, s: 2.6, line: 1.6 });
      for (const x of [-12, -5, 2, 9]) {
        stroke(c, P(`M${x * 0.2 + 1} -1Q${x + 1} -8 ${x + 2} -20`), shade(col, -0.3), 1.5);
        stroke(c, P(`M${x * 0.2 - 0.6} -1Q${x - 1} -8 ${x} -20`), 'rgba(255,255,255,.4)', 1.2);
      }
      break;
    }
    case 'crystal': {
      const col = ['#4fd6ff', '#ff7ddc', '#a07eff'][v];
      const g = c.createRadialGradient(0, -34, 4, 0, -34, 56);
      g.addColorStop(0, alpha(col, 0.5));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      c.fillRect(-56, -92, 112, 116);
      for (const [x, h, w, r] of [
        [-13, 46, 9, -0.42],
        [14, 54, 10, 0.34],
        [-4, 64, 10, -0.1],
        [3, 86, 13, 0.06],
      ])
        at(c, x, 0, r, () => {
          const p = P(`M${-w * 0.7} 2L${-w} ${-h * 0.7}L${-w * 0.1} ${-h}L${w} ${-h * 0.74}L${w * 0.7} 2Z`);
          fill(c, p, col);
          clipTo(c, p, () => {
            fill(c, P(`M${-w} ${-h * 0.7}L${-w * 0.1} ${-h}L${-w * 0.2} ${-h * 0.6}L${-w * 0.3} 4H${-w}Z`), shade(col, 0.5));
            fill(c, P(`M${w} ${-h * 0.74}L${-w * 0.1} ${-h}L${-w * 0.2} ${-h * 0.6}L${w * 0.3} ${-h * 0.64}Z`), shade(col, 0.22));
            fill(c, P(`M${w * 1.1} ${-h * 0.74}L${w * 0.3} ${-h * 0.64}L${w * 0.24} 4H${w}Z`), shade(col, -0.26));
            fill(c, P(`M${-w} -9h${w * 2}v12h${-w * 2}Z`), alpha('#3a2a80', 0.3));
          });
          stroke(c, p, shade(col, -0.6), 1.9);
        });
      for (const [x, w] of [
        [-20, 9],
        [18, 10],
        [0, 12],
      ])
        form(c, E(x, 1, w, 4.6), '#7a68c4', { y0: -4, y1: 6, s: 1.2, line: 1.4 });
      sparkle(c, -6, -66, 6, '#fff');
      sparkle(c, 20, -46, 4, '#fff');
      break;
    }
    case 'alien': {
      const col = ['#66e896', '#f08cff', '#ffcf4a'][v];
      shadow(c, 24);
      for (const [x, h] of [
        [-12, 58],
        [13, 74],
        [0, 98],
      ]) {
        const tx = x * 1.8;
        tube(c, `M${x * 0.3} 0C${x * 2} ${-h * 0.4} ${-x} ${-h * 0.6} ${tx} ${-h + 12}`, '#4fbfa2', 5, 1.5);
        at(
          c,
          tx,
          -h + 4,
          x * 0.012,
          () => {
            for (let i = 0; i < 6; i++) at(c, 0, 0, (i / 6) * TAU + 0.3, () => form(c, E(0, -11, 4.4, 6), shade(col, -0.06), { y0: -17, y1: -5, s: 1.3, line: 1.3 }));
            form(c, E(0, 0, 10), col, { y0: -10, y1: 10, s: 2, line: 1.6 });
            fill(c, E(0.6, 0.6, 6.2, 6.6), '#fff');
            fill(c, E(1.4, 1, 3.8, 4.6), '#6a3ad8');
            fill(c, E(1.6, 1.2, 2, 2.6), '#1c1040');
            shine(c, 0, -1, 1.3, 1.1, 1);
          },
          0.92,
        );
      }
      for (const s of [-1, 1]) form(c, P(`M0 0C${s * 8} -12 ${s * 20} -10 ${s * 22} -3Q${s * 10} 4 0 0Z`), '#4fbfa2', { y0: -10, y1: 3, s: 1.6, line: 1.4 });
      break;
    }
    case 'glowshroom': {
      const col = ['#4fe2ff', '#ff8ae8', '#b2fb6c'][v];
      for (const [x, y, s] of [
        [-10, 0, 1.1],
        [11, -1, 0.8],
        [2, 7, 0.58],
      ])
        at(
          c,
          x,
          y,
          0,
          () => {
            const g = c.createRadialGradient(0, -16, 2, 0, -16, 28);
            g.addColorStop(0, alpha(col, 0.6));
            g.addColorStop(1, alpha(col, 0));
            c.fillStyle = g;
            c.fillRect(-28, -44, 56, 56);
            form(c, P('M-3 -15Q-3 -6 -5 1Q0 3 5 1Q3 -6 3 -15Z'), '#d9ceff', { y0: -15, y1: 2, s: 1.2, line: 1.3 });
            form(c, P('M-15 -13C-14 -24 -8 -31 0 -31C8 -31 14 -24 15 -13Q11 -10 7.6 -13Q4 -9.6 0 -13Q-4 -9.6 -7.6 -13Q-11 -10 -15 -13Z'), col, { y0: -31, y1: -11, s: 2.4, line: 1.4 });
            for (const [a, b, r] of [
              [-6, -20, 2.2],
              [3, -25, 2.6],
              [8.4, -18, 1.7],
            ])
              fill(c, E(a, b, r, r * 0.85), 'rgba(255,255,255,.85)');
          },
          s,
        );
      break;
    }
    case 'log': {
      shadow(c, 48, 10);
      form(c, P('M-36 -31H33C46 -31 46 1 33 1H-36Z'), '#b0764a', { y0: -31, y1: 1, s: 3.6, line: 2 });
      stroke(c, 'M-20 -22H4M-14 -9H16M14 -18H30M-24 -15H-12', '#7c4c2a', 1.5);
      form(c, E(-36, -15, 9.4, 16), '#f0cc98', { y0: -31, y1: 1, s: 1.8, line: 1.9 });
      stroke(c, E(-36, -15, 5.8, 10.4), '#c8945a', 1.5);
      stroke(c, E(-36, -15, 2.4, 4.8), '#c8945a', 1.3);
      form(c, P('M-24 -31Q-22 -36 -15 -35Q-8 -39 0 -35Q8 -39 14 -35Q24 -38 32 -32Q33 -27 28 -27Q24 -30 20 -26Q15 -30 10 -27Q5 -23 1 -28Q-6 -31 -10 -26Q-15 -30 -19 -27Q-24 -27 -24 -31Z'), '#7cc85a', {
        y0: -38,
        y1: -24,
        s: 1.6,
        line: 1.6,
      });
      mushroom2(c, 7, -35, 0.62, '#ff7a6a');
      mushroom2(c, 16, -34, 0.42, '#ff7a6a');
      break;
    }
    case 'shroom':
      shadow(c, 20, 6);
      mushroom2(c, -8, 0, 1, ['#f0525f', '#ffa03c', '#a06cf0'][v]);
      mushroom2(c, 11, 1, 0.68, ['#f0525f', '#ffa03c', '#a06cf0'][v]);
      break;
    case 'stone':
      shadow(c, 24, 7);
      form(c, P('M-22 -2C-24 -12 -16 -21 -6 -21C4 -21 11 -13 11 -3Q-6 3 -22 -2Z'), '#b4b0c8', { y0: -21, y1: 1, s: 3, line: 1.8 });
      form(c, P('M5 -1C4 -8 9 -13 14 -13C20 -13 23 -7 22 -1Q14 2 5 -1Z'), '#a5a0bc', { y0: -13, y1: 1, s: 1.8, line: 1.7 });
      stroke(c, 'M-4 -14L-1 -10L-4 -6', '#8a85a6', 1.3);
      form(c, P('M-18 -14Q-16 -22 -7 -22Q2 -22 4 -17Q1 -14 -2 -17Q-6 -13 -9 -17Q-13 -11 -18 -14Z'), '#7cc85a', { y0: -22, y1: -12, s: 1.2, line: 1.3 });
      for (const [x, y] of [
        [-12, -19],
        [-2, -20],
      ])
        fill(c, E(x, y, 1.5), '#ffffff');
      break;
    case 'cane': {
      const d = 'M0 -10V-74C0 -106 38 -106 38 -78';
      shadow(c, 20);
      stroke(c, d, '#7a2440', 18);
      stroke(c, d, '#ffffff', 14);
      c.save();
      c.setLineDash([11, 13]);
      c.lineCap = 'butt';
      c.lineWidth = 14;
      c.strokeStyle = ['#f0405c', '#35c070', '#c05af0'][v];
      c.stroke(P(d));
      c.restore();
      c.save();
      c.translate(3.6, 2);
      stroke(c, d, 'rgba(90,30,90,.16)', 5);
      c.translate(-7.4, -3.4);
      stroke(c, d, 'rgba(255,255,255,.7)', 2.6);
      c.restore();
      at(c, 0, -46, 0, () => {
        for (const s of [-1, 1]) form(c, P(`M0 0C${s * 5} -11 ${s * 18} -12 ${s * 17} -1C${s * 18} 9 ${s * 6} 9 0 0Z`), '#ffd23f', { y0: -10, y1: 8, s: 1.7, line: 1.5 });
        form(c, E(0, 0, 4), '#ffd23f', { y0: -4, y1: 4, s: 1, line: 1.4 });
      });
      form(c, P('M-24 1Q-25 -8 -16 -9Q-12 -15 -4 -12Q4 -17 10 -10Q20 -12 22 -3Q24 2 18 3H-18Q-23 3 -24 1Z'), '#fff6fb', { y0: -14, y1: 3, s: 2, line: 1.5 });
      break;
    }
    case 'icecream': {
      shadow(c, 20);
      const cone = P('M-15 -29L-1.6 2.4Q0 4.6 1.6 2.4L15 -29Z');
      form(c, cone, '#eaa856', { y0: -29, y1: 4, s: 2.8, line: 1.9 });
      clipTo(c, cone, () => stroke(c, 'M-16 -20L4 4M-12 -30L12 -2M0 -32L18 -10M16 -20L-4 4M12 -30L-12 -2M0 -32L-18 -10', '#bf7c34', 1.2));
      const a = ['#fff0d2', '#ffa9c6', '#a9ecd0'][v];
      form(c, P('M-19 -31C-21 -52 21 -52 19 -31Q18 -25 13 -28Q9 -22 4 -28Q-1 -22 -6 -28Q-11 -23 -14 -28Q-18 -25 -19 -31Z'), a, { y0: -48, y1: -24, s: 2.8, line: 1.9 });
      form(c, P('M-13 -48C-15 -66 16 -66 14 -48Q12 -43 7 -46Q2 -41 -3 -46Q-9 -42 -13 -48Z'), ['#ff94c6', '#8a5232', '#fff0d2'][v], { y0: -62, y1: -43, s: 2.4, line: 1.8 });
      form(c, E(3, -64.6, 4.8), '#f0405c', { y0: -70, y1: -60, s: 1.4, line: 1.4 });
      for (const [x, y, r, col] of [
        [-6, -57, 0.6, '#5ad0ff'],
        [6, -54, -0.5, '#ffe04a'],
        [0, -51, 1.2, '#7cf06a'],
      ] as const)
        at(c, x, y, r, () => stroke(c, 'M-2 0H2', col, 2));
      break;
    }
    case 'cookie': {
      shadow(c, 24, 8, 0.14);
      const p = P('M-21 -6C-21 -18 -8 -19 0 -18C6 -18 9 -17 11 -14Q15 -15 16 -11Q21 -10 21 -5C21 5 8 8 0 8C-10 8 -21 4 -21 -6Z');
      form(c, p, '#e0a058', { y0: -18, y1: 8, s: 2.6, line: 1.7 });
      for (const [x, y, r] of [
        [-11, -9, 3],
        [-1, -12, 2.6],
        [8, -6, 3],
        [-4, -2, 2.8],
        [4, 3, 2.4],
        [-14, 0, 2.2],
      ])
        form(c, E(x, y, r, r * 0.78), '#7a4428', { y0: y - r, y1: y + r, s: 0.8, line: 0.9 });
      break;
    }
    case 'starfish': {
      shadow(c, 19, 7, 0.14);
      const col = ['#ff8a48', '#ff6a90', '#ffc43c'][v];
      const p = new Path2D();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2 + 0.3;
        const q = (d: number, r: number): [number, number] => [Math.cos(a + d) * r, -6 + Math.sin(a + d) * r * 0.92];
        if (!i) p.moveTo(...q(-0.63, 9));
        p.quadraticCurveTo(...q(-0.16, 13), ...q(-0.13, 18.4));
        p.quadraticCurveTo(...q(0, 22), ...q(0.13, 18.4));
        p.quadraticCurveTo(...q(0.16, 13), ...q(0.63, 9));
      }
      p.closePath();
      form(c, p, col, { y0: -25, y1: 12, s: 2.4, line: 1.6 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2 + 0.3;
        for (const r of [6.5, 11, 15]) fill(c, E(Math.cos(a) * r, -6 + Math.sin(a) * r * 0.92, 1.7 - r * 0.06), 'rgba(255,255,255,.75)');
      }
      for (const s of [-1, 1]) stroke(c, `M${s * 3.4 - 1.6} -6.4q1.6 1.6 3.2 0`, shade(col, -0.6), 1.2);
      break;
    }
    case 'fan': {
      const col = ['#b070f0', '#ff7aa8', '#f0b830'][v];
      shadow(c, 26);
      const p = P('M-4 0C-20 -8 -40 -18 -38 -36C-38 -48 -30 -52 -24 -50C-22 -62 -12 -66 -6 -62C-2 -70 10 -69 12 -61C20 -64 28 -56 26 -48C36 -48 40 -38 38 -32C36 -16 18 -6 4 0Z');
      form(c, p, col, { y0: -66, y1: 0, s: 4, line: 2 });
      clipTo(c, p, () => {
        for (const [x, y] of [
          [-30, -38],
          [-16, -54],
          [0, -62],
          [16, -55],
          [31, -38],
        ]) {
          stroke(c, `M0 -2Q${x * 0.3} ${y * 0.6} ${x} ${y}`, shade(col, 0.45), 2.6);
          stroke(
            c,
            `M${x * 0.32} ${y * 0.52}Q${x * 0.8 - 4} ${y * 0.7} ${x - 9} ${y * 0.92}M${x * 0.32} ${y * 0.52}Q${x * 0.8 + 4} ${y * 0.7} ${x + 9} ${y * 0.92}`,
            alpha(shade(col, 0.45), 0.75),
            1.5,
          );
        }
      });
      form(c, E(0, 0, 11, 4.6), '#8aa4c0', { y0: -5, y1: 5, s: 1.3, line: 1.4 });
      break;
    }
    case 'rock':
      shadow(c, 34, 10);
      form(c, P('M-33 -2C-34 -20 -26 -38 -10 -39C6 -40 18 -24 18 -4Q-8 4 -33 -2Z'), '#7a9ab8', { y0: -39, y1: 2, s: 4.2, line: 2 });
      form(c, P('M6 0C5 -12 12 -22 20 -22C30 -22 35 -10 33 -1Q20 4 6 0Z'), '#6a8aa8', { y0: -22, y1: 2, s: 2.8, line: 1.9 });
      stroke(c, 'M-14 -28L-8 -21L-12 -13M2 -20L6 -15', '#557694', 1.5);
      form(c, P('M-28 -22Q-26 -36 -12 -39Q-4 -40 2 -36Q-2 -32 -6 -35Q-10 -28 -15 -32Q-20 -24 -28 -22Z'), '#4fbf8a', { y0: -39, y1: -22, s: 1.4, line: 1.4 });
      for (const [x, y, r, col] of [
        [24, -20, 4.4, '#ff8ab0'],
        [17, -23, 3, '#ffd23f'],
        [-20, -8, 3, '#ff8ab0'],
      ] as const) {
        for (let i = 0; i < 6; i++) fill(c, E(x + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r * 0.9, r * 0.46), shade(col, -0.25));
        form(c, E(x, y, r * 0.8), col, { y0: y - r, y1: y + r, s: 0.8, line: 0.9 });
      }
      break;
    case 'planet': {
      const col = ['#ff8a5a', '#4fc0ff', '#f0c840'][v];
      shadow(c, 32, 8, 0.28);
      at(c, 0, -74, -0.25, () => {
        const ring = (from: number, to: number) => {
          for (const [w, k] of [
            [9, '#6a5030'],
            [6.4, '#ffe2a0'],
            [1.6, '#c89a50'],
          ] as const) {
            c.beginPath();
            c.ellipse(0, 0, 50, 13, 0, from, to);
            c.lineWidth = w;
            c.lineCap = 'butt';
            c.strokeStyle = k;
            c.stroke();
          }
        };
        ring(Math.PI, TAU);
        const d = E(0, 0, 31);
        form(c, d, col, { y0: -31, y1: 31, s: 6, line: 0 });
        clipTo(c, d, () => {
          for (const [y, w] of [
            [-15, 6],
            [-2, 4],
            [9, 7],
            [21, 4],
          ])
            stroke(c, `M-34 ${y}Q0 ${y + 9} 34 ${y}`, alpha(shade(col, 0.45), 0.55), w);
          fill(c, E(13, 9, 6, 3.6, 0.2), alpha(shade(col, -0.35), 0.55));
        });
        stroke(c, d, shade(col, -0.6), 2);
        ring(0, Math.PI);
        shine(c, -11, -17, 7, 3.4, 0.65);
        sparkle(c, 27, -27, 5, '#ffffff');
      });
      break;
    }
    case 'islet':
      shadow(c, 36, 10, 0.3);
      c.translate(0, -34);
      form(c, P('M-42 -16Q-32 -3 -22 2L-16 12L-9 10L-2 26L6 11L13 13L20 2Q34 -4 42 -16Z'), '#7a64b8', { y0: -16, y1: 26, s: 3.4, line: 2 });
      stroke(c, 'M-18 -2L-12 4M4 -2L2 10M20 -6L14 2', '#54408e', 1.5);
      form(c, P('M-42 -17C-40 -31 40 -31 42 -17Q40 -9 32 -12Q27 -5 20 -11Q13 -4 6 -10Q-1 -3 -9 -10Q-16 -5 -22 -11Q-30 -6 -34 -12Q-41 -10 -42 -17Z'), '#5fe0b0', { y0: -29, y1: -6, s: 2.2, line: 1.9 });
      for (const [x, col, h, r] of [
        [-19, '#ff7ddc', 24, -0.14],
        [22, '#ffd83a', 20, 0.16],
        [3, '#4fd6ff', 36, 0.02],
      ] as const)
        at(c, x, -16, r, () => {
          const p = P(`M-5 2L-6.4 ${-h * 0.62}L-0.8 ${-h}L6.4 ${-h * 0.66}L5 2Z`);
          fill(c, p, col);
          clipTo(c, p, () => {
            fill(c, P(`M-7 ${-h * 0.62}L-0.8 ${-h}L-1 ${-h * 0.5}L-2 3H-7Z`), shade(col, 0.5));
            fill(c, P(`M7 ${-h * 0.66}L2 ${-h * 0.56}L2 3H7Z`), shade(col, -0.26));
          });
          stroke(c, p, shade(col, -0.6), 1.5);
        });
      sparkle(c, 8, -48, 4.4, '#ffffff');
      break;
    case 'moonrock':
      shadow(c, 24, 7, 0.25);
      form(c, P('M-22 -3C-22 -14 -14 -20 -4 -20C6 -20 13 -13 13 -3Q-4 3 -22 -3Z'), '#8a7cc8', { y0: -20, y1: 1, s: 3, line: 1.8 });
      form(c, P('M6 0C6 -7 10 -11 14 -11C20 -11 22 -5 21 0Q14 2 6 0Z'), '#9a8cd8', { y0: -11, y1: 1, s: 1.6, line: 1.5 });
      for (const [x, y, r] of [
        [-10, -12, 3.4],
        [2, -8, 2.4],
        [-14, -5, 1.8],
        [14, -6, 1.6],
      ]) {
        fill(c, E(x, y, r, r * 0.74), '#5f50a0');
        stroke(c, `M${x - r} ${y + r * 0.3}Q${x} ${y + r} ${x + r} ${y + r * 0.3}`, 'rgba(210,195,255,.6)', 0.9);
      }
      break;
  }
}

function mushroom2(c: Ctx, x: number, y: number, k: number, col: string): void {
  at(
    c,
    x,
    y,
    0,
    () => {
      form(c, P('M-4.6 -15Q-4 -6 -6 0.6Q0 3 6 0.6Q4 -6 4.6 -15Z'), '#fff0d8', { y0: -15, y1: 2, s: 1.4, line: 1.4 });
      form(c, P('M-14 -13Q0 -17.6 14 -13Q0 -8.6 -14 -13Z'), '#ffd9b8', { y0: -15, y1: -9, s: 0.7, line: 1.1 });
      const cap = P('M-15.6 -13C-16 -34 16 -34 15.6 -13Q0 -17 -15.6 -13Z');
      form(c, cap, col, { y0: -29, y1: -13, s: 2.4, line: 1.5 });
      clipTo(c, cap, () => {
        for (const [a, b, r] of [
          [-8, -18, 3],
          [2, -23.6, 3.4],
          [10, -17.6, 2.4],
        ])
          fill(c, E(a, b, r, r * 0.85), '#fffaf0');
      });
      shine(c, -6.4, -24.6, 2.8, 1.2, 0.6);
    },
    k,
  );
}

/** The helpful thing on the ground. `t` in seconds, `used` while it recharges. */
export function drawFeature(c: Ctx, kind: 'boost' | 'heal' | 'magnet', t: number, used: boolean): void {
  const pulse = used ? 0 : 0.5 + Math.sin(t * 4) * 0.5;
  c.save();
  c.globalAlpha = used ? 0.45 : 1;
  fill(c, E(0, 2, 34, 12), 'rgba(40,20,60,.2)');
  if (kind === 'boost') {
    stroke(c, E(0, 2, 38 + pulse * 7, 14 + pulse * 3), alpha('#ffffff', 0.35 + pulse * 0.4), 3);
    form(c, P('M-13 -10Q-11 -2 -15 3Q0 8 15 3Q11 -2 13 -10Z'), '#fff0d8', { y0: -10, y1: 6, s: 2.4, line: 1.7 });
    at(c, 0, -10, 0, () => {
      c.scale(1 + pulse * 0.05, 1 - pulse * 0.08);
      form(c, P('M-33 3C-34 -19 34 -19 33 3Q18 12 0 12T-33 3Z'), '#ff8a3c', { y0: -14, y1: 12, s: 3.4, line: 2 });
      for (const [x, y, r] of [
        [-18, -2, 5],
        [0, -7, 5.4],
        [18, -2, 4.8],
        [5, 5, 3.4],
        [-9, 6, 2.4],
      ])
        fill(c, E(x, y, r, r * 0.55), '#fffaf0');
      shine(c, -12, -9.4, 6, 1.8, 0.6, -0.2);
    });
    const u = pulse * 5;
    stroke(c, `M-8 ${-25 - u}L0 ${-31 - u}L8 ${-25 - u}M-8 ${-34 - u}L0 ${-40 - u}L8 ${-34 - u}`, '#b0521c', 6.4);
    stroke(c, `M-8 ${-25 - u}L0 ${-31 - u}L8 ${-25 - u}M-8 ${-34 - u}L0 ${-40 - u}L8 ${-34 - u}`, '#ffffff', 3.8);
  } else if (kind === 'heal') {
    const open = used ? 0.1 : 0.75 + pulse * 0.15;
    if (!used) {
      const g = c.createRadialGradient(0, -14, 2, 0, -14, 40);
      g.addColorStop(0, 'rgba(255,255,255,.9)');
      g.addColorStop(1, 'rgba(255,200,230,0)');
      c.fillStyle = g;
      c.fillRect(-40, -54, 80, 70);
    }
    at(c, 0, -8, 0, () => {
      c.scale(1, open);
      const p = P('M-33 1C-40 -20 -30 -34 -22 -33Q-18 -42 -9 -39Q0 -46 9 -39Q18 -42 22 -33C30 -34 40 -20 33 1Q0 8 -33 1Z');
      form(c, p, '#ff9cc6', { y0: -42, y1: 4, s: 3.4, line: 2 });
      stroke(c, 'M-10 0Q-18 -16 -22 -29M-4 0Q-8 -18 -9 -35M4 0Q8 -18 9 -35M10 0Q18 -16 22 -29', 'rgba(255,255,255,.7)', 2.4);
      fill(c, E(0, -3, 24, 7), 'rgba(160,40,100,.28)');
    });
    if (!used) {
      form(c, E(0, -10, 9.8), '#eaf4ff', { y0: -20, y1: 0, s: 2.4, line: 1.5, rim: '#ffc8ec' });
      shine(c, -3.4, -13.6, 2.6, 1.7, 1);
      sparkle(c, 8, -20, 4 + pulse * 3, '#ffffff');
    }
    form(c, P('M-34 -7Q-26 -2 -17 -5Q-9 0 0 -4Q9 0 17 -5Q26 -2 34 -7C32 14 -32 14 -34 -7Z'), '#ff86b8', { y0: -7, y1: 10, s: 2.6, line: 2 });
    stroke(c, 'M-20 0Q-15 6 -10 8M-6 1L-4 8M6 1L4 8M20 0Q15 6 10 8', 'rgba(255,255,255,.5)', 1.8);
  } else {
    stroke(c, E(0, 0, 36 + pulse * 6, 14 + pulse * 2.4), alpha('#ffe04a', 0.4 + pulse * 0.5), 3);
    form(c, P('M-32 -4V2C-32 16 32 16 32 2V-4Z'), '#4f40c8', { y0: -4, y1: 14, s: 2, line: 2 });
    form(c, E(0, -4, 32, 12.4), '#7466f4', { y0: -16, y1: 8, s: 2.4, line: 1.9 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      fill(c, E(Math.cos(a) * 26, -4 + Math.sin(a) * 9.6, 1.9, 1.3), used ? '#5a4cd0' : '#bff4ff');
    }
    c.save();
    c.translate(0, -5);
    c.scale(1, 0.42);
    puffyStar(c, 0, 0, 20, '#ffe04a', used ? 0 : t);
    c.restore();
  }
  c.restore();
}

/** Colours for the strokes that make up the chocolate river, from the bank inwards. */
export const RIVER = [
  { w: 112, col: '#fff0f6' },
  { w: 98, col: '#6a3820' },
  { w: 88, col: '#8a5232' },
  { w: 52, col: mix('#8a5232', '#c88a5a', 0.35) },
] as const;
