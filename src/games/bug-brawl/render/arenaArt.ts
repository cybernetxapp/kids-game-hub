import type { ArenaDef } from '../data/arenas';
import type { PropState } from '../engine/battle';
import { alpha, hsl, mix, shade } from './color';

/**
 * Arena scenery from a bug's-eye view: grass blades tower like trees, daisies are the size of
 * houses. The backdrop is painted once into an offscreen canvas per arena and size, then
 * scrolled with a little parallax. Props (mushrooms, flowers, leaves, logs...) are drawn in
 * the world so bugs can walk in front of and behind them.
 */

type Ctx = CanvasRenderingContext2D;

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function blade(ctx: Ctx, x: number, base: number, h: number, w: number, lean: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.quadraticCurveTo(x - w * 0.3 + lean * 0.4, base - h * 0.6, x + lean, base - h);
  ctx.quadraticCurveTo(x + w * 0.3 + lean * 0.5, base - h * 0.55, x + w / 2, base);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function daisy(ctx: Ctx, x: number, y: number, r: number, petal: string, centre: string) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.35, r * 0.45, r * 0.16, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centre;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.3, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function bigLeaf(ctx: Ctx, x: number, y: number, len: number, ang: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = shade(color, -0.25);
  ctx.lineWidth = Math.max(1, len * 0.015);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.95, 0);
  for (let i = 1; i < 6; i++) {
    ctx.moveTo(len * i * 0.15, 0);
    ctx.lineTo(len * i * 0.15 + len * 0.1, -len * 0.15);
    ctx.moveTo(len * i * 0.15, 0);
    ctx.lineTo(len * i * 0.15 + len * 0.1, len * 0.15);
  }
  ctx.stroke();
  ctx.restore();
}

/** Paints the backdrop (everything behind the floor) for an arena. */
export function paintBackdrop(ctx: Ctx, a: ArenaDef, w: number, h: number, horizon: number) {
  const r = rand(a.id.length * 977 + w);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, a.sky[0]);
  sky.addColorStop(0.6, a.sky[1]);
  sky.addColorStop(1, a.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const [p0, p1, p2] = a.plants;
  switch (a.id) {
    case 'garden': {
      // sun and soft clouds
      const sun = ctx.createRadialGradient(w * 0.78, horizon * 0.25, 0, w * 0.78, horizon * 0.25, horizon * 0.5);
      sun.addColorStop(0, 'rgba(255,250,200,0.95)');
      sun.addColorStop(0.25, 'rgba(255,240,170,0.5)');
      sun.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, horizon);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 5; i++) {
        const cx = r() * w;
        const cy = horizon * (0.12 + r() * 0.25);
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.ellipse(cx + k * 26 - 40, cy + (k % 2) * 6, 34, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // a far fence
      ctx.fillStyle = alpha('#C89A6A', 0.55);
      for (let x = 0; x < w; x += 46) {
        ctx.fillRect(x, horizon * 0.42, 30, horizon * 0.6);
        ctx.beginPath();
        ctx.moveTo(x, horizon * 0.42);
        ctx.lineTo(x + 15, horizon * 0.36);
        ctx.lineTo(x + 30, horizon * 0.42);
        ctx.fill();
      }
      layerBlades(ctx, r, w, horizon, horizon * 0.75, mix(p0, a.sky[1], 0.45), 18, 44);
      for (let i = 0; i < 5; i++) {
        const x = r() * w;
        const top = horizon * (0.25 + r() * 0.25);
        ctx.strokeStyle = shade(p0, -0.1);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x, horizon + 4);
        ctx.quadraticCurveTo(x + 10, (top + horizon) / 2, x + 4, top);
        ctx.stroke();
        daisy(ctx, x + 4, top, 34 + r() * 16, p2, '#FFC83A');
      }
      layerBlades(ctx, r, w, horizon, horizon * 0.55, p0, 26, 30);
      layerBlades(ctx, r, w, horizon, horizon * 0.35, p1, 34, 22);
      break;
    }
    case 'forest': {
      // light shafts and huge trunks
      for (let i = 0; i < 3; i++) {
        const x = (0.15 + i * 0.35 + r() * 0.1) * w;
        const g = ctx.createLinearGradient(x, 0, x + 80, horizon);
        g.addColorStop(0, 'rgba(255,240,180,0.35)');
        g.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - 20, 0);
        ctx.lineTo(x + 30, 0);
        ctx.lineTo(x + 140, horizon);
        ctx.lineTo(x + 40, horizon);
        ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        const x = (0.1 + i * 0.4 + r() * 0.1) * w;
        const tw = 120 + r() * 80;
        const g = ctx.createLinearGradient(x, 0, x + tw, 0);
        g.addColorStop(0, shade(p1, -0.35));
        g.addColorStop(0.5, p1);
        g.addColorStop(1, shade(p1, -0.4));
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, tw, horizon + 4);
        ctx.strokeStyle = shade(p1, -0.5);
        ctx.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          const bx = x + r() * tw;
          ctx.moveTo(bx, 0);
          ctx.bezierCurveTo(bx + 8, horizon * 0.3, bx - 8, horizon * 0.6, bx + 4, horizon);
          ctx.stroke();
        }
      }
      // ferns
      for (let i = 0; i < 7; i++) {
        const x = r() * w;
        for (let k = 0; k < 5; k++) bigLeaf(ctx, x, horizon + 6, 70 + r() * 60, -Math.PI / 2 - 0.9 + k * 0.45, mix(p0, a.sky[1], 0.25));
      }
      // big toadstools behind
      for (let i = 0; i < 3; i++) {
        const x = r() * w;
        const s = 40 + r() * 30;
        ctx.fillStyle = '#F4E8D0';
        ctx.fillRect(x - s * 0.18, horizon - s * 1.2, s * 0.36, s * 1.2);
        ctx.fillStyle = '#D8402A';
        ctx.beginPath();
        ctx.ellipse(x, horizon - s * 1.2, s, s * 0.6, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.arc(x - s * 0.6 + k * s * 0.3, horizon - s * 1.45 + (k % 2) * 8, s * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'meadow': {
      const sun = ctx.createRadialGradient(w * 0.2, horizon * 0.2, 0, w * 0.2, horizon * 0.2, horizon * 0.6);
      sun.addColorStop(0, 'rgba(255,255,220,0.9)');
      sun.addColorStop(1, 'rgba(255,255,220,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, horizon);
      layerBlades(ctx, r, w, horizon, horizon * 0.65, mix(p0, a.sky[1], 0.5), 18, 40);
      const cols = [p1, p2, '#B07AFF', '#FF8A5A', '#FFFFFF'];
      for (let i = 0; i < 9; i++) {
        const x = r() * w;
        const top = horizon * (0.15 + r() * 0.4);
        ctx.strokeStyle = shade(p0, -0.1);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, horizon + 4);
        ctx.quadraticCurveTo(x - 12, (top + horizon) / 2, x, top);
        ctx.stroke();
        const col = cols[i % cols.length];
        if (i % 3 === 0) daisy(ctx, x, top, 30 + r() * 16, col, '#FFD84A');
        else {
          // tulip / bell flowers
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(x - 18, top);
          ctx.quadraticCurveTo(x - 20, top - 34, x - 8, top - 30);
          ctx.lineTo(x, top - 40);
          ctx.lineTo(x + 8, top - 30);
          ctx.quadraticCurveTo(x + 20, top - 34, x + 18, top);
          ctx.quadraticCurveTo(x, top + 12, x - 18, top);
          ctx.fill();
        }
      }
      layerBlades(ctx, r, w, horizon, horizon * 0.4, p0, 30, 24);
      break;
    }
    case 'jungle': {
      ctx.fillStyle = alpha('#FFFFFF', 0.08);
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(r() * w, horizon * (0.3 + r() * 0.5), 140, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 10; i++) bigLeaf(ctx, r() * w, horizon + 10, 120 + r() * 120, -Math.PI / 2 - 0.8 + r() * 1.6, mix(p0, a.sky[1], 0.35 * r()));
      // hanging vines
      ctx.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const x = r() * w;
        const len = horizon * (0.3 + r() * 0.6);
        ctx.strokeStyle = shade(p0, -0.2);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 20, len * 0.3, x - 20, len * 0.6, x + 6, len);
        ctx.stroke();
        for (let k = 1; k < 5; k++) {
          ctx.fillStyle = p1;
          ctx.beginPath();
          ctx.ellipse(x + (k % 2 ? 8 : -8), (len * k) / 5, 9, 4, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // bright jungle flowers
      for (let i = 0; i < 4; i++) {
        const x = r() * w;
        const y = horizon * (0.55 + r() * 0.35);
        ctx.fillStyle = i % 2 ? '#FF4A7A' : p2;
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(ang) * 12, y + Math.sin(ang) * 12, 12, 6, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'hollow': {
      // stars of light through the canopy
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(200,230,255,${0.2 + r() * 0.5})`;
        ctx.beginPath();
        ctx.arc(r() * w, r() * horizon * 0.5, 1 + r() * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // giant arching roots
      for (let i = 0; i < 5; i++) {
        const x = r() * w;
        const s = 160 + r() * 160;
        ctx.strokeStyle = mix(p1, '#1A1830', 0.3 + r() * 0.3);
        ctx.lineWidth = 34 + r() * 30;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - s, horizon + 20);
        ctx.bezierCurveTo(x - s * 0.5, horizon - s * 0.9, x + s * 0.5, horizon - s * 0.9, x + s, horizon + 20);
        ctx.stroke();
      }
      // glowing mushrooms
      for (let i = 0; i < 8; i++) {
        const x = r() * w;
        const s = 14 + r() * 22;
        const hue = [190, 280, 140][i % 3];
        const glow = ctx.createRadialGradient(x, horizon - s, 0, x, horizon - s, s * 3);
        glow.addColorStop(0, hsl(hue, 90, 70, 0.45));
        glow.addColorStop(1, hsl(hue, 90, 70, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(x - s * 3, horizon - s * 4, s * 6, s * 6);
        ctx.fillStyle = hsl(hue, 30, 85);
        ctx.fillRect(x - s * 0.15, horizon - s, s * 0.3, s);
        ctx.fillStyle = hsl(hue, 85, 65);
        ctx.beginPath();
        ctx.ellipse(x, horizon - s, s * 0.7, s * 0.45, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  // haze where the backdrop meets the floor
  const haze = ctx.createLinearGradient(0, horizon - 40, 0, horizon + 4);
  haze.addColorStop(0, alpha(a.sky[2], 0));
  haze.addColorStop(1, alpha(a.sky[2], 0.45));
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - 40, w, 44);
}

function layerBlades(ctx: Ctx, r: () => number, w: number, base: number, height: number, color: string, count: number, width: number) {
  for (let i = 0; i < count; i++) {
    const x = (i / count) * w + r() * (w / count);
    const h = height * (0.6 + r() * 0.6);
    blade(ctx, x, base + 6, h, width * (0.7 + r() * 0.6), (r() - 0.5) * width * 2, shade(color, (r() - 0.5) * 0.15));
  }
}

/** Floor between `top` and `bottom` (screen y). Specks are drawn by the renderer in world space. */
export function paintFloor(ctx: Ctx, a: ArenaDef, x0: number, x1: number, top: number, bottom: number) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, a.ground[0]);
  g.addColorStop(1, a.ground[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x0, top, x1 - x0, bottom - top + 200);
  // soft shading at the back edge
  const edge = ctx.createLinearGradient(0, top, 0, top + (bottom - top) * 0.25);
  edge.addColorStop(0, 'rgba(0,0,0,0.18)');
  edge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(x0, top, x1 - x0, (bottom - top) * 0.25);
}

/** Small ground details in world space, generated once per arena. */
export interface Speck {
  x: number;
  y: number;
  kind: 'tuft' | 'pebble' | 'leafbit' | 'dot' | 'moss';
  s: number;
  c: string;
}

export function makeSpecks(a: ArenaDef): Speck[] {
  const r = rand(a.id.charCodeAt(0) * 31 + a.id.length);
  const out: Speck[] = [];
  for (let i = 0; i < 90; i++) {
    const x = -2 + r() * 24;
    const y = r() * 6.2;
    const roll = r();
    let kind: Speck['kind'] = 'dot';
    if (a.id === 'garden' || a.id === 'meadow' || a.id === 'jungle') kind = roll < 0.55 ? 'tuft' : roll < 0.75 ? 'pebble' : 'dot';
    else if (a.id === 'forest') kind = roll < 0.5 ? 'leafbit' : roll < 0.7 ? 'pebble' : 'tuft';
    else kind = roll < 0.4 ? 'moss' : roll < 0.7 ? 'pebble' : 'dot';
    const c = kind === 'tuft' ? shade(a.ground[2], (r() - 0.5) * 0.3) : kind === 'leafbit' ? hsl(20 + r() * 30, 60, 40 + r() * 15) : kind === 'moss' ? hsl(120 + r() * 40, 40, 30) : shade(a.ground[1], 0.1 + r() * 0.25);
    out.push({ x, y, kind, s: 0.5 + r() * 0.7, c });
  }
  return out;
}

export function drawSpeck(ctx: Ctx, s: Speck, sx: number, sy: number, unit: number) {
  const u = unit / 50;
  switch (s.kind) {
    case 'tuft':
      ctx.strokeStyle = s.c;
      ctx.lineWidth = 2 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) {
        ctx.moveTo(sx + i * 3 * u, sy);
        ctx.lineTo(sx + i * 5 * u, sy - (8 + Math.abs(i) * -2) * u * s.s);
      }
      ctx.stroke();
      break;
    case 'pebble':
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5 * u * s.s, 3 * u * s.s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'leafbit':
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 8 * u * s.s, 3 * u * s.s, s.x, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'moss':
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 10 * u * s.s, 3 * u * s.s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6 * u, 0, Math.PI * 2);
      ctx.fill();
  }
}

/** Draws a prop with its base at (sx, sy). `u` is pixels per world unit. */
export function drawProp(ctx: Ctx, p: PropState, sx: number, sy: number, u: number, t: number) {
  const sq = 1 - p.squash * 0.35 * Math.sin(p.squash * Math.PI * 3);
  switch (p.type) {
    case 'mushroom':
    case 'glowshroom': {
      const glow = p.type === 'glowshroom';
      const capW = p.r * u * 1.15;
      const capH = p.r * u * 0.75 * sq;
      const stemH = p.r * u * 0.9 * sq;
      if (glow) {
        const g = ctx.createRadialGradient(sx, sy - stemH, 0, sx, sy - stemH, capW * 2.4);
        g.addColorStop(0, hsl(p.hue, 90, 70, 0.4 + Math.sin(t * 2) * 0.1));
        g.addColorStop(1, hsl(p.hue, 90, 70, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy - stemH, capW * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, capW * 0.8, capW * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = glow ? hsl(p.hue, 30, 88) : '#F4ECDC';
      ctx.beginPath();
      ctx.moveTo(sx - capW * 0.25, sy);
      ctx.quadraticCurveTo(sx - capW * 0.18, sy - stemH * 0.6, sx - capW * 0.2, sy - stemH);
      ctx.lineTo(sx + capW * 0.2, sy - stemH);
      ctx.quadraticCurveTo(sx + capW * 0.18, sy - stemH * 0.6, sx + capW * 0.25, sy);
      ctx.fill();
      const capCol = p.hue === 280 ? '#9A4AD8' : p.hue === 20 ? '#E8822A' : '#E23A2A';
      const cg = ctx.createLinearGradient(sx, sy - stemH - capH, sx, sy - stemH);
      cg.addColorStop(0, glow ? hsl(p.hue, 85, 74) : shade(capCol, 0.25));
      cg.addColorStop(1, glow ? hsl(p.hue, 80, 52) : shade(capCol, -0.15));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(sx, sy - stemH, capW, capH, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(sx, sy - stemH + capH * 0.35, sx - capW, sy - stemH);
      ctx.fill();
      ctx.strokeStyle = glow ? hsl(p.hue, 60, 28) : shade(capCol, -0.45);
      ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.stroke();
      ctx.fillStyle = glow ? hsl(p.hue, 90, 88) : '#FFFFFF';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(sx - capW * 0.6 + i * capW * 0.3, sy - stemH - capH * (0.45 + (i % 2) * 0.25), capW * 0.09, capW * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'flower': {
      const h = p.r * u * 1.7;
      ctx.strokeStyle = '#3E9A2E';
      ctx.lineWidth = Math.max(2, u * 0.09);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - u * 0.2, sy - h * 0.5, sx, sy - h);
      ctx.stroke();
      ctx.fillStyle = '#4FAE3A';
      ctx.beginPath();
      ctx.ellipse(sx + u * 0.2, sy - h * 0.35, u * 0.25, u * 0.09, -0.5, 0, Math.PI * 2);
      ctx.fill();
      const pr = p.r * u * 0.8 * (1 + p.squash * 0.15);
      const col = hsl(p.hue, 85, 70);
      ctx.fillStyle = col;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.sin(t) * 0.05;
        ctx.beginPath();
        ctx.ellipse(sx + Math.cos(a) * pr * 0.55, sy - h + Math.sin(a) * pr * 0.45, pr * 0.42, pr * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p.cd > 0 ? '#C8A040' : '#FFD84A';
      ctx.beginPath();
      ctx.arc(sx, sy - h, pr * 0.28, 0, Math.PI * 2);
      ctx.fill();
      if (p.cd <= 0) {
        // little pollen sparkle: "hit me!"
        ctx.fillStyle = `rgba(255,240,150,${0.5 + Math.sin(t * 4) * 0.4})`;
        ctx.beginPath();
        ctx.arc(sx + pr * 0.3, sy - h - pr * 0.4, u * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'leaf': {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 0.42);
      ctx.rotate(p.spin * 0.3 + p.hue * 0.01);
      const len = p.r * u * 1.4;
      const col = hsl(p.hue, 55, 45);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(4, 6, len, len * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -len * 0.6, len, 0);
      ctx.quadraticCurveTo(0, len * 0.6, -len, 0);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = shade(col, -0.3);
      ctx.lineWidth = Math.max(1.5, u * 0.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len * 0.9, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'log': {
      const lw = p.r * u * 2;
      const lh = u * 0.95;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, lw * 0.55, u * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createLinearGradient(0, sy - lh, 0, sy);
      g.addColorStop(0, '#9A6A3E');
      g.addColorStop(1, '#5A3A1E');
      ctx.fillStyle = g;
      {
        const x0 = sx - lw / 2;
        const y0 = sy - lh;
        const rr = lh * 0.4;
        ctx.beginPath();
        ctx.moveTo(x0 + rr, y0);
        ctx.lineTo(x0 + lw - rr, y0);
        ctx.quadraticCurveTo(x0 + lw, y0, x0 + lw, y0 + rr);
        ctx.lineTo(x0 + lw, y0 + lh - rr);
        ctx.quadraticCurveTo(x0 + lw, y0 + lh, x0 + lw - rr, y0 + lh);
        ctx.lineTo(x0 + rr, y0 + lh);
        ctx.quadraticCurveTo(x0, y0 + lh, x0, y0 + lh - rr);
        ctx.lineTo(x0, y0 + rr);
        ctx.quadraticCurveTo(x0, y0, x0 + rr, y0);
        ctx.closePath();
      }
      ctx.fill();
      ctx.strokeStyle = '#4A2E16';
      ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(sx - lw / 2 + lw * (0.15 + i * 0.17), sy - lh * 0.85);
        ctx.lineTo(sx - lw / 2 + lw * (0.2 + i * 0.17), sy - lh * 0.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#C8A070';
      ctx.beginPath();
      ctx.ellipse(sx + lw / 2 - lh * 0.15, sy - lh / 2, lh * 0.28, lh * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sx + lw / 2 - lh * 0.15, sy - lh / 2, lh * 0.12, lh * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      // moss
      ctx.fillStyle = '#6AAE3A';
      ctx.beginPath();
      ctx.ellipse(sx - lw * 0.15, sy - lh, lw * 0.2, lh * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stone': {
      const sw = p.r * u * 1.2;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, sw, sw * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createLinearGradient(0, sy - sw, 0, sy);
      g.addColorStop(0, '#C8C4BC');
      g.addColorStop(1, '#7A766E');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx - sw, sy);
      ctx.quadraticCurveTo(sx - sw, sy - sw * 0.9, sx - sw * 0.1, sy - sw * 0.95);
      ctx.quadraticCurveTo(sx + sw, sy - sw * 0.8, sx + sw, sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5A564E';
      ctx.lineWidth = Math.max(1, u * 0.04);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx - sw * 0.35, sy - sw * 0.65, sw * 0.25, sw * 0.12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'vine': {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 0.4);
      ctx.strokeStyle = '#3A7A2A';
      ctx.lineWidth = Math.max(2, u * 0.1);
      const R = p.r * u;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a0 = i * 1.6;
        ctx.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
        ctx.bezierCurveTo(Math.cos(a0 + 1) * R * 0.2, Math.sin(a0 + 1) * R * 0.2, Math.cos(a0 + 2.6) * R * 0.6, Math.sin(a0 + 2.6) * R * 0.6, Math.cos(a0 + 3.2) * R, Math.sin(a0 + 3.2) * R);
      }
      ctx.stroke();
      ctx.fillStyle = '#5AAE3A';
      for (let i = 0; i < 8; i++) {
        const a0 = i * 0.8;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a0) * R * 0.7, Math.sin(a0) * R * 0.7, u * 0.18, u * 0.08, a0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
  }
}

/** Big blurry foreground grass at the bottom edge, for depth. */
export function drawForeground(ctx: Ctx, a: ArenaDef, w: number, h: number, offset: number) {
  if (a.id === 'hollow') {
    ctx.fillStyle = 'rgba(20,16,30,0.6)';
    for (let i = -1; i < 5; i++) {
      const x = ((i * w) / 3.5 - offset * 1.3) % (w * 1.3);
      ctx.beginPath();
      ctx.ellipse(x, h + 20, 110, 50, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const col = a.id === 'forest' ? 'rgba(60,40,20,0.55)' : alpha(shade(a.plants[0], -0.25), 0.75);
  for (let i = -1; i < 9; i++) {
    const x = ((((i * w) / 7 - offset * 1.3) % (w * 1.3)) + w * 1.3) % (w * 1.3) - w * 0.15;
    blade(ctx, x, h + 10, 60 + ((i * 37) % 50), 26, ((i % 3) - 1) * 16, col);
  }
}
