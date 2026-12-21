import { defaultSave } from '../progress/save';
import { rainbowGlow } from '../render/Renderer';
import { GameEngine } from './GameEngine';
import { computeLoadout } from './loadout';

/** Drives the real engine by hand: frames only happen when the test asks for one. */
function setup() {
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, p) => (p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : typeof p === 'string' && p.startsWith('create') ? () => gradient : () => {}),
    set: (t, p, v) => ((t[p] = v), true),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
  let cb: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => ((cb = f), 1));
  vi.stubGlobal('cancelAnimationFrame', () => (cb = null));
  const onCheckpoint = vi.fn();
  const onLanded = vi.fn();
  const look = { hull: '#fff', trim: '#fff', deco: 'deco-none', hat: 'hat-cap', rod: '#fff', pearls: 0 };
  const engine = new GameEngine(document.createElement('canvas'), computeLoadout(defaultSave()), look, { onPrompt() {}, onLanded, onCheckpoint });
  engine.resize(844, 390, 1, { top: 0, right: 0, bottom: 0, left: 0 }, 100);
  let now = 1000;
  const frame = (ms = 1000 / 60) => {
    now += ms;
    cb?.(now);
  };
  frame();
  return { engine, frame, onCheckpoint, onLanded };
}

describe('the engine', () => {
  let engine: GameEngine | undefined;
  afterEach(() => {
    engine?.destroy();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps steering when one thumb lifts while the other still holds', () => {
    const t = setup();
    engine = t.engine;
    engine.pressSteer(-1, true);
    expect(engine.steering).toBe(-1);
    engine.pressSteer(1, true);
    expect(engine.steering).toBe(1); // the newest press wins
    engine.pressSteer(-1, false);
    expect(engine.steering).toBe(1);
    engine.pressSteer(1, false);
    expect(engine.steering).toBe(0);
  });

  it('never starts a dive already steering because an arrow vanished under a finger', () => {
    const t = setup();
    engine = t.engine;
    engine.pressSteer(-1, true);
    engine.setDragPx(20);
    engine.drop();
    expect(engine.steering).toBe(0);
    const x = engine.debugDive.hook.x;
    for (let i = 0; i < 40; i++) t.frame();
    expect(Math.abs(engine.debugDive.hook.x - x)).toBeLessThan(0.3);
  });

  it('takes exactly one step per frame at 60 Hz, and skips extra frames on fast screens', () => {
    const t = setup();
    engine = t.engine;
    const d = engine.debugDive;
    for (let i = 0; i < 120; i++) {
      const before = d.time;
      t.frame(1000 / 60 + (i % 2 ? 0.4 : -0.4));
      expect(d.time - before).toBeCloseTo(1 / 60, 6);
    }
    const draw = vi.spyOn(engine.renderer, 'draw');
    const from = d.time;
    for (let i = 0; i < 120; i++) t.frame(1000 / 120);
    expect(draw).toHaveBeenCalledTimes(60);
    expect(d.time - from).toBeCloseTo(1, 1);
  });

  it('asks for a checkpoint as soon as a fish is hooked, with the fish in it', () => {
    const t = setup();
    engine = t.engine;
    engine.drop();
    for (let i = 0; i < 90; i++) t.frame();
    const d = engine.debugDive;
    const fish = [...d.allFish()][0];
    Object.assign(fish, { x: d.hook.x, y: d.hook.y, baseY: d.hook.y, def: { ...fish.def, size: 1 } });
    t.frame();
    t.onCheckpoint.mockClear();
    expect(engine.strike()).toBe(true);
    t.frame();
    expect(t.onCheckpoint).toHaveBeenCalledTimes(1);
    const kept = engine.abortResult()!;
    expect(kept.catch).not.toBeNull();
    for (let i = 0; i < 900 && !t.onLanded.mock.calls.length; i++) t.frame();
    // The real landing has the same id, so it can only replace the checkpoint.
    expect(t.onLanded.mock.calls[0][0].result.id).toBe(kept.id);
    expect(engine.abortResult()).toBeNull();
  });

  it('leaves Space and Enter alone unless diving', () => {
    const t = setup();
    engine = t.engine;
    const press = () => {
      const e = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(press()).toBe(false);
    engine.drop();
    expect(press()).toBe(true);
  });

  it('draws nothing behind a full-screen panel', () => {
    const t = setup();
    engine = t.engine;
    const draw = vi.spyOn(engine.renderer, 'draw');
    engine.setCovered(true);
    t.frame();
    expect(draw).not.toHaveBeenCalled();
    engine.setCovered(false);
    t.frame();
    expect(draw).toHaveBeenCalledTimes(1);
  });

  it('scanner never promises a zone the line stops short of', () => {
    const t = setup();
    engine = t.engine;
    const said: string[] = [];
    engine.renderer.ctx.fillText = (text: string) => void said.push(text);
    engine.setLoadout({ ...computeLoadout(defaultSave()), scanner: true });
    engine.drop();
    for (let i = 0; i < 60; i++) t.frame();
    expect(said).toContain('Need a longer line for the next zone');
    expect(said.some((x) => / in \d+ m$/.test(x))).toBe(false);
  });

  it('reuses a small set of glow colours for mythical fish', () => {
    const colours = new Set(Array.from({ length: 5000 }, (_, i) => rainbowGlow(i / 60)));
    expect(colours.size).toBeLessThanOrEqual(24);
  });
});
