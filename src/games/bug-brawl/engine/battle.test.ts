import { ABILITY_BY_ID } from '../data/abilities';
import { CLASSES, DEF_K } from '../data/classes';
import { PLAYABLE } from '../data/species';
import { Battle, NO_INPUT, type BattleSetup, type Fighter, type Input } from './battle';
import { insectStats, loadoutFor, MAX_LEVEL, xpToNext } from './rules';

/** A battle against a training partner that never attacks, already past the intro. */
function arena(species: string, level = 12, o: Partial<BattleSetup> = {}, foe = { species: 'garden-ant', opponent: 'training-dummy', level: 12 }): Battle {
  const b = new Battle({ arena: 'garden', player: { species, level }, waves: [[foe]], easy: false, seed: 7, ...o });
  run(b, 2.05);
  return b;
}

function run(b: Battle, seconds: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    const inp = typeof input === 'function' ? input(i / 60) : input;
    b.step({ ...NO_INPUT, ...inp });
  }
}

/** Put the player right next to its opponent, facing it. */
function closeUp(b: Battle, gap = 0.2) {
  const e = b.opponents[0];
  e.x = 10;
  e.y = 3;
  e.vx = e.vy = 0;
  b.player.x = e.x - (b.player.r + e.r + gap);
  b.player.y = 3;
  b.player.facing = 1;
}

const foeOf = (b: Battle): Fighter => b.opponents[0];
const tap = (b: Battle, key: keyof Input) => {
  b.step({ ...NO_INPUT, [key]: true });
  b.step(NO_INPUT);
};

describe('battle engine', () => {
  it('starts with an intro, then the fight', () => {
    const b = new Battle({ arena: 'garden', player: { species: 'dung-beetle', level: 1 }, waves: [[{ species: 'garden-ant', level: 1, opponent: 'garden-ant' }]], easy: false, seed: 1 });
    expect(b.phase).toBe('intro');
    run(b, 2.1);
    expect(b.phase).toBe('fight');
  });

  it('moves with the stick, and heavy bugs take longer to get going', () => {
    const tank = arena('dung-beetle');
    const scout = arena('damselfly');
    const t0 = tank.player.x;
    const s0 = scout.player.x;
    run(tank, 0.5, { mx: 1 });
    run(scout, 0.5, { mx: 1 });
    expect(tank.player.x).toBeGreaterThan(t0 + 0.3);
    expect(scout.player.x - s0).toBeGreaterThan((tank.player.x - t0) * 2);
  });

  it('lands basic attacks, chains them into a combo finisher, and the damage follows the formula', () => {
    const b = arena('european-mantis');
    closeUp(b);
    const e = foeOf(b);
    const before = e.hp;
    tap(b, 'attack');
    run(b, 0.3);
    const first = before - e.hp;
    const atk = b.player.base.atk;
    const expected = atk * CLASSES.attacker.basic.chain[0] * (DEF_K / (DEF_K + e.base.def));
    expect(first).toBeGreaterThanOrEqual(Math.floor(expected * 0.9));
    expect(first).toBeLessThanOrEqual(Math.ceil(expected * 1.1));
    // keep tapping: the 4th hit is the finisher
    for (let i = 0; i < 6; i++) {
      closeUp(b);
      tap(b, 'attack');
      run(b, 0.45);
    }
    expect(b.stats.finishers).toBeGreaterThanOrEqual(1);
  });

  it('remembers a tap made during an attack (so fast tapping always combos)', () => {
    const b = arena('dung-beetle');
    closeUp(b);
    tap(b, 'attack');
    expect(b.player.action?.kind).toBe('basic');
    tap(b, 'attack'); // pressed mid-swing
    run(b, 1.6);
    expect(b.player.comboIdx === 2 || b.player.comboIdx === 0).toBe(true);
    expect(b.stats.damageDealt).toBeGreaterThan(0);
  });

  it('holds attack for a heavy attack that hits harder than a basic one', () => {
    const b = arena('rhinoceros-beetle', 12);
    closeUp(b, 0.1);
    const e = foeOf(b);
    run(b, 1.2, { attack: true }); // basic, then charging
    expect(b.player.action?.kind === 'charging' || b.player.charge > 0).toBe(true);
    const hp = e.hp;
    run(b, 0.9, { attack: false });
    expect(hp - e.hp).toBeGreaterThan(0);
  });

  it('dodges through attacks with invulnerability, and tanks brace instead', () => {
    const b = arena('damselfly');
    tap(b, 'dodge');
    expect(b.player.action?.kind).toBe('dodge');
    expect(b.player.iframes).toBeGreaterThan(0);
    const hp = b.player.hp;
    b.dealHit(foeOf(b), b.player, { power: 5, knock: 3, stun: 1, dirX: 1, dirY: 0, melee: true, fx: 'jaw' });
    expect(b.player.hp).toBe(hp);
    expect(b.stats.dodges).toBe(1);

    const t = arena('dung-beetle');
    tap(t, 'dodge');
    expect(t.player.action?.kind).toBe('guard');
    const thp = t.player.hp;
    const foe = foeOf(t);
    foe.base = { ...foe.base, atk: 50 };
    t.dealHit(foe, t.player, { power: 2, knock: 8, stun: 1, dirX: 1, dirY: 0, melee: true, fx: 'jaw' });
    const guarded = thp - t.player.hp;
    expect(t.player.stunT).toBe(0);
    t.player.action = null;
    const thp2 = t.player.hp;
    t.dealHit(foe, t.player, { power: 2, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'jaw' });
    expect(guarded).toBeLessThan((thp2 - t.player.hp) * 0.4);
  });

  it('unlocks abilities by level and enforces cooldowns', () => {
    const sp = PLAYABLE.find((p) => p.id === 'honeybee')!;
    expect(Object.keys(loadoutFor(sp, 1))).toEqual([]);
    expect(Object.keys(loadoutFor(sp, 3))).toEqual(['special1']);
    expect(Object.keys(loadoutFor(sp, 5))).toEqual(['special1', 'defense']);
    expect(Object.keys(loadoutFor(sp, 10))).toEqual(['special1', 'defense', 'special2']);
    const b = arena('honeybee', 10);
    tap(b, 's1');
    expect(b.player.action?.ability?.id).toBe('rapid-sting');
    expect(b.cooldownFrac('special1')).toBeGreaterThan(0.9);
    run(b, 2);
    tap(b, 's1');
    expect(b.player.action?.ability?.id).not.toBe('rapid-sting');
    run(b, ABILITY_BY_ID.get('rapid-sting')!.cooldown);
    expect(b.cooldownFrac('special1')).toBe(0);
    tap(b, 's1');
    expect(b.player.action?.ability?.id).toBe('rapid-sting');
  });

  it('runs every ability of every playable insect without errors, each doing something', () => {
    for (const sp of PLAYABLE) {
      for (const slot of ['s1', 'def', 's2'] as const) {
        const b = arena(sp.id, 20);
        closeUp(b, 0.8);
        const e = foeOf(b);
        const before = { foeHp: e.hp, hp: b.player.hp, shield: b.player.shield, fighters: b.fighters.length, clouds: 0, traps: 0, shots: 0 };
        b.player.hp = Math.round(b.player.maxHp * 0.5); // so heals show
        const hpStart = b.player.hp;
        tap(b, slot);
        const ab = b.player.action?.ability;
        expect(ab, `${sp.id} ${slot}`).toBeTruthy();
        let sawCloud = false;
        let sawTrap = false;
        let sawShot = false;
        let sawCounter = false;
        let sawHide = b.player.hideT > 0;
        for (let i = 0; i < 60 * 3; i++) {
          b.step(NO_INPUT);
          sawCloud ||= b.clouds.length > 0;
          sawTrap ||= b.traps.length > 0;
          sawShot ||= b.projectiles.length > 0;
          sawCounter ||= b.player.action?.ability?.kind === 'counter';
          sawHide ||= b.player.hideT > 0;
          b.events.length = 0;
        }
        const did =
          sawHide ||
          e.hp < before.foeHp ||
          b.player.hp > hpStart ||
          b.player.shield > 0 ||
          b.player.buffs.length > 0 ||
          b.fighters.length > before.fighters ||
          sawCloud ||
          sawTrap ||
          sawShot ||
          sawCounter;
        expect(did, `${sp.id} ${ab?.id}`).toBe(true);
      }
    }
  });

  it('summons helpers that fight and go home when their time is up', () => {
    const b = arena('leafcutter-ant', 10);
    tap(b, 's1');
    run(b, 1);
    const helpers = b.fighters.filter((f) => f.isHelper && f.side === 0 && f.alive);
    expect(helpers.length).toBe(2);
    run(b, 15);
    expect(b.fighters.filter((f) => f.isHelper && f.side === 0 && f.alive)).toHaveLength(0);
    expect(b.stats.helpers).toBe(2);
  });

  it('shields soak damage, stuns stop a bug, and knockback pushes lighter bugs further', () => {
    const b = arena('honeybee', 10);
    tap(b, 'def');
    run(b, 0.5);
    expect(b.player.shield).toBeGreaterThan(0);
    const hp = b.player.hp;
    b.dealHit(foeOf(b), b.player, { power: 1, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: false, fx: 'jaw', flat: 50 });
    expect(b.player.hp).toBe(hp);

    const s = arena('damselfly', 10);
    s.dealHit(foeOf(s), s.player, { power: 0, knock: 6, stun: 1, dirX: 1, dirY: 0, melee: true, fx: 'jaw', flat: 1 });
    expect(s.player.stunT).toBeGreaterThan(0.5);
    const light = s.player.vx;
    const h = arena('hercules-beetle', 10);
    h.dealHit(foeOf(h), h.player, { power: 0, knock: 6, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'jaw', flat: 1 });
    expect(light).toBeGreaterThan(h.player.vx * 3);
  });

  it('counters an attack during a counter stance', () => {
    const b = arena('bombardier-beetle', 10);
    closeUp(b, 0.3);
    tap(b, 'def');
    run(b, 0.2);
    const e = foeOf(b);
    const foeHp = e.hp;
    const hp = b.player.hp;
    b.dealHit(e, b.player, { power: 3, knock: 3, stun: 0, dirX: -1, dirY: 0, melee: true, fx: 'jaw' });
    expect(b.player.hp).toBe(hp);
    expect(e.hp).toBeLessThan(foeHp);
  });

  it('champions telegraph big attacks and change phase as their health drops', () => {
    const b = new Battle({ arena: 'garden', player: { species: 'stag-beetle', level: 10 }, waves: [[{ species: 'great-stag', level: 8, opponent: 'great-stag' }]], easy: false, seed: 3 });
    run(b, 2.1);
    const boss = b.boss!;
    expect(boss.size).toBeGreaterThan(1.3);
    let telegraphed = false;
    for (let i = 0; i < 60 * 20 && !telegraphed; i++) {
      b.step(NO_INPUT);
      if (b.telegraphs.some((t) => t.danger && t.dur >= 0.5)) telegraphed = true;
      b.events.length = 0;
    }
    expect(telegraphed).toBe(true);
    const events: string[] = [];
    boss.hp = Math.round(boss.maxHp * 0.7);
    b.dealHit(b.player, boss, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'jaw', flat: Math.round(boss.maxHp * 0.1) });
    for (const ev of b.events) events.push(ev.type);
    expect(boss.phase).toBe(1);
    expect(events).toContain('phase');
    expect(boss.aiAbilities.map((a) => a.id)).toContain('boss-guard');
  });

  it('ends with a dizzy, retreating loser: nobody is ever removed for real', () => {
    const b = arena('rhinoceros-beetle', 20, {}, { species: 'garden-ant', opponent: 'garden-ant', level: 1 });
    const e = foeOf(b);
    b.dealHit(b.player, e, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: e.hp + 10 });
    expect(e.ko).toBe(true);
    expect(e.hp).toBe(0);
    expect(b.phase).toBe('fight');
    run(b, 0.1);
    expect(b.phase).toBe('end');
    expect(b.result?.win).toBe(true);
    expect(b.result?.defeated).toEqual(['garden-ant']);
    run(b, 5);
    expect(b.player.victoryT).toBeGreaterThan(1);
  });

  it('plays several rounds in a row with a little healing in between', () => {
    const b = new Battle({
      arena: 'hollow',
      player: { species: 'dung-beetle', level: 20 },
      waves: [[{ species: 'garden-ant', level: 1, opponent: 'garden-ant' }], [{ species: 'ladybird', level: 1, opponent: 'ladybird' }]],
      easy: false,
      seed: 2,
    });
    run(b, 2.1);
    b.player.hp = Math.round(b.player.maxHp * 0.4);
    const e = b.opponents[0];
    b.dealHit(b.player, e, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 9999 });
    run(b, 0.1);
    expect(b.phase).toBe('break');
    expect(b.player.hp / b.player.maxHp).toBeGreaterThan(0.7);
    run(b, 2);
    expect(b.wave).toBe(1);
    expect(b.opponents.some((o) => o.sp.id === 'ladybird' && o.alive)).toBe(true);
  });

  it('Easy Mode softens opponents and speeds up your recharges', () => {
    const normal = arena('honeybee', 10, {}, { species: 'garden-ant', opponent: 'garden-ant', level: 10 });
    const easy = arena('honeybee', 10, { easy: true }, { species: 'garden-ant', opponent: 'garden-ant', level: 10 });
    expect(easy.opponents[0].maxHp).toBeLessThan(normal.opponents[0].maxHp);
    const hit = (b: Battle) => {
      const hp = b.player.hp;
      b.dealHit(b.opponents[0], b.player, { power: 2, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'jaw' });
      return hp - b.player.hp;
    };
    expect(hit(easy)).toBeLessThan(hit(normal) * 0.75);
    tap(normal, 's1');
    tap(easy, 's1');
    run(normal, 2);
    run(easy, 2);
    expect(easy.cooldownFrac('special1')).toBeLessThan(normal.cooldownFrac('special1'));
  });

  it('never lets cosmetics change the fight', () => {
    const setup = (look: Record<string, string>): BattleSetup => ({
      arena: 'meadow',
      player: { species: 'stag-beetle', level: 12, look },
      waves: [[{ species: 'common-wasp', level: 12, opponent: 'common-wasp' }]],
      easy: false,
      seed: 99,
      autoplay: true,
    });
    const play = (b: Battle) => {
      run(b, 40);
      return [b.player.hp, b.opponents[0].hp, b.stats.damageDealt, b.player.x.toFixed(3)].join('|');
    };
    const plain = play(new Battle(setup({})));
    const fancy = play(new Battle(setup({ head: 'head-crown', back: 'back-cape', paint: 'paint-golden', trail: 'trail-rainbow', hits: 'hits-rainbow', victory: 'victory-flip' })));
    expect(fancy).toBe(plain);
  });

  it('grows stronger with every level up to 30', () => {
    for (const sp of PLAYABLE) {
      const s1 = insectStats(sp, 1);
      const s30 = insectStats(sp, MAX_LEVEL);
      expect(s30.hp).toBeGreaterThan(s1.hp * 3);
      expect(s30.atk).toBeGreaterThan(s1.atk * 3);
    }
    for (let l = 1; l < MAX_LEVEL - 1; l++) expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
    expect(xpToNext(MAX_LEVEL)).toBe(0);
  });
});
