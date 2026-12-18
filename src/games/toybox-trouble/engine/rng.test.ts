import { between, fairRandom, pick, rollDie, seeded, shuffle } from './rng';

describe('dice and randomness', () => {
  it('always rolls a whole number from 1 to 6', () => {
    const r = seeded(1);
    for (let i = 0; i < 5000; i++) {
      const v = rollDie(r);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
    }
  });

  it('copes with edge values from the random source', () => {
    expect(rollDie(() => 0)).toBe(1);
    expect(rollDie(() => 0.99999999)).toBe(6);
    expect(rollDie(() => 1)).toBe(6);
    expect(rollDie(() => NaN)).toBe(1);
  });

  it('is fair: each face comes up about 1 in 6 (chi-squared test)', () => {
    for (const rand of [seeded(42), fairRandom]) {
      const counts = [0, 0, 0, 0, 0, 0];
      const n = 60000;
      for (let i = 0; i < n; i++) counts[rollDie(rand) - 1]++;
      const expected = n / 6;
      const chi = counts.reduce((t, c) => t + (c - expected) ** 2 / expected, 0);
      // 5 degrees of freedom: 20.5 is the 0.1% critical value.
      expect(chi).toBeLessThan(20.5);
    }
  });

  it('seeded generators repeat exactly', () => {
    const a = seeded(7);
    const b = seeded(7);
    for (let i = 0; i < 20; i++) expect(a()).toBe(b());
  });

  it('fairRandom uses the crypto generator', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    fairRandom();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('between, pick and shuffle stay in range', () => {
    const r = seeded(3);
    for (let i = 0; i < 500; i++) {
      const v = between(r, 1, 3);
      expect([1, 2, 3]).toContain(v);
    }
    expect(['a', 'b']).toContain(pick(r, ['a', 'b']));
    const s = shuffle(r, [1, 2, 3, 4]);
    expect([...s].sort()).toEqual([1, 2, 3, 4]);
  });
});
