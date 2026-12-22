import { EASY_RULES, JUMP_AIR_TIME, NORMAL_RULES, STEP } from './constants';
import type { LevelDef, LevelObject } from './types';
import { World } from './world';

/** A tiny flat test level; add objects per test. */
function level(objects: LevelObject[] = [], extra: Partial<LevelDef> = {}): LevelDef {
  return {
    id: 'test',
    name: 'Test',
    tagline: '',
    difficulty: 1,
    theme: 'sunny',
    song: 'sunny',
    bpm: 120,
    speed: 8,
    length: 200,
    ground: [[-40, 300]],
    objects,
    checkpoints: [],
    ...extra,
  };
}

function run(world: World, seconds: number, tapAt: number[] = [], held = false) {
  const taps = new Set(tapAt.map((t) => Math.round(t / STEP)));
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps && !world.state.dead && !world.state.finished; i++) world.step(taps.has(i), held);
  return world.state;
}

describe('World physics', () => {
  it('runs forward on its own at the level speed', () => {
    const w = new World(level(), NORMAL_RULES);
    run(w, 1);
    expect(w.x).toBeCloseTo(8, 1);
    expect(w.state.y).toBe(0);
    expect(w.state.grounded).toBe(true);
  });

  it('jumps about 2 tiles high and lands after ~0.5 s', () => {
    const w = new World(level(), NORMAL_RULES);
    let peak = 0;
    let landedAt = -1;
    w.step(true, false);
    for (let i = 1; i < 120; i++) {
      w.step(false, false);
      peak = Math.max(peak, w.state.y);
      if (w.state.grounded && landedAt < 0) landedAt = i * STEP;
    }
    expect(peak).toBeGreaterThan(1.9);
    expect(peak).toBeLessThan(2.1);
    expect(landedAt).toBeGreaterThan(JUMP_AIR_TIME - 0.05);
    expect(landedAt).toBeLessThan(JUMP_AIR_TIME + 0.05);
  });

  it('ends the run on a spike, and clears it with a jump', () => {
    const spike: LevelObject = { type: 'spike', x: 20, y: 0, h: 1 };
    expect(run(new World(level([spike]), NORMAL_RULES), 4).dead).toBe(true);
    const w = new World(level([spike]), NORMAL_RULES);
    // Tap so the top of the jump is over the spike.
    const state = run(w, 4, [(20 - 2) / 8]);
    expect(state.dead).toBe(false);
    expect(w.x).toBeGreaterThan(25);
  });

  it('lands on top of a block and walks along it', () => {
    const w = new World(level([{ type: 'block', x: 20, y: 0, w: 10, h: 1 }]), NORMAL_RULES);
    run(w, 23 / 8, [17.5 / 8]);
    expect(w.state.dead).toBe(false);
    expect(w.state.y).toBe(1);
    expect(w.state.grounded).toBe(true);
  });

  it('bumping into the side of a block ends the run', () => {
    const w = new World(level([{ type: 'block', x: 20, y: 0, w: 4, h: 2 }]), NORMAL_RULES);
    const s = run(w, 4);
    expect(s.dead).toBe(true);
    expect(w.events.some((e) => e.type === 'death' && e.cause === 'crash')).toBe(true);
  });

  it('falls into a gap without jumping and clears it with one', () => {
    const gap: Partial<LevelDef> = { ground: [[-40, 20], [23, 300]] };
    expect(run(new World(level([], gap), NORMAL_RULES), 4).dead).toBe(true);
    const w = new World(level([], gap), NORMAL_RULES);
    expect(run(w, 4, [19 / 8]).dead).toBe(false);
  });

  it('collects stars it touches', () => {
    const w = new World(level([{ type: 'star', x: 10, y: 0.5 }, { type: 'star', x: 30, y: 2.5 }, { type: 'star', x: 60, y: 9 }]), NORMAL_RULES);
    // Jump so the top of the arc (2 tiles after take-off) passes the second star.
    run(w, 5, [27.5 / 8]);
    expect(w.state.stars).toBe(0b011);
  });

  it('finishes at the finish line', () => {
    const w = new World(level([], { length: 40 }), NORMAL_RULES);
    expect(run(w, 10).finished).toBe(true);
    expect(w.x).toBeCloseTo(39.5, 0);
  });

  it('remembers a tap made just before landing (jump buffer)', () => {
    const w = new World(level(), NORMAL_RULES);
    w.step(true, false);
    // Tap again 0.08 s before landing.
    const tapStep = Math.round((JUMP_AIR_TIME - 0.08) / STEP);
    let jumps = 1;
    for (let i = 1; i < 90; i++) {
      w.events.length = 0;
      w.step(i === tapStep, false);
      jumps += w.events.filter((e) => e.type === 'jump').length;
    }
    expect(jumps).toBe(2);
  });

  it('still jumps a moment after running off an edge (coyote time)', () => {
    const w = new World(level([], { ground: [[-40, 10], [16, 300]] }), NORMAL_RULES);
    // Leave the edge, then tap 0.05 s later.
    run(w, (10 - 0.08) / 8 + 0.05);
    expect(w.state.grounded).toBe(false);
    w.step(true, false);
    expect(w.state.vy).toBeGreaterThan(10);
  });

  it('keeps hopping while held', () => {
    const w = new World(level(), NORMAL_RULES);
    let jumps = 0;
    for (let i = 0; i < 240; i++) {
      w.events.length = 0;
      w.step(false, true);
      jumps += w.events.filter((e) => e.type === 'jump').length;
    }
    expect(jumps).toBeGreaterThanOrEqual(3);
  });

  it('bounce pads launch higher than a jump', () => {
    const w = new World(level([{ type: 'pad', x: 10, y: 0 }]), NORMAL_RULES);
    let peak = 0;
    for (let i = 0; i < 240; i++) {
      w.step(false, false);
      peak = Math.max(peak, w.state.y);
    }
    expect(peak).toBeGreaterThan(3.5);
  });

  it('air rings give a second jump only when tapped while touching them', () => {
    const ring: LevelObject = { type: 'orb', x: 12.5, y: 3.0 };
    const play = (tapInAir: boolean) => {
      const w = new World(level([ring]), NORMAL_RULES);
      run(w, 9.5 / 8);
      w.step(true, false); // jump towards the ring
      let used = false;
      for (let i = 0; i < 90; i++) {
        w.events.length = 0;
        w.step(tapInAir && !w.state.grounded && w.canAct(), false);
        used ||= w.events.some((e) => e.type === 'orb');
      }
      return used;
    };
    expect(play(true)).toBe(true);
    expect(play(false)).toBe(false);
  });

  it('Easy Mode respawns at the last checkpoint with earlier stars kept', () => {
    const w = new World(
      level([{ type: 'star', x: 5, y: 0.5 }, { type: 'star', x: 100, y: 9 }, { type: 'star', x: 120, y: 9 }, { type: 'spike', x: 40, y: 0, h: 1 }], {
        checkpoints: [20],
      }),
      EASY_RULES,
    );
    run(w, 10);
    expect(w.state.dead).toBe(true);
    expect(w.state.checkpoint).not.toBeNull();
    expect(w.respawnAtCheckpoint()).toBe(true);
    expect(w.x).toBeGreaterThanOrEqual(20);
    expect(w.x).toBeLessThan(28);
    expect(w.state.stars).toBe(0b001);
    expect(w.state.dead).toBe(false);
  });

  it('is deterministic: the same taps always give the same result', () => {
    const objs: LevelObject[] = [{ type: 'spike', x: 20, y: 0, h: 1 }, { type: 'bobber', x: 40, y: 1, amp: 1, period: 2, phase: 0.3, r: 0.5 }];
    const a = run(new World(level(objs), NORMAL_RULES), 8, [2.25, 4.6]);
    const b = run(new World(level(objs), NORMAL_RULES), 8, [2.25, 4.6]);
    expect(a).toEqual(b);
  });

  describe('bubble shield', () => {
    const spikes: LevelObject[] = [20, 60].map((x) => ({ type: 'spike', x, y: 0, h: 1 }));
    const bubble: LevelObject = { type: 'bubble', x: 10, y: 0.6 };

    it('forgives one spike, then pops', () => {
      const w = new World(level([bubble, ...spikes]), NORMAL_RULES);
      run(w, 30 / 8);
      expect(w.state.dead).toBe(false);
      expect(w.state.shield).toBe(false);
      expect(w.events.filter((e) => e.type === 'pop')).toHaveLength(1);
      expect(run(w, 5).dead).toBe(true);
    });

    it('rescues Pip from a gap and from bumping into a block', () => {
      const gap = new World(level([bubble], { ground: [[-40, 20], [23, 300]] }), NORMAL_RULES);
      expect(run(gap, 5).dead).toBe(false);
      expect(gap.state.grounded).toBe(true);
      const block = new World(level([bubble, { type: 'block', x: 20, y: 0, w: 6, h: 2 }]), NORMAL_RULES);
      run(block, 22 / 8);
      expect(block.state.y).toBe(2);
      expect(run(block, 3).dead).toBe(false);
    });

    it('is still there after an Easy Mode restart if it was caught before the flag', () => {
      const w = new World(level([bubble, ...spikes], { checkpoints: [14] }), EASY_RULES);
      run(w, 12);
      expect(w.state.dead).toBe(true);
      w.respawnAtCheckpoint();
      expect(w.state.shield).toBe(true);
    });
  });

  describe('parasol', () => {
    const parasol: LevelObject = { type: 'parasol', x: 5, y: 0.6, until: 60 };
    const airTime = (held: boolean, objects: LevelObject[]) => {
      const w = new World(level(objects), NORMAL_RULES);
      run(w, 1);
      w.step(true, held);
      let steps = 0;
      while (!w.state.grounded && steps++ < 600) w.step(false, held);
      return { seconds: steps * STEP, w };
    };

    it('falls slowly while held, and normally otherwise', () => {
      expect(airTime(true, [parasol]).seconds).toBeGreaterThan(1);
      expect(airTime(false, [parasol]).seconds).toBeLessThan(JUMP_AIR_TIME + 0.05);
      expect(airTime(true, []).seconds).toBeLessThan(JUMP_AIR_TIME + 0.05);
    });

    it('does not hop again on landing until the finger is lifted', () => {
      const { w } = airTime(true, [parasol]);
      for (let i = 0; i < 30; i++) w.step(false, true);
      expect(w.state.grounded).toBe(true);
      w.step(false, false);
      w.step(true, true);
      expect(w.state.grounded).toBe(false);
    });
  });

  describe('cloud ride', () => {
    const ride = () => new World(level([{ type: 'ride', x: 10, until: 50 }], { ground: [[-40, 12], [47, 300]] }), NORMAL_RULES);

    it('carries Pip over the gap whatever the child does, and lands again', () => {
      for (const held of [false, true]) {
        const w = ride();
        let top = 0;
        for (let i = 0; i < 840; i++) {
          w.step(false, held);
          top = Math.max(top, w.state.y);
        }
        expect(w.state.dead).toBe(false);
        expect(w.x).toBeGreaterThan(50);
        if (held) expect(top).toBeGreaterThan(5);
      }
    });

    it('reports boarding and getting off once each', () => {
      const w = ride();
      run(w, 7);
      expect(w.events.filter((e) => e.type === 'ride')).toHaveLength(1);
      expect(w.events.filter((e) => e.type === 'rideEnd')).toHaveLength(1);
      expect(w.state.riding).toBe(-1);
    });
  });

  it('collects sparkles Pip passes through, without counting them as stars', () => {
    const w = new World(level([{ type: 'spark', x: 10, y: 0.6 }, { type: 'spark', x: 14, y: 4 }]), NORMAL_RULES);
    run(w, 2.5);
    expect(w.events.filter((e) => e.type === 'spark')).toHaveLength(1);
    expect(w.state.stars).toBe(0);
  });

  it('Easy Mode restarts at the flag even when Pip landed well past it', () => {
    const w = new World(level([{ type: 'spike', x: 29, y: 0, h: 1 }], { checkpoints: [20] }), EASY_RULES);
    run(w, 5, [18.5 / 8, 22.4 / 8]); // in the air over the flag, landing close to the spike
    expect(w.state.dead).toBe(true);
    w.respawnAtCheckpoint();
    expect(w.x).toBeCloseTo(20);
  });

  it('a parasol picked up before a flag still works after restarting there', () => {
    const w = new World(level([{ type: 'parasol', x: 5, y: 0.6, until: 60 }, { type: 'spike', x: 30, y: 0, h: 1 }], { checkpoints: [20] }), EASY_RULES);
    run(w, 5);
    w.respawnAtCheckpoint();
    w.step(true, true);
    let steps = 0;
    while (!w.state.grounded && steps++ < 600) w.step(false, true);
    expect(steps * STEP).toBeGreaterThan(0.9);
  });
});
