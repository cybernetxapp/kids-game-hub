import { EASY_RULES, NORMAL_RULES, STRICT_RULES } from '../engine/constants';
import { replay, solveLevel } from '../engine/solver';
import { World } from '../engine/world';
import type { LevelDef } from '../engine/types';
import { LEVELS } from './index';

// The solver is quick, but the whole project's tests run at once and can starve it.
vi.setConfig({ testTimeout: 30_000 });

/**
 * Every level must be beatable, every star reachable, and nothing should be a surprise.
 * The solver tries every tap timing on a coarse grid, so a pass also proves there is a
 * reasonable timing window (not a frame-perfect trick).
 */
/** Bubbles forgive a bump, so the solver must prove each level without them. */
const withoutBubbles = (level: LevelDef): LevelDef => ({ ...level, objects: level.objects.filter((o) => o.type !== 'bubble') });

describe.each(LEVELS.map((l, i) => [i + 1, l.name, withoutBubbles(l)] as const))('level %i: %s', (_n, _name, level) => {
  it('has a sensible length (30–90 s at normal speed)', () => {
    const seconds = level.length / level.speed;
    expect(seconds).toBeGreaterThanOrEqual(30);
    expect(seconds).toBeLessThanOrEqual(90);
  });

  it('has exactly three stars and starts on safe ground', () => {
    expect(level.objects.filter((o) => o.type === 'star')).toHaveLength(3);
    const firstHazard = Math.min(
      ...level.objects.filter((o) => o.type === 'spike' || o.type === 'bobber').map((o) => o.x),
      ...level.ground.slice(1).map(([from]) => from),
    );
    // At least ~2 seconds of free running before the first obstacle.
    expect(firstHazard / level.speed).toBeGreaterThan(2);
  });

  it('cannot be finished without jumping', () => {
    const world = new World(level, NORMAL_RULES);
    for (let i = 0; i < 100_000 && !world.state.dead && !world.state.finished; i++) world.step(false, false);
    expect(world.state.dead).toBe(true);
  });

  it('can be completed with all three stars (normal rules, 25 ms timing grid)', () => {
    const result = solveLevel(level, NORMAL_RULES, { granularity: 3, requireStars: 0b111 });
    expect({ ok: result.ok, reached: result.reached }).toEqual({ ok: true, reached: 1 });
    // The winning taps also work when replayed through a fresh world.
    const end = replay(level, NORMAL_RULES, result);
    expect(end.finished).toBe(true);
    expect(end.stars).toBe(0b111);
  });

  it('can be completed in Easy Mode', () => {
    expect(solveLevel(level, EASY_RULES, { granularity: 3 }).ok).toBe(true);
  });

  it('can be completed even with strict hitboxes and no timing help', () => {
    expect(solveLevel(level, STRICT_RULES, { granularity: 2 }).ok).toBe(true);
  });

  it('mushrooms carry Pip to safety without a tap (unless a parasol is being taught)', () => {
    const world = new World(level, NORMAL_RULES);
    for (const pad of world.pads) {
      if (world.parasols.some((p) => p.x < pad.x && p.until > pad.x)) continue;
      world.restore({ ...World.initialState(), time: (pad.x - 1.5) / level.speed, y: pad.y });
      let landed = false;
      for (let i = 0; i < 240 && !landed && !world.state.dead; i++) {
        world.step(false, false);
        landed = world.state.lastPad >= 0 && world.state.grounded;
      }
      expect({ pad: pad.x, landed, dead: world.state.dead }).toEqual({ pad: pad.x, landed: true, dead: false });
    }
  });

  it('can be carried on from every Easy Mode flag, even after a slow start', () => {
    const world = new World(level, EASY_RULES);
    level.checkpoints.forEach((x, index) => {
      world.state.checkpoint = { time: x / level.speed, stars: 0, index, shield: false, lastBubble: -1 };
      world.respawnAtCheckpoint();
      const from = world.snapshot();
      world.step(false, false);
      expect({ index, grounded: world.state.grounded, y: world.state.y }).toEqual({ index, grounded: true, y: 0 });
      const result = solveLevel(level, EASY_RULES, { granularity: 6, from, reaction: 0.6 });
      expect({ index, ok: result.ok }).toEqual({ index, ok: true });
    });
  });
});
