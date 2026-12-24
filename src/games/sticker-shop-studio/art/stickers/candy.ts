import { animal, beret, bow, cap, flowerCrown, headband, wearApron, wearCoat, wearDress, wearOveralls, wearShirt } from '../animals';
import { bowtie, both, bubbleTea, candyCane, chocolates, cottonCandy, gummies, iceCream, jar, lolly, milkshake, put, shoppingBag, sweet, waves, berry } from '../bits';
import { awning, board, counter, on, roundTable, rug, shelf, sofa, stool } from '../iso';
import { dark, INK, iso, light, P } from '../kit';
import { sheet } from './sheet';

const { defs, add } = sheet('candy');
export default defs;

add('characters', 'cat-keeper', 'Marshmallow the shopkeeper', 'wpo', animal({ kind: 'cat', fur: P.white, fur2: '#F7C08A', patch: 'ears', wear: wearApron(P.lav, 'heart'), hat: headband(P.straw), pose: 'wave' }), 'welcome');
add('characters', 'rabbit-lolly', 'Bonbon the bunny', 'wpr', animal({ kind: 'rabbit', fur: P.white, wear: wearDress(P.pink, P.white, 'flower'), sleeve: P.pink, hold: (p) => p.at(0, 8, 0.6, () => lolly(P.rose)(p)) }), 'sweet');
add('characters', 'bear-candy', 'Fudge the bear', 'nb', animal({ kind: 'bear', fur: '#B98468', wear: wearShirt(P.sky, P.white), sleeve: P.sky, hold: (p) => p.at(0, 3, 0.52, () => jar(P.straw, undefined, false)(p)) }), 'sweet');
add('characters', 'hamster-shopper', 'Nibbles the hamster', 'yuw', animal({ kind: 'hamster', fur: '#FBE0A6', wear: wearOveralls(P.grape, P.cream), hold: (p) => p.at(0, 4, 0.6, () => shoppingBag(P.mint, 'dots')(p)) }));
add('characters', 'fox-cotton', 'Rusty the fox', 'opg', animal({ kind: 'fox', fur: '#F29F74', wear: wearCoat(P.mint, P.white), sleeve: P.mint, hat: beret(P.sage), hold: (p) => p.at(0, 8, 0.52, () => cottonCandy(p)) }), 'sweet');
add('characters', 'panda-sweet', 'Jellybean the panda', 'wyp', animal({ kind: 'panda', fur: P.white, wear: wearApron(P.butter, 'star'), hat: bow(P.straw), hold: (p) => p.at(0, 1, 0.8, () => sweet(P.rose)(p)) }), 'sweet', 'welcome');

add('food', 'lolly-pink', 'Pink swirl lollipop', 'pw', lolly(P.straw), 'sweet');
add('food', 'lolly-mint', 'Mint swirl lollipop', 'gw', lolly(P.aqua, P.cream, P.rose), 'sweet');
add('food', 'lolly-sun', 'Sunny swirl lollipop', 'yw', lolly(P.honey, P.white, P.red), 'sweet');
add('food', 'lolly-grape', 'Grape swirl lollipop', 'uw', lolly(P.grape, P.white, P.honey), 'sweet');
add('food', 'sweet-pink', 'Wrapped pink sweet', 'pw', (p) => put(p, sweet(P.rose), 0, 0, 1.35), 'sweet');
add('food', 'sweet-blue', 'Wrapped blue sweet', 'bw', (p) => put(p, sweet(P.blue), 0, 0, 1.35), 'sweet');
add('food', 'sweet-lemon', 'Wrapped lemon sweet', 'yw', (p) => put(p, sweet(P.honey), 0, 0, 1.35), 'sweet');
add('food', 'jar-rainbow', 'Rainbow sweetie jar', 'pby', jar(P.straw), 'sweet');
add('food', 'jar-blue', 'Blueberry sweetie jar', 'bu', jar(P.blue, [P.blue, P.grape, P.sky]), 'sweet');
add('food', 'jar-lemon', 'Lemon sweetie jar', 'yo', jar(P.honey, [P.honey, P.butter, P.apricot]), 'sweet');
add('food', 'jar-mint', 'Mint sweetie jar', 'gw', jar(P.leaf, [P.leaf, P.aqua, P.mint]), 'sweet');
add('food', 'gummies', 'Gummy bears', 'ryg', gummies, 'sweet');
add('food', 'chocolates', 'Box of chocolates', 'pn', chocolates, 'sweet');
add('food', 'cotton-candy', 'Candy floss', 'pw', cottonCandy, 'sweet');
add('food', 'candy-cane', 'Candy cane', 'rw', (p) => { candyCane(p); put(p, bowtie(P.leaf), 6, -32, 0.6); }, 'sweet');
add('food', 'ice-cream', 'Ice cream', 'pgn', iceCream(P.straw, P.mint), 'sweet');
add('food', 'choc-bar', 'Bar of chocolate', 'np', (p) => p.at(0, -30, 1, () => {
  p.rr(-22, -36, 44, 44, 4, P.choc); for (const x of [-20, -6, 8]) for (const y of [-34, -20]) p.rr(x, y, 12, 12, 2, light(P.choc, 0.18), { sh: false, line: 1.3 });
  p.p('M-26 -8L-18 -4L-10 -9L-2 -4L6 -9L14 -4L26 -8L26 34L-26 34Z', P.straw); p.heart(0, 15, 9, P.white, { line: 0 });
}, 10), 'sweet');

add('drinks', 'bubble-tea', 'Strawberry bubble tea', 'pn', bubbleTea(P.pink), 'sweet');
add('drinks', 'bubble-tea-taro', 'Purple bubble tea', 'un', bubbleTea(P.lav), 'sweet');
add('drinks', 'shake-rainbow', 'Candy milkshake', 'upy', milkshake(P.lav, P.rose, (p) => put(p, lolly(P.honey, P.white, null, 20), 0, 0, 0.62, 14)), 'sweet');

add('furniture', 'candy-counter', 'Sweet counter', 'poy', counter({ w: 160, c: P.peach, top: P.straw, front: (p, w, h) => { for (const x of [8, w / 2 + 3]) { p.rr(x, 9, w / 2 - 12, h - 18, 5, P.cream, { sh: false, line: 1.6, cut: false }); for (let i = 0; i < 3; i++) p.at(x + 14 + i * 20, h - 13, 0.42, () => jar([P.straw, P.honey, P.leaf][i], undefined, false)(p)); } } }), 'counter', 'sweet');
add('furniture', 'candy-sofa', 'Marshmallow sofa', 'pbw', sofa(P.pink, P.white), 'seat');
add('furniture', 'candy-table', 'Candy table', 'pw', roundTable(46, 48, P.pink, P.wood), 'table');
add('furniture', 'candy-stool', 'Sweetie stool', 'gw', stool(P.aqua, P.wood), 'seat');
add('furniture', 'jar-shelf', 'Shelf of jars', 'npgy', shelf(150, P.wood, (p) => [[P.grape, [P.grape, P.lav]], [P.rose, [P.rose, P.straw]], [P.honey, [P.honey, P.butter]], [P.leaf, [P.leaf, P.aqua]]].forEach(([lid, c], i) => on(p, jar(lid as string, c as string[], false), 20 + i * 36, 13, 8, 0.66))), 'sweet', 'display');
add('furniture', 'lolly-shelf', 'Lollipop shelf', 'ngp', shelf(120, P.wood, (p) => { p.box(8, 4, 8, 104, 18, 20, P.aqua); p.onL(8, 22, 28, () => { for (let i = 0; i < 4; i++) p.rr(6 + i * 25, 5, 17, 11, 2, light(P.aqua), { sh: false, line: 1.3, cut: false }); }); [P.butter, P.pink, P.white, P.lav].forEach((c, i) => on(p, lolly(c, P.straw, null, 30), 20 + i * 26, 13, 28, 0.6)); }), 'sweet', 'display');

add('equipment', 'cash-register', 'Cash register', 'pby', (p) => {
  p.box(0, 0, 0, 66, 54, 18, P.straw); p.onL(0, 54, 18, () => { p.rr(6, 4, 54, 10, 3, light(P.straw), { sh: false, line: 1.5, cut: false }); p.dot(33, 9, 2, INK); });
  p.poly([iso(0, 54, 18), iso(66, 54, 18), iso(66, 24, 44), iso(0, 24, 44)], P.pink, { sh: false }); p.poly([iso(66, 54, 18), iso(66, 24, 44), iso(66, 0, 44), iso(66, 0, 18)], dark(P.straw, 0.14), { sh: false }); p.poly([iso(0, 24, 44), iso(66, 24, 44), iso(66, 0, 44), iso(0, 0, 44)], light(P.straw), { sh: false });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const [x, y] = iso(12 + c * 14, 47 - r * 8, 25 + r * 7); p.el(x, y, 4.6, 3.4, [P.white, P.butter, P.sky, P.aqua][(r + c) % 4], { line: 1.3, sh: false }); }
  p.box(14, 6, 44, 40, 10, 24, P.straw); p.onL(14, 16, 68, () => { p.rr(4, 4, 32, 15, 3, P.cream, { sh: false, line: 1.5, cut: false }); p.heart(20, 12, 4.5, P.rose, { line: 0 }); });
});
add('equipment', 'gumball', 'Gumball machine', 'rbyp', (p) => {
  p.p('M-24 -8L24 -8L20 -42L-20 -42Z', P.red); p.rr(-28, -10, 56, 11, 5, P.red); p.el(0, -27, 9, 9, P.steel); p.l('M-5 -27L5 -27', INK, 3); p.rr(-7, -13, 14, 8, 3, P.cocoa, { line: 1.4, sh: false });
  const globe = 'M0 -104C24 -104 34 -88 34 -72C34 -54 20 -42 0 -42C-20 -42 -34 -54 -34 -72C-34 -88 -24 -104 0 -104Z'; p.p(globe, '#EEF8FB');
  p.clip(globe, () => { let i = 0; for (let y = -47; y > -84; y -= 9) for (let x = -32 + (i % 2) * 5; x < 36; x += 11) p.el(x, y, 6, 5.8, [P.rose, P.honey, P.blue, P.leaf, P.grape][i++ % 5], { line: 1.3, sh: false }); });
  p.l(globe, INK, 2.3); p.shine('M-23 -80Q-20 -92 -11 -96', 4.5); p.rr(-15, -112, 30, 10, 4, P.red); p.el(0, -114, 5, 4, P.red);
}, 'sweet');
add('equipment', 'barrel-orange', 'Barrel of orange sweets', 'on', barrel([P.apricot, P.honey], P.wood), 'sweet', 'display');
add('equipment', 'barrel-blue', 'Barrel of blue sweets', 'bn', barrel([P.blue, P.aqua], P.wood), 'sweet', 'display');
function barrel(c: string[], wood: string) { return (p: Parameters<typeof berry>[0]) => {
  p.p('M-36 -44C-42 -28 -40 -10 -33 0Q0 16 33 0C40 -10 42 -28 36 -44Z', wood); p.l('M-22 -34L-20 8M-8 -32L-7 10M8 -32L7 10M22 -34L20 8', dark(wood, 0.35), 1.6); p.l('M-39.5 -18Q0 -2 39.5 -18', P.caramel, 4);
  let i = 0; for (const [x, y] of [[-24, -46], [-10, -50], [5, -51], [20, -48], [-17, -56], [-3, -60], [12, -58], [27, -42], [-28, -40], [-14, -40], [1, -42], [15, -39]]) p.el(x, y, 8, 7.4, c[i++ % c.length], { line: 1.5 });
  p.p(`M-40 -44C-34 -30 34 -30 40 -44L40 -36${waves(40, -40, -34, 5, 6)}Z`, P.cream, { sh: false }); p.tube('M24 -58L28 -84', P.caramel, 3); p.rr(12, -100, 34, 20, 4, P.straw); p.heart(29, -91, 5, P.white, { line: 0 });
}; }
add('equipment', 'sweet-tower', 'Tower of sweets', 'pbyw', (p) => {
  p.tube('M0 0L0 -110', P.straw, 5);
  const tier = (y: number, r: number, cs: string[]) => { let i = 0; const top = Math.round(r / 7); for (let k = 0; k < 3; k++) for (let j = 0; j < top - k; j++) p.el((j - (top - k - 1) / 2) * 12.5, y - 5 - k * 8, 7, 6.6, cs[(i++ * 2 + k) % cs.length], { line: 1.4 }); p.p(`M${-r} ${y - 5}Q0 ${y + r * 0.36} ${r} ${y - 5}L${r} ${y}${waves(r, -r, y + r * 0.12, 4, 8)}Z`, P.white); };
  tier(-6, 56, [P.blue, P.honey, P.rose, P.grape]); tier(-46, 42, [P.straw, P.rose]); tier(-82, 28, [P.aqua, P.lav, P.butter]); p.heart(0, -118, 9, P.rose);
}, 'sweet', 'display');
add('equipment', 'lolly-stand', 'Lollipop stand', 'pgy', (p) => { p.box(0, 0, 0, 64, 40, 26, P.pink); p.onL(0, 40, 26, () => p.heart(32, 14, 6, P.white, { line: 0 })); [[12, 10, P.honey], [32, 10, P.rose], [52, 10, P.aqua], [20, 28, P.grape], [44, 28, P.straw]].forEach(([x, y, c]) => on(p, lolly(c as string, P.white, null, 34), x as number, y as number, 26, 0.62)); }, 'sweet', 'display');
add('equipment', 'sweet-scales', 'Sweet scales', 'gpy', (p) => { p.p('M-22 0L22 0L15 -34L-15 -34Z', P.mint); p.el(0, -17, 11, 11, P.white, { line: 1.7 }); p.l('M0 -17L5 -23', P.rose, 2.2); p.tube('M0 -34L0 -42', P.steel, 5); [[-14, P.rose], [0, P.honey], [14, P.blue], [-7, P.grape], [7, P.aqua]].forEach(([x, c], i) => p.el(x as number, i < 3 ? -50 : -59, 7, 6.6, c as string, { line: 1.4 })); p.p('M-34 -52L34 -52Q24 -40 0 -40Q-24 -40 -34 -52Z', P.steel); }, 'sweet');

add('signs', 'sign-candy', 'CANDY sign', 'pyb', (p) => { board(p, 160, 54, P.straw, P.white, 16, 14); p.onL(0, 0, 0, () => p.text('CANDY', 80, 27, 27, P.rose, { w: 6.5, hop: 0.6, colors: [P.rose, P.honey, P.aqua, P.grape, P.blue] })); }, 'sweet');
add('signs', 'menu-candy', 'Kitty price board', 'pw', (p) => { p.onL(0, 0, 0, () => { p.p('M10 2L16 -14Q20 -18 24 -13L30 0ZM50 0L56 -13Q60 -18 64 -14L70 2Z', P.straw); p.rr(0, 0, 80, 96, 10, P.straw); p.rr(8, 8, 64, 80, 6, P.white, { sh: false, line: 1.5 }); [['1', P.rose], ['2', P.blue], ['3', P.honey]].forEach(([n, c], i) => { p.at(24, 31 + i * 24, 0.58, () => sweet(c)(p)); p.star(49, 25 + i * 24, 6, P.honey, { line: 1.2 }); p.text(n, 63, 25 + i * 24, 11, INK, { w: 2.4 }); }); }); });
add('signs', 'sign-sweet', 'Giant sweet sign', 'bw', (p) => { put(p, sweet(P.blue), 0, 0, 2.5); });

add('decor', 'awning-candy', 'Candy awning', 'pb', awning(P.pink, P.sky));
add('decor', 'rug-heart', 'Heart rug', 'pw', rug(124, 90, P.straw, P.cream, (p, w, d) => { for (const [x, y] of [[0.25, 0.32], [0.5, 0.5], [0.75, 0.32], [0.25, 0.72], [0.75, 0.72]]) p.within([1 / (2 * 0.866), -1 / (2 * 0.866), 0.68, 0.68, w * x, d * y], () => p.heart(0, 0, 10, P.straw, { line: 0 })); }));
add('decor', 'curtains', 'Bow curtains', 'py', (p) => { p.tube('M-66 -92L66 -92', P.caramel, 4.5); both(p, () => { p.p('M4 -90L60 -90C62 -60 64 -30 60 0Q48 -4 40 0C44 -20 40 -34 34 -44C24 -56 10 -70 4 -90Z', P.straw); p.l('M20 -88C28 -66 44 -58 46 -42C52 -26 50 -12 49 -2M42 -88C50 -70 52 -56 52 -44', dark(P.straw, 0.3), 1.7); put(p, bowtie(P.honey), 44, -42, 0.6); p.el(66, -92, 5, 5, P.caramel); }); });
add('decor', 'candy-fence', 'Lollipop fence', 'pgy', (p) => { [P.honey, P.aqua, P.straw, P.honey].forEach((c, i) => { if (i < 3) p.poly([iso(0, -i * 44, 22), iso(0, -(i + 1) * 44, 22), iso(0, -(i + 1) * 44, 14), iso(0, -i * 44, 14)], P.pink, { sh: false }); const [x, y] = iso(0, -i * 44, 0); p.at(x, y, 0.9, () => lolly(c, P.white, P.rose, 30)(p)); }); }, 'sweet');
add('toys', 'plush-bunny', 'Bunny plush', 'pw', (p) => { both(p, () => { p.at(9, -62, 1, () => { p.el(0, 0, 7, 20, P.pink); p.el(0, 2, 3, 13, P.white, { line: 0 }); }, 14); p.at(20, -24, 1, () => p.el(0, 0, 6.5, 12, P.pink), -34); p.el(14, -7, 11, 9, P.pink); p.el(15, -6, 5, 4, P.white, { line: 0 }); }); p.el(0, -18, 18, 18, P.pink); p.el(0, -16, 10, 11, P.white, { line: 0 }); p.el(0, -42, 22, 18, P.pink); both(p, () => { p.dot(8, -43, 2.3, INK); p.dot(14, -37, 3, P.rose, 0.6); }); p.l('M-4 -37Q-2 -34 0 -37Q2 -34 4 -37', INK, 1.7); put(p, bowtie(P.aqua), 0, -26, 0.5); });
add('toys', 'spinning-top', 'Spinning top', 'uy', (p) => { p.tube('M0 -58L0 -42', P.honey, 5); p.el(0, -60, 7, 5, P.rose); p.p('M-30 -36C-30 -44 30 -44 30 -36C28 -22 10 -8 0 0C-10 -8 -28 -22 -30 -36Z', P.lav); p.l('M-29 -32Q0 -22 29 -32', P.honey, 5); p.l('M-20 -20Q0 -11 20 -20', P.straw, 4.5); });
add('accessories', 'candy-bag', 'Bag of sweets', 'pwb', (p) => { shoppingBag(P.pink, 'heart')(p); });
add('clothing', 'candy-socks', 'Candy-stripe socks', 'pw', (p) => { const d = 'M-10 -56L10 -56L10 -20C22 -18 30 -14 30 -6Q28 0 20 0L-2 0Q-12 -2 -11 -14Z'; for (const x of [-20, 16]) p.at(x, x > 0 ? 0 : -5, 1, () => { p.p(d, P.white); p.clip(d, () => p.l('M-14 -44L14 -44M-14 -33L14 -33M-14 -22L14 -22M-2 -2L4 -20M10 2L15 -18', P.rose, 5)); p.rr(-13, -62, 26, 10, 4, P.straw); p.l(d, INK, 2.2); }); });
add('characters', 'dog-candy', 'Truffle the pup', 'nbw', animal({ kind: 'dog', fur: '#E6BD93', fur2: '#A87558', wear: wearOveralls(P.straw, P.white), hat: cap(P.blue), pose: 'cheer', eyes: 'happy' }), 'welcome');
add('characters', 'mouse-candy', 'Poppet the mouse', 'pgw', animal({ kind: 'mouse', fur: '#F6DDD2', wear: wearDress(P.mint, P.white), sleeve: P.mint, hat: flowerCrown, pose: 'wave' }));
