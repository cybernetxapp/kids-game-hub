import type { FishDef } from '../data/fish';
import { mulberry32 } from '../engine/rng';
import { mix, rgba, shade } from './color';
import { blinkAmount, bodyShade, cheeks, eye, finShade, outline, tubePath, type Ctx, type FishDrawOptions, type Pal } from './fishKit';

/** The special creatures with their own drawings: wyrms, oarfish, gulper, cape squid, rays, lionfish fans. */

/** Moonfin: a crescent moon and little stars. */
export function moonPattern(ctx: Ctx, p: Pal, t: number) {
  ctx.fillStyle = rgba(p.accent, 0.6);
  ctx.beginPath();
  ctx.arc(-0.07, 0, 0.15, Math.PI * 0.3, Math.PI * 1.7);
  ctx.quadraticCurveTo(-0.13, 0, -0.07 + Math.cos(Math.PI * 0.3) * 0.15, Math.sin(Math.PI * 0.3) * 0.15);
  ctx.fill();
  for (const [x, y, r] of [[0.07, -0.21, 0.035], [0.04, 0.02, 0.03], [-0.2, -0.17, 0.022], [0.1, 0.2, 0.026], [-0.1, 0.24, 0.02]] as const) {
    const k = r * (0.8 + 0.3 * Math.sin(t * 3 + x * 20));
    ctx.fillStyle = '#F5C95A';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const q = i % 2 ? k * 0.4 : k * 1.2;
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/** One striped, webbed fan made of rays: the lionfish's mane. */
function fan(ctx: Ctx, p: Pal, ox: number, oy: number, from: number, to: number, n: number, len: number, t: number) {
  const tips: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1) + Math.sin(t * 1.8 + i * 0.6) * 0.04;
    const l = len * (0.86 + 0.14 * Math.sin(i * 2.3));
    tips.push([ox + Math.cos(a) * l, oy + Math.sin(a) * l]);
  }
  ctx.fillStyle = p.sil ? p.fin : rgba(p.fin, 0.72);
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  tips.forEach(([x, y], i) => {
    if (i) {
      const [px, py] = tips[i - 1];
      ctx.quadraticCurveTo(ox + ((px + x) / 2 - ox) * 0.74, oy + ((py + y) / 2 - oy) * 0.74, x, y);
    } else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  if (p.sil) return;
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = p.body;
  ctx.lineWidth = 0.03;
  for (const k of [0.36, 0.56, 0.78]) {
    ctx.beginPath();
    ctx.arc(ox, oy, len * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 0.013;
  ctx.beginPath();
  for (const [x, y] of tips) {
    ctx.moveTo(ox, oy);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}
export function lionFan(ctx: Ctx, p: Pal, t: number) {
  fan(ctx, p, 0.12, -0.08, -Math.PI * 0.93, -Math.PI * 0.36, 9, 0.52, t);
  fan(ctx, p, 0.0, 0.08, Math.PI * 0.45, Math.PI * 0.85, 5, 0.38, t + 1);
}
export function sideFan(ctx: Ctx, p: Pal, t: number) {
  fan(ctx, p, 0.12, 0.05, Math.PI * 0.42, Math.PI * 1.02, 7, 0.37, t + 2);
}

/** Aurora Serpent and Abyss Dragon: long, coiling, with a real head, mane and belly plates. */
export function drawWyrm(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const dragon = def.art.variant === 'dragon';
  const N = 34;
  const pts: [number, number][] = [];
  const radii: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([0.3 - u * 0.84, 0.02 + Math.sin(u * 8.4 - t * 2.2 - 0.5) * (0.035 + Math.sin(u * Math.PI) * 0.13)]);
    radii.push((dragon ? 0.088 : 0.078) * (0.82 + Math.sin(Math.min(1, u * 1.9) * Math.PI * 0.5) * 0.28) * (1 - u * u * 0.86));
  }
  // Points to the back (up), since the spine runs right to left.
  const normal = (i: number): [number, number] => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  // tail fan
  const e = pts[N];
  const pe = pts[N - 2];
  ctx.save();
  ctx.translate(e[0], e[1]);
  ctx.rotate(Math.atan2(e[1] - pe[1], e[0] - pe[0]));
  for (const [a, l] of [[-0.75, 0.17], [0.75, 0.17], [0, 0.22]] as const) {
    ctx.save();
    ctx.rotate(a + Math.sin(t * 3) * 0.1);
    ctx.beginPath();
    ctx.moveTo(-0.03, 0);
    ctx.quadraticCurveTo(l * 0.5, -0.07, l, 0);
    ctx.quadraticCurveTo(l * 0.5, 0.07, -0.03, 0);
    ctx.fillStyle = p.sil ? p.fin : finShade(ctx, p, 0, 0, l, 0);
    ctx.fill();
    outline(ctx, p, 0.012);
    ctx.restore();
  }
  ctx.restore();
  // mane along the back
  for (let i = 3; i < N - 2; i += dragon ? 2 : 1) {
    const [nx, ny] = normal(i);
    const u = i / N;
    const h = (dragon ? 0.1 : 0.12 + Math.sin(t * 4 - i * 0.7) * 0.02) * (1 - u * 0.6);
    const [x, y] = pts[i];
    const r = radii[i] * 0.7;
    const lean = -0.06 * (1 - u * 0.4);
    ctx.beginPath();
    ctx.moveTo(x + nx * r + 0.035, y + ny * r);
    ctx.quadraticCurveTo(x + nx * (r + h * 0.7), y + ny * (r + h * 0.8), x + nx * (r + h) + lean, y + ny * (r + h));
    ctx.quadraticCurveTo(x + nx * (r + h * 0.3) - 0.02, y + ny * (r + h * 0.3), x + nx * r - 0.035, y + ny * r);
    ctx.closePath();
    ctx.fillStyle = p.sil ? p.fin : dragon ? (i % 4 === 1 ? p.fin : mix(p.fin, p.body, 0.35)) : mix(p.fin, p.accent, 0.5 + 0.5 * Math.sin(i * 0.5 - t * 2));
    ctx.fill();
    if (dragon) outline(ctx, p, 0.011);
  }
  const flip = (far: boolean) => {
    ctx.save();
    ctx.translate(pts[7][0] + (far ? 0.05 : 0), pts[7][1] + radii[7] * 0.6);
    ctx.rotate(1.9 + (far ? 0.4 : 0) + Math.sin(t * 2.2 + (far ? 1 : 0)) * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, -0.04);
    ctx.quadraticCurveTo(0.13, -0.08, 0.2, 0.0);
    ctx.quadraticCurveTo(0.17, 0.02, 0.15, 0.01);
    ctx.quadraticCurveTo(0.14, 0.05, 0.1, 0.035);
    ctx.quadraticCurveTo(0.07, 0.07, 0, 0.04);
    ctx.closePath();
    ctx.fillStyle = p.sil ? p.fin : far ? shade(p.fin, -0.25) : finShade(ctx, p, 0, 0, 0.2, 0);
    ctx.fill();
    outline(ctx, p, 0.013);
    ctx.restore();
  };
  flip(true);
  // body
  tubePath(ctx, pts, radii);
  ctx.fillStyle = p.sil ? p.body : bodyShade(ctx, { ...p, belly: p.body }, -0.22, 0.28);
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    for (let i = 1; i < N; i++) {
      const [nx, ny] = normal(i);
      const [x, y] = pts[i];
      // belly plates
      ctx.fillStyle = i % 2 ? p.belly : shade(p.belly, -0.1);
      ctx.beginPath();
      ctx.ellipse(x - nx * radii[i] * 0.8, y - ny * radii[i] * 0.8, 0.026, radii[i] * 0.62, Math.atan2(ny, nx) - Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
      if (dragon) {
        ctx.strokeStyle = rgba(p.line, 0.4);
        ctx.lineWidth = 0.009;
        ctx.beginPath();
        ctx.arc(x + nx * radii[i] * 0.25, y + ny * radii[i] * 0.25, 0.018, Math.PI * 0.6, Math.PI * 1.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = rgba(i % 3 ? p.accent : p.fin, 0.3 + 0.25 * Math.sin(t * 3 - i * 0.6));
        ctx.beginPath();
        ctx.ellipse(x + nx * radii[i] * 0.35, y + ny * radii[i] * 0.35, 0.02, 0.032, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  tubePath(ctx, pts, radii);
  outline(ctx, p, 0.018);
  if (!p.sil) {
    for (let i = 6; i < N - 2; i += 4) {
      const g = 0.5 + 0.5 * Math.sin(t * 3 - i * 0.5);
      ctx.fillStyle = rgba(p.glow, 0.25 * g);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 0.034, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#FFFFFF', 0.55 + 0.4 * g);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 0.011, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  flip(false);

  // ---- head ----
  ctx.save();
  ctx.translate(pts[0][0] + 0.035, pts[0][1] - 0.015);
  ctx.rotate(Math.sin(t * 2.2) * 0.05 - 0.06);
  // cheek frill
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate(Math.PI + 0.95 - i * 0.48 + Math.sin(t * 3 + i) * 0.05);
    ctx.beginPath();
    ctx.moveTo(0.03, -0.035);
    ctx.quadraticCurveTo(0.15, -0.055, 0.215 - Math.abs(i - 2) * 0.02, 0);
    ctx.quadraticCurveTo(0.14, 0.045, 0.03, 0.035);
    ctx.closePath();
    ctx.fillStyle = p.sil ? p.fin : finShade(ctx, p, 0.04, 0, 0.2, 0);
    ctx.fill();
    outline(ctx, p, 0.012);
    ctx.restore();
  }
  // horns (dragon) or glowing crest feathers (serpent)
  for (const k of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(-0.01 + k * 0.05, -0.085);
    ctx.quadraticCurveTo(-0.03 + k * 0.05, -0.2, -0.15 + k * 0.06, -0.235 - k * 0.015);
    ctx.quadraticCurveTo(-0.07 + k * 0.05, -0.13, -0.06 + k * 0.05, -0.07);
    ctx.closePath();
    ctx.fillStyle = p.sil ? p.body : dragon ? (k ? '#FFF1C4' : '#E9C87A') : k ? p.accent : p.fin;
    ctx.fill();
    outline(ctx, p, 0.012);
  }
  ctx.beginPath();
  ctx.moveTo(-0.12, 0.01);
  ctx.bezierCurveTo(-0.12, -0.13, 0.03, -0.15, 0.09, -0.07);
  ctx.bezierCurveTo(0.13, -0.045, 0.185, -0.06, 0.205, -0.015);
  ctx.bezierCurveTo(0.22, 0.04, 0.17, 0.075, 0.1, 0.085);
  ctx.bezierCurveTo(0.02, 0.12, -0.1, 0.12, -0.12, 0.01);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.body : bodyShade(ctx, p, -0.13, 0.12);
  ctx.fill();
  outline(ctx, p, 0.018);
  if (!p.sil) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(0.0, -0.095, 0.05, 0.014, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.line;
    ctx.beginPath();
    ctx.ellipse(0.175, -0.02, 0.009, 0.007, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(0.2, 0.022);
    ctx.quadraticCurveTo(0.12, 0.065, 0.045, 0.035);
    ctx.stroke();
    cheeks(ctx, p, 0.0, 0.05, 0.026);
  }
  eye(ctx, p, 0.03, -0.035, 0.044, 'big', blinkAmount(t, 11, opts.still));
  // whiskers
  ctx.strokeStyle = p.sil ? p.body : dragon ? p.accent : p.fin;
  ctx.lineWidth = 0.012;
  ctx.beginPath();
  ctx.moveTo(0.18, 0.04);
  ctx.bezierCurveTo(0.24, 0.1, 0.19, 0.16, 0.25 + Math.sin(t * 2) * 0.02, 0.2);
  ctx.moveTo(0.19, -0.03);
  ctx.bezierCurveTo(0.27, -0.07, 0.25, -0.15, 0.32, -0.15 + Math.sin(t * 2 + 1) * 0.02);
  ctx.stroke();
  ctx.restore();
}

/** Royal Oarfish: a tall silver ribbon with one long scarlet fin and a plume. */
export function drawOarfish(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const N = 30;
  const pts: [number, number][] = [];
  const radii: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([0.4 - u * 0.92, Math.sin(u * 7 - t * 2.4) * (0.02 + u * 0.085)]);
    radii.push(0.088 * (u < 0.08 ? 0.75 + u * 3.2 : 1) * (1 - Math.pow(u, 2.4) * 0.88));
  }
  ctx.beginPath();
  ctx.moveTo(pts[1][0], pts[1][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i][0], pts[i][1] - radii[i] - (0.085 + (i % 2) * 0.018 + Math.sin(t * 5 - i) * 0.008) * (1 - (i / N) * 0.6));
  for (let i = N; i >= 1; i--) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.fin : finShade(ctx, p, 0, 0, 0, -0.22);
  ctx.fill();
  outline(ctx, { ...p, line: shade(p.fin, -0.4) }, 0.012);
  // plume
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(t * 2 + i) * 0.02;
    ctx.strokeStyle = p.sil ? p.fin : shade(p.fin, i % 2 ? 0.12 : -0.1);
    ctx.lineWidth = 0.02;
    const tx = 0.43 - i * 0.055 + sway;
    const ty = -0.33 + i * 0.022;
    ctx.beginPath();
    ctx.moveTo(0.36 - i * 0.012, pts[1][1] - 0.05);
    ctx.quadraticCurveTo(0.4 - i * 0.03, -0.2, tx, ty);
    ctx.stroke();
    ctx.fillStyle = p.fin;
    ctx.beginPath();
    ctx.ellipse(tx, ty, 0.028, 0.017, -0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  tubePath(ctx, pts, radii);
  ctx.fillStyle = p.sil ? p.body : bodyShade(ctx, p, -0.12, 0.12);
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    for (let i = 3; i < N; i++) {
      const [x, y] = pts[i];
      ctx.strokeStyle = rgba(p.accent, 0.75);
      ctx.lineWidth = 0.012;
      ctx.beginPath();
      ctx.moveTo(x, y - radii[i] * 0.75);
      ctx.quadraticCurveTo(x - 0.02, y, x, y + radii[i] * (i % 2 ? 0.2 : 0.6));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.013;
    ctx.beginPath();
    for (let i = 2; i < N; i++) ctx.lineTo(pts[i][0], pts[i][1] - radii[i] * 0.55);
    ctx.stroke();
    ctx.restore();
  }
  tubePath(ctx, pts, radii);
  outline(ctx, p, 0.018);
  // long oar-tipped side fin
  ctx.strokeStyle = p.sil ? p.fin : shade(p.fin, -0.1);
  ctx.lineWidth = 0.013;
  const ox = 0.15 + Math.sin(t * 2) * 0.03;
  ctx.beginPath();
  ctx.moveTo(0.28, pts[4][1] + 0.06);
  ctx.quadraticCurveTo(0.24, 0.2, ox, 0.28);
  ctx.stroke();
  ctx.fillStyle = p.fin;
  ctx.beginPath();
  ctx.ellipse(ox, 0.28, 0.034, 0.018, 2.4, 0, Math.PI * 2);
  ctx.fill();
  const hy = pts[1][1];
  eye(ctx, p, 0.355, hy - 0.02, 0.044, 'big', blinkAmount(t, 11, opts.still));
  if (!p.sil) {
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.013;
    ctx.beginPath();
    ctx.moveTo(0.45, hy + 0.012);
    ctx.quadraticCurveTo(0.42, hy + 0.05, 0.375, hy + 0.042);
    ctx.stroke();
  }
}

/** Gulper Eel: mostly mouth. */
export function drawGulper(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const open = 0.62 + 0.38 * Math.sin(t * 1.5);
  const N = 20;
  const pts: [number, number][] = [];
  const radii: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([0.08 - u * 0.62, Math.sin(u * 6 - t * 3) * u * 0.1 + u * 0.02]);
    radii.push(0.085 * Math.pow(1 - u, 0.8) + 0.008);
  }
  const dark = { ...p, line: '#120C1C' };
  const body = p.sil ? p.body : shade(p.body, 0.16);
  // pouch
  ctx.beginPath();
  ctx.moveTo(0.0, -0.05);
  ctx.bezierCurveTo(0.0, 0.2 + open * 0.14, 0.26, 0.32 * open + 0.12, 0.47, 0.17 * open + 0.02);
  ctx.lineTo(0.44, 0);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.body : mix(p.body, p.accent, 0.4);
  ctx.fill();
  outline(ctx, dark, 0.016);
  // inside of the mouth
  ctx.beginPath();
  ctx.moveTo(0.07, -0.02);
  ctx.quadraticCurveTo(0.26, -0.13, 0.49, -0.1);
  ctx.quadraticCurveTo(0.44, 0.02, 0.47, 0.17 * open + 0.02);
  ctx.quadraticCurveTo(0.26, 0.1 + open * 0.07, 0.07, -0.02);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.body : '#5A1630';
  ctx.fill();
  if (!p.sil) {
    ctx.fillStyle = '#FF8FA6';
    ctx.beginPath();
    ctx.ellipse(0.3, 0.045 + open * 0.045, 0.1, 0.026, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  tubePath(ctx, pts, radii);
  ctx.fillStyle = body;
  ctx.fill();
  outline(ctx, dark, 0.016);
  // upper jaw and head
  ctx.beginPath();
  ctx.moveTo(-0.03, -0.065);
  ctx.bezierCurveTo(0.1, -0.2, 0.32, -0.21, 0.5, -0.125);
  ctx.quadraticCurveTo(0.515, -0.09, 0.48, -0.09);
  ctx.quadraticCurveTo(0.26, -0.11, 0.07, -0.01);
  ctx.quadraticCurveTo(0.0, 0.02, -0.03, -0.065);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  outline(ctx, dark, 0.016);
  eye(ctx, p, 0.36, -0.145, 0.036, 'cute', blinkAmount(t, 3, opts.still));
  if (!p.sil) {
    ctx.strokeStyle = rgba('#B8A8E8', 0.6);
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(0.08, -0.12);
    ctx.quadraticCurveTo(0.18, -0.17, 0.29, -0.17);
    ctx.stroke();
    for (let i = 3; i < N; i += 2) {
      ctx.fillStyle = rgba(p.glow, 0.5 + 0.5 * Math.sin(t * 4 - i));
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 0.011, 0, Math.PI * 2);
      ctx.fill();
    }
    const [ex, ey] = pts[N];
    for (const [r, a] of [[0.1, 0.18], [0.06, 0.35], [0.028, 1]] as const) {
      ctx.fillStyle = rgba(p.glow, a);
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Vampire Squid: a swooshing cape with a glowing lining. */
export function drawCapeSquid(ctx: Ctx, p: Pal, opts: FishDrawOptions) {
  const t = opts.t;
  const sw = Math.sin(t * 2.2);
  const w = 0.4 + sw * 0.04;
  const cape = () => {
    ctx.beginPath();
    ctx.moveTo(-0.17, -0.08);
    ctx.bezierCurveTo(-0.25, 0.08, -w, 0.14, -w - 0.03, 0.36);
    for (let i = 0; i < 6; i++) {
      const x1 = -w - 0.03 + ((i + 1) / 6) * (w + 0.03) * 2;
      const xm = x1 - (w + 0.03) / 6;
      ctx.quadraticCurveTo(xm, 0.2 + (i % 2) * 0.02, x1, i < 5 ? 0.39 + (i === 2 ? 0.05 : 0.01) + Math.sin(t * 2.2 + i) * 0.015 : 0.36);
    }
    ctx.bezierCurveTo(w, 0.14, 0.25, 0.08, 0.17, -0.08);
    ctx.closePath();
  };
  // ear fins
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 0.15, -0.3);
    ctx.rotate(s * (0.35 + sw * 0.25));
    ctx.beginPath();
    ctx.ellipse(s * 0.07, 0, 0.1, 0.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.fin;
    ctx.fill();
    outline(ctx, p, 0.014);
    ctx.restore();
  }
  cape();
  if (p.sil) ctx.fillStyle = p.body;
  else {
    const g = ctx.createLinearGradient(0, -0.05, 0, 0.42);
    g.addColorStop(0, shade(p.body, -0.4));
    g.addColorStop(0.6, p.fin);
    g.addColorStop(1, p.belly);
    ctx.fillStyle = g;
  }
  ctx.fill();
  if (!p.sil) {
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 7; i++) {
      const x = -w - 0.03 + (i / 6) * (w + 0.03) * 2;
      const ey = i === 3 ? 0.44 : 0.39;
      ctx.strokeStyle = rgba(shade(p.body, -0.5), 0.65);
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(x * 0.3, -0.04);
      ctx.quadraticCurveTo(x * 0.6, 0.14, x, ey);
      ctx.stroke();
      for (const k of [0.45, 0.65, 0.85]) {
        ctx.fillStyle = rgba(p.glow, 0.45 + 0.5 * Math.sin(t * 3 - k * 6 + i));
        ctx.beginPath();
        ctx.arc(x * (0.3 + k * 0.62), -0.04 + (ey + 0.02) * k, 0.013, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  cape();
  outline(ctx, p, 0.017);
  // head
  ctx.beginPath();
  ctx.ellipse(0, -0.2, 0.22, 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.sil ? p.body : bodyShade(ctx, { ...p, belly: shade(p.body, -0.12) }, -0.42, 0.02);
  ctx.fill();
  outline(ctx, p);
  if (!p.sil) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.ellipse(-0.08, -0.35, 0.07, 0.028, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const b = blinkAmount(t, 6, opts.still);
  for (const x of [-0.085, 0.095]) {
    if (!p.sil) {
      ctx.fillStyle = rgba(p.glow, 0.4);
      ctx.beginPath();
      ctx.arc(x, -0.17, 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
    eye(ctx, p, x, -0.17, 0.066, 'big', b);
  }
  if (!p.sil) {
    ctx.strokeStyle = '#4A0D18';
    ctx.lineWidth = 0.015;
    ctx.beginPath();
    ctx.arc(0.005, -0.105, 0.035, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0.015, -0.075);
    ctx.lineTo(0.032, -0.078);
    ctx.lineTo(0.025, -0.05);
    ctx.closePath();
    ctx.fill();
    cheeks(ctx, p, -0.15, -0.09, 0.03);
    cheeks(ctx, p, 0.16, -0.09, 0.03);
  }
}

/** Rays: swept wings that really flap, seen from a little above. */
export function drawRay(ctx: Ctx, def: FishDef, p: Pal, opts: FishDrawOptions, translucent?: boolean) {
  const t = opts.t;
  const prism = def.art.variant === 'prism';
  const f = Math.sin(t * 2.2);
  // tail
  const s0 = Math.sin(t * 2.6);
  ctx.strokeStyle = p.sil ? p.body : shade(p.body, -0.25);
  ctx.lineWidth = 0.026;
  ctx.beginPath();
  ctx.moveTo(-0.26, 0);
  ctx.bezierCurveTo(-0.42, s0 * 0.05, -0.54, -s0 * 0.07, -0.74, s0 * 0.05);
  ctx.stroke();
  if (translucent) ctx.globalAlpha *= 0.85;
  const wing = (far: boolean) => {
    const s = far ? -1 : 1;
    const tipY = s * (0.37 + f * 0.09 * (far ? 1 : -1));
    const path = () => {
    ctx.beginPath();
    ctx.moveTo(0.34, s * 0.05);
    ctx.bezierCurveTo(0.2, s * 0.15, 0.1, tipY * 0.7, -0.1, tipY);
    ctx.bezierCurveTo(-0.13, tipY * 0.98, -0.13, tipY * 0.9, -0.1, tipY * 0.8);
    ctx.bezierCurveTo(-0.06, tipY * 0.5, -0.2, s * 0.12, -0.3, 0);
    ctx.lineTo(0.2, 0);
    ctx.closePath();
    };
    path();
    if (p.sil) ctx.fillStyle = p.body;
    else {
      const g = ctx.createLinearGradient(0, 0, 0, tipY);
      if (prism) {
        g.addColorStop(0, '#E9DBFF');
        g.addColorStop(0.35, '#FF9BE6');
        g.addColorStop(0.6, '#FFE07A');
        g.addColorStop(0.8, '#7FE7FF');
        g.addColorStop(1, '#9C7BFF');
      } else {
        g.addColorStop(0, far ? p.body : shade(p.body, 0.12));
        g.addColorStop(0.75, far ? shade(p.body, -0.2) : p.body);
        g.addColorStop(1, shade(p.body, -0.3));
      }
      ctx.fillStyle = g;
    }
    ctx.fill();
    if (!p.sil) {
      ctx.save();
      ctx.clip();
      if (prism) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 0.011;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(0.3 - i * 0.12, 0);
          ctx.lineTo(0.02 - i * 0.05, tipY);
          ctx.lineTo(0.14 - i * 0.12, 0);
          ctx.stroke();
        }
      } else {
        const rng = mulberry32(far ? 5 : 9);
        for (let i = 0; i < 9; i++) {
          const k = 0.12 + rng() * 0.6;
          const x = 0.2 - k * 0.25 - rng() * 0.22;
          const r = 0.014 + rng() * 0.018;
          ctx.fillStyle = shade(p.accent, -0.15);
          ctx.beginPath();
          ctx.arc(x, tipY * k, r * 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7FD8F2';
          ctx.beginPath();
          ctx.arc(x, tipY * k, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      path();
    }
    outline(ctx, p, 0.018);
  };
  wing(true);
  wing(false);
  // raised middle of the body
  ctx.beginPath();
  ctx.moveTo(0.42, 0);
  ctx.bezierCurveTo(0.4, -0.14, 0.14, -0.15, -0.3, 0);
  ctx.bezierCurveTo(0.14, 0.15, 0.4, 0.14, 0.42, 0);
  ctx.closePath();
  ctx.fillStyle = p.sil ? p.body : bodyShade(ctx, { ...p, belly: shade(p.body, -0.12) }, -0.14, 0.14);
  ctx.fill();
  if (p.sil) return;
  ctx.strokeStyle = rgba(p.line, 0.4);
  ctx.lineWidth = 0.012;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.ellipse(0.12, -0.06, 0.14, 0.018, -0.08, 0, Math.PI * 2);
  ctx.fill();
  const b = blinkAmount(t, 9, opts.still);
  eye(ctx, p, 0.26, -0.075, 0.048, 'big', b);
  eye(ctx, p, 0.26, 0.075, 0.048, 'big', b);
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 0.014;
  ctx.beginPath();
  ctx.arc(0.34, 0, 0.034, -Math.PI * 0.4, Math.PI * 0.4);
  ctx.stroke();
}
