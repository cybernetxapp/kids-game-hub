import { bowtie, flower } from '../art/bits';
import { animal, bow } from '../art/animals';
import { artOf } from '../art';
import { dataUrl, dieCut, INK, P, Pen, svgOf } from '../art/kit';
import type { Category } from '../data/types';

/** Interface pictures, inked with the same pen as the stickers. */

export type IconName = 'back' | 'undo' | 'redo' | 'save' | 'bigger' | 'smaller' | 'turn' | 'flip' | 'copy' | 'front' | 'behind' | 'bin' | 'zoom' | 'unzoom' | 'fresh' | 'star' | 'star-empty' | 'lock' | 'tick' | 'close' | 'play' | 'album' | 'handle' | 'magnet';

const line = (p: Pen, d: string, w = 3.4) => p.l(d, INK, w);
const DRAW: Record<IconName, (p: Pen) => void> = {
  back: (p) => line(p, 'M3 -8L-6 0L3 8M-5 0L9 0'),
  undo: (p) => line(p, 'M-3 -10L-9 -4L-3 2M-8 -4L2 -4C12 -4 12 9 2 9L-4 9'),
  redo: (p) => line(p, 'M3 -10L9 -4L3 2M8 -4L-2 -4C-12 -4 -12 9 -2 9L4 9'),
  save: (p) => void p.rr(-12, -8, 24, 18, 5, P.white, { sh: false }).rr(-5, -12, 10, 6, 2, P.white, { sh: false }).el(0, 1, 5.6, 5.6, P.sky, { sh: false }).dot(8, -4, 1.5, P.rose),
  bigger: (p) => void p.star(0, 1, 13, P.honey, { sh: false }).l('M-4 1L4 1M0 -3L0 5', INK, 2.6),
  smaller: (p) => void p.star(0, 1, 9.5, P.honey, { sh: false }).l('M-3 1L3 1', INK, 2.4),
  turn: (p) => line(p, 'M9 -9L9 -2L2 -2M8 -3C4 -12 -10 -10 -10 1C-10 12 6 12 9 4'),
  flip: (p) => void p.p('M-3 -9L-3 9L-12 9Z', P.straw, { sh: false }).p('M3 -9L3 9L12 9Z', P.white, { sh: false }),
  copy: (p) => void p.rr(-11, -11, 15, 15, 4, P.white, { sh: false }).rr(-4, -4, 15, 15, 4, P.aqua, { sh: false }),
  front: (p) => void p.rr(-11, -1, 14, 12, 3, P.white, { sh: false }).rr(-5, -5, 14, 12, 3, P.straw, { sh: false }).l('M8 -14L8 -8M5 -11L8 -14L11 -11', INK, 2.4),
  behind: (p) => void p.rr(-5, -11, 14, 12, 3, P.straw, { sh: false }).rr(-11, -6, 14, 12, 3, P.white, { sh: false }).l('M8 7L8 13M5 10L8 13L11 10', INK, 2.4),
  bin: (p) => void p.p('M-9 -5L9 -5L7 11L-7 11Z', P.white, { sh: false }).rr(-11, -9, 22, 5, 2, P.rose, { sh: false }).l('M-3 -11L3 -11M-3 -1L-2 7M3 -1L2 7', INK, 2.2),
  zoom: (p) => void p.el(-2, -2, 8.5, 8.5, P.sky, { sh: false }).l('M5 5L11 11', INK, 4).l('M-5 -2L1 -2M-2 -5L-2 1', INK, 2.2),
  unzoom: (p) => void p.el(-2, -2, 8.5, 8.5, P.sky, { sh: false }).l('M5 5L11 11', INK, 4).l('M-5 -2L1 -2', INK, 2.2),
  fresh: (p) => void p.tube('M9 -11L0 0', P.wood, 3).p('M-4 -4L4 3C2 10 -4 12 -12 11C-10 6 -10 0 -4 -4Z', P.honey, { sh: false }).l('M-7 9L-3 3', INK, 1.6),
  star: (p) => void p.star(0, 1, 13.5, P.honey),
  'star-empty': (p) => void p.star(0, 1, 13.5, '#F3E6DC', { sh: false }),
  lock: (p) => void p.l('M-5.5 -2L-5.5 -6C-5.5 -14 5.5 -14 5.5 -6L5.5 -2', INK, 3).rr(-9, -3, 18, 14, 4, P.honey, { sh: false }).dot(0, 4, 2.4, INK),
  tick: (p) => void p.el(0, 0, 12, 12, P.leaf, { sh: false }).l('M-5.5 0.5L-1.5 5L6 -4.5', P.white, 3.6),
  close: (p) => line(p, 'M-7 -7L7 7M7 -7L-7 7'),
  play: (p) => void p.p('M-7 -10L11 0L-7 10Z', P.white, { sh: false }),
  album: (p) => void p.rr(-11, -12, 22, 24, 4, P.straw, { sh: false }).rr(-6, -8, 13, 10, 2, P.white, { sh: false, line: 1.5 }).heart(0.5, -3, 3, P.rose, { line: 0 }).l('M-6 7L7 7', P.white, 2.2),
  magnet: (p) => {
    p.p('M-12 -11L-12 1C-12 17 12 17 12 1L12 -11L4.5 -11L4.5 1C4.5 6.5 -4.5 6.5 -4.5 1L-4.5 -11Z', P.rose, { sh: false });
    for (const x of [-12, 4.5]) p.p(`M${x} -11L${x + 7.5} -11L${x + 7.5} -5L${x} -5Z`, P.white, { sh: false });
  },
  handle: (p) => line(p, 'M-7 -7L7 7M-7 -1L-7 -7L-1 -7M7 1L7 7L1 7', 3),
};
const icons = new Map<string, string>();
const cached = (key: string, make: () => string) => {
  let url = icons.get(key);
  if (!url) icons.set(key, (url = make()));
  return url;
};
const iconUrl = (name: IconName) =>
  cached(name, () => {
    const p = new Pen(`i-${name}`, false, 0.25);
    DRAW[name](p);
    return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 32 32" width="64" height="64"><g stroke-linecap="round" stroke-linejoin="round">${p.out.join('')}</g></svg>`);
  });

export const Icon = ({ name, size = 28 }: { name: IconName; size?: number }) => <img className="sss-icon" src={iconUrl(name)} width={size} height={size} alt="" draggable={false} />;

/** Category tabs are little stickers themselves. */
const FACE: Record<Exclude<Category, 'characters'>, string> = {
  furniture: 'cafe-chair', food: 'cupcake-pink', drinks: 'shake-strawberry', equipment: 'cash-register', signs: 'arrow', decor: 'balloons',
  plants: 'tulips', toys: 'teddy', clothing: 'dress-blue', accessories: 'bag-pink', special: 'shooting-star',
};
const catFace = () =>
  cached('face', () => {
    const p = new Pen('i-face', false, 0.3);
    const head = new Pen('i-face', false, 0.3);
    animal({ kind: 'cat', fur: P.white, fur2: '#F7C08A', patch: 'eye', hat: bow(P.rose) })(head);
    p.out.push(...head.out);
    return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-48 -130 96 88" width="96" height="88"><g stroke-linecap="round" stroke-linejoin="round">${p.out.join('')}</g></svg>`);
  });
export const CategoryPicture = ({ cat }: { cat: Category }) => <img src={cat === 'characters' ? catFace() : artOf(FACE[cat]).url} alt="" draggable={false} />;

/** The game's name, as a big shop-sign sticker. */
const logoUrl = () =>
  cached('logo', () => {
    const p = new Pen('logo', false, 0.5);
    p.p('M-168 -40C-176 -66 -140 -78 -112 -70C-84 -92 -40 -88 -22 -78C8 -94 56 -90 76 -74C108 -86 160 -76 164 -46C184 -26 180 26 160 44C140 66 96 66 76 58C44 74 -20 72 -40 60C-72 74 -136 70 -150 48C-180 34 -184 -16 -168 -40Z', P.pink);
    p.p('M-154 -36C-158 -56 -128 -64 -108 -58C-80 -76 -44 -74 -22 -64C8 -78 52 -76 74 -61C104 -70 148 -64 151 -40C166 -22 164 20 148 34C130 52 96 53 74 46C44 60 -18 58 -40 47C-70 60 -126 56 -138 38C-164 26 -168 -14 -154 -36Z', P.cream, { sh: false, line: 1.7 });
    p.text('STICKER', 0, -27, 41, P.rose, { w: 10, edge: 2.2, hop: 0.5, gap: 4, colors: [P.rose, P.apricot, P.honey, P.leaf, P.blue, P.grape, P.rose] });
    p.text('SHOP STUDIO', 0, 25, 27, P.cocoa, { w: 6.4, gap: 3.4 });
    p.at(-154, 50, 1.1, () => flower(P.straw)(p));
    p.at(150, -62, 1.1, () => flower(P.butter, P.rose)(p));
    p.at(148, 54, 0.8, () => bowtie(P.rose)(p), -10);
    p.star(-148, -62, 13, P.honey);
    return dataUrl(svgOf(dieCut(p)));
  });
export const Logo = () => <img className="sss-logo" src={logoUrl()} alt="Sticker Shop Studio" draggable={false} />;
