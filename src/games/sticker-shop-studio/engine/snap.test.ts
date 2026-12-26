import { iso } from '../art/kit';
import { shapeOf, topsOf } from '../data/shapes';
import { starterScene } from '../data/starters';
import { STICKERS, startSize } from '../data/stickers';
import { SHOP_IDS } from '../data/shops';
import { raise, type Placed, type Scene } from './scene';
import { growFromFeet, nearest, snapper, spotOf } from './snap';

const REACH = 40;
const put = (uid: number, id: string, x: number, y: number, more: Partial<Placed> = {}): Placed => ({ uid, id, x, y, k: 1, r: 0, f: false, ...more });
/** Where a sticker has to be for its drawing's (0, 0) to be at a point. */
const standing = (uid: number, id: string, x: number, y: number, more: Partial<Placed> = {}): Placed => {
  const o = spotOf(put(uid, id, 0, 0, more), [0, 0]);
  return put(uid, id, x - o.x, y - o.y, more);
};
const base = (s: Placed) => spotOf(s, [0, 0]);
const settle = (scene: Scene, s: Placed, reach = REACH, shop: (typeof SHOP_IDS)[number] = 'burger') => {
  const snap = snapper(shop, scene, s)(s, reach);
  return { ...snap, s: { ...s, x: snap.x, y: snap.y, f: snap.f } };
};

const table = put(1, 'burger-table', 500, 850);
const tableTop = (x: number, y: number) => spotOf(table, iso(x, y, 50));

describe('landing on things', () => {
  it('lifts food onto a table from just below its edge, and leaves it be once it is on', () => {
    const edge = tableTop(60, 74);
    const out = settle([table], standing(2, 'burger', edge.x, edge.y + 15, { k: 0.6 }));
    expect(out.held[0]).toBe('top:1:0');
    expect(out.over).toBe(1);
    expect(out.guides.area).toHaveLength(4);
    expect(base(out.s).y).toBeLessThan(edge.y);
    const mid = tableTop(60, 37);
    const on = standing(2, 'burger', mid.x, mid.y, { k: 0.6 });
    const same = settle([table], on);
    expect([same.x, same.y]).toEqual([expect.closeTo(on.x, 3), expect.closeTo(on.y, 3)]);
  });

  it('never moves a sticker further than its reach, wherever it is held', () => {
    for (const shop of SHOP_IDS) {
      const scene = starterScene(shop);
      for (const id of ['burger', 'cat-diner', 'burger-counter', 'menu-burger', 'dress-pink', 'rug-heart', 'burger-tray', 'balloons'])
        for (let x = 60; x < 950; x += 74)
          for (let y = 120; y < 1140; y += 74) {
            const s = put(999, id, x, y, { k: startSize(id), f: shapeOf(id).how === 'wall' && x < 500 });
            const out = settle(scene, s, REACH, shop);
            expect(Number.isFinite(out.x + out.y)).toBe(true);
            // Landing, then a lighter tug along each of two directions
            expect(Math.hypot(out.x - x, out.y - y), `${shop} ${id} ${x},${y}`).toBeLessThanOrEqual(REACH * (1 + 2 * 0.45) + 0.01);
          }
    }
  });

  it('lets go when pulled further, but holds on a little past where it caught', () => {
    const edge = tableTop(60, 74);
    // Tables this low pull from 27.5 units away
    const land = settle([table], standing(2, 'burger', edge.x, edge.y + 5, { k: 0.6 }));
    const far = (d: number) => ({ x: land.x, y: land.y + d });
    const go = snapper('burger', [table], land.s);
    expect(go(far(33), REACH).held).not.toContain('top:1:0');
    expect(go(far(33), REACH, land.held).held).toContain('top:1:0');
    expect(go(far(60), REACH, land.held).held).not.toContain('top:1:0');
  });

  it('puts animals on seats but not on tables, and nothing big on a stool', () => {
    const stool = put(3, 'diner-stool', 300, 900);
    const top = spotOf(stool, [0, -47]);
    expect(settle([stool], standing(2, 'cat-diner', top.x + 6, top.y + 8)).held).toContain('top:3:0');
    const t = tableTop(60, 37);
    expect(settle([table], standing(2, 'cat-diner', t.x, t.y)).held).not.toContain('top:1:0');
    expect(settle([stool], standing(2, 'burger-tray', top.x, top.y, { k: 1.3 })).held).not.toContain('top:3:0');
  });

  it('works on mirrored furniture, and not on tipped-over furniture', () => {
    for (const f of [false, true]) {
      const counter = put(1, 'bakery-counter', 500, 800, { k: 1.3, f });
      const p = spotOf(counter, iso(20, 40, 73));
      const cake = standing(2, 'cake-choc', p.x, p.y + 8, { k: 0.7 });
      expect(settle([counter], cake).held).toContain('top:1:0');
      expect(settle([{ ...counter, r: 20 }], cake).held).not.toContain('top:1:0');
    }
  });

  it('knows the bakery’s own shelves and the clothes rail', () => {
    const loaf = settle([], put(2, 'loaf', 806, 540, { k: 0.72 }), REACH, 'bakery');
    expect(loaf.held).toEqual(['room:0']);
    expect(loaf.over).toBeNull();
    const rack = put(1, 'clothes-rack', 600, 700);
    const bar = spotOf(rack, iso(60, 0, 112));
    const hook = spotOf(put(2, 'dress-pink', 0, 0), [0, -101]);
    const dress = settle([rack], put(2, 'dress-pink', bar.x - hook.x, bar.y - hook.y + 20));
    const at = spotOf(dress.s, [0, -101]);
    const near = nearest([spotOf(rack, iso(0, 0, 112)), spotOf(rack, iso(130, 0, 112))], at);
    expect(Math.hypot(at.x - near.x, at.y - near.y)).toBeLessThan(0.01);
  });

  it('draws it over the surface and whatever stands further back, but keeps an order that already works', () => {
    const p = tableTop(60, 20);
    const q = tableTop(60, 55);
    const cola = standing(3, 'cola', p.x, p.y, { k: 0.5 });
    const me = standing(2, 'burger', q.x, q.y, { k: 0.5 });
    const scene = [me, table, cola];
    const { over } = settle(scene, me);
    expect(over).toBe(3);
    expect(raise(scene, 2, over!).map((s) => s.uid)).toEqual([1, 3, 2]);
    expect(raise([table, cola, me], 2, 3)).toHaveLength(3);
    const fine = [table, cola, me];
    expect(raise(fine, 2, 3)).toBe(fine);
  });
});

describe('floor and walls', () => {
  it('sets furniture flat against the wall it is pushed up to', () => {
    // Its back corner is a little way off the right wall
    const [x, y] = iso(200, 9);
    const out = settle([], standing(1, 'cake-cabinet', 500 + x, 600 + y));
    expect(out.held).toEqual(['wall-right']);
    const back = base(out.s);
    expect((back.y - 600) * 2 - (back.x - 500) / Math.cos(Math.PI / 6)).toBeCloseTo(0, 3);
    expect(out.guides.lines).toHaveLength(1);
  });

  it('lines furniture up side by side, touching', () => {
    const at = (gx: number, gy: number) => iso(gx, gy).map((v, i) => v + (i ? 600 : 500));
    const [ax, ay] = at(100, 200);
    const [bx, by] = at(220 + 7, 200 - 6);
    const a = standing(1, 'burger-table', ax, ay);
    const out = settle([a], standing(2, 'burger-table', bx, by));
    const [wx, wy] = at(220, 200);
    expect(base(out.s).x).toBeCloseTo(wx, 3);
    expect(base(out.s).y).toBeCloseTo(wy, 3);
    expect(out.guides.lines).toHaveLength(2);
  });

  it('keeps feet on the floor near its edge, and leaves things alone far from it', () => {
    const well = standing(1, 'teddy', 600, 800);
    expect(settle([], well)).toMatchObject({ x: expect.closeTo(well.x, 3), y: expect.closeTo(well.y, 3), held: [] });
    const low = settle([], standing(1, 'teddy', 640, 665));
    expect(low.held).toEqual(['floor']);
    expect(base(low.s).y).toBeGreaterThan(665);
    const sky = standing(1, 'teddy', 700, 400);
    expect(settle([], sky)).toMatchObject({ x: sky.x, y: sky.y, held: [] });
  });

  it('turns signs to face along their wall, unless they were turned the other way on purpose', () => {
    const sign = put(1, 'menu-burger', 750, 400);
    expect(snapper('burger', [], sign)({ x: 250, y: 400 }, REACH).f).toBe(true);
    const odd = put(1, 'menu-burger', 750, 400, { f: true });
    expect(snapper('burger', [], odd)({ x: 250, y: 400 }, REACH)).toMatchObject({ x: 250, y: 400, f: true });
  });

  it('hangs pictures level with each other along the slope of the wall', () => {
    const [x, y] = iso(100, 0, 300);
    const [x2, y2] = iso(260, 0, 306);
    const a = standing(1, 'picture-flower', 500 + x, 600 + y);
    const out = settle([a], standing(2, 'picture-flower', 500 + x2, 600 + y2));
    const c = base(out.s);
    expect(c.y - base(a).y).toBeCloseTo((c.x - base(a).x) * Math.tan(Math.PI / 6), 3);
    expect(out.guides.lines).toHaveLength(1);
  });

  it('leaves balloons, bunting and other floating things alone, and never turns or resizes anything', () => {
    for (const id of ['balloons', 'bunting', 'chandelier']) expect(settle(starterScene('candy'), put(99, id, 333, 444))).toMatchObject({ x: 333, y: 444, held: [] });
  });
});

describe('sizes', () => {
  it('grows a standing sticker from its feet', () => {
    const cat = standing(1, 'cat-diner', 400, 900);
    const big = growFromFeet(cat, 1.6);
    expect(big.k).toBe(1.6);
    expect(base(big).x).toBeCloseTo(400, 1);
    expect(base(big).y).toBeCloseTo(900, 1);
  });
  it('describes every sticker, with surfaces inside the picture they belong to', () => {
    for (const { id } of STICKERS) {
      const shape = shapeOf(id);
      expect(['free', 'wall', 'hook', 'stand']).toContain(shape.how);
      for (const top of topsOf(id)) {
        const s = put(1, id, 500, 700);
        const p = spotOf(s, 'oval' in top ? [0, top.oval[0]] : iso(top.rect.x + top.rect.w / 2, top.rect.y + top.rect.d / 2, top.z));
        const out = settle([s], put(2, top.seat ? 'cat-diner' : 'burger', 0, 0, { k: 0.5, ...(() => { const q = standing(2, top.seat ? 'cat-diner' : 'burger', p.x, p.y, { k: 0.5 }); return { x: q.x, y: q.y }; })() }));
        expect(out.held[0], id).toBe('top:1:0');
      }
    }
  });
});
