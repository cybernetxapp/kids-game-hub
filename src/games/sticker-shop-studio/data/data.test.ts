import { artOf, sceneSvg } from '../art';
import { MAX_STICKERS, tidy, type Scene } from '../engine/scene';
import { CHALLENGES, challengeById, check, TOTAL_STARS } from './challenges';
import { isOpen, newlyOpen, nextSet, SETS } from './sets';
import { SHOP_IDS, SHOPS } from './shops';
import { starterScene } from './starters';
import { CATEGORIES, libraryPage, STICKER_BY_ID, STICKERS, startSize } from './stickers';

const free = STICKERS.filter((d) => !d.set);
const sceneOf = (ids: string[]): Scene => ids.map((id, i) => tidy({ uid: i + 1, id, x: 500, y: 600, k: 1, r: 0, f: false }));

describe('sticker collection', () => {
  it('has far more than 100 stickers, each with its own id and name', () => {
    expect(STICKERS.length).toBeGreaterThanOrEqual(200);
    expect(free.length).toBeGreaterThanOrEqual(100);
    expect(new Set(STICKERS.map((d) => d.id)).size).toBe(STICKERS.length);
    expect(new Set(STICKERS.map((d) => d.name)).size).toBe(STICKERS.length);
  });

  it('draws every sticker as clean vector art with no emoji, web links or see-through mistakes', () => {
    for (const d of STICKERS) {
      const a = artOf(d.id);
      expect(a.w, d.id).toBeGreaterThan(20);
      expect(a.h, d.id).toBeGreaterThan(20);
      expect(a.polys.length, d.id).toBeGreaterThan(0);
      expect(a.body, d.id).not.toMatch(/NaN|undefined|Infinity|<text|<image|https?:/);
      expect(a.url.startsWith('data:image/svg+xml'), d.id).toBe(true);
      const size = startSize(d.id);
      expect(size, d.id).toBeGreaterThan(0.3);
      expect(size, d.id).toBeLessThan(3);
    }
  });

  it('offers all twelve kinds of sticker in every shop without needing any stars', () => {
    expect(CATEGORIES).toHaveLength(12);
    for (const shop of SHOP_IDS)
      for (const c of CATEGORIES) {
        const page = libraryPage(shop, c.id);
        const all = [...page.mine, ...page.others];
        expect(all.every((d) => d.cat === c.id)).toBe(true);
        expect(new Set(all.map((d) => d.id)).size).toBe(all.length);
        // "Special" is the treats page; everything else always has something to use.
        if (c.id !== 'special') expect(all.some((d) => isOpen(d, 0)), `${shop} ${c.id}`).toBe(true);
      }
  });

  it('gives each shop its own stickers, and reaches every sticker from every shop', () => {
    for (const shop of SHOP_IDS) {
      expect(STICKERS.filter((d) => d.shop === shop).length).toBeGreaterThanOrEqual(30);
      const reached = CATEGORIES.flatMap((c) => Object.values(libraryPage(shop, c.id)).flat());
      expect(reached).toHaveLength(STICKERS.length);
    }
  });
});

describe('shops', () => {
  it('has four shops, each with a different ready-made layout', () => {
    expect(SHOPS).toHaveLength(4);
    const seen = SHOP_IDS.map((id) => {
      const scene = starterScene(id);
      expect(scene.length).toBeGreaterThan(8);
      expect(scene.length).toBeLessThan(MAX_STICKERS);
      expect(scene.map(tidy)).toEqual(scene);
      expect(new Set(scene.map((s) => s.uid)).size).toBe(scene.length);
      for (const s of scene) expect(STICKER_BY_ID.get(s.id)?.set, s.id).toBeUndefined();
      const svg = sceneSvg(id, scene, 300);
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
      return JSON.stringify(scene);
    });
    expect(new Set(seen).size).toBe(4);
  });
});

describe('challenges and stars', () => {
  it('has three ideas per shop, none of them already done by the ready-made shop', () => {
    for (const id of SHOP_IDS) expect(CHALLENGES.filter((c) => c.shop === id)).toHaveLength(3);
    // Every counted goal still needs something from the child ("1 oven" may be standing there already).
    for (const c of CHALLENGES) for (const t of check(c, starterScene(c.shop)).ticks) if (t.goal.need > 1) expect(t.done, `${c.id}: ${t.goal.text}`).toBe(false);
  });

  it('can always be finished with the stickers that are open from the start', () => {
    for (const c of CHALLENGES) {
      const use: string[] = [];
      for (const goal of c.goals)
        for (const d of free) {
          if (check({ ...c, goals: [goal] }, sceneOf(use)).done) break;
          const before = goal.count(use.map((id) => STICKER_BY_ID.get(id)!));
          if (goal.count([...use, d.id].map((id) => STICKER_BY_ID.get(id)!)) > before) use.push(d.id);
        }
      expect(check(c, sceneOf(use)).done, c.id).toBe(true);
      expect(use.length, c.id).toBeLessThan(MAX_STICKERS);
      for (const g of c.goals) expect(STICKER_BY_ID.has(g.hint), g.hint).toBe(true);
    }
  });

  it('counts copies once where a goal asks for different things', () => {
    const lunch = challengeById('burger-lunch')!;
    expect(check(lunch, sceneOf(['burger', 'burger', 'burger', 'burger', 'cola', 'cola', 'cola'])).ticks.map((t) => [t.have, t.done])).toEqual([[1, false], [3, true]]);
  });

  it('opens every collection by the last star, and never locks ordinary stickers', () => {
    expect(SETS.at(-1)!.stars).toBeLessThanOrEqual(TOTAL_STARS);
    expect(STICKERS.every((d) => isOpen(d, TOTAL_STARS))).toBe(true);
    expect(newlyOpen(1, 5).map((s) => s.id)).toEqual(['party', 'garden']);
    expect(newlyOpen(2, 4)).toEqual([]);
    expect(nextSet(0)?.id).toBe('party');
    expect(nextSet(TOTAL_STARS)).toBeUndefined();
    for (const s of SETS) expect(STICKERS.filter((d) => d.set === s.id).length).toBeGreaterThan(3);
  });
});
