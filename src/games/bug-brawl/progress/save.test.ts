import { createMockSdk } from '@game-sdk';
import { BATTLE_BY_ID, battlesInTier } from '../data/campaign';
import { ACHIEVEMENTS } from '../data/achievements';
import { COSMETICS } from '../data/cosmetics';
import { PLAYABLE } from '../data/species';
import type { BattleResultSummary } from '../engine/battle';
import { xpToNext } from '../engine/rules';
import {
  applyBattle,
  battleOpen,
  buy,
  chooseSkill,
  currentTier,
  defaultSave,
  equip,
  loadSave,
  nextBattle,
  normalizeSave,
  resetSkills,
  skillWaiting,
  unlockMet,
  unlockProgress,
  writeSave,
  type BugSave,
} from './save';

const summary = (win: boolean, o: Partial<BattleResultSummary> = {}): BattleResultSummary => ({
  win,
  hpLeft: win ? 0.8 : 0,
  stats: { damageDealt: 500, damageTaken: 200, maxHit: 60, finishers: 2, dodges: 3, helpers: 0, healed: 0, abilities: 1, time: 50 },
  met: ['garden-ant'],
  defeated: win ? ['garden-ant'] : [],
  waves: 1,
  ...o,
});

let seq = 0;
function fight(s: BugSave, battleId: string, win: boolean, o: Partial<BattleResultSummary> = {}) {
  const def = BATTLE_BY_ID.get(battleId)!;
  const opp = def.waves.flat();
  const met = [...new Set(opp.map((f) => f.opp))];
  const r = applyBattle(s, { id: `t${++seq}`, insect: s.selected, battle: battleId, foes: opp, waves: def.waves.length, summary: summary(win, { met: met.map((m) => (m === 'great-stag' ? 'great-stag' : m)), defeated: win ? met : [], ...o }) });
  expect(r).not.toBeNull();
  return r!;
}

describe('Bug Brawl progress', () => {
  it('starts every child with one beginner bug and nothing else', () => {
    const s = defaultSave();
    expect(Object.keys(s.insects)).toEqual(['dung-beetle']);
    expect(s.selected).toBe('dung-beetle');
    expect(s.tokens).toBe(0);
    expect(currentTier(s)).toBe(1);
    expect(nextBattle(s)?.id).toBe('t1-1');
  });

  it('reads broken or old saves safely', () => {
    expect(normalizeSave(null)).toEqual(defaultSave());
    const s = normalizeSave({ tokens: -5, insects: { 'dung-beetle': { level: 99, xp: 'x' }, 'not-a-bug': { level: 3 } }, selected: 'not-a-bug', owned: ['head-party', 'nope'], cleared: { 't1-1': 9, nope: 1 } });
    expect(s.tokens).toBe(0);
    expect(s.insects['dung-beetle'].level).toBe(40);
    expect(s.insects['not-a-bug']).toBeUndefined();
    expect(s.selected).toBe('dung-beetle');
    expect(s.owned).toEqual(['head-party']);
    expect(s.cleared).toEqual({ 't1-1': 3 });
  });

  it('rewards a win with XP, tokens and stars exactly once', () => {
    const s = defaultSave();
    const r = fight(s, 't1-1', true);
    expect(r.reward.win).toBe(true);
    expect(r.reward.xp).toBeGreaterThan(0);
    expect(r.reward.tokens).toBeGreaterThan(0);
    expect(r.reward.stars).toBe(3);
    expect(r.save.cleared['t1-1']).toBe(3);
    expect(r.save.tokens).toBe(r.reward.tokens);
    expect(r.save.lifetimeTokens).toBe(r.reward.tokens);
    expect(r.save.achievements).toContain('first-win');
    // the same battle result can never be applied twice
    expect(applyBattle(r.save, { id: r.save.lastBattle, insect: 'dung-beetle', battle: 't1-1', foes: [{ opp: 'garden-ant', level: 1 }], waves: 1, summary: summary(true) })).toBeNull();
    // and the next battle opens
    expect(battleOpen(r.save, BATTLE_BY_ID.get('t1-2')!)).toBe(true);
  });

  it('never takes anything away after a loss, and still gives some XP', () => {
    let s = fight(defaultSave(), 't1-1', true).save;
    const before = { tokens: s.tokens, level: s.insects['dung-beetle'].level, insects: Object.keys(s.insects).length, owned: s.owned.length };
    const r = fight(s, 't1-2', false);
    s = r.save;
    expect(r.reward.win).toBe(false);
    expect(r.reward.xp).toBeGreaterThan(0);
    expect(s.tokens).toBeGreaterThanOrEqual(before.tokens);
    expect(s.insects['dung-beetle'].level).toBeGreaterThanOrEqual(before.level);
    expect(Object.keys(s.insects).length).toBe(before.insects);
    expect(s.owned.length).toBe(before.owned);
    expect(s.cleared['t1-2']).toBeUndefined();
    expect(s.stats.losses).toBe(1);
  });

  it('levels up with generous XP and unlocks abilities at the right levels', () => {
    let s = defaultSave();
    const r1 = fight(s, 't1-1', true);
    expect(r1.reward.levelUps.length).toBeGreaterThanOrEqual(1);
    s = r1.save;
    // a few more wins reach level 3, which teaches the first special
    for (const id of ['t1-2', 't1-3', 't1-4']) s = fight(s, id, true).save;
    const ins = s.insects['dung-beetle'];
    expect(ins.level).toBeGreaterThanOrEqual(3);
    expect(ins.xp).toBeLessThan(xpToNext(ins.level));
  });

  it('unlocks new insects through wins, tiers and champions', () => {
    let s = defaultSave();
    const ids = battlesInTier(1).map((b) => b.id);
    const found: string[] = [];
    for (const id of ids) {
      const r = fight(s, id, true);
      found.push(...r.reward.newInsects);
      s = r.save;
    }
    // 5 wins → grasshopper; reaching tier 2 → honeybee
    expect(found).toContain('meadow-grasshopper');
    expect(found).toContain('honeybee');
    expect(currentTier(s)).toBe(2);
    // new bugs join close to your strongest bug's level so they're ready to fight
    expect(s.insects['honeybee'].level).toBeGreaterThanOrEqual(s.insects['dung-beetle'].level - 2);
    for (const id of battlesInTier(2).map((b) => b.id)) s = fight(s, id, true).save;
    expect(s.bosses).toContain('great-stag');
    expect(s.insects['stag-beetle']).toBeTruthy();
    expect(s.owned).toContain('paint-ruby');
    expect(s.achievements).toContain('first-champion');
  });

  it('only sells shop cosmetics, charges the exact price and never twice', () => {
    const s: BugSave = { ...defaultSave(), tokens: 100, lifetimeTokens: 100 };
    expect(buy(s, 'head-party')).toMatchObject({ ok: true });
    const r = buy(s, 'head-party');
    if (!r.ok) throw new Error('should buy');
    expect(r.save.tokens).toBe(60);
    expect(r.save.lifetimeTokens).toBe(100);
    expect(buy(r.save, 'head-party')).toEqual({ ok: false, reason: 'owned' });
    expect(buy(r.save, 'head-wizard')).toEqual({ ok: false, reason: 'poor' });
    expect(buy(r.save, 'head-royal')).toEqual({ ok: false, reason: 'locked' });
    expect(buy(r.save, 'nope')).toEqual({ ok: false, reason: 'unknown' });
    // every shop price is something you can earn by playing
    for (const c of COSMETICS) if (c.unlock.type === 'shop') expect(c.unlock.price).toBeLessThanOrEqual(250);
  });

  it('equips only owned cosmetics that fit the insect', () => {
    let s: BugSave = { ...defaultSave(), owned: ['head-party', 'wings-rainbow', 'back-cape'] };
    s = equip(s, 'dung-beetle', 'head', 'head-party');
    expect(s.insects['dung-beetle'].look.head).toBe('head-party');
    // beetles have no visible wings to colour
    expect(equip(s, 'dung-beetle', 'wings', 'wings-rainbow')).toBe(s);
    // not owned
    expect(equip(s, 'dung-beetle', 'head', 'head-crown')).toBe(s);
    // wrong slot
    expect(equip(s, 'dung-beetle', 'neck', 'head-party')).toBe(s);
    s = equip(s, 'dung-beetle', 'head', null);
    expect(s.insects['dung-beetle'].look.head).toBeUndefined();
  });

  it('lets skills be chosen when reached and reset for free', () => {
    let s = defaultSave();
    expect(chooseSkill(s, 'dung-beetle', 8, 0)).toBe(s); // too low
    s = { ...s, insects: { ...s.insects, 'dung-beetle': { ...s.insects['dung-beetle'], level: 16 } } };
    s = chooseSkill(s, 'dung-beetle', 8, 1);
    s = chooseSkill(s, 'dung-beetle', 15, 0);
    expect(s.insects['dung-beetle'].tree).toEqual({ 8: 1, 15: 0 });
    const tokens = s.tokens;
    s = resetSkills(s, 'dung-beetle');
    expect(s.insects['dung-beetle'].tree).toEqual({});
    expect(s.tokens).toBe(tokens);
  });

  it('keeps each child’s bugs completely separate', () => {
    const robin = createMockSdk({ gameId: 'bug-brawl', player: { id: 'robin', nickname: 'Robin' } });
    const sam = createMockSdk({ gameId: 'bug-brawl', player: { id: 'sam', nickname: 'Sam' } });
    const won = fight(loadSave(robin.sdk), 't1-1', true).save;
    writeSave(robin.sdk, { ...won, tokens: 500 });
    expect(loadSave(robin.sdk).tokens).toBe(500);
    expect(loadSave(robin.sdk).cleared['t1-1']).toBeTruthy();
    expect(loadSave(sam.sdk)).toEqual(defaultSave());
  });

  it('progress survives closing and reopening the game', () => {
    const mock = createMockSdk({ gameId: 'bug-brawl' });
    const s = fight(loadSave(mock.sdk), 't1-1', true).save;
    writeSave(mock.sdk, s);
    const again = loadSave(mock.sdk);
    expect(again).toEqual(normalizeSave(JSON.parse(JSON.stringify(s))));
    expect(again.insects['dung-beetle'].level).toBe(s.insects['dung-beetle'].level);
  });

  it('never shows an unlock as finished while it is still locked', () => {
    // the child's own bugs can be in the Bug Book too, but only opponents count
    const s: BugSave = { ...defaultSave(), seen: PLAYABLE.map((p) => p.id) };
    const n = s.seen.length;
    const [have] = unlockProgress(s, { type: 'discover', n });
    expect(have).toBeLessThan(n);
    expect(unlockMet(s, { type: 'discover', n })).toBe(false);
    expect(unlockMet(s, { type: 'discover', n: have })).toBe(true);
  });

  it('tells the shop about awards and bugs earned by buying, and pays them in full', () => {
    const owned = COSMETICS.filter((c) => c.unlock.type === 'shop' && c.id !== 'head-party').slice(0, 9).map((c) => c.id);
    const s: BugSave = { ...defaultSave(), tokens: 100, lifetimeTokens: 100, owned };
    const r = buy(s, 'head-party');
    if (!r.ok) throw new Error('should buy');
    expect(r.awards).toEqual(['dresser']);
    expect(r.insects).toEqual([]);
    expect(r.save.tokens).toBe(100 - 40 + 50);
    expect(r.save.lifetimeTokens).toBe(150);
    const rule = PLAYABLE.find((p) => p.id === 'mason-bee')!.playable!.unlock as { n: number };
    const others = ACHIEVEMENTS.filter((a) => a.id !== 'dresser').slice(0, rule.n - 1).map((a) => a.id);
    const m = buy({ ...s, achievements: others }, 'head-party');
    if (!m.ok) throw new Error('should buy');
    expect(m.insects).toEqual(['mason-bee']);
    expect(m.save.fresh).toContain('mason-bee');
  });

  it('knows when a skill is waiting to be chosen', () => {
    const s = defaultSave();
    expect(skillWaiting(s, 'dung-beetle')).toBe(false);
    s.insects['dung-beetle'].level = 8;
    expect(skillWaiting(s, 'dung-beetle')).toBe(true);
    expect(skillWaiting(chooseSkill(s, 'dung-beetle', 8, 1), 'dung-beetle')).toBe(false);
  });
});
