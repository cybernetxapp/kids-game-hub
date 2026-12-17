import { mulberry32 } from '../engine/rng';
import { hsl, mix, rgba, shade } from './color';
import { TAU, blink, mouth, oval, pal, shape, shine, vgrad, type Draw } from './drawKit';
import { cheeks, eye, type Ctx } from './fishKit';

/** Creatures with their own one-off drawings, in fish space (about 1 unit long, facing +x). */

const hammerhead: Draw = (c, t) => {
  const p = pal('#6E8FB0', '#F2F7FB', '#587899', '#6EC8F0');
  const wag = Math.sin(t * 4) * 0.14;
  c.save();
  c.translate(-0.34, 0);
  c.rotate(wag);
  shape(c, () => { c.moveTo(0.05, -0.045); c.quadraticCurveTo(-0.07, -0.06, -0.19, -0.27); c.quadraticCurveTo(-0.15, -0.08, -0.1, 0); c.quadraticCurveTo(-0.12, 0.08, -0.17, 0.16); c.quadraticCurveTo(-0.06, 0.06, 0.05, 0.045); c.closePath(); }, vgrad(c, -0.27, 0.16, shade(p.fin, 0.2), p.fin), p.line);
  c.restore();
  shape(c, () => { c.moveTo(0.14, -0.13); c.quadraticCurveTo(0.02, -0.22, -0.02, -0.36); c.quadraticCurveTo(-0.08, -0.2, -0.08, -0.11); c.closePath(); }, vgrad(c, -0.36, -0.1, shade(p.fin, 0.25), p.fin), p.line);
  shape(c, () => { c.moveTo(0.33, -0.02); c.bezierCurveTo(0.28, -0.18, 0.02, -0.19, -0.36, -0.045); c.lineTo(-0.36, 0.045); c.bezierCurveTo(0, 0.17, 0.28, 0.17, 0.33, -0.02); c.closePath(); }, vgrad(c, -0.17, 0.15, shade(p.body, -0.1), shade(p.body, 0.12), p.body, p.belly, p.belly), p.line);
  c.strokeStyle = rgba(p.line, 0.5);
  c.lineWidth = 0.013;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0.12 + i * 0.033, 0.01, 0.06, -0.7, 0.7); c.stroke(); }
  shape(c, () => { c.moveTo(0.1, 0.08); c.quadraticCurveTo(0.02, 0.2, -0.13, 0.28 + Math.sin(t * 2) * 0.02); c.quadraticCurveTo(-0.08, 0.14, -0.04, 0.09); c.closePath(); }, vgrad(c, 0.08, 0.28, p.fin, shade(p.fin, 0.25)), p.line);
  // the hammer, seen at a friendly three-quarter angle
  c.save();
  c.translate(0.33, -0.01);
  c.rotate(Math.sin(t * 4 + 2) * 0.05);
  shape(c, () => { c.moveTo(-0.06, -0.08); c.bezierCurveTo(-0.07, -0.16, -0.07, -0.27, 0.03, -0.27); c.bezierCurveTo(0.12, -0.27, 0.13, -0.13, 0.125, 0); c.bezierCurveTo(0.13, 0.13, 0.12, 0.27, 0.03, 0.27); c.bezierCurveTo(-0.07, 0.27, -0.07, 0.16, -0.06, 0.08); c.closePath(); }, vgrad(c, -0.27, 0.27, shade(p.body, 0.16), p.body, mix(p.body, p.belly, 0.5)), p.line);
  shine(c, 0.03, -0.235, 0.04, 0.013, 0.3);
  eye(c, p, 0.035, -0.18, 0.05, 'big', blink(t, 1));
  eye(c, p, 0.035, 0.18, 0.05, 'big', blink(t, 1));
  c.strokeStyle = p.line;
  c.lineWidth = 0.017;
  c.beginPath();
  c.arc(0.015, 0, 0.065, -Math.PI * 0.36, Math.PI * 0.36);
  c.stroke();
  c.restore();
  shine(c, 0.05, -0.115, 0.12, 0.013, -0.08);
};

const nautilus: Draw = (c, t) => {
  const p = pal('#F7E7D0', '#FFFFFF', '#FFB48A', '#D9643A');
  for (let i = 0; i < 9; i++) {
    const y = 0.06 + i * 0.026;
    const k = Math.sin(t * 2.4 + i * 0.8) * 0.03;
    c.strokeStyle = i % 2 ? '#F2946B' : '#FFB48A';
    c.lineWidth = 0.03;
    c.beginPath();
    c.moveTo(0.16, y * 0.8);
    c.quadraticCurveTo(0.32, y + k, 0.46 - Math.abs(i - 4) * 0.015, y * 1.25 - 0.03 + k * 1.6);
    c.stroke();
  }
  oval(c, 0.17, 0.12, 0.13, 0.15, vgrad(c, -0.05, 0.27, '#FFCBA8', '#F2946B'), '#9C4A2A');
  const shell = () => { c.moveTo(0.2, -0.14); c.bezierCurveTo(0.12, -0.42, -0.42, -0.42, -0.44, -0.02); c.bezierCurveTo(-0.44, 0.33, 0.02, 0.4, 0.13, 0.18); c.bezierCurveTo(0.2, 0.06, 0.02, -0.05, 0.2, -0.14); c.closePath(); };
  shape(c, shell, vgrad(c, -0.36, 0.33, '#FFFDF8', '#F7E7D0', '#E3C7A0'));
  c.save();
  c.beginPath();
  shell();
  c.clip();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.98 + i * 0.135);
    c.fillStyle = i % 2 ? '#C4512C' : '#E07A45';
    c.beginPath();
    c.moveTo(-0.07, 0.03);
    c.quadraticCurveTo(-0.07 + Math.cos(a - 0.2) * 0.25, 0.03 + Math.sin(a - 0.2) * 0.25, -0.12 + Math.cos(a) * 0.5, Math.sin(a) * 0.5);
    c.lineTo(-0.12 + Math.cos(a + 0.17) * 0.5, Math.sin(a + 0.17) * 0.5);
    c.quadraticCurveTo(-0.07 + Math.cos(a) * 0.25, 0.03 + Math.sin(a) * 0.25, -0.07, 0.03);
    c.fill();
  }
  c.restore();
  c.beginPath();
  shell();
  c.strokeStyle = '#8A4A2A';
  c.lineWidth = 0.021;
  c.stroke();
  c.beginPath();
  for (let i = 0; i < 40; i++) { const a = i * 0.24; const r = 0.015 + i * 0.0036; c.lineTo(-0.07 + Math.cos(a) * r, 0.03 + Math.sin(a) * r); }
  c.strokeStyle = rgba('#8A4A2A', 0.6);
  c.lineWidth = 0.015;
  c.stroke();
  shine(c, -0.18, -0.28, 0.11, 0.022, -0.2);
  eye(c, p, 0.19, 0.06, 0.068, 'big', blink(t, 2));
  mouth(c, 0.25, 0.15, 0.03, '#8A3A20');
};

const frill = (u: number) => 0.25 * Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.12 + u * 0.86))));
const cuttlefish: Draw = (c, t) => {
  const hue = t * 45;
  const A = hsl(hue, 72, 66);
  const B = hsl(hue + 60, 78, 78);
  const D = hsl(hue, 55, 30);
  const p = { ...pal('#B06BE0', '#F3D6FF', '#8FE3FF', '#FFE27A') };
  c.beginPath();
  for (let i = 0; i <= 26; i++) c.lineTo(0.2 - (i / 26) * 0.74, -frill(i / 26) - Math.sin(i * 1.1 - t * 7) * 0.015);
  for (let i = 26; i >= 0; i--) c.lineTo(0.2 - (i / 26) * 0.74, frill(i / 26) + Math.sin(i * 1.1 - t * 7) * 0.015);
  c.closePath();
  c.fillStyle = B;
  c.globalAlpha = 0.85;
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = D;
  c.lineWidth = 0.014;
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const y = -0.085 + i * 0.034;
    c.strokeStyle = i % 2 ? A : B;
    c.lineWidth = 0.036;
    c.beginPath();
    c.moveTo(0.33, y);
    c.quadraticCurveTo(0.44, y * 1.5 + Math.sin(t * 3 + i) * 0.015, 0.52, y * 0.8 + 0.04 + Math.sin(t * 3 + i) * 0.02);
    c.stroke();
  }
  const body = () => { c.moveTo(0.2, -0.13); c.bezierCurveTo(-0.05, -0.23, -0.42, -0.19, -0.5, 0); c.bezierCurveTo(-0.42, 0.19, -0.05, 0.23, 0.2, 0.13); c.closePath(); };
  shape(c, body, vgrad(c, -0.2, 0.2, hsl(hue, 75, 74), A, B));
  c.save();
  c.beginPath();
  body();
  c.clip();
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = hsl(hue + i * 34, 85, 58, 0.8);
    c.lineWidth = 0.028;
    c.beginPath();
    for (let k = 0; k <= 10; k++) c.lineTo(0.2 - i * 0.085 + Math.sin(k * 0.9 + t * 3 + i) * 0.02, -0.22 + k * 0.044);
    c.stroke();
  }
  c.restore();
  c.beginPath();
  body();
  c.strokeStyle = D;
  c.lineWidth = 0.02;
  c.stroke();
  oval(c, 0.26, 0, 0.13, 0.13, vgrad(c, -0.13, 0.13, hsl(hue, 75, 76), B), D);
  shine(c, -0.12, -0.15, 0.15, 0.015, -0.05);
  eye(c, p, 0.27, -0.03, 0.072, 'big', blink(t, 0));
  mouth(c, 0.335, 0.055, 0.026, D);
  cheeks(c, p, 0.24, 0.07, 0.026);
};

const yetiCrab: Draw = (c, t) => {
  const line = '#5E6E86';
  const p = pal('#F4F7FC', '#fff', '#DCE6F5', '#59B9E8');
  const fluff = (x: number, y: number, r: number, k: number) => {
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + k; oval(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.42, r * 0.3, i % 2 ? '#FFF6DC' : '#FFE9B8', '#C9A86A', a + Math.sin(t * 3 + i) * 0.2, 0.009); }
    oval(c, x, y, r, r * 0.95, '#FFF6DC');
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i % 2 ? '#DCE6F5' : '#F4F7FC';
      for (const [w, col] of [[0.052, line], [0.03, '#EEF3FB']] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(s * 0.14, 0.1);
        c.quadraticCurveTo(s * (0.28 + i * 0.03), 0.06 + i * 0.05, s * (0.3 + i * 0.015 - i * 0.05), 0.29 + (i === 1 ? 0.03 : 0) + Math.sin(t * 5 + i * 2 + s) * 0.012);
        c.stroke();
      }
    }
    const up = Math.sin(t * 2.5 + (s > 0 ? 0 : 1.3)) * 0.05;
    for (const [w, col] of [[0.085, line], [0.056, '#F4F7FC']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(s * 0.17, 0.02);
      c.quadraticCurveTo(s * 0.38, 0.06, s * 0.36, -0.17 + up);
      c.stroke();
    }
    fluff(s * 0.36, -0.14 + up, 0.085, s);
    shape(c, () => { const y = -0.2 + up; c.moveTo(s * 0.31, y); c.quadraticCurveTo(s * 0.24, y - 0.14, s * 0.35, y - 0.19); c.lineTo(s * 0.365, y - 0.07); c.lineTo(s * 0.41, y - 0.18); c.quadraticCurveTo(s * 0.48, y - 0.1, s * 0.4, y); c.closePath(); }, vgrad(c, -0.4, -0.15, '#FFFFFF', '#CFDDF2'), line, 0.017);
  }
  oval(c, 0, 0.08, 0.25, 0.185, vgrad(c, -0.1, 0.26, '#FFFFFF', '#EAF1FB', '#BFD2EC'), line);
  for (let i = 0; i < 5; i++) oval(c, -0.14 + i * 0.07, 0.215, 0.04, 0.032, '#FFF0C8', '#C9A86A', 0, 0.009);
  shine(c, -0.08, -0.06, 0.08, 0.018, -0.2);
  for (const s of [-1, 1]) { c.strokeStyle = line; c.lineWidth = 0.03; c.beginPath(); c.moveTo(s * 0.08, -0.06); c.lineTo(s * 0.09, -0.15); c.stroke(); eye(c, p, s * 0.09, -0.175, 0.058, 'big', blink(t, 1)); }
  mouth(c, 0, 0.055, 0.045, line);
  cheeks(c, p, -0.14, 0.08, 0.034);
  cheeks(c, p, 0.14, 0.08, 0.034);
};

const narwhal: Draw = (c, t) => {
  const p = pal('#7FA3CF', '#F3F8FF', '#5E84B5', '#59B9E8');
  const wag = Math.sin(t * 2.6) * 0.12;
  c.save();
  c.translate(-0.37, 0.0);
  c.rotate(wag);
  shape(c, () => { c.moveTo(0.07, 0.02); c.quadraticCurveTo(-0.04, -0.03, -0.1, -0.17); c.quadraticCurveTo(-0.17, -0.1, -0.12, 0); c.quadraticCurveTo(-0.2, 0.05, -0.17, 0.13); c.quadraticCurveTo(-0.05, 0.12, 0.07, 0.02); c.closePath(); }, vgrad(c, -0.17, 0.13, shade(p.fin, 0.2), p.fin), p.line);
  c.restore();
  // horn
  c.save();
  c.translate(0.3, -0.09);
  c.rotate(-0.36);
  shape(c, () => { c.moveTo(0, -0.034); c.lineTo(0.4, 0); c.lineTo(0, 0.034); c.closePath(); }, vgrad(c, -0.03, 0.03, '#FFFDF2', '#E9CF96'), '#9A7B45', 0.015);
  c.strokeStyle = '#C9A45E';
  c.lineWidth = 0.011;
  for (let i = 0; i < 7; i++) { const x = 0.035 + i * 0.048; const h = 0.034 * (1 - x / 0.4); c.beginPath(); c.moveTo(x, h); c.lineTo(x + 0.025, -h * 0.9); c.stroke(); }
  c.restore();
  const body = () => { c.moveTo(-0.42, 0.02); c.bezierCurveTo(-0.25, -0.08, -0.12, -0.25, 0.12, -0.24); c.bezierCurveTo(0.32, -0.23, 0.4, -0.08, 0.37, 0.05); c.bezierCurveTo(0.33, 0.24, -0.12, 0.27, -0.42, 0.02); c.closePath(); };
  shape(c, body, vgrad(c, -0.24, 0.22, shade(p.body, -0.12), shade(p.body, 0.12), p.body, p.belly, p.belly));
  c.save();
  c.beginPath();
  body();
  c.clip();
  const r = mulberry32(21);
  for (let i = 0; i < 24; i++) oval(c, -0.34 + r() * 0.5, -0.23 + r() * 0.2, 0.012 + r() * 0.016, 0.01 + r() * 0.01, rgba('#4A6C9C', 0.5));
  c.restore();
  c.beginPath();
  body();
  c.strokeStyle = p.line;
  c.lineWidth = 0.021;
  c.stroke();
  shine(c, 0.08, -0.19, 0.12, 0.017, 0.03);
  shape(c, () => { const k = Math.sin(t * 2.6) * 0.03; c.moveTo(0.11, 0.1); c.quadraticCurveTo(0.08, 0.24, -0.06, 0.28 + k); c.quadraticCurveTo(-0.07, 0.15, 0.0, 0.1); c.closePath(); }, vgrad(c, 0.1, 0.28, p.fin, shade(p.fin, 0.2)), p.line);
  eye(c, p, 0.23, -0.03, 0.056, 'big', blink(t, 2));
  mouth(c, 0.31, 0.035, 0.042, p.line);
  cheeks(c, p, 0.19, 0.06, 0.036);
};

const gearPath = (c: Ctx, x: number, y: number, r: number, n: number, a: number) => {
  for (let i = 0; i < n * 4; i++) { const k = a + (i / (n * 4)) * TAU; const q = i % 4 < 2 ? r : r * 0.78; c.lineTo(x + Math.cos(k) * q, y + Math.sin(k) * q); }
  c.closePath();
};
const clockwork: Draw = (c, t) => {
  const line = '#5A3514';
  const brass = (y0: number, y1: number) => vgrad(c, y0, y1, '#FFE9A6', '#E9AE4A', '#B4712A', '#F0C066');
  const wag = Math.round(Math.sin(t * 4) * 3) / 3 * 0.18; // ticks like clockwork
  c.save();
  c.translate(-0.34, 0);
  c.rotate(wag);
  for (const [a, l] of [[-0.62, 0.25], [-0.2, 0.2], [0.2, 0.2], [0.62, 0.25]] as const) { c.save(); c.rotate(a); shape(c, () => { c.moveTo(0.02, -0.025); c.lineTo(-l, -0.055); c.lineTo(-l - 0.025, 0.0); c.lineTo(-l, 0.05); c.lineTo(0.02, 0.025); c.closePath(); }, vgrad(c, -0.05, 0.05, '#E58C5A', '#A84F28'), line, 0.015); c.restore(); }
  c.restore();
  // wind-up key on top
  c.save();
  c.translate(0.0, -0.27);
  shape(c, () => c.rect(-0.016, -0.03, 0.032, 0.09), '#C98A34', line, 0.013);
  c.scale(Math.cos(t * 1.6), 1);
  for (const s of [-1, 1]) oval(c, s * 0.065, -0.07, 0.06, 0.047, '#FFD873', line, 0, 0.016);
  for (const s of [-1, 1]) oval(c, s * 0.065, -0.07, 0.026, 0.02, '#2A6A9C');
  c.restore();
  const body = () => { c.moveTo(0.47, 0); c.bezierCurveTo(0.42, -0.2, 0.18, -0.27, 0, -0.25); c.bezierCurveTo(-0.2, -0.23, -0.3, -0.1, -0.37, -0.06); c.lineTo(-0.37, 0.06); c.bezierCurveTo(-0.3, 0.1, -0.2, 0.23, 0, 0.25); c.bezierCurveTo(0.18, 0.27, 0.42, 0.2, 0.47, 0); c.closePath(); };
  shape(c, body, brass(-0.26, 0.26), line, 0.022);
  // window with turning gears
  oval(c, -0.05, 0.0, 0.16, 0.16, '#3A2210', line, 0, 0.026);
  c.save();
  c.beginPath();
  c.arc(-0.05, 0, 0.148, 0, TAU);
  c.clip();
  shape(c, () => gearPath(c, -0.1, -0.04, 0.1, 9, t), '#E58C5A', line, 0.01);
  shape(c, () => gearPath(c, 0.04, 0.05, 0.085, 8, -t * 1.12 + 0.3), '#FFD873', line, 0.01);
  oval(c, -0.1, -0.04, 0.026, 0.026, '#5A3514');
  oval(c, 0.04, 0.05, 0.022, 0.022, '#5A3514');
  c.restore();
  c.fillStyle = 'rgba(190,235,255,.28)';
  c.beginPath();
  c.ellipse(-0.1, -0.07, 0.07, 0.03, -0.6, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(line, 0.7);
  c.lineWidth = 0.013;
  c.beginPath();
  c.moveTo(0.17, -0.24);
  c.quadraticCurveTo(0.23, 0, 0.17, 0.24);
  c.stroke();
  for (let i = 0; i < 5; i++) oval(c, 0.215 + Math.cos((i - 2) * 0.6) * 0.012, -0.17 + i * 0.085, 0.011, 0.011, '#FFF1C4', line, 0, 0.006);
  for (let i = 0; i < 5; i++) oval(c, -0.27 + i * 0.1, -0.17 - Math.sin((i / 4) * Math.PI) * 0.055 + (i === 4 ? -0.03 : 0), 0.01, 0.01, '#FFF1C4');
  oval(c, 0.31, -0.055, 0.074, 0.074, '#B4712A', line, 0, 0.016);
  eye(c, pal('#E9AE4A', '#fff', '#fff', '#59D0E8'), 0.31, -0.055, 0.056, 'big', blink(t, 0));
  mouth(c, 0.375, 0.045, 0.045, line);
  shape(c, () => { const k = Math.sin(t * 4) * 0.02; c.moveTo(0.2, 0.15); c.lineTo(0.06, 0.34 + k); c.lineTo(0.14, 0.32 + k); c.lineTo(0.26, 0.15); c.closePath(); }, vgrad(c, 0.15, 0.34, '#A84F28', '#E58C5A'), line, 0.015);
  shine(c, 0.2, -0.205, 0.08, 0.012, 0.25);
};

const penguin: Draw = (c, t) => {
  const line = '#141C33';
  const p = pal('#2C3A63', '#fff', '#FFB020', '#59B9E8');
  const f = Math.sin(t * 4);
  for (const s of [-1, 1]) { c.save(); c.translate(-0.33, s * 0.07); c.rotate(s * 0.25 + f * 0.15); oval(c, -0.07, 0, 0.085, 0.036, '#FF9F2E', '#9A5410', 0, 0.015); c.restore(); }
  c.save();
  c.translate(0.06, 0.03);
  c.rotate(-2.35 + f * 0.3);
  oval(c, 0.14, 0, 0.17, 0.052, '#1E2948', line);
  c.restore();
  shape(c, () => { c.moveTo(0.4, -0.02); c.bezierCurveTo(0.38, -0.18, 0.18, -0.19, 0.06, -0.17); c.bezierCurveTo(-0.14, -0.2, -0.3, -0.12, -0.4, 0); c.bezierCurveTo(-0.3, 0.14, -0.14, 0.2, 0.06, 0.17); c.bezierCurveTo(0.2, 0.18, 0.38, 0.14, 0.4, -0.02); c.closePath(); }, vgrad(c, -0.18, 0.18, '#3D4F82', '#2C3A63', '#22304F'), line);
  shape(c, () => { c.moveTo(0.19, 0.03); c.bezierCurveTo(0.05, -0.02, -0.18, 0.0, -0.33, 0.035); c.bezierCurveTo(-0.22, 0.15, -0.08, 0.175, 0.06, 0.155); c.bezierCurveTo(0.14, 0.155, 0.2, 0.12, 0.19, 0.03); c.closePath(); }, vgrad(c, 0, 0.17, '#FFFFFF', '#DCE9FA'));
  oval(c, 0.275, 0.025, 0.085, 0.085, '#FFFFFF');
  oval(c, 0.19, 0.06, 0.04, 0.03, '#FFC23D', undefined, -0.8);
  shape(c, () => { c.moveTo(0.37, -0.02); c.quadraticCurveTo(0.47, -0.01, 0.5, 0.035); c.quadraticCurveTo(0.42, 0.065, 0.36, 0.055); c.closePath(); }, vgrad(c, -0.02, 0.06, '#FFC23D', '#F08A1C'), '#9A5410', 0.014);
  c.save();
  c.translate(0.06, 0.05);
  c.rotate(2.45 - f * 0.3);
  oval(c, 0.13, 0, 0.16, 0.052, vgrad(c, -0.05, 0.05, '#3D4F82', '#22304F'), line);
  c.restore();
  eye(c, p, 0.3, -0.015, 0.047, 'big', blink(t, 1));
  cheeks(c, p, 0.26, 0.07, 0.028);
  shine(c, 0.18, -0.145, 0.08, 0.013, 0.08);
};

// ---- Frozen Bay and Sunken City creatures

const sealPup: Draw = (c, t) => {
  const line = '#6F6A66';
  const p = pal('#F2F2EE', '#FFFFFF', '#D8D8D0', '#2B2B33');
  const f = Math.sin(t * 3);
  // back flippers
  for (const s of [-1, 1]) { c.save(); c.translate(-0.4, s * 0.04); c.rotate(s * (0.35 + f * 0.2)); oval(c, -0.08, 0, 0.1, 0.045, '#E4E2DA', line, 0, 0.016); c.restore(); }
  shape(c, () => { c.moveTo(0.44, 0); c.bezierCurveTo(0.44, -0.17, 0.26, -0.2, 0.1, -0.18); c.bezierCurveTo(-0.12, -0.17, -0.34, -0.1, -0.44, 0); c.bezierCurveTo(-0.34, 0.1, -0.12, 0.18, 0.1, 0.18); c.bezierCurveTo(0.28, 0.18, 0.44, 0.15, 0.44, 0); c.closePath(); }, vgrad(c, -0.2, 0.2, '#FFFFFF', '#F2F2EE', '#E2E0D8'), line);
  // soft fluffy fur
  c.strokeStyle = 'rgba(200,200,190,.5)'; c.lineWidth = 0.01;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-0.24 + i * 0.07, -0.05 + (i % 2) * 0.06, 0.03, 0.3, 2.2); c.stroke(); }
  // front flipper
  c.save(); c.translate(0.12, 0.12); c.rotate(0.6 + f * 0.25); oval(c, 0.06, 0, 0.1, 0.04, '#E4E2DA', line, 0, 0.016); c.restore();
  // face
  eye(c, p, 0.3, -0.04, 0.06, 'big', blink(t, 0.5));
  oval(c, 0.41, 0.01, 0.03, 0.022, '#2B2B33');
  for (const s of [-1, 1]) { c.strokeStyle = 'rgba(80,80,90,.5)'; c.lineWidth = 0.008; c.beginPath(); c.moveTo(0.38, 0.04); c.lineTo(0.47, 0.03 + s * 0.035); c.stroke(); }
  mouth(c, 0.39, 0.05, 0.022, '#6F6A66');
  cheeks(c, p, 0.3, 0.06, 0.03);
  shine(c, 0.0, -0.13, 0.14, 0.02, -0.03);
};

const walrus: Draw = (c, t) => {
  const line = '#5E3E2C';
  const p = pal('#B98A6E', '#E3C3A8', '#9C6F55', '#FFF6E6');
  const f = Math.sin(t * 2.2);
  for (const s of [-1, 1]) { c.save(); c.translate(-0.42, s * 0.05); c.rotate(s * (0.4 + f * 0.15)); oval(c, -0.08, 0, 0.11, 0.05, '#9C6F55', line, 0, 0.016); c.restore(); }
  shape(c, () => { c.moveTo(0.42, -0.02); c.bezierCurveTo(0.42, -0.22, 0.2, -0.26, 0.02, -0.23); c.bezierCurveTo(-0.22, -0.2, -0.4, -0.12, -0.46, 0); c.bezierCurveTo(-0.4, 0.14, -0.2, 0.22, 0.04, 0.22); c.bezierCurveTo(0.24, 0.22, 0.42, 0.16, 0.42, -0.02); c.closePath(); }, vgrad(c, -0.25, 0.22, '#C99A7E', '#B98A6E', '#A57A5E'), line);
  // wrinkles
  c.strokeStyle = 'rgba(94,62,44,.35)'; c.lineWidth = 0.012;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0.0 - i * 0.1, 0.0, 0.14, -0.9, 0.9); c.stroke(); }
  c.save(); c.translate(0.08, 0.13); c.rotate(0.7 + f * 0.2); oval(c, 0.07, 0, 0.11, 0.045, '#9C6F55', line, 0, 0.016); c.restore();
  // tusks
  for (const dx of [0, 0.06]) shape(c, () => { c.moveTo(0.33 + dx, 0.07); c.quadraticCurveTo(0.35 + dx, 0.2, 0.31 + dx, 0.3); c.quadraticCurveTo(0.37 + dx, 0.2, 0.37 + dx, 0.07); c.closePath(); }, '#FFF6E6', line, 0.012);
  // muzzle and whiskers
  oval(c, 0.33, 0.05, 0.07, 0.055, '#E3C3A8', line, 0, 0.014);
  oval(c, 0.4, 0.05, 0.065, 0.05, '#E3C3A8', line, 0, 0.014);
  c.fillStyle = 'rgba(94,62,44,.6)';
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(0.31 + (i % 3) * 0.04 + (i > 2 ? 0.035 : 0), 0.04 + (i > 2 ? 0.025 : 0), 0.007, 0, TAU); c.fill(); }
  oval(c, 0.405, -0.01, 0.024, 0.016, '#3A2418');
  eye(c, p, 0.27, -0.07, 0.042, 'cute', blink(t, 1.3));
  shine(c, -0.05, -0.18, 0.16, 0.022, -0.04);
};

const seaAngel: Draw = (c, t) => {
  // An upright little sea angel: see-through body, orange-pink heart, two flapping wings.
  c.save();
  c.rotate(-Math.PI / 2);
  const flap = Math.sin(t * 5);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(0.16, s * 0.07);
    c.rotate(s * (0.5 + flap * 0.45));
    shape(c, () => { c.moveTo(0, 0); c.bezierCurveTo(0.05, s * 0.12, 0.02, s * 0.3, -0.08, s * 0.32); c.bezierCurveTo(-0.14, s * 0.2, -0.06, s * 0.06, 0, 0); c.closePath(); }, 'rgba(220,240,255,.75)', '#7FA6C9', 0.014);
    c.restore();
  }
  shape(c, () => { c.moveTo(0.3, 0); c.bezierCurveTo(0.3, -0.1, 0.18, -0.12, 0.08, -0.08); c.bezierCurveTo(-0.1, -0.05, -0.28, -0.02, -0.36, 0); c.bezierCurveTo(-0.28, 0.02, -0.1, 0.05, 0.08, 0.08); c.bezierCurveTo(0.18, 0.12, 0.3, 0.1, 0.3, 0); c.closePath(); }, 'rgba(232,247,255,.82)', '#7FA6C9', 0.016);
  // the glowing heart inside
  oval(c, 0.0, 0, 0.1, 0.045, vgrad(c, -0.05, 0.05, '#FFB3C7', '#FF6F8E'), '#C9405E', 0, 0.012);
  oval(c, 0.22, 0, 0.05, 0.04, '#FFB3C7');
  c.restore();
  // face on the head, upright
  const p = pal('#E9F7FF', '#FFFFFF', '#FFB3C7', '#FF6F8E');
  for (const s of [-1, 1]) eye(c, p, s * 0.045, -0.2, 0.026, 'cute', blink(t, 2));
  mouth(c, 0, -0.165, 0.016, '#C9405E');
  cheeks(c, p, 0, -0.17, 0.02);
};

const teapotCrab: Draw = (c, t) => {
  const line = '#5E2A1E';
  const p = pal('#FF7A5C', '#FFD3C2', '#E0533F', '#FFFFFF');
  const k = Math.sin(t * 3);
  // legs
  c.strokeStyle = '#E0533F'; c.lineWidth = 0.035; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = Math.sin(t * 6 + i * 2) * 0.04; c.beginPath(); c.moveTo(0.12 + i * 0.05, 0.12); c.lineTo(0.2 + i * 0.07, 0.24 + a); c.lineTo(0.26 + i * 0.07, 0.3 + a); c.stroke(); }
  // the teapot
  c.save();
  c.translate(-0.08, 0);
  shape(c, () => { c.moveTo(-0.3, -0.02); c.quadraticCurveTo(-0.42, -0.12, -0.5, -0.18); c.quadraticCurveTo(-0.44, -0.02, -0.3, 0.1); c.closePath(); }, '#FFFFFF', '#3F6AB8', 0.016);
  shape(c, () => { c.ellipse(0, 0.04, 0.32, 0.24, 0, 0, TAU); }, vgrad(c, -0.2, 0.28, '#FFFFFF', '#E8EEF8'), '#3F6AB8', 0.02);
  c.strokeStyle = '#3F6AB8'; c.lineWidth = 0.016;
  c.beginPath(); c.ellipse(0, 0.04, 0.32, 0.08, 0, 0.2, Math.PI - 0.2); c.stroke();
  for (const [x, y] of [[-0.14, -0.06], [0.08, -0.1], [-0.02, 0.14], [0.16, 0.1]]) { oval(c, x, y, 0.035, 0.035, '#7FA6E8'); oval(c, x, y, 0.014, 0.014, '#FFFFFF'); }
  oval(c, 0, -0.2, 0.15, 0.04, '#E8EEF8', '#3F6AB8', 0, 0.016);
  oval(c, 0, -0.25, 0.04, 0.035, '#7FA6E8', '#3F6AB8', 0, 0.014);
  shine(c, -0.12, -0.12, 0.08, 0.025, -0.5);
  c.restore();
  // crab peeking out of the spout side
  oval(c, 0.26, 0.04, 0.14, 0.12, vgrad(c, -0.08, 0.16, '#FF9A7A', '#E0533F'), line);
  c.save(); c.translate(0.36, 0.12); c.rotate(-0.4 + k * 0.15);
  shape(c, () => { c.ellipse(0.05, 0, 0.075, 0.05, 0, 0, TAU); }, '#FF7A5C', line, 0.016);
  c.strokeStyle = line; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.06, 0); c.lineTo(0.12, 0); c.stroke();
  c.restore();
  for (const dx of [0, 0.07]) { c.strokeStyle = line; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0.25 + dx, -0.06); c.lineTo(0.25 + dx, -0.14); c.stroke(); eye(c, p, 0.25 + dx, -0.16, 0.032, 'cute', blink(t, 0.7)); }
  mouth(c, 0.3, 0.05, 0.022, line);
  cheeks(c, p, 0.3, 0.08, 0.02);
};

const knightFish: Draw = (c, t) => {
  const p = pal('#3FA2C8', '#E2F2F7', '#E0533F', '#C9D3DD');
  const w = Math.sin(t * 6) * 0.08;
  // tail
  c.save(); c.translate(-0.3, 0); c.rotate(w);
  shape(c, () => { c.moveTo(0, 0); c.lineTo(-0.2, -0.16); c.quadraticCurveTo(-0.14, 0, -0.2, 0.16); c.closePath(); }, vgrad(c, -0.16, 0.16, '#7FC6E0', '#2F86A8'), p.line);
  c.restore();
  // body
  shape(c, () => { c.moveTo(0.36, 0); c.bezierCurveTo(0.3, -0.2, -0.1, -0.22, -0.32, 0); c.bezierCurveTo(-0.1, 0.2, 0.3, 0.2, 0.36, 0); c.closePath(); }, vgrad(c, -0.2, 0.2, '#6FC0E0', '#3FA2C8', '#E2F2F7'), p.line);
  // red plume on the helmet
  for (let i = 0; i < 5; i++) oval(c, 0.06 - i * 0.05, -0.27 - Math.sin(i * 0.9) * 0.03 + Math.sin(t * 4 + i) * 0.01, 0.05, 0.035, i % 2 ? '#E0533F' : '#FF7A5C');
  // helmet
  shape(c, () => { c.moveTo(0.4, 0.02); c.lineTo(0.38, -0.12); c.quadraticCurveTo(0.3, -0.24, 0.12, -0.22); c.lineTo(0.06, -0.2); c.lineTo(0.06, 0.12); c.quadraticCurveTo(0.26, 0.16, 0.4, 0.02); c.closePath(); }, vgrad(c, -0.24, 0.14, '#F4F8FA', '#C9D3DD', '#8C99A6'), '#4E5966', 0.018);
  // visor with eye slit
  shape(c, () => { c.rect(0.18, -0.08, 0.2, 0.05); }, '#2B2F3A');
  eye(c, p, 0.27, -0.055, 0.03, 'glow', blink(t, 1.7));
  c.strokeStyle = '#4E5966'; c.lineWidth = 0.012;
  for (const x of [0.22, 0.27, 0.32]) { c.beginPath(); c.moveTo(x, 0.0); c.lineTo(x, 0.08); c.stroke(); }
  for (const [x, y] of [[0.1, -0.16], [0.1, 0.06]]) oval(c, x, y, 0.012, 0.012, '#FFD15C');
  shine(c, 0.24, -0.17, 0.08, 0.018, -0.2);
  // little shield fin
  shape(c, () => { c.moveTo(-0.04, 0.06); c.lineTo(0.08, 0.06); c.lineTo(0.08, 0.16); c.quadraticCurveTo(0.02, 0.24, -0.04, 0.16); c.closePath(); }, '#E0533F', '#7A2A20', 0.014);
  oval(c, 0.02, 0.12, 0.02, 0.02, '#FFD15C');
};

const bookRay: Draw = (c, t) => {
  // Seen from above, nose to the right: two page-wings flapping like an open book.
  const flap = Math.sin(t * 2.4) * 0.12;
  const cover = '#3F6AB8';
  // tail bookmark ribbon
  c.strokeStyle = '#E0533F'; c.lineWidth = 0.03; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-0.2, 0); c.quadraticCurveTo(-0.38, Math.sin(t * 3) * 0.06, -0.5, 0.02); c.stroke();
  for (const s of [-1, 1]) {
    const tip = s * (0.42 - Math.abs(flap) * 0.3 * (s === 1 ? 1 : 1));
    shape(c, () => { c.moveTo(0.22, 0); c.lineTo(0.12, tip); c.lineTo(-0.22, tip * 0.92); c.lineTo(-0.22, 0); c.closePath(); }, cover, '#1F3A6F', 0.02);
    shape(c, () => { c.moveTo(0.19, 0); c.lineTo(0.1, tip * 0.92); c.lineTo(-0.19, tip * 0.85); c.lineTo(-0.19, 0); c.closePath(); }, vgrad(c, -0.4, 0.4, '#FFFBF0', '#F2E8D0'), '#C9B89C', 0.012);
    c.strokeStyle = 'rgba(140,122,96,.55)'; c.lineWidth = 0.01;
    for (let i = 1; i < 5; i++) { const y = tip * (0.15 + i * 0.16); c.beginPath(); c.moveTo(-0.14, y); c.lineTo(0.06 - i * 0.012, y); c.stroke(); }
  }
  // spine / head
  shape(c, () => { c.moveTo(0.34, 0); c.quadraticCurveTo(0.28, -0.07, 0.16, -0.05); c.lineTo(-0.22, -0.03); c.lineTo(-0.22, 0.03); c.lineTo(0.16, 0.05); c.quadraticCurveTo(0.28, 0.07, 0.34, 0); c.closePath(); }, vgrad(c, -0.06, 0.06, '#5C86D0', cover), '#1F3A6F', 0.016);
  for (const x of [-0.1, 0.02]) oval(c, x, 0, 0.012, 0.03, '#FFD15C');
  const p = pal('#3F6AB8', '#FFFBF0', '#E0533F', '#FFD15C');
  for (const s of [-1, 1]) eye(c, p, 0.25, s * 0.035, 0.024, 'cute', blink(t, 0.4));
};

const SEA_LIFE: Record<string, Draw> = {
  hammerhead,
  // A nautilus swims backwards, shell first.
  nautilus: (c, t) => {
    c.scale(-1, 1);
    nautilus(c, t);
  },
  cuttlefish,
  'yeti-crab': yetiCrab,
  narwhal,
  clockwork,
  penguin,
  'seal-pup': sealPup,
  walrus,
  'sea-angel': seaAngel,
  'teapot-crab': teapotCrab,
  'knight-fish': knightFish,
  'book-ray': bookRay,
};

export function drawSeaLife(ctx: Ctx, variant: string, t: number): void {
  SEA_LIFE[variant]?.(ctx, t);
}
