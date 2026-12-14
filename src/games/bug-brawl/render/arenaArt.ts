/**
 * Arena scenery, all drawn in code: the backdrop and the floor (painted once per battle into
 * pictures by the Renderer, so detail here is cheap), the props, and the grass in front.
 */
import type { ArenaDef } from '../data/arenas';
import type { PropState } from '../engine/battle';
import { alpha, hsl, mix, shade } from './color';
import { TAU, dot, ell, lum, type Ctx } from './artKit';

const rand = (seed: number) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const lg = (c: Ctx, x0: number, y0: number, x1: number, y1: number, ...cols: string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };
function glow(c: Ctx, x: number, y: number, r: number, col: string, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(0.35, alpha(col, a * 0.42)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function poly(c: Ctx, col: string | CanvasGradient, pts: number[]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
function hill(c: Ctx, w: number, H: number, y: number, amp: number, ph: number, a: string, b: string, waves = 2.3) {
  c.fillStyle = lg(c, 0, y - amp, 0, H, a, b); c.beginPath(); c.moveTo(0, H + 9);
  for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, y + Math.sin((x / w) * TAU * waves * 0.5 + ph) * amp + Math.sin((x / w) * TAU * waves * 1.3 + ph * 2.1) * amp * 0.35);
  c.lineTo(w + 12, H + 9); c.closePath(); c.fill();
}
function blades(c: Ctx, r: () => number, w: number, H: number, h: number, col: string, step: number, wid: number) {
  for (let x = -step; x < w + step; x += step * (0.6 + r() * 0.8)) {
    const bh = h * (0.55 + r() * 0.65), bw = wid * (0.7 + r() * 0.6), lean = (r() - 0.5) * wid * 2.4, k = shade(col, (r() - 0.5) * 0.16);
    c.fillStyle = lg(c, 0, H - bh, 0, H, shade(k, 0.3), k, shade(k, -0.24));
    c.beginPath(); c.moveTo(x - bw / 2, H + 7); c.quadraticCurveTo(x - bw * 0.35 + lean * 0.3, H - bh * 0.6, x + lean, H - bh); c.quadraticCurveTo(x + bw * 0.4 + lean * 0.5, H - bh * 0.5, x + bw / 2, H + 7); c.fill();
    if (bw > 14) { c.strokeStyle = alpha(shade(k, 0.5), 0.35); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + lean * 0.4, H - bh * 0.55, x + lean, H - bh + 3); c.stroke(); }
  }
}
function leaf(c: Ctx, x: number, y: number, len: number, ang: number, col: string, fat = 0.42, notch = false) {
  c.save(); c.translate(x, y); c.rotate(ang);
  const path = () => {
    c.beginPath(); c.moveTo(0, 0);
    if (notch) { for (const s of [-1, 1]) { const at = (t: number, k: number): [number, number] => [len * t, s * len * fat * k * Math.sin(Math.PI * Math.pow(t, 0.75))]; const n = 6; for (let j = 1; j <= n; j++) { const i = s < 0 ? j : n - j + 1, t0 = (i - 0.5) / n, t1 = i / n; if (s < 0) { c.lineTo(...at(t0, 1)); c.lineTo(...at(Math.min(1, t1 - 0.02), i === n ? 0 : 0.95)); if (i < n) c.lineTo(...at(t1, 0.45)); } else { if (i < n) { c.lineTo(...at(t1, 0.45)); c.lineTo(...at(t1 - 0.02, 0.95)); } c.lineTo(...at(t0, 1)); } } } }
    else { c.bezierCurveTo(len * 0.25, -len * fat, len * 0.7, -len * fat * 0.8, len, 0); c.bezierCurveTo(len * 0.7, len * fat * 0.8, len * 0.25, len * fat, 0, 0); }
    c.closePath();
  };
  path(); c.fillStyle = lg(c, 0, -len * fat * 0.7, 0, len * fat * 0.7, shade(col, 0.2), col, shade(col, -0.22)); c.fill();
  c.save(); path(); c.clip(); c.strokeStyle = alpha(shade(col, 0.45), 0.55); c.lineWidth = Math.max(1, len * 0.016); c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0);
  for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { c.moveTo(len * i * 0.13, 0); c.lineTo(len * (i * 0.13 + 0.13), s * len * fat * 0.8); } c.stroke(); c.restore(); c.restore();
}
function cloud(c: Ctx, x: number, y: number, s: number, a = 1) {
  for (const [col, dy] of [['#BFDDF2', 5], ['#FFFFFF', 0]] as const) for (const [dx, d, r] of [[-38, 4, 18], [-16, -7, 25], [12, -11, 28], [37, 1, 20], [0, 6, 30]]) dot(c, alpha(col, a), x + dx * s, y + (d + dy) * s, r * s * 1.1, r * s * 0.72);
}
function stem(c: Ctx, x: number, H: number, top: number, w: number, col: string, bend = 8) {
  c.lineCap = 'round'; c.strokeStyle = lg(c, x - w, 0, x + w, 0, shade(col, 0.2), shade(col, -0.2)); c.lineWidth = w; c.beginPath(); c.moveTo(x, H + 6); c.quadraticCurveTo(x + bend, (top + H) / 2, x, top); c.stroke();
}
function daisy(c: Ctx, x: number, y: number, r: number, col: string, mid = '#FFC530', n = 13) {
  for (const k of [0, 1]) for (let i = 0; i < n; i++) { const a = ((i + k * 0.5) / n) * TAU; dot(c, k ? col : shade(col, -0.14), x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * 0.42, r * 0.15, Math.atan2(Math.sin(a) * 0.8, Math.cos(a))); }
  dot(c, shade(mid, -0.22), x, y + r * 0.04, r * 0.31, r * 0.26); dot(c, mid, x, y - r * 0.02, r * 0.29, r * 0.22); dot(c, shade(mid, 0.4), x - r * 0.08, y - r * 0.09, r * 0.12, r * 0.07);
}
function poppy(c: Ctx, x: number, y: number, r: number, col: string) {
  for (const [dx, dy, k] of [[0, -0.35, -0.16], [-0.42, 0, 0.04], [0.42, 0, -0.04], [0, 0.2, 0.14]]) dot(c, shade(col, k), x + dx * r, y + dy * r, r * 0.62, r * 0.5);
  dot(c, '#3A2038', x, y, r * 0.22, r * 0.16); for (let i = 0; i < 9; i++) dot(c, '#FFD84A', x + Math.cos(i * 0.7) * r * 0.3, y + Math.sin(i * 0.7) * r * 0.22, r * 0.045);
}
function shroom(c: Ctx, x: number, H: number, s: number, col: string, spot = '#FFFFFF', lit = false) {
  const y = H - s * 1.25; if (lit) glow(c, x, y, s * 3.2, col, 0.55);
  c.fillStyle = lg(c, x - s * 0.25, 0, x + s * 0.25, 0, lit ? shade(col, 0.75) : '#FFF8E8', lit ? shade(col, 0.3) : '#CDB893'); c.beginPath(); c.moveTo(x - s * 0.16, y); c.quadraticCurveTo(x - s * 0.1, H - s * 0.4, x - s * 0.27, H + 5); c.lineTo(x + s * 0.27, H + 5); c.quadraticCurveTo(x + s * 0.1, H - s * 0.4, x + s * 0.16, y); c.fill();
  ell(c, x, y, s * 0.94, s * 0.2); c.fillStyle = lit ? shade(col, 0.55) : '#E9D6B4'; c.fill(); c.save(); c.clip(); c.strokeStyle = alpha(shade(col, -0.4), 0.35); c.lineWidth = 1.2; c.beginPath(); for (let i = -7; i < 8; i++) { c.moveTo(x, y - s * 0.12); c.lineTo(x + i * s * 0.16, y + s * 0.3); } c.stroke(); c.restore();
  const cap = () => { c.beginPath(); c.moveTo(x - s, y + s * 0.06); c.bezierCurveTo(x - s * 0.95, y - s * 0.95, x + s * 0.95, y - s * 0.95, x + s, y + s * 0.06); c.quadraticCurveTo(x, y - s * 0.16, x - s, y + s * 0.06); c.closePath(); };
  cap(); c.fillStyle = lg(c, x - s * 0.4, y - s * 0.7, x + s * 0.4, y + s * 0.1, shade(col, 0.32), col, shade(col, -0.28)); c.fill();
  c.save(); cap(); c.clip(); for (const [a, b, k] of [[-0.62, -0.22, 0.11], [-0.25, -0.5, 0.16], [0.22, -0.36, 0.13], [0.6, -0.22, 0.1], [0.05, -0.64, 0.08], [-0.1, -0.17, 0.07]]) dot(c, spot, x + a * s, y + b * s, k * s * 1.15, k * s * 0.8); c.restore();
}
function shafts(c: Ctx, w: number, H: number, col: string, n: number, a: number) { for (let i = 0; i < n; i++) { const x = ((i + 0.4) / n) * w; c.fillStyle = lg(c, x, 0, x + 60, H, alpha(col, a), alpha(col, 0)); c.beginPath(); c.moveTo(x - 24, 0); c.lineTo(x + 34, 0); c.lineTo(x + 190, H); c.lineTo(x + 56, H); c.fill(); } }
function bokeh(c: Ctx, r: () => number, w: number, H: number, col: string, n: number, a = 0.2) { for (let i = 0; i < n; i++) dot(c, alpha(col, a * (0.4 + r())), r() * w, r() * H * 0.85, 4 + r() * 13); }
function fence(c: Ctx, w: number, H: number, col: string) {
  const top = H * 0.46; c.fillStyle = shade(col, -0.2); c.fillRect(0, top + H * 0.13, w, H * 0.07); c.fillRect(0, top + H * 0.36, w, H * 0.07);
  for (let x = 4; x < w; x += 42) { c.fillStyle = lg(c, x, 0, x + 30, 0, shade(col, 0.16), col, shade(col, -0.14)); c.beginPath(); c.moveTo(x, H); c.lineTo(x, top); c.lineTo(x + 15, top - H * 0.08); c.lineTo(x + 30, top); c.lineTo(x + 30, H); c.fill(); dot(c, shade(col, -0.35), x + 15, top + H * 0.165, 1.8); }
}
function house(c: Ctx, x: number, H: number, s: number, wall: string, roof: string, win: string) {
  const y = H * 0.66; c.fillStyle = lg(c, x, 0, x + s, 0, wall, shade(wall, -0.12)); c.fillRect(x, y - s * 0.52, s, s); poly(c, roof, [x - s * 0.1, y - s * 0.5, x + s * 0.5, y - s * 0.98, x + s * 1.1, y - s * 0.5]); poly(c, shade(roof, -0.2), [x + s * 0.5, y - s * 0.98, x + s * 1.1, y - s * 0.5, x + s * 0.5, y - s * 0.5]);
  c.fillStyle = shade(roof, -0.25); c.fillRect(x + s * 0.76, y - s * 1.02, s * 0.13, s * 0.3);
  for (const k of [0.16, 0.58]) { c.fillStyle = '#FFFFFF'; c.fillRect(x + s * k - 2, y - s * 0.4 - 2, s * 0.24 + 4, s * 0.25 + 4); c.fillStyle = win; c.fillRect(x + s * k, y - s * 0.4, s * 0.24, s * 0.25); c.fillStyle = '#FFFFFF'; c.fillRect(x + s * (k + 0.11), y - s * 0.4, s * 0.02, s * 0.25); }
}
function tree(c: Ctx, x: number, H: number, s: number, col: string) { c.fillStyle = mix(col, '#6A4A3A', 0.7); c.fillRect(x - s * 0.07, H - s * 0.7, s * 0.14, s); for (const [a, b, r, k] of [[0, -0.95, 0.42, -0.12], [-0.3, -0.78, 0.33, -0.04], [0.3, -0.8, 0.34, -0.14], [-0.08, -1.08, 0.33, 0.1], [0.12, -0.8, 0.28, 0]]) dot(c, shade(col, k), x + a * s, H + b * s, r * s, r * s * 0.9); }

export function paintBackdrop(c: Ctx, a: ArenaDef, w: number, h: number, H: number) {
  const r = rand(a.id.length * 977 + 41);
  c.fillStyle = lg(c, 0, 0, 0, H, a.sky[0], a.sky[1], a.sky[2]); c.fillRect(0, 0, w, h);
  const every = (step: number, f: (x: number, i: number) => void) => { for (let x = step * 0.4, i = 0; x < w; x += step, i++) f(x + (r() - 0.5) * step * 0.35, i); };
  switch (a.id) {
    case 'garden': case 'moon': {
      const night = a.id === 'moon';
      if (night) {
        for (let i = 0; i < 90; i++) dot(c, `rgba(235,235,255,${0.3 + r() * 0.6})`, r() * w, r() * H * 0.6, 0.6 + r() * 1.1);
        for (const x of [w * 0.55]) { glow(c, x, H * 0.34, H * 0.95, '#CFE0FF', 0.6); dot(c, '#FFF9E0', x, H * 0.34, H * 0.2); for (const [A, B, k] of [[-0.06, -0.05, 0.045], [0.07, 0.03, 0.06], [-0.03, 0.09, 0.032]]) dot(c, '#E9DFC0', x + A * H, H * (0.34 + B), k * H); }
        for (let i = 0; i < 3; i++) for (const [dx, k] of [[0, 1], [40, 0.8], [-44, 0.7]]) dot(c, 'rgba(120,130,200,0.28)', w * (0.15 + i * 0.33) + dx, H * (0.2 + i * 0.09), 52 * k, 8 * k);
      } else { glow(c, w * 0.72, H * 0.24, H * 0.9, '#FFF3B0', 0.95); dot(c, '#FFFBE0', w * 0.72, H * 0.24, H * 0.1); every(w / 4, (x, i) => cloud(c, x, H * (0.17 + (i % 2) * 0.12), 0.9 + (i % 3) * 0.2)); }
      const T = night ? '#27406A' : '#86C98A';
      every(170, (x, i) => tree(c, x, H, H * (0.55 + (i % 3) * 0.12), shade(T, (i % 2) * 0.08)));
      for (const k of [0.2, 0.83]) house(c, w * k, H, H * 0.55, night ? '#4A4E86' : '#FFF0D2', night ? '#33305E' : '#E5735A', night ? '#FFD86A' : '#9AD8F5');
      if (night) for (const k of [0.2, 0.83]) glow(c, w * k + H * 0.27, H * 0.52, H * 0.4, '#FFC85A', 0.35);
      fence(c, w, H, night ? '#5A5E9A' : '#E8C49A');
      blades(c, r, w, H, H * 0.5, night ? '#2E5A6A' : '#7CC75A', 22, 20);
      every(150, (x, i) => { if (night && Math.abs(x - w * 0.55) < H * 0.3) return; const top = H * (0.3 + r() * 0.24); stem(c, x, H, top, 6, night ? '#3A7A6A' : '#4FA03A'); leaf(c, x, top + H * 0.35, 36, -0.5, night ? '#3A7A6A' : '#5FB548'); leaf(c, x, top + H * 0.42, 32, Math.PI + 0.5, night ? '#346E62' : '#54A83E'); if (night) glow(c, x, top, 74, '#E6D8FF', 0.42); daisy(c, x, top, 31 + r() * 14, night ? '#F2ECFF' : i % 3 === 1 ? '#FFD0E2' : '#FFFFFF', night ? '#FFE9A0' : '#FFC530'); });
      every(w / 2.2, (x, i) => { // a flowerpot and a watering can, giant-sized to a bug
        x += 60; const s = H * 0.42, tc = night ? '#7A4A6A' : '#D9774A';
        if (i % 2 === 0) { leaf(c, x, H - s * 0.8, s * 0.7, -2.2, night ? '#3A7A6A' : '#4FA83A'); leaf(c, x, H - s * 0.8, s * 0.7, -0.9, night ? '#3A7A6A' : '#4FA83A'); leaf(c, x, H - s * 0.8, s * 0.78, -1.55, night ? '#45897A' : '#63BC4C'); c.fillStyle = lg(c, x - s * 0.5, 0, x + s * 0.5, 0, shade(tc, 0.18), tc, shade(tc, -0.28)); c.beginPath(); c.moveTo(x - s * 0.46, H - s * 0.72); c.lineTo(x - s * 0.33, H + 6); c.lineTo(x + s * 0.33, H + 6); c.lineTo(x + s * 0.46, H - s * 0.72); c.fill(); c.fillRect(x - s * 0.53, H - s * 0.88, s * 1.06, s * 0.2); c.fillStyle = 'rgba(40,10,40,0.2)'; c.fillRect(x - s * 0.46, H - s * 0.68, s * 0.92, s * 0.05); }
        else { const b = night ? '#4A7AB0' : '#4AA8D8'; c.strokeStyle = shade(b, -0.22); c.lineWidth = s * 0.09; c.lineCap = 'round'; c.beginPath(); c.arc(x + s * 0.34, H - s * 0.5, s * 0.3, -1.6, 1.5); c.stroke(); poly(c, shade(b, -0.12), [x - s * 0.3, H - s * 0.18, x - s * 0.92, H - s * 0.8, x - s * 0.8, H - s * 0.88, x - s * 0.3, H - s * 0.42]); dot(c, shade(b, 0.15), x - s * 0.88, H - s * 0.86, s * 0.17, s * 0.07, 0.75); c.fillStyle = lg(c, x - s * 0.4, 0, x + s * 0.4, 0, shade(b, 0.28), b, shade(b, -0.25)); c.beginPath(); c.roundRect(x - s * 0.38, H - s * 0.78, s * 0.76, s * 0.86, 8); c.fill(); dot(c, shade(b, -0.3), x, H - s * 0.77, s * 0.37, s * 0.07); }
      });
      blades(c, r, w, H, H * 0.28, night ? '#24506A' : '#58B03E', 15, 15);
      if (night) bokeh(c, r, w, H, '#E8FF8A', 14, 0.3);
      break;
    }
    case 'beanstalk': {
      const night = lum(a.sky[0]) < 0.2;
      if (night) { for (let i = 0; i < 130; i++) dot(c, `rgba(235,240,255,${0.3 + r() * 0.65})`, r() * w, r() * H, 0.6 + r() * 1.4); glow(c, w * 0.7, H * 0.28, H * 0.7, '#DCE4FF', 0.5); dot(c, '#FFF9E0', w * 0.7, H * 0.28, H * 0.12); dot(c, mix(a.sky[0], a.sky[1], 0.3), w * 0.7 + H * 0.06, H * 0.25, H * 0.1); }
      else { glow(c, w * 0.72, H * 0.24, H * 0.9, '#FFF3B0', 0.9); dot(c, '#FFFBE0', w * 0.72, H * 0.24, H * 0.1); }
      for (let i = 0; i < 9; i++) cloud(c, r() * w, H * (0.1 + r() * 0.85), 0.6 + r() * 0.9, night ? 0.22 : 0.9);
      c.lineCap = 'round';
      for (const [k, s] of [[0.2, 0.6], [0.86, 0.5], [0.5, 1]]) { // far stalks, then the one you are climbing
        const x = w * k, g = s === 1 ? a.plants[0] : mix(a.plants[0], a.sky[1], 0.55);
        for (const [W, col] of [[46, shade(g, -0.2)], [38, g], [9, shade(g, 0.28)]] as const) { c.strokeStyle = col; c.lineWidth = W * s; c.beginPath(); for (let y = -20; y <= H + 20; y += 10) c.lineTo(x + Math.sin(y / (46 * s)) * 12 * s - (W === 9 ? 8 * s : 0), y); c.stroke(); }
        for (let i = 0; i < 4; i++) { const y = H * (0.12 + i * 0.25), d = i % 2 ? 1 : -1; leaf(c, x + d * 14 * s, y, 92 * s, d > 0 ? -0.35 : Math.PI + 0.35, shade(g, 0.1), 0.36); c.strokeStyle = shade(g, 0.15); c.lineWidth = 3 * s; c.beginPath(); c.arc(x - d * 34 * s, y + 24 * s, 11 * s, 0, 5); c.stroke(); }
      }
      break;
    }
    case 'forest': {
      for (let d = 0; d < 3; d++) every([76, 130, 330][d], (x) => {
        const tw = [22, 46, 118][d] * (0.8 + r() * 0.5), col = [mix('#5A8A5A', a.sky[2], 0.45), '#4F6238', '#6B4630'][d];
        c.fillStyle = lg(c, x - tw / 2, 0, x + tw / 2, 0, shade(col, 0.16), col, shade(col, -0.34)); c.beginPath(); c.moveTo(x - tw * 0.42, 0); c.quadraticCurveTo(x - tw * 0.4, H * 0.72, x - tw * 0.78, H + 6); c.lineTo(x + tw * 0.78, H + 6); c.quadraticCurveTo(x + tw * 0.4, H * 0.72, x + tw * 0.42, 0); c.fill();
        if (d === 2) { c.strokeStyle = alpha(shade(col, -0.45), 0.7); c.lineWidth = 3; for (let k = -2; k < 3; k++) { c.beginPath(); c.moveTo(x + k * tw * 0.17, 0); c.bezierCurveTo(x + k * tw * 0.2 + 7, H * 0.35, x + k * tw * 0.12 - 6, H * 0.6, x + k * tw * 0.26, H); c.stroke(); } dot(c, shade(col, -0.45), x + tw * 0.05, H * 0.36, tw * 0.13, tw * 0.17); dot(c, '#2A1A16', x + tw * 0.06, H * 0.37, tw * 0.09, tw * 0.13); for (const k of [-0.1, 0.1]) dot(c, '#FFE9A0', x + tw * (0.06 + k * 0.4), H * 0.36, 2.6); for (let k = 0; k < 3; k++) { dot(c, '#E8B070', x - tw * 0.42, H * (0.5 + k * 0.13), tw * 0.2, 6); dot(c, '#FFE0B0', x - tw * 0.42, H * (0.5 + k * 0.13) - 2, tw * 0.18, 3); } for (let k = 0; k < 7; k++) dot(c, k % 2 ? '#7FB548' : '#6AA03A', x - tw * 0.7 + k * tw * 0.22, H - 3 - (k % 3) * 4, 15, 8); }
        if (d === 0) c.globalAlpha = 1;
      });
      shafts(c, w, H, '#FFF2B8', 5, 0.42);
      every(96, (x) => { for (let k = 0; k < 7; k++) leaf(c, x, H + 8, H * (0.28 + r() * 0.14), -Math.PI / 2 + (k - 3) * 0.4, k % 2 ? '#4C8A3A' : '#3C7632', 0.14); });
      every(205, (x, i) => { shroom(c, x, H, H * (0.17 + r() * 0.09), i % 3 === 1 ? '#E8923A' : '#DE3B2E'); shroom(c, x + 42, H, H * 0.09, i % 3 === 1 ? '#E8923A' : '#DE3B2E'); });
      for (let i = 0; i < w / 18; i++) dot(c, hsl(18 + r() * 28, 65, 38 + r() * 16), r() * w, H - r() * 7, 10, 4, (r() - 0.5) * 1.2);
      bokeh(c, r, w, H, '#FFF0A0', 22, 0.28); break;
    }
    case 'meadow': {
      glow(c, w * 0.28, H * 0.22, H, '#FFF6C0', 0.95); dot(c, '#FFFDE8', w * 0.28, H * 0.22, H * 0.11); every(w / 4, (x, i) => cloud(c, x + 90, H * (0.14 + (i % 2) * 0.14), 0.75 + (i % 2) * 0.3));
      hill(c, w, H, H * 0.6, 20, 1, '#B4DFB8', '#A2D89A'); { const x = w * 0.6, y = H * 0.55; poly(c, '#FFF4E0', [x - 13, y + 22, x - 8, y - 32, x + 8, y - 32, x + 13, y + 22]); poly(c, '#E5735A', [x - 11, y - 31, x, y - 46, x + 11, y - 31]); for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y - 30); c.rotate(0.4 + i * Math.PI / 2); c.fillStyle = '#FFFFFF'; c.fillRect(3, -4, 33, 9); c.fillStyle = '#B98A5E'; c.fillRect(0, -1, 37, 2.5); c.restore(); } }
      hill(c, w, H, H * 0.69, 16, 3.2, '#9BD47A', '#86C860', 3); for (let i = 0; i < w / 7; i++) dot(c, ['#FF8FB8', '#FFE05A', '#FFFFFF', '#B98AFF'][i % 4], r() * w, H * (0.69 + r() * 0.26), 2.6, 1.8);
      blades(c, r, w, H, H * 0.42, '#86CB5C', 24, 17);
      every(74, (x, i) => {
        const top = H * (0.2 + r() * 0.32), s = 22 + r() * 10; stem(c, x, H, top, 5, '#4E9E3C', (i % 2 ? 1 : -1) * 12); if (i % 2) leaf(c, x, top + H * 0.36, 34, -0.6, '#62B84A', 0.2);
        if (i % 5 === 0) poppy(c, x, top, s, '#F2483A'); else if (i % 5 === 1) daisy(c, x, top, s * 1.15, '#FFFFFF'); else if (i % 5 === 2) for (let k = 0; k < 8; k++) { const y = top + k * 9 - 8, b = 5 + k * 1.2; dot(c, k % 2 ? '#B07AF2' : '#9A62E4', x + (k % 2 ? 5 : -5), y, b, b * 0.8); dot(c, '#F0DEFF', x + (k % 2 ? 7 : -7), y + 2, b * 0.4, b * 0.3); } else if (i % 5 === 3) daisy(c, x, top, s * 1.2, '#FF8ABF', '#FFE070', 10); else { for (let k = 0; k < 26; k++) { const t = k * 2.4, q = s * 0.95 * Math.sqrt((k + 1) / 26); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, top); c.lineTo(x + Math.cos(t) * q, top + Math.sin(t) * q); c.stroke(); dot(c, 'rgba(255,255,255,0.95)', x + Math.cos(t) * q, top + Math.sin(t) * q, 1.9); } dot(c, '#B99A6A', x, top, 4); }
      });
      blades(c, r, w, H, H * 0.25, '#66B845', 14, 14); bokeh(c, r, w, H, '#FFF6B0', 24, 0.3); break;
    }
    case 'jungle': {
      glow(c, w * 0.5, H * 0.35, H * 1.2, '#F4FFB8', 0.6);
      { const x = w * 0.5; hill(c, w, H, H * 0.42, 26, 2, '#5FB58A', '#57A878', 2); c.fillStyle = lg(c, 0, H * 0.2, 0, H, '#EAFFFF', '#A8E8F2'); c.beginPath(); c.moveTo(x - 22, H * 0.36); c.lineTo(x + 24, H * 0.36); c.quadraticCurveTo(x + 30, H * 0.8, x + 42, H); c.lineTo(x - 42, H); c.quadraticCurveTo(x - 28, H * 0.8, x - 22, H * 0.36); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 8, H * 0.38); c.quadraticCurveTo(x + i * 9, H * 0.8, x + i * 15, H); c.stroke(); } glow(c, x, H, 100, '#FFFFFF', 0.8); }
      every(120, (x) => { if (Math.abs(x - w * 0.5) > 70) for (let k = 0; k < 5; k++) leaf(c, x, H + 12, H * (0.6 + r() * 0.3), -Math.PI / 2 + (k - 2) * 0.42, mix('#2E9A5A', a.sky[1], 0.35), 0.16); });
      shafts(c, w, H, '#F4FFC0', 4, 0.3);
      every(150, (x, i) => { if (Math.abs(x - w * 0.5) > 80) for (let k = 0; k < 3; k++) leaf(c, x, H + 16, H * (0.55 + r() * 0.2), -Math.PI / 2 + (k - 1) * 0.75, i % 2 ? '#23904A' : '#1E7F4E', 0.42, true); });
      c.lineCap = 'round'; every(88, (x, i) => { const len = H * (0.22 + r() * 0.4); c.strokeStyle = '#2C6E34'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 18, len * 0.35, x - 16, len * 0.65, x + 5, len); c.stroke(); for (let k = 1; k < 7; k++) leaf(c, x + (k % 2 ? 3 : -2), (len * k) / 7, 17, k % 2 ? 0.5 : 2.6, '#52B84A', 0.34); if (i % 3 === 0) daisy(c, x + 5, len, 13, '#FFB23A', '#FF5A6A', 6); });
      every(230, (x, i) => { if (Math.abs(x - w * 0.5) < 90) return; const y = H * 0.74, col = i % 2 ? '#FF4E86' : '#FF8A3A'; for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU - 1.5; leaf(c, x, y, 36, t, shade(col, k % 2 ? 0.08 : -0.05), 0.5); } c.strokeStyle = '#FFE05A'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y - 13, x + 23, y - 17); c.stroke(); dot(c, '#FFF3A0', x + 23, y - 17, 4); });
      every(52, (x) => leaf(c, x, H + 8, 46, -Math.PI / 2 + (r() - 0.5) * 1.3, '#2F9C42', 0.3)); break;
    }
    case 'hollow': {
      glow(c, w * 0.55, 0, H * 1.1, '#9AB8FF', 0.6); poly(c, lg(c, 0, 0, 0, H, 'rgba(190,215,255,0.5)', 'rgba(150,180,255,0)'), [w * 0.52, 0, w * 0.58, 0, w * 0.66, H, w * 0.44, H]);
      for (let i = 0; i < 70; i++) dot(c, `rgba(210,230,255,${0.2 + r() * 0.5})`, r() * w, r() * H * 0.7, 0.6 + r() * 1.2);
      c.lineCap = 'round';
      for (let d = 0; d < 2; d++) every([250, 400][d], (x, i) => { const s = H * [0.8, 1.15][d], lw = H * [0.16, 0.26][d], col = ['#423A62', '#54404E'][d]; for (const [dw, k, dy] of [[0, -0.3, 0], [-0.22, 0, -0.03], [-0.72, 0.18, -0.1]]) { c.strokeStyle = shade(col, k); c.lineWidth = lw * (1 + dw); c.beginPath(); c.moveTo(x - s, H + 30); c.bezierCurveTo(x - s * 0.6, H - s * 0.95 + dy * lw, x + s * 0.5, H - s * (0.95 + (i % 2) * 0.12) + dy * lw, x + s, H + 30); c.stroke(); } });
      every(112, (x, i) => { const hue = ['#6AE6FF', '#C08AFF', '#8AFFB8'][i % 3], s = H * (0.1 + r() * 0.11); shroom(c, x, H, s, hue, '#FFFFFF', true); shroom(c, x + s * 1.3, H, s * 0.55, hue, '#FFFFFF', true); });
      every(260, (x, i) => { const col = i % 2 ? '#8AA8FF' : '#E89AFF'; glow(c, x, H - 24, 90, col, 0.4); for (const [dx, k, t] of [[-15, 0.6, -0.35], [0, 1, 0], [15, 0.7, 0.3]]) { c.save(); c.translate(x + dx, H + 3); c.rotate(t); const q = H * 0.3 * k; poly(c, shade(col, 0.3), [-7, 0, -8, -q * 0.75, 0, -q]); poly(c, shade(col, -0.18), [7, 0, 8, -q * 0.75, 0, -q, 0, 0]); poly(c, col, [-7, 0, -2, -q * 0.7, 0, -q, 2, 0]); c.restore(); } });
      for (let i = 0; i < w / 34; i++) dot(c, i % 2 ? '#37523E' : '#2C4436', r() * w, H, 22, 9); bokeh(c, r, w, H, '#B8F4FF', 18, 0.16); break;
    }
    case 'pond': {
      glow(c, w * 0.66, H * 0.2, H, '#FFF3C0', 0.9); every(w / 3, (x, i) => cloud(c, x, H * (0.14 + (i % 2) * 0.1), 0.9)); hill(c, w, H, H * 0.47, 12, 1, '#9AD2B4', '#86C6A4', 3); every(104, (x, i) => tree(c, x, H * 0.52, H * 0.27, i % 2 ? '#7EC496' : '#6CB688'));
      c.fillStyle = lg(c, 0, H * 0.5, 0, H, '#BDEBF5', '#58BEDD', '#2F9CC6'); c.fillRect(0, H * 0.5, w, H * 0.55); c.lineCap = 'round'; for (let i = 0; i < w / 14; i++) { c.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; c.lineWidth = 1.6; const x = r() * w, y = H * (0.53 + r() * 0.45); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 34, y); c.stroke(); }
      every(150, (x, i) => { const y = H * (0.68 + (i % 3) * 0.08), s = 30 + (i % 3) * 9; dot(c, 'rgba(10,70,90,0.3)', x + 3, y + 4, s, s * 0.24); dot(c, '#5CB84A', x, y, s, s * 0.24); poly(c, '#58BEDD', [x, y, x + s * 1.02, y - 5, x + s * 1.02, y + 3]); if (i % 2) for (const [n, q, col] of [[7, 17, '#FF9CC8'], [5, 12, '#FFD6EA']] as const) for (let k = 0; k < n; k++) leaf(c, x - 5, y - 3, q, -Math.PI + (k / (n - 1)) * Math.PI, col, 0.34); });
      every(118, (x, i) => { for (let k = 0; k < 4; k++) { const X = x + k * 11, top = H * (0.12 + r() * 0.3); if (k % 2) { blades(c, r, 0, H, 0, '#000000', 1e9, 1); leaf(c, X, H + 8, H - top + 16, -1.5 + (r() - 0.5) * 0.3, '#5AA84A', 0.045); } else { stem(c, X, H, top, 4, '#5E9A45', 5); c.strokeStyle = lg(c, X - 6, 0, X + 6, 0, '#A8683A', '#6A3C22'); c.lineWidth = 11; c.beginPath(); c.moveTo(X, top + 4); c.lineTo(X, top + 32); c.stroke(); c.strokeStyle = '#8A6A3A'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, top - 8); c.lineTo(X, top); c.stroke(); } } if (i % 3 === 1) for (const [dx, q] of [[60, 24], [88, 15]]) { dot(c, '#7A8A92', x + dx, H - 2, q, q * 0.62); dot(c, '#A9B7BC', x + dx - q * 0.2, H - q * 0.28, q * 0.6, q * 0.28); } });
      blades(c, r, w, H, H * 0.16, '#58AE4C', 13, 11); break;
    }
    case 'dunes': {
      glow(c, w * 0.38, H * 0.5, H * 1.3, '#FFF0B0', 0.95); dot(c, '#FFF6D0', w * 0.38, H * 0.5, H * 0.18);
      for (const [x, k] of [[0.1, 0.44], [0.6, 0.56], [0.7, 0.36], [0.94, 0.5]]) {
        const X = x * w, S = k * H, T = H * 0.8 - S, hw = S * 0.42, body = () => { c.beginPath(); c.moveTo(X - hw * 1.7, H * 0.84); c.quadraticCurveTo(X - hw * 1.05, H * 0.66, X - hw, T + 5); c.quadraticCurveTo(X - hw, T, X - hw * 0.8, T); c.lineTo(X + hw * 0.8, T); c.quadraticCurveTo(X + hw, T, X + hw, T + 5); c.quadraticCurveTo(X + hw * 1.05, H * 0.66, X + hw * 1.7, H * 0.84); c.closePath(); };
        body(); c.fillStyle = lg(c, 0, T, 0, H * 0.84, '#D06A52', '#E98F68', '#F4B585'); c.fill(); c.save(); body(); c.clip();
        c.strokeStyle = 'rgba(140,50,60,0.22)'; c.lineWidth = S * 0.05; for (let i = 0; i < 4; i++) { const y = T + S * (0.14 + i * 0.17); c.beginPath(); c.moveTo(X - hw * 2, y); c.quadraticCurveTo(X, y + 5, X + hw * 2, y - 2); c.stroke(); }
        c.fillStyle = 'rgba(120,40,70,0.16)'; c.fillRect(X + hw * 0.35, T, hw * 2, S); c.restore();
      }
      hill(c, w, H, H * 0.7, 16, 0.6, '#FFD696', '#F6BC74', 2.4); hill(c, w, H, H * 0.82, 13, 3.4, '#FFCB80', '#EFA95C', 3.1);
      every(255, (x, i) => { const s = H * (0.5 + (i % 2) * 0.14), g1 = '#58A860'; c.lineCap = 'round'; for (const [ww, col] of [[0.19, shade(g1, -0.3)], [0.15, g1], [0.045, shade(g1, 0.35)]] as const) { c.strokeStyle = col; c.lineWidth = s * ww; c.beginPath(); c.moveTo(x, H + 6); c.lineTo(x, H - s); c.moveTo(x, H - s * 0.4); c.quadraticCurveTo(x + s * 0.34, H - s * 0.4, x + s * 0.34, H - s * 0.7); c.moveTo(x, H - s * 0.55); c.quadraticCurveTo(x - s * 0.3, H - s * 0.55, x - s * 0.3, H - s * 0.82); c.stroke(); } daisy(c, x, H - s * 1.08, 13, '#FF6FA4', '#FFE070', 8); });
      every(128, (x, i) => { if (i % 2) { for (let k = 0; k < 8; k++) leaf(c, x, H + 3, 33, -Math.PI + 0.2 + k * 0.39, k % 2 ? '#7FB98A' : '#6AA87C', 0.2); } else { dot(c, '#C98458', x, H, 27, 14); dot(c, '#E8A878', x - 6, H - 6, 17, 6); } });
      break;
    }
  }
  c.fillStyle = lg(c, 0, H - 46, 0, H + 4, alpha(a.sky[2], 0), alpha(a.sky[2], a.id === 'hollow' || a.id === 'moon' ? 0.25 : 0.3)); c.fillRect(0, H - 46, w, 50);
}

export function paintFloor(c: Ctx, a: ArenaDef, x0: number, x1: number, top: number, bottom: number) {
  const D = bottom - top, W = x1 - x0, r = rand(a.id.length * 53 + a.id.charCodeAt(1));
  c.fillStyle = lg(c, 0, top, 0, bottom, shade(a.ground[0], 0.1), a.ground[0], a.ground[1]); c.fillRect(x0, top, W, D + 200);
  for (let i = 0; i < 34; i++) { const t = Math.pow(r(), 0.8), s = 0.35 + t; dot(c, i % 2 ? alpha(a.ground[2], 0.2) : alpha(shade(a.ground[1], -0.2), 0.17), x0 + r() * W, top + t * D, 130 * s, 20 * s); }
  c.lineCap = 'round';
  if (a.id === 'dunes') { c.strokeStyle = 'rgba(190,110,50,0.28)'; for (let i = 0; i < 46; i++) { const t = r(), x = x0 + r() * W, y = top + t * D, l = 60 + t * 130; c.lineWidth = 1.5 + t * 2.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.25, y - 6 - t * 5, x + l * 0.5, y); c.quadraticCurveTo(x + l * 0.75, y + 6 + t * 5, x + l, y); c.stroke(); } }
  if (a.id === 'beanstalk') { // one big leaf: a middle rib and long curving veins
    c.strokeStyle = alpha(a.ground[2], 0.6); c.lineWidth = 9; c.beginPath(); c.moveTo(x0, top + D * 0.46); c.lineTo(x1, top + D * 0.46); c.stroke(); c.lineWidth = 4;
    for (let x = x0; x < x1; x += 74) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, top + D * 0.46); c.quadraticCurveTo(x + 50, top + D * (0.46 + s * 0.2), x + (s > 0 ? 150 : 80), s > 0 ? bottom + 8 : top); c.stroke(); }
  }
  if (a.id === 'pond') { const cx = x0 + W / 2; c.strokeStyle = 'rgba(190,240,150,0.45)'; for (let i = -9; i < 10; i++) { c.lineWidth = 4; c.beginPath(); c.moveTo(cx + i * W * 0.018, top); c.quadraticCurveTo(cx + i * W * 0.05, top + D * 0.5, cx + i * W * 0.1, bottom + 40); c.stroke(); } for (let i = 0; i < 16; i++) { const x = x0 + r() * W, y = top + (0.08 + r() * 0.85) * D; dot(c, 'rgba(190,240,255,0.6)', x, y, 8, 4); dot(c, 'rgba(255,255,255,0.9)', x - 2.5, y - 1.3, 2.4, 1.2); } }
  if (a.id === 'hollow') for (let i = 0; i < 7; i++) { const x = x0 + r() * W, y = top + (0.1 + r() * 0.7) * D; c.save(); c.translate(x, y); c.scale(1, 0.22); glow(c, 0, 0, 120, ['#6AE6FF', '#C08AFF', '#8AFFB8'][i % 3], 0.28); c.restore(); }
  c.fillStyle = lg(c, 0, top, 0, top + D * 0.22, 'rgba(20,20,40,0.28)', 'rgba(20,20,40,0)'); c.fillRect(x0, top, W, D * 0.22);
}

export interface Speck { x: number; y: number; kind: 'tuft' | 'pebble' | 'leafbit' | 'dot' | 'moss' | 'bloom' | 'clover' | 'drop'; s: number; c: string }
export function makeSpecks(a: ArenaDef): Speck[] {
  const r = rand(a.id.charCodeAt(0) * 31 + a.id.length), out: Speck[] = [];
  const set: Record<string, Speck['kind'][]> = { garden: ['tuft', 'tuft', 'clover', 'bloom', 'pebble'], moon: ['tuft', 'tuft', 'clover', 'bloom', 'pebble'], meadow: ['tuft', 'bloom', 'tuft', 'clover', 'bloom'], jungle: ['tuft', 'clover', 'leafbit', 'tuft', 'pebble'], forest: ['leafbit', 'leafbit', 'moss', 'pebble', 'tuft'], hollow: ['moss', 'pebble', 'moss', 'pebble', 'tuft'], pond: ['drop', 'dot', 'drop', 'dot', 'dot'], dunes: ['pebble', 'dot', 'dot', 'dot', 'tuft'] };
  for (let i = 0; i < 118; i++) {
    const kinds = set[a.id] ?? ['drop'], kind = kinds[Math.floor(r() * kinds.length)], k = r();
    const col = kind === 'bloom' ? ['#FFFFFF', '#FFE05A', '#FF9CC8', '#C8A0FF'][Math.floor(k * 4)] : kind === 'leafbit' ? (a.id === 'jungle' ? hsl(90 + k * 40, 45, 35) : hsl(16 + k * 32, 68, 42 + k * 14)) : kind === 'moss' ? hsl(105 + k * 50, 32, 32) : kind === 'pebble' ? mix(a.ground[2], '#B8B4B0', 0.5) : kind === 'drop' ? '#C8F2FF' : shade(a.ground[2], (k - 0.5) * 0.3);
    out.push({ x: -3 + r() * 30, y: r() * 6.2, kind, s: 0.6 + r() * 0.8, c: col });
  }
  return out;
}
export function drawSpeck(c: Ctx, s: Speck, x: number, y: number, unit: number) {
  const u = (unit / 50) * s.s;
  if (s.kind === 'tuft') for (let i = -2; i < 3; i++) { c.fillStyle = shade(s.c, i * 0.06 - 0.04); c.beginPath(); c.moveTo(x + i * 3 * u - 1.6 * u, y); c.quadraticCurveTo(x + i * 3.4 * u, y - 8 * u, x + i * 6 * u, y - (15 - Math.abs(i) * 3) * u); c.quadraticCurveTo(x + i * 4.4 * u, y - 6 * u, x + i * 3 * u + 1.6 * u, y); c.fill(); }
  else if (s.kind === 'pebble') { dot(c, 'rgba(0,0,0,0.2)', x + u, y + 1.6 * u, 7 * u, 3.6 * u); dot(c, s.c, x, y, 6.4 * u, 4 * u); dot(c, 'rgba(255,255,255,0.35)', x - 1.6 * u, y - 1.4 * u, 2.8 * u, 1.2 * u); }
  else if (s.kind === 'leafbit') { c.save(); c.translate(x, y); c.scale(1, 0.5); leaf(c, 0, 0, 20 * u, s.x * 3, s.c, 0.38); c.restore(); }
  else if (s.kind === 'moss') { dot(c, shade(s.c, -0.15), x, y + u, 13 * u, 5 * u); dot(c, s.c, x - 2 * u, y - u, 9 * u, 3.4 * u); }
  else if (s.kind === 'clover') for (let i = 0; i < 3; i++) dot(c, shade(s.c, i * 0.07 - 0.14), x + Math.cos(i * 2.1) * 4 * u, y + Math.sin(i * 2.1) * 2.2 * u, 3.6 * u, 2.3 * u);
  else if (s.kind === 'bloom') { for (let i = 0; i < 5; i++) dot(c, s.c, x + Math.cos(i * 1.256) * 3.6 * u, y + Math.sin(i * 1.256) * 2.2 * u, 2.6 * u, 1.7 * u); dot(c, s.c === '#FFE05A' ? '#E89A2A' : '#FFD03A', x, y, 1.9 * u, 1.3 * u); }
  else if (s.kind === 'drop') { dot(c, alpha(s.c, 0.55), x, y, 5 * u, 2.8 * u); dot(c, '#FFFFFF', x - 1.5 * u, y - u, 1.5 * u, 0.8 * u); }
  else dot(c, s.c, x, y, 1.8 * u, 1.2 * u);
}

export function drawProp(c: Ctx, p: PropState, x: number, y: number, u: number, t: number) {
  const sq = 1 - p.squash * 0.35 * Math.sin(p.squash * Math.PI * 3), R = p.r * u;
  const shadow = (rx: number) => dot(c, 'rgba(20,20,40,0.26)', x + rx * 0.06, y + 1, rx, rx * 0.27);
  switch (p.type) {
    case 'mushroom': case 'glowshroom': { const lit = p.type === 'glowshroom'; shadow(R * 0.95); c.save(); c.translate(x, y); c.scale(1 / Math.sqrt(sq), sq); shroom(c, 0, -2, R * 1.12, lit ? hsl(p.hue, 85, 66) : p.hue === 280 ? '#9A4AD8' : p.hue === 20 ? '#F08A2E' : '#E23A2E', '#FFFFFF', lit); c.restore(); break; }
    case 'flower': { const h = R * 1.75, sway = Math.sin(t * 1.4 + p.x) * u * 0.05, k = 1 + p.squash * 0.15; shadow(R * 0.5); stem(c, x, y - 4, y - h, Math.max(3, u * 0.1), '#4FA03A', -u * 0.2); leaf(c, x - u * 0.06, y - h * 0.3, u * 0.55, -0.5, '#5CB546'); leaf(c, x - u * 0.06, y - h * 0.22, u * 0.5, Math.PI + 0.45, '#4FA83A'); daisy(c, x + sway, y - h, R * 0.92 * k, hsl(p.hue, 88, 72), p.cd > 0 ? '#B89048' : '#FFD03A', 11); if (p.cd <= 0) for (let i = 0; i < 3; i++) dot(c, `rgba(255,248,180,${0.5 + Math.sin(t * 4 + i * 2) * 0.4})`, x + Math.cos(t + i * 2.1) * R * 0.6, y - h - R * 0.5 + Math.sin(t * 1.3 + i) * 5, u * 0.05); break; }
    case 'leaf': { c.save(); c.translate(x, y); c.scale(1, 0.42); c.rotate(p.spin * 0.3 + p.hue * 0.01); const l = R * 1.4; dot(c, 'rgba(20,20,40,0.22)', 5, 9, l, l * 0.42); leaf(c, -l, 0, l * 2, 0, hsl(p.hue, 58, p.hue < 60 ? 50 : 46), 0.36); c.restore(); break; }
    case 'log': {
      const w = R * 2, h = u * 1.02; shadow(w * 0.56); const l = x - w / 2, q = x + w / 2 - h * 0.2; c.fillStyle = lg(c, 0, y - h, 0, y, '#B98250', '#8E5C36', '#50321F'); c.beginPath(); c.moveTo(l + h * 0.2, y - h); c.lineTo(q, y - h); c.lineTo(q, y); c.lineTo(l + h * 0.2, y); c.quadraticCurveTo(l - h * 0.14, y - h / 2, l + h * 0.2, y - h); c.fill(); c.strokeStyle = '#3F2617'; c.lineWidth = Math.max(1.4, u * 0.045); c.stroke();
      c.strokeStyle = 'rgba(60,34,18,0.55)'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const X = l + w * (0.1 + ((i * 0.37) % 0.72)), Y = y - h * (0.18 + (i % 5) * 0.15); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + w * 0.06, Y - 2, X + w * 0.13, Y); c.stroke(); }
      ell(c, q, y - h / 2, h * 0.27, h * 0.5); c.fillStyle = '#E3BE88'; c.fill(); c.strokeStyle = '#3F2617'; c.stroke(); c.strokeStyle = '#B78A58'; for (const k of [0.68, 0.4, 0.15]) { ell(c, q, y - h / 2, h * 0.27 * k, h * 0.5 * k); c.stroke(); }
      for (let i = 0; i < 5; i++) dot(c, i % 2 ? '#8CC452' : '#6FAE3E', l + w * (0.2 + i * 0.085), y - h + (i % 2) * 2, w * 0.07, h * 0.13); shroom(c, l + w * 0.76, y - h + 3, h * 0.2, '#F08A2E'); break;
    }
    case 'stone': { const s = R * 1.2, g = () => { c.beginPath(); c.moveTo(x - s, y); c.bezierCurveTo(x - s * 1.08, y - s * 0.6, x - s * 0.6, y - s, x - s * 0.1, y - s * 0.98); c.bezierCurveTo(x + s * 0.6, y - s * 0.96, x + s * 1.1, y - s * 0.4, x + s, y); c.quadraticCurveTo(x, y + s * 0.2, x - s, y); c.closePath(); }; shadow(s * 1.08); g(); c.fillStyle = lg(c, x - s * 0.4, y - s, x + s * 0.4, y, '#E2E0DC', '#ABA8AC', '#716E7C'); c.fill(); c.save(); g(); c.clip(); dot(c, 'rgba(255,255,255,0.5)', x - s * 0.35, y - s * 0.72, s * 0.34, s * 0.13, -0.35); for (let i = 0; i < 7; i++) dot(c, 'rgba(80,76,96,0.28)', x - s * 0.7 + ((i * 0.618) % 1) * s * 1.5, y - s * (0.15 + ((i * 0.41) % 0.6)), s * 0.06); for (let i = 0; i < 6; i++) dot(c, i % 2 ? '#8DBF56' : '#76A845', x + s * (0.34 + i * 0.12), y - s * (0.04 + i * 0.05 - (i % 2) * 0.03), s * 0.13, s * 0.1); c.restore(); g(); c.strokeStyle = '#4A4658'; c.lineWidth = Math.max(1.4, u * 0.045); c.stroke(); break; }
    case 'vine': { c.save(); c.translate(x, y); c.scale(1, 0.4); c.lineCap = 'round'; for (const [col, w] of [['#235A26', 0.17], ['#4C9A3A', 0.1]] as const) { c.strokeStyle = col; c.lineWidth = Math.max(2, u * w); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.6, at = (d: number, k: number): [number, number] => [Math.cos(a + d) * R * k, Math.sin(a + d) * R * k]; c.moveTo(...at(0, 1)); c.bezierCurveTo(...at(1, 0.2), ...at(2.6, 0.6), ...at(3.2, 1)); } c.stroke(); } for (let i = 0; i < 9; i++) { const a = i * 0.72; leaf(c, Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, u * 0.4, a, i % 2 ? '#62BC48' : '#4EA63C', 0.36); } c.restore(); break; }
    case 'puddle': dot(c, 'rgba(90,180,220,0.7)', x, y, R, R * 0.35); dot(c, 'rgba(255,255,255,0.5)', x - R * 0.3, y - R * 0.1, R * 0.25, R * 0.05);
  }
}

export function drawForeground(c: Ctx, a: ArenaDef, w: number, h: number, offset: number) {
  const dark = a.id === 'hollow' || a.id === 'moon', col = a.id === 'dunes' ? '#C77F43' : a.id === 'forest' ? '#3F4A24' : dark ? '#1B1A33' : shade(a.plants[0], -0.32);
  for (let i = 0; i < 8; i++) {
    const span = w * 1.3, x = (((((i * w) / 6 - offset * 1.3) % span) + span) % span) - w * 0.15;
    c.globalAlpha = 0.8; for (let k = -1; k < 2; k++) leaf(c, x + k * 9, h + 14, 62 + ((i * 37) % 34) - Math.abs(k) * 14, -Math.PI / 2 + k * 0.5 + ((i % 3) - 1) * 0.14, col, 0.13); c.globalAlpha = 1;
  }
}

