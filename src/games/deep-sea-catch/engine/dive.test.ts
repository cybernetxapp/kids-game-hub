import { FISH } from '../data/fish';
import { OCEAN, WORLD_W, ZONES } from '../data/zones';
import { defaultSave, type DeepSeaSave } from '../progress/save';
import { Dive, ROD_TIP } from './Dive';
import { computeLoadout } from './loadout';
import { simulateDive } from './sim';
import { pickSpecies, speciesAt } from './spawn';
import { mulberry32 } from './rng';

const withGear = (patch: Partial<DeepSeaSave['equipped']>, extra: Partial<DeepSeaSave> = {}): DeepSeaSave => {
  const s = defaultSave();
  for (const id of Object.values(patch)) if (id) s.owned[id] = 1;
  return { ...s, ...extra, equipped: { ...s.equipped, ...patch } };
};

const deepKit = () => withGear({ line: 'line-trench', rod: 'rod-crystal', sinker: 'sinker-comet' });

function run(d: Dive, seconds: number, steer = 0) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    d.viewTop = d.hook.y - 4;
    d.viewBottom = d.hook.y + 6;
    d.step(1 / 60, { steer, dragX: null });
  }
}

describe('the dive', () => {
  it('waits at the boat until the line is dropped', () => {
    const d = new Dive(computeLoadout(defaultSave()), 1);
    run(d, 2);
    expect(d.mode).toBe('ready');
    expect(d.hook.x).toBeCloseTo(ROD_TIP.x, 0);
    expect(d.drop()).toBe(true);
    expect(d.drop()).toBe(false);
  });

  it('sinks to the end of the starter line, then stops inside the first zone', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const d = new Dive(computeLoadout(defaultSave()), seed);
      d.drop();
      let t = 0;
      while (d.mode === 'falling' && t < 60) {
        run(d, 0.5);
        t += 0.5;
      }
      expect(d.mode, `seed ${seed}`).toBe('bottom');
      expect(t).toBeLessThan(30);
      expect(d.zoneIndex).toBe(0);
      expect(d.maxZone).toBe(0);
      expect(d.depthM).toBeLessThanOrEqual(100);
      expect(d.depthM).toBeGreaterThan(98);
    }
  });

  it('can always reach the bottom of the trench: obstacles never block the way', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const sim = simulateDive(deepKit(), seed * 31, { steer: false, maxSeconds: 400 });
      expect(sim.events, `seed ${seed}`).toContain('bottom');
      expect(sim.result.maxDepth).toBeGreaterThan(9900);
      // Every zone is announced on the way down.
      expect(sim.events.filter((e) => e === 'zone').length).toBe(ZONES.length - 1);
    }
  });

  it('never gets stuck on an obstacle, even when steering straight into it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const x of [3, 9, 15]) {
        const d = new Dive(computeLoadout(withGear({ line: 'line-reinforced' })), seed * 71);
        d.drop();
        let t = 0;
        while (d.mode === 'falling' && t < 260) {
          d.viewTop = d.hook.y - 4;
          d.viewBottom = d.hook.y + 6;
          d.step(1 / 30, { steer: 0, dragX: x });
          t += 1 / 30;
        }
        expect(d.mode, `seed ${seed}, x ${x}`).toBe('bottom');
        expect(t).toBeLessThan(200);
      }
    }
  });

  it('keeps the hook inside the ocean when steering hard', () => {
    const d = new Dive(computeLoadout(deepKit()), 9);
    d.drop();
    run(d, 6, 1);
    expect(d.hook.x).toBeLessThanOrEqual(WORLD_W - 0.6);
    run(d, 6, -1);
    expect(d.hook.x).toBeGreaterThanOrEqual(0.6);
  });

  it('always has fish nearby, all the way down', () => {
    const d = new Dive(computeLoadout(deepKit()), 77);
    for (let i = 0; i < ZONES.length; i++) {
      const y = OCEAN.tops[i] + ZONES[i].height / 2;
      d.hook.y = y;
      d.viewTop = y - 5;
      d.viewBottom = y + 5;
      d.step(1 / 60, { steer: 0, dragX: null });
      const near = [...d.allFish()].filter((f) => Math.abs(f.y - y) < 5);
      expect(near.length, ZONES[i].name).toBeGreaterThanOrEqual(3);
      for (const f of near) expect(f.def.zone === ZONES[i].id || Math.abs(f.y - y) < 5).toBe(true);
    }
  });

  it('only hooks a fish when one is in range, and not one that is too big', () => {
    const d = new Dive(computeLoadout(defaultSave()), 5);
    expect(d.strike()).toBe(false);
    d.drop();
    run(d, 1);
    if (!d.target) expect(d.strike()).toBe(false);
    // Put a fish right on the hook.
    const big = FISH.find((f) => f.size === 3)!;
    const fish = [...d.allFish()][0];
    Object.assign(fish, { def: big, x: d.hook.x, y: d.hook.y, baseY: d.hook.y, flee: 0 });
    d.step(1 / 60, { steer: 0, dragX: null });
    expect(d.target).toBe(fish);
    expect(d.targetTooBig).toBe(true);
    expect(d.strike()).toBe(false);
    fish.def = FISH[0];
    d.step(1 / 60, { steer: 0, dragX: null });
    expect(d.targetTooBig).toBe(false);
    expect(d.strike()).toBe(true);
    expect(d.hooked).toBe(fish);
    // ...and reels it all the way up.
    run(d, 15);
    expect(d.mode).toBe('landed');
    expect(d.hook.y).toBeLessThan(0);
  });

  it('reels in an empty line on request', () => {
    const d = new Dive(computeLoadout(defaultSave()), 8);
    d.drop();
    run(d, 3);
    expect(d.reelIn()).toBe(true);
    run(d, 10);
    expect(d.mode).toBe('landed');
    expect(d.hooked).toBeNull();
  });

  it('lets a bubble shield absorb a bump', () => {
    const s = withGear({});
    s.owned['gadget-shield'] = 1;
    const d = new Dive(computeLoadout(s), 3);
    d.drop();
    run(d, 0.5);
    expect(d.shieldLeft).toBe(1);
    // Drop a rock right in front of the hook.
    const rock = [...d.allObstacles()][0] ?? null;
    if (rock) {
      rock.x = d.hook.x;
      rock.y = d.hook.y + 0.6;
      rock.circles = [{ dx: 0, dy: 0, r: 0.5 }];
      run(d, 0.6);
      expect(d.shieldLeft).toBe(0);
      expect(d.slowT).toBe(0);
    }
  });

  it('makes Easy Mode gentler', () => {
    const normal = computeLoadout(defaultSave());
    const easy = computeLoadout({ ...defaultSave(), easyMode: true });
    expect(easy.catchRadius).toBeGreaterThan(normal.catchRadius);
    expect(easy.descent).toBeLessThan(normal.descent);
    expect(easy.obstacleMult).toBeLessThan(normal.obstacleMult);
    expect(easy.nearSlow).toBeLessThan(normal.nearSlow);
  });

  it('makes heavier sinkers faster but harder to steer, and fins help', () => {
    const pebble = computeLoadout(defaultSave());
    const comet = computeLoadout(withGear({ sinker: 'sinker-comet' }));
    expect(comet.descent).toBeGreaterThan(pebble.descent);
    expect(comet.steerSpeed).toBeLessThan(pebble.steerSpeed);
    const s = withGear({ sinker: 'sinker-comet' });
    s.owned['gadget-fins'] = 3;
    expect(computeLoadout(s).steerSpeed).toBeGreaterThan(pebble.steerSpeed);
  });

  it('limits each line to its depth', () => {
    expect(computeLoadout(defaultSave()).maxDepthU).toBeCloseTo(OCEAN.metresToUnits(100));
    expect(computeLoadout(withGear({ line: 'line-abyss' })).maxDepthM).toBe(3000);
  });
});

describe('spawning', () => {
  it('only picks fish that live at that depth', () => {
    const rng = mulberry32(4);
    const bait = computeLoadout(defaultSave()).bait;
    for (let m = 5; m < 10000; m += 97) {
      const f = pickSpecies(m, rng, bait);
      expect(m).toBeGreaterThanOrEqual(f.min);
      expect(m).toBeLessThanOrEqual(f.max);
    }
  });

  it('makes common fish most likely, and special bait boosts rare ones', () => {
    const count = (baitId: string) => {
      const bait = computeLoadout(withGear({ bait: baitId })).bait;
      const rng = mulberry32(11);
      let rare = 0;
      let common = 0;
      for (let i = 0; i < 4000; i++) {
        const f = pickSpecies(70, rng, bait);
        if (f.rarity === 'common') common++;
        if (f.rarity === 'rare' || f.rarity === 'epic') rare++;
      }
      return { rare, common };
    };
    const basic = count('bait-basic');
    const tropical = count('bait-tropical');
    expect(basic.common).toBeGreaterThan(basic.rare * 3);
    expect(tropical.rare).toBeGreaterThan(basic.rare * 1.4);
  });

  it('has species available at every depth', () => {
    for (let m = 1; m <= 10000; m += 25) expect(speciesAt(m).length).toBeGreaterThan(0);
  });
});
