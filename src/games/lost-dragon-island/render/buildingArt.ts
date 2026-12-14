import type { BuildingKind } from '../data/buildings';
import type { ObstacleStyle } from '../data/islands';
import { rgba, shade } from './color';
import {
  PI,
  TINT,
  base,
  blob,
  block,
  bush,
  crystal,
  dk,
  door,
  ell,
  fillStroke,
  flag,
  flowers,
  glow,
  leafy,
  lg,
  lineOf,
  planks,
  poly,
  rock,
  roof,
  rubble,
  shadow,
  sparkleStar,
  tuft,
  vines,
  wall,
  win,
  type Ctx,
} from './shapes';

/**
 * Buildings, habitats, obstacles and caves. Every building has a ruined look (level 0) and a
 * different look for each level, so upgrades visibly change the island. Drawn with the ground
 * point at (0, 0); buildings grow upwards (negative y). World units.
 */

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
    case 'skytemple':
      drawSkyTemple(ctx, o);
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
  fillStroke(ctx, lg(ctx, -22, -8, 22, 8, tidy ? '#EDC272' : '#A8946A', tidy ? '#C9963F' : '#8C7A5A', tidy ? '#7E4E2C' : '#5A4A40'), tidy ? '#55301E' : '#3E3228', 2.2);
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
    fillStroke(ctx, lg(ctx, -55, -60, 40, 0, shade(STONE_RUIN, 0.25), STONE_RUIN, dk(STONE_RUIN, 0.7)), lineOf(STONE_RUIN), 2.4);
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
  fillStroke(ctx, lg(ctx, -58, -60, 58, 0, shade(dome, 0.3), dome, dk(dome, 0.7)), lineOf(dome), 2.6);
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
  fillStroke(ctx, lg(ctx, -50, 0, 50, 0, '#FFDB7A', '#E8B84A', '#B57F3A'), lineOf('#C99433'), 2);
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
  block(ctx, -52, -2, 104, 58, '#F6E8CF');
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
  block(ctx, 26, -68, 14, 28, '#B09A90', false);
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
    ctx.beginPath();
    ctx.roundRect(52, 1 - i * 8, 27, 9, 4.5);
    fillStroke(ctx, lg(ctx, 0, 1 - i * 8, 0, 10 - i * 8, '#CE9358', '#8A5530'), '#3C2026', 1.6);
    ell(ctx, 78, 5.5 - i * 8, 4, 4.5);
    fillStroke(ctx, '#F0CF94', '#3C2026', 1.4);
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
      fillStroke(
        ctx,
        lg(ctx, 0, -18, 0, 18, shade(water ? '#C98B4E' : '#7A6664', 0.25), water ? '#C98B4E' : '#7A6664', dk(water ? '#C98B4E' : '#7A6664', 0.5)),
        lineOf(water ? '#C98B4E' : '#7A6664'),
        2.4,
      );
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
  if (style === 'rainbow') {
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
      rock(ctx, 0, -6, 56, '#A5A3B4');
      rock(ctx, -44, 10, 18, '#A5A3B4');
      rock(ctx, 46, 12, 14, '#A5A3B4');
      leafy(ctx, 6, -60, 13, '#6FAE4A', 9);
      leafy(ctx, 24, -54, 10, '#5D9C42', 4);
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
      fillStroke(ctx, lg(ctx, -60, -60, 70, 6, '#FFFFFF', '#F0F8FF', '#A9C9EA'), '#5A86B5', 2.6);
      ctx.fillStyle = 'rgba(140,180,225,0.4)';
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

function drawFarm(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 105, 30, 0, 14);
  const bx = -20;
  const by = -10;
  if (level === 0) {
    wall(ctx, bx - 30, by, 60, 34, '#A88E7A', 0.6, 31);
    rubble(ctx, bx, by + 6, 4, 12, '#9A7A5A', 31);
  } else {
    const red = level >= 3 ? '#E05A4A' : '#CF4B3C';
    if (level >= 2) {
      block(ctx, bx + 40, by, 22, 60, '#D3DAE6', false);
      ctx.strokeStyle = 'rgba(60,70,110,0.3)';
      ctx.lineWidth = 1.4;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + 41, by - i * 12);
        ctx.lineTo(bx + 61, by - i * 12);
        ctx.stroke();
      }
      roof(ctx, bx + 40, by - 60, 22, 18, '#8A93B8', 'dome');
    }
    block(ctx, bx - 34, by, 68, 44, red);
    planks(ctx, bx - 34, by, 68, 44, red);
    ctx.beginPath();
    ctx.rect(bx - 13, by - 30, 26, 30);
    fillStroke(ctx, dk(red, 0.35), '#FFF6EA', 3);
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - 29);
    ctx.lineTo(bx + 12, by - 1);
    ctx.moveTo(bx + 12, by - 29);
    ctx.lineTo(bx - 12, by - 1);
    ctx.stroke();
    roof(ctx, bx - 34, by - 44, 68, 32, '#7A4E48');
    if (level >= 3) {
      for (let i = 0; i < 3; i++) {
        const fx = bx - 62 + i * 11;
        const fy = by - 28 - (i % 2) * 7;
        ctx.strokeStyle = '#3E8E45';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(fx, by + 2);
        ctx.lineTo(fx + Math.sin(t + i) * 1.5, fy);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * PI * 2;
          ell(ctx, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 2.8, 2.8);
          fillStroke(ctx, '#FFD23F');
        }
        ell(ctx, fx, fy, 3.6, 3.6);
        fillStroke(ctx, '#8A5530', '#5A3018', 1);
      }
    }
  }
  const soil = level === 0 ? '#9A8A5A' : '#8E5C3C';
  for (const f of farmFieldRects(level === 0 ? 3 : Math.min(4, level + 1))) {
    ctx.beginPath();
    ctx.roundRect(f.x, f.y + 4, f.w, f.h, 8);
    fillStroke(ctx, dk(soil, 0.9), lineOf(soil), 2);
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 8);
    fillStroke(ctx, lg(ctx, f.x, f.y, f.x + f.w, f.y + f.h, shade(soil, 0.18), soil, dk(soil, 0.35)), lineOf(soil), 1.8);
    if (level === 0) {
      for (let i = 0; i < 4; i++) tuft(ctx, f.x + 9 + i * 13, f.y + f.h - 4 - (i % 2) * 8, 1.3, '#7A8A3E');
      continue;
    }
    for (let r = 0; r < 2; r++) {
      const y = f.y + f.h * (0.3 + r * 0.4);
      ctx.strokeStyle = rgba(TINT, 0.28);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.x + 6, y + 2);
      ctx.lineTo(f.x + f.w - 6, y + 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(shade(soil, 0.4), 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x + 6, y);
      ctx.lineTo(f.x + f.w - 6, y);
      ctx.stroke();
    }
  }
  const wood = level === 0 ? '#8A7A5A' : '#C98B4E';
  for (const y of level === 0 ? [70] : [67, 73]) {
    ctx.beginPath();
    ctx.rect(-100, y, level === 0 ? 60 : 200, 3);
    fillStroke(ctx, wood, lineOf(wood), 1);
  }
  for (let i = 0; i < 9; i++) {
    if (level === 0 && i % 3 === 1) continue;
    ctx.beginPath();
    ctx.roundRect(-102 + i * 25, 62, 4.5, 18, 2);
    fillStroke(ctx, shade(wood, 0.12), lineOf(wood), 1.3);
  }
}

function drawStorage(ctx: Ctx, { level }: BuildingDrawOpts) {
  shadow(ctx, 70, 18);
  const crate = (x: number, y: number, s: number, rot = 0, c = '#D9A066') => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.rect(-s / 2, -s * 0.9, s, s * 0.9);
    fillStroke(ctx, lg(ctx, -s / 2, 0, s / 2, 0, shade(c, 0.2), c, dk(c, 0.5)), lineOf(c), 1.8);
    ctx.beginPath();
    ctx.moveTo(-s / 2 + 2, -s * 0.9 + 2);
    ctx.lineTo(s / 2 - 2, -2);
    ctx.strokeStyle = rgba(lineOf(c), 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
  if (level === 0) {
    base(ctx, 64, 18, '#9C957F');
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(-0.25);
    block(ctx, -40, 0, 80, 9, '#8A7A60', false);
    ctx.restore();
    crate(-30, 5, 20, 0.3, '#A88A60');
    crate(20, 9, 20, -0.4, '#A88A60');
    crate(42, -1, 18, 0.1, '#A88A60');
    return;
  }
  base(ctx, 68, 20, '#CDBB9C');
  const w = 70 + level * 6;
  const h = 44 + level * 8;
  const red = level >= 4 ? '#FFC83D' : '#5E9A52';
  if (level >= 3) {
    block(ctx, w / 2 - 6, -2, 22, h + 28, '#EBDDC0');
    win(ctx, w / 2, -h - 2, 10, 15);
    roof(ctx, w / 2 - 6, -h - 30, 22, 24, red, 'cone');
  }
  block(ctx, -w / 2, -2, w, h - 2, '#CD9054');
  planks(ctx, -w / 2, -2, w, h - 2, '#CD9054', 9);
  roof(ctx, -w / 2, -h, w, 30, red);
  ctx.beginPath();
  ctx.roundRect(-16, -35, 32, 33, [8, 8, 0, 0]);
  fillStroke(ctx, lg(ctx, 0, -35, 0, -2, '#3A2030', '#6E4030'), '#FFE0A8', 2.4);
  ctx.strokeStyle = '#4A2A24';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-17.5, -35, 35, 33);
  const n = Math.min(4, level + 1);
  for (let i = 0; i < n; i++) crate(-w / 2 - 8 + (i % 2) * 15 + (i > 1 ? w + 4 : 0), 6 + (i % 2) * 2, 17);
}

function drawLibrary(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 85, 20);
  const m = level === 0 ? STONE_RUIN : '#F6F0E6';
  base(ctx, 80, 22, level === 0 ? '#9C957F' : '#DCCDB2');
  const column = (x: number, h: number) => {
    block(ctx, x, -10, 12, h, m, false);
    ctx.strokeStyle = rgba(lineOf(m), 0.28);
    ctx.lineWidth = 1.2;
    for (const dx of [4, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, -10 - h + 2);
      ctx.lineTo(x + dx, -12);
      ctx.stroke();
    }
  };
  if (level === 0) {
    block(ctx, -64, 0, 128, 10, m, false);
    for (const [x, h] of [
      [-50, 50],
      [-20, 28],
      [10, 62],
      [40, 20],
    ])
      column(x, h);
    rubble(ctx, 0, 6, 6, 14, STONE_RUIN, 51);
    vines(ctx, -50, -10, 60, 50, 11);
    return;
  }
  block(ctx, -66, 2, 132, 7, m, false);
  block(ctx, -60, -5, 120, 6, m, false);
  // shelves glowing inside
  ctx.fillStyle = lg(ctx, 0, -72, 0, -10, '#6E4A5A', '#C98A4A');
  ctx.fillRect(-52, -72, 104, 62);
  const books = ['#E8574A', '#3FA9F5', '#5DBB53', '#FFC83D', '#9A6BFF'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 17; i++) {
      ctx.fillStyle = books[(i * 3 + row) % 5];
      const bh = 11 + ((i * 7 + row * 5) % 5);
      ctx.fillRect(-50 + i * 6, -54 + row * 19 - bh, 4.6, bh);
    }
    ctx.fillStyle = '#4A2A34';
    ctx.fillRect(-52, -54 + row * 19, 104, 3);
  }
  glow(ctx, 0, -34, 50, '#FFD98A', 0.45);
  for (let i = 0; i < 5; i++) column(-58 + i * 26, 62);
  if (level >= 2) {
    ctx.beginPath();
    ctx.arc(0, -100, 25, PI, 0);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, -24, 0, 24, 0, '#8C9BFF', '#5A6BE0', '#33358E'), '#22245E', 2.4);
    ctx.save();
    ctx.translate(6, -116);
    ctx.rotate(-0.6);
    block(ctx, 0, 4, 30, 8, '#E8B84A', false);
    ctx.restore();
    ctx.strokeStyle = '#22245E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -125);
    ctx.lineTo(0, -100);
    ctx.stroke();
  }
  poly(ctx, [
    [-74, -72],
    [0, -110],
    [74, -72],
  ]);
  fillStroke(ctx, lg(ctx, -70, -100, 70, -72, shade(m, 0.4), m, dk(m, 0.5)), lineOf(m), 2.4);
  poly(ctx, [
    [-52, -76],
    [0, -103],
    [52, -76],
  ]);
  fillStroke(ctx, rgba(TINT, 0.12));
  ell(ctx, 0, -86, 9, 9);
  fillStroke(ctx, lg(ctx, -8, -94, 8, -78, '#8FD0FF', '#2F6FD0'), '#1F3F80', 1.8);
  sparkleStar(ctx, 0, -86, 5, '#FFF6C2');
  if (level >= 2) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-52 + i * 52, -134 + Math.sin(t * 1.5 + i * 2) * 6);
      ctx.rotate(Math.sin(t + i) * 0.2);
      for (const d of [-1, 1]) {
        poly(ctx, [
          [0, 2],
          [d * 11, -3],
          [d * 11, -10],
          [0, -5],
        ]);
        fillStroke(ctx, '#FFFDF2', lineOf(books[i]), 1.4);
      }
      poly(ctx, [
        [-12, -2],
        [0, 4],
        [12, -2],
        [12, 0],
        [0, 7],
        [-12, 0],
      ]);
      fillStroke(ctx, books[i], lineOf(books[i]), 1.2);
      ctx.restore();
    }
  }
}

function drawSanctuary(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 90, 24);
  base(ctx, 86, 26, level === 0 ? '#A39A6A' : '#8CD46A');
  const stone = level === 0 ? STONE_RUIN : '#F8F1E6';
  const arch = (x: number, h: number, broken: boolean) => {
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(x - 22, 0);
      ctx.lineTo(x - 22, -h);
      if (broken) ctx.lineTo(x - 12, -h - 14);
      else {
        ctx.arc(x, -h, 22, PI, 0);
        ctx.lineTo(x + 22, 0);
      }
      if (broken) {
        ctx.moveTo(x + 22, 0);
        ctx.lineTo(x + 22, -h * 0.4);
      }
    };
    ctx.lineCap = 'butt';
    for (const [w, c] of [
      [12, lineOf(stone)],
      [8, dk(stone, 0.3)],
      [4, shade(stone, 0.5)],
    ] as const) {
      trace();
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    ctx.lineCap = 'round';
  };
  blob(ctx, 10, 4, 38, 14, 3, 0.05);
  fillStroke(ctx, level === 0 ? '#8E8664' : '#F0E0B4', rgba(TINT, 0.4), 1.4);
  blob(ctx, 10, 3, 34, 11.5, 3, 0.05);
  fillStroke(ctx, level === 0 ? '#8A9A7A' : lg(ctx, -20, -8, 40, 14, '#2E9AD6', '#5CC9F0', '#B0F0FA'), level === 0 ? '#5E6A4A' : '#1E6FA0', 1.8);
  if (level > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    const r = (((t * 12) % 20) + 20) % 20;
    ell(ctx, 10, 3, r + 4, (r + 4) * 0.35);
    ctx.stroke();
  }
  arch(-52, 40, level === 0);
  arch(58, 32, level === 0);
  if (level === 0) {
    rubble(ctx, -10, 18, 4, 10, STONE_RUIN, 61);
    for (let i = 0; i < 5; i++) tuft(ctx, -66 + i * 30, 15, 1.4, '#7A6A3E');
    return;
  }
  for (const [x, h] of [
    [-52, 40],
    [58, 32],
  ]) {
    for (let i = 0; i < 6; i++) {
      const a = PI + (i / 5) * PI;
      leafy(ctx, x + Math.cos(a) * 22, -h + Math.sin(a) * 22, 6.5, i % 2 ? '#5DB04C' : '#78C850', i + 3);
    }
    flowers(ctx, x, -h - 20, 34, 4, 62 + h);
  }
  flowers(ctx, -20, 20, 90, 9, 64);
  tuft(ctx, -30, 8, 1.2, '#3E8E3E');
  tuft(ctx, 50, 18, 1.2, '#3E8E3E');
  if (level >= 2) {
    block(ctx, -16, -5, 5, 44, '#FFF6EE', false);
    block(ctx, 31, -5, 5, 44, '#FFF6EE', false);
    roof(ctx, -20, -48, 60, 30, '#FF8FB1', 'cone');
    crystal(ctx, 10, -80 + Math.sin(t * 2) * 3, 18, '#8FF2DC');
  }
}

function drawHarbour(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  const plank = level === 0 ? '#8A7A60' : '#CB8E52';
  for (const x of [-22, 22])
    for (const y of [14, 66]) {
      ctx.beginPath();
      ctx.roundRect(x - 4, y, 8, 26, 3);
      fillStroke(ctx, lg(ctx, x - 4, 0, x + 4, 0, shade(plank, 0.05), dk(plank, 0.8)), lineOf(plank), 1.6);
    }
  for (let i = 0; i < 6; i++) {
    if (level === 0 && (i === 2 || i === 4)) continue;
    const off = (i % 2) * 2 - 1;
    ctx.beginPath();
    ctx.roundRect(-22 + off, -10 + i * 14, 44, 12.5, 2.5);
    fillStroke(ctx, lg(ctx, -22, 0, 22, 0, shade(plank, 0.2), plank, dk(plank, 0.4)), lineOf(plank), 1.8);
    ctx.strokeStyle = rgba(lineOf(plank), 0.25);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-14, -4 + i * 14);
    ctx.lineTo(10, -4 + i * 14);
    ctx.stroke();
  }
  if (level === 0) {
    wall(ctx, -80, -4, 50, 30, '#A89A86', 0.7, 71);
    ctx.save();
    ctx.translate(50, 40);
    ctx.rotate(0.4);
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(0, 14, 22, 0);
    ctx.lineTo(18, -6);
    ctx.lineTo(-16, -6);
    ctx.closePath();
    fillStroke(ctx, '#7A6A50', lineOf('#7A6A50'), 2);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(-60, 0);
  shadow(ctx, 40, 10);
  ctx.restore();
  block(ctx, -88, -2, 56, 42, '#F4E6CC');
  win(ctx, -50, -16, 11, 15, true, t);
  door(ctx, -78, -2, 17, 27);
  roof(ctx, -88, -44, 56, 28, '#4A8FE0');
  const bob = Math.sin(t * 1.6) * 2;
  const s = level >= 2 ? 1.4 : 1.05;
  ctx.save();
  ctx.translate(52, 46 + bob);
  ctx.scale(s, s);
  if (level >= 3) {
    // the sky boat: a balloon carries it up to Skyhaven
    ctx.strokeStyle = '#6E4A3A';
    ctx.lineWidth = 1.4;
    for (const x of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(x, -6);
      ctx.lineTo(x * 1.1, -40);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -60, 30, 25, 0, 0, PI * 2);
    fillStroke(ctx, lg(ctx, -28, -70, 28, -44, '#FFF0C9', '#FFB0CF', '#B55CA8'), '#5A2A66', 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (const x of [-18, 6]) {
      ctx.beginPath();
      ctx.ellipse(x, -60, 6, 26, 0, 0, PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.strokeStyle = '#6E4A3A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -46);
    ctx.quadraticCurveTo(26, -28, 2, -9);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, 2, 0, 20, 0, '#FFFFFF', '#D9E6F5'), '#7A8AA8', 1.5);
    if (level >= 2) {
      ctx.beginPath();
      ctx.moveTo(-2, -42);
      ctx.quadraticCurveTo(-21, -26, -2, -10);
      ctx.closePath();
      fillStroke(ctx, lg(ctx, -18, 0, -2, 0, '#FFEBA8', '#F2B84A'), '#8A5A1E', 1.5);
    }
    flag(ctx, 0, -46, '#FFD54A', t, 0.6);
  }
  ctx.beginPath();
  ctx.moveTo(-28, -7);
  ctx.bezierCurveTo(-20, 12, 20, 12, 30, -8);
  ctx.quadraticCurveTo(0, -1, -28, -7);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, 0, -8, 0, 10, '#F06A54', '#C9402F', '#7E2438'), '#4A1628', 2);
  ctx.strokeStyle = '#FFE9C4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-25, -4);
  ctx.quadraticCurveTo(0, 3, 27, -5);
  ctx.stroke();
  ctx.restore();
}

const MONUMENT_TINT: Record<string, { glow: string; stone: string }> = {
  lost: { glow: '#FFE7A3', stone: '#7FE8D4' },
  emberfall: { glow: '#FFB13D', stone: '#FF7A3D' },
  frostmoon: { glow: '#C9F6FF', stone: '#9BD8F2' },
  skyhaven: { glow: '#FFF3B8', stone: '#FFD24A' },
};

function drawMonument(ctx: Ctx, { level, t, island }: BuildingDrawOpts) {
  const tint = MONUMENT_TINT[island ?? 'lost'] ?? MONUMENT_TINT.lost;
  shadow(ctx, 70, 18);
  base(ctx, 64, 18, level ? '#DCCDB2' : '#8C8A7A');
  const stone = level ? '#EFE8DA' : '#94928C';
  for (let i = 0; i < 3; i++) block(ctx, -50 + i * 10, 2 - i * 9, 100 - i * 20, 9, stone, false);
  const fy = -156 + Math.sin(t * 1.8) * 6;
  if (level) {
    const beam = ctx.createLinearGradient(0, fy, 0, fy - 240);
    beam.addColorStop(0, rgba(tint.glow, 0.5));
    beam.addColorStop(1, rgba(tint.glow, 0));
    ctx.fillStyle = beam;
    poly(ctx, [
      [-10, fy],
      [-38, fy - 240],
      [38, fy - 240],
      [10, fy],
    ]);
    ctx.fill();
  }
  // two carved dragons curl up either side of the pillar
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 16, -25);
    ctx.bezierCurveTo(d * 48, -28, d * 44, -62, d * 25, -66);
    ctx.bezierCurveTo(d * 40, -78, d * 40, -94, d * 24, -100);
    ctx.lineTo(d * 14, -94);
    ctx.bezierCurveTo(d * 26, -88, d * 24, -78, d * 13, -72);
    ctx.closePath();
    fillStroke(ctx, lg(ctx, -44, 0, 44, 0, shade(stone, 0.2), stone, dk(stone, 0.7)), lineOf(stone), 2);
    ell(ctx, d * 25, -93, 2, 2);
    fillStroke(ctx, level ? tint.glow : lineOf(stone));
  }
  poly(ctx, [
    [-18, -25],
    [-14, -112],
    [0, -128],
    [14, -112],
    [18, -25],
  ]);
  fillStroke(ctx, lg(ctx, -18, 0, 18, 0, shade(stone, 0.35), stone, dk(stone, 0.7)), lineOf(stone), 2.4);
  ctx.strokeStyle = level ? tint.glow : rgba(lineOf(stone), 0.5);
  ctx.lineWidth = 3;
  if (level) {
    ctx.shadowColor = tint.glow;
    ctx.shadowBlur = 10 + Math.sin(t * 3) * 4;
  }
  for (let i = 0; i < 4; i++) {
    const y = -44 - i * 18;
    ctx.beginPath();
    ctx.moveTo(-6, y);
    ctx.lineTo(0, y - 6);
    ctx.lineTo(6, y);
    ctx.moveTo(0, y - 6);
    ctx.lineTo(0, y + 4);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (!level) {
    vines(ctx, -18, -25, 36, 70, 81);
    return;
  }
  crystal(ctx, 0, fy + 16, 34, tint.stone);
  for (let i = 0; i < 5; i++) {
    const a = t * 1.2 + (i * PI * 2) / 5;
    sparkleStar(ctx, Math.cos(a) * 40, fy + Math.sin(a) * 12, 3.4, '#FFFFFF');
  }
}

function drawWindmill(ctx: Ctx, { level, t, activity, island }: BuildingDrawOpts) {
  const sky = island === 'skyhaven';
  shadow(ctx, 50, 14);
  base(ctx, 48, 15, level ? (sky ? '#F0E4D8' : '#CDBB9C') : '#9C957F');
  const c = level ? (sky ? '#FFF8F0' : '#F6E8CF') : STONE_RUIN;
  poly(ctx, [
    [-25, -2],
    [-16, -96],
    [16, -96],
    [25, -2],
  ]);
  fillStroke(ctx, lg(ctx, -24, 0, 24, 0, shade(c, 0.25), c, dk(c, 0.55)), lineOf(c), 2.4);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(lineOf(c), 0.22);
  ctx.lineWidth = 1.4;
  for (let r = 1; r < 8; r++)
    for (let i = -2; i < 3; i++) {
      if ((r * 5 + i * 3) % 4) continue;
      ctx.beginPath();
      ctx.roundRect(i * 13 + (r % 2) * 6, -r * 12, 11, 7, 2);
      ctx.stroke();
    }
  if (level) {
    ctx.fillStyle = lg(ctx, 0, -96, 0, -80, rgba(TINT, 0.34), rgba(TINT, 0));
    ctx.fillRect(-20, -96, 40, 16);
  }
  ctx.restore();
  if (level) {
    win(ctx, -5, -44, 10, 14, true, t);
    roof(ctx, -18, -96, 36, 28, sky ? '#7AA8F0' : '#D2503F', 'cone');
  }
  door(ctx, -8, -2, 16, 25, level ? '#8A5528' : '#4A3A2A');
  if (level >= 2) flag(ctx, 0, -122, '#3FA9F5', t, 0.7);
  ctx.save();
  ctx.translate(0, -84);
  ctx.rotate(level ? t * (0.8 + (activity ?? 0) * 2) : 0.4);
  for (let i = 0; i < 4; i++) {
    if (level || i % 2 === 0) {
      if (level) {
        ctx.beginPath();
        ctx.moveTo(3, 10);
        ctx.quadraticCurveTo(21, 14, 18, 56);
        ctx.lineTo(3, 58);
        ctx.closePath();
        fillStroke(ctx, lg(ctx, 3, 0, 20, 0, '#FFFFFF', sky ? '#BFE0FF' : '#F3E0C4'), '#8A6A50', 1.6);
        ctx.strokeStyle = 'rgba(110,74,58,0.4)';
        ctx.lineWidth = 1.2;
        for (let k = 1; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(3, 10 + k * 12);
          ctx.lineTo(18, 12 + k * 11);
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.roundRect(-2.4, 0, 4.8, level ? 60 : 30, 2);
      fillStroke(ctx, '#9A6238', '#4A2A24', 1.4);
    }
    ctx.rotate(PI / 2);
  }
  ctx.restore();
  ell(ctx, 0, -84, 6, 6);
  fillStroke(ctx, '#E8B84A', '#6E4A1E', 1.8);
}

function drawForge(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 72, 18);
  base(ctx, 70, 19, '#5A464A');
  const c = level ? '#8A6460' : '#665458';
  block(ctx, 20, -56, 18, 48, c, false);
  block(ctx, 17, -100, 24, 8, shade(c, 0.1), false);
  if (level)
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.6 + i / 4) % 1;
      ctx.fillStyle = `rgba(255,${140 + p * 80},60,${0.8 * (1 - p)})`;
      ell(ctx, 29 + Math.sin(p * 9) * 6, -110 - p * 46, 3 + p * 3, 3 + p * 3);
      ctx.fill();
    }
  ctx.beginPath();
  ctx.moveTo(-56, -2);
  ctx.bezierCurveTo(-58, -86, 58, -86, 56, -2);
  ctx.quadraticCurveTo(0, 8, -56, -2);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, -56, -50, 56, 0, shade(c, 0.28), c, dk(c, 0.9)), '#2A1626', 2.6);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(42,22,38,0.35)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 5; r++)
    for (let i = -3; i < 4; i++) {
      ctx.beginPath();
      ctx.roundRect(i * 20 + (r % 2) * 10 - 10, -14 - r * 13, 20, 13, 4);
      ctx.stroke();
    }
  ctx.restore();
  const mouth = (g: number) => {
    ctx.beginPath();
    ctx.moveTo(-20 - g, 0);
    ctx.lineTo(-20 - g, -24);
    ctx.arc(0, -24, 20 + g, PI, 0);
    ctx.lineTo(20 + g, 0);
    ctx.closePath();
  };
  if (level) glow(ctx, 0, -14, 64, '#FF8A2E', 0.5);
  mouth(6);
  fillStroke(ctx, lg(ctx, -26, 0, 26, 0, '#C9A49A', '#94706C'), '#2A1626', 2);
  mouth(0);
  if (level) {
    const g = ctx.createRadialGradient(0, -10, 2, 0, -12, 30);
    g.addColorStop(0, '#FFFBD0');
    g.addColorStop(0.45, '#FFB02E');
    g.addColorStop(1, '#D63A1A');
    fillStroke(ctx, g, '#2A1626', 2);
    for (let i = 0; i < 3; i++) {
      const f = Math.sin(t * 9 + i * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(-14 + i * 10, -1);
      ctx.quadraticCurveTo(-16 + i * 10, -14, -8 + i * 9 + f * 0.4, -24 - f);
      ctx.quadraticCurveTo(-4 + i * 9, -12, -4 + i * 10, -1);
      ctx.fillStyle = i % 2 ? '#FFF2A8' : '#FF8A2E';
      ctx.fill();
    }
  } else fillStroke(ctx, '#2A2028', '#1A1018', 2);
  // anvil
  ctx.beginPath();
  ctx.moveTo(-58, 6);
  ctx.lineTo(-34, 6);
  ctx.lineTo(-39, -2);
  ctx.lineTo(-30, -8);
  ctx.lineTo(-30, -13);
  ctx.lineTo(-66, -13);
  ctx.quadraticCurveTo(-60, -5, -52, -4);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, 0, -13, 0, 6, '#A9B0C9', '#5A6080'), '#22243E', 1.8);
  if (level >= 2) {
    crystal(ctx, 60, 10, 26, '#FFB13D', 0.2);
    crystal(ctx, 50, 13, 17, '#FF7A3D', -0.1);
  }
}

function drawMine(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 76, 20);
  ctx.beginPath();
  ctx.moveTo(-74, 2);
  ctx.bezierCurveTo(-78, -28, -56, -40, -46, -58);
  ctx.bezierCurveTo(-30, -88, 22, -92, 38, -64);
  ctx.bezierCurveTo(60, -52, 80, -26, 74, 2);
  ctx.quadraticCurveTo(0, 12, -74, 2);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, -70, -60, 70, 0, '#C9D6EA', '#8FA0BC', '#55628A'), '#2E3A60', 2.6);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(46,58,96,0.28)';
  ctx.lineWidth = 2;
  for (const [a, b, c, d] of [
    [-60, -16, -34, -28],
    [-34, -28, -28, -52],
    [34, -30, 62, -14],
    [34, -30, 30, -56],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-66, -38);
  ctx.quadraticCurveTo(-52, -34, -44, -46);
  ctx.quadraticCurveTo(-30, -40, -20, -54);
  ctx.quadraticCurveTo(-4, -46, 8, -58);
  ctx.quadraticCurveTo(24, -46, 36, -52);
  ctx.quadraticCurveTo(52, -38, 66, -42);
  ctx.lineTo(60, -100);
  ctx.lineTo(-60, -100);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, -50, -80, 60, -40, '#FFFFFF', '#F2F9FF', '#BFD8F0'), 'rgba(80,120,180,0.4)', 1.6);
  ctx.restore();
  poly(ctx, [
    [-21, 4],
    [-19, -34],
    [19, -34],
    [21, 4],
  ]);
  fillStroke(ctx, level ? lg(ctx, 0, -34, 0, 4, '#1A1630', '#4A3A5A') : lg(ctx, 0, -34, 0, 4, '#DDF6FF', '#8FC9EE'), '#1E1830', 2);
  if (level) glow(ctx, 0, -10, 22, '#FFD27A', 0.7);
  for (const [x, y, w, h] of [
    [-27, -36, 8, 41],
    [19, -36, 8, 41],
    [-31, -43, 62, 9],
  ]) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 2);
    fillStroke(ctx, lg(ctx, x, y, x + w, y + h, '#C98B54', '#94603A', '#5E3A40'), '#3A2030', 1.8);
  }
  if (!level) {
    crystal(ctx, -9, 5, 32, '#BFEAFF', -0.1);
    crystal(ctx, 10, 6, 25, '#9BD8F7', 0.15);
    return;
  }
  // lantern
  ell(ctx, 0, -30 + Math.sin(t * 2), 3.4, 4.4);
  fillStroke(ctx, '#FFE08A', '#6E4A1E', 1.2);
  ctx.strokeStyle = '#6E7A9A';
  ctx.lineWidth = 2.4;
  for (const [a, b] of [
    [-9, -34],
    [9, -8],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, 4);
    ctx.lineTo(b, 32);
    ctx.stroke();
  }
  crystal(ctx, -31, 10, 15, '#8FE3FF', -0.2);
  crystal(ctx, -19, 10, 13, '#C9A6FF', 0.15);
  poly(ctx, [
    [-40, 7],
    [-10, 7],
    [-14, 22],
    [-36, 22],
  ]);
  fillStroke(ctx, lg(ctx, -40, 0, -10, 0, '#C98B54', '#8A5530', '#573247'), '#3A2030', 2);
  for (const x of [-32, -18]) {
    ell(ctx, x, 24, 4, 4);
    fillStroke(ctx, '#6E7A9A', '#22243E', 1.4);
  }
  if (level >= 2) {
    crystal(ctx, 52, 8, 32, '#8FE3FF', 0.2);
    crystal(ctx, 64, 10, 20, '#C9A6FF', 0.35);
    for (let i = 0; i < 3; i++) sparkleStar(ctx, -40 + i * 40, -74 + Math.sin(t * 2 + i) * 5, 3.4, '#FFFFFF');
  }
}

function drawLighthouse(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 52, 15);
  base(ctx, 50, 15, '#D3E0EC');
  rock(ctx, -38, 4, 13, '#A5B6CC');
  rock(ctx, 38, 6, 11, '#A5B6CC');
  if (level) {
    const dir = Math.cos(t * 0.9);
    const g = ctx.createLinearGradient(0, -163, dir * 220, -163);
    g.addColorStop(0, 'rgba(255,245,180,0.7)');
    g.addColorStop(1, 'rgba(255,245,180,0)');
    ctx.fillStyle = g;
    poly(ctx, [
      [0, -168],
      [dir * 220, -212],
      [dir * 220, -118],
      [0, -158],
    ]);
    ctx.fill();
  }
  const body = () =>
    poly(ctx, [
      [-23, -2],
      [-14, -148],
      [14, -148],
      [23, -2],
    ]);
  body();
  fillStroke(ctx, '#FFFFFF', '#33406E', 2.4);
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = '#5A8AE0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-30, -24 - i * 36);
    ctx.quadraticCurveTo(0, -16 - i * 36, 30, -24 - i * 36);
    ctx.lineTo(30, -42 - i * 36);
    ctx.quadraticCurveTo(0, -34 - i * 36, -30, -42 - i * 36);
    ctx.fill();
  }
  ctx.fillStyle = lg(ctx, -22, 0, 22, 0, 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0)', rgba(TINT, 0.32));
  ctx.fillRect(-30, -150, 60, 150);
  ctx.restore();
  win(ctx, -5, -88, 10, 14, level > 0, t);
  door(ctx, -8, -2, 16, 25, '#5A6A9A');
  block(ctx, -20, -148, 40, 6, '#E8EEF8', false);
  ctx.beginPath();
  ctx.rect(-14, -176, 28, 22);
  fillStroke(ctx, level ? lg(ctx, 0, -176, 0, -154, '#FFFBD8', '#FFD76A') : '#3B4A66', '#33406E', 2);
  if (level) glow(ctx, 0, -164, 46, '#FFF0A8', 0.8);
  ctx.strokeStyle = '#33406E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -176);
  ctx.lineTo(0, -154);
  ctx.stroke();
  roof(ctx, -16, -176, 32, 24, '#4A5A9E', 'cone');
}

/** Skyhaven's temple: golden dome, blue towers, flags in the wind. */
function drawSkyTemple(ctx: Ctx, { level, t }: BuildingDrawOpts) {
  shadow(ctx, 104, 26);
  if (level === 0) {
    base(ctx, 98, 26, '#B9B2B4');
    wall(ctx, -78, -2, 36, 62, '#BDB8C4', 0.5, 14);
    wall(ctx, -40, -4, 80, 44, '#BDB8C4', 0.6, 15);
    wall(ctx, 42, -2, 36, 74, '#BDB8C4', 0.4, 16);
    door(ctx, -13, -4, 26, 34, '#5A5468');
    rubble(ctx, -30, 12, 7, 15, '#BDB8C4', 17);
    rubble(ctx, 66, 12, 4, 12, '#BDB8C4', 18);
    vines(ctx, -78, -2, 40, 52, 19);
    return;
  }
  base(ctx, 98, 26, '#F0E4D8');
  const th = 84 + level * 14;
  for (const q of [-78, 42]) {
    wall(ctx, q, -2, 36, th, '#FFF6EA', 0, q + 90);
    win(ctx, q + 12, -th + 42, 12, 19, true, t);
    roof(ctx, q, -2 - th, 36, 46, level >= 3 ? '#FFC85A' : '#7AA8F0', 'dome');
    flag(ctx, q + 18, -th - 46, '#FFD54A', t);
  }
  wall(ctx, -44, -4, 88, 82, '#FFF9F0', 0, 15);
  for (const q of [-34, 22]) win(ctx, q, -44, 12, 19, true, t);
  door(ctx, -15, -4, 30, 44, '#7A8FE0');
  ctx.strokeStyle = '#FFD66B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-44, -68);
  ctx.lineTo(44, -68);
  ctx.stroke();
  roof(ctx, -44, -86, 88, level >= 2 ? 72 : 46, level >= 2 ? '#FFC85A' : '#9FB8E8', 'dome');
  flag(ctx, 0, level >= 2 ? -154 : -129, '#FF8FB4', t, 1.2);
  if (level >= 2)
    for (let i = 0; i < 5; i++) {
      const a = t * 0.7 + i * 1.26;
      sparkleStar(ctx, Math.cos(a) * 92, -120 + Math.sin(a * 1.4) * 50, 4, '#FFFBE0');
    }
  flowers(ctx, -58, 20, 50, 5, 41, ['#FFFFFF', '#FFC6E4', '#FFE38A']);
  flowers(ctx, 58, 20, 50, 5, 42, ['#FFFFFF', '#FFC6E4', '#FFE38A']);
}

export function drawCave(ctx: Ctx, done: boolean, t: number, tint = '#B98CFF') {
  shadow(ctx, 62, 16);
  ctx.beginPath();
  ctx.moveTo(-60, 5);
  ctx.bezierCurveTo(-66, -26, -46, -34, -38, -50);
  ctx.bezierCurveTo(-22, -72, 20, -74, 32, -52);
  ctx.bezierCurveTo(52, -42, 66, -20, 60, 5);
  ctx.quadraticCurveTo(0, 14, -60, 5);
  ctx.closePath();
  fillStroke(ctx, lg(ctx, -56, -56, 58, 4, '#C4B8B4', '#8E8288', '#544A66'), '#2E2440', 2.6);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(46,36,64,0.28)';
  ctx.lineWidth = 2;
  for (const [a, b, c, d] of [
    [-52, -14, -30, -24],
    [-30, -24, -22, -48],
    [28, -26, 54, -12],
    [28, -26, 20, -54],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  }
  ctx.fillStyle = '#7DB85A';
  for (const [x, y, r] of [
    [-24, -58, 15],
    [0, -64, 17],
    [22, -58, 13],
  ]) {
    ell(ctx, x, y, r, r * 0.6);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-22, 8);
  ctx.bezierCurveTo(-26, -42, 24, -42, 22, 8);
  ctx.closePath();
  fillStroke(ctx, done ? lg(ctx, 0, -30, 0, 8, '#5A3E66', '#F2CF8A') : lg(ctx, 0, -30, 0, 8, '#14101E', '#322A44'), '#221A34', 2.4);
  if (done) {
    glow(ctx, 0, -6, 34, '#FFE3A0', 0.8);
    crystal(ctx, -10, 6, 21, tint, -0.2);
    crystal(ctx, 9, 7, 16, tint, 0.2);
  } else {
    glow(ctx, 2, -14, 14, tint, 0.5 + Math.sin(t * 2) * 0.2);
    sparkleStar(ctx, 4, -16, 3 + Math.sin(t * 3) * 1.6, '#FFF6C2');
  }
  bush(ctx, -54, 9, 13, '#5DB04C');
  bush(ctx, 55, 9, 11, '#5DB04C');
}
