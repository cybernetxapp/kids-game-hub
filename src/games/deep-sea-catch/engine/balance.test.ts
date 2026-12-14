import { FISH } from '../data/fish';
import { simulateCampaign } from './sim';

/**
 * Balancing: an autopilot plays from a brand-new save, spending coins sensibly, until it can
 * afford the deepest line. These numbers keep progression gradual but never grindy.
 */
describe('progression balance', () => {
  const runs = [1, 2, 3].map((seed) => simulateCampaign(seed, 220));

  it('unlocks the Coral Kingdom within the first few trips', () => {
    for (const r of runs) expect(r.lineAt['line-strong']).toBeLessThanOrEqual(7);
  });

  it('unlocks every zone in a reasonable number of trips', () => {
    for (const r of runs) {
      // eslint-disable-next-line no-console
      console.info(`[balance] lines bought at dive: ${JSON.stringify(r.lineAt)}; ${r.dives} dives, ~${Math.round(r.minutes)} min, ${Object.keys(r.save.fish).length} species`);
      expect(r.save.owned['line-trench'], 'never reached the trench').toBe(1);
      expect(r.dives).toBeLessThanOrEqual(160);
      expect(r.dives).toBeGreaterThanOrEqual(30);
    }
  });

  it('gives steady progress: each new line takes a sensible number of trips', () => {
    const order = ['line-strong', 'line-deepwater', 'line-reinforced', 'line-abyss', 'line-crystal', 'line-trench'];
    for (const r of runs) {
      let prev = 0;
      for (const id of order) {
        const gap = r.lineAt[id] - prev;
        expect(gap, `${id} after ${prev}`).toBeGreaterThanOrEqual(1);
        expect(gap, `${id} after ${prev}`).toBeLessThanOrEqual(45);
        prev = r.lineAt[id];
      }
    }
  });

  it('discovers plenty of species along the way, leaving more to collect afterwards', () => {
    for (const r of runs) {
      const found = Object.keys(r.save.fish).length;
      expect(found).toBeGreaterThanOrEqual(Math.round(FISH.length * 0.16));
      expect(found).toBeLessThan(FISH.length);
    }
  });

  it('never loses coins or records', () => {
    for (const r of runs) {
      expect(r.save.coins).toBeGreaterThanOrEqual(0);
      expect(r.save.lifetimeCoins).toBeGreaterThan(r.save.coins);
      // The run stops the moment the last line is bought, so the record is from the Midnight/Crystal zones.
      expect(r.save.bestDepth).toBeGreaterThan(1500);
    }
  });

  it('lets Easy Mode players reach the deepest zone too', () => {
    const easy = simulateCampaign(9, 260, true);
    expect(easy.save.owned['line-trench']).toBe(1);
    expect(easy.dives).toBeLessThanOrEqual(180);
  });
});
