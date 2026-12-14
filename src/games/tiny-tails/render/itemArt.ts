import { foodById } from '../data/foods';
import { itemById } from '../data/items';
import { INK, rr, shape, vgrad } from './scenery';
import { darken, ellipsePath, heartPath, lighten, starPath } from './kit';

/**
 * Small illustrations: food, toys, medicine and messes. Drawn centred on (x, y) at roughly
 * `s` pixels across, so the same art works in the room and on menu buttons.
 */

const TAU = Math.PI * 2;
const LINE = '#5A4A5E';

function blob(c: CanvasRenderingContext2D, path: (c: CanvasRenderingContext2D) => void, fill: string, stroke: string | null = LINE, lw = 2) {
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** Two wisps of steam above hot food. */
function steamOver(c: CanvasRenderingContext2D, t: number) {
  return (dx: number, dy: number) => {
    c.strokeStyle = 'rgba(160,130,170,0.55)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 8; i++) c.lineTo(dx + Math.sin(t * 2.4 + i * 0.8) * 1.8, dy - i * 1.6);
    c.stroke();
  };
}

export function drawFood(c: CanvasRenderingContext2D, id: string, x: number, y: number, s: number, eaten = 0, t = 0) {
  const f = foodById(id);
  if (!f) return;
  const [a, b, d] = f.colors;
  const k = s / 40;
  const steam = steamOver(c, t);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (eaten > 0) {
    c.beginPath();
    c.rect(-30, -30, 60, 60);
    c.arc(14, -10, 16 * eaten + 2, 0, TAU, true);
    c.clip();
  }
  switch (id) {
    case 'yum-bowl':
    case 'veggie-soup':
    case 'berry-porridge':
    case 'noodles':
    case 'sunny-salad':
    case 'seaweed-salad': {
      // bowl with contents
      blob(c, (p) => p.ellipse(0, -4, 17, 6, 0, 0, TAU), id === 'yum-bowl' ? b : id === 'veggie-soup' ? a : id === 'berry-porridge' ? a : id === 'noodles' ? a : a, LINE, 1.6);
      if (id === 'noodles') {
        c.strokeStyle = darken(a, 0.15);
        c.lineWidth = 1.6;
        for (let i = -2; i <= 2; i++) {
          c.beginPath();
          c.moveTo(i * 5 - 3, -6);
          c.quadraticCurveTo(i * 5, -12, i * 5 + 3, -6);
          c.stroke();
        }
        blob(c, (p) => p.ellipse(6, -8, 3, 3, 0, 0, TAU), b, null);
      } else if (id === 'yum-bowl') {
        for (const [px, py] of [[-8, -6], [-2, -8], [5, -7], [10, -5], [1, -4]]) blob(c, (p) => p.ellipse(px, py, 3, 2.4, 0, 0, TAU), a, darken(a, 0.3), 1);
      } else {
        for (const [px, py, col] of [[-7, -6, b], [2, -8, d], [8, -5, b], [-1, -4, d]] as const) blob(c, (p) => p.arc(px, py, 2.6, 0, TAU), col, null);
      }
      blob(c, (p) => {
        p.moveTo(-18, -4);
        p.quadraticCurveTo(-16, 14, 0, 14);
        p.quadraticCurveTo(16, 14, 18, -4);
        p.closePath();
      }, id === 'yum-bowl' ? d : '#FFFFFF');
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillRect(-12, 0, 5, 3);
      break;
    }
    case 'rice-ball':
      blob(c, (p) => {
        p.moveTo(0, -16);
        p.quadraticCurveTo(16, -2, 14, 10);
        p.quadraticCurveTo(0, 14, -14, 10);
        p.quadraticCurveTo(-16, -2, 0, -16);
      }, a);
      blob(c, (p) => p.rect(-8, 2, 16, 10), b, null);
      blob(c, (p) => p.arc(0, -4, 3, 0, TAU), d, null);
      break;
    case 'pancakes':
      for (let i = 0; i < 3; i++) blob(c, (p) => p.ellipse(0, 8 - i * 6, 16, 5, 0, 0, TAU), a);
      blob(c, (p) => {
        p.moveTo(-10, -8);
        p.quadraticCurveTo(0, -14, 10, -8);
        p.quadraticCurveTo(8, -2, 6, 2);
        p.quadraticCurveTo(0, -4, -10, -8);
      }, '#B5651D', null);
      blob(c, (p) => p.rect(-4, -14, 8, 5), b, LINE, 1.2);
      blob(c, (p) => p.arc(9, -12, 3, 0, TAU), d, null);
      break;
    case 'apple':
      for (const [px, r] of [[-7, -0.3], [7, 0.3]] as const) {
        blob(c, (p) => {
          p.ellipse(px, 2, 7, 11, r, 0, Math.PI);
          p.closePath();
        }, b);
        blob(c, (p) => p.ellipse(px, 2, 7, 3, r, Math.PI, TAU), a);
      }
      blob(c, (p) => p.ellipse(0, -12, 5, 2.5, -0.5, 0, TAU), d, null);
      break;
    case 'carrot':
      for (const dx of [-6, 0, 6]) {
        blob(c, (p) => {
          p.moveTo(dx - 3, -10);
          p.lineTo(dx + 3, -10);
          p.lineTo(dx, 14);
          p.closePath();
        }, a, darken(a, 0.35), 1.4);
        blob(c, (p) => p.ellipse(dx, -13, 2, 4, 0, 0, TAU), b, null);
      }
      break;
    case 'sunflower-seeds':
      for (let i = 0; i < 6; i++) {
        const px = ((i % 3) - 1) * 9;
        const py = Math.floor(i / 3) * 9 - 3;
        blob(c, (p) => p.ellipse(px, py, 3.5, 6, (i - 2) * 0.4, 0, TAU), a, null);
        blob(c, (p) => p.ellipse(px, py, 1.5, 4, (i - 2) * 0.4, 0, TAU), b, null);
      }
      break;
    case 'cookie':
      blob(c, (p) => p.arc(0, 0, 14, 0, TAU), a);
      for (const [px, py] of [[-5, -4], [5, -6], [3, 5], [-6, 6], [8, 2]]) blob(c, (p) => p.arc(px, py, 2, 0, TAU), b, null);
      break;
    case 'ice-lolly':
      blob(c, (p) => p.rect(-2, 6, 4, 12), d, LINE, 1.2);
      blob(c, (p) => {
        p.moveTo(-9, 8);
        p.lineTo(-9, -10);
        p.quadraticCurveTo(0, -20, 9, -10);
        p.lineTo(9, 8);
        p.closePath();
      }, a);
      blob(c, (p) => p.rect(-9, -2, 18, 5), b, null);
      break;
    case 'fizzy-berries':
      for (const [px, py, col] of [[-6, 2, a], [6, 2, b], [0, -7, a], [-1, 9, b]] as const) {
        blob(c, (p) => p.arc(px, py, 6, 0, TAU), col);
        c.fillStyle = 'rgba(255,255,255,0.7)';
        c.beginPath();
        c.arc(px - 2, py - 2, 1.5, 0, TAU);
        c.fill();
      }
      blob(c, (p) => p.ellipse(0, -14, 4, 2, 0.4, 0, TAU), d, null);
      break;
    case 'star-jelly':
      c.fillStyle = a;
      starPath(c, 0, 0, 16, true);
      c.strokeStyle = darken(a, 0.35);
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      c.arc(-4, -4, 3, 0, TAU);
      c.fill();
      break;
    case 'cupcake':
      blob(c, (p) => {
        p.moveTo(-11, 0);
        p.lineTo(11, 0);
        p.lineTo(8, 14);
        p.lineTo(-8, 14);
        p.closePath();
      }, b);
      blob(c, (p) => {
        p.moveTo(-13, 2);
        p.quadraticCurveTo(-14, -12, 0, -14);
        p.quadraticCurveTo(14, -12, 13, 2);
        p.closePath();
      }, a);
      blob(c, (p) => p.arc(0, -16, 3.5, 0, TAU), d);
      break;
    case 'melon':
      shape(c, '#5FB565', () => { c.arc(0, -6, 18, 0.1, Math.PI - 0.1); c.closePath(); }, '#2F6B45', 1.8);
      shape(c, '#E6F7C8', () => { c.arc(0, -6, 15.4, 0.08, Math.PI - 0.08); c.closePath(); }, null);
      shape(c, vgrad(c, -6, 10, '#FF8A94', '#F9566C'), () => { c.arc(0, -6, 13.4, 0.04, Math.PI - 0.04); c.closePath(); }, null);
      for (const [px, py] of [[-7, -1], [0, 2], [7, -1], [-3.5, -2.5], [4, -2.5]]) shape(c, '#4A2A30', () => c.ellipse(px, py, 1.1, 1.9, px * 0.05, 0, TAU), null);
      break;
    case 'pizza':
      shape(c, '#FFD166', () => { c.moveTo(-16, -9); c.quadraticCurveTo(0, -15, 16, -9); c.lineTo(1, 17); c.quadraticCurveTo(0, 19, -1, 17); c.closePath(); }, '#A5622B', 1.8);
      shape(c, '#E39A50', () => { c.moveTo(-18, -8); c.quadraticCurveTo(0, -21, 18, -8); c.quadraticCurveTo(17, -5, 14, -6); c.quadraticCurveTo(0, -13, -14, -6); c.quadraticCurveTo(-17, -5, -18, -8); }, '#A5622B', 1.8);
      for (const [px, py, r] of [[-6, -3, 3.6], [6, -2, 3.4], [0, 7, 3.2]]) shape(c, '#F2654F', () => c.arc(px, py, r, 0, TAU), '#B33D33', 1.2);
      for (const [px, py] of [[0, -6], [-2, 2], [5, 4]]) shape(c, '#6DB85C', () => c.ellipse(px, py, 2.6, 1.3, px, 0, TAU), null);
      break;
    case 'dumplings':
      steam(-7, -12); steam(7, -12);
      for (const [px, py] of [[-8, -2], [8, -2], [0, 1]]) {
        shape(c, vgrad(c, -10, 8, '#FFFDF5', '#F3DDBE'), () => { c.moveTo(px - 9, py + 5); c.bezierCurveTo(px - 11, py - 5, px - 3, py - 6, px, py - 10); c.bezierCurveTo(px + 3, py - 6, px + 11, py - 5, px + 9, py + 5); c.closePath(); }, '#A98562', 1.6);
        c.strokeStyle = '#CBA982'; c.lineWidth = 1.2;
        for (const d of [-4, 0, 4]) { c.beginPath(); c.moveTo(px, py - 8); c.quadraticCurveTo(px + d, py - 5, px + d * 1.2, py - 1); c.stroke(); }
      }
      shape(c, '#D79B5E', () => rr(c, -19, 5, 38, 11, 4), '#8C5A30', 1.8);
      c.strokeStyle = '#B97A42'; c.beginPath(); c.moveTo(-18, 10); c.lineTo(18, 10); c.stroke();
      break;
    case 'corn':
      c.rotate(0.5);
      const cob = () => c.ellipse(0, -3, 8.5, 17, 0, 0, TAU);
      shape(c, '#FFD34D', cob, '#B07A1E', 1.8);
      c.save(); c.beginPath(); cob(); c.clip();
      for (let r = 0; r < 9; r++) for (let q = -2; q <= 2; q++) shape(c, (r + q) % 3 ? '#FFE272' : '#FFC53A', () => rr(c, q * 4 - 1.8 + (r % 2), -20 + r * 4, 3.6, 3.6, 1.5), null);
      c.restore();
      for (const d of [-1, 1]) shape(c, '#83C969', () => { c.moveTo(0, 17); c.quadraticCurveTo(d * 15, 10, d * 11, -8); c.quadraticCurveTo(d * 4, 4, 0, 17); }, '#3F7A3A', 1.6);
      break;
    case 'strawberry':
      shape(c, vgrad(c, -12, 18, '#FF7A80', '#E93B58'), () => { c.moveTo(0, 18); c.bezierCurveTo(-10, 12, -19, 0, -14, -8); c.bezierCurveTo(-9, -14, 9, -14, 14, -8); c.bezierCurveTo(19, 0, 10, 12, 0, 18); }, '#9C2440', 1.8);
      for (const [px, py] of [[-8, -3], [0, -4], [8, -3], [-5, 4], [5, 4], [0, 10]]) shape(c, '#FFE7A0', () => c.ellipse(px, py, 1.1, 1.8, 0, 0, TAU), null);
      for (let i = 0; i < 5; i++) shape(c, '#6DB85C', () => c.ellipse(Math.cos(i * 0.785 + Math.PI) * -7, -12 - Math.sin(i * 0.785) * 2.5, 7, 3, (i - 2) * -0.5 + (i === 2 ? 1.57 : 0), 0, TAU), '#3F7A3A', 1.2);
      break;
    case 'cocoa':
      steam(-5, -15); steam(4, -15);
      c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(13, 2, 7, -1.4, 1.4); c.stroke();
      c.strokeStyle = '#FF9DB8'; c.lineWidth = 3.6; c.stroke();
      shape(c, '#FF9DB8', () => rr(c, -14, -10, 27, 26, 7), INK, 1.8);
      shape(c, '#8A5238', () => c.ellipse(-0.5, -9, 13, 4.6, 0, 0, TAU), INK, 1.8);
      for (const [px, py] of [[-6, -10], [1, -12], [6, -9]]) shape(c, '#FFFFFF', () => rr(c, px - 3, py - 2.6, 6, 5.2, 2), '#C9B7CF', 1);
      c.fillStyle = '#FFFFFF'; heartPath(c, -0.5, 4, 4.6, true);
      break;
    case 'big-carrot':
      c.rotate(0.45);
      for (const r of [-0.55, 0, 0.55]) shape(c, '#69B558', () => c.ellipse(Math.sin(r) * 9, -15, 3.4, 8, r, 0, TAU), '#3F7A3A', 1.4);
      shape(c, vgrad(c, -10, 18, '#FFA95C', '#F5823A'), () => {
        c.moveTo(0, 20);
        c.bezierCurveTo(-6, 12, -12, 0, -9, -8);
        c.bezierCurveTo(-5, -13, 5, -13, 9, -8);
        c.bezierCurveTo(12, 0, 6, 12, 0, 20);
      }, '#B85E24', 1.8);
      c.strokeStyle = '#D96F2C';
      c.lineWidth = 1.6;
      for (const [a, b, y] of [[-8, -2, -3], [2, 7, 2], [-5, 0, 8]]) {
        c.beginPath();
        c.moveTo(a, y);
        c.lineTo(b, y + 1);
        c.stroke();
      }
      break;
  }
  c.restore();
}

export function drawMedicine(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = s / 40;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  // a friendly spoon with pink syrup
  blob(c, (p) => p.rect(2, -2, 22, 5), '#D8DEE9');
  blob(c, (p) => p.ellipse(-6, 0, 11, 8, 0, 0, TAU), '#E9EEF5');
  blob(c, (p) => p.ellipse(-6, 0, 7.5, 5, 0, 0, TAU), '#FF8FB8', null);
  c.fillStyle = '#FFFFFF';
  heartPath(c, -6, 0, 2.6, true);
  c.restore();
}

export function drawMedicineIcon(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = s / 40;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  blob(c, (p) => p.rect(-6, -18, 12, 6), '#B78CFF');
  blob(c, (p) => {
    p.moveTo(-12, -10);
    p.lineTo(12, -10);
    p.quadraticCurveTo(14, -10, 14, -6);
    p.lineTo(14, 14);
    p.quadraticCurveTo(14, 17, 10, 17);
    p.lineTo(-10, 17);
    p.quadraticCurveTo(-14, 17, -14, 14);
    p.lineTo(-14, -6);
    p.quadraticCurveTo(-14, -10, -12, -10);
  }, '#FFC1DC');
  blob(c, (p) => p.rect(-10, -1, 20, 12), '#FFFFFF', null);
  c.fillStyle = '#FF6F91';
  heartPath(c, 0, 5, 4, true);
  c.restore();
}

export function drawToy(c: CanvasRenderingContext2D, id: string, x: number, y: number, s: number, t = 0, spin = 0) {
  const item = itemById(id);
  if (!item) return;
  const [a, b, d] = item.colors;
  const k = s / 40;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  switch (id) {
    case 'toy-ball':
      c.rotate(spin);
      blob(c, (p) => p.arc(0, -12, 12, 0, TAU), a);
      c.save();
      c.beginPath();
      c.arc(0, -12, 12, 0, TAU);
      c.clip();
      c.fillStyle = b;
      c.fillRect(-14, -15, 28, 6);
      c.restore();
      c.beginPath();
      c.arc(0, -12, 12, 0, TAU);
      c.strokeStyle = LINE;
      c.lineWidth = 2;
      c.stroke();
      break;
    case 'toy-teddy':
      for (const side of [-1, 1]) blob(c, (p) => p.arc(side * 8, -28, 5, 0, TAU), a);
      blob(c, (p) => p.ellipse(0, -8, 11, 9, 0, 0, TAU), a);
      blob(c, (p) => p.arc(0, -22, 10, 0, TAU), a);
      blob(c, (p) => p.ellipse(0, -19, 5, 3.5, 0, 0, TAU), b, null);
      c.fillStyle = LINE;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(side * 4, -24, 1.6, 0, TAU);
        c.fill();
      }
      c.beginPath();
      c.arc(0, -20, 1.4, 0, TAU);
      c.fill();
      break;
    case 'toy-top':
      c.rotate(Math.sin(t * 8) * 0.08 + spin * 0.02);
      blob(c, (p) => {
        p.moveTo(0, 0);
        p.lineTo(-14, -14);
        p.quadraticCurveTo(0, -24, 14, -14);
        p.closePath();
      }, a);
      blob(c, (p) => p.rect(-14, -16, 28, 4), b, null);
      blob(c, (p) => p.rect(-1.5, -28, 3, 8), d ?? LINE, null);
      break;
    case 'toy-blocks':
      blob(c, (p) => p.rect(-16, -12, 12, 12), a);
      blob(c, (p) => p.rect(-2, -12, 12, 12), b);
      blob(c, (p) => p.rect(-9, -24, 12, 12), d);
      c.fillStyle = '#FFFFFF';
      c.font = 'bold 8px sans-serif';
      c.textAlign = 'center';
      c.fillText('A', -10, -3);
      c.fillText('B', 4, -3);
      c.fillText('C', -3, -15);
      break;
    case 'toy-duck':
      c.rotate(Math.sin(t * 2) * 0.06);
      blob(c, (p) => p.ellipse(0, -8, 14, 8, 0, 0, TAU), a);
      blob(c, (p) => p.arc(6, -20, 7, 0, TAU), a);
      blob(c, (p) => p.ellipse(14, -19, 5, 2.5, 0, 0, TAU), b);
      c.fillStyle = LINE;
      c.beginPath();
      c.arc(8, -22, 1.4, 0, TAU);
      c.fill();
      break;
    case 'toy-yarn':
      c.rotate(spin);
      blob(c, (p) => p.arc(0, -11, 11, 0, TAU), a);
      c.strokeStyle = b;
      c.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.ellipse(0, -11, 11, 4 + Math.abs(i) * 1.5, i * 0.6, 0, TAU);
        c.stroke();
      }
      break;
    case 'toy-drum':
      blob(c, (p) => p.rect(-14, -18, 28, 16), a);
      blob(c, (p) => p.ellipse(0, -18, 14, 5, 0, 0, TAU), b);
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(-14 + i * 9, -16);
        c.lineTo(-9 + i * 9, -3);
        c.stroke();
      }
      break;
    case 'toy-rocket':
      c.rotate(-0.2 + Math.sin(t * 3) * 0.05);
      blob(c, (p) => {
        p.moveTo(0, -32);
        p.quadraticCurveTo(10, -20, 8, -4);
        p.lineTo(-8, -4);
        p.quadraticCurveTo(-10, -20, 0, -32);
      }, a);
      blob(c, (p) => {
        p.moveTo(-8, -10);
        p.lineTo(-14, 0);
        p.lineTo(-7, -3);
        p.closePath();
      }, b);
      blob(c, (p) => {
        p.moveTo(8, -10);
        p.lineTo(14, 0);
        p.lineTo(7, -3);
        p.closePath();
      }, b);
      blob(c, (p) => p.arc(0, -18, 4, 0, TAU), '#8ED8FF');
      break;
  }
  c.restore();
}

/** A cartoon "mess": a soft, swirly little pile. Never gross, just a bit silly. */
export function drawPoop(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, calm: boolean) {
  const k = s / 30;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const col = '#A57A57';
  blob(c, (p) => p.ellipse(0, -4, 13, 5, 0, 0, TAU), col, darken(col, 0.35), 1.6);
  blob(c, (p) => p.ellipse(0, -9, 9, 4.5, 0, 0, TAU), lighten(col, 0.05), darken(col, 0.35), 1.6);
  blob(c, (p) => {
    p.moveTo(-5, -12);
    p.quadraticCurveTo(0, -22, 4, -13);
    p.closePath();
  }, lighten(col, 0.1), darken(col, 0.35), 1.6);
  // googly eyes make it silly rather than icky
  for (const side of [-1, 1]) {
    blob(c, (p) => p.arc(side * 3.2, -9, 2.4, 0, TAU), '#FFFFFF', darken(col, 0.4), 0.8);
    c.fillStyle = '#3A2A2A';
    c.beginPath();
    c.arc(side * 3.2 + 0.6, -8.6, 1.1, 0, TAU);
    c.fill();
  }
  // stink wiggles
  c.strokeStyle = 'rgba(140,170,90,0.7)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ph = calm ? 0 : t * 3 + side;
    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      const py = -20 - i * 2;
      const px = side * 7 + Math.sin(ph + i * 0.8) * 2;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();
}

export function drawBall(c: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, color = '#FF6F6F') {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#FFFFFF';
  c.fillRect(-r, -r * 0.25, r * 2, r * 0.5);
  c.restore();
  c.strokeStyle = LINE;
  c.lineWidth = Math.max(1.5, r * 0.15);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
  c.restore();
}

export { ellipsePath };
