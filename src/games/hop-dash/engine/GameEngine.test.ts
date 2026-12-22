import { LEVELS } from '../levels';
import { buildEndless } from '../levels/endless';
import { NORMAL_RULES } from './constants';
import { GameEngine } from './GameEngine';
import { solveLevel } from './solver';
import type { World } from './world';

/** Private parts the tests look at. */
interface Inside {
  world: World;
  camY: number;
  wait: number;
  pip: { visible: boolean; appear: number; running: boolean };
  hud: { countdown?: string };
  renderer: { quality: number; canvas: HTMLCanvasElement; scenery: Map<string, unknown> };
}

function stubCanvas() {
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, p) =>
      p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : String(p).startsWith('create') ? () => ({ addColorStop() {} }) : () => {},
    set: (t, p, v) => ((t[p] = v), true),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
}

/** Drives the real game loop by hand, one screen refresh at a time. */
function setup() {
  let queue: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => ((queue = cb), 1));
  vi.stubGlobal('cancelAnimationFrame', () => (queue = null));
  const log: string[] = [];
  const engine = new GameEngine(document.createElement('canvas'), {
    onDeath: (i) => log.push(`death ${Math.floor(i.progress * 100)}`),
    onComplete: (i) => log.push(`complete ${i.stars}`),
    onSettled: () => log.push('settled'),
  });
  const safe = { top: 0, right: 0, bottom: 0, left: 0 };
  engine.resize(800, 370, 2, safe);
  const run = (seconds: number, fps = 60) => {
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      now += 1000 / fps;
      const cb = queue;
      queue = null;
      cb?.(now);
    }
  };
  return { engine, inside: engine as unknown as Inside, log, run, safe };
}

const plain = { easy: false, ghostStars: 0 };

describe('GameEngine', () => {
  beforeEach(stubCanvas);
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reports a crash at once, so it can be saved, and shows the result after the animation', () => {
    const { engine, log, run } = setup();
    engine.startLevel(LEVELS[0], plain);
    for (let i = 0; i < 500 && !log.length; i++) run(1 / 60);
    expect(log).toEqual([expect.stringMatching(/^death \d+$/)]);
    run(1);
    expect(log).toHaveLength(2);
    expect(log[1]).toBe('settled');
  });

  it('reports a win at once too, and only once', () => {
    const { engine, log, run } = setup();
    engine.startLevel(LEVELS[0], plain);
    engine.setAutopilot(solveLevel(LEVELS[0], NORMAL_RULES, { requireStars: 7 }));
    for (let i = 0; i < 90 && !log.length; i++) run(1);
    expect(log[0]).toBe('complete 7');
    run(4);
    expect(log).toEqual(['complete 7', 'settled']);
  });

  it('counts back in after a pause instead of dropping the child into a jump', () => {
    const { engine, inside, run } = setup();
    engine.startLevel(LEVELS[0], plain);
    run(1);
    engine.setPaused(true);
    const x = inside.world.x;
    engine.setPaused(false);
    run(0.3);
    expect(inside.hud.countdown).toBe('3');
    engine.press(1); // mashing the screen while waiting does nothing
    run(1);
    expect(inside.hud.countdown).toBe('1');
    expect(inside.world.x).toBe(x);
    run(0.6);
    expect(inside.hud.countdown).toBeUndefined();
    expect(inside.world.x).toBeGreaterThan(x);
    expect(inside.world.state.grounded).toBe(true); // the finger still resting there didn't hop
  });

  it('shows Pip standing at the flag for a moment before an Easy Mode restart', () => {
    const { engine, inside, log, run } = setup();
    engine.startLevel(LEVELS[0], { easy: true, ghostStars: 0 });
    inside.world.state.time = (LEVELS[0].checkpoints[0] - 1) / LEVELS[0].speed;
    for (let i = 0; i < 900 && !log.length; i++) run(1 / 60);
    engine.retry(true);
    run(0.6);
    expect(inside.hud.countdown).toBe('Ready?');
    expect(inside.pip).toMatchObject({ visible: true, appear: 1, running: false });
    expect(inside.world.x).toBeCloseTo(LEVELS[0].checkpoints[0]);
    run(0.6);
    expect(inside.world.x).toBeGreaterThan(LEVELS[0].checkpoints[0]);
    expect(inside.pip.running).toBe(true);
  });

  it('does not count in on the menu', () => {
    const { engine, inside } = setup();
    engine.showMenu();
    engine.setPaused(true);
    engine.setPaused(false);
    expect(inside.wait).toBe(0);
  });

  it('moves the camera at the same pace on 30, 60 and 120 Hz screens', () => {
    const heights = [30, 60, 120].map((fps) => {
      const { engine, inside, run } = setup();
      engine.startLevel(LEVELS[0], plain);
      Object.assign(inside.world.state, { y: 8 });
      inside.camY = 6;
      run(0.2, fps);
      return inside.camY;
    });
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.25);
  });

  it('keeps its painted scenery when a resize changes nothing, and redraws if resized while paused', () => {
    const { engine, inside, run, safe } = setup();
    engine.showMenu();
    run(0.1);
    const painted = inside.renderer.scenery.get('sunny');
    engine.resize(800, 370, 2, safe);
    expect(inside.renderer.scenery.get('sunny')).toBe(painted);
    engine.setPaused(true);
    engine.resize(700, 330, 2, safe);
    expect(inside.renderer.canvas.width).toBe(1400);
    expect(inside.renderer.scenery.size).toBe(1); // drawn once more, though the loop is stopped
  });

  it('lowers sharpness between runs on a slow device, never at 30 fps, and never too far', () => {
    const fast = setup();
    fast.engine.startLevel(LEVELS[0], plain);
    fast.run(6, 30);
    fast.engine.retry(false);
    expect(fast.inside.renderer.quality).toBe(1);

    const slow = setup();
    slow.engine.startLevel(buildEndless(1), plain);
    for (let i = 0; i < 6; i++) {
      slow.inside.world.state.safe = 999;
      slow.run(6, 15);
      expect(slow.inside.renderer.quality).toBeGreaterThanOrEqual(0.7);
      slow.engine.retry(false);
    }
    expect(slow.inside.renderer.quality).toBeCloseTo(0.7);
  });

  it('knows how far an unfinished run got, and nothing in the menu', () => {
    const { engine, run } = setup();
    expect(engine.runProgress).toBeNull();
    engine.startLevel(buildEndless(4), plain);
    run(2);
    expect(engine.runProgress!.distance).toBeGreaterThan(12);
  });
});
