import type { GameSDK } from '@game-sdk';
import { ABILITIES, ABILITY_IDS, type AbilityId } from '../data/abilities';
import { CREATURE_IDS, isBossId, type CreatureId } from '../data/creatures';
import { CRITTER_IDS, critterById, critterXpFor, MAX_CRITTER_LEVEL, type CritterId } from '../data/critters';
import { difficultyById, type DifficultyId } from '../data/difficulty';
import { HATS, OUTFITS, WEARABLES, type HatId, type OutfitId } from '../data/outfits';
import { WORLD_IDS, worldById, type WorldId } from '../data/worlds';
import type { RunMode, Sim } from '../engine/sim';
import { ACHIEVEMENTS } from './achievements';

/**
 * Critter Chaos save data, stored through `sdk.progress`, which the hub keeps separately for every
 * child. Each change is a pure function returning a new save.
 *
 * What is unlocked is never stored: it is worked out from what the child has done, so an unlock
 * can't be lost or disagree with its rule. Nothing is ever taken away.
 */

export interface CritterRecord {
  xp: number;
  runs: number;
  hat: HatId | null;
  outfit: OutfitId | null;
}

export interface Settings {
  /** Volumes, 0 to 1. */
  sfx: number;
  music: number;
  shake: boolean;
  numbers: boolean;
  /** stick: a joystick appears under your thumb. touch: the critter runs to your finger. */
  control: 'stick' | 'touch';
  quality: 'auto' | 'high' | 'low';
}

export interface CritterSave {
  version: 1;
  /** Shiny acorns, earned by playing, spent on hats and outfits. */
  coins: number;
  critters: Record<CritterId, CritterRecord>;
  /** Adventure wins per world and difficulty. */
  wins: Partial<Record<WorldId, Partial<Record<DifficultyId, number>>>>;
  /** Longest endless run per world, in seconds. */
  endless: Partial<Record<WorldId, number>>;
  /** Most critters popped in one run, per world. */
  bestPops: Partial<Record<WorldId, number>>;
  /** Times each creature was popped. Being listed at all means it has been met. */
  book: Partial<Record<CreatureId, number>>;
  evolutions: AbilityId[];
  achievements: string[];
  owned: string[];
  stats: { runs: number; wins: number; pops: number; bosses: number; seconds: number; longest: number; level: number; evolutions: number; mostEvolutions: number; coins: number };
  settings: Settings;
  last: { critter: CritterId; world: WorldId; difficulty: DifficultyId; mode: RunMode };
  tutorial: boolean;
}

const newCritter = (): CritterRecord => ({ xp: 0, runs: 0, hat: null, outfit: null });

export function defaultSave(): CritterSave {
  return {
    version: 1,
    coins: 0,
    critters: Object.fromEntries(CRITTER_IDS.map((id) => [id, newCritter()])) as Record<CritterId, CritterRecord>,
    wins: {},
    endless: {},
    bestPops: {},
    book: {},
    evolutions: [],
    achievements: [],
    owned: [],
    stats: { runs: 0, wins: 0, pops: 0, bosses: 0, seconds: 0, longest: 0, level: 0, evolutions: 0, mostEvolutions: 0, coins: 0 },
    settings: { sfx: 0.8, music: 0.6, shake: true, numbers: true, control: 'stick', quality: 'auto' },
    last: { critter: 'nutty', world: 'woods', difficulty: 'easy', mode: 'adventure' },
    tutorial: false,
  };
}

// ---- Reading and writing ------------------------------------------------------------------------

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const num = (v: unknown, hi = 1e9, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(hi, v)) : d);
const int = (v: unknown, hi = 1e9) => Math.floor(num(v, hi));
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T => (all.includes(v as T) ? (v as T) : d);
const list = <T extends string>(v: unknown, all: readonly T[]): T[] => (Array.isArray(v) ? all.filter((a) => v.includes(a)) : []);
const DIFF_IDS: readonly DifficultyId[] = ['easy', 'normal', 'challenge'];

/** Reads saved data defensively: anything missing or odd falls back to a default. */
export function normalizeSave(raw: unknown): CritterSave {
  const s = defaultSave();
  const r = obj(raw);
  s.coins = int(r.coins);
  s.owned = list(r.owned, WEARABLES.map((w) => w.id as string));
  const cr = obj(r.critters);
  for (const id of CRITTER_IDS) {
    const c = obj(cr[id]);
    s.critters[id] = {
      xp: int(c.xp),
      runs: int(c.runs),
      hat: HATS.find((h) => h.id === c.hat && s.owned.includes(h.id))?.id ?? null,
      outfit: OUTFITS.find((h) => h.id === c.outfit && s.owned.includes(h.id))?.id ?? null,
    };
  }
  for (const w of WORLD_IDS) {
    const wins = obj(obj(r.wins)[w]);
    for (const d of DIFF_IDS) if (int(wins[d])) (s.wins[w] ??= {})[d] = int(wins[d]);
    if (num(obj(r.endless)[w])) s.endless[w] = num(obj(r.endless)[w]);
    if (int(obj(r.bestPops)[w])) s.bestPops[w] = int(obj(r.bestPops)[w]);
  }
  const book = obj(r.book);
  for (const id of CREATURE_IDS) if (typeof book[id] === 'number') s.book[id] = int(book[id]);
  s.evolutions = list(r.evolutions, ABILITY_IDS);
  s.achievements = list(r.achievements, ACHIEVEMENTS.map((a) => a.id));
  const st = obj(r.stats);
  for (const k of Object.keys(s.stats) as (keyof CritterSave['stats'])[]) s.stats[k] = num(st[k]);
  const o = obj(r.settings);
  const d = s.settings;
  s.settings = {
    sfx: num(o.sfx, 1, d.sfx),
    music: num(o.music, 1, d.music),
    shake: typeof o.shake === 'boolean' ? o.shake : d.shake,
    numbers: typeof o.numbers === 'boolean' ? o.numbers : d.numbers,
    control: oneOf(o.control, ['stick', 'touch'], d.control),
    quality: oneOf(o.quality, ['auto', 'high', 'low'], d.quality),
  };
  const l = obj(r.last);
  s.last = {
    critter: oneOf(l.critter, CRITTER_IDS, 'nutty'),
    world: oneOf(l.world, WORLD_IDS, 'woods'),
    difficulty: oneOf(l.difficulty, DIFF_IDS, 'easy'),
    mode: oneOf(l.mode, ['adventure', 'endless'], 'adventure'),
  };
  if (!critterUnlocked(s, s.last.critter)) s.last.critter = 'nutty';
  if (!worldUnlocked(s, s.last.world)) s.last.world = 'woods';
  if (!endlessUnlocked(s)) s.last.mode = 'adventure';
  s.tutorial = r.tutorial === true;
  return s;
}

export function loadSave(sdk: GameSDK): CritterSave {
  try {
    return normalizeSave(sdk.progress.load<unknown>());
  } catch (e) {
    sdk.reportError(e);
    return defaultSave();
  }
}

export function writeSave(sdk: GameSDK, s: CritterSave): boolean {
  try {
    return sdk.progress.save(s);
  } catch (e) {
    sdk.reportError(e);
    return false;
  }
}

// ---- What is unlocked ---------------------------------------------------------------------------------

export function critterUnlocked(s: CritterSave, id: CritterId): boolean {
  if (id === 'bubbles') return s.stats.longest >= 240;
  if (id === 'flick') return s.stats.bosses >= 5;
  if (id === 'pip') return s.evolutions.length >= 5;
  return true;
}
/** How far along an unlock is, for the little progress bar on a locked critter. */
export function critterProgress(s: CritterSave, id: CritterId): { now: number; goal: number; label: string } {
  if (id === 'bubbles') return { now: Math.min(240, Math.floor(s.stats.longest)), goal: 240, label: `${clock(Math.min(240, s.stats.longest))} / 4:00` };
  if (id === 'flick') return { now: Math.min(5, s.stats.bosses), goal: 5, label: `${Math.min(5, s.stats.bosses)} / 5` };
  if (id === 'pip') return { now: Math.min(5, s.evolutions.length), goal: 5, label: `${Math.min(5, s.evolutions.length)} / 5` };
  return { now: 1, goal: 1, label: '' };
}
export const worldWins = (s: CritterSave, id: WorldId): number => DIFF_IDS.reduce((n, d) => n + (s.wins[id]?.[d] ?? 0), 0);
export function worldUnlocked(s: CritterSave, id: WorldId): boolean {
  const i = WORLD_IDS.indexOf(id);
  return i <= 0 || worldWins(s, WORLD_IDS[i - 1]) > 0;
}
export const endlessUnlocked = (s: CritterSave): boolean => WORLD_IDS.some((w) => worldWins(s, w) > 0);
export function abilityUnlocked(s: CritterSave, id: AbilityId): boolean {
  if (id === 'fairy') return s.stats.bosses >= 1;
  if (id === 'firefly') return s.stats.longest >= 180;
  if (id === 'mushroom') return (s.book.mushking ?? 0) >= 1;
  if (id === 'mine') return s.stats.pops >= 600;
  if (id === 'puddle') return s.stats.wins >= 1;
  if (id === 'thunder') return worldWins(s, 'sugar') >= 1;
  if (id === 'drum') return s.stats.bosses >= 10;
  if (id === 'sunflower') return s.stats.level >= 25;
  return true;
}
export const unlockedAbilities = (s: CritterSave): AbilityId[] => ABILITY_IDS.filter((id) => abilityUnlocked(s, id));

/** 1-3 stars: the hardest difficulty beaten in a world. */
export const worldStars = (s: CritterSave, id: WorldId): number => DIFF_IDS.reduce((n, d, i) => (s.wins[id]?.[d] ? i + 1 : n), 0);

export type News =
  | { kind: 'critter'; id: CritterId }
  | { kind: 'world'; id: WorldId }
  | { kind: 'ability'; id: AbilityId }
  | { kind: 'endless' }
  | { kind: 'critterLevel'; id: CritterId; level: number }
  | { kind: 'evolution'; id: AbilityId }
  | { kind: 'achievement'; id: string };

/** Everything that opened up between two saves, in the order it should be shown. */
export function newsBetween(a: CritterSave, b: CritterSave): News[] {
  const out: News[] = [];
  for (const id of WORLD_IDS) if (!worldUnlocked(a, id) && worldUnlocked(b, id)) out.push({ kind: 'world', id });
  if (!endlessUnlocked(a) && endlessUnlocked(b)) out.push({ kind: 'endless' });
  for (const id of CRITTER_IDS) if (!critterUnlocked(a, id) && critterUnlocked(b, id)) out.push({ kind: 'critter', id });
  for (const { id } of ABILITIES) if (!abilityUnlocked(a, id) && abilityUnlocked(b, id)) out.push({ kind: 'ability', id });
  for (const id of b.evolutions) if (!a.evolutions.includes(id)) out.push({ kind: 'evolution', id });
  for (const id of CRITTER_IDS) {
    const level = critterLevel(b.critters[id].xp).level;
    if (level > critterLevel(a.critters[id].xp).level) out.push({ kind: 'critterLevel', id, level });
  }
  for (const id of b.achievements) if (!a.achievements.includes(id)) out.push({ kind: 'achievement', id });
  return out;
}

// ---- Critter levels -------------------------------------------------------------------------------------

export function critterLevel(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let left = xp;
  while (level < MAX_CRITTER_LEVEL && left >= critterXpFor(level)) left -= critterXpFor(level++);
  return level >= MAX_CRITTER_LEVEL ? { level, into: 1, need: 1 } : { level, into: left, need: critterXpFor(level) };
}

// ---- Banking a run ----------------------------------------------------------------------------------------

/**
 * Remembers how much of a run is already in the save, so it can be saved as often as we like
 * (every few seconds, when the game is paused, at the end) and nothing is ever counted twice.
 */
export interface Ledger {
  seconds: number;
  pops: number;
  coins: number;
  bosses: number;
  evolutions: number;
  xp: number;
  started: boolean;
  /** The win has been counted (as soon as the last boss pops, even if the party is cut short). */
  won: boolean;
  finished: boolean;
}
export const newLedger = (): Ledger => ({ seconds: 0, pops: 0, coins: 0, bosses: 0, evolutions: 0, xp: 0, started: false, won: false, finished: false });

/** Experience for the critter: mostly for time played, with a thank-you for bosses and wins. */
export const runXp = (sim: Sim): number => Math.floor(sim.t / 5 + sim.bossesBeaten.length * 15 + sim.evolutions.length * 5 + (sim.result === 'victory' ? 40 : 0));

/** Adds whatever is new since the last call. Returns the same save when there is nothing to add. */
export function bankRun(s: CritterSave, sim: Sim, led: Ledger): CritterSave {
  if (led.finished || (sim.t < 1 && !led.started)) return s;
  const { cfg } = sim;
  const n: CritterSave = {
    ...s,
    critters: { ...s.critters, [cfg.critter]: { ...s.critters[cfg.critter] } },
    stats: { ...s.stats },
    book: { ...s.book },
    wins: { ...s.wins },
    endless: { ...s.endless },
    bestPops: { ...s.bestPops },
  };
  const c = n.critters[cfg.critter];
  if (!led.started) {
    n.stats.runs++;
    c.runs++;
    led.started = true;
  }
  const coins = Math.floor(sim.coins * difficultyById(cfg.difficulty).coins);
  n.coins += coins - led.coins;
  n.stats.coins += coins - led.coins;
  led.coins = coins;
  const xp = runXp(sim);
  c.xp += xp - led.xp;
  led.xp = xp;
  n.stats.pops += sim.pops - led.pops;
  led.pops = sim.pops;
  n.stats.bosses += sim.bossesBeaten.length - led.bosses;
  led.bosses = sim.bossesBeaten.length;
  n.stats.seconds += sim.t - led.seconds;
  led.seconds = sim.t;
  n.stats.evolutions += sim.evolutions.length - led.evolutions;
  led.evolutions = sim.evolutions.length;
  n.stats.mostEvolutions = Math.max(n.stats.mostEvolutions, sim.evolutions.length);
  n.stats.longest = Math.max(n.stats.longest, sim.t);
  n.stats.level = Math.max(n.stats.level, sim.player.level);
  n.evolutions = ABILITY_IDS.filter((id) => s.evolutions.includes(id) || sim.evolutions.includes(id));
  for (const id of sim.met) n.book[id] ??= 0;
  for (const [id, k] of sim.tally) n.book[id] = (n.book[id] ?? 0) + k;
  sim.tally.clear();
  n.bestPops[cfg.world] = Math.max(n.bestPops[cfg.world] ?? 0, sim.pops);
  if (cfg.mode === 'endless') n.endless[cfg.world] = Math.max(n.endless[cfg.world] ?? 0, sim.t);
  if (!led.won && (sim.state === 'winning' || sim.result === 'victory')) {
    led.won = true;
    n.stats.wins++;
    const w = { ...n.wins[cfg.world] };
    w[cfg.difficulty] = (w[cfg.difficulty] ?? 0) + 1;
    n.wins[cfg.world] = w;
  }
  if (sim.state === 'over') led.finished = true;
  return award(n);
}

/** Hands out achievements that have been reached, with their shiny acorns. */
export function award(s: CritterSave): CritterSave {
  const got = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.progress(s) >= a.goal);
  if (!got.length) return s;
  const coins = got.reduce((n, a) => n + a.coins, 0);
  return { ...s, achievements: [...s.achievements, ...got.map((a) => a.id)], coins: s.coins + coins, stats: { ...s.stats, coins: s.stats.coins + coins } };
}

// ---- Dressing up -------------------------------------------------------------------------------------------

export function buyWearable(s: CritterSave, id: string): CritterSave {
  const w = WEARABLES.find((x) => x.id === id);
  if (!w || s.owned.includes(id) || s.coins < w.price) return s;
  return award({ ...s, coins: s.coins - w.price, owned: [...s.owned, id] });
}

/** Puts something on, or takes it off when it is already worn. */
export function wear(s: CritterSave, critter: CritterId, id: HatId | OutfitId): CritterSave {
  const w = WEARABLES.find((x) => x.id === id);
  if (!w || !s.owned.includes(id)) return s;
  const c = { ...s.critters[critter] };
  if (w.slot === 'hat') c.hat = c.hat === id ? null : (id as HatId);
  else c.outfit = c.outfit === id ? null : (id as OutfitId);
  return { ...s, critters: { ...s.critters, [critter]: c } };
}

export const setSettings = (s: CritterSave, patch: Partial<Settings>): CritterSave => ({ ...s, settings: { ...s.settings, ...patch } });
export const setLast = (s: CritterSave, patch: Partial<CritterSave['last']>): CritterSave => ({ ...s, last: { ...s.last, ...patch } });

// ---- Words -------------------------------------------------------------------------------------------------

export function clock(seconds: number): string {
  const t = Math.max(0, Math.floor(seconds));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
export function newsText(n: News): { title: string; text: string } {
  switch (n.kind) {
    case 'critter':
      return { title: `${critterById(n.id).name} joined you!`, text: critterById(n.id).bonus };
    case 'world':
      return { title: `${worldById(n.id).name} is open!`, text: worldById(n.id).about };
    case 'ability': {
      const a = ABILITIES.find((x) => x.id === n.id)!;
      return { title: `New ability: ${a.name}`, text: a.levels[0].text };
    }
    case 'endless':
      return { title: 'Endless Chaos is open!', text: 'How long can you keep going?' };
    case 'critterLevel':
      return { title: `${critterById(n.id).name} is now level ${n.level}!`, text: 'A bit stronger, every time.' };
    case 'evolution': {
      const a = ABILITIES.find((x) => x.id === n.id)!;
      return { title: `Discovered ${a.evo.name}!`, text: a.evo.about };
    }
    case 'achievement': {
      const a = ACHIEVEMENTS.find((x) => x.id === n.id)!;
      return { title: a.name, text: `${a.about} +${a.coins}` };
    }
  }
}

export const bossesMet = (s: CritterSave): number => Object.keys(s.book).filter(isBossId).length;
