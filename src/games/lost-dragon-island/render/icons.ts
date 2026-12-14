import { FOOD_BY_ID, isFood, type ResourceId } from '../data/resources';
import { shade } from './color';

/** Small resource icons for the canvas (coins, logs, stones, crystals, embers, frost, food). Size ~ r. */

type Ctx = CanvasRenderingContext2D;

export function drawResourceIcon(ctx: Ctx, id: ResourceId, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  if (isFood(id)) {
    const f = FOOD_BY_ID.get(id)!;
    const [a, b, leaf] = f.colors;
    ctx.fillStyle = a;
    ctx.strokeStyle = b;
    ctx.lineWidth = r * 0.12;
    if (id === 'sweetflower') {
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(ang) * r * 0.45, Math.sin(ang) * r * 0.45, r * 0.38, r * 0.3, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD84A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'dragonberry' || id === 'moonberry') {
      for (const [dx, dy] of [
        [-0.32, 0.15],
        [0.32, 0.15],
        [0, -0.25],
      ]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(-0.12 * r, -0.4 * r, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.72, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.25, -r * 0.15, r * 0.18, r * 0.12, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(r * 0.2, -r * 0.7, r * 0.3, r * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  switch (id) {
    case 'gold': {
      ctx.fillStyle = '#E09A12';
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD54A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8A81E';
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      // tiny dragon-scale mark
      ctx.fillStyle = '#E8A81E';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.32);
      ctx.quadraticCurveTo(r * 0.3, 0, 0, r * 0.32);
      ctx.quadraticCurveTo(-r * 0.3, 0, 0, -r * 0.32);
      ctx.fill();
      break;
    }
    case 'wood':
      ctx.fillStyle = '#B5793E';
      ctx.strokeStyle = '#6E4428';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.roundRect(-r * 0.85, -r * 0.4, r * 1.5, r * 0.8, r * 0.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E8C07A';
      ctx.beginPath();
      ctx.ellipse(r * 0.62, 0, r * 0.3, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#B5793E';
      ctx.beginPath();
      ctx.arc(r * 0.62, 0, r * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'stone':
      ctx.fillStyle = '#B9C2CF';
      ctx.strokeStyle = '#6E7A8A';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.5);
      ctx.lineTo(-r * 0.7, -r * 0.2);
      ctx.lineTo(-r * 0.1, -r * 0.7);
      ctx.lineTo(r * 0.7, -r * 0.35);
      ctx.lineTo(r * 0.8, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.15);
      ctx.lineTo(-r * 0.1, -r * 0.55);
      ctx.lineTo(0, -r * 0.1);
      ctx.fill();
      break;
    case 'crystals':
    case 'frost':
    case 'wind':
    case 'embers': {
      const c = id === 'crystals' ? ['#B98CFF', '#6E44D9'] : id === 'frost' ? ['#BFF2FF', '#5CB8E6'] : id === 'wind' ? ['#A8F0E4', '#2F9FB0'] : ['#FF8A3D', '#D63A1A'];
      ctx.fillStyle = c[0];
      ctx.strokeStyle = c[1];
      ctx.lineWidth = r * 0.1;
      if (id === 'embers') {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.9);
        ctx.quadraticCurveTo(r * 0.8, -r * 0.1, r * 0.5, r * 0.5);
        ctx.quadraticCurveTo(0, r * 0.95, -r * 0.5, r * 0.5);
        ctx.quadraticCurveTo(-r * 0.8, -r * 0.1, 0, -r * 0.9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE14D';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.25, r * 0.28, r * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.55, -r * 0.25);
        ctx.lineTo(r * 0.35, r * 0.8);
        ctx.lineTo(-r * 0.35, r * 0.8);
        ctx.lineTo(-r * 0.55, -r * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.85);
        ctx.lineTo(-r * 0.4, -r * 0.2);
        ctx.lineTo(-r * 0.15, r * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = shade(c[1], 0.2);
      }
      break;
    }
  }
  ctx.restore();
}
