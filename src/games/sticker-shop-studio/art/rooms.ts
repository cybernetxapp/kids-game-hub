import { waves } from './bits';
import { awning, checks, stripes } from './iso';
import { dark, GRAIN, INK, iso, light, P, Pen, polyPath, type Pt } from './kit';
import type { ShopId } from '../data/types';

/**
 * The four empty shops: open-front dollhouse rooms seen from above, two walls and a floor.
 * All use the same cube, so any sticker fits any shop. Everything else in a shop is a sticker.
 */
export const ROOM_W = 1000;
export const ROOM_H = 1180;
const S = 500; // floor side
const T = 480; // wall height

/** The room's outline in scene units, for keeping stickers near it and drawing its paper edge. */
export const ROOM_SHAPE: readonly Pt[] = [[0, -508], [458, -244], [458, 290], [0, 554], [-458, 290], [-458, -244]].map(([x, y]) => [x + 500, y + 600] as const);

const leftWall = (p: Pen, fn: () => void) => p.onR(0, S, T, fn);
const rightWall = (p: Pen, fn: () => void) => p.onL(0, 0, T, fn);
const floor = (p: Pen, fn: () => void) => p.onT(0, 0, 0, fn);
const flat = { sh: false } as const;

interface Shell { frame: string; left: string; right: string; ground: string; slab: string }
function shell(p: Pen, c: Shell) {
  p.p(polyPath([[0, -508], [458, -244], [458, 290], [0, 554], [-458, 290], [-458, -244]], 12), c.frame, { sh: false, line: 3 });
  p.poly([iso(0, S, T), iso(0, 0, T), iso(0, 0, 0), iso(0, S, 0)], c.left, flat);
  p.poly([iso(0, 0, T), iso(S, 0, T), iso(S, 0, 0), iso(0, 0, 0)], c.right, flat);
  p.box(0, 0, -24, S, S, 24, { t: c.ground, l: c.slab, r: dark(c.slab, 0.12) });
}
function skirting(p: Pen, c: string, h = 20) {
  leftWall(p, () => p.rr(0, T - h, S, h, 1, c, flat));
  rightWall(p, () => p.rr(0, T - h, S, h, 1, c, flat));
}
/** Sunshine from the window lying on the floor. */
function sunshine(p: Pen, sun: string) {
  floor(p, () => {
    for (const [x, y] of [[190, 300], [262, 268], [226, 378], [298, 346]]) p.p(`M${x} ${y}L${x + 62} ${y - 27}L${x + 92} ${y + 39}L${x + 30} ${y + 66}Z`, sun, { line: 0, op: 0.45 });
  });
}
/** A heart printed on the floor, the right way up for the player. */
function floorHeart(p: Pen, x: number, y: number, s: number, c: string) {
  p.at(...iso(x, y), 1, () => p.heart(0, 0, s, c, { line: 0, op: 0.7 }), 0, 0.68);
}

/** Garden view through a window, inside a clip. */
function view(p: Pen, x: number, y: number, w: number, h: number) {
  p.rr(x, y, w, h, 1, P.sky, { line: 0 });
  p.p(`M${x + w * 0.15} ${y + h * 0.34}C${x + w * 0.1} ${y + h * 0.22} ${x + w * 0.24} ${y + h * 0.16} ${x + w * 0.32} ${y + h * 0.22}C${x + w * 0.4} ${y + h * 0.1} ${x + w * 0.56} ${y + h * 0.18} ${x + w * 0.52} ${y + h * 0.34}Z`, P.white, { line: 0 });
  p.p(`M${x} ${y + h * 0.72}Q${x + w * 0.25} ${y + h * 0.48} ${x + w * 0.5} ${y + h * 0.68}Q${x + w * 0.76} ${y + h * 0.5} ${x + w} ${y + h * 0.66}L${x + w} ${y + h}L${x} ${y + h}Z`, P.sage, { line: 0 });
  p.p(`M${x} ${y + h * 0.86}Q${x + w * 0.4} ${y + h * 0.7} ${x + w} ${y + h * 0.88}L${x + w} ${y + h}L${x} ${y + h}Z`, P.leaf, { line: 0 });
}
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y + h}L${x} ${y + w * 0.42}C${x} ${y - w * 0.14} ${x + w} ${y - w * 0.14} ${x + w} ${y + w * 0.42}L${x + w} ${y + h}Z`;

function archWindow(p: Pen, x: number, y: number, w: number, h: number, frame: string, sill: string) {
  p.p(arch(x, y, w, h), frame);
  const inner = arch(x + 12, y + 14, w - 24, h - 26);
  p.clip(inner, () => view(p, x + 12, y, w - 24, h));
  p.l(inner, INK, 2);
  const bar = (d: string) => p.l(d, INK, 9).l(d, frame, 5.5);
  bar(`M${x + w / 2} ${y + 12}L${x + w / 2} ${y + h - 12}M${x + 12} ${y + w * 0.44}L${x + w - 12} ${y + w * 0.44}M${x + 12} ${y + h * 0.72}L${x + w - 12} ${y + h * 0.72}`);
  p.rr(x - 12, y + h - 6, w + 24, 16, 5, sill, flat);
}
function squareWindow(p: Pen, x: number, y: number, w: number, h: number, frame: string, panes: number) {
  p.rr(x, y, w, h, 8, frame);
  p.clip(`M${x + 11} ${y + 11}L${x + w - 11} ${y + 11}L${x + w - 11} ${y + h - 11}L${x + 11} ${y + h - 11}Z`, () => view(p, x + 11, y + 11, w - 22, h - 22));
  p.l(`M${x + 11} ${y + 11}L${x + w - 11} ${y + 11}L${x + w - 11} ${y + h - 11}L${x + 11} ${y + h - 11}Z`, INK, 2);
  for (let i = 1; i < panes; i++) {
    const X = x + (w * i) / panes;
    p.l(`M${X} ${y + 12}L${X} ${y + h - 12}`, INK, 9).l(`M${X} ${y + 10}L${X} ${y + h - 10}`, frame, 5.5);
  }
  p.l(`M${x + 22} ${y + 44}L${x + 44} ${y + 20}M${x + 24} ${y + 62}L${x + 58} ${y + 24}`, P.white, 5, 0.7);
  p.rr(x - 8, y + h - 4, w + 16, 14, 4, light(frame), flat);
}
function door(p: Pen, x: number, h: number, c: string, glass: string, w = 112) {
  const y = T - h;
  p.p(arch(x - 9, y - 9, w + 18, h + 9), light(c, 0.55), flat);
  p.p(arch(x, y, w, h), c);
  p.p(arch(x + 17, y + 18, w - 34, h * 0.52), glass, flat);
  p.l(`M${x + 28} ${y + 80}L${x + 54} ${y + 46}M${x + 30} ${y + 100}L${x + 66} ${y + 54}`, P.white, 5, 0.75);
  p.rr(x + 17, y + h * 0.7, w - 34, h * 0.2, 6, light(c, 0.35), flat);
  p.el(x + w - 11, y + h * 0.62, 5, 6, P.honey);
}
/** Shop name board standing proud at the top of the right wall. */
function nameBoard(p: Pen, x: number, w: number, z: number, h: number, frame: string, face: string, draw: (w: number, h: number) => void) {
  p.box(x, 0, z, w, 20, h, frame, { r: 6 });
  p.onL(x, 20, z + h, () => {
    p.rr(8, 8, w - 16, h - 16, 10, face, { sh: false, line: 1.8 });
    draw(w, h);
  });
}
function bulbs(p: Pen, colors: string[]) {
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const [x, y] = t < 0.5 ? iso(0, S * (1 - t * 2), T) : iso(S * (t * 2 - 1), 0, T);
    p.el(x, y - 13, 13, 13, colors[i % colors.length]);
    p.shine(`M${x - 5} ${y - 16}L${x - 3} ${y - 19}`, 3, 0.8);
  }
}
function dado(p: Pen, wall: typeof leftWall, h: number, c: string, rail: string, each: (x: number, w: number) => void, n = 10) {
  wall(p, () => {
    p.rr(0, T - h, S, h, 1, c, { sh: false, line: 1.8 });
    for (let i = 0; i < n; i++) each((S / n) * i, S / n);
    p.rr(0, T - h - 9, S, 11, 2, rail, flat);
  });
}

const burger = (p: Pen) => {
  shell(p, { frame: P.honey, left: P.cream, right: '#FFEFD0', ground: P.cream, slab: P.caramel });
  leftWall(p, () => stripes(p, S, T, 14, '#FFE9BE', 0.9));
  rightWall(p, () => stripes(p, S, T, 14, '#FFE3B4', 0.8));
  dado(p, rightWall, 118, P.apricot, P.cream, (x, w) => p.rr(x + 7, T - 100, w - 14, 74, 5, light(P.apricot, 0.35), { sh: false, line: 1.5 }), 9);
  dado(p, leftWall, 118, P.apricot, P.cream, (x, w) => p.rr(x + 7, T - 100, w - 14, 74, 5, light(P.apricot, 0.35), { sh: false, line: 1.5 }), 9);
  skirting(p, P.choc, 16);
  floor(p, () => checks(p, S, S, 10, 10, '#FFCFA0', 0.75));
  // A wooden dining deck along the back wall
  p.box(0, 0, 0, S, 150, 20, { t: '#F1D0A2', l: P.caramel, r: dark(P.caramel, 0.15) });
  p.onT(0, 0, 20, () => {
    for (let i = 1; i < 6; i++) p.l(`M0 ${i * 25}L${S} ${i * 25}`, dark(P.wood, 0.25), 1.4, 0.7);
    for (let i = 0; i < 12; i++) p.l(`M${40 + ((i * 97) % 440)} ${(i % 6) * 25}L${40 + ((i * 97) % 440)} ${(i % 6) * 25 + 25}`, dark(P.wood, 0.25), 1.4, 0.7);
  });
  p.box(210, 150, 0, 90, 28, 10, P.wood);
  sunshine(p, P.butter);
  leftWall(p, () => {
    door(p, 34, 240, P.red, P.sky);
    archWindow(p, 210, 118, 180, 200, P.white, P.wood);
  });
  // Little red and yellow awning over the door
  p.within([-1, 0, 0, 1, ...iso(0, 332, 232)], () => p.at(0, 0, 1.02, () => awning(P.red, P.butter)(p)));
  nameBoard(p, 90, 385, 372, 78, P.red, P.butter, (w, h) => p.text('HAPPY BURGER', w / 2, h / 2, 29, P.red, { w: 6.6, edge: 1.8, hop: 0.5, gap: 3.4 }));
  for (const x of [130, 285, 440]) {
    const [X, Y] = iso(x, 40, 392);
    p.at(X, Y + 62, 0.9, () => {
      p.tube('M0 -62L0 -34', P.choc, 4);
      p.el(0, -4, 9, 8, P.butter);
      p.p('M-10 -34L10 -34C24 -26 30 -14 30 -6Q0 4 -30 -6C-30 -14 -24 -26 -10 -34Z', P.red);
    });
  }
};

const bakery = (p: Pen) => {
  shell(p, { frame: '#E9AE86', left: '#FFF1D6', right: '#FFE9CF', ground: '#FBE8CC', slab: '#D98F78' });
  leftWall(p, () => stripes(p, S, T, 20, '#FBE0AE', 0.75));
  rightWall(p, () => {
    for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) p.dot(28 + i * 56 + (r % 2) * 28, 30 + r * 44, 4.5, '#F9CFA8', 0.9);
  });
  const bricks = (x: number, w: number, i: number) => {
    for (let r = 0; r < 4; r++) p.rr(x + (r % 2 ? w * 0.28 : 0) + 3, T - 104 + r * 22, w * 0.62, 17, 4, ['#E9B09A', '#E4A48D', '#EDBCA8'][(i + r) % 3], { sh: false, line: 1.3 });
  };
  dado(p, leftWall, 108, '#F6D9C6', P.cream, (x, w) => bricks(x, w, Math.round(x / w)), 9);
  dado(p, rightWall, 108, '#F6D9C6', P.cream, (x, w) => bricks(x, w, Math.round(x / w) + 1), 9);
  skirting(p, P.caramel, 14);
  // Diamond tiles
  floor(p, () => {
    const n = 8;
    const s = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = (i + 0.5) * s;
      const y = (j + 0.5) * s;
      p.p(`M${x} ${y - s / 2}L${x + s / 2} ${y}L${x} ${y + s / 2}L${x - s / 2} ${y}Z`, '#F4C79C', { line: 0, op: 0.75 });
      if (i < n - 1 && j < n - 1) p.dot(x + s / 2, y + s / 2, 4, P.white, 0.9);
    }
  });
  sunshine(p, P.white);
  leftWall(p, () => {
    squareWindow(p, 178, 118, 268, 190, P.caramel, 3);
    door(p, 28, 236, P.sage, P.sky);
    // Café curtain across the top of the window
    p.rr(166, 108, 292, 9, 4, P.caramel, flat);
    p.p(`M174 116L450 116L450 150${waves(450, 174, 150, 7, 9)}Z`, P.pink, flat);
    for (let i = 1; i < 9; i++) p.l(`M${174 + i * 30.6} 118L${174 + i * 30.6} 148`, dark(P.pink, 0.3), 1.5);
  });
  // Arched alcove with its own shelves, for buns and bread
  rightWall(p, () => {
    p.p(arch(300, 146, 160, 330), P.caramel);
    p.p(arch(313, 160, 134, 316), '#F8DDB9', flat);
    p.clip(arch(313, 160, 134, 316), () => p.p('M313 150L334 150L334 480L313 480Z', dark(P.wood, 0.25), { line: 0, op: 0.5 }));
    for (const y of [256, 336, 416]) p.rr(308, y, 144, 12, 3, P.wood, flat);
  });
  // Striped roof over the whole back corner
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (S / n) * i;
    const b = a + S / n;
    p.poly([iso(a, 0, T + 34), iso(b, 0, T + 34), iso(b, 56, T - 26), iso(a, 56, T - 26)], i % 2 ? P.white : P.honey, { sh: false, r: 1 });
    p.onL(a, 56, T - 26, () => p.p(`M0 0L${S / n} 0L${S / n} 12C${S / n} 26 0 26 0 12Z`, i % 2 ? P.white : P.honey, flat));
  }
  p.poly([iso(S, 0, T + 34), iso(S, 56, T - 26), iso(S, 56, T - 40), iso(S, 0, T - 34)], dark(P.honey, 0.15), flat);
  nameBoard(p, 34, 238, 306, 70, P.caramel, P.cream, (w, h) => p.text('SUNNY BUNS', w / 2, h / 2, 24, P.choc, { w: 5.6, hop: 0.5 }));
};

const candy = (p: Pen) => {
  shell(p, { frame: P.straw, left: '#FFF3F4', right: '#FFEDF1', ground: '#FFF3E2', slab: '#FBD9A6' });
  leftWall(p, () => stripes(p, S, T, 12, P.pink, 0.75));
  rightWall(p, () => stripes(p, S, T, 12, P.pink, 0.85));
  leftWall(p, () => p.p(`M0 ${T - 60}${waves(0, S, T - 66, 9, 14)}L${S} ${T}L0 ${T}Z`, P.lav, flat));
  rightWall(p, () => p.p(`M0 ${T - 60}${waves(0, S, T - 66, 9, 14)}L${S} ${T}L0 ${T}Z`, P.lav, flat));
  skirting(p, P.straw, 15);
  floor(p, () => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const x = 28 + i * 55.5;
      const y = 28 + j * 55.5;
      if ((i + j) % 2 === 0) p.dot(x, y, 6, P.butter);
    }
    for (let i = 1; i < 9; i++) p.l(`M${i * 55.5} 0L${i * 55.5} ${S}M0 ${i * 55.5}L${S} ${i * 55.5}`, '#F3CDB4', 1.4, 0.7);
  });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) floorHeart(p, 28 + i * 55.5, 28 + j * 55.5, 9, P.straw);
  // A sherbet-coloured stage in the back corner
  p.box(0, 0, 0, 230, 230, 18, { t: P.mint, l: P.aqua, r: dark(P.aqua, 0.12) });
  p.onT(0, 0, 18, () => p.rr(10, 10, 210, 210, 6, light(P.mint, 0.5), { sh: false, line: 1.6 }));
  sunshine(p, P.white);
  leftWall(p, () => {
    door(p, 30, 238, P.lav, P.sky);
    p.heart(86, 332, 17, P.pink, flat);
    // Round porthole window
    p.el(302, 206, 96, 96, P.straw);
    const o = 'M224 206C224 102 380 102 380 206C380 310 224 310 224 206Z';
    p.clip(o, () => view(p, 220, 126, 164, 160));
    p.l(o, INK, 2);
    p.l('M302 130L302 282M226 206L378 206', INK, 10).l('M302 130L302 282M226 206L378 206', P.straw, 6);
    for (let i = 0; i < 8; i++) p.dot(302 + Math.cos((i * Math.PI) / 4) * 87, 206 + Math.sin((i * Math.PI) / 4) * 87, 4.5, P.white);
  });
  // Swags of ribbon along the left wall
  leftWall(p, () => {
    for (let i = 0; i < 3; i++) {
      p.p(`M${i * 166} 0L${(i + 1) * 166} 0C${i * 166 + 140} 78 ${i * 166 + 26} 78 ${i * 166} 0Z`, i % 2 ? P.lav : P.straw, flat);
      p.l(`M${i * 166 + 22} 12C${i * 166 + 50} 48 ${i * 166 + 116} 48 ${i * 166 + 144} 12`, P.white, 2.6, 0.8);
    }
  });
  nameBoard(p, 66, 372, 366, 78, P.rose, P.white, (w, h) => p.text('SUGAR POP', w / 2, h / 2, 34, P.rose, { w: 7.8, edge: 1.8, hop: 0.7, gap: 3.8, colors: [P.rose, P.honey, P.aqua, P.grape, P.blue] }));
  bulbs(p, [P.rose, P.honey, P.leaf, P.blue, P.grape]);
};

const fashion = (p: Pen) => {
  shell(p, { frame: P.grape, left: '#F3ECFB', right: '#EFE6FA', ground: '#F8E3CF', slab: P.wood });
  for (const wall of [leftWall, rightWall])
    wall(p, () => {
      for (let r = 0; r < 9; r++) for (let i = 0; i < 10; i++) {
        const x = 25 + i * 50 + (r % 2) * 25;
        const y = 26 + r * 40;
        if (x < 490) p.p(`M${x} ${y - 7}Q${x + 2} ${y - 2} ${x + 7} ${y}Q${x + 2} ${y + 2} ${x} ${y + 7}Q${x - 2} ${y + 2} ${x - 7} ${y}Q${x - 2} ${y - 2} ${x} ${y - 7}Z`, P.lav, { line: 0 });
      }
    });
  const panel = (x: number, w: number) => p.rr(x + 9, T - 98, w - 18, 70, 8, '#E9F7F0', { sh: false, line: 1.5 });
  dado(p, leftWall, 114, P.mint, P.white, panel, 6);
  dado(p, rightWall, 114, P.mint, P.white, panel, 6);
  skirting(p, P.white, 16);
  // Herringbone boards
  floor(p, () => {
    const a = 27.8;
    p.clip(`M0 0L${S} 0L${S} ${S}L0 ${S}Z`, () => {
      for (let i = -2; i < 19; i++) for (let j = -2; j < 11; j++) {
        const x = i * a;
        const y = j * a * 2 + (i % 2 ? a : 0);
        p.p(i % 2 ? `M${x} ${y}L${x + a} ${y - a}L${x + a} ${y}L${x} ${y + a}Z` : `M${x} ${y - a}L${x + a} ${y}L${x + a} ${y + a}L${x} ${y}Z`, i % 2 ? '#F3D3B4' : '#F8DFC6', { line: 0 });
        p.l(i % 2 ? `M${x} ${y}L${x + a} ${y - a}` : `M${x} ${y - a}L${x + a} ${y}`, '#DDB08C', 1.2, 0.8);
      }
    });
    p.l(`M0 0L${S} 0L${S} ${S}L0 ${S}Z`, INK, 2);
  });
  sunshine(p, P.white);
  // Round catwalk
  const [cx, cy] = iso(170, 170, 0);
  p.p(`M${cx - 168} ${cy - 20}L${cx - 168} ${cy}C${cx - 168} ${cy + 129} ${cx + 168} ${cy + 129} ${cx + 168} ${cy}L${cx + 168} ${cy - 20}Z`, P.straw, flat);
  p.el(cx, cy - 20, 168, 97, P.pink, flat);
  p.el(cx, cy - 20, 146, 84, light(P.pink, 0.55), { sh: false, line: 1.6 });
  for (let i = 0; i < 11; i++) {
    const t = Math.PI * (0.06 + (i / 10) * 0.88);
    p.el(cx - Math.cos(t) * 165, cy - 9 + Math.sin(t) * 95, 5, 5, P.butter, { line: 1.4, sh: false });
  }
  leftWall(p, () => {
    door(p, 30, 240, P.straw, P.sky);
    archWindow(p, 188, 96, 118, 232, P.white, P.honey);
    archWindow(p, 334, 96, 118, 232, P.white, P.honey);
  });
  // Curtained fitting nook in the right wall
  rightWall(p, () => {
    p.p(arch(312, 118, 156, T - 118), P.honey, flat);
    p.p(arch(324, 132, 132, T - 132), P.grape, flat);
    p.p(arch(350, 176, 80, 214), P.honey, flat);
    p.p(arch(358, 184, 64, 198), '#E3F3F9', flat);
    p.shine('M370 300L406 240M372 330L410 266', 5, 0.8);
    p.rr(300, 146, 180, 10, 5, P.honey, flat);
    p.p(`M310 154L388 154C390 236 360 280 346 470L310 470Z`, P.pink, flat);
    p.p(`M470 154L388 154C386 236 418 280 434 470L470 470Z`, P.pink, flat);
    p.l('M328 156C330 260 324 380 322 466M350 156C352 250 336 330 334 466M452 156C450 260 456 380 458 466M430 156C428 250 444 330 446 466', dark(P.pink, 0.3), 1.8);
    p.l('M310 312L361 312M470 312L419 312', INK, 9).l('M310 312L361 312M470 312L419 312', P.honey, 5.5);
  });
  nameBoard(p, 34, 252, 368, 70, P.straw, P.white, (w, h) => p.text('BOUTIQUE', w / 2, h / 2, 27, P.grape, { w: 5.8, edge: 1.5, hop: 0.4, gap: 3.2 }));
};

const DRAW: Record<ShopId, (p: Pen) => void> = { burger, bakery, candy, fashion };

/** Everything inside the room's <svg>, in scene units (0-1000 by 0-1180). */
export function roomBody(shop: ShopId): string {
  const pen = new Pen(`room-${shop}`, false, 1);
  DRAW[shop](pen);
  const edge = polyPath(ROOM_SHAPE, 14);
  return (
    `<path d="${edge}" transform="translate(3 8)" fill="#8A5546" stroke="#8A5546" stroke-width="16" stroke-linejoin="round" opacity=".16"/>` +
    `<path d="${edge}" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round"/>` +
    `<g transform="translate(500 600)" stroke-linecap="round" stroke-linejoin="round">${pen.out.join('')}</g>` +
    `<path d="${edge}" fill="url(#grain)" opacity=".75"/>`
  );
}
export const roomSvg = (shop: ShopId) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ROOM_W} ${ROOM_H}" width="${ROOM_W}" height="${ROOM_H}"><defs>${GRAIN}</defs>${roomBody(shop)}</svg>`;
