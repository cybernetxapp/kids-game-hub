import { climbSetup } from './modes';
import { Battle, NO_INPUT, type BattleSetup, type Input } from './battle';
import { defaultSave } from '../progress/save';

/** Regression tests for problems found in the 2.2 review. */

const run = (b: Battle, seconds: number, input: Partial<Input> = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    b.step({ ...NO_INPUT, ...input });
    b.events.length = 0;
  }
};
const fight = (o: Partial<BattleSetup> = {}, species = 'damselfly'): Battle => {
  const b = new Battle({ arena: 'garden', player: { species, level: 12 }, waves: [[{ species: 'garden-ant', opponent: 'training-dummy', level: 12 }]], easy: false, seed: 7, ...o });
  run(b, 2.05);
  return b;
};
const beatAll = (b: Battle) => {
  for (const f of b.opponents) if (f.alive) b.dealHit(b.player, f, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
};
const cloud = (b: Battle, o: object = {}) => ({ id: 9000, side: 1 as const, owner: b.opponents[0], x: b.player.x, y: b.player.y, r: 6, life: 30, max: 30, power: 50, slow: 0, blind: false, heal: 0, fx: 'stink' as const, color: '#fff', tick: 0, pull: 0, ...o });

describe('battle fixes', () => {
  it('nothing left on the floor can hurt the winner', () => {
    const b = fight();
    beatAll(b);
    b.clouds.push(cloud(b));
    b.step(NO_INPUT); // the last hit of the fight may still count
    expect(b.phase).toBe('end');
    const hp = b.player.hp;
    expect(hp).toBeGreaterThan(0);
    run(b, 3);
    expect(b.player.hp).toBe(hp);
    expect(b.player.alive).toBe(true);
  });

  it('a strong slow does not make later weak slows stronger', () => {
    const b = fight({}, 'emperor-dragonfly');
    b.clouds.push(cloud(b, { power: 0, slow: 0.7, life: 0.3 }));
    run(b, 1.5);
    expect(b.player.slowT).toBe(0);
    b.clouds.push(cloud(b, { power: 0, slow: 0.2 }));
    run(b, 0.2);
    expect(b.player.slowAmt).toBeCloseTo(0.14, 5);
  });

  it('a champion caught mid-charge stops when it changes phase', () => {
    const b = new Battle({ arena: 'garden', player: { species: 'stag-beetle', level: 10 }, waves: [[{ species: 'great-stag', level: 8, opponent: 'great-stag' }]], easy: false, seed: 3 });
    run(b, 2.1);
    const boss = b.boss!;
    boss.x = 14;
    b.player.x = 3;
    boss.vx = -13;
    b.dealHit(b.player, boss, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'jaw', flat: Math.round(boss.maxHp * 0.4) });
    expect(boss.phase).toBeGreaterThan(0);
    run(b, 1.2);
    expect(14 - boss.x).toBeLessThan(4);
  });

  it('a running bug stops between rounds instead of sliding to the wall', () => {
    const ant = { species: 'garden-ant', opponent: 'training-dummy', level: 12 };
    const b = fight({ waves: [[ant], [ant]] });
    run(b, 0.4, { mx: 1 });
    b.player.hitT = 0.2;
    beatAll(b);
    b.step(NO_INPUT);
    expect(b.phase).toBe('break');
    const x = b.player.x;
    run(b, 1.5);
    expect(b.phase).toBe('break');
    expect(Math.abs(b.player.x - x)).toBeLessThan(2.5);
    expect(b.player.hitT).toBe(0);
  });

  it('standing in a cloud while dodging does not count as dodging an attack', () => {
    const b = fight();
    b.clouds.push(cloud(b, { power: 0.01 }));
    for (let i = 0; i < 90; i++) {
      b.player.iframes = 1;
      b.step(NO_INPUT);
    }
    expect(b.stats.dodges).toBe(0);
  });

  it('helpers that went home are forgotten', () => {
    const b = fight({ player: { species: 'leafcutter-ant', level: 12 } });
    run(b, 0.1, { s1: true });
    run(b, 1);
    expect(b.fighters.some((f) => f.isHelper)).toBe(true);
    run(b, 25);
    expect(b.fighters.some((f) => f.isHelper)).toBe(false);
  });

  it('a climb counts the leaf the bug is standing on', () => {
    const b = new Battle(climbSetup({ ...defaultSave(), seen: [] }, 9));
    run(b, 2.05);
    beatAll(b);
    run(b, 2);
    expect(b.wave).toBe(1); // on the second leaf
    b.dealHit(null, b.player, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
    b.step(NO_INPUT);
    expect(b.result?.waves).toBe(1); // one leaf finished, so leaf 2 was reached
  });
});
