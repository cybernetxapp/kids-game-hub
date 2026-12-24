import type { DecorArt } from '../data/decorations';
import { rgba, shade } from './color';
import { bush, cloud, crystal, dk, ell, fillStroke, flag, flowers, leafy, lg, lineOf, rock, sparkleStar } from './shapes';

/** Decorations, drawn standing on (0, 0) in world units, in the chosen colour. */

type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;

export function drawDecor(ctx: Ctx, art: DecorArt, color: string, t: number) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (art) {
    case 'tree':
      drawTree(ctx, 'green', color, 1, t);
      break;
    case 'blossom':
      drawTree(ctx, 'blossom', color, 1, t);
      break;
    case 'pine':
      drawTree(ctx, 'snowy', color, 1.05, t);
      break;
    case 'palm':
      drawTree(ctx, 'palm', color, 1, t);
      break;
    case 'flowerbed':
      ell(ctx, 0, 0, 26, 10);
      fillStroke(ctx, '#8A5A35', '#5E3A1E', 1.5);
      flowers(ctx, 0, -2, 44, 9, 3, [color, shade(color, 0.4), color]);
      break;
    case 'bush':
      bush(ctx, 0, 2, 14, color);
      ctx.fillStyle = '#E8366B';
      for (const [x, y] of [
        [-6, -12],
        [5, -16],
        [8, -8],
      ]) {
        ell(ctx, x, y, 2.2, 2.2);
        ctx.fill();
      }
      break;
    case 'path':
      for (const [x, y, r] of [
        [-14, 2, 9],
        [2, -2, 8],
        [16, 3, 8],
      ]) {
        ell(ctx, x, y, r, r * 0.5);
        fillStroke(ctx, color, shade(color, -0.3), 1.4);
      }
      break;
    case 'lantern': {
      ctx.fillStyle = '#4A3A30';
      ctx.fillRect(-2, -36, 4, 36);
      ctx.beginPath();
      ctx.roundRect(-8, -50, 16, 16, 4);
      const glow = 0.7 + Math.sin(t * 2.5) * 0.2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14 * glow;
      fillStroke(ctx, color, '#4A3A30', 2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#4A3A30';
      ctx.beginPath();
      ctx.moveTo(-10, -50);
      ctx.lineTo(0, -58);
      ctx.lineTo(10, -50);
      ctx.fill();
      break;
    }
    case 'bench':
      ctx.fillStyle = shade(color, -0.35);
      ctx.fillRect(-18, -10, 4, 10);
      ctx.fillRect(14, -10, 4, 10);
      ctx.beginPath();
      ctx.roundRect(-22, -14, 44, 6, 2);
      fillStroke(ctx, color, shade(color, -0.4), 1.4);
      ctx.beginPath();
      ctx.roundRect(-22, -28, 44, 8, 3);
      fillStroke(ctx, color, shade(color, -0.4), 1.4);
      ctx.fillRect(-20, -22, 3, 8);
      ctx.fillRect(17, -22, 3, 8);
      break;
    case 'mushroom':
      ctx.fillStyle = '#F4EEE2';
      ctx.beginPath();
      ctx.roundRect(-5, -22, 10, 22, 4);
      fillStroke(ctx, '#F4EEE2', '#B5AE9E', 1.4);
      ctx.beginPath();
      ctx.arc(0, -22, 18, PI, 0);
      ctx.quadraticCurveTo(0, -16, -18, -22);
      fillStroke(ctx, color, shade(color, -0.4), 1.6);
      ctx.fillStyle = '#FFFFFF';
      for (const [x, y, r] of [
        [-8, -30, 3],
        [6, -34, 2.5],
        [10, -26, 2],
      ]) {
        ell(ctx, x, y, r, r);
        ctx.fill();
      }
      break;
    case 'fountain': {
      ell(ctx, 0, 0, 30, 11);
      fillStroke(ctx, color, shade(color, -0.35), 2);
      ell(ctx, 0, -2, 24, 8);
      fillStroke(ctx, '#5CC4F0', '#2E8FC0', 1.5);
      ctx.fillStyle = color;
      ctx.fillRect(-4, -30, 8, 28);
      ell(ctx, 0, -30, 12, 4);
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ctx.strokeStyle = 'rgba(200,240,255,0.9)';
      ctx.lineWidth = 2;
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.quadraticCurveTo(d * 14, -46 - Math.sin(t * 6) * 2, d * 18, -4);
        ctx.stroke();
      }
      break;
    }
    case 'statue': {
      ctx.beginPath();
      ctx.rect(-14, -16, 28, 16);
      fillStroke(ctx, shade(color, -0.1), shade(color, -0.45), 1.6);
      // a little sitting dragon in stone
      ctx.beginPath();
      ctx.ellipse(-2, -30, 12, 14, 0, 0, PI * 2);
      fillStroke(ctx, color, shade(color, -0.4), 1.6);
      ctx.beginPath();
      ctx.ellipse(6, -48, 9, 8, 0, 0, PI * 2);
      fillStroke(ctx, color, shade(color, -0.4), 1.6);
      ctx.beginPath();
      ctx.moveTo(-10, -38);
      ctx.quadraticCurveTo(-26, -58, -12, -54);
      ctx.quadraticCurveTo(-8, -46, -4, -40);
      fillStroke(ctx, shade(color, -0.1), shade(color, -0.4), 1.4);
      ctx.fillStyle = shade(color, -0.5);
      ell(ctx, 9, -50, 1.6, 1.6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -55);
      ctx.lineTo(0, -62);
      ctx.lineTo(5, -56);
      ctx.fillStyle = shade(color, -0.2);
      ctx.fill();
      break;
    }
    case 'crystal':
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 + Math.sin(t * 2) * 4;
      crystal(ctx, -8, 2, 26, color, -0.25);
      crystal(ctx, 6, 2, 34, shade(color, 0.2), 0.1);
      crystal(ctx, 16, 2, 18, color, 0.4);
      ctx.shadowBlur = 0;
      break;
    case 'arch':
      ctx.strokeStyle = '#4FA84A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-24, -30);
      ctx.arc(0, -30, 24, PI, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = PI + (i / 8) * PI;
        const x = Math.cos(a) * 24;
        const y = -30 + Math.sin(a) * 24;
        ctx.fillStyle = i % 2 ? color : '#FFFFFF';
        ell(ctx, x, y, 3.5, 3.5);
        ctx.fill();
      }
      break;
    case 'banner':
      flag(ctx, 0, 0, color, t, 1.6);
      break;
    case 'pond':
      ell(ctx, 0, 0, 30, 12);
      fillStroke(ctx, color, shade(color, -0.4), 2);
      ctx.fillStyle = '#4FB648';
      ell(ctx, -10, -1, 6, 2.5);
      ctx.fill();
      ctx.fillStyle = '#FF8FD0';
      ell(ctx, -10, -3, 2, 2);
      ctx.fill();
      rock(ctx, 24, 4, 7, '#9AA8B8');
      break;
    case 'well':
      ell(ctx, 0, -8, 18, 7);
      fillStroke(ctx, '#3A4A5A', shade(color, -0.4), 1.5);
      ctx.beginPath();
      ctx.rect(-18, -8, 36, 14);
      fillStroke(ctx, color, shade(color, -0.4), 1.6);
      ctx.fillStyle = '#8A5528';
      ctx.fillRect(-16, -40, 3, 32);
      ctx.fillRect(13, -40, 3, 32);
      ctx.beginPath();
      ctx.moveTo(-22, -38);
      ctx.lineTo(0, -52);
      ctx.lineTo(22, -38);
      ctx.closePath();
      fillStroke(ctx, '#C9483A', '#7A2A20', 1.6);
      sparkleStar(ctx, 0, -18 + Math.sin(t * 3) * 2, 3, '#FFF6C2');
      break;
    case 'rock':
      rock(ctx, 0, 0, 16, color);
      ctx.fillStyle = 'rgba(110,160,80,0.7)';
      ell(ctx, -2, -12, 8, 3);
      ctx.fill();
      break;
    case 'bridge':
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.quadraticCurveTo(0, -26, 28, 0);
      ctx.lineTo(28, 6);
      ctx.quadraticCurveTo(0, -20, -28, 6);
      ctx.closePath();
      fillStroke(ctx, color, shade(color, -0.4), 1.8);
      ctx.strokeStyle = shade(color, -0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, -6);
      ctx.quadraticCurveTo(0, -34, 24, -6);
      ctx.stroke();
      break;
    case 'pumpkin':
      for (const [x, y, r] of [
        [-8, 0, 9],
        [9, 2, 7],
      ]) {
        ell(ctx, x, y - r * 0.8, r * 1.15, r * 0.85);
        fillStroke(ctx, color, shade(color, -0.35), 1.5);
        ctx.strokeStyle = rgba(shade(color, -0.35), 0.7);
        ctx.beginPath();
        ctx.moveTo(x, y - r * 1.6);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = '#4FA84A';
        ctx.fillRect(x - 1, y - r * 1.9, 2.4, 4);
      }
      break;
    case 'snowman': {
      ell(ctx, 0, -10, 14, 11);
      fillStroke(ctx, '#FFFFFF', '#AFC9DE', 1.5);
      ell(ctx, 4, -28, 10, 9);
      fillStroke(ctx, '#FFFFFF', '#AFC9DE', 1.5);
      ctx.fillStyle = '#2A2A3A';
      ell(ctx, 7, -30, 1.4, 1.4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -27);
      ctx.lineTo(19, -26);
      ctx.lineTo(12, -24);
      ctx.fillStyle = '#FF8A3D';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(10, -20);
      ctx.lineTo(12, -12);
      ctx.stroke();
      // little horns: a snow dragon!
      ctx.fillStyle = '#BFE8FF';
      ctx.beginPath();
      ctx.moveTo(0, -35);
      ctx.lineTo(-4, -44);
      ctx.lineTo(4, -36);
      ctx.fill();
      break;
    }
    case 'topiary': {
      ctx.fillStyle = '#8A5A35';
      ctx.fillRect(-3, -10, 6, 10);
      ell(ctx, -4, -24, 18, 14);
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ell(ctx, 12, -42, 9, 8);
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ctx.beginPath();
      ctx.moveTo(-18, -26);
      ctx.quadraticCurveTo(-34, -34, -26, -46);
      ctx.lineTo(-18, -36);
      ctx.closePath();
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ctx.fillStyle = '#2A3A2A';
      ell(ctx, 15, -44, 1.5, 1.5);
      ctx.fill();
      break;
    }
    case 'pinwheel': {
      ctx.fillStyle = 'rgba(28,24,60,0.2)';
      ell(ctx, 0, 1, 12, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-2, -36, 4, 37, 2);
      fillStroke(ctx, lg(ctx, -2, 0, 2, 0, '#FFFFFF', '#C9BBDC'), '#5A4A7A', 1.3);
      ctx.translate(0, -38);
      ctx.rotate(t * 2.2);
      for (let i = 0; i < 5; i++) {
        ctx.rotate((PI * 2) / 5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(14, -2, 12, -17);
        ctx.quadraticCurveTo(2, -14, 0, 0);
        ctx.closePath();
        const c = i % 2 ? shade(color, 0.45) : color;
        fillStroke(ctx, c, lineOf(color), 1.4);
      }
      ell(ctx, 0, 0, 3.2, 3.2);
      fillStroke(ctx, '#FFD54A', '#7A5A1E', 1.2);
      break;
    }
    case 'cloudpuff': {
      ctx.fillStyle = 'rgba(28,24,60,0.16)';
      ell(ctx, 0, 1, 18, 5);
      ctx.fill();
      const y = -20 + Math.sin(t * 1.4) * 2.5;
      cloud(ctx, 0, y, 18);
      if (color !== '#FFFFFF') {
        ctx.globalAlpha = 0.45;
        ell(ctx, 0, y + 2, 17, 9);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = '#5A6A98';
      ctx.lineWidth = 1.5;
      for (const x of [-5, 5]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0.15 * PI, 0.85 * PI);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,120,160,0.5)';
      for (const x of [-9, 9]) {
        ell(ctx, x, y + 4, 2.4, 1.6);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

export type TreeKind = 'green' | 'blossom' | 'pine' | 'palm' | 'dead' | 'snowy' | 'ash';

// Trees never change shape, only sway, so each kind and colour is painted once and then stamped.
const TREE = { w: 92, h: 104, foot: 94, scale: 2.5 };
const treeCache = new Map<string, HTMLCanvasElement>();

function treeSprite(kind: TreeKind, color: string): HTMLCanvasElement | null {
  const key = `${kind}${color}`;
  const hit = treeCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = TREE.w * TREE.scale;
  c.height = TREE.h * TREE.scale;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.scale(TREE.scale, TREE.scale);
  ctx.translate(TREE.w / 2, TREE.foot);
  paintTree(ctx, kind, color);
  if (treeCache.size > 60) treeCache.clear();
  treeCache.set(key, c);
  return c;
}

export function drawTree(ctx: Ctx, kind: TreeKind, color: string, s = 1, t = 0) {
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(28,24,60,0.2)';
  for (const r of [25, 18]) {
    ell(ctx, 3, 2, r, r * 0.3);
    ctx.fill();
  }
  ctx.rotate(Math.sin(t * 1.3) * 0.02);
  const sprite = treeSprite(kind, color);
  if (sprite) ctx.drawImage(sprite, -TREE.w / 2, -TREE.foot, TREE.w, TREE.h);
  ctx.restore();
}

function paintTree(ctx: Ctx, kind: TreeKind, color: string) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const G = (x0: number, y0: number, x1: number, y1: number, ...c: string[]) => lg(ctx, x0, y0, x1, y1, ...c);
  if (kind === 'green' || kind === 'blossom') {
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.bezierCurveTo(-3, -4, -4, -16, -5, -30);
    ctx.lineTo(6, -30);
    ctx.bezierCurveTo(4, -16, 4, -5, 10, 2);
    ctx.quadraticCurveTo(4, -1, 1, 3);
    ctx.quadraticCurveTo(-3, -1, -9, 2);
    ctx.closePath();
    fillStroke(ctx, G(-6, 0, 7, 0, '#B57C4C', '#8C5733', '#573247'), '#3C2026', 1.9);
    leafy(ctx, 0, -46, 24, color, 7);
    if (kind === 'blossom')
      for (const [x, y] of [
        [-15, -42],
        [9, -56],
        [16, -38],
        [-3, -32],
        [-5, -64],
      ]) {
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = '#FFF4FA';
          ell(ctx, x + Math.cos(k * 1.257) * 2.4, y + Math.sin(k * 1.257) * 2.2, 1.9, 1.8);
          ctx.fill();
        }
        ctx.fillStyle = '#FF7AB0';
        ell(ctx, x, y, 1.4, 1.4);
        ctx.fill();
      }
  } else if (kind === 'pine' || kind === 'snowy') {
    ctx.beginPath();
    ctx.rect(-4, -14, 8, 15);
    fillStroke(ctx, G(-4, 0, 4, 0, '#9A6440', '#573247'), '#3C2026', 1.7);
    for (let i = 0; i < 3; i++) {
      const y = -9 - i * 15,
        w = 24 - i * 5.5,
        top = y - 28;
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.quadraticCurveTo(w * 0.4, y - 12, w, y - 1);
      ctx.quadraticCurveTo(w * 0.72, y + 5, w * 0.5, y + 1);
      ctx.quadraticCurveTo(w * 0.25, y + 7, 0, y + 2);
      ctx.quadraticCurveTo(-w * 0.25, y + 7, -w * 0.5, y + 1);
      ctx.quadraticCurveTo(-w * 0.72, y + 5, -w, y - 1);
      ctx.quadraticCurveTo(-w * 0.4, y - 12, 0, top);
      ctx.closePath();
      fillStroke(ctx, G(-w, top, w, y, shade(color, 0.28), color, dk(color, 0.8)), lineOf(color), 1.9);
      if (kind === 'snowy') {
        ctx.beginPath();
        ctx.moveTo(0, top + 1);
        ctx.quadraticCurveTo(w * 0.36, y - 14, w * 0.72, y - 5);
        ctx.quadraticCurveTo(w * 0.5, y - 2, w * 0.36, y - 7);
        ctx.quadraticCurveTo(w * 0.16, y - 1, 0, y - 8);
        ctx.quadraticCurveTo(-w * 0.2, y, -w * 0.4, y - 7);
        ctx.quadraticCurveTo(-w * 0.56, y - 2, -w * 0.72, y - 5);
        ctx.quadraticCurveTo(-w * 0.36, y - 14, 0, top + 1);
        ctx.fillStyle = G(-w, 0, w, 0, '#FFFFFF', '#EAF5FF', '#B7D3F0');
        ctx.fill();
      }
    }
  } else if (kind === 'palm') {
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.quadraticCurveTo(-9, -28, 1, -56);
    ctx.lineTo(7, -55);
    ctx.quadraticCurveTo(0, -28, 6, 2);
    ctx.closePath();
    fillStroke(ctx, G(-7, 0, 6, 0, '#D2A06C', '#A06C42', '#6A3F45'), '#43262A', 1.8);
    for (const a of [-3.3, 0.15, -2.75, -0.4, -2.1, -1.0, -1.55]) {
      ctx.save();
      ctx.translate(4, -56);
      ctx.rotate(a);
      const d = Math.cos(a) < 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(10, -9 * d, 24, -8 * d, 33, 7 * d);
      for (let i = 1; i < 6; i++) ctx.lineTo(33 - i * 5.6, (i % 2 ? 1 : 5.5) * d);
      ctx.closePath();
      fillStroke(ctx, G(0, 0, 33, 0, dk(color, 0.6), color, shade(color, 0.3)), lineOf(color), 1.6);
      ctx.restore();
    }
    for (const [x, y] of [
      [0, -53],
      [8, -52],
    ]) {
      ell(ctx, x, y, 3.8, 3.8);
      fillStroke(ctx, '#8A5638', '#3C2026', 1.3);
    }
  } else {
    const c = kind === 'ash' ? '#5A464A' : '#9A8260';
    const br = [
      [0, -20, -5, -32, -15, -37, 3.6],
      [1, -26, 8, -34, 13, -46, 3.6],
      [-14, -37, -20, -40, -21, -47, 2],
      [12, -42, 18, -44, 22, -50, 2],
      [0, 0, 3, -18, -1, -42, 6],
      [0, -38, 0, -46, 5, -52, 2.2],
    ];
    for (const [k, q] of [
      [3, lineOf(c)],
      [0, c],
    ] as const)
      for (const [x0, y0, cx, cy, x1, y1, w] of br) {
        ctx.strokeStyle = q;
        ctx.lineWidth = w + k;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.stroke();
      }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1.5, -2);
    ctx.quadraticCurveTo(0.5, -18, -2.5, -38);
    ctx.stroke();
  }
}
