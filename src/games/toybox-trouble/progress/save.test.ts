import { ACHIEVEMENTS } from '../data/achievements';
import { CHARACTERS, STARTERS } from '../data/characters';
import { SHOP } from '../data/shop';
import { FIND_TOYS, TOYS } from '../data/toys';
import { EVENT_KINDS } from '../engine/events';
import { createMatch, type MatchState } from '../engine/match';
import { seeded } from '../engine/rng';
import {
  abandonMatch,
  achievementProgress,
  buy,
  checkAchievements,
  collectToys,
  defaultSave,
  equip,
  finishMatch,
  migrate,
  normalizeSave,
  owns,
  pickNewToy,
  PLAY_STARS,
  SAVE_VERSION,
  seen,
  WIN_STARS,
  type ToySave,
} from './save';

function wonMatch(opts: { homeWins: boolean; bonus?: number; mode?: 'ai' | 'local'; difficulty?: 'easy' | 'normal' | 'hard'; players?: number; id?: string } = { homeWins: true }): MatchState {
  const n = opts.players ?? 2;
  const mode = opts.mode ?? 'ai';
  const m = createMatch({
    mode,
    difficulty: opts.difficulty ?? 'normal',
    id: opts.id ?? 'match-1',
    players: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, character: CHARACTERS[i].id, kind: i === 0 || mode === 'local' ? ('human' as const) : ('ai' as const), home: i === 0 })),
    rand: seeded(1),
  });
  m.winner = opts.homeWins ? 0 : 1;
  m.players[m.winner].pos = 100;
  m.players[0].stars = opts.bonus ?? 0;
  m.players[0].stats.rolls = 20;
  return m;
}

describe('save data', () => {
  it('starts with three starter characters, classic dice, confetti and no stars', () => {
    const s = defaultSave();
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.stars).toBe(0);
    expect(s.characters).toEqual(['teddy', 'bolt', 'dino']);
    expect(STARTERS).toHaveLength(3);
    expect(s.equipped).toEqual({ character: 'teddy', dice: 'dice-classic', hat: null, effect: 'fx-confetti' });
    expect(s.match).toBeNull();
  });

  it('survives missing, corrupt and hostile data', () => {
    for (const bad of [null, undefined, 42, 'x', [], { stars: -50, characters: 'teddy', toys: [1, 'nope', 'red-racer'], stats: { wins: 'lots' } }]) {
      const s = normalizeSave(bad);
      expect(s.stars).toBeGreaterThanOrEqual(0);
      expect(s.characters).toEqual(expect.arrayContaining(STARTERS));
      expect(Number.isFinite(s.stats.wins)).toBe(true);
    }
    expect(normalizeSave({ toys: [1, 'nope', 'red-racer', 'red-racer'] }).toys).toEqual(['red-racer']);
    expect(normalizeSave({ stars: -50 }).stars).toBe(0);
    expect(normalizeSave({ stars: 1e99 }).stars).toBeLessThanOrEqual(1e9);
  });

  it('round-trips through JSON (as the hub stores it)', () => {
    let s = defaultSave();
    s = { ...s, stars: 40, toys: ['red-racer'], achievements: ['first-game'], settings: { music: 0.2, sfx: 0.5, muted: true, motion: 'calm' } };
    expect(normalizeSave(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('drops equipped items that are not owned', () => {
    const s = normalizeSave({ equipped: { character: 'zippy', dice: 'dice-gold', hat: 'hat-crown', effect: 'fx-fireworks' } });
    expect(s.equipped).toEqual({ character: 'teddy', dice: 'dice-classic', hat: null, effect: 'fx-confetti' });
  });

  it('keeps a valid paused match and drops a broken one', () => {
    const m = createMatch({ mode: 'local', players: [{ name: 'A', character: 'teddy', kind: 'human', home: true }, { name: 'B', character: 'bolt', kind: 'human' }], rand: seeded(1) });
    m.players[0].pos = 37;
    expect(normalizeSave(JSON.parse(JSON.stringify({ match: m }))).match?.players[0].pos).toBe(37);
    expect(normalizeSave({ match: { ...m, players: [] } }).match).toBeNull();
    expect(normalizeSave({ match: { ...m, players: m.players.map((p) => ({ ...p, character: 'ghost' })) } }).match).toBeNull();
  });

  it('migrates by version: unversioned and future saves load safely', () => {
    expect(migrate({}).version).toBe(SAVE_VERSION);
    expect(normalizeSave({ stars: 5 }).version).toBe(SAVE_VERSION);
    expect(normalizeSave({ version: 99, stars: 7, mystery: true }).stars).toBe(7);
  });
});

describe('match rewards', () => {
  it('pays 2 for playing and 10 for winning, plus bonus stars found', () => {
    const { save, reward } = finishMatch(defaultSave(), wonMatch({ homeWins: true, bonus: 8 }));
    expect(reward).toMatchObject({ won: true, play: PLAY_STARS, win: WIN_STARS, bonus: 8 });
    const awardStars = reward!.awards.reduce((t, a) => t + a.stars, 0);
    expect(reward!.total).toBe(2 + 10 + 8 + awardStars);
    expect(save.stars).toBe(reward!.total);
    expect(save.stats.matches).toBe(1);
    expect(save.stats.wins).toBe(1);
    expect(save.stats.aiWins.normal).toBe(1);
    expect(save.stats.fastestWin).toBe(20);
  });

  it('pays only the 2 participation stars for a loss', () => {
    const { save, reward } = finishMatch(defaultSave(), wonMatch({ homeWins: false }));
    expect(reward).toMatchObject({ won: false, win: 0 });
    expect(save.stats.wins).toBe(0);
    expect(save.stars).toBe(reward!.total);
    expect(reward!.awards.map((a) => a.id)).toEqual(['first-game']);
  });

  it('never pays the same match twice', () => {
    const m = wonMatch({ homeWins: true });
    const first = finishMatch(defaultSave(), m);
    const second = finishMatch(first.save, m);
    expect(second.reward).toBeNull();
    expect(second.save.stars).toBe(first.save.stars);
    expect(second.save.stats.matches).toBe(1);
  });

  it('pays nothing for a match that is not finished, or abandoned', () => {
    const m = wonMatch({ homeWins: true });
    m.winner = null;
    expect(finishMatch(defaultSave(), m).reward).toBeNull();
    const s = { ...defaultSave(), match: m, stars: 3 };
    const left = abandonMatch(s);
    expect(left.match).toBeNull();
    expect(left.stars).toBe(3);
  });

  it('clears the saved match when it is paid out', () => {
    const m = wonMatch({ homeWins: true });
    const s = { ...defaultSave(), match: { ...m, winner: null } as MatchState };
    expect(finishMatch(s, m).save.match).toBeNull();
  });

  it('counts treasures, ramps, sixes and surprises toward awards', () => {
    const m = wonMatch({ homeWins: false });
    const p = m.players[0];
    p.opened = [11, 50, 72];
    p.stats = { ...p.stats, ramps: 3, sixes: 2, blocked: 1, events: 4 };
    p.seen = ['treasure', 'golden'];
    const { save } = finishMatch(defaultSave(), m);
    expect(save.stats.treasures).toBe(2); // the Golden Ticket isn't a chest
    expect(save.stats.bestRamps).toBe(3);
    expect(save.eventsSeen).toEqual(['treasure', 'golden']);
    expect(save.achievements).toEqual(expect.arrayContaining(['first-game', 'lucky-roller', 'ladder-legend', 'bubble-saver']));
  });

  it('records 4-player and pass-and-play matches and Hard wins', () => {
    const { save } = finishMatch(defaultSave(), wonMatch({ homeWins: true, mode: 'ai', difficulty: 'hard', players: 4 }));
    expect(save.stats.fourPlayer).toBe(1);
    expect(save.achievements).toEqual(expect.arrayContaining(['hard-hero', 'full-house']));
    expect(save.owned).toContain('fx-fireworks');
    const local = finishMatch(defaultSave(), wonMatch({ homeWins: true, mode: 'local' })).save;
    expect(local.stats.localMatches).toBe(1);
    expect(local.stats.aiWins).toEqual({ easy: 0, normal: 0, hard: 0 });
  });
});

describe('achievements', () => {
  it('each award pays 5 stars once and only once', () => {
    let s: ToySave = { ...defaultSave(), stats: { ...defaultSave().stats, matches: 1 } };
    const a = checkAchievements(s);
    expect(a.awarded.map((x) => x.id)).toEqual(['first-game']);
    expect(a.save.stars).toBe(5);
    s = a.save;
    const again = checkAchievements(s);
    expect(again.awarded).toEqual([]);
    expect(again.save.stars).toBe(5);
  });

  it('award unlocks are granted directly (characters, dice, hats)', () => {
    const s: ToySave = { ...defaultSave(), stats: { ...defaultSave().stats, wins: 10, matches: 10, treasures: 5 } };
    const { save, awarded } = checkAchievements(s);
    expect(awarded.map((a) => a.id)).toEqual(expect.arrayContaining(['toybox-champion', 'big-winner', 'treasure-hunter', 'first-victory']));
    expect(save.characters).toEqual(expect.arrayContaining(['soldier', 'duck']));
    expect(save.owned).toEqual(expect.arrayContaining(['hat-crown', 'dice-gold']));
    expect(save.fresh).toEqual(expect.arrayContaining(['soldier', 'duck']));
  });

  it('chains: unlocking characters can complete Champion Collector', () => {
    const s: ToySave = { ...defaultSave(), characters: [...STARTERS, 'bubbles', 'rocky'], stats: { ...defaultSave().stats, wins: 5, matches: 5 } };
    const { save, awarded } = checkAchievements(s);
    expect(save.characters).toContain('soldier');
    expect(awarded.map((a) => a.id)).toContain('champion-collector');
    expect(save.owned).toContain('dice-rainbow');
  });

  it('Event Explorer needs all 11 kinds of surprise and unlocks Zippy', () => {
    const almost = { ...defaultSave(), eventsSeen: EVENT_KINDS.slice(0, 10) };
    expect(achievementProgress(almost, 'event-explorer')).toEqual({ value: 10, goal: 11 });
    expect(checkAchievements(almost).save.characters).not.toContain('zippy');
    expect(checkAchievements({ ...almost, eventsSeen: [...EVENT_KINDS] }).save.characters).toContain('zippy');
  });

  it('Toy Collector unlocks Starlight at 12 toys', () => {
    const s = collectToys(defaultSave(), FIND_TOYS.slice(0, 12));
    expect(checkAchievements(s).save.characters).toContain('starlight');
  });

  it('every award has a name, description, icon and reachable goal', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(9);
    for (const a of ACHIEVEMENTS) {
      expect(a.name && a.description && a.icon).toBeTruthy();
      expect(a.goal).toBeGreaterThan(0);
      expect(achievementProgress(defaultSave(), a.id).goal).toBe(a.goal);
    }
  });
});

describe('Toy Shop', () => {
  const rich = (stars = 500): ToySave => ({ ...defaultSave(), stars });

  it('buys an item, takes the stars and records the purchase', () => {
    const r = buy(rich(100), 'bubbles', 1234);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.save.stars).toBe(70);
    expect(r.save.characters).toContain('bubbles');
    expect(r.save.purchases).toEqual([{ item: 'bubbles', price: 30, at: 1234 }]);
  });

  it('refuses duplicates, unknown items, award-only items and too few stars', () => {
    const once = buy(rich(100), 'dice-candy');
    expect(once.ok).toBe(true);
    if (!once.ok) return;
    expect(buy(once.save, 'dice-candy')).toEqual({ ok: false, reason: 'owned' });
    expect(buy(rich(), 'teddy')).toEqual({ ok: false, reason: 'unknown' }); // starters aren't sold
    expect(buy(rich(), 'nope')).toEqual({ ok: false, reason: 'unknown' });
    expect(buy(rich(), 'duck')).toEqual({ ok: false, reason: 'not-for-sale' });
    expect(buy(rich(), 'hat-crown')).toEqual({ ok: false, reason: 'not-for-sale' });
    expect(buy(rich(10), 'zoom')).toEqual({ ok: false, reason: 'too-few-stars' });
  });

  it('never goes below zero stars, buying everything it can', () => {
    let s = rich(260);
    for (const item of SHOP) {
      const r = buy(s, item.id);
      if (r.ok) s = r.save;
      expect(s.stars).toBeGreaterThanOrEqual(0);
    }
    expect(s.purchases.reduce((t, p) => t + p.price, 0)).toBeLessThanOrEqual(260 + s.achievements.length * 5);
  });

  it('a purchase can complete an award (Champion Collector)', () => {
    let s = rich();
    for (const id of ['bubbles', 'rocky', 'chug']) {
      const r = buy(s, id);
      if (r.ok) s = r.save;
    }
    expect(s.achievements).toContain('champion-collector');
  });

  it('buys collectible toys into the collection', () => {
    const r = buy(rich(), 'gold-duck');
    expect(r.ok && r.save.toys).toContain('gold-duck');
  });

  it('lists prices for everything for sale and no real money anywhere', () => {
    for (const e of SHOP) {
      if (e.price !== null) expect(Number.isInteger(e.price) && e.price > 0).toBe(true);
      else expect(e.award).toBeTruthy();
    }
  });

  it('equips only owned items in the right slot', () => {
    const r = buy(rich(), 'hat-party');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(equip(r.save, 'hat-party', 'hat').equipped.hat).toBe('hat-party');
    expect(equip(r.save, 'hat-party', 'dice').equipped.dice).toBe('dice-classic');
    expect(equip(r.save, 'hat-bow', 'hat').equipped.hat).toBeNull();
    expect(equip(equip(r.save, 'hat-party', 'hat'), null, 'hat').equipped.hat).toBeNull();
    expect(equip(r.save, 'zippy', 'character').equipped.character).toBe('teddy');
    expect(equip(r.save, 'dino', 'character').equipped.character).toBe('dino');
  });
});

describe('collectibles', () => {
  it('adds toys once and marks them new until seen', () => {
    const s = collectToys(defaultSave(), ['red-racer', 'red-racer', 'not-a-toy']);
    expect(s.toys).toEqual(['red-racer']);
    expect(s.fresh).toEqual(['red-racer']);
    expect(seen(s, ['red-racer']).fresh).toEqual([]);
    expect(owns(s, 'red-racer')).toBe(true);
  });

  it('picks a toy you do not have, and none when all are found', () => {
    const s = collectToys(defaultSave(), FIND_TOYS.slice(1));
    expect(pickNewToy(s, [], seeded(1))).toBe(FIND_TOYS[0]);
    expect(pickNewToy(s, [FIND_TOYS[0]], seeded(1))).toBeNull();
    expect(pickNewToy(collectToys(defaultSave(), FIND_TOYS), [], seeded(2))).toBeNull();
  });

  it('has 18 toys in several kinds and 12 characters', () => {
    expect(TOYS).toHaveLength(18);
    expect(new Set(TOYS.map((t) => t.kind)).size).toBeGreaterThanOrEqual(10);
    expect(CHARACTERS).toHaveLength(12);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(12);
  });
});
