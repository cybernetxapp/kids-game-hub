import { SPECIES_BY_ID } from '../data/dragons';
import { elementOf, type ElementId } from '../data/elements';
import { mulberry32, rgba, shade, strHash } from './color';

/**
 * Dragon eggs: each element has its own shell design (glowing cracks for fire, ocean waves for water,
 * leaves for nature...), and rarer eggs get gold bands and sparkles. Drawn centred on (0,0), about
 * 60 units tall, resting on y = +30.
 */

type Ctx = CanvasRenderingContext2D;

export interface EggDrawOpts {
  t: number;
  /** 0..100: cracks appear from 35 and light shines through near the end. */
  warmth?: number;
  /** Wobble strength 0..1 (taps make it wobble). */
  wobble?: number;
  silhouette?: string;
}

function eggPath(ctx: Ctx, w = 22, h = 30) {
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.bezierCurveTo(w * 0.95, -h, w * 1.05, h * 0.15, w * 0.9, h * 0.5);
  ctx.bezierCurveTo(w * 0.7, h * 0.95, -w * 0.7, h * 0.95, -w * 0.9, h * 0.5);
  ctx.bezierCurveTo(-w * 1.05, h * 0.15, -w * 0.95, -h, 0, -h);
  ctx.closePath();
}

export function eggElement(speciesId: string): ElementId {
  return SPECIES_BY_ID.get(speciesId)?.element ?? 'fire';
}

export function drawEgg(ctx: Ctx, speciesId: string, o: EggDrawOpts): void {
  const sp = SPECIES_BY_ID.get(speciesId);
  const el = sp?.element ?? 'fire';
  const e = elementOf(el);
  const rarity = sp?.rarity ?? 'common';
  const warmth = o.warmth ?? 0;
  const wob = (o.wobble ?? 0) * Math.sin(o.t * 30) * 0.2 + Math.sin(o.t * 2.2) * 0.02 * (warmth > 0 ? 1 + warmth / 50 : 0.4);
  const rnd = mulberry32(strHash(speciesId));
  ctx.save();
  ctx.translate(0, 30);
  ctx.rotate(wob);
  ctx.translate(0, -30);

  // glow when nearly ready
  if (!o.silhouette && (warmth > 60 || rarity === 'legendary' || rarity === 'epic')) {
    const a = Math.max(warmth > 60 ? (warmth - 60) / 60 : 0, rarity === 'legendary' ? 0.35 : rarity === 'epic' ? 0.22 : 0) * (0.8 + Math.sin(o.t * 4) * 0.2);
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 55);
    g.addColorStop(0, rgba(e.colors.glow, a));
    g.addColorStop(1, rgba(e.colors.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 55, 0, Math.PI * 2);
    ctx.fill();
  }

  eggPath(ctx);
  if (o.silhouette) {
    ctx.fillStyle = o.silhouette;
    ctx.fill();
    ctx.restore();
    return;
  }
  const base = el === 'ancient' ? '#3FC7B4' : e.colors.main;
  const light = e.colors.light;
  const grad = ctx.createLinearGradient(-20, -30, 20, 30);
  grad.addColorStop(0, shade(light, 0.3));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shade(base, -0.3));
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  eggPath(ctx);
  ctx.clip();
  drawShellPattern(ctx, el, e.colors, o.t, rnd);
  if (rarity !== 'common') {
    // rarity bands
    ctx.strokeStyle = rarity === 'legendary' ? '#FFD54A' : rarity === 'epic' ? '#FF8FD0' : rarity === 'rare' ? '#C9A6FF' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 6);
    ctx.quadraticCurveTo(0, 14, 30, 6);
    ctx.stroke();
    if (rarity === 'legendary' || rarity === 'epic') {
      ctx.beginPath();
      ctx.moveTo(-30, -6);
      ctx.quadraticCurveTo(0, 2, 30, -6);
      ctx.stroke();
    }
  }
  // highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-8, -14, 5, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  eggPath(ctx);
  ctx.strokeStyle = shade(base, -0.45);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cracks grow as the egg warms, with light shining through.
  if (warmth > 30) {
    const k = Math.min(1, (warmth - 30) / 70);
    ctx.save();
    ctx.strokeStyle = '#3A2A20';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = e.colors.glow;
    ctx.shadowBlur = 4 + k * 10;
    const cracks = [
      [[-6, -22], [-2, -16], [-7, -10], [-1, -4]],
      [[8, -12], [4, -7], [9, -1], [5, 5]],
      [[-12, 2], [-6, 6], [-10, 12]],
      [[0, 10], [4, 15], [0, 20]],
    ];
    const show = Math.ceil(k * cracks.length);
    for (let i = 0; i < show; i++) {
      const c = cracks[i];
      const n = Math.max(2, Math.ceil(c.length * Math.min(1, k * cracks.length - i)));
      ctx.beginPath();
      for (let j = 0; j < Math.min(n, c.length); j++) ctx.lineTo(c[j][0], c[j][1]);
      ctx.stroke();
      ctx.strokeStyle = rgba(e.colors.glow, 0.9);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.strokeStyle = '#3A2A20';
      ctx.lineWidth = 1.8;
    }
    ctx.restore();
  }
  // sparkles on rare eggs
  if (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary') {
    for (let i = 0; i < 3; i++) {
      const a = o.t * 1.4 + i * 2.1;
      const x = Math.cos(a) * 26;
      const y = Math.sin(a * 1.3) * 32;
      const s = 2 + Math.sin(o.t * 5 + i) * 1.2;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 2);
      ctx.lineTo(x + s * 0.5, y);
      ctx.lineTo(x, y + s * 2);
      ctx.lineTo(x - s * 0.5, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawShellPattern(ctx: Ctx, el: ElementId, c: { main: string; light: string; dark: string; glow: string }, t: number, rnd: () => number) {
  switch (el) {
    case 'fire':
      // glowing ember cracks
      ctx.strokeStyle = rgba('#FFD36B', 0.7 + Math.sin(t * 3) * 0.2);
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        let x = -18 + i * 12;
        let y = 28;
        ctx.moveTo(x, y);
        for (let j = 0; j < 4; j++) {
          x += (rnd() - 0.5) * 10;
          y -= 9 + rnd() * 6;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    case 'water':
      ctx.strokeStyle = rgba('#FFFFFF', 0.55);
      ctx.lineWidth = 2.5;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        for (let x = -26; x <= 26; x += 2) ctx.lineTo(x, -14 + row * 12 + Math.sin(x * 0.35 + row) * 3);
        ctx.stroke();
      }
      break;
    case 'earth':
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = rgba(i % 2 ? c.dark : '#B9C2CF', 0.6);
        ctx.beginPath();
        ctx.ellipse(-16 + rnd() * 32, -24 + rnd() * 48, 3 + rnd() * 5, 2 + rnd() * 4, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'nature':
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(-14 + rnd() * 28, -22 + rnd() * 44);
        ctx.rotate(rnd() * 6);
        ctx.fillStyle = rgba(i % 2 ? c.dark : c.light, 0.75);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(5, -5, 11, 0);
        ctx.quadraticCurveTo(5, 5, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      break;
    case 'air':
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 4; i++) {
        const x = -16 + i * 10;
        const y = -18 + (i % 2) * 22;
        ctx.beginPath();
        ctx.ellipse(x, y, 8, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 6, y - 2, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'ice':
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const x = -12 + i * 12;
        const y = -16 + (i % 2) * 20;
        for (let a = 0; a < 3; a++) {
          ctx.beginPath();
          ctx.moveTo(x + Math.cos((a * Math.PI) / 3) * 6, y + Math.sin((a * Math.PI) / 3) * 6);
          ctx.lineTo(x - Math.cos((a * Math.PI) / 3) * 6, y - Math.sin((a * Math.PI) / 3) * 6);
          ctx.stroke();
        }
      }
      break;
    case 'lightning':
      ctx.fillStyle = rgba(c.dark, 0.6);
      ctx.beginPath();
      ctx.moveTo(-4, -28);
      ctx.lineTo(6, -6);
      ctx.lineTo(-2, -4);
      ctx.lineTo(8, 22);
      ctx.lineTo(-8, 0);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'light':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 0.3;
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.stroke();
      }
      break;
    case 'shadow':
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(-18 + rnd() * 36, -26 + rnd() * 50, 0.8 + rnd() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E6F0FF';
      ctx.beginPath();
      ctx.arc(5, -10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.arc(8, -12, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ancient':
      ctx.strokeStyle = rgba('#FFD86B', 0.8);
      ctx.lineWidth = 1.6;
      for (const y of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(-14, y);
        ctx.lineTo(-8, y - 5);
        ctx.lineTo(-2, y);
        ctx.lineTo(4, y - 5);
        ctx.lineTo(10, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(14, y - 2, 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
  }
}
