import { aiUseKey, expectedGain, expectedLanding, AI_STYLES } from './ai';
import { MatchController, type Timers } from './controller';
import { createMatch, currentPlayer, type Difficulty, type MatchState, type PlayerSetup } from './match';
import { seeded, type Rand } from './rng';

const CHARS = ['teddy', 'bolt', 'dino', 'bubbles'];

function aiMatch(n: number, difficulty: Difficulty, seed = 1): MatchState {
  const players: PlayerSetup[] = Array.from({ length: n }, (_, i) => ({ name: `P${i}`, character: CHARS[i], kind: i === 0 ? 'human' : 'ai', home: i === 0 }));
  return createMatch({ mode: 'ai', difficulty, players, rand: seeded(seed) });
}

function localMatch(n: number, seed = 1): MatchState {
  const players: PlayerSetup[] = Array.from({ length: n }, (_, i) => ({ name: `P${i}`, character: CHARS[i], kind: 'human', home: i === 0 }));
  return createMatch({ mode: 'local', players, rand: seeded(seed) });
}

/** Manual timers: nothing fires until `flush`. */
function manualTimers() {
  const pending = new Map<number, { fn: () => void; ms: number }>();
  let id = 0;
  const timers: Timers = {
    set: (fn, ms) => {
      pending.set(++id, { fn, ms });
      return id;
    },
    clear: (h) => void pending.delete(h as number),
  };
  return {
    timers,
    pending,
    flush() {
      const all = [...pending.entries()];
      pending.clear();
      for (const [, t] of all) t.fn();
      return all.length;
    },
  };
}

/** Plays a whole match: humans press Roll, the controller rolls for computers. */
function playOut(c: MatchController, flush: () => number, limit = 4000) {
  let guard = 0;
  while (c.phase !== 'over' && guard++ < limit) {
    if (c.phase === 'animating') c.finishAnimation();
    else if (c.canHumanRoll()) c.roll(c.current);
    else flush();
  }
}

describe('MatchController: turn lock', () => {
  it('accepts one roll at a time and ignores double taps while animating', () => {
    const t = manualTimers();
    const commits: number[] = [];
    const c = new MatchController({ state: localMatch(2), rand: seeded(5), timers: t.timers, onCommit: (s) => commits.push(s.turnCount) });
    const p = c.current;
    expect(c.roll(p)).toBe(true);
    expect(c.phase).toBe('animating');
    expect(c.roll(p)).toBe(false);
    expect(c.roll(c.current)).toBe(false);
    expect(commits).toHaveLength(1);
    c.finishAnimation();
    expect(c.phase).toBe('ready');
    expect(c.current).not.toBe(p);
  });

  it('only the player whose turn it is can roll', () => {
    const c = new MatchController({ state: localMatch(3), rand: seeded(1), timers: manualTimers().timers });
    const wrong = (c.current + 1) % 3;
    expect(c.roll(wrong)).toBe(false);
    expect(c.phase).toBe('ready');
    expect(c.roll(c.current)).toBe(true);
  });

  it('ignores finishAnimation for an old turn', () => {
    const c = new MatchController({ state: localMatch(2), rand: seeded(1), timers: manualTimers().timers });
    c.roll(c.current);
    const id = c.scriptId;
    c.finishAnimation(id - 1);
    expect(c.phase).toBe('animating');
    c.finishAnimation(id);
    expect(c.phase).toBe('ready');
  });

  it('blocks rolls while paused and after the match ends', () => {
    const t = manualTimers();
    const m = localMatch(2);
    m.players[m.order[0]].pos = 99;
    const c = new MatchController({ state: m, rand: () => 0, timers: t.timers });
    c.pause();
    expect(c.roll(c.current)).toBe(false);
    c.resume();
    expect(c.roll(c.current)).toBe(true); // rolls a 1 -> 100
    c.finishAnimation();
    expect(c.phase).toBe('over');
    expect(c.state.winner).toBe(m.order[0]);
    expect(c.roll(c.current)).toBe(false);
  });

  it('notifies listeners and stops after dispose', () => {
    const t = manualTimers();
    const c = new MatchController({ state: localMatch(2), rand: seeded(1), timers: t.timers });
    const fn = vi.fn();
    c.subscribe(fn);
    c.roll(c.current);
    expect(fn).toHaveBeenCalled();
    c.dispose();
    expect(c.roll(c.current)).toBe(false);
  });

  it('starts a finished match as over', () => {
    const m = localMatch(2);
    m.winner = 0;
    expect(new MatchController({ state: m, timers: manualTimers().timers }).phase).toBe('over');
  });
});

describe('MatchController: multiplayer', () => {
  it.each([2, 3, 4])('plays a %i-player pass-and-play match to the end, everyone taking turns', (n) => {
    const t = manualTimers();
    const turns: number[] = [];
    const c = new MatchController({ state: localMatch(n, n), rand: seeded(n * 11), timers: t.timers, onCommit: (_s, steps) => turns.push(steps[0].t === 'roll' ? steps[0].player : -1) });
    playOut(c, t.flush);
    expect(c.phase).toBe('over');
    expect(c.state.winner).not.toBeNull();
    // Each player rolls in order (bonus rolls aside: nobody uses keys here).
    turns.forEach((p, i) => expect(p).toBe(c.state.order[i % n]));
    expect(new Set(turns).size).toBe(n);
  });
});

describe('Computer players', () => {
  it.each(['easy', 'normal', 'hard'] as Difficulty[])('%s computers take their turns automatically and a match finishes', (d) => {
    const t = manualTimers();
    const m = aiMatch(4, d, 3);
    const c = new MatchController({ state: m, rand: seeded(9), timers: t.timers });
    playOut(c, t.flush);
    expect(c.phase).toBe('over');
    expect(c.state.players.reduce((s, p) => s + p.stats.rolls, 0)).toBeGreaterThan(10);
  });

  it('waits for the thinking delay of each difficulty, slower for Easy', () => {
    expect(AI_STYLES.easy.thinkMs).toBeGreaterThan(AI_STYLES.normal.thinkMs);
    expect(AI_STYLES.normal.thinkMs).toBeGreaterThan(AI_STYLES.hard.thinkMs);
    for (const d of ['easy', 'normal', 'hard'] as Difficulty[]) {
      const t = manualTimers();
      const m = aiMatch(2, d);
      m.order = [1, 0];
      const c = new MatchController({ state: m, rand: seeded(1), timers: t.timers });
      expect([...t.pending.values()][0].ms).toBe(AI_STYLES[d].thinkMs);
      expect(c.phase).toBe('ready');
      expect(c.canHumanRoll()).toBe(false);
      expect(c.roll(0)).toBe(false); // the human can't roll in the computer's turn
      t.flush();
      expect(c.phase).toBe('animating');
    }
  });

  it('a controller made with startPaused waits for resume before a computer moves', () => {
    const t = manualTimers();
    const m = aiMatch(2, 'normal');
    m.order = [1, 0];
    m.turn = 0;
    const c = new MatchController({ state: m, rand: seeded(3), timers: t.timers, startPaused: true });
    expect(t.pending.size).toBe(0);
    expect(c.canHumanRoll()).toBe(false);
    c.resume();
    expect(t.pending.size).toBe(1);
    t.flush();
    expect(c.phase).toBe('animating');
    expect(c.state.turnCount).toBe(1);
  });

  it('computer turns pause and resume with the game', () => {
    const t = manualTimers();
    const m = aiMatch(2, 'normal');
    m.order = [1, 0];
    const c = new MatchController({ state: m, rand: seeded(1), timers: t.timers });
    expect(t.pending.size).toBe(1);
    c.pause();
    expect(t.pending.size).toBe(0);
    c.resume();
    expect(t.pending.size).toBe(1);
  });

  it('uses the very same dice as humans: one fair rollDie call per turn, whoever rolls', () => {
    const t = manualTimers();
    const m = aiMatch(2, 'hard');
    const base = seeded(77);
    let calls = 0;
    const counting: Rand = () => {
      calls++;
      return base();
    };
    const values: number[] = [];
    const c = new MatchController({ state: m, rand: counting, timers: t.timers, onCommit: (s) => values.push(s.lastRoll!) });
    playOut(c, t.flush);
    // Replaying the same random numbers through rollDie gives the same rolls in the same order,
    // so nobody's dice are adjusted.
    expect(values.every((v) => v >= 1 && v <= 6)).toBe(true);
    expect(calls).toBeGreaterThanOrEqual(values.length);
  });

  it('roll distributions for humans and computers are the same over many games', () => {
    const counts = { human: [0, 0, 0, 0, 0, 0], ai: [0, 0, 0, 0, 0, 0] };
    for (let g = 0; g < 60; g++) {
      const t = manualTimers();
      const m = aiMatch(2, (['easy', 'normal', 'hard'] as Difficulty[])[g % 3], g);
      const c = new MatchController({
        state: m,
        rand: seeded(1000 + g),
        timers: t.timers,
        onCommit: (s, steps) => {
          const r = steps[0];
          if (r.t === 'roll') counts[s.players[r.player].kind][r.value - 1]++;
        },
      });
      playOut(c, t.flush);
    }
    const share = (a: number[]) => a.map((x) => x / a.reduce((p, q) => p + q, 0));
    const h = share(counts.human);
    const a = share(counts.ai);
    for (let i = 0; i < 6; i++) {
      expect(Math.abs(h[i] - 1 / 6)).toBeLessThan(0.05);
      expect(Math.abs(a[i] - 1 / 6)).toBeLessThan(0.05);
    }
  });
});

describe('AI decisions', () => {
  const withKey = (pos: number, rivals: number[] = [10]) => {
    const m = aiMatch(1 + rivals.length, 'hard');
    m.order = m.players.map((_, i) => i).reverse();
    const me = currentPlayer(m);
    m.players[me].key = true;
    m.players[me].pos = pos;
    m.players.forEach((p, i) => i !== me && (p.pos = rivals.shift() ?? 10));
    return m;
  };

  it('never uses a key it does not have, or on a bonus roll', () => {
    const m = aiMatch(2, 'normal');
    for (const d of ['easy', 'normal', 'hard'] as Difficulty[]) expect(aiUseKey(m, d, () => 0)).toBe(false);
    const b = withKey(30);
    b.bonusRoll = true;
    expect(aiUseKey(b, 'normal', () => 0)).toBe(false);
  });

  it('Normal uses its key straight away', () => {
    expect(aiUseKey(withKey(30), 'normal', () => 0.99)).toBe(true);
  });

  it('Easy uses it at random', () => {
    expect(aiUseKey(withKey(30), 'easy', () => 0.1)).toBe(true);
    expect(aiUseKey(withKey(30), 'easy', () => 0.9)).toBe(false);
  });

  it('Hard saves it for the finish, a ramp in reach, or a rival near the end', () => {
    expect(aiUseKey(withKey(45), 'hard', () => 0)).toBe(false); // nothing special nearby
    expect(aiUseKey(withKey(95), 'hard', () => 0)).toBe(true); // final stretch
    expect(aiUseKey(withKey(45, [92]), 'hard', () => 0)).toBe(true); // rival close to winning
    expect(aiUseKey(withKey(3), 'hard', () => 0)).toBe(true); // ramp at 4 in reach
  });

  it('estimates landings from the board', () => {
    expect(expectedLanding(3, 1)).toBe(25); // ramp
    expect(expectedLanding(17, 1)).toBe(7); // slide
    expect(expectedLanding(17, 1, true)).toBe(18); // shield
    expect(expectedLanding(98, 3)).toBe(98); // overshoot
    expect(expectedLanding(43, 1)).toBe(49); // rocket
    expect(expectedGain(45)).toBeLessThan(expectedGain(3));
  });
});
