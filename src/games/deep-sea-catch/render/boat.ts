import { rgba, shade } from './color';

/**
 * The little fishing boat and Captain Pip, a friendly sea otter. Drawn in world units with
 * the origin at the middle of the waterline; the caller scales and positions it.
 */

type Ctx = CanvasRenderingContext2D;

export interface BoatLook {
  hull: string;
  trim: string;
  deco: string;
  hat: string;
  rod: string;
  rod2?: string;
  /** Pearls found so far, strung along the side of the boat. */
  pearls?: number;
}

/** Rod tip relative to the boat origin, in world units. */
export const ROD_TIP_OFFSET = { x: 3.0, y: -2.1 } as const;

const OTTER = '#9C6B43';
const OTTER_DARK = '#6E4524';
const CREAM = '#F4DDBB';

export function drawBoat(ctx: Ctx, look: BoatLook, t: number, cheer: number, wave: boolean) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const line = shade(look.hull, -0.4);

  // ---- Cabin ----
  ctx.fillStyle = '#FFF6E6';
  ctx.strokeStyle = '#5A4632';
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.roundRect(-1.9, -1.72, 1.25, 1.2, 0.12);
  ctx.fill();
  ctx.stroke();
  // window
  ctx.fillStyle = '#8FDcff';
  ctx.beginPath();
  ctx.roundRect(-1.68, -1.5, 0.8, 0.5, 0.1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.moveTo(-1.6, -1.05);
  ctx.lineTo(-1.35, -1.45);
  ctx.lineTo(-1.22, -1.45);
  ctx.lineTo(-1.47, -1.05);
  ctx.closePath();
  ctx.fill();
  // roof
  ctx.fillStyle = look.hull;
  ctx.beginPath();
  ctx.roundRect(-2.05, -1.88, 1.55, 0.22, 0.1);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.stroke();

  // ---- Decorations behind Pip ----
  if (look.deco === 'deco-flag') {
    ctx.strokeStyle = '#5A4632';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(-1.3, -1.86);
    ctx.lineTo(-1.3, -2.9);
    ctx.stroke();
    const f = Math.sin(t * 5) * 0.08;
    ctx.fillStyle = '#FF4F5E';
    ctx.beginPath();
    ctx.moveTo(-1.28, -2.88);
    ctx.quadraticCurveTo(-0.9, -2.85 + f, -0.6, -2.7 + f);
    ctx.quadraticCurveTo(-0.9, -2.55 - f, -1.28, -2.48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFE04D';
    ctx.beginPath();
    ctx.arc(-1.02, -2.69 + f * 0.5, 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  if (look.deco === 'deco-lights') {
    const cols = ['#FF4F5E', '#FFE04D', '#3CCB73', '#3FA2FF', '#B067FF'];
    ctx.strokeStyle = '#3A3A4A';
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    ctx.moveTo(-0.55, -1.8);
    ctx.quadraticCurveTo(0.8, -1.2, 2.1, -1.55);
    ctx.stroke();
    ctx.strokeStyle = '#5A4632';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(2.1, -0.7);
    ctx.lineTo(2.1, -1.6);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      const x = -0.55 + u * 2.65;
      const y = (1 - u) * (1 - u) * -1.8 + 2 * (1 - u) * u * -1.2 + u * u * -1.55 + 0.08;
      const on = 0.6 + 0.4 * Math.sin(t * 4 + i * 1.7);
      ctx.fillStyle = rgba(cols[i % cols.length], 0.35 * on);
      ctx.beginPath();
      ctx.arc(x, y, 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(x, y, 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Captain Pip ----
  drawPip(ctx, look, t, cheer, wave);

  // ---- Hull ----
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(-2.2, -0.6);
    ctx.lineTo(1.7, -0.55);
    ctx.quadraticCurveTo(2.15, -0.6, 2.4, -0.9);
    ctx.quadraticCurveTo(2.15, 0.25, 1.25, 0.45);
    ctx.lineTo(-1.45, 0.45);
    ctx.quadraticCurveTo(-2.15, 0.3, -2.2, -0.6);
    ctx.closePath();
  };
  hull();
  ctx.fillStyle = look.hull;
  ctx.fill();
  ctx.save();
  hull();
  ctx.clip();
  ctx.fillStyle = look.trim;
  ctx.fillRect(-2.5, -0.45, 5.2, 0.16);
  ctx.fillStyle = shade(look.hull, -0.18);
  ctx.fillRect(-2.5, 0.18, 5.2, 0.4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-2.5, -0.6, 5.2, 0.08);
  ctx.restore();
  hull();
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.06;
  ctx.stroke();
  // portholes
  for (const x of [-1.2, -0.2, 0.8]) {
    ctx.fillStyle = '#FFF6E6';
    ctx.beginPath();
    ctx.arc(x, -0.05, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7FD3F7';
    ctx.beginPath();
    ctx.arc(x, -0.05, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const pearls = Math.min(12, look.pearls ?? 0);
  if (pearls) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.025;
    const at = (i: number): [number, number] => {
      const u = i / 11;
      return [-1.95 + u * 3.5, -0.36 + Math.abs(Math.sin(u * Math.PI * 3)) * 0.14];
    };
    ctx.beginPath();
    for (let i = 0; i < pearls; i++) ctx.lineTo(...at(i));
    ctx.stroke();
    for (let i = 0; i < pearls; i++) {
      const [x, y] = at(i);
      ctx.fillStyle = '#B9A8E0';
      ctx.beginPath();
      ctx.arc(x, y, 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8F1FF';
      ctx.beginPath();
      ctx.arc(x - 0.012, y - 0.012, 0.067, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x - 0.03, y - 0.03, 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Front decorations ----
  if (look.deco === 'deco-flowers') {
    const flowers: [number, string][] = [
      [1.35, '#FF8AC8'],
      [1.7, '#FFE04D'],
    ];
    for (const [x, c] of flowers) {
      ctx.fillStyle = '#D9783B';
      ctx.beginPath();
      ctx.moveTo(x - 0.15, -0.58);
      ctx.lineTo(x + 0.15, -0.58);
      ctx.lineTo(x + 0.11, -0.85);
      ctx.lineTo(x - 0.11, -0.85);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3CCB73';
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.moveTo(x, -0.85);
      ctx.lineTo(x + Math.sin(t * 2 + x) * 0.04, -1.15);
      ctx.stroke();
      ctx.fillStyle = c;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + t * 0.3;
        ctx.beginPath();
        ctx.arc(x + Math.sin(t * 2 + x) * 0.04 + Math.cos(a) * 0.08, -1.18 + Math.sin(a) * 0.08, 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF6E6';
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 2 + x) * 0.04, -1.18, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (look.deco === 'deco-buoy') {
    ctx.lineWidth = 0.12;
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = k % 2 ? '#FFFFFF' : '#FF7A1A';
      ctx.beginPath();
      ctx.arc(-1.27, -0.95, 0.22, (k / 4) * Math.PI * 2, ((k + 1) / 4) * Math.PI * 2);
      ctx.stroke();
    }
  }
  if (look.deco === 'deco-lantern') {
    ctx.strokeStyle = '#3A3A4A';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(-0.55, -1.8);
    ctx.lineTo(-0.55, -1.55);
    ctx.stroke();
    const glow = 0.8 + 0.2 * Math.sin(t * 3);
    ctx.fillStyle = rgba('#FFC83A', 0.3 * glow);
    ctx.beginPath();
    ctx.arc(-0.55, -1.38, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3A3A4A';
    ctx.fillRect(-0.68, -1.58, 0.26, 0.06);
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.roundRect(-0.66, -1.52, 0.22, 0.28, 0.06);
    ctx.fill();
    ctx.fillStyle = '#3A3A4A';
    ctx.fillRect(-0.68, -1.25, 0.26, 0.05);
  }
}

function drawPip(ctx: Ctx, look: BoatLook, t: number, cheer: number, wave: boolean) {
  const x = 0.45;
  const bounce = cheer > 0 ? -Math.abs(Math.sin(t * 9)) * 0.12 * cheer : Math.sin(t * 2) * 0.015;
  ctx.save();
  ctx.translate(x, bounce);
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = OTTER_DARK;

  // tail
  ctx.fillStyle = OTTER;
  ctx.beginPath();
  ctx.ellipse(-0.38, -0.75, 0.28, 0.1, -0.5 + Math.sin(t * 3) * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, -0.98, 0.33, 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(0.04, -0.92, 0.2, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // life jacket
  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.moveTo(-0.3, -1.25);
  ctx.quadraticCurveTo(0, -1.15, 0.3, -1.25);
  ctx.lineTo(0.3, -0.85);
  ctx.quadraticCurveTo(0, -0.75, -0.3, -0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFE04D';
  ctx.fillRect(-0.3, -1.08, 0.6, 0.06);

  // arms
  ctx.strokeStyle = OTTER;
  ctx.lineWidth = 0.13;
  ctx.beginPath();
  if (cheer > 0.01) {
    const w = Math.sin(t * 10) * 0.08;
    ctx.moveTo(-0.22, -1.15);
    ctx.lineTo(-0.45, -1.62 + w);
    ctx.moveTo(0.22, -1.15);
    ctx.lineTo(0.45, -1.62 - w);
  } else {
    ctx.moveTo(-0.2, -1.1);
    if (wave) ctx.lineTo(-0.48, -1.55 + Math.sin(t * 7) * 0.1);
    else ctx.lineTo(0.2, -0.98);
    ctx.moveTo(0.22, -1.12);
    ctx.lineTo(0.36, -1.0);
  }
  ctx.stroke();

  // head
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = OTTER_DARK;
  ctx.fillStyle = OTTER;
  for (const ex of [-0.27, 0.27]) {
    ctx.beginPath();
    ctx.arc(ex, -1.82, 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, -1.58, 0.36, 0.33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(0.04, -1.48, 0.22, 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  // face
  const blink = (t % 4.2) < 0.12;
  ctx.fillStyle = '#231A14';
  for (const ex of [-0.12, 0.16]) {
    ctx.beginPath();
    if (blink || cheer > 0.5) {
      ctx.lineWidth = 0.035;
      ctx.strokeStyle = '#231A14';
      ctx.arc(ex, -1.62, 0.05, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.arc(ex, -1.63, 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + 0.02, -1.65, 0.018, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#231A14';
    }
  }
  ctx.beginPath();
  ctx.ellipse(0.04, -1.53, 0.06, 0.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#231A14';
  ctx.lineWidth = 0.025;
  ctx.beginPath();
  ctx.arc(0.04, -1.47, 0.07, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // whiskers
  ctx.strokeStyle = 'rgba(60,40,20,0.6)';
  ctx.lineWidth = 0.015;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    ctx.moveTo(0.04 + s * 0.12, -1.5);
    ctx.lineTo(0.04 + s * 0.34, -1.54);
    ctx.moveTo(0.04 + s * 0.12, -1.47);
    ctx.lineTo(0.04 + s * 0.32, -1.44);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,0.35)';
  for (const ex of [-0.18, 0.24]) {
    ctx.beginPath();
    ctx.ellipse(ex, -1.5, 0.06, 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHat(ctx, look.hat, t);
  ctx.restore();

  // rod (held in front of the body)
  if (cheer <= 0.01) {
    const hx = x + 0.3;
    const hy = -1.02 + bounce;
    ctx.strokeStyle = '#C9A06A';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(hx - 0.25, hy + 0.15);
    ctx.lineTo(hx + 0.15, hy - 0.08);
    ctx.stroke();
    ctx.strokeStyle = look.rod;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(hx + 0.1, hy - 0.05);
    ctx.quadraticCurveTo(1.8, -1.95, ROD_TIP_OFFSET.x, ROD_TIP_OFFSET.y);
    ctx.stroke();
    if (look.rod2) {
      ctx.strokeStyle = look.rod2;
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(hx + 0.3, hy - 0.16);
      ctx.quadraticCurveTo(1.8, -1.95, ROD_TIP_OFFSET.x - 0.2, ROD_TIP_OFFSET.y + 0.03);
      ctx.stroke();
    }
    // reel
    ctx.fillStyle = '#6F7A8C';
    ctx.beginPath();
    ctx.arc(hx + 0.05, hy + 0.06, 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3A3A4A';
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    const a = t * 6;
    ctx.moveTo(hx + 0.05, hy + 0.06);
    ctx.lineTo(hx + 0.05 + Math.cos(a) * 0.08, hy + 0.06 + Math.sin(a) * 0.08);
    ctx.stroke();
  }
}

function drawHat(ctx: Ctx, hat: string, t: number) {
  ctx.lineWidth = 0.035;
  switch (hat) {
    case 'hat-cap':
      ctx.fillStyle = '#2B3E6B';
      ctx.beginPath();
      ctx.ellipse(0, -1.86, 0.3, 0.17, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-0.3, -1.88, 0.6, 0.06);
      ctx.fillStyle = '#1B2848';
      ctx.beginPath();
      ctx.ellipse(0.22, -1.84, 0.2, 0.05, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD43B';
      ctx.beginPath();
      ctx.arc(0, -1.95, 0.05, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'hat-sun':
      ctx.fillStyle = '#F2D16B';
      ctx.beginPath();
      ctx.ellipse(0, -1.86, 0.55, 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -1.92, 0.27, 0.18, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF7AA8';
      ctx.fillRect(-0.27, -1.95, 0.54, 0.07);
      break;
    case 'hat-beanie':
      ctx.fillStyle = '#3CCB73';
      ctx.beginPath();
      ctx.ellipse(0, -1.84, 0.33, 0.26, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A9E58';
      ctx.fillRect(-0.34, -1.88, 0.68, 0.1);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -2.12, 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'hat-pirate':
      ctx.fillStyle = '#2A2A40';
      ctx.beginPath();
      ctx.moveTo(-0.45, -1.82);
      ctx.quadraticCurveTo(0, -2.35, 0.45, -1.82);
      ctx.quadraticCurveTo(0, -1.95, -0.45, -1.82);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -2.0, 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD43B';
      ctx.beginPath();
      ctx.moveTo(-0.38, -1.86);
      ctx.quadraticCurveTo(0, -1.97, 0.38, -1.86);
      ctx.stroke();
      break;
    case 'hat-diver': {
      ctx.fillStyle = 'rgba(200,240,255,0.35)';
      ctx.strokeStyle = '#D99A3A';
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.arc(0, -1.6, 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D99A3A';
      ctx.fillRect(-0.3, -1.18, 0.6, 0.1);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-0.2, -1.85, 0.1, 0.05, -0.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hat-crown':
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.moveTo(-0.26, -1.82);
      ctx.lineTo(-0.3, -2.12);
      ctx.lineTo(-0.14, -1.98);
      ctx.lineTo(0, -2.2);
      ctx.lineTo(0.14, -1.98);
      ctx.lineTo(0.3, -2.12);
      ctx.lineTo(0.26, -1.82);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#C77800';
      ctx.stroke();
      for (const [cx, c] of [
        [-0.13, '#FF4F7E'],
        [0, '#3FA2FF'],
        [0.13, '#3CCB73'],
      ] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(cx, -1.9, 0.035 + 0.01 * Math.sin(t * 3), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
  }
}
