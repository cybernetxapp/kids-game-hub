import { dark, INK, light, P, type Pen } from './kit';

/**
 * Small drawings that turn up in lots of stickers: on their own, on a shelf, on a tray or in a paw.
 * Each stands on (0, 0), the middle of its base.
 */
export type Bit = (p: Pen) => void;

/** Runs a drawing twice: as it is and mirrored. */
export function both(p: Pen, fn: (side: 1 | -1) => void) {
  fn(1);
  p.within([-1, 0, 0, 1, 0, 0], () => fn(-1));
}
export const put = (p: Pen, bit: Bit, x: number, y: number, s = 1, deg = 0) => p.at(x, y, s, () => bit(p), deg);

/** Wavy edge from x0 to x1 at height y, dipping by h. Continues a path. */
export function waves(x0: number, x1: number, y: number, h: number, n: number): string {
  const step = (x1 - x0) / n;
  let d = '';
  for (let i = 0; i < n; i++) d += `Q${x0 + step * (i + 0.5)} ${y + h * 2} ${x0 + step * (i + 1)} ${y}`;
  return d;
}

export function speckle(p: Pen, spots: number[][], color: string, r = 1.8) {
  for (const [x, y] of spots) p.dot(x, y, r, color);
}

// ---- Burger shop food ------------------------------------------------------------------------------

export const burger = (layers = 1): Bit => (p) => {
  p.p('M-32 -15L32 -15C34 -4 26 0 0 0C-26 0 -34 -4 -32 -15Z', P.bun);
  let y = -14;
  for (let i = 0; i < layers; i++) {
    p.rr(-35, y - 11, 70, 12, 6, P.choc);
    p.p(`M-34 ${y - 12}L34 ${y - 12}L22 ${y - 8}L13 ${y + 1}L4 ${y - 8}L-14 ${y - 8}L-23 ${y - 2}L-31 ${y - 8}Z`, P.honey, { sh: false });
    y -= 12;
  }
  p.rr(-31, y - 9, 62, 9, 4, P.red);
  p.p(`M-37 ${y - 9}${waves(-37, 37, y - 7, 4, 7)}L36 ${y - 13}L-36 ${y - 13}Z`, P.leaf, { sh: false });
  p.p(`M-35 ${y - 11}C-38 ${y - 38} -18 ${y - 47} 0 ${y - 47}C18 ${y - 47} 38 ${y - 38} 35 ${y - 11}C20 ${y - 7} -20 ${y - 7} -35 ${y - 11}Z`, P.bun);
  p.shine(`M-26 ${y - 26}Q-22 ${y - 36} -12 ${y - 40}`, 3.4, 0.6);
  for (const [x, dy, a] of [[-10, -30, 20], [4, -39, -10], [16, -30, 30], [1, -24, 0], [24, -20, 50], [-20, -19, -30]])
    p.at(x, y + dy, 1, () => p.el(0, 0, 3, 1.8, P.cream, { line: 0.9, cut: false }), a);
};

export const fries = (box: string = P.red, stripe: string = P.white): Bit => (p) => {
  const sticks: number[][] = [[-20, -58, -9], [-12, -68, -4], [-3, -64, 3], [7, -72, -2], [15, -62, 6], [22, -54, 11], [-15, -50, -6], [2, -54, 4], [12, -52, 2]];
  sticks.forEach(([x, y, a], i) => p.at(x, y, 1, () => p.rr(-4, 0, 8, 42, 2, i % 3 === 1 ? P.honey : P.butter, { sh: false }), a));
  p.p('M-27 -40Q0 -26 27 -40L21 -2Q0 3 -21 -2Z', box);
  p.clip('M-27 -40Q0 -26 27 -40L21 -2Q0 3 -21 -2Z', () => {
    for (const x of [-15, 0, 15]) p.p(`M${x - 3.4} -44L${x + 3.4} -44L${x * 0.8 + 3} 4L${x * 0.8 - 3} 4Z`, stripe, { line: 0, op: 0.9 });
  });
  p.l('M-27 -40Q0 -26 27 -40L21 -2Q0 3 -21 -2Z', INK, 2.3);
};

export const hotdog: Bit = (p) => {
  p.p('M-40 -14C-42 -28 42 -28 40 -14C38 2 -38 2 -40 -14Z', P.bun);
  p.p('M-46 -20C-48 -33 48 -33 46 -20C44 -10 -44 -10 -46 -20Z', P.red);
  p.p('M-39 -12C-30 -8 30 -8 39 -12C40 3 -40 3 -39 -12Z', P.bun, { sh: false });
  p.l('M-34 -22Q-28 -28 -22 -22Q-16 -16 -10 -22Q-4 -28 2 -22Q8 -16 14 -22Q20 -28 26 -22Q30 -18 34 -22', P.butter, 4);
};

export const pizza: Bit = (p) => {
  p.p('M-34 -58Q0 -76 34 -58L3 -2Q0 2 -3 -2Z', P.honey);
  p.p('M-37 -56Q-40 -68 -28 -70Q0 -82 28 -70Q40 -68 37 -56Q0 -72 -37 -56Z', P.bun);
  p.p('M-22 -55Q-22 -42 -17 -42Q-13 -42 -13 -52Z', P.butter, { line: 0 });
  for (const [x, y] of [[-10, -48], [13, -50], [2, -28]]) {
    p.el(x, y, 7.5, 7, P.red, { line: 1.6 });
    p.dot(x - 2, y - 2, 1.4, P.pink);
  }
  p.p('M4 -56Q10 -62 12 -56Q8 -52 4 -56Z', P.leaf, { line: 1.2 });
  p.p('M-6 -34Q-12 -36 -12 -30Q-8 -28 -6 -34Z', P.leaf, { line: 1.2 });
};

export const nuggets: Bit = (p) => {
  for (const [x, y, a] of [[-16, -40, -10], [14, -42, 14], [-2, -50, 0], [-20, -30, 8], [18, -30, -8]])
    p.at(x, y, 1, () => {
      p.p('M-13 0C-15 -10 -4 -12 2 -10C12 -13 16 -4 13 3C10 11 -11 11 -13 0Z', P.bun);
      p.l('M-5 -3L-3 -2M4 -4L6 -3M1 3L3 3', P.caramel, 1.8);
    }, a);
  p.p('M-34 -32L34 -32L26 -2Q0 3 -26 -2Z', P.white);
  p.clip('M-34 -32L34 -32L26 -2Q0 3 -26 -2Z', () => {
    for (let x = -28; x < 34; x += 14) p.p(`M${x} -34L${x + 7} -34L${(x + 7) * 0.78} 4L${x * 0.78} 4Z`, P.straw, { line: 0 });
  });
  p.l('M-34 -32L34 -32L26 -2Q0 3 -26 -2Z', INK, 2.3);
};

export const onionRings: Bit = (p) => {
  p.el(0, -7, 36, 11, P.sky);
  p.el(0, -10, 27, 7, P.white, { line: 1.4 });
  const ring = (x: number, y: number, s: number) => {
    p.p(`M${x - 17 * s} ${y}C${x - 17 * s} ${y - 13 * s} ${x + 17 * s} ${y - 13 * s} ${x + 17 * s} ${y}C${x + 17 * s} ${y + 13 * s} ${x - 17 * s} ${y + 13 * s} ${x - 17 * s} ${y}Z`, P.bun);
    p.el(x, y, 8 * s, 4 * s, dark(P.bun, 0.35), { sh: false, cut: false });
  };
  ring(-12, -14, 1);
  ring(13, -15, 1);
  ring(1, -25, 1);
  ring(-1, -36, 0.85);
};

export const taco: Bit = (p) => {
  p.p('M-36 -12C-34 -48 28 -56 38 -14Q34 -6 26 -4Z', dark(P.honey, 0.12));
  p.p(`M-34 -16Q-34 -32 -24 -34Q-22 -46 -10 -44Q-2 -54 8 -46Q20 -48 24 -36Q34 -32 34 -16Z`, P.leaf);
  for (const [x, y] of [[-18, -32], [0, -39], [17, -33]]) p.el(x, y, 6, 5, P.red, { line: 1.4 });
  p.p('M-38 -8C-36 -44 24 -48 34 -8Q0 4 -38 -8Z', P.butter);
  p.l('M-20 -20L-18 -19M-4 -26L-2 -25M10 -18L12 -17M-8 -13L-6 -12', P.caramel, 2);
};

// ---- Bakery --------------------------------------------------------------------------------------

export const berry: Bit = (p) => {
  p.p('M0 0C-11 -6 -12 -19 -5 -20Q0 -21 5 -20C12 -19 11 -6 0 0Z', P.red);
  p.p('M-7 -19L-3 -21L0 -26L3 -21L7 -19Q0 -15 -7 -19Z', P.leaf, { line: 1.3 });
  speckle(p, [[-4, -13], [3, -14], [0, -8]], P.butter, 1);
};
export const cherry: Bit = (p) => {
  p.wire('M0 -10Q2 -20 9 -22', INK, 2);
  p.el(0, -7, 7.5, 7, P.red);
  p.shine('M-3.5 -9L-2.5 -11', 2);
};

export const cupcake = (cup: string, icing: string, top: Bit = cherry, sprinkle: string = P.white): Bit => (p) => {
  p.p('M-22 -28L22 -28L16 -2Q0 3 -16 -2Z', cup);
  p.l('M-13 -26L-10 -1M-4 -26L-3 0M5 -26L4 0M14 -26L11 -1', dark(cup, 0.35), 1.6);
  p.p('M-27 -30C-32 -40 -22 -44 -18 -43C-22 -54 -10 -58 -7 -56C-6 -66 8 -66 8 -56C18 -58 22 -48 18 -43C28 -44 32 -34 27 -30C18 -24 -18 -24 -27 -30Z', icing);
  p.l('M-18 -43Q-4 -36 16 -43M-8 -56Q0 -51 8 -56', dark(icing, 0.3), 1.6);
  for (const [x, y, a] of [[-16, -35, 30], [-4, -46, -20], [9, -49, 40], [17, -35, -30], [3, -33, 10], [-9, -51, 70]])
    p.at(x, y, 1, () => p.rr(-2.4, -1, 4.8, 2.2, 1, sprinkle, { line: 0 }), a);
  put(p, top, 0, -59, 0.95);
};

/** A round cake, optionally with a slice of icing dripping down. */
export const cake = (sponge: string, icing: string, top: Bit, layers = 1): Bit => (p) => {
  p.el(0, -4, 46, 15, P.white);
  p.p('M-46 -4C-46 16 46 16 46 -4C46 4 40 10 34 10', P.white, { line: 0, op: 0 });
  let y = -8;
  let r = 37;
  for (let i = 0; i < layers; i++) {
    const h = 28;
    p.cyl(0, y, r, h, sponge);
    p.p(`M${-r} ${y - h}C${-r} ${y - h - r * 0.66} ${r} ${y - h - r * 0.66} ${r} ${y - h}L${r} ${y - h + 8}${waves(r, -r, y - h + 11, 6, 5)}Z`, icing);
    p.el(0, y - h - 1, r - 5, r * 0.38, light(icing, 0.35), { line: 0 });
    const beads = Math.round(r / 5);
    for (let k = 0; k <= beads; k++) {
      const a = Math.PI * (k / beads);
      p.dot(-Math.cos(a) * (r - 1), y + Math.sin(a) * r * 0.42 - 1, 3, P.white);
    }
    y -= h + 2;
    r *= 0.68;
  }
  put(p, top, 0, y + 1, 1);
};

export const cakeSlice: Bit = (p) => {
  p.p('M-34 -34L22 -44L34 -30L34 -4L-34 -2Z', P.cream);
  p.p('M-34 -22L34 -20L34 -14L-34 -14Z', P.straw, { sh: false, line: 1.5 });
  p.p('M-34 -36Q-10 -52 18 -50Q34 -46 35 -32L-34 -30Z', P.pink);
  p.p(`M-34 -32${waves(-34, 35, -31, 4, 5)}L35 -36L-34 -37Z`, P.pink, { line: 0 });
  put(p, berry, 14, -43, 1);
};

export const croissant: Bit = (p) => {
  p.p('M-40 -8C-44 -20 -30 -30 -22 -30C-10 -42 12 -42 22 -30C32 -30 44 -20 40 -8C36 0 26 -6 22 -10C10 -16 -10 -16 -22 -10C-26 -6 -36 0 -40 -8Z', P.bun);
  p.l('M-24 -30Q-28 -20 -22 -11M-9 -38Q-14 -26 -9 -15M9 -38Q14 -26 9 -15M24 -30Q28 -20 22 -11', dark(P.bun, 0.45), 2);
  p.shine('M-4 -33Q0 -35 5 -33M-20 -26L-17 -28', 2.6, 0.6);
};

export const loaf: Bit = (p) => {
  p.p('M-34 -4C-40 -10 -36 -26 -38 -30C-40 -46 38 -46 38 -30C36 -24 40 -10 34 -4Q0 2 -34 -4Z', P.bun);
  p.l('M-18 -36Q-12 -30 -16 -22M0 -38Q6 -31 2 -23M18 -36Q24 -30 20 -22', P.cream, 4);
  p.shine('M-30 -30Q-28 -35 -24 -36', 3, 0.5);
};

export const donut = (icing: string, sprinkle: string[] = [P.white, P.butter, P.sky]): Bit => (p) => {
  p.el(0, -26, 31, 27, P.bun);
  p.p('M-28 -26C-30 -52 30 -52 28 -26C28 -14 20 -18 16 -10C10 -4 4 -14 -2 -8C-10 0 -14 -12 -20 -12C-26 -14 -28 -20 -28 -26Z', icing);
  p.el(0, -28, 9.5, 8, dark(P.bun, 0.35), { sh: false, cut: false });
  p.el(0, -26.6, 7.5, 5.6, P.cream, { line: 0 });
  [[-18, -32, 20], [-10, -42, -40], [4, -44, 10], [16, -38, 50], [20, -26, -20], [-19, -21, 70], [12, -16, 20], [-7, -15, -30]].forEach(([x, y, a], i) =>
    p.at(x, y, 1, () => p.rr(-3, -1.3, 6, 2.6, 1.3, sprinkle[i % sprinkle.length], { line: 0 }), a),
  );
};

export const macaron = (c: string): Bit => (p) => {
  p.rr(-17, -12, 34, 11, 5, c);
  p.rr(-15, -16, 30, 6, 2.5, P.white, { sh: false });
  p.p('M-18 -15C-19 -32 19 -32 18 -15Q0 -11 -18 -15Z', c);
  p.shine('M-11 -23Q-8 -26 -4 -26', 2.4, 0.7);
};

export const cookie: Bit = (p) => {
  p.el(0, -17, 18, 17, P.bun);
  for (const [x, y] of [[-7, -23], [5, -26], [9, -14], [-3, -12], [-11, -13], [1, -19]]) p.el(x, y, 2.8, 2.5, P.cocoa, { line: 0 });
};

export const pretzel: Bit = (p) => {
  p.tube('M-10 -6C-30 -14 -36 -46 -14 -48C4 -48 6 -20 18 -8M10 -6C30 -14 36 -46 14 -48C-4 -48 -6 -20 -18 -8', P.bun, 9);
  speckle(p, [[-24, -34], [-14, -48], [14, -48], [24, -34], [0, -30], [-19, -18], [19, -18]], P.white, 1.6);
};

export const baguettes: Bit = (p) => {
  for (const [x, a, c] of [[-14, -16, P.bun], [0, 2, P.caramel], [14, 18, P.bun]] as const)
    p.at(x, -20, 1, () => {
      p.rr(-8, -66, 16, 72, 8, c);
      p.l('M-4 -54L4 -50M-4 -42L4 -38M-4 -30L4 -26', P.cream, 2.8);
    }, a);
  p.p('M-30 -36L30 -36L24 -3Q0 3 -24 -3Z', P.wood);
  p.l('M-28 -26L28 -26M-26 -14L26 -14M-16 -36L-13 0M0 -36L0 1M16 -36L13 0', dark(P.wood, 0.4), 1.6);
  p.rr(-33, -40, 66, 9, 4, P.wood);
};

// ---- Sweets --------------------------------------------------------------------------------------

export const lolly = (c: string, swirl: string = P.white, bow: string | null = P.straw, stick = 52): Bit => (p) => {
  p.tube(`M0 0L0 ${-stick}`, P.white, 4);
  p.el(0, -stick - 20, 24, 24, c);
  p.l(`M0 ${-stick - 20}C6 ${-stick - 28} 12 ${-stick - 14} 0 ${-stick - 10}C-14 ${-stick - 8} -16 ${-stick - 30} 0 ${-stick - 34}C18 ${-stick - 36} 24 ${-stick - 12} 10 ${-stick - 3}`, swirl, 4.4);
  p.shine(`M-17 ${-stick - 26}Q-15 ${-stick - 33} -9 ${-stick - 37}`, 2.6, 0.7);
  if (bow) put(p, bowtie(bow), 0, -stick + 10, 0.62);
};

export const bowtie = (c: string): Bit => (p) => {
  both(p, () => {
    p.p('M2 0C10 -14 24 -16 24 -8C26 0 26 6 22 10C14 12 8 8 2 0Z', c);
    p.l('M8 0L16 -2', dark(c, 0.4), 1.5);
  });
  p.el(0, 0, 5.5, 6, c);
};

export const sweet = (c: string, stripe: string = P.white): Bit => (p) => {
  both(p, () => {
    p.p('M12 -10L27 -20Q25 -10 27 -1Z', light(c, 0.4));
    p.l('M16 -10L23 -13M16 -9L23 -6', dark(c, 0.35), 1.3);
  });
  p.el(0, -10, 16, 11, c);
  p.l('M-6 -19Q-1 -10 -6 -1M4 -20Q9 -10 4 0', stripe, 3.4);
  p.l('M-16 -10C-16 -24 16 -24 16 -10C16 4 -16 4 -16 -10', INK, 2.1);
};

const SWEETIES = [P.rose, P.honey, P.aqua, P.blue, P.grape, P.apricot];
/** A heap of little round sweets inside a clip. */
function heap(p: Pen, x0: number, x1: number, y0: number, y1: number, colors: string[], r = 6) {
  let i = 0;
  let row = 0;
  for (let y = y1; y > y0; y -= r * 1.45, row++)
    for (let x = x0 + (row % 2 ? r : 0); x <= x1; x += r * 1.95) p.el(x, y, r, r * 0.94, colors[(i++ * 5 + row) % colors.length], { line: 1.3, sh: false });
}

export const jar = (lid: string, colors: string[] = SWEETIES, label = true): Bit => (p) => {
  const glass = 'M-22 -58C-30 -54 -30 -46 -30 -40L-29 -8Q-28 0 -18 0L18 0Q28 0 29 -8L30 -40C30 -46 30 -54 22 -58Z';
  p.p(glass, '#EEF8FB');
  p.clip(glass, () => heap(p, -26, 28, -44, -6, colors));
  p.l(glass, INK, 2.3);
  p.shine('M-22 -46L-22 -20', 4, 0.75);
  p.rr(-25, -68, 50, 13, 5, lid);
  p.el(0, -72, 7, 5.5, lid);
  if (label) {
    p.rr(-13, -34, 26, 19, 4, P.cream);
    p.heart(0, -25, 5, P.rose, { line: 0 });
  }
};

export const gummies: Bit = (p) => {
  const bear = (x: number, y: number, c: string, a: number) =>
    p.at(x, y, 0.86, () => {
      both(p, () => {
        p.el(6, -25, 4, 4, c, { sh: false });
        p.el(9, -9, 4, 5, c, { sh: false });
        p.el(6, -1, 5, 4, c, { sh: false });
      });
      p.el(0, -8, 9, 10, c);
      p.el(0, -20, 9, 8, c);
      p.dot(-3, -20, 1.2, INK);
      p.dot(3, -20, 1.2, INK);
    }, a);
  bear(-18, -20, P.red, -16);
  bear(18, -20, P.leaf, 16);
  bear(0, -27, P.honey, 0);
  p.p('M-36 -24L36 -24Q32 0 0 0Q-32 0 -36 -24Z', P.sky);
  p.rr(-39, -29, 78, 9, 4, light(P.sky));
  p.heart(0, -11, 6, P.white, { line: 0 });
};

export const chocolates: Bit = (p) => {
  p.p('M-40 -34L-34 -62Q0 -68 34 -62L40 -34Z', P.straw);
  p.heart(0, -50, 7, P.white, { line: 0 });
  p.p('M-42 -34L42 -34L36 -2Q0 2 -36 -2Z', P.rose);
  p.p('M-36 -31L36 -31L32 -7Q0 -4 -32 -7Z', P.cream, { sh: false });
  [[-22, P.cocoa], [0, P.choc], [22, P.cocoa]].forEach(([x, c]) => {
    p.rr(Number(x) - 9, -29, 18, 10, 4, String(c), { line: 1.5 });
    p.rr(Number(x) - 8, -17, 16, 9, 4, c === P.choc ? P.cocoa : P.cream, { line: 1.5 });
    p.l(`M${Number(x) - 5} -25L${Number(x) + 5} -23`, P.pink, 1.8);
  });
};

export const cottonCandy: Bit = (p) => {
  p.p('M-9 -34L9 -34L2 0Q0 2 -2 0Z', P.white);
  p.l('M-6 -24L5 -28M-4 -13L4 -17', P.straw, 2.4);
  p.p('M-10 -32C-30 -28 -36 -44 -26 -52C-34 -66 -18 -76 -10 -72C-4 -84 14 -82 16 -72C30 -74 36 -58 27 -51C36 -40 26 -28 10 -32C4 -28 -4 -28 -10 -32Z', P.pink);
  p.l('M-18 -52Q-12 -60 -4 -55M4 -66Q12 -68 14 -60M-4 -40Q6 -36 14 -43', P.rose, 2, 0.8);
  p.shine('M-18 -64Q-14 -69 -9 -69', 3.5, 0.8);
};

export const candyCane: Bit = (p) => {
  const d = 'M6 0L6 -50C6 -72 -24 -72 -24 -50L-24 -46';
  p.tube(d, P.white, 11);
  p.l('M1 -8L11 -14M1 -22L11 -28M1 -36L11 -42M2 -51L11 -56M-6 -67L-3 -57M-22 -61L-14 -55M-29 -49L-19 -49', P.rose, 5);
};

export const iceCream = (a: string, b: string): Bit => (p) => {
  p.p('M-17 -40L17 -40L2 -1Q0 1 -2 -1Z', P.bun);
  p.l('M-11 -38L4 -8M-1 -38L8 -20M11 -38L-4 -8M1 -38L-8 -20', dark(P.bun, 0.45), 1.5);
  p.el(0, -66, 16, 15, b);
  p.p('M-21 -42C-24 -62 24 -62 21 -42Q16 -34 10 -40Q4 -32 -2 -40Q-10 -32 -14 -40Q-20 -36 -21 -42Z', a);
  put(p, cherry, 0, -78, 0.85);
  speckle(p, [[-8, -68], [5, -72], [8, -62], [-4, -61]], P.white, 1.5);
};

// ---- Drinks -------------------------------------------------------------------------------------

export const cola: Bit = (p) => {
  p.tube('M4 -56L10 -88L22 -92', P.sky, 5);
  p.p('M-23 -56L23 -56L17 -2Q0 3 -17 -2Z', P.red);
  p.p('M-21.5 -40Q-8 -32 0 -38Q10 -44 21.5 -37L19 -18Q8 -24 0 -19Q-10 -13 -19 -20Z', P.white, { line: 0 });
  p.l('M-23 -56L23 -56L17 -2Q0 3 -17 -2Z', INK, 2.3);
  p.rr(-27, -64, 54, 10, 5, light(P.red, 0.25));
  p.shine('M-15 -50L-13 -32', 3, 0.5);
};

export const milkshake = (c: string, straw: string, top: Bit = cherry): Bit => (p) => {
  p.tube('M8 -66L18 -104', straw, 5.5);
  p.l('M9 -74L15 -73M12 -85L17 -83M15 -96L20 -94', P.white, 2.4);
  p.p('M-24 -62L24 -62C22 -34 14 -24 8 -18L8 -10L16 -4Q18 0 12 0L-12 0Q-18 0 -16 -4L-8 -10L-8 -18C-14 -24 -22 -34 -24 -62Z', c);
  p.p('M-22 -56L22 -56L20 -44Q0 -36 -20 -44Z', light(c, 0.6), { line: 0 });
  p.p('M-26 -62C-30 -74 -18 -80 -12 -76C-8 -88 10 -88 12 -76C22 -80 30 -72 26 -62Q0 -54 -26 -62Z', P.white);
  p.l('M-12 -75Q-6 -68 2 -72', P.beige, 2);
  put(p, top, -4, -81, 0.95);
  p.shine('M-16 -50Q-14 -36 -9 -28', 3, 0.7);
};

export const teacup = (c: string, tea = '#D99A6C'): Bit => (p) => {
  p.el(0, -5, 34, 9, light(c, 0.4));
  p.tube('M22 -30C38 -34 38 -12 18 -13', c, 5);
  p.p('M-24 -36L24 -36C24 -14 14 -5 0 -5C-14 -5 -24 -14 -24 -36Z', c);
  p.el(0, -36, 24, 7, P.white, { sh: false });
  p.el(0, -35.5, 18, 4.4, tea, { line: 1.3, sh: false });
  p.heart(0, -20, 5, P.white, { line: 0 });
};

export const steam = (p: Pen, x: number, y: number) => p.l(`M${x - 8} ${y}Q${x - 13} ${y - 7} ${x - 8} ${y - 13}M${x + 6} ${y - 2}Q${x + 1} ${y - 9} ${x + 6} ${y - 17}`, '#E3CDBF', 2.6);

export const coffee: Bit = (p) => {
  p.p('M-21 -58L21 -58L16 -2Q0 3 -16 -2Z', P.white);
  p.p('M-20 -42L20 -42L17.4 -16L-17.4 -16Z', P.caramel, { sh: false });
  p.heart(0, -28, 7, P.cream, { line: 0 });
  p.rr(-25, -67, 50, 11, 4, P.choc);
  p.rr(-19, -74, 38, 9, 4, P.choc);
};

export const bubbleTea = (c: string): Bit => (p) => {
  p.tube('M3 -60L9 -98', P.rose, 7);
  p.p('M-23 -60L23 -60L18 -2Q0 3 -18 -2Z', c);
  p.p('M-23 -60L23 -60L22 -48Q0 -40 -22 -48Z', light(c, 0.65), { line: 0 });
  for (const [x, y] of [[-12, -6], [-4, -7], [4, -5], [12, -7], [-8, -13], [0, -14], [8, -13], [-13, -20], [12, -21]]) p.dot(x, y, 3.6, P.cocoa);
  p.p('M-27 -58C-26 -76 26 -76 27 -58Z', '#EEF8FB', { sh: false });
  p.rr(-28, -61, 56, 7, 3.5, P.white, { sh: false });
  both(p, () => p.dot(7, -33, 1.8, INK));
  p.l('M-3 -30Q0 -27 3 -30', INK, 1.6);
};

export const juice = (c: string, fruit: Bit): Bit => (p) => {
  p.tube('M6 -46L13 -82', P.rose, 4.6);
  p.p('M-19 -56L19 -56L16 -2Q0 2 -16 -2Z', '#F1F9FB');
  p.p('M-17.6 -43L17.6 -43L15 -5Q0 -2 -15 -5Z', c, { line: 0 });
  p.l('M-19 -56L19 -56L16 -2Q0 2 -16 -2Z', INK, 2.3);
  put(p, fruit, -17, -46, 1);
  p.shine('M10 -38L9 -18', 3, 0.7);
};
export const lemonSlice: Bit = (p) => {
  p.el(0, -10, 13, 13, P.honey);
  p.el(0, -10, 9.5, 9.5, P.butter, { line: 0 });
  p.l('M0 -19L0 -1M-8 -14L8 -6M-8 -6L8 -14', P.white, 1.6);
};

export const milk: Bit = (p) => {
  p.p('M-10 -66L10 -66L10 -54C20 -48 21 -42 21 -34L21 -6Q20 0 14 0L-14 0Q-20 0 -21 -6L-21 -34C-21 -42 -20 -48 -10 -54Z', P.white);
  p.rr(-13, -73, 26, 11, 4, P.blue);
  p.rr(-20, -34, 40, 20, 2, P.sky, { sh: false, line: 1.5 });
  p.p('M-10 -20C-12 -30 -2 -31 0 -27C4 -32 13 -28 10 -21C8 -16 -8 -15 -10 -20Z', P.choc, { line: 0 });
};

// ---- Plants -------------------------------------------------------------------------------------

export const pot = (c: string, band: string = light(c)): Bit => (p) => {
  p.p('M-22 -28L22 -28L16 -2Q0 3 -16 -2Z', c);
  p.l('M-18 -15Q-13 -10 -8 -15Q-3 -20 2 -15Q7 -10 12 -15L17 -17', P.white, 2.4);
  p.rr(-26, -36, 52, 11, 4, band);
};
export const leaf = (p: Pen, x: number, y: number, len: number, wide: number, deg: number, c: string = P.leaf) =>
  p.at(x, y, 1, () => {
    p.p(`M0 0C${-wide} ${-len * 0.3} ${-wide} ${-len * 0.75} 0 ${-len}C${wide} ${-len * 0.75} ${wide} ${-len * 0.3} 0 0Z`, c);
    p.l(`M0 -2L0 ${-len * 0.82}M0 ${-len * 0.35}L${wide * 0.4} ${-len * 0.5}M0 ${-len * 0.35}L${-wide * 0.4} ${-len * 0.5}`, dark(c, 0.35), 1.4);
  }, deg);

export const flower = (c: string, eye: string = P.honey, r = 9): Bit => (p) => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    p.el(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.6, r * 0.6, c, { line: 1.5, sh: false });
  }
  p.dot(0, 0, r * 0.66, c);
  p.el(0, 0, r * 0.4, r * 0.4, eye, { line: 1.1, sh: false });
};
export const rose = (c: string): Bit => (p) => {
  p.el(0, 0, 10, 9.5, c);
  p.l('M-1 0C2 -4 5 0 1 3C-5 5 -7 -3 -2 -6C4 -8 9 -3 7 3', dark(c, 0.45), 1.6);
};

// ---- Things to carry ----------------------------------------------------------------------------

export const shoppingBag = (c: string, mark: 'heart' | 'star' | 'dots' = 'heart'): Bit => (p) => {
  p.tube('M-10 -42C-10 -60 10 -60 10 -42', dark(c, 0.3), 3, { cut: true });
  p.p('M-22 -44L22 -44L25 -2Q0 2 -25 -2Z', c);
  p.p('M-22 -44L22 -44L22.6 -36L-22.6 -36Z', light(c, 0.55), { line: 0 });
  if (mark === 'heart') p.heart(0, -20, 9, P.white, { line: 0 });
  else if (mark === 'star') p.star(0, -20, 11, P.white, { line: 0 });
  else speckle(p, [[-14, -26], [0, -26], [14, -26], [-7, -15], [7, -15], [-15, -8], [0, -6], [15, -8]], P.white, 2.6);
};
export const basket = (fill: Bit): Bit => (p) => {
  p.tube('M-24 -24C-24 -64 24 -64 24 -24', P.caramel, 4.5);
  put(p, fill, 0, -18, 1);
  p.p('M-30 -26L30 -26L23 -2Q0 3 -23 -2Z', P.wood);
  p.l('M-28 -15L28 -15M-18 -26L-14 0M-6 -26L-5 1M6 -26L5 1M18 -26L14 0', dark(P.wood, 0.4), 1.6);
  p.rr(-33, -30, 66, 8, 4, P.caramel);
};
export const gift = (c: string, ribbon: string): Bit => (p) => {
  p.rr(-25, -38, 50, 38, 4, c);
  p.p('M-6 -38L6 -38L6 0L-6 0Z', ribbon, { sh: false, line: 1.5, cut: false });
  p.rr(-29, -48, 58, 14, 4, light(c, 0.25));
  p.p('M-6 -48L6 -48L6 -34L-6 -34Z', ribbon, { sh: false, line: 1.5, cut: false });
  put(p, bowtie(ribbon), 0, -53, 0.72);
};
export const balloon = (c: string): Bit => (p) => {
  p.wire('M0 0Q6 -18 0 -34Q-4 -44 0 -54', INK, 1.8);
  p.p('M-5 -52L5 -52L0 -60Z', c);
  p.p('M0 -57C-22 -62 -28 -84 -20 -98C-12 -112 12 -112 20 -98C28 -84 22 -62 0 -57Z', c);
  p.shine('M-13 -88Q-12 -97 -5 -101', 4, 0.8);
};

/** Shape carried by several stickers: a hanging dress. */
export const dress = (c: string, trim: string = P.white, spots = true): Bit => (p) => {
  p.p('M-12 -84L-4 -82Q0 -77 4 -82L12 -84L22 -72L14 -64L13 -50C20 -34 28 -18 32 -6Q0 6 -32 -6C-28 -18 -20 -34 -13 -50L-14 -64L-22 -72Z', c);
  if (spots) speckle(p, [[-8, -34], [6, -38], [15, -24], [-16, -20], [0, -22], [8, -11], [-9, -9]], trim, 2.4);
  p.l(`M-29 -10${waves(-29, 29, -10, 3, 6)}`, trim, 3);
  p.p('M-14 -56L14 -56L13.4 -49L-13.4 -49Z', dark(c, 0.25), { line: 1.5, sh: false });
  put(p, bowtie(dark(c, 0.25)), 0, -52, 0.4);
};
export const hanger = (p: Pen, y = -84) => {
  p.wire(`M0 ${y - 4}L0 ${y - 9}C6 ${y - 11} 6 ${y - 19} 0 ${y - 19}C-4 ${y - 19} -5 ${y - 16} -4 ${y - 14}M-15 ${y + 2}L0 ${y - 5}L15 ${y + 2}`, INK, 2.4);
};
