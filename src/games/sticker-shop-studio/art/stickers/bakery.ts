import { animal, beret, chefHat, bow, wearApron, wearDress, wearOveralls, wearScarf } from '../animals';
import { baguettes, basket, berry, both, bowtie, cake, cakeSlice, cherry, coffee, cookie, croissant, cupcake, donut, flower, loaf, macaron, milk, pretzel, put, speckle, steam, teacup, waves } from '../bits';
import { awning, board, chair, counter, on, roundTable, shelf, stool, table } from '../iso';
import { dark, iso, light, P } from '../kit';
import { sheet } from './sheet';

const { defs, add } = sheet('bakery');
export default defs;

const rollingPin = (p: Parameters<typeof cookie>[0]) => p.at(0, -8, 0.62, () => { p.tube('M-40 0L40 0', P.choc, 6); p.rr(-27, -9, 54, 18, 6, P.wood); }, -14);

add('characters', 'cat-baker', 'Mochi the baker cat', 'wp', animal({ kind: 'cat', fur: P.white, wear: wearApron(P.straw), hat: chefHat, hold: rollingPin }), 'welcome');
add('characters', 'rabbit-cupcake', 'Clover the bunny', 'wbp', animal({ kind: 'rabbit', fur: '#DAD5E2', wear: wearDress(P.sky), sleeve: P.sky, hold: (p) => p.at(0, 2, 0.52, () => cupcake(P.butter, P.straw)(p)) }));
add('characters', 'hamster-baker', 'Crumb the hamster', 'oyw', animal({ kind: 'hamster', fur: '#F5C48C', wear: wearApron(P.butter, 'star'), hat: beret(P.honey), hold: (p) => p.at(0, 1, 0.56, () => croissant(p)) }), 'welcome');
add('characters', 'bear-bread', 'Nutmeg the bear', 'ng', animal({ kind: 'bear', fur: '#C99470', wear: wearOveralls(P.sage), hold: (p) => p.at(0, 5, 0.52, () => baguettes(p)) }));
add('characters', 'mouse-cake', 'Dot the mouse', 'pw', animal({ kind: 'mouse', fur: P.white, wear: wearDress(P.pink, P.rose), sleeve: P.pink, hat: bow(P.straw), hold: (p) => p.at(0, 2, 0.5, () => cakeSlice(p)) }));
add('characters', 'dog-scarf', 'Bagel the dog', 'ong', animal({ kind: 'dog', fur: P.white, fur2: '#E9B988', wear: wearScarf(P.sage), pose: 'wave' }), 'welcome');

add('food', 'cupcake-pink', 'Strawberry cupcake', 'py', cupcake(P.butter, P.straw), 'sweet', 'baked');
add('food', 'cupcake-choc', 'Chocolate cupcake', 'nb', cupcake(P.sky, '#C08A6C', berry), 'sweet', 'baked');
add('food', 'cupcake-mint', 'Mint cupcake', 'gp', cupcake(P.straw, P.mint, cherry, P.rose), 'sweet', 'baked');
add('food', 'cake-strawberry', 'Strawberry cake', 'pwr', cake(P.cream, P.pink, (p) => { put(p, berry, -14, 1, 0.8); put(p, berry, 14, 1, 0.8); put(p, berry, 0, 7, 0.9); }), 'sweet', 'baked');
add('food', 'cake-choc', 'Chocolate cake', 'nr', cake('#C99A78', P.choc, (p) => { put(p, cherry, -14, 1, 1); put(p, cherry, 14, 1, 1); put(p, cherry, 0, 7, 1); }), 'sweet', 'baked');
add('food', 'cake-slice', 'Slice of cake', 'pw', cakeSlice, 'sweet', 'baked');
add('food', 'croissant', 'Croissant', 'on', croissant, 'baked');
add('food', 'loaf', 'Fresh loaf', 'on', loaf, 'baked');
add('food', 'baguettes', 'Baguette basket', 'no', baguettes, 'baked');
add('food', 'donut-pink', 'Pink doughnut', 'po', donut(P.straw), 'sweet', 'baked');
add('food', 'donut-choc', 'Chocolate doughnut', 'no', donut('#B9826A', [P.pink, P.butter, P.aqua]), 'sweet', 'baked');
add('food', 'pretzel', 'Pretzel', 'on', pretzel, 'baked');
add('food', 'macarons', 'Macaron tower', 'pgu', (p) => { put(p, macaron(P.mint), -17, 0); put(p, macaron(P.lav), 18, 0); put(p, macaron(P.straw), 0, -25); }, 'sweet', 'baked');
add('food', 'cookies', 'Plate of cookies', 'nb', (p) => { p.el(0, -5, 44, 13, P.sky); p.el(0, -7, 33, 8, P.white, { line: 1.4 }); put(p, cookie, -18, -4, 0.95); put(p, cookie, 18, -4, 0.95); put(p, cookie, 0, -10, 1.05); }, 'sweet', 'baked');

add('drinks', 'teacup', 'Cup of tea', 'pw', (p) => { teacup(P.straw)(p); steam(p, 0, -46); });
add('drinks', 'coffee', 'Coffee to go', 'nw', coffee);
add('drinks', 'milk', 'Bottle of milk', 'wb', milk);
add('drinks', 'teapot', 'Flowery teapot', 'bpw', (p) => {
  p.tube('M28 -38C50 -42 50 -10 27 -12', P.sky, 5.5);
  p.p('M-28 -20C-42 -20 -40 -40 -50 -46L-42 -51C-32 -46 -34 -34 -24 -34Z', P.sky);
  p.p('M0 -56C24 -56 34 -42 34 -26C34 -8 20 0 0 0C-20 0 -34 -8 -34 -26C-34 -42 -24 -56 0 -56Z', P.sky);
  p.p('M-19 -54C-16 -64 16 -64 19 -54Q0 -48 -19 -54Z', P.white); p.el(0, -65, 5.5, 5, P.straw);
  put(p, flower(P.straw), 0, -26, 1.2); put(p, flower(P.white), -19, -18, 0.7); put(p, flower(P.white), 19, -18, 0.7);
});

add('furniture', 'bakery-counter', 'Bakery counter', 'nw', counter({ w: 170, c: P.caramel, top: P.cream }), 'counter');
add('furniture', 'cafe-table', 'Café table', 'wn', roundTable(48, 52, P.cream, P.caramel), 'table');
add('furniture', 'cafe-chair', 'Café chair', 'ny', chair(P.caramel, P.butter), 'seat');
add('furniture', 'round-stool', 'Round stool', 'yn', stool(P.butter, P.wood), 'seat');
add('furniture', 'bread-shelf', 'Bread shelf', 'no', shelf(130, P.wood, (p) => { on(p, loaf, 24, 13, 8, 0.62); on(p, croissant, 62, 14, 8, 0.58); on(p, loaf, 102, 13, 8, 0.62); }), 'display', 'baked');
add('furniture', 'jam-shelf', 'Jam shelf', 'npg', shelf(112, P.wood, (p) => [P.rose, P.honey, P.leaf, P.grape].forEach((c, i) => on(p, (q) => { q.p('M-15 -34L15 -34L17 -4Q0 3 -17 -4Z', c); q.rr(-13, -23, 26, 13, 3, P.cream, { sh: false, line: 1.4 }); q.p('M-19 -36Q0 -50 19 -36L20 -31L-20 -31Z', P.white); q.l('M-9 -42L-6 -33M9 -42L6 -33M0 -43L0 -33', c, 1.8); }, 16 + i * 27, 13, 8, 0.78))), 'display');

add('equipment', 'oven', 'Bread oven', 'nrw', (p) => {
  p.box(0, 0, 0, 92, 62, 116, '#D98F78');
  p.onL(0, 62, 116, () => {
    for (let r = 0; r < 8; r++) for (let i = 0; i < 4; i++) p.l(`M${(r % 2) * 12 + i * 24 + 3} ${r * 14 + 8}L${(r % 2) * 12 + i * 24 + 15} ${r * 14 + 8}`, dark('#D98F78', 0.4), 1.5, 0.7);
    p.p('M12 62L12 40C12 14 80 14 80 40L80 62Z', P.cocoa, { sh: false, line: 2 });
    p.clip('M12 62L12 40C12 14 80 14 80 40L80 62Z', () => { p.p('M18 64Q20 44 28 50Q32 34 42 48Q50 32 56 48Q66 40 74 64Z', P.apricot, { line: 0 }); p.p('M28 64Q32 50 38 56Q46 44 52 56Q60 52 64 64Z', P.butter, { line: 0 }); });
    p.at(46, 61, 0.55, () => loaf(p));
    p.rr(8, 62, 76, 7, 3, P.cream, { sh: false, line: 1.7 });
    p.rr(20, 80, 52, 26, 4, P.cocoa, { sh: false, line: 1.7 }); p.l('M28 100L64 94M28 94L64 100', P.wood, 5);
  });
  p.box(28, 16, 116, 26, 26, 26, '#D98F78');
});
add('equipment', 'mixer', 'Cake mixer', 'pw', (p) => {
  p.rr(-34, -9, 68, 10, 5, P.straw); p.p('M12 -8L34 -8L34 -50L18 -50Z', P.straw);
  p.p('M-32 -34L8 -34C8 -14 0 -8 -12 -8C-24 -8 -32 -14 -32 -34Z', P.white); p.tube('M-12 -50L-12 -32', P.steel, 5);
  p.p('M-38 -58C-38 -74 -20 -76 0 -75L28 -74C42 -72 40 -46 30 -46L-30 -46C-36 -46 -38 -52 -38 -58Z', P.straw); p.heart(8, -61, 6, P.white, { line: 0 }); p.el(-37, -59, 5, 7, P.grey);
});
add('equipment', 'cake-cabinet', 'Cake cabinet', 'npb', (p) => {
  p.box(0, 0, 0, 130, 50, 34, P.caramel);
  p.onL(0, 50, 34, () => { p.rr(6, 7, 56, 21, 3, light(P.caramel, 0.4), { sh: false, line: 1.5, cut: false }); p.rr(68, 7, 56, 21, 3, light(P.caramel, 0.4), { sh: false, line: 1.5, cut: false }); });
  p.box(0, 0, 34, 130, 50, 62, { t: P.wood, l: '#E6F4F8', r: '#D5EAF0' });
  for (const z of [66, 36]) {
    [22, 65, 108].forEach((x, i) => on(p, z === 66 ? cupcake([P.straw, P.butter, P.sky][i], [P.white, P.straw, '#C08A6C'][i]) : [cake(P.cream, P.pink, cherry), cake('#C99A78', P.choc, berry), cakeSlice][i], x, 48, z + 1, z === 66 ? 0.42 : 0.4));
    if (z === 66) p.onL(2, 50, z + 1, () => p.rr(0, 0, 126, 5, 2, P.white, { sh: false, line: 1.4 }));
  }
  p.onL(0, 50, 96, () => p.shine('M10 40L24 10M18 44L34 12', 4, 0.6));
}, 'display', 'sweet');
add('equipment', 'coffee-machine', 'Coffee machine', 'gn', (p) => {
  p.box(0, 0, 0, 76, 44, 8, P.steel); p.box(0, 0, 8, 76, 20, 40, P.aqua); p.box(0, 0, 44, 76, 44, 26, P.aqua);
  p.onL(0, 44, 70, () => { p.el(18, 13, 7, 7, P.cream, { line: 1.5, cut: false }); p.l('M18 13L21 9', P.rose, 1.8); for (const x of [38, 50, 62]) p.el(x, 13, 3.6, 3.6, [P.rose, P.honey, P.white][(x - 38) / 12], { line: 1.3, cut: false }); });
  for (const x of [22, 54]) { const [X, Y] = iso(x, 36, 44); p.rr(X - 5, Y - 2, 10, 9, 2, P.steel); on(p, teacup(P.white), x, 32, 8, 0.42); }
});
add('equipment', 'cake-stand', 'Cake stand', 'wpy', (p) => {
  p.tube('M0 0L0 -92', P.honey, 5); p.el(0, 0, 18, 7, P.honey);
  const tier = (y: number, r: number, items: [number, ReturnType<typeof cupcake>][]) => { p.p(`M${-r} ${y}C${-r} ${y + r * 0.4} ${r} ${y + r * 0.4} ${r} ${y}Z`, P.white); p.el(0, y, r, r * 0.3, P.pink, { sh: false }); items.forEach(([x, b]) => put(p, b, x, y + 5, 0.46)); };
  tier(-14, 50, [[-30, cupcake(P.butter, P.straw)], [30, cupcake(P.sky, P.white, berry)], [0, donut(P.straw)]]);
  tier(-54, 34, [[-15, macaron(P.mint)], [15, macaron(P.lav)], [0, cupcake(P.pink, '#C08A6C')]]);
  p.heart(0, -98, 8, P.rose);
}, 'display', 'sweet');
add('equipment', 'flour', 'Sack of flour', 'yn', (p) => {
  p.p('M-26 -52C-36 -36 -36 -10 -28 -2Q0 4 28 -2C36 -10 36 -36 26 -52Z', P.cream); p.p('M-26 -52L-32 -66Q-18 -60 -10 -67Q0 -60 10 -67Q18 -60 32 -66L26 -52Q0 -44 -26 -52Z', P.cream); p.l('M-25 -52Q0 -44 25 -52', P.caramel, 4);
  p.rr(-19, -36, 38, 24, 5, P.butter, { sh: false, line: 1.5 }); p.at(0, -13, 0.42, () => loaf(p));
});

add('signs', 'sign-bakery', 'BAKERY sign', 'nyw', (p) => { board(p, 170, 54, P.caramel, P.cream, 10, 14); p.onL(0, 0, 0, () => p.text('BAKERY', 85, 27, 26, P.choc, { w: 6, hop: 0.5 })); });
add('signs', 'menu-bakery', 'Bakery menu', 'gn', (p) => {
  board(p, 92, 92, P.wood, '#8FB59B', 6);
  p.onL(0, 0, 0, () => { p.text('CAKES', 46, 20, 12, P.white, { w: 2.8 }); p.at(24, 54, 0.4, () => cupcake(P.butter, P.straw)(p)); p.at(24, 82, 0.4, () => donut(P.straw)(p)); p.at(64, 50, 0.44, () => croissant(p)); p.l('M46 66L78 66M46 74L70 74M46 82L76 82', P.cream, 2.4); });
});
add('signs', 'sign-croissant', 'Hanging croissant sign', 'no', (p) => { p.tube('M-38 -78L38 -78', P.choc, 4); p.wire('M-22 -76L-22 -60M22 -76L22 -60'); p.el(0, -32, 40, 30, P.cream); p.el(0, -32, 33, 24, P.pink, { line: 1.5, cut: false }); put(p, croissant, 0, -15, 0.72); });

add('decor', 'awning-honey', 'Honey awning', 'yw', awning(P.honey, P.white));
add('decor', 'rug-red', 'Berry rug', 'rp', (p) => void p.onT(0, 0, 0, () => { p.rr(0, 0, 120, 84, 14, P.red, { sh: false }); p.rr(8, 8, 104, 68, 9, P.pink, { sh: false, line: 1.5, cut: false }); for (const [x, y] of [[30, 30], [62, 24], [92, 34], [44, 56], [76, 60]]) p.at(x, y + 8, 0.7, () => berry(p)); }));
add('decor', 'wheat', 'Wheat bunch', 'yp', (p) => {
  for (const a of [-24, -12, 0, 12, 24]) p.at(0, 0, 1, () => { p.l('M0 0L0 -48', P.caramel, 2.6); for (let i = 0; i < 4; i++) both(p, () => p.at(4, -46 - i * 8, 1, () => p.el(0, 0, 4, 6.5, P.honey, { line: 1.4, sh: false }), 24)); p.el(0, -80, 4, 7, P.honey, { line: 1.4, sh: false }); }, a);
  put(p, bowtie(P.straw), 0, -24, 0.8);
});
add('accessories', 'oven-mitts', 'Oven mitts', 'pw', (p) => { for (const [x, a, s] of [[-18, -10, -1], [18, 10, 1]]) p.within([s, 0, 0, 1, x, 0], () => { p.at(0, 0, 1, () => { p.p('M-14 -12L14 -12L16 -40C16 -62 -10 -62 -12 -40C-24 -46 -28 -32 -14 -24Z', P.straw); p.rr(-16, -13, 32, 13, 5, P.white); p.heart(3, -34, 6, P.white, { line: 0 }); }, a * s); }); });
add('accessories', 'picnic-basket', 'Bread basket', 'no', basket((p) => { put(p, croissant, -8, 2, 0.6, -20); put(p, loaf, 9, 4, 0.56, 16); }), 'baked');
add('clothing', 'apron-pink', 'Baker’s apron', 'pw', (p) => { p.tube('M-13 -78C-13 -98 13 -98 13 -78', P.rose, 3); p.p('M-15 -80L15 -80L18 -56L30 -52C34 -34 32 -14 28 -4Q0 2 -28 -4C-32 -14 -34 -34 -30 -52L-18 -56Z', P.straw); p.p(`M-20 -34L20 -34L18 -14Q0 -10 -18 -14Z`, P.white, { sh: false, line: 1.5 }); p.heart(0, -23, 6, P.rose, { line: 0 }); p.l(`M-27 -7${waves(-27, 27, -7, 2, 6)}`, P.white, 2.6); });
add('clothing', 'chef-hat', 'Baker’s hat', 'w', (p) => { p.p('M-26 -22C-52 -28 -48 -62 -24 -58C-18 -82 18 -82 24 -58C48 -62 52 -28 26 -22Z', P.white); p.l('M-12 -28L-14 -46M0 -28L0 -50M12 -28L14 -46', P.beige, 2.4); p.rr(-28, -24, 56, 22, 5, P.white); p.l('M-26 -13L26 -13', P.straw, 4); });
add('toys', 'toy-kitchen', 'Little play kitchen', 'gpw', (p) => {
  p.box(0, 0, 0, 74, 40, 50, P.mint); p.box(0, 0, 50, 74, 8, 40, P.mint);
  p.onL(0, 40, 50, () => { p.rr(6, 8, 36, 34, 4, P.white, { sh: false, line: 1.6, cut: false }); p.rr(12, 18, 24, 18, 3, P.straw, { sh: false, line: 1.5, cut: false }); p.rr(48, 8, 20, 34, 3, light(P.mint), { sh: false, line: 1.5, cut: false }); speckle(p, [[14, 13], [21, 13], [28, 13]], P.rose, 1.8); });
  p.onL(0, 8, 90, () => { p.rr(8, 8, 58, 22, 4, P.sky, { sh: false, line: 1.5, cut: false }); });
  p.onT(4, 12, 50, () => { p.el(16, 13, 9, 9, P.steel, { sh: false, line: 1.5 }); p.el(50, 13, 11, 9, P.white, { sh: false, line: 1.5 }); });
  on(p, (q) => { q.p('M-14 -16L14 -16L12 0L-12 0Z', P.rose); q.rr(-16, -20, 32, 6, 3, light(P.rose)); q.el(0, -22, 3, 3, P.white); }, 20, 24, 50, 0.9);
});
add('furniture', 'baking-table', 'Baking table', 'ny', (p) => { table(116, 62, 54, { wood: P.wood })(p); on(p, rollingPin, 46, 24, 58, 1); on(p, (q) => { q.p('M-18 -18L18 -18C16 -4 8 0 0 0C-8 0 -16 -4 -18 -18Z', P.sky); q.el(0, -18, 18, 5, P.cream, { sh: false }); }, 88, 30, 54, 1); }, 'table');
