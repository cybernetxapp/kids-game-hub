import { SPECIES } from '../data/dragons';
import { QUESTS } from '../data/quests';
import { runSim, unobtainableSpecies } from './sim';

/**
 * Plays the whole game with a simple autopilot (see sim.ts) to prove the journey is achievable
 * and paced sensibly: quick early wins, the second island within a reasonable time, and every
 * dragon and quest reachable with no dead ends. A real child plays slower than the bot.
 */
describe('Lost Dragon Island balance', () => {
  it('every species has a way to be found', () => {
    expect(unobtainableSpecies()).toEqual([]);
  });

  it('gives meaningful progress in the first few minutes', () => {
    const r = runSim({ minutes: 10 });
    expect(r.stuckAt).toBeNull();
    expect(r.milestones.hatch1).toBeLessThan(1);
    expect(r.milestones['up-hatchery-1']).toBeLessThan(5);
    expect(r.save.dragons.length).toBeGreaterThanOrEqual(3);
    expect(r.save.quests.length).toBeGreaterThanOrEqual(5);
  });

  it.each([7, 101, 2026])('reaches every island, every dragon and every quest without getting stuck (seed %i)', (seed) => {
    const r = runSim({ minutes: 400, seed, until: (s) => s.quests.length >= QUESTS.length && s.species.length >= SPECIES.length });
    expect(r.stuckAt).toBeNull();
    expect(r.milestones['island-emberfall']).toBeLessThan(75);
    expect(r.milestones['island-frostmoon']).toBeLessThan(150);
    expect(r.milestones['island-skyhaven']).toBeLessThan(220);
    // the opening takes its time: a baby has to grow up before the first rubble can be cleared
    expect(r.milestones['clear-rubble']).toBeGreaterThan(r.milestones.stage1 - 0.2);
    // wishes turn up throughout, not just at the start
    expect(r.save.stats.wishes).toBeGreaterThan(15);
    expect(r.save.species.length).toBe(SPECIES.length);
    expect(r.save.quests.length).toBe(QUESTS.length);
    expect(r.minutes).toBeLessThan(300);
  });
});
