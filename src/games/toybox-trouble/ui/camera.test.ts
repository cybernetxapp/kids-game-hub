import { camera, type Box } from './Board';
import { squareCentre } from '../engine/board';

const phone: Box = { w: 375, h: 812, l: 0, t: 176, r: 0, b: 245 };
const desktop: Box = { w: 1280, h: 800, l: 312, t: 0, r: 0, b: 0 };
const none = { x: 0, y: 0 };

/** Where a square's centre lands on screen. */
function onScreen(box: Box, focus: number, sq: number, overview = false, peek = none) {
  const v = camera(box, overview, focus, peek);
  const c = squareCentre(sq);
  return { x: v.x + (c.x / 10) * v.size, y: v.y + (c.y / 10) * v.size, v };
}

describe('board camera', () => {
  it.each([
    ['phone', phone],
    ['desktop', desktop],
  ])('keeps the toy in the free space (not under the panels) on a %s', (_n, box) => {
    for (let sq = 1; sq <= 100; sq++) {
      const p = onScreen(box, sq, sq);
      expect(p.x).toBeGreaterThan(box.l);
      expect(p.x).toBeLessThan(box.w - box.r);
      expect(p.y).toBeGreaterThan(box.t);
      expect(p.y).toBeLessThan(box.h - box.b);
    }
  });

  it('centres the toy when it is away from the edges', () => {
    const p = onScreen(desktop, 45, 45);
    expect(p.x).toBeCloseTo(desktop.l + (desktop.w - desktop.l) / 2, 0);
    expect(p.y).toBeCloseTo(desktop.h / 2, 0);
  });

  it('never pulls the board far past its edge', () => {
    for (const sq of [1, 10, 91, 100]) {
      const { v } = onScreen(phone, sq, sq);
      const sqPx = v.size / 10;
      expect(v.x).toBeLessThanOrEqual(phone.l + sqPx * 0.35 + 0.01);
      expect(v.x + v.size).toBeGreaterThanOrEqual(phone.w - sqPx * 0.35 - 0.01);
      expect(v.y).toBeLessThanOrEqual(phone.t + sqPx * 0.35 + 0.01);
      expect(v.y + v.size).toBeGreaterThanOrEqual(phone.h - phone.b - sqPx * 0.35 - 0.01);
    }
  });

  it('squares stay a comfortable size for small hands', () => {
    for (const box of [phone, desktop, { w: 812, h: 375, l: 340, t: 0, r: 0, b: 0 }]) {
      const sq = camera(box, false, 50, none).size / 10;
      expect(sq).toBeGreaterThanOrEqual(56);
      expect(sq).toBeLessThanOrEqual(120);
    }
  });

  it('the whole-board view fits the board inside the free space', () => {
    for (const box of [phone, desktop]) {
      const v = camera(box, true, 50, { x: 500, y: 500 });
      expect(v.x).toBeGreaterThanOrEqual(box.l);
      expect(v.y).toBeGreaterThanOrEqual(box.t);
      expect(v.x + v.size).toBeLessThanOrEqual(box.w - box.r);
      expect(v.y + v.size).toBeLessThanOrEqual(box.h - box.b);
    }
  });

  it('a drag peeks around, but only as far as the board goes', () => {
    const base = camera(phone, false, 6, none);
    const up = camera(phone, false, 6, { x: 0, y: 200 });
    expect(up.y).toBeGreaterThan(base.y);
    const far = camera(phone, false, 6, { x: 0, y: 99999 });
    expect(far.y).toBeLessThanOrEqual(phone.t + (far.size / 10) * 0.35 + 0.01);
  });

  it('works before the screen has been measured', () => {
    const v = camera({ w: 0, h: 0, l: 0, t: 0, r: 0, b: 0 }, false, 1, none);
    expect(Number.isFinite(v.x) && Number.isFinite(v.y) && v.size > 0).toBe(true);
  });
});
