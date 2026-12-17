import { itemsFor } from '../data/equipment';
import { residents } from '../data/places';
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
      const ocean = residents('ocean').length;
      expect(found).toBeGreaterThanOrEqual(Math.round(ocean * 0.2));
      expect(found).toBeLessThan(ocean);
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

  it('gives Frozen Bay and the Sunken City their own steady climb to the bottom', () => {
    for (const place of ['frozen', 'city'] as const) {
      const lines = itemsFor('line', place).slice(1).map((l) => l.id);
      for (const seed of [4, 5]) {
        const r = simulateCampaign(seed, 260, false, place);
        // eslint-disable-next-line no-console
        console.info(`[balance:${place}] lines bought at dive: ${JSON.stringify(r.lineAt)}; ${r.dives} dives, ${Object.keys(r.save.fish).length} species`);
        expect(r.save.owned[lines.at(-1)!], `${place} never reached the bottom`).toBe(1);
        expect(r.dives).toBeLessThanOrEqual(170);
        let prev = 0;
        for (const id of lines) {
          expect(r.lineAt[id] - prev, `${id} after ${prev}`).toBeGreaterThanOrEqual(1);
          expect(r.lineAt[id] - prev, `${id} after ${prev}`).toBeLessThanOrEqual(45);
          prev = r.lineAt[id];
        }
        expect(Object.keys(r.save.fish).every((id) => residents(place).some((x) => x.def.id === id))).toBe(true);
      }
    }
  });
});
