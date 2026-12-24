import { bowtie, both, flower, put, speckle, type Bit } from './bits';
import { dark, INK, light, P, type Pen } from './kit';

/** The shop animals: big round heads, tiny bodies, dot eyes and rosy cheeks. Feet stand on (0, 0). */

export type Kind = 'cat' | 'rabbit' | 'bear' | 'hamster' | 'dog' | 'fox' | 'mouse' | 'panda' | 'unicorn';
export interface Look {
  kind: Kind;
  fur: string;
  /** Patch, mask or inner colour. */
  fur2?: string;
  patch?: 'eye' | 'ears' | 'none';
  wear?: Bit;
  /** Sleeve colour, if the outfit has sleeves. */
  sleeve?: string;
  hat?: Bit;
  hold?: Bit;
  pose?: 'stand' | 'wave' | 'cheer';
  eyes?: 'dot' | 'happy' | 'glasses';
}

const HEAD = 'M0 -110C24 -110 39 -97 39 -78C39 -58 23 -49 0 -49C-23 -49 -39 -58 -39 -78C-39 -97 -24 -110 0 -110Z';
const BODY = 'M-15 -54C-24 -36 -27 -5 -15 -4L15 -4C27 -5 24 -36 15 -54Z';
const SOOT = '#8B7178';

export const animal = (o: Look): Bit => (p) => {
  const { kind, fur } = o;
  const fur2 = o.fur2 ?? light(fur, 0.6);
  const limb = kind === 'panda' ? SOOT : fur;
  tail(p, kind, fur, fur2);
  if (kind !== 'dog') ears(p, kind, fur, fur2, o.patch);
  both(p, () => p.el(11, -5, 10, 6.5, limb));
  p.p(BODY, fur);
  if (kind !== 'panda') p.el(0, -22, 13, 15, light(fur, 0.7), { line: 0 });
  o.wear?.(p);
  const arm = (x: number, y: number, deg: number) => p.at(x, y, 1, () => p.el(0, 0, 6.8, 11.5, o.sleeve ?? limb), deg);
  const paw = (x: number, y: number) => o.sleeve && p.el(x, y, 5.6, 5, limb, { sh: false });
  const pose = o.pose ?? 'stand';
  if (!o.hold && pose !== 'cheer') {
    arm(-22, -36, 24);
    paw(-26, -28);
  }
  if (!o.hold && pose === 'stand') {
    arm(22, -36, -24);
    paw(26, -28);
  }

  p.p(HEAD, fur);
  if (o.patch === 'eye') p.clip(HEAD, () => p.p('M4 -114L44 -114L44 -80C34 -66 14 -70 9 -84C6 -94 2 -100 4 -114Z', fur2, { line: 0 }));
  if (kind === 'fox') p.clip(HEAD, () => p.p('M-42 -74C-26 -78 -12 -74 0 -84C12 -74 26 -78 42 -74L42 -44L-42 -44Z', P.white, { line: 0 }));
  if (kind === 'hamster') p.clip(HEAD, () => {
    p.p('M-42 -80C-30 -82 -14 -74 0 -78C14 -74 30 -82 42 -80L42 -44L-42 -44Z', P.white, { line: 0 });
    p.p('M-5 -114L5 -114L3 -86Q0 -82 -3 -86Z', dark(fur, 0.3), { line: 0 });
  });
  if (kind === 'panda') both(p, () => p.at(15, -76, 1, () => p.el(0, 0, 8.5, 10.5, SOOT, { line: 0 }), -24));
  p.l(HEAD, INK, 2.3);
  if (kind === 'dog') ears(p, kind, fur, fur2, o.patch);
  if (kind === 'unicorn') mane(p);

  const eye = kind === 'panda' ? P.white : '#5C3A2E';
  if (o.eyes === 'happy') p.l('M-19 -74Q-15 -80 -10 -74M10 -74Q15 -80 19 -74', eye, 2.5);
  else both(p, () => {
    p.el(14.5, -75, 2.9, 3.8, eye, { line: 0 });
    p.dot(13.6, -76.6, 1, kind === 'panda' ? SOOT : P.white);
  });
  if (o.eyes === 'glasses') {
    both(p, () => p.l('M5 -75C5 -86 24 -86 24 -75C24 -64 5 -64 5 -75', P.choc, 2.2));
    p.l('M-5 -76Q0 -79 5 -76', P.choc, 2.2);
  }
  both(p, () => p.el(25, -66, 6.4, 4, '#FF9DAE', { line: 0, op: 0.7 }));
  if (kind === 'bear' || kind === 'dog') p.el(0, -65, 11, 8, light(fur, 0.75), { line: 0 });
  p.p('M-3.4 -70.5Q0 -72.5 3.4 -70.5Q2.6 -67 0 -66.4Q-2.6 -67 -3.4 -70.5Z', kind === 'cat' || kind === 'rabbit' || kind === 'mouse' ? '#F08D92' : '#6B4438', { line: 0 });
  p.l('M-6 -64.5Q-3 -60.5 0 -64.5Q3 -60.5 6 -64.5', '#6B4438', 1.7);
  if (kind === 'cat' || kind === 'fox' || kind === 'mouse') both(p, () => p.wire('M33 -71L43 -73M33 -66L42 -65', '#9A7668', 1.3));

  o.hat?.(p);
  if (o.hold) {
    p.at(0, -16, 1, () => o.hold!(p));
    arm(-15, -36, 62);
    arm(15, -36, -62);
  }
  if (pose !== 'stand' && !o.hold) {
    arm(30, -52, 38);
    paw(35, -60);
    if (pose === 'cheer') {
      arm(-30, -52, -38);
      paw(-35, -60);
    }
  }
};

function ears(p: Pen, kind: Kind, fur: string, fur2: string, patch?: Look['patch']) {
  const inner = '#FFBFC8';
  both(p, (side) => {
    const c = patch === 'ears' || (patch === 'eye' && side === 1) ? fur2 : fur;
    switch (kind) {
      case 'cat':
        p.p('M8 -104L27 -121Q32 -124 33 -118L37 -84Z', c);
        p.p('M19 -107L28 -114L31 -97Z', inner, { line: 0 });
        break;
      case 'fox':
        p.p('M8 -104L30 -128Q35 -131 36 -125L38 -84Z', c);
        p.p('M25 -122.5L30 -128Q35 -131 36 -125L36.6 -115Q30 -119 25 -122.5Z', P.cocoa, { line: 1.2, sh: false });
        p.p('M20 -106L30 -114L32 -97Z', P.cream, { line: 0 });
        break;
      case 'rabbit':
      case 'unicorn':
        if (kind === 'rabbit')
          p.at(16, -124, 1, () => {
            p.el(0, 0, 10.5, 28, c);
            p.el(0, 3, 5, 19, inner, { line: 0 });
          }, side === 1 ? 12 : 8);
        else {
          p.p('M12 -104L26 -122Q31 -124 32 -118L33 -92Z', c);
          p.p('M20 -106L27 -114L29 -100Z', inner, { line: 0 });
        }
        break;
      case 'mouse':
        p.el(29, -106, 17.5, 17, c);
        p.el(29, -105, 11, 10.5, inner, { line: 0 });
        break;
      case 'dog':
        p.p('M20 -106C36 -112 48 -92 47 -74C46 -60 34 -60 32 -72C30 -84 26 -92 20 -106Z', fur2);
        break;
      default: {
        const r = kind === 'hamster' ? 11 : 13.5;
        p.el(27, -102, r, r, kind === 'panda' ? SOOT : c);
        if (kind !== 'panda') p.el(27, -101, r * 0.55, r * 0.55, kind === 'hamster' ? inner : fur2, { line: 0 });
      }
    }
  });
}

function tail(p: Pen, kind: Kind, fur: string, fur2: string) {
  if (kind === 'cat') p.tube('M16 -12C38 -10 40 -26 33 -36', fur, 8);
  if (kind === 'mouse') p.tube('M14 -8C34 -4 34 -20 46 -20', '#FFBFC8', 3.4);
  if (kind === 'fox') {
    p.p('M12 -10C24 -2 52 -8 50 -34C48 -46 40 -46 36 -38C32 -26 22 -26 14 -24Z', fur);
    p.p('M49.6 -28C50 -46 40 -48 36 -38C41 -30 44 -34 49.6 -28Z', P.white, { sh: false });
  }
  if (kind === 'dog') p.tube('M18 -12C30 -12 34 -22 31 -30', fur2, 8);
  if (kind === 'unicorn') p.tube('M16 -14C34 -10 40 -22 34 -34', P.lav, 9);
}

function mane(p: Pen) {
  p.p('M-5 -107L0 -137Q2 -139 4 -137L8 -107Z', P.honey);
  p.l('M-2 -118L5 -121M0 -127L4 -129', P.white, 1.8);
  p.p('M-15 -109C-6 -117 12 -114 14 -106C10 -98 6 -91 -3 -90C-3 -95 -5 -97 -8 -97C-12 -94 -16 -93 -20 -94C-20 -100 -19 -105 -15 -109Z', P.straw);
  p.l('M-8 -97C-6 -102 -2 -105 2 -107', dark(P.straw, 0.35), 1.6);
  p.p('M-34 -96C-46 -92 -48 -74 -42 -62C-34 -60 -32 -70 -34 -78C-36 -84 -32 -90 -34 -96Z', P.lav);
}

// ---- Outfits -------------------------------------------------------------------------------------

export const wearDress = (c: string, trim: string = P.white, mark: 'dots' | 'plain' | 'flower' = 'dots'): Bit => (p) => {
  p.p('M-15 -54L15 -54C19 -38 29 -24 33 -13C20 -6 -20 -6 -33 -13C-29 -24 -19 -38 -15 -54Z', c);
  p.l('M-30 -16Q-22 -11 -15 -13Q-8 -9 0 -12Q8 -9 15 -13Q22 -11 30 -16', trim, 2.8);
  if (mark === 'dots') speckle(p, [[-10, -34], [2, -38], [12, -29], [-16, -23], [0, -25], [18, -20], [-4, -17]], trim, 2);
  if (mark === 'flower') put(p, flower(trim), 0, -28, 0.8);
};
export const wearApron = (c: string, mark: 'heart' | 'star' | 'bun' = 'heart', shirt?: string): Bit => (p) => {
  if (shirt) p.p(BODY, shirt);
  p.p('M-11 -52L11 -52L13 -36L21 -33C24 -20 21 -9 17 -7L-17 -7C-21 -9 -24 -20 -21 -33L-13 -36Z', c);
  if (mark === 'heart') p.heart(0, -21, 6, P.white, { line: 0 });
  else if (mark === 'star') p.star(0, -21, 7, P.white, { line: 0 });
  else {
    p.p('M-8 -21C-8 -30 8 -30 8 -21Z', P.bun, { line: 1.2 });
    p.rr(-8, -20, 16, 4, 2, P.cocoa, { line: 1.2 });
  }
};
export const wearOveralls = (c: string, shirt: string = P.white): Bit => (p) => {
  p.p(BODY, shirt);
  p.p('M-12 -44L12 -44L14 -32L22 -30C25 -14 21 -5 15 -4L-15 -4C-21 -5 -25 -14 -22 -30L-14 -32Z', c);
  p.l('M-10 -44L-13 -54M10 -44L13 -54', c, 4);
  p.rr(-7, -28, 14, 10, 3, light(c, 0.35), { line: 1.4, sh: false });
  both(p, () => p.dot(9, -41, 1.9, P.honey));
};
export const wearShirt = (c: string, stripe?: string): Bit => (p) => {
  const d = 'M-16 -55L16 -55C22 -42 25 -32 25 -19C14 -14 -14 -14 -25 -19C-25 -32 -22 -42 -16 -55Z';
  p.p(d, c);
  if (stripe) p.clip(d, () => p.l('M-28 -40Q0 -34 28 -40M-28 -30Q0 -24 28 -30M-28 -20Q0 -14 28 -20', stripe, 3.4));
  p.l(d, INK, 2.2);
};
export const wearCoat = (c: string, trim: string): Bit => (p) => {
  p.p('M-16 -55L16 -55C22 -40 28 -24 29 -11C16 -6 -16 -6 -29 -11C-28 -24 -22 -40 -16 -55Z', c);
  p.l('M0 -50L0 -8', dark(c, 0.4), 1.8);
  for (const y of [-38, -27, -16]) p.el(5, y, 2.4, 2.4, trim, { line: 1 });
  p.p('M-17 -56Q0 -46 17 -56L19 -47Q0 -38 -19 -47Z', trim);
};
export const wearScarf = (c: string): Bit => (p) => {
  p.p('M-19 -56Q0 -44 19 -56L22 -46Q0 -36 -22 -46Z', c);
  p.rr(5, -46, 11, 24, 3, c);
  p.l('M7 -28L14 -28M7 -33L14 -33', P.white, 2);
};

// ---- Hats ----------------------------------------------------------------------------------------

export const chefHat: Bit = (p) => {
  p.p('M-17 -106C-32 -110 -30 -130 -15 -128C-12 -142 12 -142 15 -128C30 -130 32 -110 17 -106Z', P.white);
  p.l('M-7 -112L-8 -122M7 -112L8 -122', P.beige, 2);
  p.p('M-18 -111Q0 -118 18 -111L18 -101Q0 -108 -18 -101Z', P.white);
};
export const paperHat = (c: string): Bit => (p) => {
  p.p('M-22 -103L-15 -120Q0 -126 15 -120L22 -103Q0 -112 -22 -103Z', P.white);
  p.p('M-20.4 -107Q0 -116 20.4 -107L22 -102Q0 -111 -22 -102Z', c, { sh: false });
};
export const beret = (c: string): Bit => (p) => {
  p.p('M-24 -102C-34 -114 -14 -128 4 -125C24 -124 34 -110 22 -102Q0 -110 -24 -102Z', c);
  p.tube('M3 -125L5 -131', c, 3);
};
export const bow = (c: string, x = 20, y = -107, s = 0.72): Bit => (p) => put(p, bowtie(c), x, y, s, 14);
export const partyHat: Bit = (p) => {
  p.p('M-15 -104L0 -140L15 -104Q0 -110 -15 -104Z', P.lav);
  p.l('M-9 -118L8 -112M-4 -129L5 -125', P.white, 3);
  p.el(0, -141, 6, 6, P.honey);
};
export const sunHat = (c: string, band: string): Bit => (p) => {
  p.p('M-44 -98C-38 -108 38 -108 44 -98C36 -90 -36 -90 -44 -98Z', c);
  p.p('M-24 -101C-24 -124 24 -124 24 -101Q0 -94 -24 -101Z', c);
  p.p('M-24.5 -106Q0 -99 24.5 -106L24 -100Q0 -93 -24 -100Z', band, { sh: false, line: 1.5 });
};
export const headband = (c: string): Bit => (p) => {
  p.l('M-34 -92Q0 -118 34 -92', INK, 6.5);
  p.l('M-34 -92Q0 -118 34 -92', c, 3.6);
  put(p, bowtie(c), 0, -108, 0.62);
};
export const crown: Bit = (p) => {
  p.p('M-19 -104L-22 -124L-10 -114L0 -129L10 -114L22 -124L19 -104Q0 -111 -19 -104Z', P.honey);
  p.dot(0, -115, 3, P.rose);
  both(p, () => p.el(22, -125, 3, 3, P.rose, { line: 1.2 }));
};
export const cap = (c: string): Bit => (p) => {
  p.p('M12 -106C28 -108 44 -102 44 -96C34 -96 20 -98 8 -100Z', dark(c, 0.15));
  p.p('M-26 -100C-28 -126 26 -126 24 -101Q0 -109 -26 -100Z', c);
  p.star(0, -112, 5.5, P.white, { line: 0 });
};
export const flowerCrown: Bit = (p) => {
  p.l('M-31 -96Q0 -118 31 -96', P.leaf, 4);
  put(p, flower(P.straw), -21, -102, 0.8);
  put(p, flower(P.white), 0, -107, 0.95);
  put(p, flower(P.lav), 21, -102, 0.8);
};
