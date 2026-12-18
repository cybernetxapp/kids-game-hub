import { EVENT_SQUARES, FINISH, RAMPS, SLIDES } from './board';
import { GOLDEN_STARS, TREASURE_STARS } from './events';
import { createMatch, currentPlayer, isValidMatch, standings, takeTurn, type MatchState, type PlayerSetup, type Step } from './match';
import { rollDie, seeded, type Rand } from './rng';

const CHARS = ['teddy', 'bolt', 'dino', 'bubbles'];

function players(n: number, kind: 'human' | 'ai' = 'human'): PlayerSetup[] {
  return Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, character: CHARS[i], kind: i === 0 ? 'human' : kind, home: i === 0 }));
}

/** A match with players in seat order (no shuffle) and the given positions. */
function match(n = 2, pos: number[] = [], mode: 'local' | 'ai' = 'local'): MatchState {
  const m = createMatch({ mode, players: players(n, mode === 'ai' ? 'ai' : 'human'), rand: seeded(1) });
  m.order = m.players.map((_, i) => i);
  pos.forEach((p, i) => (m.players[i].pos = p));
  return m;
}

const fixed = (...vals: number[]): Rand => {
  let i = 0;
  return () => vals[Math.min(i++, vals.length - 1)];
};

const run = (m: MatchState, roll: number, opts: { useKey?: boolean; rand?: Rand; toy?: string | null } = {}) =>
  takeTurn(m, { roll, useKey: opts.useKey }, { rand: opts.rand ?? fixed(0.5), pickToy: () => opts.toy ?? null });

const kinds = (steps: Step[]) => steps.map((s) => s.t);
const ev = (steps: Step[]) => steps.find((s): s is Extract<Step, { t: 'event' }> => s.t === 'event');

describe('creating a match', () => {
  it('supports 2, 3 and 4 players and puts everyone on square 1', () => {
    for (const n of [2, 3, 4]) {
      const m = createMatch({ mode: 'local', players: players(n), rand: seeded(n) });
      expect(m.players).toHaveLength(n);
      expect(m.players.every((p) => p.pos === 1)).toBe(true);
      expect([...m.order].sort()).toEqual(m.players.map((_, i) => i));
      expect(m.winner).toBeNull();
    }
  });

  it('rejects too few or too many players and repeated characters', () => {
    expect(() => createMatch({ mode: 'local', players: players(1), rand: seeded(1) })).toThrow();
    expect(() => createMatch({ mode: 'local', players: [...players(4), { name: 'X', character: 'zippy', kind: 'human' }], rand: seeded(1) })).toThrow();
    expect(() => createMatch({ mode: 'local', players: [players(2)[0], { ...players(2)[1], character: 'teddy' }], rand: seeded(1) })).toThrow(/different character/);
  });

  it('computer matches have exactly one human; pass-and-play is all human', () => {
    expect(() => createMatch({ mode: 'ai', players: players(3, 'human'), rand: seeded(1) })).toThrow();
    expect(() => createMatch({ mode: 'local', players: players(3, 'ai'), rand: seeded(1) })).toThrow();
    expect(createMatch({ mode: 'ai', difficulty: 'hard', players: players(4, 'ai'), rand: seeded(1) }).difficulty).toBe('hard');
  });

  it('randomises who goes first', () => {
    const firsts = new Set<number>();
    for (let s = 0; s < 60; s++) firsts.add(createMatch({ mode: 'local', players: players(4), rand: seeded(s) }).order[0]);
    expect(firsts.size).toBe(4);
  });

  it('marks the profile owner as the home player', () => {
    const m = createMatch({ mode: 'local', players: players(3), rand: seeded(1) });
    expect(m.players.map((p) => p.home)).toEqual([true, false, false]);
  });
});

describe('moving', () => {
  it('walks one square at a time', () => {
    const { state, steps } = run(match(2, [1]), 1);
    expect(state.players[0].pos).toBe(2);
    expect(steps[1]).toEqual({ t: 'walk', player: 0, path: [2] });
    const six = run(match(2, [5]), 5);
    expect(six.steps.find((s) => s.t === 'walk')).toMatchObject({ path: [6, 7, 8, 9, 10] });
  });

  it('passes the turn to the next player, wrapping round', () => {
    let m = match(3, [2, 2, 2]);
    const order: number[] = [];
    for (let i = 0; i < 6; i++) {
      order.push(currentPlayer(m));
      m = run(m, 1).state;
    }
    expect(order).toEqual([0, 1, 2, 0, 1, 2]);
    expect(m.turnCount).toBe(6);
  });

  it('follows the shuffled turn order', () => {
    let m = match(4, [2, 2, 2, 2]);
    m.order = [2, 0, 3, 1];
    const seen: number[] = [];
    for (let i = 0; i < 8; i++) {
      seen.push(currentPlayer(m));
      m = run(m, 1).state;
    }
    expect(seen).toEqual([2, 0, 3, 1, 2, 0, 3, 1]);
  });

  it('a six does not give an extra turn', () => {
    const { state } = run(match(2, [2]), 6);
    expect(currentPlayer(state)).toBe(1);
    expect(state.players[0].stats.sixes).toBe(1);
  });

  it('does not change the old state (pure function)', () => {
    const m = match(2, [2]);
    const copy = JSON.stringify(m);
    run(m, 3);
    expect(JSON.stringify(m)).toBe(copy);
  });

  it('rejects bad rolls and turns after the match is won', () => {
    expect(() => run(match(), 0)).toThrow();
    expect(() => run(match(), 7)).toThrow();
    expect(() => run(match(), 2.5)).toThrow();
    const won = run(match(2, [99]), 1).state;
    expect(() => run(won, 1)).toThrow(/over/);
  });
});

describe('finishing', () => {
  it('wins with the exact roll to 100', () => {
    const { state, steps } = run(match(2, [96]), 4);
    expect(state.players[0].pos).toBe(100);
    expect(state.winner).toBe(0);
    expect(kinds(steps)).toEqual(['roll', 'walk', 'win']);
  });

  it('stays put when the roll is too high', () => {
    const { state, steps } = run(match(2, [97]), 4);
    expect(state.players[0].pos).toBe(97);
    expect(state.winner).toBeNull();
    expect(steps).toContainEqual({ t: 'overshoot', player: 0, need: 3 });
    expect(currentPlayer(state)).toBe(1);
  });

  it('never moves anyone past 100 in thousands of random games', () => {
    for (let g = 0; g < 300; g++) {
      const rand = seeded(g);
      let m = createMatch({ mode: 'local', players: players(2 + (g % 3)), rand });
      let turns = 0;
      while (m.winner === null && turns < 5000) {
        m = takeTurn(m, { roll: rollDie(rand), useKey: rand() < 0.5 }, { rand, pickToy: () => null }).state;
        for (const p of m.players) {
          expect(p.pos).toBeGreaterThanOrEqual(1);
          expect(p.pos).toBeLessThanOrEqual(100);
        }
        turns++;
      }
      expect(m.winner).not.toBeNull();
      expect(m.players[m.winner!].pos).toBe(FINISH);
      expect(m.players.filter((p) => p.pos === FINISH)).toHaveLength(1);
    }
  });
});

describe('ramps and slides', () => {
  it('every ramp carries you up', () => {
    for (const r of RAMPS) {
      const { state, steps } = run(match(2, [r.from - 1]), 1);
      expect(state.players[0].pos).toBe(r.to);
      expect(steps).toContainEqual({ t: 'ramp', player: 0, from: r.from, to: r.to });
      expect(state.players[0].stats.ramps).toBe(1);
    }
  });

  it('every slide carries you down', () => {
    for (const s of SLIDES) {
      const { state, steps } = run(match(2, [s.from - 2]), 2);
      expect(state.players[0].pos).toBe(s.to);
      expect(steps).toContainEqual({ t: 'slide', player: 0, from: s.from, to: s.to });
    }
  });

  it('a Bubble Shield stops one slide and is used up', () => {
    const m = match(2, [16]);
    m.players[0].shield = true;
    const { state, steps } = run(m, 2);
    expect(state.players[0].pos).toBe(18);
    expect(state.players[0].shield).toBe(false);
    expect(state.players[0].stats.blocked).toBe(1);
    expect(kinds(steps)).toContain('shield');
  });
});

describe('surprise squares', () => {
  const on = (sq: number, roll = 1) => match(2, [sq - roll]);

  it('every event square triggers its event exactly once per landing', () => {
    for (const [sq, kind] of Object.entries(EVENT_SQUARES)) {
      const { state, steps } = run(on(Number(sq)), 1, { toy: 'red-racer' });
      const events = steps.filter((s) => s.t === 'event');
      expect(events, `square ${sq}`).toHaveLength(1);
      expect(events[0]).toMatchObject({ kind, at: Number(sq) });
      expect(state.players[0].seen).toEqual([kind]);
      expect(state.players[0].stats.events).toBe(1);
    }
  });

  it('Rocket Boost zooms forward 5', () => {
    const { state } = run(on(44), 1);
    expect(state.players[0].pos).toBe(49);
  });

  it('Jack-in-the-Box springs forward 3 or back 2', () => {
    expect(run(on(9), 1, { rand: fixed(0.1) }).state.players[0].pos).toBe(12);
    const back = run(on(9), 1, { rand: fixed(0.9) });
    expect(back.state.players[0].pos).toBe(7);
    expect(ev(back.steps)).toMatchObject({ dir: 'back', to: 7 });
  });

  it('Bouncy Castle bounces forward 1, 2 or 3', () => {
    expect(run(on(14), 1, { rand: fixed(0) }).state.players[0].pos).toBe(15);
    expect(run(on(14), 1, { rand: fixed(0.5) }).state.players[0].pos).toBe(16);
    expect(run(on(14), 1, { rand: fixed(0.99) }).state.players[0].pos).toBe(17);
  });

  it('Toy Train rides to the next stop', () => {
    expect(run(on(54), 1).state.players[0].pos).toBe(65);
  });

  it('Toybox Tumble and Slippery Blocks move you back', () => {
    expect(run(on(58), 1).state.players[0].pos).toBe(55);
    expect(run(on(36), 1).state.players[0].pos).toBe(34);
  });

  it('a Bubble Shield also stops slips and tumbles', () => {
    for (const sq of [58, 36]) {
      const m = on(sq);
      m.players[0].shield = true;
      const { state, steps } = run(m, 1);
      expect(state.players[0].pos).toBe(sq);
      expect(kinds(steps).filter((k) => k === 'event' || k === 'shield')).toEqual(['event', 'shield']);
    }
    const m = on(9);
    m.players[0].shield = true;
    expect(run(m, 1, { rand: fixed(0.9) }).state.players[0].pos).toBe(9);
  });

  it('Treasure Chest pays 3 stars and a toy, but only the first time each match', () => {
    const first = run(on(11), 1, { toy: 'red-racer' });
    expect(first.state.players[0].stars).toBe(TREASURE_STARS);
    expect(first.state.players[0].toys).toEqual(['red-racer']);
    expect(ev(first.steps)).toMatchObject({ stars: 3, toy: 'red-racer' });
    const again = first.state;
    again.players[0].pos = 10;
    again.turn = 0;
    const second = run(again, 1, { toy: 'bath-duck' });
    expect(second.state.players[0].stars).toBe(TREASURE_STARS);
    expect(second.state.players[0].toys).toEqual(['red-racer']);
    expect(ev(second.steps)).toMatchObject({ empty: true });
  });

  it('each player has their own treasure chests', () => {
    const m = match(2, [10, 10]);
    const a = run(m, 1).state;
    const b = run(a, 1).state;
    expect(b.players[0].stars).toBe(3);
    expect(b.players[1].stars).toBe(3);
  });

  it('Golden Ticket pays 5 stars once', () => {
    const first = run(on(72), 1);
    expect(first.state.players[0].stars).toBe(GOLDEN_STARS);
    const s = first.state;
    s.players[0].pos = 71;
    s.turn = 0;
    expect(run(s, 1).state.players[0].stars).toBe(GOLDEN_STARS);
  });

  it('Mystery Gift gives a toy, or 2 stars when there is no toy to give', () => {
    expect(run(on(30), 1, { toy: 'yo-yo' }).state.players[0].toys).toEqual(['yo-yo']);
    const none = run(on(30), 1, { toy: null });
    expect(none.state.players[0].toys).toEqual([]);
    expect(none.state.players[0].stars).toBe(2);
  });

  it('Wind-Up Robot gives a key; using it later gives one extra roll', () => {
    const got = run(on(23), 1);
    expect(got.state.players[0].key).toBe(true);
    expect(ev(got.steps)).toMatchObject({ gained: 'key' });
    expect(currentPlayer(got.state)).toBe(1); // the key is for later, not now
    let m = run(got.state, 1).state; // player 2's turn
    expect(currentPlayer(m)).toBe(0);
    const used = run(m, 2, { useKey: true });
    expect(used.state.players[0].key).toBe(false);
    expect(used.state.bonusRoll).toBe(true);
    expect(currentPlayer(used.state)).toBe(0);
    expect(kinds(used.steps)).toContain('bonus');
    m = run(used.state, 1).state;
    expect(m.bonusRoll).toBe(false);
    expect(currentPlayer(m)).toBe(1);
  });

  it('ignores a key request without a key, and on a bonus roll', () => {
    const r = run(match(2, [2]), 1, { useKey: true });
    expect(r.state.bonusRoll).toBe(false);
    expect(currentPlayer(r.state)).toBe(1);
    const m = match(2, [2]);
    m.players[0].key = true;
    m.bonusRoll = true;
    const b = run(m, 1, { useKey: true });
    expect(b.state.players[0].key).toBe(true);
    expect(currentPlayer(b.state)).toBe(1);
  });

  it('holds at most one key and one shield', () => {
    const m = on(23);
    m.players[0].key = true;
    expect(ev(run(m, 1).steps)).toMatchObject({ empty: true });
    const s = on(61);
    s.players[0].shield = true;
    expect(ev(run(s, 1).steps)).toMatchObject({ empty: true });
  });

  it('an event step never repeats within a turn (no loops)', () => {
    for (let sq = 2; sq <= 99; sq++) {
      for (const r of [0, 0.5, 0.99]) {
        const { steps } = run(match(2, [sq - 1]), 1, { rand: fixed(r) });
        expect(steps.filter((s) => s.t === 'event').length).toBeLessThanOrEqual(1);
        expect(steps.filter((s) => s.t === 'ramp' || s.t === 'slide').length).toBeLessThanOrEqual(1);
        expect(steps.length).toBeLessThan(8);
      }
    }
  });
});

describe('standings and saved matches', () => {
  it('ranks by square, winner first', () => {
    const m = match(3, [10, 50, 30]);
    expect(standings(m)).toEqual([1, 2, 0]);
    m.winner = 0;
    expect(standings(m)[0]).toBe(0);
  });

  it('recognises valid and broken saved matches', () => {
    const m = match(3, [5, 6, 7]);
    expect(isValidMatch(JSON.parse(JSON.stringify(m)))).toBe(true);
    expect(isValidMatch(null)).toBe(false);
    expect(isValidMatch({ ...m, version: 2 })).toBe(false);
    expect(isValidMatch({ ...m, order: [0, 0, 1] })).toBe(false);
    expect(isValidMatch({ ...m, turn: 5 })).toBe(false);
    expect(isValidMatch({ ...m, winner: 1 })).toBe(false);
    expect(isValidMatch({ ...m, players: m.players.map((p) => ({ ...p, pos: 140 })) })).toBe(false);
  });
});
