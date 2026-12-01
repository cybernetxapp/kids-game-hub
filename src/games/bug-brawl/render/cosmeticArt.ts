import { cosmeticById, type CosmeticDef, type Look } from '../data/cosmetics';
import type { BodyPlan } from '../data/species';
import { alpha, shade } from './color';
import type { Anchors, Pose } from './insectArt';

/**
 * Drawing for cosmetics: patterns painted onto the shell, wing colours, and accessories placed
 * on each body plan's anchor points (top of the head, neck, middle of the back) so they never
 * cover the eyes, horns, jaws or wings.
 */

type Ctx = CanvasRenderingContext2D;

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

function outline(ctx: Ctx, w = 1.6, c = 'rgba(40,30,40,0.85)') {
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.stroke();
}

export function wingOverride(look: Look | undefined): string | undefined {
  const c = cosmeticById(look?.wings);
  if (!c) return undefined;
  // translucent tint; the art draws extra patterns for special ones in drawAccessories
  return alpha(c.colors[0], 0.6);
}

/** Paint a pattern inside the current clip. `rect` is centred on (x, y). */
export function drawPattern(ctx: Ctx, look: Look | undefined, r: { x: number; y: number; w: number; h: number }, t: number, thin = false) {
  const c = cosmeticById(look?.pattern);
  if (!c) return;
  const x0 = r.x - r.w / 2;
  const y0 = r.y - r.h / 2;
  ctx.save();
  ctx.fillStyle = c.colors[0];
  ctx.strokeStyle = c.colors[0];
  switch (c.art) {
    case 'spots':
      for (let i = 0; i < 9; i++) {
        const px = x0 + ((i * 0.37 + 0.1) % 1) * r.w;
        const py = y0 + ((i * 0.61 + 0.2) % 1) * r.h;
        ell(ctx, px, py, r.h * 0.1 + 1.5, r.h * 0.1 + 1.5);
        ctx.globalAlpha = 0.9;
        ctx.fill();
      }
      break;
    case 'stripe':
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x0, r.y - r.h * 0.42, r.w, Math.max(2, r.h * 0.12));
      ctx.fillRect(x0, r.y - r.h * 0.22, r.w, Math.max(1.5, r.h * 0.06));
      break;
    case 'tiger':
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(2, r.h * 0.09);
      for (let i = 0; i < 7; i++) {
        const px = x0 + (i + 0.5) * (r.w / 7);
        ctx.beginPath();
        ctx.moveTo(px, y0);
        ctx.quadraticCurveTo(px + 5, r.y, px - 2, y0 + r.h * 0.7);
        ctx.stroke();
      }
      break;
    case 'metal': {
      const g = ctx.createLinearGradient(x0, y0, x0 + r.w, y0 + r.h);
      const k = (t * 0.4) % 1;
      g.addColorStop(Math.max(0, k - 0.15), 'rgba(255,255,255,0)');
      g.addColorStop(k, 'rgba(255,255,255,0.7)');
      g.addColorStop(Math.min(1, k + 0.15), 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, r.w, r.h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x0, y0, r.w, r.h);
      break;
    }
    case 'gradient': {
      const g = ctx.createLinearGradient(x0, y0, x0 + r.w, y0);
      g.addColorStop(0, alpha(c.colors[1], 0.75));
      g.addColorStop(1, alpha(c.colors[0], 0.55));
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, r.w, r.h);
      break;
    }
    case 'hearts':
    case 'stars':
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < 7; i++) {
        const px = x0 + ((i * 0.41 + 0.12) % 1) * r.w;
        const py = y0 + ((i * 0.53 + 0.15) % 0.8) * r.h;
        const s = Math.max(2.2, r.h * 0.09) * (thin ? 0.7 : 1);
        if (c.art === 'hearts') heart(ctx, px, py, s);
        else star(ctx, px, py, s, s * 0.45, 5);
        ctx.fill();
      }
      break;
    case 'zigzag':
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(2, r.h * 0.08);
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const px = x0 + (i / 8) * r.w;
        const py = r.y - r.h * 0.2 + (i % 2 ? -1 : 1) * r.h * 0.14;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      break;
    case 'galaxy': {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = c.colors[0];
      ctx.fillRect(x0, y0, r.w, r.h);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = c.colors[1];
      ell(ctx, r.x - r.w * 0.1, r.y - r.h * 0.2, r.w * 0.3, r.h * 0.2, 0.4);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.colors[2];
      for (let i = 0; i < 14; i++) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ell(ctx, x0 + ((i * 0.29) % 1) * r.w, y0 + ((i * 0.47) % 1) * r.h, 0.8 + tw, 0.8 + tw);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

export function star(ctx: Ctx, x: number, y: number, r1: number, r2: number, n: number) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

export function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  ctx.closePath();
}

/** Accessories on the anchors. Back items first (behind), then neck, then head. */
export function drawAccessories(ctx: Ctx, plan: BodyPlan, look: Look, a: Anchors, pose: Pose) {
  const back = cosmeticById(look.back);
  if (back) drawBack(ctx, back, a, pose, plan);
  const wings = cosmeticById(look.wings);
  if (wings && (wings.art === 'eyespots' || wings.art === 'stars' || wings.art === 'rainbow')) {
    // little sparkle on the wing area to show off special wing patterns
    ctx.save();
    ctx.globalAlpha = 0.8;
    const wx = a.back.x;
    const wy = a.back.y - 6;
    if (wings.art === 'eyespots') {
      ctx.fillStyle = wings.colors[2];
      ell(ctx, wx, wy - 4, 3.2, 3.2);
      ctx.fill();
      ctx.fillStyle = wings.colors[1];
      ell(ctx, wx, wy - 4, 1.6, 1.6);
      ctx.fill();
    } else if (wings.art === 'stars') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        star(ctx, wx - 6 + i * 6, wy - 6 - (i % 2) * 4, 2.2 + Math.sin(pose.t * 4 + i), 1, 4);
        ctx.fill();
      }
    } else {
      wings.colors.forEach((c, i) => {
        ctx.fillStyle = alpha(c, 0.6);
        ell(ctx, wx - 8 + i * 4, wy - 6, 2.2, 5, 0.3);
        ctx.fill();
      });
    }
    ctx.restore();
  }
  const neck = cosmeticById(look.neck);
  if (neck) drawNeck(ctx, neck, a);
  const head = cosmeticById(look.head);
  if (head) drawHead(ctx, head, a, pose);
}

function drawBack(ctx: Ctx, c: CosmeticDef, a: Anchors, pose: Pose, plan: BodyPlan) {
  const { x, y, w, h, ang } = a.back;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const [c0, c1, c2] = c.colors;
  switch (c.art) {
    case 'stickers':
      [c0, c1, c2].forEach((col, i) => {
        ctx.fillStyle = col;
        star(ctx, -w * 0.25 + i * w * 0.22, h * 0.35 + (i % 2) * 3, 4, 1.8, 5);
        ctx.fill();
        outline(ctx, 1);
      });
      break;
    case 'number':
      ell(ctx, 0, h * 0.35, 8, 6.5);
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.4);
      ctx.fillStyle = c1;
      ctx.font = 'bold 10px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', 0, h * 0.37);
      break;
    case 'armour': {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(-w * 0.22 + i * w * 0.22, h * 0.25, w * 0.16, h * 0.32, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, -h * 0.1, 0, h * 0.3);
        g.addColorStop(0, shade(c0, 0.3));
        g.addColorStop(1, c1);
        ctx.fillStyle = g;
        ctx.fill();
        outline(ctx, 1.4);
        ctx.fillStyle = '#fff';
        ell(ctx, -w * 0.22 + i * w * 0.22, h * 0.12, 1.3, 1.3);
        ctx.fill();
      }
      break;
    }
    case 'pads':
      for (const sx of [w * 0.15, -w * 0.05]) {
        ell(ctx, sx, h * 0.25, 6, 4);
        ctx.fillStyle = c0;
        ctx.fill();
        outline(ctx, 1.2);
        ctx.fillStyle = c1;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + i * 3.5 - 1.5, h * 0.2);
          ctx.lineTo(sx + i * 3.5, h * 0.2 - 6);
          ctx.lineTo(sx + i * 3.5 + 1.5, h * 0.2);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    case 'cape': {
      const flutter = Math.sin(pose.t * 6) * 3 + pose.moving * 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, h * 0.2);
      ctx.quadraticCurveTo(0, -2, -w * 0.4 - flutter, h * 0.1 - flutter * 0.4);
      ctx.lineTo(-w * 0.55 - flutter, h * 0.9);
      ctx.quadraticCurveTo(-w * 0.1, h * 1.1, w * 0.3, h * 0.6);
      ctx.closePath();
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.4);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-w * 0.55 - flutter, h * 0.85);
      ctx.quadraticCurveTo(-w * 0.1, h * 1.05, w * 0.28, h * 0.55);
      ctx.stroke();
      break;
    }
    case 'backpack':
      ell(ctx, -w * 0.05, -1, 8, 7);
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.4);
      ctx.beginPath();
      ctx.ellipse(-w * 0.05, -4, 8.5, 4, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = c1;
      ctx.fill();
      outline(ctx, 1.2);
      break;
  }
  void plan;
  ctx.restore();
}

function drawNeck(ctx: Ctx, c: CosmeticDef, a: Anchors) {
  const { x, y, s } = a.neck;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const [c0, c1] = c.colors;
  switch (c.art) {
    case 'bowtie':
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -5);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.moveTo(0, 0);
      ctx.lineTo(7, -5);
      ctx.lineTo(7, 5);
      ctx.closePath();
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.2);
      ell(ctx, 0, 0, 2.2, 2.6);
      ctx.fillStyle = shade(c0, -0.2);
      ctx.fill();
      break;
    case 'scarf':
    case 'bandana':
      ctx.beginPath();
      ctx.ellipse(0, -2, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.2);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-11, 10);
      ctx.lineTo(-4, 8);
      ctx.closePath();
      ctx.fill();
      outline(ctx, 1.2);
      ctx.fillStyle = c1;
      for (let i = -1; i <= 1; i++) {
        ell(ctx, i * 4, -2, 1.1, 1.1);
        ctx.fill();
      }
      break;
    case 'flowers':
      for (let i = -2; i <= 2; i++) {
        const fx = i * 4.2;
        const fy = Math.abs(i) * 1.2 - 1;
        ctx.fillStyle = c0;
        for (let k = 0; k < 5; k++) {
          ell(ctx, fx + Math.cos(k * 1.256) * 1.8, fy + Math.sin(k * 1.256) * 1.8, 1.5, 1.5);
          ctx.fill();
        }
        ctx.fillStyle = c1;
        ell(ctx, fx, fy, 1.2, 1.2);
        ctx.fill();
      }
      break;
    case 'pearls':
      for (let i = -3; i <= 3; i++) {
        ell(ctx, i * 2.8, Math.abs(i) * -0.6 + 2, 1.7, 1.7);
        ctx.fillStyle = i % 2 ? c0 : c1;
        ctx.fill();
        outline(ctx, 0.6);
      }
      break;
    case 'medal':
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(0, 5);
      ctx.lineTo(5, -4);
      ctx.stroke();
      ell(ctx, 0, 8, 4.2, 4.2);
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx, 1.2);
      ctx.fillStyle = '#fff';
      star(ctx, 0, 8, 2.2, 1, 5);
      ctx.fill();
      break;
  }
  ctx.restore();
}

function drawHead(ctx: Ctx, c: CosmeticDef, a: Anchors, pose: Pose) {
  const { x, y, s, ang } = a.head;
  ctx.save();
  ctx.translate(x, y + 1);
  ctx.rotate(ang - 0.12);
  ctx.scale(s, s);
  const [c0, c1, c2] = c.colors;
  const bounce = pose.victory >= 0 ? Math.abs(Math.sin(pose.victory * 6)) * 2 : 0;
  ctx.translate(0, -bounce);
  switch (c.art) {
    case 'party':
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(0, -20);
      ctx.lineTo(7, 0);
      ctx.closePath();
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4.5, -6);
      ctx.lineTo(4.5, -6);
      ctx.moveTo(-2.5, -12);
      ctx.lineTo(2.5, -12);
      ctx.stroke();
      ell(ctx, 0, -21, 2.6, 2.6);
      ctx.fillStyle = c1;
      ctx.fill();
      break;
    case 'headband':
    case 'ninja':
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 3.5, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineWidth = 4;
      ctx.strokeStyle = c0;
      ctx.stroke();
      if (c.art === 'headband') {
        ctx.strokeStyle = c1;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        // flowing ties at the back
        const fl = Math.sin(pose.t * 7) * 2 + pose.moving * 3;
        ctx.strokeStyle = c0;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-9, 4);
        ctx.quadraticCurveTo(-15, 2 + fl, -20 - fl, 6);
        ctx.moveTo(-9, 5);
        ctx.quadraticCurveTo(-14, 8, -18 - fl, 11);
        ctx.stroke();
        ctx.fillStyle = c1;
        ell(ctx, 4, 2.5, 2, 1.6);
        ctx.fill();
      }
      break;
    case 'goggles':
      ctx.strokeStyle = c0;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 3, 10, 3, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (const gx of [-3.5, 4]) {
        ell(ctx, gx, 0, 3.6, 3.6);
        ctx.fillStyle = c0;
        ctx.fill();
        ell(ctx, gx, 0, 2.5, 2.5);
        ctx.fillStyle = c1;
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ell(ctx, gx - 0.8, -0.8, 0.8, 0.8);
        ctx.fill();
      }
      break;
    case 'flowers':
      for (let i = -2; i <= 2; i++) {
        const fx = i * 4.4;
        const fy = 2 - Math.cos(i * 0.5) * 3;
        ctx.fillStyle = i % 2 ? c1 : c0;
        for (let k = 0; k < 5; k++) {
          ell(ctx, fx + Math.cos(k * 1.256) * 2, fy + Math.sin(k * 1.256) * 2, 1.7, 1.7);
          ctx.fill();
        }
        ctx.fillStyle = '#FFF4C8';
        ell(ctx, fx, fy, 1.2, 1.2);
        ctx.fill();
      }
      ctx.fillStyle = c2;
      ell(ctx, -11, 3, 3, 1.4, 0.6);
      ctx.fill();
      break;
    case 'acorn':
      ctx.beginPath();
      ctx.ellipse(0, 1, 9, 6.5, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx);
      ctx.strokeStyle = shade(c0, -0.3);
      ctx.lineWidth = 0.8;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3, 0);
        ctx.lineTo(i * 3 + 1.5, -5);
        ctx.stroke();
      }
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(2, -10, 4, -10);
      ctx.stroke();
      break;
    case 'tophat':
      ctx.fillStyle = c0;
      ell(ctx, 0, 1, 11, 2.6);
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.rect(-6.5, -15, 13, 16);
      ctx.fill();
      outline(ctx);
      ctx.fillStyle = c1;
      ctx.fillRect(-6.5, -4, 13, 3);
      break;
    case 'cowboy':
      ctx.fillStyle = c0;
      ctx.beginPath();
      ctx.moveTo(-14, -1);
      ctx.quadraticCurveTo(0, 5, 14, -1);
      ctx.quadraticCurveTo(10, 3, 0, 3);
      ctx.quadraticCurveTo(-10, 3, -14, -1);
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.moveTo(-7, 1);
      ctx.quadraticCurveTo(-8, -12, 0, -10);
      ctx.quadraticCurveTo(8, -12, 7, 1);
      ctx.closePath();
      ctx.fill();
      outline(ctx);
      ctx.fillStyle = c1;
      ctx.fillRect(-7, -2.5, 14, 2.4);
      break;
    case 'wizard':
      ctx.fillStyle = c0;
      ell(ctx, 0, 1, 11, 2.6);
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.moveTo(-7, 1);
      ctx.quadraticCurveTo(-2, -12, 8, -22);
      ctx.quadraticCurveTo(2, -8, 7, 1);
      ctx.closePath();
      ctx.fill();
      outline(ctx);
      ctx.fillStyle = c1;
      star(ctx, 0, -7, 2.6, 1.1, 5);
      ctx.fill();
      star(ctx, 3.5, -13, 1.6, 0.7, 5);
      ctx.fill();
      break;
    case 'viking':
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 9, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = c0;
      ctx.fill();
      outline(ctx);
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sd * 8, -2);
        ctx.quadraticCurveTo(sd * 16, -4, sd * 14, -14);
        ctx.quadraticCurveTo(sd * 11, -6, sd * 6, -5);
        ctx.closePath();
        ctx.fillStyle = c1;
        ctx.fill();
        outline(ctx, 1.2);
      }
      break;
    case 'crown':
    case 'royal': {
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-4, -4);
      ctx.lineTo(0, -12);
      ctx.lineTo(4, -4);
      ctx.lineTo(9, -9);
      ctx.lineTo(8, 2);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -12, 0, 2);
      g.addColorStop(0, shade(c0, 0.3));
      g.addColorStop(1, shade(c0, -0.15));
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 1.4, '#7A5200');
      ctx.fillStyle = c1;
      ell(ctx, 0, -3, 2, 2);
      ctx.fill();
      if (c.art === 'royal') {
        ctx.fillStyle = c2;
        ell(ctx, -5, -1, 1.5, 1.5);
        ctx.fill();
        ell(ctx, 5, -1, 1.5, 1.5);
        ctx.fill();
        const tw = 0.5 + Math.sin(pose.t * 5) * 0.5;
        ctx.fillStyle = `rgba(255,255,255,${tw})`;
        star(ctx, 0, -14, 3, 1, 4);
        ctx.fill();
      }
      break;
    }
    case 'laurel':
      ctx.fillStyle = c0;
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          ell(ctx, sd * (4 + i * 2), 2 - i * 2.4, 3, 1.4, sd * (0.6 + i * 0.25));
          ctx.fill();
        }
      }
      ctx.fillStyle = c1;
      ell(ctx, 0, 3, 1.6, 1.6);
      ctx.fill();
      break;
  }
  ctx.restore();
}

/** Particle colours for a trail cosmetic, or null. */
export function trailOf(look: Look | undefined): CosmeticDef | undefined {
  return cosmeticById(look?.trail);
}

export function hitsOf(look: Look | undefined): CosmeticDef | undefined {
  return cosmeticById(look?.hits);
}
