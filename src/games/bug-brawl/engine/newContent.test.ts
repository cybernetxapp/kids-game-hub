import { SPECIES_BY_ID } from '../data/species';
import { applyBattle, defaultSave, newInsect, type BugSave } from '../progress/save';
import { Battle, NO_INPUT, type BattleSetup, type Input } from './battle';
import { DERBY_LENGTH, Derby, START_R } from './derby';
import { buddySetup, climbSetup, derbySetup, noBattle, versusBugs, versusSetup } from './modes';

/** The 2.0 moves (decoys, hiding, songs, tunnels, waves, sand pits) and the four ways to play. */

const fight = (species: string, extra: Partial<BattleSetup> = {}, opponent = 'training-dummy') => {
  const b = new Battle({ arena: 'garden', player: { species, level: 20 }, waves: [[{ species: opponent === 'training-dummy' ? 'garden-ant' : opponent, level: 20, opponent }]], easy: false, seed: 5, ...extra });
  run(b, 60 * 3);
  expect(b.phase).toBe('fight');
  return b;
};
const run = (b: Battle, steps: number, inp: Partial<Input> = {}, inp2?: Partial<Input>) => {
  for (let i = 0; i < steps; i++) b.step({ ...NO_INPUT, ...inp }, inp2 && { ...NO_INPUT, ...inp2 });
};
const saveWith = (...ids: string[]): BugSave => {
  const s = defaultSave();
  for (const id of ids) s.insects[id] = newInsect(10);
  return s;
};
/** Which button a move sits on. */
const slotOf = (species: string, move: string): 's1' | 's2' | 'def' => {
  const p = SPECIES_BY_ID.get(species)!.playable!;
  return p.special1 === move ? 's1' : p.special2 === move ? 's2' : 'def';
};

describe('new moves', () => {
  it('the swallowtail leaves a decoy that opponents go for', () => {
    const b = fight('swallowtail');
    run(b, 1, { [slotOf('swallowtail', 'wing-decoy')]: true });
    run(b, 40);
    const decoy = b.fighters.find((f) => f.decoy);
    expect(decoy).toBeTruthy();
    const hp = b.player.hp;
    b.dealHit(b.opponents[0], decoy!, { power: 1, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn' });
    expect(b.player.hp).toBe(hp);
  });

  it('the stick insect vanishes while it stands still', () => {
    const b = fight('stick-insect');
    run(b, 1, { [slotOf('stick-insect', 'vanish')]: true });
    run(b, 50);
    expect(b.player.hidden).toBe(true);
    run(b, 12, { mx: 1 });
    expect(b.player.hidden).toBe(false);
  });

  it("the cicada's song gets stronger the longer you hold it", () => {
    const sing = (hold: number) => {
      const b = fight('cicada');
      b.player.x = b.opponents[0].x - 1.4;
      b.player.y = b.opponents[0].y;
      const key = slotOf('cicada', 'summer-song');
      const h = { s1: 'hold1', s2: 'hold2', def: 'holdDef' }[key];
      const before = b.opponents[0].hp;
      run(b, 1, { [key]: true, [h]: true });
      run(b, hold, { [h]: true });
      run(b, 60, { [h]: false });
      return before - b.opponents[0].hp;
    };
    const short = sing(12);
    expect(short).toBeGreaterThan(0);
    expect(sing(90)).toBeGreaterThan(short * 1.5);
  });

  it('the mole cricket cannot be hit while it is underground', () => {
    const b = fight('mole-cricket');
    run(b, 1, { [slotOf('mole-cricket', 'burrow-bop')]: true });
    let under = false;
    for (let i = 0; i < 120; i++) {
      run(b, 1);
      if (!b.player.under) continue;
      under = true;
      expect(b.dealHit(b.opponents[0], b.player, { power: 3, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn' })).toBe(false);
    }
    expect(under).toBe(true);
    expect(b.player.under).toBe(false);
  });

  it('each new champion uses its own special move in a real battle', () => {
    const seen = (opponent: string, check: (b: Battle) => boolean) => {
      const b = fight('dung-beetle', { player: { species: 'dung-beetle', level: 40 } }, opponent);
      for (let i = 0; i < 60 * 60; i++) {
        b.player.hp = b.player.maxHp;
        run(b, 1);
        if (check(b)) return true;
      }
      return false;
    };
    expect(seen('water-bug', (b) => b.projectiles.some((p) => p.wide))).toBe(true);
    expect(seen('antlion', (b) => b.clouds.some((c) => c.pull))).toBe(true);
    expect(seen('atlas-moth', (b) => b.opponents[0]?.action?.ability?.id === 'snake-surprise')).toBe(true);
  });
});

describe('Bug Buddies', () => {
  it('swaps on request, and a buddy takes over when one is knocked out', () => {
    const b = fight('stag-beetle', { buddy: { species: 'honeybee', level: 20 } });
    run(b, 1, { swap: true });
    expect(b.player.sp.id).toBe('honeybee');
    expect(b.bench?.sp.id).toBe('stag-beetle');
    run(b, 60);
    b.dealHit(b.opponents[0], b.player, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
    run(b, 60 * 4);
    expect(b.phase).toBe('fight');
    expect(b.player.sp.id).toBe('stag-beetle');
    b.dealHit(b.opponents[0], b.player, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
    run(b, 60 * 4);
    expect(b.result?.win).toBe(false);
  });

  it('gives both bugs the same XP and counts the win', () => {
    const s = saveWith('honeybee', 'stag-beetle');
    s.insects['dung-beetle'].level = 10;
    const setup = buddySetup(s, 'honeybee', 3);
    expect(setup.waves).toHaveLength(3);
    const foes = setup.waves.flat().map((f) => ({ opp: f.opponent!, level: f.level }));
    const r = applyBattle(s, { id: 'b', insect: 'dung-beetle', battle: null, foes, waves: 3, summary: { ...noBattle(true), defeated: foes.map((f) => f.opp) }, mode: { kind: 'buddies', buddy: 'honeybee' } })!;
    // (the first win also earns an award, whose bonus XP goes to the child's own bug)
    const award = r.reward.xpParts.filter((p) => p.label.startsWith('Award')).reduce((a, p) => a + p.amount, 0);
    expect(r.save.insects.honeybee.xp).toBe(r.save.insects['dung-beetle'].xp - award);
    expect(r.save.insects.honeybee.xp).toBeGreaterThan(r.save.insects['stag-beetle'].xp);
    expect(r.save.stats.buddyWins).toBe(1);
  });
});

describe('Two players', () => {
  it('gives each child their own bug, evened out', () => {
    const s = defaultSave();
    expect(versusBugs(s).length).toBeGreaterThanOrEqual(4);
    const b = new Battle(versusSetup(s, 'dung-beetle', 'damselfly', 'garden', 1));
    expect(b.rival?.sp.id).toBe('damselfly');
    expect(b.rival!.level).toBe(b.player.level);
    run(b, 60 * 3);
    const [x1, x2] = [b.player.x, b.rival!.x];
    run(b, 30, { mx: 1 }, { mx: 0 });
    expect(b.player.x).toBeGreaterThan(x1 + 0.5);
    expect(b.rival!.x).toBeCloseTo(x2, 1);
    run(b, 30, {}, { mx: -1 });
    expect(b.rival!.x).toBeLessThan(x2 - 0.5);
  });

  it('ends with a winner, and nobody gets a loss', () => {
    const s = defaultSave();
    const b = new Battle(versusSetup(s, 'dung-beetle', 'honeybee', 'garden', 1));
    run(b, 60 * 3, {}, {});
    b.dealHit(b.rival, b.player, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'sting', flat: 1e6 });
    run(b, 60 * 4, {}, {});
    expect(b.result?.win).toBe(false);
    const r = applyBattle(s, { id: 'v', insect: 'dung-beetle', battle: null, foes: [], waves: 1, summary: noBattle(true), mode: { kind: 'versus', rival: 'honeybee' } })!;
    expect(r.save.stats).toMatchObject({ versus: 1, wins: 0, losses: 0 });
    expect(r.reward.tokens).toBeGreaterThan(0);
  });
});

describe('Beanstalk Climb', () => {
  it('goes on up, one leaf after another, and changes the sky', () => {
    const b = new Battle(climbSetup(saveWith(), 9));
    const sky = b.arena.sky[0];
    run(b, 60 * 3);
    for (let leaf = 1; leaf <= 9; leaf++) {
      expect(b.wave + 1).toBe(leaf);
      for (const f of [...b.opponents]) b.dealHit(b.player, f, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
      b.player.hp = b.player.maxHp;
      for (let i = 0; i < 60 * 8 && b.wave + 1 === leaf; i++) run(b, 1);
    }
    expect(b.wave + 1).toBe(10);
    expect(b.arena.sky[0]).not.toBe(sky);
    expect(b.phase).not.toBe('end');
  });

  it("keeps each child's best height and never lowers it", () => {
    const climb = (s: BugSave, leaf: number) => applyBattle(s, { id: `c${leaf}`, insect: 'dung-beetle', battle: null, foes: [], waves: 1, summary: noBattle(false), mode: { kind: 'climb', leaf } })!;
    const one = climb(defaultSave(), 6);
    expect(one.save.climbBest).toBe(6);
    expect(one.reward.newBest).toBe(false);
    const two = climb(one.save, 4);
    expect(two.save.climbBest).toBe(6);
    const three = climb(two.save, 9);
    expect(three.save.climbBest).toBe(9);
    expect(three.reward.newBest).toBe(true);
    expect(three.save.stats.losses).toBe(0);
    // the same result can't be counted twice
    expect(applyBattle(three.save, { id: 'c9', insect: 'dung-beetle', battle: null, foes: [], waves: 1, summary: noBattle(false), mode: { kind: 'climb', leaf: 9 } })).toBeNull();
  });
});

describe('Dung Ball Derby', () => {
  const race = (seed: number, autoplay = true) => {
    const d = new Derby({ ...derbySetup(defaultSave(), 'garden', seed), autoplay });
    for (let i = 0; i < 60 * 120 && d.phase !== 'end'; i++) d.step({ mx: 0, my: 0, push: false });
    return d;
  };

  it('always finishes, with everybody placed and balls that grew', () => {
    for (let seed = 1; seed < 12; seed++) {
      const d = race(seed);
      expect(d.phase).toBe('end');
      expect(d.racers.map((r) => r.order).sort()).toEqual([1, 2, 3, 4]);
      expect(d.player.r).toBeGreaterThan(START_R);
      const scores = d.results().map((r) => r.score);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    }
  });

  it('finishes even when the player never steers', () => {
    const d = race(4, false);
    expect(d.phase).toBe('end');
    expect(d.player.x).toBeGreaterThanOrEqual(DERBY_LENGTH);
  });

  it('a bigger ball rolls slower', () => {
    const far = (r: number) => {
      const d = new Derby(derbySetup(defaultSave(), 'garden', 1));
      d.items.length = 0;
      d.player.r = r;
      for (let i = 0; i < 60 * 8; i++) d.step({ mx: 0, my: 0, push: false });
      return d.player.x;
    };
    expect(far(1.2)).toBeLessThan(far(0.4));
  });

  it('pays out, and keeps the best score for each track', () => {
    const r = applyBattle(defaultSave(), { id: 'd', insect: 'dung-beetle', battle: null, foes: [], waves: 1, summary: noBattle(true), mode: { kind: 'derby', track: 'garden', place: 1, score: 98 } })!;
    expect(r.save.derbyBest.garden).toBe(98);
    expect(r.save.stats).toMatchObject({ derbies: 1, derbyWins: 1, wins: 0 });
    expect(r.reward.stars).toBe(3);
  });
});
