/**
 * Insects with a drawing of their own (butterflies, moths, a stick insect...): shapes the six
 * shared body plans can't make. A species uses one by setting `art.figure`. Same rules as
 * insectArt.ts: about 100 units long, ground at y = 0, facing right. Paint, patterns and wing
 * colours from the wardrobe are applied here too.
 */
import { alpha, mix, shade } from './color';
import { INK, blob, dot, ell, eye, fluff, horn, limb, line, lum, mouth, shine, sinPi, solid, walk, wing, type Ctx, type P2, type Pal } from './artKit';
import type { Draw2, Pose } from './insectArt';
import { drawPattern } from './cosmeticArt';

/** A body colour, repainted when the insect wears paint (keeping light parts light). */
const coat = (p: Pal, k: string) => (p.sil ? p.body : p.paint ? shade(p.paint[0], (lum(k) - 0.42) * 0.5) : k);

/** Closed smooth outline through points. */
function smooth(c: Ctx, pts: P2[]) {
  const n = pts.length, m = (i: number): P2 => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  c.beginPath(); c.moveTo(...m(0)); for (let i = 1; i <= n; i++) c.quadraticCurveTo(...pts[i % n], ...m(i)); c.closePath();
}
interface Wings { fore: P2[]; hind: P2[]; base: string; edge: string; mark: (c: Ctx, hind: boolean) => void }
/** Broad butterfly and moth wings, hinged at the shoulder. `open` squeezes them as they flap. */
function broad(c: Ctx, p: Pal, w: Wings, x: number, y: number, rot: number, open: number, far: boolean) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, open);
  for (const hind of [true, false]) {
    const path = () => smooth(c, hind ? w.hind : w.fore);
    if (p.sil) { path(); c.fillStyle = p.body; c.fill(); continue; }
    const own = p.wingTint ? mix(w.base, alpha(p.wingTint, 1), 0.75) : p.paint ? mix(w.base, p.paint[0], 0.7) : w.base, col = far ? shade(own, -0.2) : own;
    solid(c, p, col, -70, 10, path, () => { w.mark(c, hind); if (far) { c.fillStyle = 'rgba(40,20,60,0.22)'; c.fillRect(-90, -90, 180, 180); } }, { w: 2.2, gloss: 0.3, flat: true });
  }
  c.restore();
}
const veins = (c: Ctx, col: string, to: P2[], w = 1.6) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of to) { c.moveTo(0, 0); c.quadraticCurveTo(x * 0.5 - y * 0.08, y * 0.5 + x * 0.08, x, y); } c.stroke(); };
function edgeBand(c: Ctx, pts: P2[], col: string, w: number) { smooth(c, pts); c.strokeStyle = col; c.lineWidth = w * 2; c.stroke(); }
function eyespot(c: Ctx, x: number, y: number, r: number, cols: string[]) { cols.forEach((k, i) => dot(c, k, x, y, r * (1 - i * 0.26), r * (1 - i * 0.26))); dot(c, '#FFFFFF', x - r * 0.15, y - r * 0.2, r * 0.14); }

const flutter = (o: Pose, sp: number) => 0.8 + Math.sin(o.t * (o.moving > 0.2 ? sp * 1.5 : sp)) * 0.2 - o.guard * 0.15;
function feather(c: Ctx, p: Pal, col: string, pts: [P2, P2, P2]) { // comb-like moth antenna
  const [a, b, d] = pts;
  if (!p.sil) { c.strokeStyle = shade(col, -0.15); c.lineWidth = 1.3; c.beginPath(); for (let i = 2; i < 10; i++) { const t = i / 10, q = 1 - t, X = q * q * a[0] + 2 * q * t * b[0] + t * t * d[0], Y = q * q * a[1] + 2 * q * t * b[1] + t * t * d[1], l = 7 * Math.sin(t * Math.PI) + 1; c.moveTo(X, Y); c.lineTo(X - l * 0.7, Y - l); c.moveTo(X, Y); c.lineTo(X + l, Y + l * 0.35); } c.stroke(); }
  line(c, p, col, 1.5, pts);
}

const SW: Wings = {
  base: '#FFE169', edge: '#2A2230',
  fore: [[-4, 4], [-14, -26], [-20, -58], [4, -70], [28, -62], [24, -34], [10, -8]], hind: [[0, 0], [-12, -20], [-36, -34], [-50, -22], [-50, -4], [-61, 13], [-55, 15], [-41, 4], [-24, 11], [-8, 8]],
  mark: (c, hind) => {
    const pts = hind ? SW.hind : SW.fore;
    if (hind) { edgeBand(c, pts, '#2A2230', 8); for (const [x, y] of [[-40, -20], [-41, -10], [-36, -1], [-27, 4]]) dot(c, '#4E8FF0', x, y, 4, 3); eyespot(c, -43, -4, 5, ['#2A2230', '#F25A3A']); for (const [x, y] of [[-44, -23], [-47, -13]]) dot(c, '#FFE98A', x, y, 1.8); veins(c, 'rgba(42,34,48,0.8)', [[-30, -26], [-42, -12], [-34, 2]]); }
    else { edgeBand(c, pts, '#2A2230', 9); for (const [x, y] of [[-13, -56], [-4, -62], [6, -64], [16, -60], [21, -52], [20, -42]]) dot(c, '#FFE98A', x, y, 3, 2.4); veins(c, 'rgba(42,34,48,0.85)', [[-14, -50], [-3, -56], [8, -57], [16, -44]], 1.8); for (const [x, y] of [[0, -42], [2, -30]]) dot(c, '#2A2230', x, y, 8, 3.4, -0.4); dot(c, '#2A2230', -1, -2, 11, 12); }
  },
};
const LU: Wings = {
  base: '#A5EBB4', edge: '#7A4A8A',
  fore: [[-2, 4], [-18, -24], [-26, -52], [-4, -66], [30, -66], [42, -56], [24, -36], [9, -6]], hind: [[0, 0], [-16, -18], [-38, -27], [-46, -12], [-44, 5], [-58, 24], [-66, 41], [-57, 44], [-46, 26], [-30, 14], [-10, 8]],
  mark: (c, hind) => {
    const pts = hind ? LU.hind : LU.fore; edgeBand(c, pts, hind ? '#D8F7B0' : '#E4F9BC', 3.2); veins(c, 'rgba(60,150,110,0.45)', hind ? [[-36, -20], [-42, -4], [-36, 8], [-60, 38]] : [[-18, -48], [-2, -58], [16, -59], [30, -55], [18, -34]], 1.4);
    if (hind) { eyespot(c, -28, -8, 5.5, ['#7A4A8A', '#FFE98A', '#3A2A4A']); c.strokeStyle = '#F7B4D4'; c.lineWidth = 3; c.beginPath(); c.moveTo(-46, 20); c.quadraticCurveTo(-56, 30, -61, 41); c.stroke(); }
    else { eyespot(c, 8, -38, 6, ['#7A4A8A', '#FFE98A', '#3A2A4A']); c.strokeStyle = '#A05AA8'; c.lineWidth = 5; c.beginPath(); c.moveTo(6, -4); c.quadraticCurveTo(22, -36, 43, -57); c.stroke(); }
  },
};
const AT: Wings = {
  base: '#C8622E', edge: '#5A2418',
  fore: [[-2, 6], [-24, -26], [-36, -56], [-18, -76], [22, -84], [50, -84], [60, -68], [44, -54], [34, -42], [14, -8]], hind: [[0, 2], [-20, -20], [-48, -34], [-66, -20], [-66, 2], [-50, 18], [-26, 18], [-8, 10]],
  mark: (c, hind) => {
    const pts = hind ? AT.hind : AT.fore; edgeBand(c, pts, '#F0B868', 8); edgeBand(c, pts, '#7A3220', 4.5);
    const tri = (x: number, y: number, s: number, a: number) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.8, s * 0.7); c.lineTo(-s * 0.8, s * 0.7); c.closePath(); c.fillStyle = '#FFF2DC'; c.fill(); c.strokeStyle = '#3A1A1A'; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke(); c.restore(); };
    if (hind) { c.strokeStyle = '#FFE9C8'; c.lineWidth = 3; c.beginPath(); c.moveTo(-34, -32); c.quadraticCurveTo(-50, -8, -28, 16); c.stroke(); tri(-34, -8, 8, -1.2); }
    else { c.strokeStyle = '#FFE9C8'; c.lineWidth = 3; c.beginPath(); c.moveTo(-28, -56); c.quadraticCurveTo(4, -60, 32, -42); c.stroke(); c.strokeStyle = '#F08AA0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, -60); c.quadraticCurveTo(4, -65, 35, -46); c.stroke(); tri(2, -38, 10, 0.3); tri(-17, -46, 6, 0.1); dot(c, '#FFD98A', 46, -70, 9, 6, -0.5); eyespot(c, 47, -71, 4, ['#2A1A2A']); }
  },
};
function lepi(w: Wings, b: { body: string; stripe: string; head: string; iris: string; s: number; moth: boolean; ant: string }): Draw2 {
  return (c, o, p, look) => {
    const a = sinPi(o.attack), f = flutter(o, b.moth ? 7 : 10), s = b.s, cx = a * 10, cy = -36 + Math.sin(o.t * 3) * 2.4 + o.guard * 5, C = (k: string) => (p.sil ? p.body : k), rot = -0.04 - a * 0.2 + o.windup * 0.15;
    const scale = s; c.save(); c.translate(cx - 2, cy - 6); c.scale(scale, scale); c.translate(-cx + 2, -cy + 6);
    broad(c, p, w, cx + 5, cy - 8, rot + 0.26, f * 0.94, true);
    for (let i = 0; i < 3; i++) limb(c, p, C(shade(b.body, -0.15)), 2, [cx + 8 - i * 5, cy + 6], [cx + 12 - i * 5, cy + 14], [cx + 15 - i * 6 + a * 7, cy + 20 - a * 5 + Math.sin(o.t * 4 + i)]);
    solid(c, p, coat(p, b.body), cy - 6, cy + 16, () => { c.beginPath(); c.moveTo(cx + 4, cy - 6); c.bezierCurveTo(cx - 12, cy - 11, cx - 36, cy - 2, cx - 43, cy + 9); c.bezierCurveTo(cx - 34, cy + 16, cx - 10, cy + 13, cx + 4, cy + 7); c.closePath(); }, () => { c.strokeStyle = b.stripe; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(cx - 5 - i * 7, cy - 12); c.quadraticCurveTo(cx - 10 - i * 7, cy + 3, cx - 4 - i * 7, cy + 18); c.stroke(); } drawPattern(c, look, { x: cx - 18, y: cy + 3, w: 48, h: 24 }, o.t); });
    solid(c, p, coat(p, b.body), cy - 12, cy + 11, () => fluff(c, cx + 5, cy - 1, 12, 11, 14, b.moth ? 2.4 : 1.2));
    broad(c, p, w, cx + 1, cy - 8, rot, f, false);
    const hx = cx + 21, hy = cy - 5, sw = Math.sin(o.t * 2.4) * 2;
    if (b.moth) feather(c, p, C(b.ant), [[hx + 5, hy - 8], [hx + 10, hy - 22], [hx + 25, hy - 24 + sw]]); else { line(c, p, C(b.ant), 1.5, [[hx + 5, hy - 8], [hx + 12, hy - 21], [hx + 23, hy - 25 + sw]]); dot(c, C(b.ant), hx + 23, hy - 25 + sw, 3.2, 2.4); }
    eye(c, p, o, hx + 7, hy - 4, 5, b.iris); blob(c, p, coat(p, b.head), hx, hy, 11, 10.5);
    if (b.moth) feather(c, p, C(b.ant), [[hx, hy - 9], [hx + 1, hy - 25], [hx + 15, hy - 31 + sw]]); else { line(c, p, C(b.ant), 1.5, [[hx, hy - 10], [hx + 3, hy - 25], [hx + 13, hy - 31 + sw]]); dot(c, C(b.ant), hx + 13, hy - 31 + sw, 3.2, 2.4); }
    eye(c, p, o, hx + 1.5, hy - 2, 6.4, b.iris); mouth(c, p, o, hx + 5.5, hy + 5.6, 3);
    if (!b.moth && !p.sil) { c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 16; i++) { const t = i * 0.5, r = 4.6 - i * 0.26; c.lineTo(hx + 13 + a * 8 + Math.cos(t) * r, hy + 7 - Math.sin(t) * r); } c.stroke(); }
    c.restore();
    return { head: { x: hx, y: hy - 10, s: 0.8, ang: 0 }, neck: { x: hx - 7, y: hy + 9, s: 0.7 }, back: { x: cx - 6, y: cy - 10, w: 22, h: 10, ang: 0 }, top: cy - 72 * s, front: hx + 14 };
  };
}

const stick: Draw2 = (c, o, p, look) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), sway = Math.sin(o.t * 1.3) * 2.6, b = coat(p, '#8DA23F'), far = C('#66782B'), x = a * 14 - o.windup * 5, y = -40 + o.guard * 20 + sway * 0.4, w = 2.5, ph = o.walk;
  const leg = (k: string, hx: number, hy: number, r: number, f: number) => { const st = Math.sin(ph + f) * 8 * o.moving, d = r > 0 ? 1 : -1; limb(c, p, k, w, [hx, hy], [hx + r * 0.6, hy - 16 + o.guard * 8], [hx + r + st, -Math.max(0, Math.cos(ph + f)) * 5 * o.moving], d); };
  leg(far, x + 20, y - 3, 22, 3.1); leg(far, x - 2, y + 2, 10, 0); leg(far, x - 14, y + 4, -26, 3.1);
  const pts: P2[] = [[x + 44, y - 14 + sway], [x + 20, y - 5 + sway * 0.5], [x - 4, y + 1], [x - 30, y + 6], [x - 62, y + 3 - a * 10]];
  line(c, p, b, 8.5, pts);
  if (!p.sil) { c.strokeStyle = '#C3D36A'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 40, y - 16 + sway); c.quadraticCurveTo(x - 4, y - 2, x - 58, y); c.stroke(); for (let i = 0; i < 6; i++) { const X = x + 22 - i * 15, Y = y - 4 + Math.min(9, i * 2.6); blob(c, p, b, X, Y, 4.4, 5.6, 0.1); } for (const [X, Y, r] of [[x + 10, y - 7, -2.3], [x - 36, y + 1, -2.6], [x - 52, y, -2]]) { c.save(); c.translate(X, Y); c.rotate(r); solid(c, p, '#6FBF4A', -5, 5, () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -7, 17, 0); c.quadraticCurveTo(8, 6, 0, 0); c.closePath(); }, undefined, { w: 1.4 }); c.restore(); } }
  if (look?.pattern && !p.sil) { c.save(); ell(c, x - 12, y + 1, 40, 4.6, -0.1); c.clip(); drawPattern(c, look, { x: x - 12, y: y + 1, w: 80, h: 16 }, o.t, true); c.restore(); }
  leg(b, x + 22, y - 2, 25 + a * 26, 0); leg(b, x + 2, y + 3, 14, 3.1); leg(b, x - 12, y + 5, -21, 0);
  const hx = x + 50, hy = y - 18 + sway; line(c, p, b, 1.5, [[hx + 3, hy - 6], [hx + 16, hy - 18], [hx + 34, hy - 18 + sway]]);
  eye(c, p, o, hx + 6, hy - 4, 4.6, '#B8702A'); blob(c, p, b, hx, hy, 11.5, 9.2, 0.2); line(c, p, b, 1.5, [[hx, hy - 8], [hx + 8, hy - 24], [hx + 25, hy - 30 + sway]]);
  eye(c, p, o, hx + 1, hy - 2, 5.6, '#B8702A'); mouth(c, p, o, hx + 5, hy + 4.6, 2.7);
  return { head: { x: hx, y: hy - 8, s: 0.72, ang: 0 }, neck: { x: hx - 8, y: hy + 8, s: 0.6 }, back: { x: x - 14, y: y - 4, w: 34, h: 8, ang: 0.1 }, top: hy - 30, front: hx + 26 };
};

const skater: Draw2 = (c, o, p, look) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), x = a * 13 - o.windup * 5, y = -23 + Math.sin(o.t * 2.6) * 1.2 + o.guard * 9, g = coat(p, '#4F6270'), far = C('#33424E'), gl = Math.sin(o.walk) * 9 * o.moving;
  if (!p.sil) for (const X of [x - 48 - gl, x - 4 + gl, x + 42]) for (const k of [1, 0.55]) { ell(c, X, 0, (11 + Math.sin(o.t * 4 + X) * 2) * k, 3.4 * k); c.strokeStyle = 'rgba(130,215,245,0.85)'; c.lineWidth = 1.7; c.stroke(); }
  const leg = (k: string, hx: number, kx: number, ky: number, fx: number) => limb(c, p, k, 2.1, [hx, y + 3], [kx, ky], [fx, 0], fx > hx ? 1 : -1);
  leg(far, x + 2, x + 27, y - 20, x + 48 + gl); leg(far, x - 8, x - 33, y - 17, x - 60 + gl); leg(far, x + 18, x + 28, y + 8, x + 35 + a * 14);
  solid(c, p, C('#A9BCC8'), y - 3, y + 11, () => ell(c, x - 8, y + 4, 33, 6.8));
  solid(c, p, g, y - 10, y + 6, () => { c.beginPath(); c.moveTo(x + 24, y - 2); c.bezierCurveTo(x + 12, y - 13, x - 16, y - 11, x - 45, y + 3); c.bezierCurveTo(x - 16, y + 8, x + 12, y + 8, x + 24, y - 2); c.closePath(); }, () => { c.strokeStyle = '#8FD4F0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, y - 5); c.quadraticCurveTo(x - 10, y - 8, x - 40, y + 2); c.stroke(); dot(c, '#E8C05A', x + 6, y - 3, 9, 3); drawPattern(c, look, { x: x - 10, y: y - 1, w: 62, h: 15 }, o.t, true); });
  shine(c, p, x - 6, y - 6, 8, 1.7, 0.1, 0.6);
  const hx = x + 31, hy = y - 5, sw = Math.sin(o.t * 3) * 2; line(c, p, g, 1.6, [[hx + 5, hy - 7], [hx + 13, hy - 18], [hx + 24, hy - 18 + sw]]);
  eye(c, p, o, hx + 7, hy - 4, 5.2, '#2F7FB8'); blob(c, p, g, hx, hy, 11.5, 10.5); line(c, p, g, 1.6, [[hx, hy - 9], [hx + 4, hy - 23], [hx + 15, hy - 26 + sw]]);
  eye(c, p, o, hx + 1, hy - 2, 6.6, '#2F7FB8'); mouth(c, p, o, hx + 5, hy + 5.6, 3);
  leg(g, x + 4, x - 1 + gl * 0.5, y - 25, x + 28 + gl); leg(g, x - 6, x - 24, y - 24, x - 50 - gl); limb(c, p, g, 2.6, [x + 20, y + 4], [x + 33 + a * 6, y + 9 - a * 4], [x + 43 + a * 22, -3 - a * 15]);
  return { head: { x: hx, y: hy - 10, s: 0.78, ang: 0 }, neck: { x: hx - 8, y: hy + 9, s: 0.68 }, back: { x: x - 10, y: y - 9, w: 30, h: 8, ang: 0.05 }, top: hy - 28, front: hx + 16 };
};

const cicada: Draw2 = (c, o, p, look) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), x = a * 10 - o.windup * 4, y = -26 + Math.sin(o.t * 2) * 0.8 + o.guard * 5, B = coat(p, '#2E6E62'), leg = C('#E08A3A'), buzz = Math.sin(o.t * 50) * (a + o.charge) * 0.05, ph = o.walk;
  for (const [X, r, f] of [[22, 13, 3.1], [8, 3, 0], [-6, -12, 3.1]]) walk(c, p, p.sil ? p.body : shade(leg, -0.22), 3, x + X, y + 9, r, ph + f, o);
  wing(c, p, x + 10, y - 9, 72, 17, Math.PI + 0.1 - buzz, '#E08A3A', true);
  solid(c, p, B, y - 14, y + 16, () => { c.beginPath(); c.moveTo(x + 12, y - 14); c.bezierCurveTo(x - 14, y - 17, x - 38, y - 4, x - 46, y + 7); c.bezierCurveTo(x - 28, y + 17, x - 2, y + 18, x + 12, y + 13); c.closePath(); }, () => { c.strokeStyle = '#F0A850'; c.lineWidth = 2.4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 2 - i * 8, y - 20); c.quadraticCurveTo(x - 4 - i * 8, y, x + 2 - i * 8, y + 20); c.stroke(); } });
  blob(c, p, C('#F4C060'), x + 3, y + 8, 8, 5.4, 0.2); // the drum it sings with
  solid(c, p, B, y - 18, y + 13, () => ell(c, x + 15, y - 2, 16.5, 15.5), () => { c.strokeStyle = '#8FE0B4'; c.lineWidth = 2.4; for (const k of [-7, 0, 7]) { c.beginPath(); c.moveTo(x + 8 + k, y - 18); c.quadraticCurveTo(x + 14 + k, y - 9, x + 8 + k * 0.7, y); c.stroke(); } drawPattern(c, look, { x: x + 15, y: y - 2, w: 33, h: 30 }, o.t); });
  const hx = x + 33, hy = y - 2; eye(c, p, o, hx + 5, hy - 9, 6.4, '#E8443A', '#E8443A');
  solid(c, p, B, hy - 13, hy + 13, () => { c.beginPath(); c.moveTo(hx - 8, hy - 11); c.quadraticCurveTo(hx + 4, hy - 15, hx + 11, hy - 7); c.quadraticCurveTo(hx + 15, hy + 6, hx + 3, hy + 13); c.quadraticCurveTo(hx - 10, hy + 11, hx - 8, hy - 11); c.closePath(); }, () => { c.strokeStyle = '#8FE0B4'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(hx + 8, hy - 6 + i * 4); c.lineTo(hx + 15, hy - 7 + i * 4); c.stroke(); } });
  eye(c, p, o, hx - 3, hy - 8, 8.2, '#E8443A', '#E8443A'); mouth(c, p, o, hx + 3, hy + 6, 3.2, true, '#EAFBE0');
  line(c, p, B, 1.4, [[hx + 6, hy - 12], [hx + 10, hy - 18], [hx + 15, hy - 20]]);
  for (const [X, r, f] of [[25, 16, 0], [11, 4, 3.1], [-3, -13, 0]]) walk(c, p, leg, 3.3, x + X, y + 11, r, ph + f, o);
  wing(c, p, x + 12, y - 9, 76, 19, Math.PI + 0.24 + buzz, '#E08A3A');
  if (!p.sil && (a > 0.05 || o.charge > 0)) for (let i = 1; i < 4; i++) { c.strokeStyle = `rgba(255,210,90,${0.8 - i * 0.18})`; c.lineWidth = 3; c.beginPath(); c.arc(hx + 8, hy, 14 + i * 10 + a * 6, -0.6, 0.6); c.stroke(); }
  return { head: { x: hx, y: hy - 14, s: 0.9, ang: 0 }, neck: { x: hx - 9, y: hy + 11, s: 0.8 }, back: { x: x - 8, y: y - 15, w: 34, h: 12, ang: -0.1 }, top: hy - 22, front: hx + 16 };
};

const mole: Draw2 = (c, o, p, look) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), x = a * 12 - o.windup * 5, y = -21 + Math.sin(o.t * 2) * 0.7 + o.guard * 6, B = coat(p, '#9A6A42'), leg = C('#7A4E2E'), ph = o.walk;
  for (const [X, r, f] of [[4, 5, 0], [-14, -14, 3.1]]) walk(c, p, p.sil ? p.body : shade(leg, -0.2), 3.4, x + X, y + 8, r, ph + f, o, 0.9);
  line(c, p, leg, 1.6, [[x - 40, y], [x - 54, y - 8], [x - 63, y - 17]]); line(c, p, leg, 1.6, [[x - 40, y + 3], [x - 56, y + 2], [x - 68, y - 5]]);
  solid(c, p, B, y - 14, y + 15, () => { c.beginPath(); c.moveTo(x + 8, y - 13); c.bezierCurveTo(x - 18, y - 18, x - 40, y - 9, x - 46, y + 2); c.bezierCurveTo(x - 36, y + 15, x - 8, y + 16, x + 8, y + 12); c.closePath(); }, () => { c.strokeStyle = 'rgba(80,42,20,0.55)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - 2 - i * 7.5, y - 18); c.quadraticCurveTo(x - 8 - i * 7.5, y, x - 2 - i * 7.5, y + 18); c.stroke(); } });
  solid(c, p, coat(p, '#C79A66'), y - 16, y + 2, () => { c.beginPath(); c.moveTo(x + 6, y - 13); c.bezierCurveTo(x - 6, y - 19, x - 24, y - 14, x - 27, y - 3); c.quadraticCurveTo(x - 10, y + 4, x + 6, y - 3); c.closePath(); }, undefined, { w: 1.8 });
  for (const [X, r, f] of [[8, 8, 3.1], [-10, -12, 0]]) walk(c, p, leg, 3.8, x + X, y + 9, r, ph + f, o, 0.9);
  solid(c, p, coat(p, '#8A5A36'), y - 18, y + 15, () => fluff(c, x + 16, y - 2, 18, 16, 20, 1.1), () => { dot(c, 'rgba(255,225,180,0.3)', x + 14, y - 10, 12, 5); drawPattern(c, look, { x: x + 16, y: y - 2, w: 36, h: 30 }, o.t); });
  const hx = x + 38, hy = y - 8, sw = Math.sin(o.t * 3) * 2;
  const dig = (far: boolean) => { c.lineWidth = 1; const A = 0.02 - a * 0.6 - o.windup * 0.8 + Math.sin(o.t * 2) * 0.05, X = x + 29 + (far ? 7 : 0), Y = y + 13, k = p.sil ? p.body : far ? '#6A4226' : '#A87448'; c.save(); c.translate(X, Y); c.rotate(A); c.scale(0.86, 0.78); solid(c, p, k, -11, 12, () => { c.beginPath(); c.moveTo(-4, -8); c.bezierCurveTo(8, -13, 19, -10, 22, -6); c.lineTo(33, -9); c.lineTo(25, 0); c.lineTo(35, 1); c.lineTo(24, 6); c.lineTo(31, 12); c.lineTo(17, 11); c.bezierCurveTo(6, 13, -5, 10, -4, -8); c.closePath(); }, () => { c.strokeStyle = 'rgba(255,230,190,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, 2); c.lineTo(18, -1); c.stroke(); }); c.restore(); };
  dig(true); line(c, p, leg, 1.6, [[hx + 6, hy - 8], [hx + 16, hy - 17], [hx + 27, hy - 15 + sw]]);
  eye(c, p, o, hx + 8, hy - 5, 4.6, '#4A2E1A'); blob(c, p, B, hx, hy, 13, 11.5); line(c, p, leg, 1.6, [[hx + 1, hy - 10], [hx + 8, hy - 22], [hx + 20, hy - 24 + sw]]);
  eye(c, p, o, hx + 2, hy - 3, 6, '#4A2E1A'); mouth(c, p, o, hx + 6.5, hy + 4.6, 3.2); dig(false);
  return { head: { x: hx, y: hy - 11, s: 0.88, ang: 0 }, neck: { x: hx - 12, y: hy + 10, s: 0.8 }, back: { x: x - 14, y: y - 16, w: 34, h: 12, ang: 0 }, top: hy - 26, front: hx + 26 };
};

const waterBug: Draw2 = (c, o, p) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), x = a * 10 - o.windup * 6, y = -27 + Math.sin(o.t * 1.7) + o.guard * 6, B = C('#7E6236'), leg = C('#A08248'), ph = o.walk;
  const arm = (far: boolean) => { const k = p.sil ? p.body : far ? '#7A6030' : '#B59252', A = 0.02 - a * 0.25 - o.windup * 0.7, X = x + 31 + (far ? 7 : 0), Y = y + (far ? 7 : 13), ex = X + Math.cos(A) * 24, ey = Y + Math.sin(A) * 24; c.save(); c.translate(X, Y); c.rotate(A); solid(c, p, k, -8, 8, () => { c.beginPath(); c.moveTo(-5, -6); c.quadraticCurveTo(12, -12, 26, -4); c.lineTo(26, 4); c.quadraticCurveTo(10, 10, -5, 6); c.closePath(); }); c.restore(); horn(c, p, k, ex, ey, ex + 17, ey - 6, ex + 15 + a * 16, ey - 27 + a * 18, 5); };
  for (const [X, r, f] of [[8, 8, 0], [-18, -20, 3.1]]) walk(c, p, p.sil ? p.body : shade(leg, -0.22), 4, x + X, y + 9, r, ph + f, o);
  solid(c, p, C('#C8A868'), y + 2, y + 18, () => ell(c, x - 8, y + 8, 42, 10));
  solid(c, p, B, y - 17, y + 12, () => { c.beginPath(); c.moveTo(x + 32, y - 5); c.bezierCurveTo(x + 24, y - 23, x - 24, y - 24, x - 52, y + 2); c.bezierCurveTo(x - 30, y + 15, x + 18, y + 15, x + 32, y - 5); c.closePath(); }, () => { c.fillStyle = '#93743F'; c.beginPath(); c.moveTo(x + 14, y - 24); c.lineTo(x - 12, y - 3); c.lineTo(x + 18, y + 8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,40,16,0.6)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + 14, y - 22); c.lineTo(x - 12, y - 3); c.lineTo(x + 18, y + 10); c.moveTo(x - 12, y - 3); c.lineTo(x - 50, y + 3); for (let i = 0; i < 4; i++) { c.moveTo(x - 18 - i * 8, y - 2); c.lineTo(x - 24 - i * 8, y - 17); } c.stroke(); });
  shine(c, p, x - 6, y - 15, 12, 2.6, -0.1, 0.55); arm(true);
  const hx = x + 39, hy = y - 7; eye(c, p, o, hx + 7, hy - 7, 5.6, '#3F8A5A'); blob(c, p, B, hx, hy, 13, 11.5); eye(c, p, o, hx + 1, hy - 5, 7, '#3F8A5A'); mouth(c, p, o, hx + 6, hy + 5, 3.4);
  for (const [X, r, f] of [[14, 12, 3.1], [-12, -20, 0]]) { walk(c, p, leg, 4.6, x + X, y + 10, r, ph + f, o); if (!p.sil && r < 0) { c.strokeStyle = '#D8C088'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(x + X - 16 - i, -14 + i * 3); c.lineTo(x + X - 24 - i, -11 + i * 3); } c.stroke(); } } arm(false);
  return { head: { x: hx, y: hy - 11, s: 0.9, ang: 0 }, neck: { x: hx - 10, y: hy + 10, s: 0.8 }, back: { x: x - 8, y: y - 19, w: 44, h: 14, ang: 0 }, top: y - 42, front: hx + 34 };
};

const antlion: Draw2 = (c, o, p) => {
  const C = (k: string) => (p.sil ? p.body : k), a = sinPi(o.attack), x = -10 + a * 10 - o.windup * 8, y = -24 + Math.sin(o.t * 1.9) * 1.2 + o.guard * 7, B = C('#C99A64'), leg = C('#A87A48'), ph = o.walk;
  for (const [X, r, f] of [[20, 12, 3.1], [4, 2, 0], [-12, -12, 3.1]]) walk(c, p, p.sil ? p.body : shade(leg, -0.2), 3.6, x + X, y + 8, r, ph + f, o);
  solid(c, p, B, y - 24, y + 18, () => fluff(c, x - 8, y - 2, 34, 21, 22, 1.4), () => { c.strokeStyle = 'rgba(120,70,36,0.5)'; c.lineWidth = 2.6; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 18 - i * 11, y - 26); c.quadraticCurveTo(x + 10 - i * 11, y, x + 18 - i * 11, y + 22); c.stroke(); } for (let i = 0; i < 5; i++) { dot(c, '#7A4A2A', x + 13 - i * 11, y - 12, 3.4, 2.6); dot(c, '#EFCB94', x + 13 - i * 11, y + 3, 3.4, 2); } });
  if (!p.sil) { c.strokeStyle = '#7A5230'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 9; i++) { const t = -2.9 + i * 0.28; c.moveTo(x - 8 + Math.cos(t) * 35, y - 2 + Math.sin(t) * 22); c.lineTo(x - 8 + Math.cos(t) * 41, y - 2 + Math.sin(t) * 29); } c.stroke(); }
  blob(c, p, B, x + 27, y - 1, 10, 11);
  const hx = x + 43, hy = y - 1, jaw = (s: number) => { const A = s * (0.26 + a * 0.45 + o.windup * 0.5 + Math.sin(o.t * 2) * 0.04), k = p.sil ? p.body : s < 0 ? '#6A3A20' : '#8E5230'; c.save(); c.translate(hx + 11, hy + 3); c.rotate(A - 0.08); for (const [X, l] of [[14, 9], [24, 8], [33, 6]]) horn(c, p, k, X, s * -6, X + 2, s * (l - 8), X + 3, s * (l - 3), 2.1); horn(c, p, k, 0, 0, 30, s * -18, 47, s * 7, 6.4); c.restore(); };
  jaw(-1); eye(c, p, o, hx + 8, hy - 8, 5.4, '#7A3A9A'); solid(c, p, C('#B5834E'), hy - 14, hy + 13, () => { c.beginPath(); c.roundRect(hx - 14, hy - 13, 28, 26, 10); }); eye(c, p, o, hx + 1, hy - 5, 7.4, '#7A3A9A'); mouth(c, p, o, hx + 5, hy + 6, 3.4); jaw(1);
  for (const [X, r, f] of [[24, 15, 0], [8, 4, 3.1], [-8, -14, 0]]) walk(c, p, leg, 4, x + X, y + 11, r, ph + f, o);
  return { head: { x: hx, y: hy - 13, s: 0.95, ang: 0 }, neck: { x: hx - 13, y: hy + 11, s: 0.85 }, back: { x: x - 8, y: y - 22, w: 42, h: 14, ang: 0 }, top: y - 34, front: hx + 50 };
};

const sw = lepi(SW, { body: '#4A4150', stripe: '#FFE169', head: '#4A4150', iris: '#5A8AE0', s: 1, moth: false, ant: '#3A3040' });
const lu = lepi(LU, { body: '#FFF8EE', stripe: '#F3DDE8', head: '#FFF8EE', iris: '#3FA87A', s: 1, moth: true, ant: '#D9B45A' });
const at = lepi(AT, { body: '#B8562E', stripe: '#FFE9C8', head: '#C8683A', iris: '#8A4AC0', s: 1.02, moth: true, ant: '#E8B868' });

/** `art.figure` → drawing, and its height (used to fit portraits). */
export const FIGURES: Record<string, { height: number; draw: Draw2 }> = {
  swallowtail: { height: 118, draw: sw },
  luna: { height: 112, draw: lu },
  stick: { height: 92, draw: stick },
  skater: { height: 62, draw: skater },
  cicada: { height: 62, draw: cicada },
  mole: { height: 62, draw: mole },
  waterbug: { height: 74, draw: waterBug },
  antlion: { height: 64, draw: antlion },
  atlas: { height: 132, draw: at },
};
