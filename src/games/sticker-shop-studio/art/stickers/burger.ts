import { animal, bow, cap, headband, paperHat, wearApron, wearDress, wearOveralls, wearShirt } from '../animals';
import { burger, cherry, cola, fries, hotdog, juice, lemonSlice, milkshake, nuggets, onionRings, pizza, put, speckle, taco, both } from '../bits';
import { board, checks, chair, counter, dinerStool, on, sofa, stripes, table } from '../iso';
import { dark, INK, iso, light, P } from '../kit';
import { sheet } from './sheet';

const { defs, add } = sheet('burger');
export default defs;

// Characters
add('characters', 'bear-chef', 'Biscuit the chef bear', 'nw', animal({ kind: 'bear', fur: '#D9A57C', wear: wearApron(P.white, 'bun'), hat: paperHat(P.red), hold: (p) => p.at(0, 0, 0.5, () => burger()(p)) }), 'welcome');
add('characters', 'fox-burger', 'Maple the hungry fox', 'ob', animal({ kind: 'fox', fur: '#F6B27A', wear: wearOveralls(P.blue), hold: (p) => p.at(0, 1, 0.55, () => burger(2)(p)) }));
add('characters', 'dog-fries', 'Toffee the puppy', 'ynr', animal({ kind: 'dog', fur: '#FBE3BC', fur2: '#D39B6C', wear: wearShirt(P.red, P.white), sleeve: P.red, hat: cap(P.red), hold: (p) => p.at(0, 3, 0.5, () => fries()(p)) }));
add('characters', 'panda-shake', 'Pudding the panda', 'wg', animal({ kind: 'panda', fur: P.white, wear: wearShirt(P.aqua), sleeve: P.aqua, hold: (p) => p.at(0, 6, 0.46, () => milkshake(P.straw, P.sky)(p)) }));
add('characters', 'mouse-waiter', 'Pip the mouse waiter', 'wrb', animal({ kind: 'mouse', fur: '#D5CFDB', wear: wearDress(P.red, P.white), sleeve: P.red, hat: headband(P.red), hold: (p) => {
  p.el(0, -6, 24, 6, P.steel);
  p.at(-9, -8, 0.32, () => cola(p));
  p.at(8, -8, 0.36, () => burger()(p));
} }), 'welcome');
add('characters', 'cat-diner', 'Peaches the cat', 'wop', animal({ kind: 'cat', fur: P.white, fur2: '#F7C08A', patch: 'eye', wear: wearDress(P.straw), sleeve: P.straw, hat: bow(P.rose), pose: 'wave', eyes: 'happy' }), 'welcome');

// Food
add('food', 'burger', 'Cheeseburger', 'yng', burger(), 'meal');
add('food', 'burger-double', 'Double burger', 'yng', burger(2), 'meal');
add('food', 'fries', 'Fries', 'yr', fries(), 'meal');
add('food', 'hotdog', 'Hot dog', 'ory', hotdog, 'meal');
add('food', 'pizza', 'Pizza slice', 'yr', pizza, 'meal');
add('food', 'nuggets', 'Nugget bucket', 'opw', nuggets, 'meal');
add('food', 'onion-rings', 'Onion rings', 'ob', onionRings, 'meal');
add('food', 'taco', 'Taco', 'ygr', taco, 'meal');
add('food', 'burger-tray', 'Burger meal', 'ryn', (p) => {
  p.box(0, 0, 0, 104, 74, 5, P.red);
  p.onT(7, 7, 5, () => {
    p.rr(0, 0, 90, 60, 4, P.white, { sh: false, line: 1.5, cut: false });
    checks(p, 90, 60, 9, 6, P.pink, 0.8);
  });
  on(p, cola, 28, 18, 5, 0.62);
  on(p, fries(), 78, 24, 5, 0.66);
  on(p, burger(), 48, 56, 5, 0.72);
}, 'meal');

// Drinks
add('drinks', 'cola', 'Fizzy cola', 'rwb', cola);
add('drinks', 'shake-strawberry', 'Strawberry milkshake', 'pwr', milkshake(P.straw, P.rose), 'sweet');
add('drinks', 'shake-choc', 'Chocolate milkshake', 'nw', milkshake('#C79273', P.sky), 'sweet');
add('drinks', 'shake-mint', 'Mint milkshake', 'gw', milkshake(P.aqua, P.butter), 'sweet');
add('drinks', 'lemonade', 'Lemonade', 'yw', juice(P.butter, lemonSlice));
add('drinks', 'shake-tray', 'Milkshake tray', 'pgn', (p) => {
  p.box(0, 0, 0, 108, 52, 5, P.wood);
  on(p, milkshake(P.straw, P.rose), 22, 26, 5, 0.66);
  on(p, milkshake('#C79273', P.sky), 54, 26, 5, 0.66);
  on(p, milkshake(P.aqua, P.butter, cherry), 86, 26, 5, 0.66);
}, 'sweet');

// Furniture
add('furniture', 'burger-table', 'Checked table', 'rwn', table(120, 74, 50, { check: P.red, top: P.white }), 'table');
add('furniture', 'burger-counter', 'Burger counter', 'rwn', counter({
  w: 170, c: P.white, top: P.wood,
  front: (p, w, h) => { stripes(p, w, h, 11, P.red, 0.8); p.l(`M0 0L${w} 0L${w} ${h}L0 ${h}Z`, INK, 1.8); p.at(w / 2, h / 2 + 16, 0.62, () => { p.el(0, -26, 48, 45, P.cream); burger()(p); }); },
  side: (p, d, h) => { stripes(p, d, h, 5, P.red, 0.8); p.l(`M0 0L${d} 0L${d} ${h}L0 ${h}Z`, INK, 1.8); },
}), 'counter');
add('furniture', 'diner-stool', 'Diner stool', 'rw', dinerStool(P.red), 'seat');
add('furniture', 'diner-sofa', 'Booth seat', 'yo', sofa(P.honey, P.cream), 'seat');
add('furniture', 'burger-chair', 'Wooden chair', 'nr', chair(P.wood, P.red), 'seat');

// Shop equipment
add('equipment', 'grill', 'Sizzling grill', 'wn', (p) => {
  p.box(0, 0, 0, 104, 58, 60, P.grey);
  p.onL(0, 58, 60, () => {
    p.rr(8, 26, 88, 28, 5, light(P.grey, 0.5), { sh: false, line: 1.6, cut: false });
    p.l('M20 34L84 34', P.steel, 4);
    for (const x of [18, 40, 62, 84]) { p.el(x, 13, 6, 6, P.red, { line: 1.5, cut: false }); p.l(`M${x} 13L${x} 8`, P.white, 2); }
  });
  p.box(-3, -3, 60, 110, 64, 7, P.steel);
  p.onT(6, 6, 67, () => p.rr(0, 0, 92, 46, 4, '#8D8791', { sh: false, line: 1.6, cut: false }));
  for (const [x, y] of [[20, 18], [46, 18], [72, 18], [33, 40], [60, 40]]) {
    const [X, Y] = iso(x, y, 67);
    p.cyl(X, Y, 11, 4, P.choc, light(P.choc, 0.2));
  }
  for (const x of [18, 40, 62]) { const [X, Y] = iso(x + 6, 20, 90); p.l(`M${X} ${Y}Q${X - 6} ${Y - 7} ${X} ${Y - 14}Q${X + 6} ${Y - 21} ${X} ${Y - 28}`, '#D9C4BC', 2.8); }
});
add('equipment', 'fryer', 'Fry station', 'yrw', (p) => {
  p.box(0, 0, 0, 76, 56, 62, P.butter);
  p.onL(0, 56, 62, () => { p.rr(8, 18, 60, 34, 5, P.cream, { sh: false, line: 1.6, cut: false }); p.at(38, 47, 0.42, () => fries()(p)); });
  p.box(-3, -3, 62, 82, 62, 6, P.steel);
  p.onT(8, 8, 68, () => { p.rr(0, 0, 28, 40, 3, P.honey, { sh: false, line: 1.7, cut: false }); p.rr(32, 0, 28, 40, 3, P.honey, { sh: false, line: 1.7, cut: false }); });
  const [a, b] = iso(22, 28, 74);
  p.at(a, b, 0.72, () => { p.tube('M14 -14L40 -34', P.choc, 4); p.p('M-20 -22L20 -22L15 0L-15 0Z', P.grey); p.l('M-10 -22L-8 0M0 -22L0 0M10 -22L8 0M-18 -11L18 -11', INK, 1.2); for (const x of [-12, -4, 4, 12]) p.at(x, -20, 1, () => p.rr(-3, -16, 6, 18, 2, P.butter, { sh: false }), x); });
});
add('equipment', 'drinks-machine', 'Drinks machine', 'rw', (p) => {
  p.box(0, 0, 0, 80, 46, 104, P.red);
  p.onL(0, 46, 104, () => {
    p.rr(7, 7, 66, 26, 5, P.white, { sh: false, line: 1.6, cut: false });
    p.text('FIZZ', 40, 20, 13, P.rose, { w: 3.4 });
    p.rr(7, 40, 66, 42, 4, dark(P.red, 0.25), { sh: false, line: 1.6, cut: false });
    [P.honey, P.leaf, P.blue].forEach((c, i) => { p.el(19 + i * 21, 45, 5.5, 5.5, c, { line: 1.4, cut: false }); p.rr(16 + i * 21, 51, 6, 9, 1.5, P.steel, { sh: false, line: 1.3, cut: false }); });
    p.at(40, 80, 0.32, () => cola(p));
  });
});
add('equipment', 'food-warmer', 'Burger shelf', 'nyr', (p) => {
  p.box(0, 0, 0, 96, 36, 110, P.wood);
  p.onL(0, 36, 110, () => p.rr(6, 6, 84, 98, 4, P.cream, { sh: false, line: 1.6, cut: false }));
  for (const z of [72, 40, 8]) {
    [[18, 36], [48, 36], [78, 36]].forEach(([x, y], i) => on(p, z === 40 ? fries(i % 2 ? P.straw : P.red) : burger(), x, y, z + 1, z === 40 ? 0.38 : 0.36));
    p.onL(4, 37, z + 1, () => p.rr(0, 0, 88, 6, 2, P.caramel, { sh: false, line: 1.5 }));
  }
}, 'display');
add('equipment', 'sauces', 'Sauce bottles', 'ryg', (p) => {
  const bottle = (x: number, y: number, c: string) => p.at(x, y, 1, () => { p.p('M-4 -52L4 -52L7 -40L-7 -40Z', c); p.p('M-13 -40Q0 -46 13 -40L13 -3Q0 3 -13 -3Z', c); p.rr(-9, -29, 18, 15, 3, P.cream, { sh: false, line: 1.4 }); p.dot(0, -21.5, 3.6, c); p.shine('M-9 -36L-9 -32', 2.4); });
  bottle(-26, -5, P.red); bottle(26, -5, P.leaf); bottle(0, 3, P.honey);
});

// Signs
add('signs', 'sign-burgers', 'BURGERS sign', 'oyr', (p) => {
  board(p, 190, 56, P.apricot, P.cream, 10, 14);
  p.onL(0, 0, 0, () => p.text('BURGERS', 95, 28, 25, P.red, { w: 5.6, edge: 1.6, hop: 0.5, gap: 3.4 }));
});
add('signs', 'menu-burger', 'Burger menu', 'nyr', (p) => {
  board(p, 100, 86, P.caramel, P.cocoa, 6);
  p.onL(0, 0, 0, () => {
    p.text('MENU', 50, 20, 13, P.butter, { w: 3 });
    p.at(26, 54, 0.36, () => burger()(p)); p.at(26, 78, 0.3, () => fries()(p)); p.at(74, 78, 0.32, () => cola(p)); p.at(74, 48, 0.36, () => hotdog(p));
    p.l('M42 46L54 46M42 70L54 70', P.white, 2.6);
  });
});
add('signs', 'sign-giant-burger', 'Giant burger sign', 'yng', (p) => { p.tube('M0 0L0 -30', P.steel, 8); p.el(0, 2, 22, 8, P.steel); put(p, burger(2), 0, -26, 1.7); }, 'meal');
add('signs', 'new-board', 'NEW board', 'nwr', (p) => {
  p.p('M22 -92L48 -86L60 -6L40 -2Z', P.caramel);
  p.p('M-30 -84L24 -98L40 -14L-14 4Z', P.wood);
  p.p('M-23 -78L20 -89L32 -18L-10 -5Z', P.white, { sh: false, line: 1.6 });
  p.within([0.97, -0.25, 0.17, 0.98, 1, -72], () => p.text('NEW', 0, 0, 14, P.rose, { w: 4 }));
  p.at(12, -16, 0.52, () => hotdog(p), -14);
}, 'welcome');

// Decorations and toys
add('decor', 'lamp-stripy', 'Stripy lamp', 'py', (p) => {
  p.tube('M0 -84L0 -52', P.choc, 4); p.el(0, -86, 12, 5, P.choc);
  p.el(0, -9, 11, 9, P.butter);
  p.p('M-16 -52Q0 -58 16 -52L34 -14Q0 0 -34 -14Z', P.straw);
  p.clip('M-16 -52Q0 -58 16 -52L34 -14Q0 0 -34 -14Z', () => p.p('M-9 -58L-3 -58L-6 0L-20 0ZM9 -58L3 -58L6 0L20 0Z', P.white, { line: 0, op: 0.8 }));
  p.l('M-16 -52Q0 -58 16 -52L34 -14Q0 0 -34 -14Z', INK, 2.3);
}, 'light');
add('decor', 'picture-burger', 'Burger picture', 'ny', (p) => { board(p, 62, 62, P.wood, P.butter, 5); p.onL(0, 0, 0, () => p.at(31, 48, 0.55, () => burger()(p))); });
add('decor', 'check-flags', 'Diner flags', 'rwy', (p) => {
  p.wire('M-90 -30Q0 6 90 -30');
  for (let i = 0; i < 7; i++) { const t = i / 6; const x = -78 + 156 * t; const y = -26 + Math.sin(t * Math.PI) * 13; p.p(`M${x - 12} ${y}L${x + 12} ${y + 1}L${x} ${y + 28}Z`, [P.red, P.white, P.honey][i % 3]); }
}, 'party');
add('toys', 'food-truck', 'Toy food truck', 'rwy', (p) => {
  p.box(0, 0, 14, 92, 48, 56, P.red);
  p.box(92, 4, 14, 30, 40, 40, P.red);
  p.onR(122, 44, 50, () => { p.rr(5, 4, 30, 16, 3, P.sky, { sh: false, line: 1.6 }); p.el(8, 29, 3.5, 3.5, P.butter, { line: 1.3 }); p.el(32, 29, 3.5, 3.5, P.butter, { line: 1.3 }); });
  p.onL(96, 44, 50, () => p.rr(3, 4, 19, 16, 3, P.sky, { sh: false, line: 1.6 }));
  p.onL(12, 48, 62, () => p.rr(0, 0, 62, 28, 3, P.cream, { sh: false, line: 1.7 }));
  on(p, burger(), 32, 50, 34, 0.32); on(p, cola, 58, 50, 34, 0.3);
  for (let i = 0; i < 6; i++) p.poly([iso(8 + i * 12, 48, 70), iso(20 + i * 12, 48, 70), iso(20 + i * 12, 64, 56), iso(8 + i * 12, 64, 56)], i % 2 ? P.white : P.rose, { sh: false, r: 1 });
  p.onL(0, 48, 14, () => { for (const x of [20, 100]) { p.el(x, 4, 11, 11, '#8A7078', { sh: false }); p.el(x, 4, 4.5, 4.5, P.grey, { line: 1.3 }); } });
  on(p, burger(), 46, 24, 70, 0.62);
});
add('toys', 'robot', 'Tin robot', 'by', (p) => {
  both(p, () => { p.rr(5, -14, 14, 14, 4, P.steel); p.at(26, -46, 1, () => p.rr(-5, 0, 10, 26, 5, P.aqua), -14); });
  p.rr(-22, -52, 44, 40, 7, P.blue); p.rr(-14, -44, 28, 18, 4, P.cream, { sh: false, line: 1.5 }); p.heart(0, -36, 5, P.rose, { line: 0 });
  p.tube('M0 -84L0 -94', P.steel, 3); p.el(0, -97, 5, 5, P.rose); p.rr(-27, -86, 54, 34, 10, P.sky);
  both(p, () => { p.el(10, -70, 5, 5.5, P.white, { line: 1.5 }); p.dot(10, -70, 2.4, INK); p.dot(19, -61, 3, P.straw); }); p.l('M-5 -60Q0 -56 5 -60', INK, 2);
  speckle(p, [[-10, -21], [0, -21], [10, -21]], P.butter, 2.6);
});
