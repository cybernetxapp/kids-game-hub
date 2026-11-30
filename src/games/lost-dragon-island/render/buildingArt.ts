import type { BuildingKind } from '../data/buildings';
import type { HabitatType } from '../data/elements';
import type { ObstacleStyle } from '../data/islands';
import { mulberry32, rgba, shade } from './color';

/**
 * Buildings, habitats, obstacles and caves. Every building has a ruined look (level 0) and a
 * different look for each level, so upgrades visibly change the island. Drawn with the ground
 * point at (0, 0); buildings grow upwards (negative y). World units.
 */

type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;

// ---------------------------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------------------------

function poly(ctx: Ctx, pts: number[][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function fillStroke(ctx: Ctx, fill: string | CanvasGradient, line?: string, w = 2) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, PI * 2);
}

function shadow(ctx: Ctx, rx: number, ry: number, x = 0, y = 4) {
  ctx.fillStyle = 'rgba(40,50,20,0.22)';
  ell(ctx, x, y, rx, ry);
  ctx.fill();
}

/** Stone wall with brick lines. `jag` makes a broken, ruined top edge. */
function wall(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, jag = 0, seed = 1) {
  const rnd = mulberry32(seed);
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (jag > 0) {
    const n = 6;
    for (let i = 0; i <= n; i++) ctx.lineTo(x + (w * i) / n, y - h + rnd() * h * jag);
  } else {
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w, y - h);
  }
  ctx.lineTo(x + w, y);
  ctx.closePath();
  fillStroke(ctx, color, shade(color, -0.4), 2);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(shade(color, -0.3), 0.45);
  ctx.lineWidth = 1.2;
  for (let row = 0; row * 9 < h; row++) {
    const yy = y - row * 9;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
    for (let bx = x + (row % 2) * 8; bx < x + w; bx += 16) {
      ctx.beginPath();
      ctx.moveTo(bx, yy);
      ctx.lineTo(bx, yy - 9);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y - h, w * 0.35, h);
  ctx.restore();
}

function roof(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, kind: 'gable' | 'cone' | 'dome' = 'gable') {
  ctx.beginPath();
  if (kind === 'gable') {
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + w / 2, y - h);
    ctx.lineTo(x + w + 6, y);
  } else if (kind === 'cone') {
    ctx.moveTo(x - 4, y);
    ctx.quadraticCurveTo(x + w * 0.3, y - h * 0.5, x + w / 2, y - h);
    ctx.quadraticCurveTo(x + w * 0.7, y - h * 0.5, x + w + 4, y);
  } else {
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x, y - h * 1.3, x + w, y - h * 1.3, x + w, y);
  }
  ctx.closePath();
  fillStroke(ctx, color, shade(color, -0.4), 2);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(shade(color, -0.25), 0.6);
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 10, y - (h * i) / 6);
    ctx.lineTo(x + w + 10, y - (h * i) / 6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x - 6, y - h, w * 0.4, h);
  ctx.restore();
}

function door(ctx: Ctx, x: number, y: number, w: number, h: number, color = '#8A5528') {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h + w / 2);
  ctx.arc(x + w / 2, y - h + w / 2, w / 2, PI, 0);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  fillStroke(ctx, color, shade(color, -0.4), 1.6);
  ctx.fillStyle = '#FFD54A';
  ell(ctx, x + w * 0.75, y - h * 0.4, 1.6, 1.6);
  ctx.fill();
}

function win(ctx: Ctx, x: number, y: number, w: number, h: number, lit = true, t = 0) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h + w / 2);
  ctx.arc(x + w / 2, y - h + w / 2, w / 2, PI, 0);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  fillStroke(ctx, lit ? `rgba(255,${210 + Math.sin(t * 2 + x) * 20},110,1)` : '#3B3F55', '#6E5236', 1.4);
  ctx.strokeStyle = '#6E5236';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y - h);
  ctx.stroke();
}

function flag(ctx: Ctx, x: number, y: number, color: string, t: number, size = 1) {
  ctx.strokeStyle = '#6E5236';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 22 * size);
  ctx.stroke();
  const w = Math.sin(t * 4 + x) * 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 22 * size);
  ctx.quadraticCurveTo(x + 8 * size, y - (24 + w * 0.3) * size, x + 16 * size, y - (19 + w) * size);
  ctx.quadraticCurveTo(x + 8 * size, y - (15 + w * 0.5) * size, x, y - 14 * size);
  ctx.closePath();
  fillStroke(ctx, color, shade(color, -0.35), 1);
}

function rubble(ctx: Ctx, x: number, y: number, n: number, size: number, color = '#A9A49A', seed = 3) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const rx = x + (rnd() - 0.5) * size * 2.2;
    const ry = y + (rnd() - 0.5) * size * 0.6;
    const s = size * (0.25 + rnd() * 0.3);
    poly(ctx, [
      [rx - s, ry],
      [rx - s * 0.7, ry - s * 0.8],
      [rx + s * 0.2, ry - s],
      [rx + s, ry - s * 0.4],
      [rx + s * 0.9, ry],
    ]);
    fillStroke(ctx, shade(color, (rnd() - 0.5) * 0.2), shade(color, -0.45), 1.4);
  }
}

function vines(ctx: Ctx, x: number, y: number, w: number, h: number, seed = 5) {
  const rnd = mulberry32(seed);
  ctx.strokeStyle = '#4F7A35';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const sx = x + rnd() * w;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.bezierCurveTo(sx + 8, y - h * 0.3, sx - 8, y - h * 0.6, sx + rnd() * 10, y - h * (0.6 + rnd() * 0.4));
    ctx.stroke();
    ctx.fillStyle = '#6E9E45';
    for (let j = 0; j < 3; j++) {
      ell(ctx, sx + (rnd() - 0.5) * 10, y - h * (0.2 + j * 0.25), 3.5, 2.2);
      ctx.fill();
    }
  }
}

function sparkleStar(ctx: Ctx, x: number, y: number, s: number, color = '#FFFFFF') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

function crystal(ctx: Ctx, x: number, y: number, h: number, color: string, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  poly(ctx, [
    [-h * 0.22, 0],
    [-h * 0.2, -h * 0.7],
    [0, -h],
    [h * 0.2, -h * 0.68],
    [h * 0.22, 0],
  ]);
  fillStroke(ctx, color, shade(color, -0.4), 1.4);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  poly(ctx, [
    [-h * 0.12, -h * 0.05],
    [-h * 0.12, -h * 0.66],
    [0, -h * 0.9],
  ]);
  ctx.fill();
  ctx.restore();
}

function flowers(ctx: Ctx, x: number, y: number, w: number, n: number, seed: number, cols = ['#FF7AB8', '#FFD84A', '#FFFFFF', '#B58CFF']) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const fx = x + (rnd() - 0.5) * w;
    const fy = y + (rnd() - 0.5) * w * 0.35;
    ctx.fillStyle = cols[i % cols.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * PI * 2;
      ell(ctx, fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.2, 2.2, 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFB13D';
    ell(ctx, fx, fy, 1.5, 1.5);
    ctx.fill();
  }
}

function bush(ctx: Ctx, x: number, y: number, s: number, color = '#5DB04C') {
  ctx.fillStyle = shade(color, -0.15);
  for (const [dx, dy, r] of [
    [-0.6, 0, 0.6],
    [0.6, 0, 0.6],
    [0, -0.4, 0.75],
  ]) {
    ell(ctx, x + dx * s, y + dy * s - s * 0.5, r * s, r * s * 0.9);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ell(ctx, x - s * 0.2, y - s * 1.1, s * 0.35, s * 0.2);
  ctx.fill();
}

function base(ctx: Ctx, rx: number, ry: number, color: string) {
  ell(ctx, 0, 0, rx, ry);
  fillStroke(ctx, color, shade(color, -0.3), 2);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ell(ctx, -rx * 0.15, -ry * 0.25, rx * 0.6, ry * 0.45);
  ctx.fill();
}

// ---------------------------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------------------------

export interface BuildingDrawOpts {
  level: number;
  t: number;
  /** Island tint for monuments and gardens. */
  island?: string;
  /** Production speed hint for windmills (0..1). */
  activity?: number;
}

const STONE = '#E8DCC2';
const STONE_RUIN = '#B5AE9E';

export function drawBuilding(ctx: Ctx, kind: Exclude<BuildingKind, 'habitat'>, o: BuildingDrawOpts): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (kind) {
    case 'castle':
      drawCastle(ctx, o);
      break;
    case 'hatchery':
      drawHatchery(ctx, o);
      break;
    case 'farm':
      drawFarm(ctx, o);
      break;
    case 'workshop':
      drawWorkshop(ctx, o);
      break;
    case 'storage':
      drawStorage(ctx, o);
      break;
    case 'library':
      drawLibrary(ctx, o);
      break;
    case 'sanctuary':
      drawSanctuary(ctx, o);
      break;
    case 'harbour':
      drawHarbour(ctx, o);
      break;
    case 'monument':
      drawMonument(ctx, o);
      break;
    case 'nest':
      drawNest(ctx, o);
      break;
    case 'windmill':
      drawWindmill(ctx, o);
      break;
    case 'forge':
      drawForge(ctx, o);
      break;
    case 'mine':
      drawMine(ctx, o);
      break;
    case 'lighthouse':
      drawLighthouse(ctx, o);
      break;
  }
  ctx.restore();
}

function drawCastle(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 125, 26);
  if (level === 0) {
    base(ctx, 115, 26, '#9C957F');
    wall(ctx, -95, -2, 40, 55, STONE_RUIN, 0.5, 11);
    wall(ctx, -50, -6, 100, 40, STONE_RUIN, 0.7, 12);
    wall(ctx, 55, -2, 40, 70, STONE_RUIN, 0.4, 13);
    door(ctx, -12, -6, 24, 30, '#4A3A2A');
    rubble(ctx, -20, 10, 7, 16, STONE_RUIN, 21);
    rubble(ctx, 70, 12, 4, 12, STONE_RUIN, 22);
    vines(ctx, -95, -2, 40, 50, 1);
    vines(ctx, 55, -2, 40, 60, 2);
    return;
  }
  const roofC = level >= 4 ? '#FFC83D' : level >= 3 ? '#5A6BE0' : '#4A8FE0';
  const stone = level >= 4 ? '#FFF4DE' : STONE;
  base(ctx, 118, 26, '#C9B99A');
  const towerH = 90 + level * 16;
  // side towers
  for (const sx of [-108, 64]) {
    wall(ctx, sx, -2, 44, towerH, stone, 0, sx);
    win(ctx, sx + 15, -towerH + 50, 14, 20, true, t);
    roof(ctx, sx, -2 - towerH, 44, 40 + level * 6, roofC, 'cone');
    if (level >= 2) flag(ctx, sx + 22, -towerH - 42 - level * 6, level >= 4 ? '#E8463A' : '#FFD54A', t);
  }
  // keep
  const keepH = 70 + level * 12;
  wall(ctx, -64, -4, 128, keepH, stone, 0, 5);
  // crenellations
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.rect(-64 + i * 17, -4 - keepH - 9, 10, 10);
    fillStroke(ctx, stone, shade(stone, -0.4), 1.6);
  }
  door(ctx, -16, -4, 32, 44, '#8A5528');
  win(ctx, -48, -keepH + 30, 16, 22, true, t);
  win(ctx, 32, -keepH + 30, 16, 22, true, t);
  if (level >= 2) {
    // central tower
    const ch = 60 + level * 14;
    wall(ctx, -24, -4 - keepH, 48, ch, stone, 0, 9);
    win(ctx, -7, -keepH - ch + 34, 14, 20, true, t);
    roof(ctx, -24, -4 - keepH - ch, 48, 48 + level * 6, roofC, level >= 3 ? 'dome' : 'cone');
    flag(ctx, 0, -4 - keepH - ch - 48 - level * 8, '#E8463A', t, 1.2);
  }
  if (level >= 3) {
    // golden trims
    ctx.strokeStyle = '#FFD54A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-64, -keepH * 0.55);
    ctx.lineTo(64, -keepH * 0.55);
    ctx.stroke();
    // dragon emblem
    ctx.fillStyle = '#E8463A';
    ell(ctx, 0, -keepH + 12, 12, 12);
    ctx.fill();
    ctx.fillStyle = '#FFD54A';
    sparkleStar(ctx, 0, -keepH + 12, 8, '#FFD54A');
  }
  if (level >= 4) {
    for (let i = 0; i < 6; i++) {
      const a = t * 0.8 + i;
      sparkleStar(ctx, Math.cos(a) * 110, -120 + Math.sin(a * 1.3) * 80, 3 + Math.sin(t * 4 + i) * 2, '#FFF6C2');
    }
  }
  bush(ctx, -100, 18, 12);
  bush(ctx, 100, 18, 12);
  flowers(ctx, -60, 20, 50, 6, 4);
  flowers(ctx, 60, 20, 50, 6, 5);
}

/** Where eggs sit in the hatchery's nests (world offsets from the building). */
export function hatcheryNests(level: number): { x: number; y: number }[] {
  if (level <= 0) return [];
  return [
    { x: -48, y: 22 },
    { x: 0, y: 34 },
    { x: 48, y: 22 },
  ].slice(0, Math.max(1, Math.min(3, level)));
}

function nestBowl(ctx: Ctx, x: number, y: number, s: number, tidy: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ell(ctx, 0, 0, 24, 10);
  fillStroke(ctx, tidy ? '#C9963F' : '#8C7A5A', tidy ? '#7A5A28' : '#5A4A30', 2);
  ctx.strokeStyle = tidy ? '#E8C07A' : '#A8946A';
  ctx.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6 - 6, -5 + Math.abs(i));
    ctx.quadraticCurveTo(i * 6, 4, i * 6 + 6, -4 + Math.abs(i));
    ctx.stroke();
  }
  if (!tidy) {
    ctx.strokeStyle = '#6E5A3A';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-20 + i * 10, -2);
      ctx.lineTo(-26 + i * 13, -12 + (i % 2) * 6);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#FFFFFF';
    ell(ctx, 16, -6, 4, 1.6);
    ctx.fill();
  }
  ctx.restore();
}

function drawHatchery(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 90, 22);
  if (level === 0) {
    base(ctx, 80, 22, '#9C957F');
    ctx.beginPath();
    ctx.moveTo(-55, -2);
    ctx.bezierCurveTo(-55, -90, 30, -100, 40, -40);
    ctx.lineTo(25, -50);
    ctx.lineTo(15, -30);
    ctx.lineTo(10, -2);
    ctx.closePath();
    fillStroke(ctx, STONE_RUIN, shade(STONE_RUIN, -0.4), 2);
    rubble(ctx, 35, 6, 6, 14, STONE_RUIN, 7);
    nestBowl(ctx, -10, 20, 1, false);
    vines(ctx, -55, -2, 40, 60, 3);
    return;
  }
  base(ctx, 88, 24, '#D9C49A');
  const dome = level >= 3 ? '#9BE3F2' : '#F2E3C9';
  // egg-shaped main hall
  ctx.beginPath();
  ctx.moveTo(-58, -4);
  ctx.bezierCurveTo(-62, -95 - level * 10, 62, -95 - level * 10, 58, -4);
  ctx.closePath();
  fillStroke(ctx, dome, shade(dome, -0.4), 2.2);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(shade(dome, -0.25), 0.6);
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-70, -i * 20);
    ctx.quadraticCurveTo(0, -i * 20 - 8, 70, -i * 20);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ell(ctx, -22, -55, 14, 30);
  ctx.fill();
  ctx.restore();
  // straw roof band
  ctx.beginPath();
  ctx.moveTo(-50, -40);
  ctx.quadraticCurveTo(0, -55, 50, -40);
  ctx.lineTo(54, -28);
  ctx.quadraticCurveTo(0, -42, -54, -28);
  ctx.closePath();
  fillStroke(ctx, '#E8B84A', '#A87A28', 1.6);
  door(ctx, -13, -4, 26, 36, '#B5793E');
  win(ctx, -42, -18, 12, 16, true, t);
  win(ctx, 30, -18, 12, 16, true, t);
  // glowing crystal on top
  if (level >= 2) {
    const glow = 0.6 + Math.sin(t * 2) * 0.25;
    ctx.shadowColor = '#FFE08A';
    ctx.shadowBlur = 14 * glow;
    crystal(ctx, 0, -92 - level * 10, 26, '#FFD86B');
    ctx.shadowBlur = 0;
  }
  if (level >= 3) {
    for (let i = 0; i < 4; i++) sparkleStar(ctx, -60 + i * 40, -110 + Math.sin(t * 2 + i) * 6, 3, '#FFF6C2');
  }
  for (const n of hatcheryNests(level)) nestBowl(ctx, n.x, n.y, 0.9, true);
}

/** Field rectangles on a farm (world offsets): x, y, w, h. */
export function farmFieldRects(fields: number): { x: number; y: number; w: number; h: number }[] {
  const all = [
    { x: -88, y: 2, w: 56, h: 30 },
    { x: -26, y: 8, w: 56, h: 30 },
    { x: 36, y: 2, w: 56, h: 30 },
    { x: -56, y: 42, w: 56, h: 26 },
  ];
  return all.slice(0, fields);
}

function drawFarm(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 105, 30, 0, 14);
  const fields = level === 0 ? 3 : Math.min(4, level + 1);
  // barn behind
  const bx = -20;
  const by = -10;
  if (level === 0) {
    wall(ctx, bx - 30, by, 60, 34, '#A88E7A', 0.6, 31);
    rubble(ctx, bx, by + 6, 4, 12, '#9A7A5A', 31);
  } else {
    const red = level >= 3 ? '#E05A4A' : '#C9483A';
    ctx.beginPath();
    ctx.rect(bx - 34, by - 44, 68, 44);
    fillStroke(ctx, red, shade(red, -0.4), 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 12, by - 30, 24, 30);
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - 30);
    ctx.lineTo(bx + 12, by);
    ctx.moveTo(bx + 12, by - 30);
    ctx.lineTo(bx - 12, by);
    ctx.stroke();
    roof(ctx, bx - 34, by - 44, 68, 30, '#6E4A3A');
    if (level >= 2) {
      // silo
      ctx.beginPath();
      ctx.rect(bx + 40, by - 60, 22, 60);
      fillStroke(ctx, '#D9DEE6', '#8A93A3', 2);
      roof(ctx, bx + 40, by - 60, 22, 16, '#8A93A3', 'dome');
    }
    if (level >= 3) {
      // sunflowers
      for (let i = 0; i < 3; i++) {
        const fx = bx - 60 + i * 10;
        ctx.strokeStyle = '#4FA84A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, by);
        ctx.lineTo(fx, by - 26 - i * 3);
        ctx.stroke();
        ctx.fillStyle = '#FFD84A';
        ell(ctx, fx, by - 28 - i * 3, 5, 5);
        ctx.fill();
        ctx.fillStyle = '#8A5528';
        ell(ctx, fx, by - 28 - i * 3, 2, 2);
        ctx.fill();
      }
    }
  }
  // fields
  for (const f of farmFieldRects(fields)) {
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 6);
    fillStroke(ctx, level === 0 ? '#9A8A5A' : '#8A5A35', level === 0 ? '#6E6240' : '#5E3A1E', 2);
    if (level === 0) {
      // weeds
      ctx.strokeStyle = '#7A8A3E';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const wx = f.x + 6 + i * 9;
        ctx.beginPath();
        ctx.moveTo(wx, f.y + f.h - 4);
        ctx.lineTo(wx - 3, f.y + 6);
        ctx.moveTo(wx, f.y + f.h - 4);
        ctx.lineTo(wx + 4, f.y + 8);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = '#6E4428';
      ctx.lineWidth = 1.5;
      for (let r = 1; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(f.x + 4, f.y + (f.h * r) / 3);
        ctx.lineTo(f.x + f.w - 4, f.y + (f.h * r) / 3);
        ctx.stroke();
      }
    }
  }
  // fence
  ctx.strokeStyle = level === 0 ? '#8A7A5A' : '#B5793E';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 9; i++) {
    const fx = -100 + i * 25;
    if (level === 0 && i % 3 === 1) continue;
    ctx.beginPath();
    ctx.moveTo(fx, 78);
    ctx.lineTo(fx, 64);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-100, 69);
  ctx.lineTo(level === 0 ? -40 : 100, 69);
  ctx.stroke();
  void t;
}

function drawWorkshop(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 80, 20);
  if (level === 0) {
    base(ctx, 72, 20, '#9C957F');
    wall(ctx, -50, -2, 90, 40, '#A89A86', 0.7, 41);
    ctx.save();
    ctx.translate(10, -40);
    ctx.rotate(0.5);
    ctx.fillStyle = '#6E5A3A';
    ctx.fillRect(-40, -4, 80, 8);
    ctx.restore();
    rubble(ctx, 40, 8, 5, 12, '#9A8A70', 41);
    vines(ctx, -50, -2, 60, 40, 7);
    return;
  }
  base(ctx, 76, 22, '#C9B99A');
  const wood = '#C98B4E';
  ctx.beginPath();
  ctx.rect(-52, -60, 104, 58);
  fillStroke(ctx, '#F2E3C9', '#8A6440', 2);
  // timber beams
  ctx.strokeStyle = '#8A5528';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-52, -30);
  ctx.lineTo(52, -30);
  for (const x of [-52, -18, 18, 52]) {
    ctx.moveTo(x, -2);
    ctx.lineTo(x, -60);
  }
  ctx.stroke();
  roof(ctx, -52, -60, 104, 34, '#B5523A');
  // chimney + smoke
  ctx.beginPath();
  ctx.rect(26, -96, 14, 28);
  fillStroke(ctx, '#9C8A7A', '#5A4A3A', 2);
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.35 + i / 3) % 1;
    ctx.fillStyle = `rgba(230,230,230,${0.6 * (1 - p)})`;
    ell(ctx, 33 + p * 10, -100 - p * 40, 6 + p * 8, 5 + p * 6);
    ctx.fill();
  }
  door(ctx, -12, -2, 24, 26, wood);
  win(ctx, -42, -38, 14, 18, true, t);
  // log pile
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#B5793E';
    ell(ctx, 66, 6 - i * 8, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#E8C07A';
    ell(ctx, 79, 6 - i * 8, 4, 4.5);
    ctx.fill();
  }
  if (level >= 2) {
    // big turning gear
    ctx.save();
    ctx.translate(-64, -40);
    ctx.rotate(t * 0.8);
    ctx.fillStyle = '#A9B4C2';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(PI / 4);
      ctx.fillRect(-3, -17, 6, 6);
    }
    ell(ctx, 0, 0, 13, 13);
    fillStroke(ctx, '#C9D2DE', '#6E7A8A', 2);
    ell(ctx, 0, 0, 4, 4);
    ctx.fillStyle = '#6E7A8A';
    ctx.fill();
    ctx.restore();
  }
  if (level >= 3) {
    ctx.shadowColor = '#C9A6FF';
    ctx.shadowBlur = 12;
    crystal(ctx, -60, 10, 24, '#B98CFF', -0.2);
    crystal(ctx, -48, 12, 16, '#9BE8FF', 0.2);
    ctx.shadowBlur = 0;
  }
}

function drawStorage(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 70, 18);
  if (level === 0) {
    base(ctx, 64, 18, '#9C957F');
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#8A7A60';
    ctx.fillRect(-40, -10, 80, 10);
    ctx.restore();
    for (const [x, y, r] of [
      [-30, 4, 0.3],
      [20, 8, -0.4],
      [40, -2, 0.1],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.beginPath();
      ctx.rect(-10, -16, 20, 16);
      fillStroke(ctx, '#A88A60', '#6E5A3A', 1.6);
      ctx.restore();
    }
    return;
  }
  base(ctx, 66, 20, '#C9B99A');
  const w = 70 + level * 6;
  const h = 44 + level * 8;
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h - 2);
  fillStroke(ctx, '#C98B4E', '#7A4A28', 2);
  ctx.strokeStyle = '#A87040';
  ctx.lineWidth = 1.4;
  for (let x = -w / 2 + 8; x < w / 2; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, -h);
    ctx.lineTo(x, -2);
    ctx.stroke();
  }
  roof(ctx, -w / 2, -h, w, 28, level >= 4 ? '#FFC83D' : '#5A8A4A');
  ctx.beginPath();
  ctx.rect(-14, -32, 28, 30);
  fillStroke(ctx, '#7A4A28', '#4A2A18', 2);
  // crates and barrels out front
  const n = Math.min(4, level + 1);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 - 10 + (i % 2) * 14 + (i > 1 ? w + 6 : 0);
    ctx.beginPath();
    ctx.rect(x - 8, 2 - 14, 16, 14);
    fillStroke(ctx, '#D9A066', '#8A5528', 1.6);
    ctx.beginPath();
    ctx.moveTo(x - 8, -12);
    ctx.lineTo(x + 8, 2);
    ctx.strokeStyle = '#8A5528';
    ctx.stroke();
  }
  if (level >= 3) {
    ctx.beginPath();
    ctx.rect(w / 2 - 6, -h - 30, 22, h + 28);
    fillStroke(ctx, '#E8DCC2', '#8A7A5A', 2);
    roof(ctx, w / 2 - 6, -h - 30, 22, 20, '#5A8A4A', 'cone');
  }
  void t;
}

function drawLibrary(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 85, 20);
  const marble = level === 0 ? STONE_RUIN : '#F4EEE2';
  base(ctx, 80, 22, level === 0 ? '#9C957F' : '#D9CBB0');
  // steps
  ctx.beginPath();
  ctx.rect(-64, -10, 128, 10);
  fillStroke(ctx, marble, shade(marble, -0.35), 1.6);
  if (level === 0) {
    for (const [x, h] of [
      [-50, 50],
      [-20, 28],
      [10, 62],
      [40, 20],
    ]) {
      ctx.beginPath();
      ctx.rect(x, -10 - h, 12, h);
      fillStroke(ctx, marble, shade(marble, -0.4), 1.6);
    }
    rubble(ctx, 0, 6, 6, 14, STONE_RUIN, 51);
    ctx.fillStyle = '#E8DCC2';
    ctx.fillRect(-30, 2, 10, 6);
    vines(ctx, -50, -10, 60, 50, 11);
    return;
  }
  // columns
  for (let i = 0; i < 5; i++) {
    const x = -54 + i * 26;
    ctx.beginPath();
    ctx.rect(x, -72, 12, 62);
    fillStroke(ctx, marble, shade(marble, -0.35), 1.6);
    ctx.strokeStyle = rgba(shade(marble, -0.2), 0.7);
    ctx.lineWidth = 1;
    for (const dx of [3, 6, 9]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, -70);
      ctx.lineTo(x + dx, -12);
      ctx.stroke();
    }
  }
  // inner glow and books
  ctx.fillStyle = 'rgba(255,220,140,0.35)';
  ctx.fillRect(-48, -70, 96, 58);
  ctx.beginPath();
  ctx.moveTo(-70, -72);
  ctx.lineTo(0, -108);
  ctx.lineTo(70, -72);
  ctx.closePath();
  fillStroke(ctx, marble, shade(marble, -0.35), 2);
  ctx.fillStyle = '#4A8FE0';
  ell(ctx, 0, -86, 8, 8);
  ctx.fill();
  if (level >= 2) {
    // observatory dome + floating books
    ctx.beginPath();
    ctx.arc(0, -108, 22, PI, 0);
    fillStroke(ctx, '#5A6BE0', '#2A3A9E', 2);
    ctx.save();
    ctx.translate(8, -120);
    ctx.rotate(-0.6);
    ctx.fillStyle = '#C9A066';
    ctx.fillRect(0, -3, 26, 6);
    ctx.restore();
    const cols = ['#E8463A', '#3FA9F5', '#4FB648'];
    for (let i = 0; i < 3; i++) {
      const y = -130 + Math.sin(t * 1.5 + i * 2) * 6;
      const x = -50 + i * 50;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t + i) * 0.2);
      ctx.beginPath();
      ctx.rect(-8, -5, 16, 10);
      fillStroke(ctx, cols[i], shade(cols[i], -0.4), 1.4);
      ctx.fillStyle = '#FFF';
      ctx.fillRect(-7, -1, 14, 2);
      ctx.restore();
    }
  }
}

function drawSanctuary(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 90, 24);
  base(ctx, 86, 26, level === 0 ? '#A39A6A' : '#8CD46A');
  // pond
  ell(ctx, 10, 2, 34, 12);
  fillStroke(ctx, level === 0 ? '#8A9A7A' : '#5CC4F0', level === 0 ? '#6E7A5A' : '#2E8FC0', 2);
  if (level > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.4;
    const r = ((t * 12) % 20) + 4;
    ell(ctx, 10, 2, r, r * 0.35);
    ctx.stroke();
  }
  // arches
  const arch = (x: number, h: number, broken: boolean) => {
    ctx.lineWidth = 7;
    ctx.strokeStyle = broken ? STONE_RUIN : '#F4EEE2';
    ctx.beginPath();
    ctx.moveTo(x - 22, 0);
    ctx.lineTo(x - 22, -h);
    if (!broken) ctx.arc(x, -h, 22, PI, 0);
    else ctx.lineTo(x - 12, -h - 14);
    if (!broken) ctx.lineTo(x + 22, 0);
    ctx.stroke();
    if (broken) {
      ctx.beginPath();
      ctx.moveTo(x + 22, 0);
      ctx.lineTo(x + 22, -h * 0.4);
      ctx.stroke();
    }
  };
  arch(-52, 40, level === 0);
  arch(58, 32, level === 0);
  if (level === 0) {
    rubble(ctx, -10, 18, 4, 10, STONE_RUIN, 61);
    ctx.strokeStyle = '#7A6A4A';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-70 + i * 26, 14);
      ctx.lineTo(-72 + i * 26, 2);
      ctx.stroke();
    }
    return;
  }
  vines(ctx, -74, 0, 44, 60, 61);
  flowers(ctx, -52, -42, 30, 5, 62);
  flowers(ctx, 58, -36, 30, 5, 63);
  flowers(ctx, -20, 22, 90, 10, 64);
  if (level >= 2) {
    // gazebo
    ctx.beginPath();
    ctx.rect(-14, -48, 4, 42);
    ctx.rect(26, -48, 4, 42);
    ctx.fillStyle = '#F4EEE2';
    ctx.fill();
    roof(ctx, -20, -48, 56, 26, '#FF8FB1', 'cone');
    ctx.shadowColor = '#B8FFF0';
    ctx.shadowBlur = 12;
    crystal(ctx, 8, -80 + Math.sin(t * 2) * 3, 16, '#B8FFF0');
    ctx.shadowBlur = 0;
  }
}

function drawHarbour(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  // the dock juts into the sea (down)
  const plank = level === 0 ? '#8A7A60' : '#C98B4E';
  for (let i = 0; i < 6; i++) {
    if (level === 0 && (i === 2 || i === 4)) continue;
    ctx.beginPath();
    ctx.rect(-20, -10 + i * 14, 40, 12);
    fillStroke(ctx, plank, shade(plank, -0.4), 1.5);
  }
  ctx.fillStyle = shade(plank, -0.3);
  for (const [x, y] of [
    [-22, 10],
    [22, 10],
    [-22, 60],
    [22, 60],
  ]) {
    ctx.fillRect(x - 3, y, 6, 26);
  }
  // boathouse
  if (level === 0) {
    wall(ctx, -80, -4, 50, 30, '#A89A86', 0.7, 71);
    // sunken boat
    ctx.save();
    ctx.translate(50, 40);
    ctx.rotate(0.4);
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(0, 14, 22, 0);
    ctx.lineTo(18, -6);
    ctx.lineTo(-16, -6);
    ctx.closePath();
    fillStroke(ctx, '#7A6A50', '#4A3A2A', 1.6);
    ctx.restore();
    return;
  }
  ctx.beginPath();
  ctx.rect(-88, -44, 56, 42);
  fillStroke(ctx, '#F2E3C9', '#8A6440', 2);
  roof(ctx, -88, -44, 56, 24, '#4A8FE0');
  door(ctx, -68, -2, 16, 24, '#8A5528');
  // boat
  const bob = Math.sin(t * 1.6) * 2;
  const big = level >= 2;
  ctx.save();
  ctx.translate(48, 46 + bob);
  ctx.scale(big ? 1.4 : 1, big ? 1.4 : 1);
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.quadraticCurveTo(0, 14, 26, -4);
  ctx.closePath();
  fillStroke(ctx, '#C9483A', '#7A2A20', 1.8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-20, -6, 42, 3);
  ctx.strokeStyle = '#6E5236';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -42);
  ctx.quadraticCurveTo(22, -26, 2, -8);
  ctx.closePath();
  fillStroke(ctx, '#FFFFFF', '#C9C9C9', 1.2);
  if (big) {
    ctx.beginPath();
    ctx.moveTo(-2, -38);
    ctx.quadraticCurveTo(-18, -24, -2, -10);
    ctx.closePath();
    fillStroke(ctx, '#FFE08A', '#C9A040', 1.2);
  }
  flag(ctx, 0, -44, '#FFD54A', t, 0.6);
  ctx.restore();
}

const MONUMENT_TINT: Record<string, { glow: string; stone: string }> = {
  lost: { glow: '#FFE7A3', stone: '#7FE8D4' },
  emberfall: { glow: '#FFB13D', stone: '#FF7A3D' },
  frostmoon: { glow: '#C9F6FF', stone: '#9BD8F2' },
};

function drawMonument(ctx: Ctx, { level, t, island }: BuildingDrawOpts) {
  const tint = MONUMENT_TINT[island ?? 'lost'] ?? MONUMENT_TINT.lost;
  shadow(ctx, 70, 18);
  base(ctx, 62, 18, level ? '#D9CBB0' : '#8C8A7A');
  const stone = level ? '#EDE6D6' : '#8E8C84';
  // steps
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.rect(-50 + i * 10, -8 - i * 8, 100 - i * 20, 8);
    fillStroke(ctx, stone, shade(stone, -0.35), 1.5);
  }
  // obelisk with a dragon head silhouette carved on top
  poly(ctx, [
    [-18, -32],
    [-14, -110],
    [0, -124],
    [14, -110],
    [18, -32],
  ]);
  fillStroke(ctx, stone, shade(stone, -0.4), 2);
  // runes
  ctx.strokeStyle = level ? tint.glow : '#6E6C64';
  ctx.lineWidth = 2;
  if (level) {
    ctx.shadowColor = tint.glow;
    ctx.shadowBlur = 10 + Math.sin(t * 3) * 4;
  }
  for (let i = 0; i < 4; i++) {
    const y = -48 - i * 16;
    ctx.beginPath();
    ctx.moveTo(-6, y);
    ctx.lineTo(0, y - 6);
    ctx.lineTo(6, y);
    ctx.moveTo(0, y - 6);
    ctx.lineTo(0, y + 4);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (level === 0) {
    vines(ctx, -18, -32, 36, 70, 81);
    ctx.fillStyle = 'rgba(110,140,80,0.6)';
    ell(ctx, -6, -40, 10, 6);
    ctx.fill();
    return;
  }
  // floating crystal and light beam
  const fy = -150 + Math.sin(t * 1.8) * 6;
  const beam = ctx.createLinearGradient(0, fy, 0, fy - 260);
  beam.addColorStop(0, rgba(tint.glow, 0.45));
  beam.addColorStop(1, rgba(tint.glow, 0));
  ctx.fillStyle = beam;
  poly(ctx, [
    [-10, fy],
    [-40, fy - 260],
    [40, fy - 260],
    [10, fy],
  ]);
  ctx.fill();
  ctx.shadowColor = tint.glow;
  ctx.shadowBlur = 18;
  crystal(ctx, 0, fy + 14, 30, tint.stone);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 5; i++) {
    const a = t * 1.2 + (i * PI * 2) / 5;
    sparkleStar(ctx, Math.cos(a) * 40, fy + Math.sin(a) * 12, 3, '#FFFFFF');
  }
}

function drawNest(ctx: Ctx, { level }: BuildingDrawOpts) {
  shadow(ctx, 34, 10);
  if (level === 0) {
    nestBowl(ctx, 0, 0, 1.2, false);
    bush(ctx, -30, 6, 9, '#8A9A5A');
    bush(ctx, 28, 8, 8, '#8A9A5A');
    return;
  }
  nestBowl(ctx, 0, 0, 1.25, true);
  flowers(ctx, 0, 14, 60, 4, 91);
}

function drawWindmill(ctx: Ctx, { level, t, activity }: BuildingDrawOpts) {
  shadow(ctx, 50, 14);
  base(ctx, 46, 14, level ? '#C9B99A' : '#9C957F');
  // tower
  poly(ctx, [
    [-24, -2],
    [-16, -96],
    [16, -96],
    [24, -2],
  ]);
  fillStroke(ctx, level ? '#F2E3C9' : STONE_RUIN, '#8A7A5A', 2);
  if (level) roof(ctx, -20, -96, 40, 26, '#C9483A', 'cone');
  door(ctx, -8, -2, 16, 24, level ? '#8A5528' : '#4A3A2A');
  // sails
  ctx.save();
  ctx.translate(0, -84);
  const spin = level ? t * (0.8 + (activity ?? 0) * 2) : 0.4;
  ctx.rotate(spin);
  for (let i = 0; i < 4; i++) {
    if (level === 0 && i % 2) {
      ctx.rotate(PI / 2);
      continue;
    }
    ctx.fillStyle = '#8A5528';
    ctx.fillRect(-2, 0, 4, level ? 58 : 30);
    if (level) {
      ctx.beginPath();
      ctx.rect(3, 12, 14, 44);
      fillStroke(ctx, 'rgba(255,255,255,0.9)', '#C9B99A', 1.2);
    }
    ctx.rotate(PI / 2);
  }
  ctx.restore();
  ell(ctx, 0, -84, 5, 5);
  ctx.fillStyle = '#6E5236';
  ctx.fill();
  if (level >= 2) flag(ctx, 0, -122, '#3FA9F5', t, 0.7);
}

function drawForge(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 72, 18);
  base(ctx, 68, 18, '#4A3A38');
  const stone = level ? '#6E5450' : '#5A4A48';
  // dome-shaped forge
  ctx.beginPath();
  ctx.moveTo(-54, -2);
  ctx.bezierCurveTo(-54, -80, 54, -80, 54, -2);
  ctx.closePath();
  fillStroke(ctx, stone, '#2A1E1E', 2);
  // mouth
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.lineTo(-20, -24);
  ctx.arc(0, -24, 20, PI, 0);
  ctx.lineTo(20, -2);
  ctx.closePath();
  if (level) {
    const g = ctx.createRadialGradient(0, -14, 2, 0, -14, 26);
    g.addColorStop(0, '#FFF2A8');
    g.addColorStop(0.5, '#FF9A2E');
    g.addColorStop(1, '#C9301E');
    fillStroke(ctx, g, '#2A1E1E', 2);
  } else fillStroke(ctx, '#2A2222', '#1A1414', 2);
  // chimney
  ctx.beginPath();
  ctx.rect(20, -100, 16, 40);
  fillStroke(ctx, stone, '#2A1E1E', 2);
  if (level) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.6 + i / 4) % 1;
      ctx.fillStyle = `rgba(255,${140 + p * 80},60,${0.8 * (1 - p)})`;
      ell(ctx, 28 + Math.sin(p * 9) * 6, -104 - p * 50, 3 + p * 3, 3 + p * 3);
      ctx.fill();
    }
  }
  if (level >= 2) {
    ctx.shadowColor = '#FF8A3D';
    ctx.shadowBlur = 12;
    crystal(ctx, -48, 8, 22, '#FF7A3D', -0.2);
    crystal(ctx, 52, 8, 18, '#FFB13D', 0.2);
    ctx.shadowBlur = 0;
  }
}

function drawMine(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 72, 18);
  // snowy rock mound
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.bezierCurveTo(-70, -90, 70, -100, 70, 0);
  ctx.closePath();
  fillStroke(ctx, '#8C9AAE', '#4A5A70', 2);
  ctx.beginPath();
  ctx.moveTo(-50, -50);
  ctx.bezierCurveTo(-30, -82, 30, -88, 52, -54);
  ctx.quadraticCurveTo(20, -62, 0, -56);
  ctx.quadraticCurveTo(-24, -64, -50, -50);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  // entrance with timber frame
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-22, -34);
  ctx.lineTo(22, -34);
  ctx.lineTo(22, 0);
  ctx.closePath();
  fillStroke(ctx, level ? '#2A2A3A' : '#BFE8FF', '#4A3A2A', 2);
  ctx.strokeStyle = '#8A5528';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-24, -36);
  ctx.lineTo(24, -36);
  ctx.lineTo(24, 0);
  ctx.stroke();
  if (!level) {
    // frozen shut
    crystal(ctx, -10, 0, 30, '#D6F2FF', -0.1);
    crystal(ctx, 10, 0, 24, '#BFE8FF', 0.15);
    return;
  }
  ctx.fillStyle = 'rgba(255,220,120,0.6)';
  ell(ctx, 0, -10, 10, 6);
  ctx.fill();
  // rails and cart
  ctx.strokeStyle = '#6E7A8A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-30, 30);
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(-36, 6, 26, 14);
  fillStroke(ctx, '#8A5528', '#4A2A18', 1.6);
  crystal(ctx, -28, 6, 12, '#9BE8FF');
  crystal(ctx, -18, 6, 10, '#C9A6FF');
  if (level >= 2) {
    for (let i = 0; i < 3; i++) sparkleStar(ctx, -40 + i * 40, -70 + Math.sin(t * 2 + i) * 5, 3);
    crystal(ctx, 50, 4, 26, '#9BE8FF', 0.2);
  }
}

function drawLighthouse(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 50, 14);
  base(ctx, 46, 14, '#C9D6E2');
  poly(ctx, [
    [-22, -2],
    [-14, -150],
    [14, -150],
    [22, -2],
  ]);
  fillStroke(ctx, '#FFFFFF', '#8A9AAE', 2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#5A8AD9';
  for (let i = 0; i < 4; i++) ctx.fillRect(-30, -30 - i * 36, 60, 16);
  ctx.restore();
  ctx.beginPath();
  ctx.rect(-16, -176, 32, 26);
  fillStroke(ctx, level ? '#FFF2A8' : '#3B4A66', '#5A6A80', 2);
  roof(ctx, -18, -176, 36, 22, '#3B4A66', 'cone');
  door(ctx, -8, -2, 16, 22, '#5A6A80');
  if (level) {
    const a = t * 1.2;
    const dir = Math.cos(a);
    const g = ctx.createLinearGradient(0, -163, dir * 220, -163);
    g.addColorStop(0, 'rgba(255,245,180,0.6)');
    g.addColorStop(1, 'rgba(255,245,180,0)');
    ctx.fillStyle = g;
    poly(ctx, [
      [0, -168],
      [dir * 220, -210],
      [dir * 220, -120],
      [0, -158],
    ]);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ell(ctx, -26, -40, 14, 6);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------------------------
// Habitats
// ---------------------------------------------------------------------------------------------

export function drawHabitat(ctx: Ctx, type: HabitatType, level: number, t: number, flip = false): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (flip) ctx.scale(-1, 1);
  shadow(ctx, 78, 24, 0, 6);
  switch (type) {
    case 'fire': {
      base(ctx, 74, 30, '#6E4A40');
      ell(ctx, 6, 2, 34, 13);
      const g = ctx.createRadialGradient(6, 2, 2, 6, 2, 34);
      g.addColorStop(0, '#FFF2A8');
      g.addColorStop(0.5, '#FF9A2E');
      g.addColorStop(1, '#D63A1A');
      fillStroke(ctx, g, '#5A2A1E', 2);
      for (const [x, y, s] of [
        [-52, -2, 18],
        [52, 0, 16],
        [-30, 18, 12],
        [40, 18, 12],
      ])
        rock(ctx, x, y, s, '#4A3A3A');
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i / 3) % 1;
        ctx.fillStyle = `rgba(255,${160 + p * 80},60,${1 - p})`;
        ell(ctx, -10 + i * 14 + Math.sin(p * 8) * 3, -p * 30, 2.5, 2.5);
        ctx.fill();
      }
      if (level >= 2) {
        crystal(ctx, -58, -8, 26, '#2A2A3A', -0.2);
        crystal(ctx, 60, -6, 22, '#3A2A3A', 0.2);
      }
      if (level >= 3) {
        // mini volcano
        poly(ctx, [
          [-20, -18],
          [-8, -56],
          [8, -56],
          [20, -18],
        ]);
        fillStroke(ctx, '#5A3A34', '#2A1A1A', 2);
        ctx.fillStyle = '#FF7A1F';
        ell(ctx, 0, -56, 8, 3);
        ctx.fill();
      }
      break;
    }
    case 'water': {
      base(ctx, 74, 30, '#9BD86A');
      ell(ctx, 0, 2, 52, 20);
      fillStroke(ctx, '#3FB4E0', '#1E7AB0', 2.2);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) {
        const r = ((t * 14 + i * 20) % 40) + 4;
        ell(ctx, -6, 4, r, r * 0.38);
        ctx.stroke();
      }
      // waterfall rock
      rock(ctx, 40, -6, 22, '#9AA8B8');
      ctx.fillStyle = 'rgba(200,240,255,0.85)';
      ctx.fillRect(34, -30, 8, 30);
      for (const [x, y, s] of [
        [-56, 4, 10],
        [-40, 18, 8],
      ])
        rock(ctx, x, y, s, '#9AA8B8');
      if (level >= 2) {
        ctx.fillStyle = '#4FB648';
        for (const [x, y] of [
          [-20, 0],
          [6, 10],
        ]) {
          ell(ctx, x, y, 8, 3.5);
          ctx.fill();
        }
        ctx.fillStyle = '#FF8FD0';
        ell(ctx, -20, -2, 2.5, 2.5);
        ctx.fill();
      }
      if (level >= 3) {
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#E8E2D4';
        ctx.beginPath();
        ctx.arc(-30, 0, 26, PI, 0);
        ctx.stroke();
      }
      break;
    }
    case 'earth': {
      base(ctx, 74, 30, '#C9A06A');
      // rocky mound with cave
      ctx.beginPath();
      ctx.moveTo(-40, 6);
      ctx.bezierCurveTo(-40, -50, 40, -54, 44, 6);
      ctx.closePath();
      fillStroke(ctx, '#A88A6A', '#5E4127', 2);
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.bezierCurveTo(-12, -22, 14, -22, 14, 6);
      ctx.closePath();
      fillStroke(ctx, '#3A2A20', '#2A1A10', 1.5);
      crystal(ctx, -54, 10, 20, '#B98CFF', -0.3);
      crystal(ctx, 56, 10, 18, '#7FE0F2', 0.3);
      rock(ctx, 30, 22, 10, '#9A8A70');
      if (level >= 2) crystal(ctx, 22, -30, 22, '#FFD86B', 0.2);
      if (level >= 3) {
        crystal(ctx, -30, -30, 26, '#B98CFF', -0.2);
        crystal(ctx, -66, 0, 16, '#FF8FD0', -0.4);
      }
      break;
    }
    case 'nature': {
      base(ctx, 74, 30, '#7CCB5E');
      // giant leaves
      for (const [x, a, s] of [
        [-40, -0.9, 1],
        [44, -2.2, 0.9],
        [-10, -1.6, 0.8],
      ]) {
        ctx.save();
        ctx.translate(x, 6);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(22 * s, -16 * s, 50 * s, 0);
        ctx.quadraticCurveTo(22 * s, 16 * s, 0, 0);
        fillStroke(ctx, '#4FA84A', '#2A6E2E', 1.8);
        ctx.strokeStyle = '#2A6E2E';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(46 * s, 0);
        ctx.stroke();
        ctx.restore();
      }
      // mushrooms
      for (const [x, y, c] of [
        [30, 18, '#E8463A'],
        [-54, 14, '#FFB13D'],
      ] as const) {
        ctx.fillStyle = '#F4EEE2';
        ctx.fillRect(x - 2, y - 10, 4, 10);
        ctx.beginPath();
        ctx.arc(x, y - 10, 8, PI, 0);
        fillStroke(ctx, c, shade(c, -0.4), 1.2);
        ctx.fillStyle = '#FFF';
        ell(ctx, x - 3, y - 13, 1.5, 1.5);
        ctx.fill();
      }
      flowers(ctx, 0, 18, 110, 8, 101);
      if (level >= 2) vines(ctx, -60, 10, 30, 40, 102);
      if (level >= 3) {
        ctx.fillStyle = '#8A5528';
        ctx.fillRect(48, -50, 10, 54);
        bush(ctx, 53, -40, 22, '#5DB04C');
        flowers(ctx, 53, -70, 30, 4, 103, ['#FF7AB8', '#FFFFFF']);
      }
      break;
    }
    case 'air': {
      base(ctx, 74, 30, '#BDE8F7');
      const bob = Math.sin(t * 1.2) * 4;
      cloud(ctx, -34, -24 + bob, 22);
      cloud(ctx, 34, -40 - bob, 18);
      // perch tower with small windmill
      ctx.fillStyle = '#E8E2D4';
      ctx.fillRect(-4, -54, 8, 58);
      ctx.save();
      ctx.translate(0, -56);
      ctx.rotate(t * 2);
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(PI / 2);
        ctx.fillRect(-2, 0, 4, 18);
      }
      ctx.restore();
      if (level >= 2) cloud(ctx, 0, -76 + bob, 14);
      if (level >= 3) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, 0);
        ctx.quadraticCurveTo(60, -40, 50 + Math.sin(t) * 4, -80);
        ctx.stroke();
        poly(ctx, [
          [50 + Math.sin(t) * 4, -92],
          [60, -80],
          [50 + Math.sin(t) * 4, -68],
          [40, -80],
        ]);
        fillStroke(ctx, '#FF8FD0', '#C9488A', 1.2);
      }
      break;
    }
    case 'ice': {
      base(ctx, 74, 30, '#EAF6FF');
      ell(ctx, -6, 4, 40, 14);
      fillStroke(ctx, '#BFE8FF', '#7FB8DE', 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-14, 6);
      ctx.moveTo(4, -2);
      ctx.lineTo(16, 4);
      ctx.stroke();
      crystal(ctx, 50, 8, 34, '#D6F2FF', 0.15);
      crystal(ctx, 40, 12, 22, '#BFE8FF', -0.2);
      crystal(ctx, -56, 10, 26, '#D6F2FF', -0.2);
      if (level >= 2) {
        // igloo
        ctx.beginPath();
        ctx.arc(-24, -6, 22, PI, 0);
        ctx.closePath();
        fillStroke(ctx, '#FFFFFF', '#9AC4E0', 2);
        ctx.beginPath();
        ctx.arc(-24, -6, 8, PI, 0);
        ctx.fillStyle = '#7FA8C9';
        ctx.fill();
      }
      if (level >= 3) crystal(ctx, 6, -10, 44, '#E9FBFF', 0);
      break;
    }
    case 'lightning': {
      base(ctx, 74, 30, '#5A5480');
      const spires = level >= 3 ? 4 : level >= 2 ? 3 : 2;
      const xs = [-44, 44, 0, -20].slice(0, spires);
      for (const [i, x] of xs.entries()) {
        const h = 40 + (i % 2) * 14 + (i === 2 ? 20 : 0);
        crystal(ctx, x, 6, h, '#FFE14D', (i - 1.5) * 0.1);
        if (Math.sin(t * 7 + i * 2) > 0.6) {
          ctx.strokeStyle = '#FFF7B0';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#FFF27A';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(x, 6 - h);
          ctx.lineTo(x + 6, 6 - h - 10);
          ctx.lineTo(x - 2, 6 - h - 16);
          ctx.lineTo(x + 4, 6 - h - 26);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      rock(ctx, 20, 20, 10, '#6E6890');
      break;
    }
    case 'mystic': {
      base(ctx, 74, 30, '#6A9A8A');
      const n = 4 + level;
      for (let i = 0; i < n; i++) {
        const a = PI + (i / (n - 1)) * PI;
        const x = Math.cos(a) * 58;
        const y = Math.sin(a) * 18 + 6;
        ctx.beginPath();
        ctx.roundRect(x - 6, y - 32, 12, 32, 4);
        fillStroke(ctx, '#B8C2C9', '#5A6A70', 1.6);
        ctx.strokeStyle = rgba('#B8FFF0', 0.6 + Math.sin(t * 2 + i) * 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 22);
        ctx.lineTo(x, y - 26);
        ctx.lineTo(x + 3, y - 22);
        ctx.stroke();
      }
      // glowing plants
      for (const [x, y] of [
        [-20, 16],
        [24, 14],
      ]) {
        ctx.fillStyle = rgba('#B8FFF0', 0.8 + Math.sin(t * 3 + x) * 0.2);
        ctx.shadowColor = '#B8FFF0';
        ctx.shadowBlur = 8;
        ell(ctx, x, y - 8, 4, 4);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#4A8A70';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 6);
        ctx.stroke();
      }
      ctx.shadowColor = '#FFE7A3';
      ctx.shadowBlur = 14;
      crystal(ctx, 0, -22 + Math.sin(t * 1.5) * 4, 18 + level * 3, '#C9A6FF');
      ctx.shadowBlur = 0;
      break;
    }
  }
  // level pips
  for (let i = 0; i < level; i++) {
    ctx.fillStyle = '#FFD54A';
    ctx.strokeStyle = '#B5791E';
    ctx.lineWidth = 1;
    sparkleStar(ctx, -10 + i * 10, 30, 4, '#FFD54A');
  }
  ctx.restore();
}

function rock(ctx: Ctx, x: number, y: number, s: number, c: string) {
  poly(ctx, [
    [x - s, y],
    [x - s * 0.8, y - s * 0.7],
    [x - s * 0.1, y - s],
    [x + s * 0.7, y - s * 0.75],
    [x + s, y],
  ]);
  fillStroke(ctx, c, shade(c, -0.4), 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  poly(ctx, [
    [x - s * 0.7, y - s * 0.65],
    [x - s * 0.1, y - s * 0.92],
    [x, y - s * 0.5],
  ]);
  ctx.fill();
}

function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#BFD6E6';
  ctx.lineWidth = 1.5;
  for (const [dx, dy, r] of [
    [-0.7, 0.1, 0.55],
    [0, -0.25, 0.75],
    [0.7, 0.1, 0.55],
  ]) {
    ell(ctx, x + dx * s, y + dy * s, r * s, r * s * 0.8);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFFFF';
  ell(ctx, x, y + s * 0.15, s * 1.1, s * 0.4);
  ctx.fill();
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

// ---------------------------------------------------------------------------------------------
// Obstacles and caves
// ---------------------------------------------------------------------------------------------

export function drawObstacle(ctx: Ctx, style: ObstacleStyle, done: boolean, t: number, angle = 0) {
  ctx.save();
  ctx.lineJoin = 'round';
  if (style === 'bridge' || style === 'lava') {
    ctx.rotate(angle);
    const water = style === 'bridge';
    if (!done) {
      // broken planks / dark crust bits
      for (let i = 0; i < 5; i++) {
        if (i === 2 || i === 3) continue;
        ctx.save();
        ctx.translate(-40 + i * 20, 0);
        ctx.rotate((i - 2) * 0.15);
        ctx.beginPath();
        ctx.rect(-8, -16, 16, 32);
        fillStroke(ctx, water ? '#8A7A60' : '#3A2A2A', water ? '#4A3A2A' : '#1A1010', 1.6);
        ctx.restore();
      }
      if (!water) {
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.6 + i / 3) % 1;
          ctx.fillStyle = `rgba(255,180,60,${1 - p})`;
          ell(ctx, -10 + i * 10, -p * 30, 3, 3);
          ctx.fill();
        }
      }
    } else {
      // a proper bridge / cooled stone path
      ctx.beginPath();
      ctx.roundRect(-60, -18, 120, 36, 8);
      fillStroke(ctx, water ? '#C98B4E' : '#6E5E5A', water ? '#7A4A28' : '#3A2E2C', 2);
      ctx.strokeStyle = water ? '#A87040' : '#4A3E3C';
      ctx.lineWidth = 1.5;
      for (let x = -50; x < 60; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, -18);
        ctx.lineTo(x, 18);
        ctx.stroke();
      }
      if (water) {
        ctx.strokeStyle = '#8A5528';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-60, -20);
        ctx.quadraticCurveTo(0, -34, 60, -20);
        ctx.moveTo(-60, 20);
        ctx.quadraticCurveTo(0, 6, 60, 20);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  if (done) {
    // a little patch of flowers where it used to be
    flowers(ctx, 0, 0, 60, 6, 7);
    ctx.restore();
    return;
  }
  shadow(ctx, 60, 16);
  switch (style) {
    case 'rubble':
      rubble(ctx, 0, 2, 12, 22, '#A9A49A', 9);
      ctx.save();
      ctx.translate(14, -16);
      ctx.rotate(0.9);
      ctx.beginPath();
      ctx.rect(-10, -32, 20, 46);
      fillStroke(ctx, '#C9C2B0', '#6E6A5E', 2);
      ctx.restore();
      rubble(ctx, -10, 10, 5, 14, '#B5AE9E', 10);
      break;
    case 'vines':
      for (let i = 0; i < 7; i++) {
        const x = -50 + i * 16;
        ctx.strokeStyle = '#3E6A2E';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, 10);
        ctx.bezierCurveTo(x - 14, -20, x + 16, -40, x + Math.sin(t + i) * 3, -58 - (i % 3) * 10);
        ctx.stroke();
        ctx.fillStyle = '#2E5A22';
        for (let j = 0; j < 4; j++) {
          const yy = -10 - j * 14;
          ctx.beginPath();
          ctx.moveTo(x + 2, yy);
          ctx.lineTo(x + 8, yy - 3);
          ctx.lineTo(x + 2, yy - 5);
          ctx.fill();
        }
      }
      bush(ctx, -30, 12, 18, '#3E6A2E');
      bush(ctx, 30, 12, 18, '#3E6A2E');
      flowers(ctx, 0, -20, 80, 5, 12, ['#9A4AC9', '#C96AE0']);
      break;
    case 'boulder':
      ell(ctx, 0, -40, 54, 46);
      fillStroke(ctx, '#9A9AA4', '#4A4A54', 3);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ell(ctx, -18, -62, 18, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(100,140,70,0.6)';
      ell(ctx, 10, -80, 22, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,60,70,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -20);
      ctx.lineTo(20, -40);
      ctx.lineTo(14, -56);
      ctx.stroke();
      break;
    case 'icewall':
      for (let i = 0; i < 7; i++) crystal(ctx, -60 + i * 20, 6, 50 + ((i * 37) % 30), i % 2 ? '#D6F2FF' : '#BFE8FF', (i - 3) * 0.06);
      break;
    case 'snowdrift':
      ctx.beginPath();
      ctx.moveTo(-80, 6);
      ctx.bezierCurveTo(-70, -50, -10, -70, 10, -50);
      ctx.bezierCurveTo(30, -70, 80, -40, 80, 6);
      ctx.closePath();
      fillStroke(ctx, '#FFFFFF', '#AFC9DE', 2.5);
      ctx.fillStyle = 'rgba(180,210,235,0.5)';
      ell(ctx, 20, -10, 40, 10);
      ctx.fill();
      break;
    case 'fog':
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = `rgba(190,170,230,${0.55 - i * 0.05})`;
        ell(ctx, -40 + i * 20 + Math.sin(t + i) * 6, -20 - (i % 2) * 14, 34, 22);
        ctx.fill();
      }
      break;
    default:
      break;
  }
  ctx.restore();
}

export function drawCave(ctx: Ctx, done: boolean, t: number, tint = '#B98CFF') {
  shadow(ctx, 58, 14);
  ctx.beginPath();
  ctx.moveTo(-58, 4);
  ctx.bezierCurveTo(-60, -70, 50, -84, 60, 4);
  ctx.closePath();
  fillStroke(ctx, '#8C8478', '#4A4238', 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ell(ctx, -20, -50, 20, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.bezierCurveTo(-24, -44, 22, -44, 22, 4);
  ctx.closePath();
  if (done) {
    const g = ctx.createRadialGradient(0, -10, 2, 0, -10, 30);
    g.addColorStop(0, '#FFF2C9');
    g.addColorStop(1, '#C9A066');
    fillStroke(ctx, g, '#4A4238', 2);
    crystal(ctx, -10, 2, 18, tint, -0.2);
    crystal(ctx, 8, 2, 14, tint, 0.2);
  } else {
    fillStroke(ctx, '#1E1A22', '#4A4238', 2);
    // two curious eyes... no, just a twinkle
    sparkleStar(ctx, 4, -18, 2 + Math.sin(t * 3) * 1.2, '#FFF6C2');
  }
  bush(ctx, -52, 8, 12, '#5DB04C');
  bush(ctx, 54, 8, 10, '#5DB04C');
}

// ---------------------------------------------------------------------------------------------
// Forage bundles
// ---------------------------------------------------------------------------------------------

export function drawForage(ctx: Ctx, kind: string, t: number) {
  const bob = Math.sin(t * 3) * 1.5;
  shadow(ctx, 16, 5, 0, 2);
  switch (kind) {
    case 'logs':
      for (const [x, y] of [
        [-6, 0],
        [6, 0],
        [0, -8],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ell(ctx, 0, 0, 10, 4.5);
        fillStroke(ctx, '#B5793E', '#6E4428', 1.4);
        ell(ctx, 9, 0, 3.5, 4);
        fillStroke(ctx, '#E8C07A', '#6E4428', 1);
        ctx.restore();
      }
      break;
    case 'stones':
      rubble(ctx, 0, 0, 4, 10, '#B9C2CF', 77);
      break;
    case 'berries':
      bush(ctx, 0, 2, 10, '#4FA84A');
      ctx.fillStyle = '#E8366B';
      for (const [x, y] of [
        [-5, -10],
        [4, -14],
        [6, -6],
        [-2, -4],
      ]) {
        ell(ctx, x, y, 2.6, 2.6);
        ctx.fill();
      }
      break;
    case 'chest':
      ctx.beginPath();
      ctx.roundRect(-12, -14 + bob * 0.3, 24, 14, 3);
      fillStroke(ctx, '#B5793E', '#6E4428', 1.6);
      ctx.beginPath();
      ctx.roundRect(-12, -20 + bob * 0.3, 24, 8, [6, 6, 0, 0]);
      fillStroke(ctx, '#C98B4E', '#6E4428', 1.6);
      ctx.fillStyle = '#FFD54A';
      ctx.fillRect(-2, -14 + bob * 0.3, 4, 5);
      sparkleStar(ctx, 10, -24 + bob, 3 + Math.sin(t * 5) * 1.5, '#FFF6C2');
      break;
    case 'crystal':
      crystal(ctx, -4, 0, 18, '#B98CFF', -0.2);
      crystal(ctx, 5, 0, 13, '#C9A6FF', 0.25);
      sparkleStar(ctx, 0, -22 + bob, 2.5 + Math.sin(t * 4) * 1, '#FFFFFF');
      break;
  }
}

export { bush, crystal, flowers, rock, cloud, sparkleStar, ell as ellipsePath, fillStroke, rubble, flag };
