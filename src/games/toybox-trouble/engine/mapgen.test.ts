import { describe, expect, it } from 'vitest';
import { CLASSIC_MAP, eventAt, FINISH, rampAt, slideAt, squareKind, type BoardMap } from './board';
import { createMatch, isValidMatch, takeTurn, type MatchState } from './match';
import { checkMap, classicExpectedTurns, expectedTurns, FAIR_HIGH, FAIR_LOW, generateMap, isValidMap, MAP_EVENTS } from './mapgen';
import { rollDie, seeded } from './rng';

const MAPS = 2000;
const maps: BoardMap[] = Array.from({ length: MAPS }, (_, i) => generateMap(seeded(i + 1)));

describe('surprise maps', () => {
  it('makes a fresh map nearly every time, never falling back to the classic board', () => {
    expect(maps.filter((m) => m === CLASSIC_MAP)).toHaveLength(0);
    const shapes = new Set(maps.map((m) => JSON.stringify([m.ramps, m.slides, m.events])));
    expect(shapes.size).toBe(MAPS);
  });

  it(`passes every design rule on all ${MAPS} maps`, () => {
    for (const m of maps) expect(checkMap(m)).toEqual([]);
  });

  it('uses the same pieces as the classic board', () => {
    const want = [...MAP_EVENTS].sort();
    for (const m of maps) {
      expect(m.ramps).toHaveLength(CLASSIC_MAP.ramps.length);
      expect(m.slides).toHaveLength(CLASSIC_MAP.slides.length);
      expect(Object.values(m.events).sort()).toEqual(want);
      expect(Object.values(m.events).filter((k) => k === 'treasure').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('never puts anything on square 1 or 100, and never two things on one square', () => {
    for (const m of maps) {
      const starts = [...m.ramps.map((r) => r.from), ...m.slides.map((s) => s.from), ...Object.keys(m.events).map(Number)];
      expect(new Set(starts).size).toBe(starts.length);
      expect(starts.every((sq) => sq > 1 && sq < FINISH)).toBe(true);
      expect(squareKind(1, m)).toBe('start');
      expect(squareKind(100, m)).toBe('finish');
    }
  });

  it('lands every ramp, slide and train on a plain square, so moves never chain', () => {
    for (const m of maps) {
      for (const r of m.ramps) expect([r.to, squareKind(r.to, m)]).toEqual([r.to, 'plain']);
      for (const s of m.slides) expect([s.to, squareKind(s.to, m)]).toEqual([s.to, 'plain']);
      for (const [sq, stop] of Object.entries(m.trains)) {
        expect(eventAt(Number(sq), m)).toBe('train');
        expect(stop).toBeGreaterThan(Number(sq));
        expect(squareKind(stop, m)).toBe('plain');
      }
    }
  });

  it('keeps every map close to the classic board in match length', () => {
    const classic = classicExpectedTurns();
    expect(classic).toBeGreaterThan(20);
    expect(classic).toBeLessThan(45);
    for (const m of maps) {
      const r = expectedTurns(m) / classic;
      expect(r).toBeGreaterThanOrEqual(FAIR_LOW);
      expect(r).toBeLessThanOrEqual(FAIR_HIGH);
    }
  });

  it('works out match length correctly (matches thousands of real games)', () => {
    // One player racing alone, with the real rules engine: the average number of turns should
    // agree with the exact calculation. (Keys and shields make real games a little shorter.)
    const m = maps[0];
    let total = 0;
    const games = 3000;
    const rand = seeded(99);
    for (let g = 0; g < games; g++) {
      let s: MatchState = createMatch({
        mode: 'local',
        players: [
          { name: 'A', character: 'teddy', kind: 'human' },
          { name: 'B', character: 'dino', kind: 'human' },
        ],
        rand,
        map: m,
      });
      s = { ...s, order: [0, 1] };
      let turns = 0;
      while (s.winner === null && turns < 2000) {
        // Only player A moves: B's turns are skipped by putting A back in front.
        s = takeTurn({ ...s, turn: 0, bonusRoll: false }, { roll: rollDie(rand) }, { rand }).state;
        turns++;
      }
      total += turns;
    }
    const sim = total / games;
    const exact = expectedTurns(m);
    expect(Math.abs(sim - exact) / exact).toBeLessThan(0.08);
  });

  it('is quick: a map takes milliseconds, not seconds', () => {
    const t0 = performance.now();
    for (let i = 0; i < 50; i++) generateMap(seeded(50000 + i));
    expect((performance.now() - t0) / 50).toBeLessThan(40);
  });
});

describe('playing on a surprise map', () => {
  const map = maps[7];
  const players = [
    { name: 'Robin', character: 'teddy', kind: 'human' as const, home: true },
    { name: 'Dino', character: 'dino', kind: 'ai' as const },
  ];

  it('saves the map with the match, and a classic match has none', () => {
    const m = createMatch({ mode: 'ai', players, rand: seeded(1), map });
    expect(m.map).toBe(map);
    expect(isValidMatch(JSON.parse(JSON.stringify(m)))).toBe(true);
    const c = createMatch({ mode: 'ai', players, rand: seeded(1) });
    expect(c.map).toBeUndefined();
    expect(isValidMatch(c)).toBe(true);
  });

  it('follows the ramps and slides of the match map, not the classic board', () => {
    const r = map.ramps.find((x) => x.from >= 4 && !rampAt(x.from) && !slideAt(x.from))!;
    const m = createMatch({ mode: 'local', players: players.map((p) => ({ ...p, kind: 'human' as const })), rand: seeded(3), map });
    const from = r.from - 3;
    const start: MatchState = {
      ...m,
      order: [0, 1],
      turn: 0,
      players: m.players.map((p, i) => (i === 0 ? { ...p, pos: from } : p)),
    };
    const { state, steps } = takeTurn(start, { roll: 3 }, { rand: seeded(4) });
    expect(steps.some((s) => s.t === 'ramp' && s.from === r.from && s.to === r.to)).toBe(true);
    expect(state.players[0].pos).toBe(r.to);
  });

  it('refuses a saved match whose map has been broken, and keeps old saves with no map', () => {
    const m = JSON.parse(JSON.stringify(createMatch({ mode: 'ai', players, rand: seeded(1), map })));
    m.map.ramps[0].to = m.map.slides[0].from;
    expect(isValidMatch(m)).toBe(false);
    expect(isValidMap({ kind: 'surprise' })).toBe(false);
    const old = JSON.parse(JSON.stringify(createMatch({ mode: 'ai', players, rand: seeded(1) })));
    delete old.map;
    expect(isValidMatch(old)).toBe(true);
  });
});
