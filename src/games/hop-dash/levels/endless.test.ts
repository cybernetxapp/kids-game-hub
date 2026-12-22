import { EASY_RULES, NORMAL_RULES, STRICT_RULES } from '../engine/constants';
import { solveLevel } from '../engine/solver';
import { World } from '../engine/world';
import type { LevelDef } from '../engine/types';
import { LevelBuilder } from './builder';
import { buildEndless, PIECES } from './endless';

// The solver is quick, but the whole project's tests run at once and can starve it.
vi.setConfig({ testTimeout: 30_000 });

const withoutBubbles = (level: LevelDef): LevelDef => ({ ...level, objects: level.objects.filter((o) => o.type !== 'bubble') });

/** A single piece on its own, starting after `lead` beats of flat ground. */
function single(piece: (typeof PIECES)[number], lead: number): LevelDef {
  const b = new LevelBuilder(120, 8);
  piece.add(b, lead);
  return b.build({ id: 'piece', name: piece.name, tagline: '', difficulty: 1, theme: 'sunny', song: 'sunny' }, lead + piece.beats, []);
}

describe('Endless Hop pieces', () => {
  it.each(PIECES.map((p) => [p.name, p] as const))('%s can be finished, with time to land', (_name, piece) => {
    for (const lead of [5, 6]) {
      expect(solveLevel(single(piece, lead), NORMAL_RULES).ok).toBe(true);
      expect(solveLevel(single(piece, lead), EASY_RULES).ok).toBe(true);
      expect(solveLevel(single(piece, lead), STRICT_RULES, { granularity: 2 }).ok).toBe(true);
    }
  });
});

it('the toadstool piece needs no tap at all', () => {
  const world = new World(single(PIECES.find((p) => p.name === 'toadstool')!, 5), NORMAL_RULES);
  while (!world.state.dead && !world.state.finished) world.step(false, false);
  expect(world.state.finished).toBe(true);
});

describe('Endless Hop runs', () => {
  it('gives the same run for the same seed and a different one otherwise', () => {
    expect(buildEndless(7, 3)).toEqual(buildEndless(7, 3));
    expect(buildEndless(7, 3).objects).not.toEqual(buildEndless(8, 3).objects);
  });

  it.each([1, 2, 3, 4, 5, 6])('seed %i: the first four worlds can be finished', (seed) => {
    const result = solveLevel(withoutBubbles(buildEndless(seed, 4)), NORMAL_RULES);
    expect({ ok: result.ok, reached: result.reached }).toEqual({ ok: true, reached: 1 });
  });

  it('visits a new world every zone and leaves room to settle in', () => {
    const level = buildEndless(3);
    expect(level.zones!.length).toBeGreaterThan(20);
    expect(new Set(level.zones!.slice(0, 8).map((z) => z.theme)).size).toBe(8);
    for (const zone of level.zones!) {
      const close = level.objects.filter((o) => (o.type === 'spike' || o.type === 'bobber') && o.x > zone.from - 2 && o.x < zone.from + 12);
      expect(close).toEqual([]);
    }
  });

  it('gives a good long run: more than ten minutes to the finish line', () => {
    const level = buildEndless(1);
    expect(level.length / level.speed / 60).toBeGreaterThan(10);
  });
});
