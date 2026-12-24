import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from '../data/achievements';
import { CHARACTER_BY_ID, CHARACTERS, STARTERS } from '../data/characters';
import { COSMETIC_BY_ID, DEFAULT_DICE, DEFAULT_EFFECT, SHOP_BY_ID } from '../data/shop';
import { FIND_TOYS, TOY_BY_ID, TOYS } from '../data/toys';
import { eventAt, type EventKind } from '../engine/board';
import { EVENT_KINDS } from '../engine/events';
import { mapOf, repairMatch, type Difficulty, type MatchMode, type MatchState } from '../engine/match';
import { pick, type Rand } from '../engine/rng';

/**
 * Toybox Trouble save data. It's stored with `sdk.progress`, which the hub keeps separately for
 * every child profile, so each child has their own stars, characters, toys, awards, shop history,
 * stats and paused match.
 *
 * Every change is a pure function returning a new save:
 * - Stars are only paid when a match is finished, once per match id (`rewarded`).
 * - Each award pays once (it's in `achievements` from then on).
 * - Purchases check the price and ownership first; stars can never go below zero.
 *
 * Versioning: `version` is the save format. `migrate` upgrades older formats step by step before
 * `normalizeSave` cleans every field, so a future v2 adds one `case 1:` step and old saves keep
 * working. Unknown or broken data falls back to safe defaults rather than crashing.
 */

export const SAVE_VERSION = 1;

export const WIN_STARS = 10;
export const PLAY_STARS = 2;

export type Motion = 'lively' | 'calm' | 'off';

export interface Stats {
  matches: number;
  wins: number;
  aiWins: Record<Difficulty, number>;
  localMatches: number;
  rolls: number;
  sixes: number;
  ramps: number;
  slides: number;
  treasures: number;
  events: number;
  blocked: number;
  bestRamps: number;
  /** Fewest turns of your own needed to win (0 = no win yet). */
  fastestWin: number;
  fourPlayer: number;
  starsEarned: number;
}

export interface Purchase {
  item: string;
  price: number;
  at: number;
}

export type BoardChoice = 'surprise' | 'classic';

export interface LastSetup {
  mode: MatchMode;
  difficulty: Difficulty;
  /** Surprise map (new layout each match) or the classic board. Older saves: surprise. */
  board?: BoardChoice;
  count: number;
  characters: string[];
  names: string[];
}

export interface GameSettings {
  /** 0-1 */
  music: number;
  /** 0-1 */
  sfx: number;
  muted: boolean;
  motion: Motion;
}

export interface ToySave {
  version: typeof SAVE_VERSION;
  stars: number;
  characters: string[];
  toys: string[];
  /** Dice, hats and effects owned. */
  owned: string[];
  equipped: { character: string; dice: string; hat: string | null; effect: string };
  achievements: string[];
  purchases: Purchase[];
  stats: Stats;
  eventsSeen: EventKind[];
  /** A match in progress (null when none). */
  match: MatchState | null;
  /** Ids of the most recent matches already paid out. */
  rewarded: string[];
  lastSetup: LastSetup | null;
  settings: GameSettings;
  /** Items unlocked but not looked at yet ("New!" badge). */
  fresh: string[];
}

export function defaultStats(): Stats {
  return { matches: 0, wins: 0, aiWins: { easy: 0, normal: 0, hard: 0 }, localMatches: 0, rolls: 0, sixes: 0, ramps: 0, slides: 0, treasures: 0, events: 0, blocked: 0, bestRamps: 0, fastestWin: 0, fourPlayer: 0, starsEarned: 0 };
}

export function defaultSave(): ToySave {
  return {
    version: SAVE_VERSION,
    stars: 0,
    characters: [...STARTERS],
    toys: [],
    owned: [DEFAULT_DICE, DEFAULT_EFFECT],
    equipped: { character: STARTERS[0], dice: DEFAULT_DICE, hat: null, effect: DEFAULT_EFFECT },
    achievements: [],
    purchases: [],
    stats: defaultStats(),
    eventsSeen: [],
    match: null,
    rewarded: [],
    lastSetup: null,
    settings: { music: 0.6, sfx: 0.8, muted: false, motion: 'lively' },
    fresh: [],
  };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const int = (v: unknown, hi = 1e9) => Math.floor(num(v, 0, hi, 0));
const strs = (v: unknown, ok: (s: string) => boolean) => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);

/** Upgrades older save formats to the current one. Add a step here when the format changes. */
export function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  const out = { ...raw };
  const v = typeof out.version === 'number' ? out.version : 1;
  // Future: if (v < 2) { ...convert v1 -> v2...; out.version = 2; }
  if (v > SAVE_VERSION) {
    // Saved by a newer game version: keep what we understand.
  }
  out.version = SAVE_VERSION;
  return out;
}

/** Reads saved data defensively: anything missing or malformed falls back to defaults. */
export function normalizeSave(input: unknown): ToySave {
  const s = defaultSave();
  if (!input || typeof input !== 'object' || Array.isArray(input)) return s;
  const r = migrate(input as Record<string, unknown>) as Partial<Record<keyof ToySave, unknown>>;
  s.stars = int(r.stars);
  s.characters = [...new Set([...STARTERS, ...strs(r.characters, (id) => CHARACTER_BY_ID.has(id))])];
  s.toys = strs(r.toys, (id) => TOY_BY_ID.has(id));
  s.owned = [...new Set([DEFAULT_DICE, DEFAULT_EFFECT, ...strs(r.owned, (id) => COSMETIC_BY_ID.has(id))])];
  s.achievements = strs(r.achievements, (id) => ACHIEVEMENT_BY_ID.has(id));
  s.eventsSeen = strs(r.eventsSeen, (k) => (EVENT_KINDS as string[]).includes(k)) as EventKind[];
  s.fresh = strs(r.fresh, (id) => CHARACTER_BY_ID.has(id) || COSMETIC_BY_ID.has(id) || TOY_BY_ID.has(id));
  s.rewarded = strs(r.rewarded, () => true).slice(-30);

  if (Array.isArray(r.purchases)) {
    s.purchases = r.purchases
      .filter((p): p is Purchase => !!p && typeof p === 'object' && typeof (p as Purchase).item === 'string')
      .map((p) => ({ item: p.item, price: int(p.price), at: int(p.at, 1e15) }))
      .slice(-200);
  }

  const st = (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Partial<Record<keyof Stats, unknown>>;
  const d = defaultStats();
  for (const k of Object.keys(d) as (keyof Stats)[]) {
    if (k === 'aiWins') {
      const a = (st.aiWins && typeof st.aiWins === 'object' ? st.aiWins : {}) as Partial<Record<Difficulty, unknown>>;
      d.aiWins = { easy: int(a.easy), normal: int(a.normal), hard: int(a.hard) };
    } else d[k] = int(st[k]);
  }
  s.stats = d;

  const eq = (r.equipped && typeof r.equipped === 'object' ? r.equipped : {}) as Partial<Record<string, unknown>>;
  const ownedCos = (id: unknown, cat: string) => typeof id === 'string' && s.owned.includes(id) && COSMETIC_BY_ID.get(id)?.category === cat;
  s.equipped = {
    character: typeof eq.character === 'string' && s.characters.includes(eq.character) ? eq.character : STARTERS[0],
    dice: ownedCos(eq.dice, 'dice') ? (eq.dice as string) : DEFAULT_DICE,
    hat: ownedCos(eq.hat, 'hat') ? (eq.hat as string) : null,
    effect: ownedCos(eq.effect, 'effect') ? (eq.effect as string) : DEFAULT_EFFECT,
  };

  const set = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Partial<Record<keyof GameSettings, unknown>>;
  s.settings = {
    music: num(set.music, 0, 1, s.settings.music),
    sfx: num(set.sfx, 0, 1, s.settings.sfx),
    muted: set.muted === true,
    motion: set.motion === 'calm' || set.motion === 'off' ? set.motion : 'lively',
  };

  const match = repairMatch(r.match);
  s.match = match && match.players.every((p) => CHARACTER_BY_ID.has(p.character)) ? match : null;

  if (r.lastSetup && typeof r.lastSetup === 'object') {
    const l = r.lastSetup as Partial<LastSetup>;
    const count = int(l.count, 4);
    if ((l.mode === 'ai' || l.mode === 'local') && count >= 2) {
      s.lastSetup = {
        mode: l.mode,
        difficulty: l.difficulty === 'easy' || l.difficulty === 'hard' ? l.difficulty : 'normal',
        board: l.board === 'classic' ? 'classic' : 'surprise',
        count,
        characters: strs(l.characters, (id) => CHARACTER_BY_ID.has(id)).slice(0, 4),
        names: Array.isArray(l.names) ? l.names.filter((n): n is string => typeof n === 'string').map((n) => n.slice(0, 16)).slice(0, 4) : [],
      };
    }
  }
  return s;
}

// ---- Ownership ---------------------------------------------------------------------------------

export function owns(save: ToySave, id: string): boolean {
  if (CHARACTER_BY_ID.has(id)) return save.characters.includes(id);
  if (TOY_BY_ID.has(id)) return save.toys.includes(id);
  return save.owned.includes(id);
}

function grant(save: ToySave, id: string): ToySave {
  if (owns(save, id)) return save;
  const fresh = [...save.fresh, id];
  if (CHARACTER_BY_ID.has(id)) return { ...save, characters: [...save.characters, id], fresh };
  if (TOY_BY_ID.has(id)) return { ...save, toys: [...save.toys, id], fresh };
  if (COSMETIC_BY_ID.has(id)) return { ...save, owned: [...save.owned, id], fresh };
  return save;
}

// ---- Achievements ------------------------------------------------------------------------------

export function achievementProgress(save: ToySave, id: string): { value: number; goal: number } {
  const a = ACHIEVEMENT_BY_ID.get(id);
  if (!a) return { value: 0, goal: 1 };
  const st = save.stats;
  const value = (() => {
    switch (id) {
      case 'first-game':
        return st.matches;
      case 'first-victory':
      case 'toybox-champion':
      case 'big-winner':
        return st.wins;
      case 'lucky-roller':
        return st.sixes;
      case 'ladder-legend':
        return st.bestRamps;
      case 'treasure-hunter':
        return st.treasures;
      case 'champion-collector':
        return save.characters.length;
      case 'event-explorer':
        return save.eventsSeen.length;
      case 'toy-collector':
        return save.toys.length;
      case 'bubble-saver':
        return st.blocked;
      case 'hard-hero':
        return st.aiWins.hard;
      case 'full-house':
        return st.fourPlayer;
      default:
        return 0;
    }
  })();
  return { value: Math.min(value, a.goal), goal: a.goal };
}

export interface AwardResult {
  id: string;
  stars: number;
  unlocks: string[];
}

/** Awards every achievement that has just been reached. Each one pays out once only. */
export function checkAchievements(save: ToySave): { save: ToySave; awarded: AwardResult[] } {
  let s = save;
  const awarded: AwardResult[] = [];
  // Unlocks can complete other awards (e.g. a new character -> Champion Collector), so loop.
  for (let guard = 0; guard < ACHIEVEMENTS.length; guard++) {
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements.includes(a.id)) continue;
      const p = achievementProgress(s, a.id);
      if (p.value < p.goal) continue;
      s = { ...s, achievements: [...s.achievements, a.id], stars: s.stars + a.stars, stats: { ...s.stats, starsEarned: s.stats.starsEarned + a.stars } };
      for (const u of a.unlocks) s = grant(s, u);
      awarded.push({ id: a.id, stars: a.stars, unlocks: a.unlocks });
      changed = true;
    }
    if (!changed) break;
  }
  return { save: s, awarded };
}

// ---- Toys found during a match -----------------------------------------------------------------

/** Picks a "find" toy the child doesn't have yet (and hasn't just found), or null if none are left. */
export function pickNewToy(save: ToySave, alsoHave: readonly string[], rand: Rand): string | null {
  const left = FIND_TOYS.filter((id) => !save.toys.includes(id) && !alsoHave.includes(id));
  return left.length ? pick(rand, left) : null;
}

/** Banks toys straight away (they're keepsakes, never duplicated). */
export function collectToys(save: ToySave, ids: readonly string[]): ToySave {
  let s = save;
  for (const id of ids) if (TOY_BY_ID.has(id)) s = grant(s, id);
  return s;
}

// ---- Finishing a match -------------------------------------------------------------------------

export interface MatchReward {
  matchId: string;
  won: boolean;
  play: number;
  win: number;
  bonus: number;
  awards: AwardResult[];
  total: number;
}

/**
 * Pays out a finished match for the home player: 2 stars for playing, 10 for winning, plus the
 * bonus stars they found, then any awards. Returns `reward: null` if this match was already paid
 * (or isn't finished), so a refresh or double call can never pay twice.
 */
export function finishMatch(save: ToySave, match: MatchState): { save: ToySave; reward: MatchReward | null } {
  if (match.winner === null || save.rewarded.includes(match.id)) {
    return { save: save.match?.id === match.id ? { ...save, match: null } : save, reward: null };
  }
  const homeIdx = match.players.findIndex((p) => p.home);
  const home = match.players[homeIdx];
  if (!home) return { save: { ...save, match: null }, reward: null };
  const won = match.winner === homeIdx;
  const play = PLAY_STARS;
  const win = won ? WIN_STARS : 0;
  const bonus = Math.max(0, Math.floor(home.stars));
  const st = save.stats;
  const myTurns = home.stats.rolls;
  const stats: Stats = {
    ...st,
    matches: st.matches + 1,
    wins: st.wins + (won ? 1 : 0),
    aiWins: match.mode === 'ai' && won ? { ...st.aiWins, [match.difficulty]: st.aiWins[match.difficulty] + 1 } : st.aiWins,
    localMatches: st.localMatches + (match.mode === 'local' ? 1 : 0),
    rolls: st.rolls + home.stats.rolls,
    sixes: st.sixes + home.stats.sixes,
    ramps: st.ramps + home.stats.ramps,
    slides: st.slides + home.stats.slides,
    treasures: st.treasures + home.opened.filter((sq) => eventAt(sq, mapOf(match)) === 'treasure').length,
    events: st.events + home.stats.events,
    blocked: st.blocked + home.stats.blocked,
    bestRamps: Math.max(st.bestRamps, home.stats.ramps),
    fastestWin: won ? (st.fastestWin ? Math.min(st.fastestWin, myTurns) : myTurns) : st.fastestWin,
    fourPlayer: st.fourPlayer + (match.players.length === 4 ? 1 : 0),
    starsEarned: st.starsEarned + play + win + bonus,
  };
  let s: ToySave = {
    ...save,
    stars: save.stars + play + win + bonus,
    stats,
    eventsSeen: [...new Set([...save.eventsSeen, ...home.seen])],
    match: null,
    rewarded: [...save.rewarded, match.id].slice(-30),
  };
  s = collectToys(s, home.toys);
  const checked = checkAchievements(s);
  s = checked.save;
  const awardStars = checked.awarded.reduce((t, a) => t + a.stars, 0);
  return { save: s, reward: { matchId: match.id, won, play, win, bonus, awards: checked.awarded, total: play + win + bonus + awardStars } };
}

/** Leaving a match for good: no stars (toys already found are kept). */
export function abandonMatch(save: ToySave): ToySave {
  return { ...save, match: null };
}

// ---- Toy Shop ----------------------------------------------------------------------------------

export type BuyResult = { ok: true; save: ToySave; awarded: AwardResult[] } | { ok: false; reason: 'unknown' | 'owned' | 'not-for-sale' | 'too-few-stars' };

export function priceOf(id: string): number | null {
  return SHOP_BY_ID.get(id)?.price ?? null;
}

export function buy(save: ToySave, id: string, now = Date.now()): BuyResult {
  const entry = SHOP_BY_ID.get(id);
  if (!entry) return { ok: false, reason: 'unknown' };
  if (owns(save, id)) return { ok: false, reason: 'owned' };
  if (entry.price === null) return { ok: false, reason: 'not-for-sale' };
  if (save.stars < entry.price) return { ok: false, reason: 'too-few-stars' };
  let s: ToySave = { ...save, stars: save.stars - entry.price, purchases: [...save.purchases, { item: id, price: entry.price, at: now }].slice(-200) };
  s = grant(s, id);
  s = { ...s, fresh: s.fresh.filter((f) => f !== id) };
  const checked = checkAchievements(s);
  return { ok: true, save: checked.save, awarded: checked.awarded };
}

/** The next match starts with the chosen toy; if another player had it, they swap. */
function withHero(last: LastSetup | null, id: string): LastSetup | null {
  if (!last || last.characters[0] === id) return last;
  return { ...last, characters: [id, ...last.characters.slice(1).map((c) => (c === id ? last.characters[0] : c))] };
}

/** Starts a match: any older one ends unpaid, and the toy picked for it becomes the child's toy. */
export function startMatch(save: ToySave, match: MatchState, remember?: LastSetup): ToySave {
  const hero = match.players.find((p) => p.home)?.character;
  return {
    ...abandonMatch(save),
    match,
    lastSetup: remember ?? save.lastSetup,
    equipped: hero && save.characters.includes(hero) ? { ...save.equipped, character: hero } : save.equipped,
  };
}

/** New things to look at: hats, dice and effects are shown in the shop, the rest in the collection. */
export function freshCounts(save: ToySave): { shop: number; collection: number } {
  const shop = save.fresh.filter((id) => COSMETIC_BY_ID.has(id)).length;
  return { shop, collection: save.fresh.length - shop };
}

export function equip(save: ToySave, id: string | null, slot: 'character' | 'dice' | 'hat' | 'effect'): ToySave {
  if (slot === 'hat' && id === null) return { ...save, equipped: { ...save.equipped, hat: null } };
  if (id === null || !owns(save, id)) return save;
  if (slot === 'character') return CHARACTER_BY_ID.has(id) ? { ...save, equipped: { ...save.equipped, character: id }, lastSetup: withHero(save.lastSetup, id) } : save;
  if (COSMETIC_BY_ID.get(id)?.category !== slot) return save;
  return { ...save, equipped: { ...save.equipped, [slot]: id } };
}

export function seen(save: ToySave, ids: readonly string[]): ToySave {
  if (!ids.some((id) => save.fresh.includes(id))) return save;
  return { ...save, fresh: save.fresh.filter((f) => !ids.includes(f)) };
}

export const COLLECTION_TOTALS = { characters: CHARACTERS.length, toys: TOYS.length };
