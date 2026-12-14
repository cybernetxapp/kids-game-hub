import type { HabitatType } from '../data/elements';
import { rgba, shade } from './color';
import { PI, base, blob, cloud, crystal, dk, ell, fillStroke, flowers, glow, leafy, lg, lineOf, poly, rock, shadow, sparkleStar, tuft, type Ctx } from './shapes';

/** Habitats, drawn with the ground point at (0, 0). Every level adds something you can see. */

const pips = (ctx: Ctx, level: number) => {
  for (let i = 0; i < level; i++) {
    const x = (i - (level - 1) / 2) * 11;
    sparkleStar(ctx, x, 37, 6, '#9A5F16');
    sparkleStar(ctx, x, 36.4, 4.4, '#FFD54A');
  }
};
function habFire(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#8A5646');
  if (level >= 3) {
    glow(ctx, -14, -66, 44, '#FF8A2E', 0.5);
    ctx.beginPath();
    ctx.moveTo(-58, -6);
    ctx.bezierCurveTo(-38, -16, -34, -50, -26, -66);
    ctx.quadraticCurveTo(-14, -72, -2, -66);
    ctx.bezierCurveTo(8, -48, 14, -18, 34, -8);
    ctx.quadraticCurveTo(-10, 8, -58, -6);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, -50, 0, 28, 0, '#A8695A', '#6E4038', '#3C2234'), '#2E1626', 2.4);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(46,22,38,0.35)';
    ctx.lineWidth = 2;
    for (const k of [0, 1, 2]) {
      ctx.beginPath();
      ctx.moveTo(-46 + k * 9, -8);
      ctx.quadraticCurveTo(-32 + k * 5, -30, -22 + k * 4, -58);
      ctx.stroke();
    }
    ctx.restore();
    for (const [w, c] of [
      [11, '#B5301A'],
      [7, '#FF7A1F'],
      [2.6, '#FFE27A'],
    ] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(-12, -64);
      ctx.bezierCurveTo(-18, -44, 2, -34, -2, -4);
      ctx.stroke();
    }
    ell(ctx, -14, -66, 13, 4.6);
    fillStroke(ctx, lg(ctx, 0, -71, 0, -62, '#D63A1A', '#FFD86B'), '#2E1626', 1.8);
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.22 + i / 3) % 1;
      ctx.fillStyle = `rgba(120,92,110,${0.34 * (1 - p)})`;
      ell(ctx, -14 + Math.sin(p * 5 + i) * 7, -76 - p * 38, 6 + p * 11, 5 + p * 8);
      ctx.fill();
    }
  }
  glow(ctx, 8, 6, 60, '#FF7A1F', 0.45);
  blob(ctx, 8, 6, 41, 15, 5, 0.08);
  const g = ctx.createRadialGradient(6, 5, 2, 8, 6, 42);
  g.addColorStop(0, '#FFF6BE');
  g.addColorStop(0.45, '#FFB02E');
  g.addColorStop(1, '#E0401C');
  fillStroke(ctx, g, '#4A1E22', 3);
  ctx.fillStyle = 'rgba(120,30,24,0.75)';
  for (const [x, y, r] of [
    [-8, 3, 7],
    [22, 10, 8],
    [26, 1, 5],
  ]) {
    ell(ctx, x, y + Math.sin(t + x) * 0.6, r, r * 0.4);
    ctx.fill();
  }
  for (const [x, y, s] of [
    [-56, 4, 17],
    [57, -2, 18],
    [-34, 21, 11],
    [46, 19, 12],
  ])
    rock(ctx, x, y, s, '#6E5058');
  if (level >= 2) {
    crystal(ctx, -63, 12, 25, '#FF8A3D', -0.2);
    crystal(ctx, 65, 10, 21, '#FFB13D', 0.22);
  }
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.5 + i / 4) % 1;
    ctx.fillStyle = `rgba(255,${170 + p * 70},80,${1 - p})`;
    ell(ctx, -14 + i * 14 + Math.sin(p * 8 + i) * 4, 2 - p * 34, 2.2, 2.2);
    ctx.fill();
  }
}
function habWater(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#8ED05E');
  blob(ctx, -4, 6, 59, 21.5, 3, 0.06);
  fillStroke(ctx, '#F0DCA6', 'rgba(106,82,48,0.5)', 1.6);
  blob(ctx, -4, 6, 54, 19, 3, 0.06);
  fillStroke(ctx, lg(ctx, -50, -10, 30, 24, '#2482C9', '#3FB9E8', '#8CE9F5'), '#17558F', 2);
  rock(ctx, 46, 4, 26, '#93A2BC');
  rock(ctx, 24, -3, 15, '#A5B3C9');
  rock(ctx, 64, 12, 13, '#8391AC');
  ctx.beginPath();
  ctx.moveTo(28, -22);
  ctx.bezierCurveTo(22, -18, 20, 0, 16, 12);
  ctx.lineTo(39, 14);
  ctx.bezierCurveTo(40, 2, 40, -16, 42, -23);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, 0, -24, 0, 12, '#EFFCFF', '#8FDCF7', '#E6FBFF'), 'rgba(40,110,170,0.6)', 1.4);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.9 + i * 0.27) % 1;
    ctx.beginPath();
    ctx.moveTo(26 + i * 4 - p * 4, -18 + p * 22);
    ctx.lineTo(25 + i * 4 - p * 4, -10 + p * 22);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    ell(ctx, 16 + i * 6, 13 + Math.sin(t * 4 + i), 4, 2.4);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  for (const [x, y, l] of [
    [-34, 3, 12],
    [-16, 14, 16],
    [-44, 10, 8],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + l / 2, y + 2 + Math.sin(t * 2 + x), x + l, y);
    ctx.stroke();
  }
  if (level >= 2) {
    for (const [x, y, s] of [
      [-28, 9, 9],
      [-6, 16, 8],
      [-12, 1, 6],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, s, s * 0.45, 0, 0.35, PI * 2 - 0.1);
      ctx.lineTo(x, y);
      ctx.closePath();
      fillStroke(ctx, lg(ctx, x - s, 0, x + s, 0, '#8FE06A', '#3E9A48'), '#1F5A34', 1.2);
    }
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.save();
      ctx.translate(-28, 7);
      ctx.rotate(a);
      ell(ctx, 0, -4.5, 2.2, 5);
      fillStroke(ctx, '#FFA6D6', '#B84A8A', 0.9);
      ctx.restore();
    }
    ctx.fillStyle = '#FFE14D';
    ell(ctx, -28, 5, 2, 1.6);
    ctx.fill();
  }
  if (level >= 3) {
    for (const [x, h] of [
      [-62, 26],
      [-57, 34],
      [-67, 20],
    ]) {
      ctx.strokeStyle = '#3E8A3E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 12 - h);
      ctx.stroke();
      ctx.strokeStyle = '#8A5430';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(x, 12 - h);
      ctx.lineTo(x, 3 - h);
      ctx.stroke();
    }
    flowers(ctx, 62, 22, 22, 4, 8);
    flowers(ctx, -50, 22, 26, 4, 12);
  }
  tuft(ctx, -44, 27, 1, '#3E8E3E');
  tuft(ctx, 2, 30, 1, '#3E8E3E');
}
function habEarth(ctx: Ctx, level: number) {
  base(ctx, 76, 30, '#CFA56C');
  ctx.beginPath();
  ctx.moveTo(-50, 6);
  ctx.bezierCurveTo(-56, -22, -36, -30, -30, -42);
  ctx.bezierCurveTo(-16, -62, 14, -60, 24, -44);
  ctx.bezierCurveTo(42, -38, 56, -18, 50, 6);
  ctx.quadraticCurveTo(0, 18, -50, 6);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, -50, -50, 46, 6, '#DDBE92', '#AE8A66', '#6B4C50'), '#43292E', 2.5);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(67,41,46,0.3)';
  ctx.lineWidth = 2;
  for (const [a, b, c, d] of [
    [-44, -14, -20, -22],
    [-20, -22, -12, -44],
    [20, -24, 46, -14],
    [20, -24, 12, -48],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  }
  ctx.fillStyle = '#7DB85A';
  for (const [x, y, r] of [
    [-20, -50, 12],
    [-4, -56, 14],
    [12, -50, 11],
  ]) {
    ell(ctx, x, y, r, r * 0.6);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-17, 10);
  ctx.bezierCurveTo(-19, -26, 19, -26, 18, 10);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, 0, -18, 0, 10, '#1E1222', '#4A3036'), '#2A161C', 2.4);
  glow(ctx, 0, 6, 18, '#FFC46B', 0.5);
  crystal(ctx, -58, 15, 24, '#B98CFF', -0.28);
  crystal(ctx, -46, 19, 14, '#FF8FD0', 0.1);
  crystal(ctx, 60, 14, 22, '#5CD3EE', 0.3);
  rock(ctx, 34, 23, 10, '#B09A86');
  rock(ctx, -24, 24, 7, '#B09A86');
  if (level >= 2) crystal(ctx, 30, -30, 23, '#FFC83D', 0.3);
  if (level >= 3) {
    crystal(ctx, -36, -28, 28, '#B98CFF', -0.35);
    crystal(ctx, -26, -38, 17, '#FF8FD0', -0.1);
  }
}
function habNature(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#7CC957');
  const leaf = (x: number, y: number, a: number, L: number, c: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.sin(t + x) * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.2, -L * 0.36, L * 0.75, -L * 0.28, L, 0);
    ctx.bezierCurveTo(L * 0.75, L * 0.22, L * 0.2, L * 0.24, 0, 0);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, 0, -L * 0.3, 0, L * 0.25, shade(c, 0.32), c, dk(c, 0.7)), lineOf(c), 1.9);
    ctx.strokeStyle = rgba(lineOf(c), 0.5);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(L * 0.92, 0);
    for (let i = 1; i < 5; i++) {
      ctx.moveTo(L * i * 0.18, 0);
      ctx.lineTo(L * (i * 0.18 + 0.12), -L * 0.14);
      ctx.moveTo(L * i * 0.18, 0);
      ctx.lineTo(L * (i * 0.18 + 0.12), L * 0.11);
    }
    ctx.stroke();
    ctx.restore();
  };
  if (level >= 3) {
    ctx.beginPath();
    ctx.moveTo(42, 8);
    ctx.bezierCurveTo(50, -10, 47, -26, 44, -44);
    ctx.lineTo(60, -44);
    ctx.bezierCurveTo(58, -24, 58, -8, 70, 8);
    ctx.quadraticCurveTo(56, 3, 42, 8);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, 44, 0, 66, 0, '#B5794A', '#8A5530', '#573247'), '#3C2026', 2.1);
    leafy(ctx, 52, -62, 29, '#57B04A', 5);
    for (const [x, y] of [
      [36, -66],
      [52, -82],
      [68, -62],
      [50, -52],
    ]) {
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = k % 2 ? '#FFB3DA' : '#FFFFFF';
        ell(ctx, x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 2.8, 2.4, 2.2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFC83D';
      ell(ctx, x, y, 1.7, 1.7);
      ctx.fill();
    }
  }
  leaf(-26, 8, -2.25, 48, '#3E9A52');
  leaf(-20, 8, -1.65, 58, '#56B24C');
  leaf(-16, 9, -1.05, 46, '#78C850');
  leaf(14, 12, -1.9, 30, '#56B24C');
  leaf(17, 13, -1.2, 27, '#78C850');
  const mush = (x: number, y: number, s: number, c: string) => {
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y);
    ctx.quadraticCurveTo(x - 2 * s, y - 6 * s, x - 3 * s, y - 11 * s);
    ctx.lineTo(x + 3 * s, y - 11 * s);
    ctx.quadraticCurveTo(x + 2 * s, y - 6 * s, x + 4 * s, y);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, x - 4, 0, x + 4, 0, '#FFFAF0', '#D9C8B8'), '#6A4A50', 1.4);
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 10 * s);
    ctx.bezierCurveTo(x - 11 * s, y - 25 * s, x + 11 * s, y - 25 * s, x + 12 * s, y - 10 * s);
    ctx.quadraticCurveTo(x, y - 6 * s, x - 12 * s, y - 10 * s);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, x - 10 * s, y - 22 * s, x + 10 * s, y - 8 * s, shade(c, 0.3), c, dk(c, 0.7)), lineOf(c), 1.8);
    ctx.fillStyle = '#FFF7EA';
    for (const [a, b, r] of [
      [-5, -16, 2.4],
      [2, -19, 1.9],
      [6, -13, 1.7],
    ]) {
      ell(ctx, x + a * s, y + b * s, r * s, r * s * 0.8);
      ctx.fill();
    }
  };
  mush(-56, 14, 1.15, '#FF9A3D');
  mush(-43, 21, 0.75, '#FFB84D');
  mush(36, 22, 1.2, '#E8463A');
  flowers(ctx, -4, 22, 60, 6, 101);
  flowers(ctx, 62, 18, 18, 3, 44);
  tuft(ctx, -66, 12, 1, '#3A8A3E');
  tuft(ctx, 14, 28, 1, '#3A8A3E');
  if (level >= 2)
    for (let i = 0; i < 4; i++) {
      const a = t * 0.7 + i * 1.7;
      glow(ctx, Math.cos(a) * 46, -26 + Math.sin(a * 1.3) * 18, 7, '#EFFF9C', 0.95);
    }
}
function habIce(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#E4F2FF');
  blob(ctx, 2, 9, 44, 14, 4, 0.06);
  fillStroke(ctx, lg(ctx, -40, -6, 40, 22, '#DFF6FF', '#9AD4F5', '#6FB3E6'), '#4A7FB5', 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.2;
  for (const [x, y, l] of [
    [-24, 6, 14],
    [-14, 11, 20],
    [18, 4, 12],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + l, y + l * 0.28);
    ctx.stroke();
  }
  if (level >= 3) crystal(ctx, 8, -6, 58, '#C9F0FF', -0.04);
  crystal(ctx, 46, 4, 46, '#8FD8F7', 0.1);
  crystal(ctx, 60, 12, 28, '#BFEAFF', 0.3);
  crystal(ctx, 34, 10, 22, '#A6D0FF', -0.2);
  crystal(ctx, -62, 14, 24, '#BFEAFF', -0.25);
  if (level >= 2) {
    ctx.beginPath();
    ctx.moveTo(-58, 0);
    ctx.bezierCurveTo(-58, -40, -8, -40, -8, 0);
    ctx.quadraticCurveTo(-33, 8, -58, 0);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, -58, -30, -10, 0, '#FFFFFF', '#E6F3FF', '#A9C9EA'), '#5A86B5', 2.2);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(90,134,181,0.4)';
    ctx.lineWidth = 1.5;
    for (const y of [-8, -17, -25]) {
      ctx.beginPath();
      ctx.moveTo(-62, y);
      ctx.quadraticCurveTo(-33, y + 5, -4, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-40, 4);
    ctx.bezierCurveTo(-41, -17, -18, -17, -19, 4);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, 0, -12, 0, 4, '#2F4E86', '#6E96CC'), '#3F6596', 2);
  }
  for (let i = 0; i < 4; i++) sparkleStar(ctx, -40 + i * 30, -20 - i * 9 + Math.sin(t * 2 + i) * 3, 3, '#FFFFFF');
}
function habAir(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#CDEBFA');
  const bob = Math.sin(t * 1.2) * 3;
  for (const [x, y, s] of [
    [-50, 14, 15],
    [44, 17, 13],
    [4, 24, 12],
  ])
    cloud(ctx, x, y, s);
  // a little floating stone carries the wind wheel
  ctx.save();
  ctx.translate(-4, -16 + bob * 0.5);
  poly(ctx, [
    [-26, 0],
    [-16, 15],
    [-5, 11],
    [2, 24],
    [10, 12],
    [20, 14],
    [26, 0],
  ]);
  fillStroke(ctx, lg(ctx, -26, 0, 26, 0, '#CFC4DA', '#A093B8', '#64578A'), '#3A2E5E', 2);
  ell(ctx, 0, 0, 27, 9);
  fillStroke(ctx, lg(ctx, -26, -8, 26, 8, '#C4F2A0', '#7CCB5E', '#4FA868'), '#2A5E4A', 2);
  poly(ctx, [
    [-5, 0],
    [-3, -42],
    [3, -42],
    [5, 0],
  ]);
  fillStroke(ctx, lg(ctx, -5, 0, 5, 0, '#FFFFFF', '#D3C6E2'), '#5A4A7A', 1.8);
  ctx.translate(0, -42);
  ctx.rotate(t * 1.6);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(13, 6, 9, 23);
    ctx.quadraticCurveTo(1, 20, 0, 0);
    ctx.closePath();
    fillStroke(ctx, ['#FF9EC7', '#FFE08A', '#8FD6FF'][i % 3], '#5A4A7A', 1.4);
  }
  ell(ctx, 0, 0, 4, 4);
  fillStroke(ctx, '#FFD54A', '#7A5A1E', 1.4);
  ctx.restore();
  cloud(ctx, -44, -30 + bob, 20);
  cloud(ctx, 42, -42 - bob, 17);
  if (level >= 2) cloud(ctx, 20, -86 + bob, 14);
  if (level >= 3) {
    const kx = 58 + Math.sin(t) * 5;
    const ky = -84 + Math.cos(t * 0.8) * 4;
    ctx.strokeStyle = 'rgba(90,74,122,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(54, 6);
    ctx.quadraticCurveTo(72, -36, kx, ky + 14);
    ctx.stroke();
    poly(ctx, [
      [kx, ky - 16],
      [kx + 13, ky],
      [kx, ky + 16],
      [kx - 13, ky],
    ]);
    fillStroke(ctx, '#FF8FD0', '#7A2E66', 2);
    poly(ctx, [
      [kx, ky - 16],
      [kx, ky + 16],
      [kx - 13, ky],
    ]);
    fillStroke(ctx, '#FFC2E6');
    for (let i = 1; i < 4; i++) {
      ell(ctx, kx + 5 + Math.sin(t * 3 + i) * 3, ky + 12 + i * 8, 2.8, 1.8);
      fillStroke(ctx, '#FFE08A', '#7A5A1E', 0.8);
    }
  }
}

function habStorm(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#6E66A0');
  ctx.strokeStyle = 'rgba(255,240,130,0.75)';
  ctx.lineWidth = 2;
  for (const p of [
    [-30, 14, -14, 8, -2, 16, 14, 10],
    [24, 18, 36, 12, 48, 17, 58, 11],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  }
  // coil tower
  poly(ctx, [
    [-9, 8],
    [-5, -34],
    [5, -34],
    [9, 8],
  ]);
  fillStroke(ctx, lg(ctx, -9, 0, 9, 0, '#C2BEDC', '#8C86B8', '#4A4478'), '#2A2450', 2);
  for (let i = 0; i < 4; i++) {
    ell(ctx, 0, -4 - i * 8, 11 - i * 1.2, 3.4);
    fillStroke(ctx, '#E8B04A', '#6E4420', 1.6);
  }
  glow(ctx, 0, -44, 30, '#FFF27A', 0.6 + Math.sin(t * 6) * 0.2);
  ell(ctx, 0, -44, 9, 9);
  fillStroke(ctx, lg(ctx, -8, -52, 8, -36, '#FFFFFF', '#FFE76A', '#F0A020'), '#7A4A1E', 2);
  crystal(ctx, -52, 12, 34, '#FFE14D', -0.2);
  crystal(ctx, -38, 16, 22, '#B98CFF', 0.1);
  crystal(ctx, 52, 10, 38, '#FFE14D', 0.18);
  if (level >= 2) crystal(ctx, 37, 15, 24, '#B98CFF', -0.1);
  rock(ctx, 22, 24, 10, '#8A84B0');
  rock(ctx, -18, 25, 8, '#8A84B0');
  if (level >= 3) {
    const b = Math.sin(t * 1.3) * 3;
    for (const [x, y, s] of [
      [-34, -60, 19],
      [36, -64, 17],
    ]) {
      cloud(ctx, x, y + b, s, true);
      if (Math.sin(t * 5 + x) > 0.1) {
        ctx.save();
        ctx.translate(x - 2, y + b + 24);
        poly(ctx, [
          [0, -12],
          [7, -12],
          [3, -3],
          [9, -3],
          [-3, 14],
          [1, 2],
          [-5, 2],
        ]);
        fillStroke(ctx, '#FFF27A', '#A86A1E', 1.4);
        ctx.restore();
      }
    }
  } else if (Math.sin(t * 7) > 0.4) {
    ctx.strokeStyle = '#FFF7B0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(8, -46);
    ctx.lineTo(22, -38);
    ctx.lineTo(28, -46);
    ctx.lineTo(44, -32);
    ctx.stroke();
  }
}

function habMystic(ctx: Ctx, level: number, t: number) {
  base(ctx, 76, 30, '#6FA592');
  glow(ctx, 0, 4, 60, '#B98CFF', 0.35);
  ctx.strokeStyle = rgba('#D6FFF4', 0.55 + Math.sin(t * 2) * 0.2);
  ctx.lineWidth = 2;
  for (const r of [38, 27]) {
    ell(ctx, 0, 8, r, r * 0.36);
    ctx.stroke();
  }
  const n = 4 + level;
  for (let i = 0; i < n; i++) {
    const a = PI + (i / (n - 1)) * PI;
    const x = Math.cos(a) * 60;
    const y = Math.sin(a) * 17 + 8;
    const h = 30 + ((i * 7) % 3) * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((x / 60) * 0.1);
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-7, -h + 6);
    ctx.quadraticCurveTo(0, -h - 5, 7, -h + 5);
    ctx.lineTo(9, 2);
    ctx.quadraticCurveTo(0, 6, -8, 2);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, -8, 0, 9, 0, '#DCE4EC', '#A5B2C2', '#5E6686'), '#2E3458', 2);
    ctx.strokeStyle = rgba('#B8FFF0', 0.65 + Math.sin(t * 2 + i) * 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3.5, -h * 0.5);
    ctx.lineTo(0, -h * 0.66);
    ctx.lineTo(3.5, -h * 0.5);
    ctx.moveTo(0, -h * 0.66);
    ctx.lineTo(0, -h * 0.34);
    ctx.stroke();
    ctx.restore();
  }
  for (const [x, y, s] of [
    [-44, 22, 1],
    [44, 22, 1.15],
    [-30, 27, 0.8],
  ]) {
    ctx.strokeStyle = '#3E7A66';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 8 * s, x, y - 14 * s);
    ctx.stroke();
    glow(ctx, x, y - 16 * s, 13 * s, '#9BF7E4', 0.8);
    for (const a of [-0.9, 0, 0.9]) {
      ctx.save();
      ctx.translate(x, y - 13 * s);
      ctx.rotate(a);
      ell(ctx, 0, -5 * s, 2.6 * s, 5.5 * s);
      fillStroke(ctx, a ? '#8FEBDD' : '#E9FFFA', '#2E7A78', 1.1);
      ctx.restore();
    }
  }
  const fy = -14 + Math.sin(t * 1.5) * 4;
  glow(ctx, 0, fy - 14, 34, '#FFE7A3', 0.5);
  crystal(ctx, 0, fy, 24 + level * 4, '#B98CFF');
  if (level >= 2)
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + i * 1.57;
      sparkleStar(ctx, Math.cos(a) * 24, fy - 16 + Math.sin(a) * 8, 3.4, i % 2 ? '#FFE7A3' : '#FFFFFF');
    }
}

export function drawHabitat(ctx: Ctx, type: HabitatType, level: number, t: number, flip = false): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (flip) ctx.scale(-1, 1);
  shadow(ctx, 80, 26, 0, 8);
  switch (type) {
    case 'fire':
      habFire(ctx, level, t);
      break;
    case 'water':
      habWater(ctx, level, t);
      break;
    case 'earth':
      habEarth(ctx, level);
      break;
    case 'nature':
      habNature(ctx, level, t);
      break;
    case 'air':
      habAir(ctx, level, t);
      break;
    case 'ice':
      habIce(ctx, level, t);
      break;
    case 'lightning':
      habStorm(ctx, level, t);
      break;
    case 'mystic':
      habMystic(ctx, level, t);
      break;
  }
  pips(ctx, level);
  ctx.restore();
}

/** An empty plot ready for a habitat. */
export function drawPlot(ctx: Ctx, t: number, locked: boolean) {
  ell(ctx, 0, 0, 66, 26);
  fillStroke(ctx, locked ? 'rgba(120,110,70,0.5)' : 'rgba(170,120,70,0.55)', locked ? 'rgba(90,80,50,0.5)' : 'rgba(120,80,40,0.8)', 2);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = locked ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ell(ctx, 0, 0, 56, 20);
  ctx.stroke();
  ctx.setLineDash([]);
  // little sign post
  ctx.fillStyle = '#8A5528';
  ctx.fillRect(40, -30, 4, 30);
  ctx.beginPath();
  ctx.roundRect(28, -40, 28, 14, 3);
  fillStroke(ctx, '#C98B4E', '#7A4A28', 1.4);
  if (!locked) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(42, -37 + Math.sin(t * 3) * 0.5);
    ctx.lineTo(42, -29);
    ctx.moveTo(38, -33);
    ctx.lineTo(46, -33);
    ctx.stroke();
  }
}
