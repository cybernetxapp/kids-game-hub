import { clampLook, distanceTo, drag, handle, hitTest, MAX_ZOOM, pinch, snapTurn, zoomAt, type PolysOf } from './gesture';
import { commit, redo, start, undo, UNDO_LIMIT } from './history';
import { add, change, duplicate, EDGE, find, MAX_SIZE, MAX_STICKERS, MIN_SIZE, remove, reorder, tidy, type Scene } from './scene';

const size = () => ({ w: 100, h: 100 });
const square: PolysOf = () => [[[-50, -50], [50, -50], [50, 50], [-50, 50]]];
const put = (scene: Scene, x: number, y: number, id = 'burger') => add(scene, { id, x, y, k: 1, r: 0, f: false });
const spot = { x: 500, y: 500, k: 1, r: 0 };

describe('scene', () => {
  it('adds, moves, resizes, turns and mirrors without touching other stickers', () => {
    const a = put(put([], 300, 400), 500, 600);
    expect(a.map((s) => s.uid)).toEqual([1, 2]);
    const b = change(a, 1, { x: 320.04, k: 1.5, r: 90, f: true });
    expect(find(b, 1)).toEqual({ uid: 1, id: 'burger', x: 320, y: 400, k: 1.5, r: 90, f: true });
    expect(b[1]).toBe(a[1]);
    expect(change(b, 1, { x: 320 })).toBe(b);
    expect(change(b, 99, { x: 1 })).toBe(b);
  });

  it('keeps stickers reachable, a sensible size, and their turn between -180 and 180', () => {
    expect(tidy({ uid: 1, id: 'x', x: -999, y: 9999, k: 50, r: 270, f: false })).toMatchObject({ x: EDGE.x0, y: EDGE.y1, k: MAX_SIZE, r: -90 });
    expect(tidy({ uid: 1, id: 'x', x: 0, y: 0, k: 0, r: -540, f: false })).toMatchObject({ k: MIN_SIZE, r: 180 });
  });

  it('copies beside the original, removes, and stops at the limit', () => {
    const a = duplicate(change(put([], 900, 1100), 1, { r: 30, k: 2 }), 1);
    expect(a[1]).toMatchObject({ uid: 2, x: 854, y: 1070, r: 30, k: 2 });
    expect(remove(a, 1).map((s) => s.uid)).toEqual([2]);
    let full: Scene = [];
    for (let i = 0; i < MAX_STICKERS; i++) full = put(full, 500, 500);
    expect(put(full, 1, 1)).toBe(full);
    expect(duplicate(full, 1)).toBe(full);
  });

  it('steps forward and back past stickers it touches, skipping ones far away', () => {
    const s = put(put(put([], 300, 400), 800, 900), 330, 420);
    expect(reorder(s, 1, 1, size).map((x) => x.uid)).toEqual([2, 3, 1]);
    expect(reorder(s, 3, -1, size).map((x) => x.uid)).toEqual([3, 1, 2]);
    expect(reorder(s, 2, 1, size)).toBe(s);
    expect(reorder(s, 1, -1, size)).toBe(s);
  });
});

describe('undo and redo', () => {
  it('walks back and forward, and a new change clears redo', () => {
    const a = put([], 300, 400);
    const b = put(a, 400, 400);
    let h = commit(commit(start([]), a), b);
    h = undo(undo(h));
    expect(h.now).toEqual([]);
    expect(undo(h)).toBe(h);
    h = redo(h);
    expect(h.now).toBe(a);
    h = commit(h, remove(a, 1));
    expect(redo(h)).toBe(h);
    expect(commit(h, h.now)).toBe(h);
  });
  it('remembers a limited number of steps', () => {
    let h = start([]);
    for (let i = 0; i < UNDO_LIMIT + 20; i++) h = commit(h, put([], i, 400));
    expect(h.past).toHaveLength(UNDO_LIMIT);
  });
});

describe('fingers', () => {
  it('drags by exactly how far the finger moved', () => {
    expect(drag(spot, { x: 10, y: 10 }, { x: 40, y: -10 })).toEqual({ ...spot, x: 530, y: 480 });
  });
  it('pinches: spreading doubles, twisting turns, moving carries', () => {
    const out = pinch(spot, { x: 450, y: 500 }, { x: 550, y: 500 }, { x: 600, y: 400 }, { x: 600, y: 600 });
    expect(out.k).toBeCloseTo(2);
    expect(out.r).toBeCloseTo(90);
    expect([out.x, out.y]).toEqual([600, 500]);
    expect(pinch(spot, { x: 499, y: 500 }, { x: 501, y: 500 }, { x: 0, y: 500 }, { x: 1000, y: 500 }).k).toBe(MAX_SIZE);
  });
  it('uses the corner handle to resize and turn around the middle', () => {
    const out = handle(spot, { x: 550, y: 550 }, { x: 400, y: 600 });
    expect(out).toMatchObject({ x: 500, y: 500 });
    expect(out.k).toBeCloseTo(2);
    expect(out.r).toBeCloseTo(90);
  });
  it('settles on upright only when nearly there', () => {
    expect([snapTurn(4), snapTurn(-3), snapTurn(87), snapTurn(20)]).toEqual([0, 0, 90, 20]);
  });
  it('picks the top sticker by its shape, turned and resized, with a little slop', () => {
    const s = change(put(put([], 300, 400), 340, 400), 2, { r: 45, k: 1 });
    expect(hitTest(s, { x: 340, y: 400 }, square)?.uid).toBe(2);
    expect(hitTest(s, { x: 255, y: 355 }, square)?.uid).toBe(1);
    // The corner of the turned square reaches past 50
    expect(distanceTo(s[1], { x: 340, y: 465 }, square)).toBe(0);
    expect(hitTest(s, { x: 245, y: 400 }, square)).toBeNull();
    expect(hitTest(s, { x: 245, y: 400 }, square, 10)?.uid).toBe(1);
  });
  it('zooms around the fingers and never loses the shop off the edge', () => {
    const l = zoomAt({ z: 1, x: 0, y: 0 }, 2, { x: 50, y: 20 });
    expect(l).toEqual({ z: 2, x: -50, y: -20 });
    expect(clampLook({ z: 0.4, x: 90, y: 90 }, 300, 400)).toEqual({ z: 1, x: 0, y: 0 });
    expect(clampLook({ z: 9, x: 9999, y: -9999 }, 300, 400)).toEqual({ z: MAX_ZOOM, x: 300, y: -400 });
  });
});
