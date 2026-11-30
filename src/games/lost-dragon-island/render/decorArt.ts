import type { DecorArt } from '../data/decorations';
import { bush, crystal, ellipsePath, fillStroke, flag, flowers, rock, sparkleStar } from './buildingArt';
import { rgba, shade } from './color';

/** Decorations, drawn standing on (0, 0) in world units, in the chosen colour. */

type Ctx = CanvasRenderingContext2D;
const PI = Math.PI;

export function drawTree(ctx: Ctx, kind: 'green' | 'blossom' | 'pine' | 'palm' | 'dead' | 'snowy' | 'ash', color: string, s = 1, t = 0) {
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,50,20,0.2)';
  ellipsePath(ctx, 0, 2, 20, 6);
  ctx.fill();
  const sway = Math.sin(t * 1.3) * 0.02;
  ctx.rotate(sway);
  switch (kind) {
    case 'green':
    case 'blossom': {
      ctx.fillStyle = '#8A5A35';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-3, -30);
      ctx.lineTo(3, -30);
      ctx.lineTo(5, 0);
      ctx.fill();
      for (const [dx, dy, r] of [
        [-12, -36, 15],
        [12, -38, 15],
        [0, -52, 18],
        [0, -34, 14],
      ]) {
        ellipsePath(ctx, dx, dy, r, r * 0.92);
        fillStroke(ctx, color, shade(color, -0.3), 1.5);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ellipsePath(ctx, -6, -56, 8, 5);
      ctx.fill();
      if (kind === 'blossom') {
        ctx.fillStyle = '#FFFFFF';
        for (const [dx, dy] of [
          [-14, -40],
          [8, -50],
          [14, -34],
          [-4, -30],
          [0, -60],
        ]) {
          ellipsePath(ctx, dx, dy, 2.2, 2.2);
          ctx.fill();
        }
      }
      break;
    }
    case 'pine':
    case 'snowy': {
      ctx.fillStyle = '#6E4428';
      ctx.fillRect(-3, -12, 6, 12);
      for (let i = 0; i < 3; i++) {
        const y = -10 - i * 16;
        const w = 22 - i * 5;
        ctx.beginPath();
        ctx.moveTo(-w, y);
        ctx.lineTo(0, y - 26);
        ctx.lineTo(w, y);
        ctx.closePath();
        fillStroke(ctx, color, shade(color, -0.35), 1.5);
        if (kind === 'snowy') {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(-w * 0.55, y - 12);
          ctx.lineTo(0, y - 26);
          ctx.lineTo(w * 0.55, y - 12);
          ctx.quadraticCurveTo(0, y - 8, -w * 0.55, y - 12);
          ctx.fill();
        }
      }
      break;
    }
    case 'palm': {
      ctx.strokeStyle = '#9A6A40';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, -30, 4, -56);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = -PI / 2 + (i - 2.5) * 0.55;
        ctx.save();
        ctx.translate(4, -56);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(14, -8, 28, 4);
        ctx.quadraticCurveTo(14, 2, 0, 0);
        fillStroke(ctx, color, shade(color, -0.35), 1.2);
        ctx.restore();
      }
      break;
    }
    case 'dead':
    case 'ash': {
      ctx.strokeStyle = kind === 'ash' ? '#3A2E2C' : '#7A6448';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -36);
      ctx.moveTo(0, -22);
      ctx.lineTo(-12, -36);
      ctx.moveTo(0, -30);
      ctx.lineTo(10, -42);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, -36);
      ctx.lineTo(-16, -44);
      ctx.moveTo(10, -42);
      ctx.lineTo(16, -46);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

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
      ellipsePath(ctx, 0, 0, 26, 10);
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
        ellipsePath(ctx, x, y, 2.2, 2.2);
        ctx.fill();
      }
      break;
    case 'path':
      for (const [x, y, r] of [
        [-14, 2, 9],
        [2, -2, 8],
        [16, 3, 8],
      ]) {
        ellipsePath(ctx, x, y, r, r * 0.5);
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
        ellipsePath(ctx, x, y, r, r);
        ctx.fill();
      }
      break;
    case 'fountain': {
      ellipsePath(ctx, 0, 0, 30, 11);
      fillStroke(ctx, color, shade(color, -0.35), 2);
      ellipsePath(ctx, 0, -2, 24, 8);
      fillStroke(ctx, '#5CC4F0', '#2E8FC0', 1.5);
      ctx.fillStyle = color;
      ctx.fillRect(-4, -30, 8, 28);
      ellipsePath(ctx, 0, -30, 12, 4);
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
      ellipsePath(ctx, 9, -50, 1.6, 1.6);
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
        ellipsePath(ctx, x, y, 3.5, 3.5);
        ctx.fill();
      }
      break;
    case 'banner':
      flag(ctx, 0, 0, color, t, 1.6);
      break;
    case 'pond':
      ellipsePath(ctx, 0, 0, 30, 12);
      fillStroke(ctx, color, shade(color, -0.4), 2);
      ctx.fillStyle = '#4FB648';
      ellipsePath(ctx, -10, -1, 6, 2.5);
      ctx.fill();
      ctx.fillStyle = '#FF8FD0';
      ellipsePath(ctx, -10, -3, 2, 2);
      ctx.fill();
      rock(ctx, 24, 4, 7, '#9AA8B8');
      break;
    case 'well':
      ellipsePath(ctx, 0, -8, 18, 7);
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
      ellipsePath(ctx, -2, -12, 8, 3);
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
        ellipsePath(ctx, x, y - r * 0.8, r * 1.15, r * 0.85);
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
      ellipsePath(ctx, 0, -10, 14, 11);
      fillStroke(ctx, '#FFFFFF', '#AFC9DE', 1.5);
      ellipsePath(ctx, 4, -28, 10, 9);
      fillStroke(ctx, '#FFFFFF', '#AFC9DE', 1.5);
      ctx.fillStyle = '#2A2A3A';
      ellipsePath(ctx, 7, -30, 1.4, 1.4);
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
      ellipsePath(ctx, -4, -24, 18, 14);
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ellipsePath(ctx, 12, -42, 9, 8);
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ctx.beginPath();
      ctx.moveTo(-18, -26);
      ctx.quadraticCurveTo(-34, -34, -26, -46);
      ctx.lineTo(-18, -36);
      ctx.closePath();
      fillStroke(ctx, color, shade(color, -0.35), 1.5);
      ctx.fillStyle = '#2A3A2A';
      ellipsePath(ctx, 15, -44, 1.5, 1.5);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}
