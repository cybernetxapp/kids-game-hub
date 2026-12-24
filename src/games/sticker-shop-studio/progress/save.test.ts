import { starterScene } from '../data/starters';
import { ALBUM_MAX, deleteCreation, emptySave, finishChallenge, keepScene, readSave, saveCreation, starsOf } from './save';

const scene = starterScene('bakery');

describe('save', () => {
  it('restores every position, size, turn, mirror and layer exactly', () => {
    let s = keepScene(emptySave(), 'bakery', scene.map((p, i) => ({ ...p, r: i, f: i % 2 === 0 })));
    s = finishChallenge(saveCreation(s, 'bakery', 5).save, 'burger-friends');
    expect(readSave(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('keeps shops independent', () => {
    const s = keepScene(keepScene(emptySave(), 'bakery', scene), 'candy', []);
    expect(s.shops).toMatchObject({ bakery: scene, candy: [], burger: null, fashion: null });
    expect(s.last).toBe('candy');
  });

  it('mends damaged saves and never throws', () => {
    for (const bad of [null, 5, 'x', [], {}, { shops: 3, album: {}, done: 'no', last: 'zoo', challenge: 'nope' }]) expect(readSave(bad)).toEqual(emptySave());
    const s = readSave({
      shops: { burger: [{ uid: 1, id: 'burger', x: 500, y: 500 }, { uid: 1, id: 'cola', x: 400, y: 9e9, k: 'big' }, { id: 'gone', x: 1, y: 1 }, null, { id: 'burger', x: NaN, y: 2 }] },
      album: [null, { id: 1, shop: 'zoo', stickers: [] }, { id: 2, shop: 'candy', stickers: [] }, { id: 2, shop: 'candy', stickers: [] }],
      done: ['burger-lunch', 'burger-lunch', 'made-up'],
    });
    expect(s.shops.burger!.map((p) => [p.uid, p.id, p.k])).toEqual([[1, 'burger', 1], [2, 'cola', 1]]);
    expect(s.album.map((c) => c.id)).toEqual([2]);
    expect(starsOf(s)).toBe(1);
  });

  it('puts a copy in the album once, and never past its limit', () => {
    let s = keepScene(emptySave(), 'bakery', scene);
    s = saveCreation(s, 'bakery', 1).save;
    expect(saveCreation(s, 'bakery', 2).result).toBe('already');
    s = keepScene(s, 'bakery', []);
    expect(s.album[0].stickers).toEqual(scene);
    for (let i = 1; i < ALBUM_MAX; i++) s = saveCreation(keepScene(s, 'bakery', [{ ...scene[0], x: 100 + i }]), 'bakery', i).save;
    expect(s.album).toHaveLength(ALBUM_MAX);
    s = keepScene(s, 'bakery', []);
    expect(saveCreation(s, 'bakery', 9)).toEqual({ save: s, result: 'full' });
    expect(deleteCreation(s, s.album[3].id).album).toHaveLength(ALBUM_MAX - 1);
  });

  it('pays a challenge once', () => {
    const s = finishChallenge({ ...emptySave(), challenge: 'candy-pink' }, 'candy-pink');
    expect([starsOf(s), s.challenge]).toEqual([2, null]);
    expect(starsOf(finishChallenge(s, 'candy-pink'))).toBe(2);
  });
});
