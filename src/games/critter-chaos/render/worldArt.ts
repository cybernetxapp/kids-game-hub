import { worldById, type WorldId } from '../data/worlds';
import { cellHash, Rng } from '../engine/rng';
import { alpha, ball, flat, line, mix, puffyStar, shade, shape, shine, starPath, TAU, type Ctx } from './kit';
import type { Box } from './sprites';

/** Ground, scenery and the helpful things on the floor of each world. */

export const TILE = 512;

/** One seamless square of ground (drawn so that everything wraps round the edges). */
export function drawGround(c: Ctx, world: WorldId): void {
  const { ground, ground2 } = worldById(world).colors;
  const rng = new Rng(77 + world.length * 31);
  c.fillStyle = ground;
  c.fillRect(0, 0, TILE, TILE);
  const wrap = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const ox of [-TILE, 0, TILE]) for (const oy of [-TILE, 0, TILE]) {
      if (x + ox > -r && x + ox < TILE + r && y + oy > -r && y + oy < TILE + r) draw(x + ox, y + oy);
    }
  };
  // big soft patches
  for (let i = 0; i < 16; i++) {
    const r = rng.range(50, 130);
    const col = i % 3 ? ground2 : shade(ground, 0.16);
    const a = world === 'starfall' ? 0.5 : 0.42;
    const sq = rng.range(0.6, 0.9);
    wrap(rng.next() * TILE, rng.next() * TILE, r, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, alpha(col, a));
      g.addColorStop(0.7, alpha(col, a * 0.7));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, r, r * sq, 0, 0, TAU);
      c.fill();
    });
  }
  for (let i = 0; i < 90; i++) {
    const x0 = rng.next() * TILE;
    const y0 = rng.next() * TILE;
    const v = rng.next();
    const k = rng.int(6);
    wrap(x0, y0, 16, (x, y) => {
      if (world === 'woods') {
        const col = v < 0.5 ? shade(ground, -0.14) : shade(ground, 0.28);
        line(c, alpha(col, 0.55), 2, () => {
          for (const d of [-4, 0, 4]) {
            c.moveTo(x + d, y);
            c.quadraticCurveTo(x + d * 1.3, y - 4, x + d * 1.9, y - 7 - v * 3);
          }
        });
      } else if (world === 'sugar') {
        c.save();
        c.translate(x, y);
        c.rotate(v * 6.28);
        flat(c, alpha(['#ff6a9a', '#ffffff', '#7ad0ff', '#ffe04a', '#a6ec7a', '#c79aff'][k], 0.8), () => c.roundRect(-5, -1.6, 10, 3.2, 1.6));
        c.restore();
      } else if (world === 'bay') {
        if (v < 0.35) line(c, 'rgba(255,255,255,.13)', 3, () => {
          c.moveTo(x - 14, y);
          c.quadraticCurveTo(x - 7, y - 6, x, y);
          c.quadraticCurveTo(x + 7, y + 6, x + 14, y);
        });
        else flat(c, v < 0.7 ? 'rgba(255,240,200,.28)' : alpha(shade(ground, -0.2), 0.35), () => c.ellipse(x, y, 2.4 + v * 2, 1.6 + v, 0, 0, TAU));
      } else if (v < 0.25) {
        flat(c, alpha(shade(ground, -0.25), 0.4), () => c.ellipse(x, y, 11 + k, 6 + k * 0.5, 0, 0, TAU));
        flat(c, alpha(shade(ground, 0.2), 0.3), () => c.ellipse(x, y + 1.5, 9 + k, 4.4 + k * 0.4, 0, 0, TAU));
      } else flat(c, alpha(['#ffffff', '#ffe9a0', '#a0e8ff', '#ffb0f0'][k % 4], 0.35 + v * 0.4), () => starPath(c, x, y, 1.6 + v * 2, 0.35, 4));
    });
  }
}

export type DecorKind =
  | 'tree' | 'pine' | 'log' | 'shroom' | 'flowers' | 'bush' | 'stone'
  | 'lolly' | 'cane' | 'gumdrop' | 'cupcakeTree' | 'cookie' | 'icecream'
  | 'coral' | 'seaweed' | 'shell' | 'starfish' | 'fan' | 'rock'
  | 'crystal' | 'alien' | 'planet' | 'islet' | 'glowshroom' | 'moonrock';

interface DecorDef {
  kind: DecorKind;
  w: number;
  /** Tall things are sorted with the creatures so you can walk behind them. */
  tall: boolean;
  box: Box;
}

const flatBox: Box = { l: 34, r: 34, t: 40, b: 14 };
const tallBox: Box = { l: 56, r: 56, t: 136, b: 16 };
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
    { kind: 'glowshroom', w: 3, tall: false, box: flatBox },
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

const shadow = (c: Ctx, rx: number, ry = rx * 0.34, a = 0.2) => flat(c, `rgba(40,20,60,${a})`, () => c.ellipse(0, 0, rx, ry, 0, 0, TAU));

/** v is 0, 1 or 2: a colour variation. */
export function drawDecor(c: Ctx, kind: DecorKind, v: number): void {
  switch (kind) {
    case 'tree': {
      const col = ['#5cb84a', '#7cc445', '#46a860'][v];
      shadow(c, 34);
      shape(c, 0, -22, 16, '#a8693c', () => {
        c.moveTo(-10, 0);
        c.quadraticCurveTo(-6, -22, -8, -46);
        c.lineTo(8, -46);
        c.quadraticCurveTo(6, -22, 12, 0);
        c.quadraticCurveTo(0, 4, -10, 0);
      }, 2);
      for (const [x, y, r, k] of [[-22, -62, 25, -0.1], [22, -62, 25, -0.1], [0, -54, 25, -0.04], [0, -88, 30, 0.08]] as const) ball(c, x, y, r, r * 0.9, shade(col, k), 2);
      for (const [x, y, r] of [[-12, -98, 6], [8, -78, 5], [-24, -66, 5], [22, -72, 4.4]]) flat(c, alpha(shade(col, 0.5), 0.5), () => c.ellipse(x, y, r, r * 0.6, -0.4, 0, TAU));
      // a sleepy giggling face
      line(c, '#5a3420', 2, () => {
        c.arc(-4, -27, 2.6, 0.2, 2.9);
        c.moveTo(7, -26.4);
        c.arc(4.6, -27, 2.6, 0.2, 2.9);
        c.moveTo(3, -19);
        c.arc(0.4, -20, 3, 0.2, 2.9);
      });
      break;
    }
    case 'pine': {
      const col = ['#3fa05a', '#4fae6a', '#3a9470'][v];
      shadow(c, 26);
      shape(c, 0, -8, 9, '#8a5a38', () => c.roundRect(-6, -20, 12, 21, 3), 2);
      for (let i = 0; i < 4; i++) {
        const w = 36 - i * 7;
        const y = -14 - i * 24;
        shape(c, 0, y - 12, w, shade(col, i * 0.07), () => {
          c.moveTo(-w, y);
          c.quadraticCurveTo(-w * 0.3, y - 16, 0, y - 38);
          c.quadraticCurveTo(w * 0.3, y - 16, w, y);
          c.quadraticCurveTo(w * 0.5, y + 7, w * 0.33, y);
          c.quadraticCurveTo(0, y + 8, -w * 0.33, y);
          c.quadraticCurveTo(-w * 0.5, y + 7, -w, y);
        }, 2);
      }
      break;
    }
    case 'log':
      shadow(c, 46, 10);
      shape(c, 0, -16, 34, '#b0764a', () => {
        c.moveTo(-36, -30);
        c.lineTo(34, -30);
        c.bezierCurveTo(46, -30, 46, 0, 34, 0);
        c.lineTo(-36, 0);
        c.closePath();
      }, 2);
      ball(c, -36, -15, 9, 15, '#f0cc98', 2);
      line(c, '#c8945a', 1.8, () => {
        c.ellipse(-36, -15, 5.4, 9.6, 0, 0, TAU);
        c.moveTo(-34, -15);
        c.ellipse(-36, -15, 2, 4, 0, 0, TAU);
      });
      for (const [x, w] of [[-12, 16], [10, 14], [22, 12]]) flat(c, '#7cc85a', () => c.ellipse(x, -30, w, 5, 0, 0, TAU));
      flat(c, '#ff7a6a', () => c.ellipse(6, -37, 7, 5, 0, Math.PI, 0));
      line(c, '#fff0d8', 4, () => {
        c.moveTo(6, -36);
        c.lineTo(6, -31);
      });
      break;
    case 'bush': {
      const col = ['#63c255', '#54b468', '#8acc4c'][v];
      shadow(c, 32, 9);
      for (const [x, y, r] of [[-18, -14, 17], [18, -13, 16], [0, -22, 20]]) ball(c, x, y, r, r * 0.85, col, 2);
      for (const [x, y] of [[-16, -18], [4, -28], [18, -14], [-2, -12], [10, -20]]) {
        ball(c, x, y, 3.8, 3.8, ['#f0485e', '#6a7cf0', '#ffb03c'][v], 1);
        shine(c, x - 1.2, y - 1.4, 1, 0.8, 0.9);
      }
      break;
    }
    case 'shroom':
      shadow(c, 18, 6);
      for (const [x, s] of [[-8, 1], [11, 0.65]]) {
        c.save();
        c.translate(x, 0);
        c.scale(s, s);
        shape(c, 0, -8, 8, '#fff0d8', () => c.roundRect(-5, -15, 10, 16, 4), 1.5);
        shape(c, 0, -18, 14, ['#f0626a', '#ffa03c', '#a87cf0'][v], () => {
          c.moveTo(-15, -13);
          c.bezierCurveTo(-15, -32, 15, -32, 15, -13);
          c.quadraticCurveTo(0, -9, -15, -13);
        }, 1.6);
        for (const [a, b, r] of [[-6, -19, 2.6], [3, -22, 3], [8, -16, 2]]) flat(c, '#fffaf0', () => c.arc(a, b, r, 0, TAU));
        c.restore();
      }
      break;
    case 'flowers':
      for (const [x, y, i] of [[-16, -2, 0], [4, 4, 1], [16, -8, 2], [-4, -14, 1]]) {
        const col = ['#ffffff', '#ffd23f', '#ff8ac0', '#a98cff', '#ff8a5a'][(i + v * 2) % 5];
        line(c, '#4f9a44', 2, () => {
          c.moveTo(x, y);
          c.lineTo(x, y - 8);
        });
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU;
          flat(c, col, () => c.arc(x + Math.cos(a) * 3.4, y - 10 + Math.sin(a) * 3, 2.9, 0, TAU));
        }
        flat(c, col === '#ffd23f' ? '#ff9a3c' : '#ffd23f', () => c.arc(x, y - 10, 2.3, 0, TAU));
      }
      break;
    case 'stone':
      shadow(c, 22, 7);
      ball(c, -5, -9, 16, 11, '#b8b4c8', 1.8);
      ball(c, 12, -5, 9, 7, '#a8a4bc', 1.8);
      shine(c, -10, -14, 5, 2.4, 0.5);
      flat(c, '#7cc85a', () => c.ellipse(-6, -18.5, 9, 3, 0, 0, TAU));
      break;

    case 'lolly': {
      const col = ['#ff5a8a', '#7a6aff', '#2fb8e0'][v];
      shadow(c, 22);
      line(c, shade('#f0e8f8', -0.3), 9, () => {
        c.moveTo(0, 0);
        c.lineTo(0, -60);
      });
      line(c, '#fffafc', 6, () => {
        c.moveTo(0, 0);
        c.lineTo(0, -60);
      });
      ball(c, 0, -90, 36, 36, col, 2.4);
      line(c, 'rgba(255,255,255,.85)', 6, () => {
        for (let i = 0; i < 62; i++) {
          const a = i * 0.25;
          const r = i * 0.52;
          if (i) c.lineTo(Math.cos(a) * r, -90 + Math.sin(a) * r);
          else c.moveTo(0, -90);
        }
      });
      shine(c, -14, -108, 9, 5, 0.6);
      break;
    }
    case 'cane': {
      const path = () => {
        c.moveTo(0, -2);
        c.lineTo(0, -74);
        c.bezierCurveTo(0, -106, 38, -106, 38, -78);
      };
      shadow(c, 18);
      line(c, shade('#ff5a6e', -0.5), 18, path);
      line(c, '#ffffff', 14, path);
      c.save();
      c.setLineDash([11, 13]);
      c.lineCap = 'butt';
      c.beginPath();
      path();
      c.lineWidth = 14;
      c.strokeStyle = ['#f0485e', '#43c46b', '#f0485e'][v];
      c.stroke();
      c.restore();
      line(c, 'rgba(255,255,255,.6)', 3, () => {
        c.moveTo(-3, -8);
        c.lineTo(-3, -72);
      });
      ball(c, -12, -5, 11, 8, '#ffffff', 1.5);
      ball(c, 10, -4, 12, 8, '#fff2f8', 1.5);
      break;
    }
    case 'cupcakeTree': {
      shadow(c, 30);
      shape(c, 0, -20, 24, '#e8a860', () => {
        c.moveTo(-26, -44);
        c.lineTo(-18, 0);
        c.quadraticCurveTo(0, 5, 18, 0);
        c.lineTo(26, -44);
      }, 2);
      line(c, shade('#e8a860', -0.25), 2, () => {
        for (const x of [-12, 0, 12]) {
          c.moveTo(x * 1.4, -42);
          c.lineTo(x, 0);
        }
      });
      const col = ['#ff9ccc', '#a8e8d0', '#c8a8ff'][v];
      for (const [y, rx, ry] of [[-48, 36, 14], [-66, 27, 13], [-82, 17, 11]]) ball(c, 0, y, rx, ry, col, 2);
      ball(c, 2, -97, 8, 8, '#f0485e', 1.8);
      for (let i = 0; i < 12; i++) flat(c, ['#ffffff', '#ffe04a', '#5ac8ff'][i % 3], () => c.arc(-26 + ((i * 17) % 54), -46 - ((i * 11) % 34), 2, 0, TAU));
      break;
    }
    case 'icecream':
      shadow(c, 18);
      shape(c, 0, -14, 14, '#e8a860', () => {
        c.moveTo(-14, -28);
        c.lineTo(0, 4);
        c.lineTo(14, -28);
      }, 2);
      ball(c, 0, -36, 18, 15, ['#fff4e0', '#ffb0c8', '#b8f0d8'][v], 2);
      ball(c, 1, -53, 13, 12, ['#ff9ccc', '#8a5232', '#fff4e0'][v], 2);
      ball(c, 3, -65, 4.6, 4.6, '#f0485e', 1.4);
      break;
    case 'gumdrop':
      shadow(c, 24, 7, 0.14);
      for (const [x, y, s, i] of [[-12, 0, 1, 0], [9, -3, 0.78, 1], [2, 5, 0.6, 2]]) {
        const col = ['#ff6a8a', '#7cdc6a', '#ffc03c', '#6ab8ff', '#b88cff'][(i + v * 2) % 5];
        shape(c, x, y - 9 * s, 14 * s, col, () => {
          c.moveTo(x - 12 * s, y);
          c.bezierCurveTo(x - 12 * s, y - 25 * s, x + 12 * s, y - 25 * s, x + 12 * s, y);
          c.quadraticCurveTo(x, y + 4 * s, x - 12 * s, y);
        }, 1.5);
        shine(c, x - 4 * s, y - 12 * s, 2.6 * s, 4 * s, 0.6, 0.3);
      }
      break;
    case 'cookie':
      shadow(c, 22, 8, 0.14);
      ball(c, 0, -5, 21, 13, '#e0a060', 1.8);
      for (const [x, y] of [[-10, -8], [0, -12], [9, -7], [-3, -2], [7, 0], [-13, -2]]) flat(c, '#7a4428', () => c.ellipse(x, y, 2.8, 2, 0, 0, TAU));
      break;

    case 'coral': {
      const col = ['#ff7a8a', '#ffa04a', '#d87af0'][v];
      shadow(c, 26);
      for (const [x, h, b] of [[-14, 34, -14], [0, 54, 4], [15, 40, 13], [7, 26, 24], [-6, 24, -26]]) {
        for (const [w, cc] of [[13, shade(col, -0.45)], [9.6, col]] as const) line(c, cc, w, () => {
          c.moveTo(x * 0.4, -2);
          c.quadraticCurveTo(x * 0.6, -h * 0.6, b, -h);
        });
      }
      for (const [x, y] of [[-14, -34], [4, -54], [13, -40], [24, -26], [-26, -24]]) flat(c, shade(col, 0.5), () => c.arc(x - 1, y - 1.5, 2.8, 0, TAU));
      break;
    }
    case 'seaweed': {
      const col = ['#3fc47a', '#58c84a', '#2fae9a'][v];
      shadow(c, 22);
      for (const [x, h, s] of [[-14, 70, 1], [0, 100, -1], [14, 78, 1]]) shape(c, x, -h / 2, h * 0.4, shade(col, x ? -0.08 : 0.1), () => {
        c.moveTo(x - 6, 0);
        c.bezierCurveTo(x - 16 * s, -h * 0.35, x + 12 * s, -h * 0.6, x - 3, -h);
        c.bezierCurveTo(x + 22 * s, -h * 0.6, x - 4 * s, -h * 0.3, x + 7, 0);
      }, 1.8);
      break;
    }
    case 'fan': {
      const col = ['#b87af0', '#ff8ab0', '#f0c040'][v];
      shadow(c, 24);
      shape(c, 0, -32, 30, col, () => {
        c.moveTo(0, 0);
        c.bezierCurveTo(-46, -14, -42, -60, -20, -56);
        c.bezierCurveTo(-14, -70, 14, -70, 20, -56);
        c.bezierCurveTo(42, -60, 46, -14, 0, 0);
      }, 2);
      line(c, alpha(shade(col, 0.6), 0.75), 2.2, () => {
        for (const [x, y] of [[-28, -40], [-14, -52], [0, -58], [14, -52], [28, -40]]) {
          c.moveTo(0, -3);
          c.quadraticCurveTo(x * 0.3, y * 0.6, x, y);
        }
      });
      break;
    }
    case 'rock':
      shadow(c, 32, 10);
      ball(c, -8, -18, 24, 20, '#7a9ab8', 2);
      ball(c, 18, -10, 15, 12, '#6a8aa8', 2);
      ball(c, -8, -38, 4, 4, '#ff8ab0', 1.2);
      ball(c, 2, -36, 3, 3, '#ffd23f', 1.2);
      shine(c, -16, -28, 6, 3, 0.4);
      break;
    case 'shell': {
      const col = ['#ffb0c8', '#ffd8a0', '#c8b0ff'][v];
      shadow(c, 18, 6, 0.16);
      shape(c, 0, -8, 16, col, () => {
        c.moveTo(0, 2);
        c.bezierCurveTo(-24, -4, -18, -22, 0, -22);
        c.bezierCurveTo(18, -22, 24, -4, 0, 2);
      }, 1.7);
      line(c, shade(col, -0.24), 1.7, () => {
        for (const x of [-11, -4, 4, 11]) {
          c.moveTo(x * 0.1, 0);
          c.quadraticCurveTo(x * 0.8, -8, x, -18);
        }
      });
      break;
    }
    case 'starfish':
      shadow(c, 17, 7, 0.14);
      puffyStar(c, 0, -5, 17, ['#ff9a5a', '#ff7a9a', '#ffd05a'][v], 0.3);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2 + 0.3;
        flat(c, 'rgba(255,255,255,.65)', () => c.arc(Math.cos(a) * 7, -5 + Math.sin(a) * 7, 1.6, 0, TAU));
      }
      break;

    case 'crystal': {
      const col = ['#5ae0ff', '#ff8ae2', '#a98cff'][v];
      const g = c.createRadialGradient(0, -30, 4, 0, -30, 54);
      g.addColorStop(0, alpha(col, 0.45));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      c.fillRect(-55, -90, 110, 104);
      for (const [x, h, w, r] of [[-16, 44, 9, -0.35], [16, 50, 10, 0.3], [0, 82, 14, 0]]) {
        c.save();
        c.rotate(r);
        shape(c, x * 0.5, -h / 2, h * 0.5, col, () => {
          c.moveTo(x * 0.5 - w * 0.7, 0);
          c.lineTo(x * 0.5 - w, -h * 0.7);
          c.lineTo(x * 0.5, -h);
          c.lineTo(x * 0.5 + w, -h * 0.7);
          c.lineTo(x * 0.5 + w * 0.7, 0);
          c.closePath();
        }, 2);
        flat(c, 'rgba(255,255,255,.45)', () => {
          c.moveTo(x * 0.5 - w, -h * 0.7);
          c.lineTo(x * 0.5, -h);
          c.lineTo(x * 0.5 - w * 0.15, -h * 0.62);
          c.lineTo(x * 0.5 - w * 0.5, -4);
        });
        c.restore();
      }
      break;
    }
    case 'alien': {
      const col = ['#7cf0a0', '#f0a0ff', '#ffd86a'][v];
      shadow(c, 22);
      for (const [x, h] of [[-12, 60], [12, 76], [0, 98]]) {
        for (const [w, cc] of [[8.5, '#2a5a5a'], [5.4, '#58c8a8']] as const) line(c, cc, w, () => {
          c.moveTo(x * 0.3, 0);
          c.bezierCurveTo(x * 2, -h * 0.4, -x, -h * 0.6, x * 1.8, -h + 10);
        });
        ball(c, x * 1.8, -h + 4, 12, 12, col, 1.8);
        flat(c, '#2a1c50', () => c.ellipse(x * 1.8, -h + 5, 4, 5.6, 0, 0, TAU));
        shine(c, x * 1.8 - 3, -h, 2.4, 1.8, 0.9);
      }
      break;
    }
    case 'planet': {
      const col = ['#ff9a6a', '#6ad0ff', '#f0d060'][v];
      shadow(c, 30, 8, 0.28);
      c.translate(0, -74);
      c.rotate(-0.25);
      line(c, alpha('#ffe8b0', 0.9), 6, () => c.ellipse(0, 0, 50, 13, 0, Math.PI, 0));
      ball(c, 0, 0, 31, 31, col, 2.2);
      c.save();
      c.beginPath();
      c.arc(0, 0, 30, 0, TAU);
      c.clip();
      for (const y of [-13, 2, 16]) line(c, alpha(shade(col, 0.4), 0.6), 5, () => {
        c.moveTo(-34, y);
        c.quadraticCurveTo(0, y + 8, 34, y);
      });
      c.restore();
      line(c, '#ffe8b0', 6, () => c.ellipse(0, 0, 50, 13, 0, 0, Math.PI));
      shine(c, -11, -14, 8, 4, 0.55);
      break;
    }
    case 'islet':
      shadow(c, 34, 10, 0.3);
      c.translate(0, -34);
      shape(c, 0, 0, 36, '#7a64b8', () => {
        c.moveTo(-40, -16);
        c.quadraticCurveTo(-26, 2, -12, 12);
        c.lineTo(-2, 24);
        c.lineTo(8, 10);
        c.quadraticCurveTo(28, 2, 40, -16);
      }, 2);
      ball(c, 0, -17, 41, 12, '#7cf0c0', 2);
      for (const [x, col, h] of [[-18, '#ff8ae2', 24], [4, '#5ae0ff', 34], [21, '#ffe04a', 20]] as const) shape(c, x, -18 - h / 2, h * 0.5, col, () => {
        c.moveTo(x - 5, -16);
        c.lineTo(x - 6, -16 - h * 0.6);
        c.lineTo(x, -18 - h);
        c.lineTo(x + 6, -16 - h * 0.6);
        c.lineTo(x + 5, -16);
      }, 1.6);
      break;
    case 'glowshroom': {
      const col = ['#5ae8ff', '#ff9aec', '#b8ff7a'][v];
      for (const [x, s] of [[-9, 1], [10, 0.7], [1, 0.5]]) {
        c.save();
        c.translate(x, x === 1 ? 6 : 0);
        c.scale(s, s);
        const g = c.createRadialGradient(0, -16, 2, 0, -16, 26);
        g.addColorStop(0, alpha(col, 0.5));
        g.addColorStop(1, alpha(col, 0));
        c.fillStyle = g;
        c.fillRect(-26, -42, 52, 52);
        shape(c, 0, -8, 8, '#d8d0ff', () => c.roundRect(-3.6, -15, 7.2, 16, 3.4), 1.4);
        shape(c, 0, -18, 13, col, () => {
          c.moveTo(-14, -13);
          c.bezierCurveTo(-13, -32, 13, -32, 14, -13);
          c.quadraticCurveTo(0, -8, -14, -13);
        }, 1.5);
        shine(c, -4, -22, 3.4, 2, 0.8);
        c.restore();
      }
      break;
    }
    case 'moonrock':
      shadow(c, 22, 7, 0.25);
      ball(c, -4, -8, 17, 11, '#8a7cc0', 1.8);
      ball(c, 13, -4, 8, 6, '#9a8cd0', 1.6);
      for (const [x, y, r] of [[-9, -10, 3], [1, -6, 2.2]]) flat(c, '#6a5ca4', () => c.ellipse(x, y, r, r * 0.7, 0, 0, TAU));
      break;
  }
}

/** The helpful thing on the ground. `t` in seconds, `used` while it recharges. */
export function drawFeature(c: Ctx, kind: 'boost' | 'heal' | 'magnet', t: number, used: boolean): void {
  const pulse = used ? 0 : 0.5 + Math.sin(t * 4) * 0.5;
  c.save();
  c.globalAlpha = used ? 0.45 : 1;
  flat(c, 'rgba(40,20,60,.2)', () => c.ellipse(0, 2, 34, 12, 0, 0, TAU));
  if (kind === 'boost') {
    line(c, alpha('#ffffff', 0.35 + pulse * 0.4), 3, () => c.ellipse(0, 2, 38 + pulse * 7, 14 + pulse * 3, 0, 0, TAU));
    shape(c, 0, -4, 16, '#fff0d8', () => c.roundRect(-13, -12, 26, 16, 7), 1.8);
    c.save();
    c.translate(0, -10);
    c.scale(1 + pulse * 0.05, 1 - pulse * 0.08);
    ball(c, 0, 0, 32, 13, '#ff8a3c', 2.2);
    for (const [x, y, r] of [[-17, -1, 4.4], [0, -6, 4.8], [17, -1, 4.2], [4, 4, 3]]) flat(c, '#fffaf0', () => c.ellipse(x, y, r, r * 0.55, 0, 0, TAU));
    c.restore();
    line(c, '#ffffff', 4, () => {
      for (const y of [-31, -40]) {
        c.moveTo(-8, y - pulse * 5 + 6);
        c.lineTo(0, y - pulse * 5);
        c.lineTo(8, y - pulse * 5 + 6);
      }
    });
  } else if (kind === 'heal') {
    const open = used ? 0.1 : 0.75 + pulse * 0.15;
    shape(c, 0, -4, 28, '#ff9ac0', () => {
      c.moveTo(-32, -6);
      c.bezierCurveTo(-28, 14, 28, 14, 32, -6);
      c.quadraticCurveTo(0, 4, -32, -6);
    }, 2.2);
    if (!used) {
      const g = c.createRadialGradient(0, -12, 2, 0, -12, 34);
      g.addColorStop(0, 'rgba(255,255,255,.9)');
      g.addColorStop(1, 'rgba(255,200,230,0)');
      c.fillStyle = g;
      c.fillRect(-34, -46, 68, 56);
    }
    c.save();
    c.translate(0, -8);
    c.scale(1, open);
    shape(c, 0, -18, 28, '#ffb4d2', () => {
      c.moveTo(-32, 0);
      c.bezierCurveTo(-34, -44, 34, -44, 32, 0);
      c.quadraticCurveTo(0, 8, -32, 0);
    }, 2.2);
    line(c, 'rgba(255,255,255,.65)', 2.4, () => {
      for (const x of [-18, -7, 7, 18]) {
        c.moveTo(x * 0.5, 0);
        c.quadraticCurveTo(x * 0.9, -16, x, -27);
      }
    });
    c.restore();
    if (!used) {
      ball(c, 0, -9, 9.5, 9.5, '#eaf6ff', 1.6);
      shine(c, -3, -12, 3, 2, 1);
    }
  } else {
    line(c, alpha('#ffe04a', 0.4 + pulse * 0.5), 3, () => c.ellipse(0, 0, 36 + pulse * 6, 14 + pulse * 2.4, 0, 0, TAU));
    ball(c, 0, -2, 31, 12, '#6a5af0', 2.2);
    c.save();
    c.translate(0, -5);
    c.scale(1, 0.42);
    puffyStar(c, 0, 0, 23, '#ffe04a', used ? 0 : t);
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
