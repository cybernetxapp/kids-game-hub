import { BATTLES, BATTLE_BY_ID, recommendedLevel } from '../data/campaign';
import { CLASS_IDS } from '../data/classes';
import { PLAYABLE } from '../data/species';
import { applyBattle, currentTier, defaultSave, nextBattle } from '../progress/save';
import { Battle } from './battle';
import { setupFor, simulate } from './sim';

/**
 * Automated battles: the player's insect is played by the AI at a modest skill level. These
 * check that every class can win every campaign battle at the suggested level, that no class
 * is far stronger or weaker than the others, and that the whole championship can be finished.
 */

// one representative insect per class (the first of each class to join)
const REPS = CLASS_IDS.map((c) => PLAYABLE.find((p) => p.cls === c)!.id);
const TREE = { 8: 0, 15: 0, 20: 0 } as const;

describe('balance', () => {
  it('every campaign battle can be won by every class at the suggested level', () => {
    const problems: string[] = [];
    for (const b of BATTLES) {
      const lvl = recommendedLevel(b);
      for (const id of REPS) {
        let wins = 0;
        for (const seed of [11, 29, 47]) if (simulate(setupFor(b.id, id, lvl, { seed, skill: 0.55, tree: { ...TREE } })).win) wins++;
        if (wins === 0) problems.push(`${b.id} ${id}`);
      }
    }
    expect(problems).toEqual([]);
  }, 300_000);

  it('Easy Mode makes even the final champion beatable by a beginner with any class', () => {
    for (const id of REPS) {
      const r = simulate(setupFor('t9-6', id, 40, { seed: 5, skill: 0.25, easy: true, tree: { ...TREE } }));
      expect(r.win, id).toBe(true);
    }
  }, 120_000);

  it('no class is overwhelmingly strong or unusable', () => {
    // average time to win a spread of ordinary battles, per class
    const sample = ['t1-6', 't2-3', 't3-2', 't4-3', 't5-4', 't6-2', 't7-3', 't8-4', 't9-4'];
    const times: Record<string, number> = {};
    const hp: Record<string, number> = {};
    for (const id of REPS) {
      let t = 0;
      let h = 0;
      for (const bid of sample) {
        const r = simulate(setupFor(bid, id, recommendedLevel(BATTLE_BY_ID.get(bid)!), { seed: 3, skill: 0.6, tree: { ...TREE } }));
        expect(r.win, `${id} ${bid}`).toBe(true);
        t += r.time;
        h += r.hpLeft;
      }
      times[id] = t / sample.length;
      hp[id] = h / sample.length;
    }
    const tv = Object.values(times);
    // the fastest class wins no more than ~3x quicker than the slowest
    expect(Math.max(...tv) / Math.min(...tv)).toBeLessThan(3.2);
    // ordinary battles last a sensible time (roughly 15 s to 2.5 min for a bot)
    for (const v of tv) {
      expect(v).toBeGreaterThan(12);
      expect(v).toBeLessThan(150);
    }
    // and nobody is left hanging by a thread every time
    for (const v of Object.values(hp)) expect(v).toBeGreaterThan(0.2);
  }, 120_000);

  it('champion battles take longer than ordinary ones', () => {
    const normal = simulate(setupFor('t3-2', 'stag-beetle', 10, { seed: 4, skill: 0.6 }));
    const boss = simulate(setupFor('t3-6', 'stag-beetle', 13, { seed: 4, skill: 0.6 }));
    expect(boss.win).toBe(true);
    expect(boss.time).toBeGreaterThan(normal.time);
  }, 60_000);

  it('the whole championship can be finished by playing, unlocking bugs along the way', () => {
    let s = defaultSave();
    let n = 0;
    let losses = 0;
    while (n < 130) {
      const b = nextBattle(s);
      if (!b) break;
      const ins = s.insects[s.selected];
      const battle = new Battle(setupFor(b.id, s.selected, ins.level, { seed: n + 1, skill: 0.45, tree: ins.tree }));
      for (let i = 0; i < 60 * 360 && battle.phase !== 'end'; i++) {
        battle.step();
        battle.events.length = 0;
      }
      const summary = battle.result ?? { win: false, hpLeft: 0, stats: battle.stats, met: [...battle.met], defeated: [], waves: 0 };
      const r = applyBattle(s, { id: `sim-${n}`, insect: s.selected, battle: b.id, foes: b.waves.flat(), waves: b.waves.length, summary })!;
      s = r.save;
      if (!summary.win) losses++;
      // pick skills as they unlock
      for (const lvl of [8, 15, 20]) if (s.insects[s.selected].level >= lvl && s.insects[s.selected].tree[lvl] === undefined) s.insects[s.selected].tree[lvl] = 0;
      n++;
    }
    expect(nextBattle(s)).toBeNull();
    expect(currentTier(s)).toBe(9);
    expect(s.bosses).toHaveLength(8);
    expect(Object.keys(s.insects).length).toBeGreaterThanOrEqual(21);
    expect(s.insects[s.selected].level).toBeGreaterThanOrEqual(34);
    // about 52 battles, with only a few retries needed
    expect(n).toBeLessThan(80);
    expect(losses).toBeLessThan(20);
    // plenty of tokens earned for cosmetics along the way
    expect(s.lifetimeTokens).toBeGreaterThan(4000);
  }, 300_000);
});
