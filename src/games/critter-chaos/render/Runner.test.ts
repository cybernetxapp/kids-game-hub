import { Sound } from '../audio/Sound';
import { ABILITY_IDS } from '../data/abilities';
import { Runner, smoothGap, type RunnerCallbacks } from './Runner';

/** The game loop, driven by a pretend screen. */
class StubPath {}
for (const k of ['addPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo']) (StubPath.prototype as Record<string, unknown>)[k] = () => {};

let frame: FrameRequestCallback | null = null;
let clock = 0;
const nothing = () => {};
const cb: RunnerCallbacks = { onModal: nothing, onHud: nothing, onBuild: nothing, onBossWarn: nothing, onBossIn: nothing, onNote: nothing, onBank: nothing, onEnd: nothing };

function start() {
  const r = new Runner(document.createElement('canvas'), { critter: 'nutty', critterLevel: 1, world: 'woods', mode: 'adventure', difficulty: 'easy', abilities: ABILITY_IDS, seed: 1 }, new Sound(), cb);
  r.resize(844, 390, 2);
  r.sim.director.update = nothing;
  const draw = vi.spyOn(r.renderer, 'draw').mockImplementation(nothing);
  /** Shows `n` pictures, `ms` apart, and returns how many steps the run took for each one drawn. */
  const show = (n: number, ms: () => number) => {
    const steps: number[] = [];
    for (let i = 0; i < n; i++) {
      clock += ms();
      const before = r.sim.tick;
      const drawn = draw.mock.calls.length;
      const f = frame!;
      frame = null;
      f(clock);
      if (draw.mock.calls.length > drawn) steps.push(r.sim.tick - before);
    }
    return steps;
  };
  show(2, () => 1000 / 60);
  return { r, show };
}

describe('the game loop', () => {
  beforeEach(() => {
    clock = 0;
    vi.stubGlobal('Path2D', StubPath);
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => ((frame = f), 1));
    vi.stubGlobal('cancelAnimationFrame', nothing);
    const ctx = new Proxy({} as Record<string | symbol, unknown>, {
      get: (t, p) => (p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : typeof p === 'string' && p.startsWith('create') ? () => ({ addColorStop() {} }) : nothing),
      set: (t, p, v) => ((t[p] = v), true),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('moves exactly one step for every picture on an ordinary screen, even one that is a little early or late', () => {
    const { r, show } = start();
    let i = 0;
    const steps = show(600, () => 1000 / 60 + [0.9, -0.7, 0.2, -0.8, 0.6, -0.2][i++ % 6]);
    expect(steps).toHaveLength(600);
    expect(steps.every((n) => n === 1)).toBe(true);
    r.destroy();
  });
  it('moves two steps each time at 30 pictures a second, and never runs away after a long stop', () => {
    const { r, show } = start();
    expect(new Set(show(60, () => 1000 / 30))).toEqual(new Set([2]));
    expect(show(1, () => 5000)[0]).toBeLessThanOrEqual(5);
    r.destroy();
  });
  it('keeps the right speed on faster screens without drawing more than needed', () => {
    for (const hz of [90, 120, 144]) {
      const { r, show } = start();
      const steps = show(hz * 5, () => 1000 / hz);
      expect(steps.reduce((a, b) => a + b, 0), `${hz} Hz`).toBeGreaterThan(5 * 60 * 0.97);
      expect(steps.reduce((a, b) => a + b, 0), `${hz} Hz`).toBeLessThan(5 * 60 * 1.03);
      expect(steps.length, `${hz} Hz`).toBeLessThanOrEqual(5 * 91);
      r.destroy();
    }
  });
  it('rests behind a panel', () => {
    const { r, show } = start();
    r.sim.gainXp(1000);
    show(3, () => 1000 / 60);
    expect(r.sim.modal).not.toBeNull();
    const t = r.sim.t;
    expect(show(120, () => 1000 / 60).length).toBeLessThan(45);
    expect(r.sim.t).toBe(t);
    r.destroy();
  });
  it('lowers the detail on a slow device, but not for a battery saver that caps the screen', () => {
    const slow = start();
    let ms = 45;
    slow.show(200, () => ms);
    expect(slow.r.renderer.quality).toBeLessThan(2);
    ms = 17;
    slow.show(400, () => ms);
    expect(slow.r.renderer.quality).toBeLessThan(2);
    slow.r.destroy();
    const saver = start();
    saver.show(900, () => 1000 / 30);
    expect(saver.r.renderer.quality).toBe(2);
    saver.r.destroy();
  });
  it('rounds only small differences', () => {
    expect(smoothGap(16)).toBe(1 / 60);
    expect(smoothGap(35)).toBe(2 / 60);
    expect(smoothGap(12)).toBeCloseTo(0.012);
    expect(smoothGap(900)).toBe(0.1);
    expect(smoothGap(-5)).toBe(0);
  });
});
