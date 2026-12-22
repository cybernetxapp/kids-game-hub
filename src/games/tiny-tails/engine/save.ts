import { ACHIEVEMENTS } from '../data/achievements';
import { foodById } from '../data/foods';
import { DEFAULT_ROOM, WEAR_SLOTS, FREE_ITEMS, ITEMS, ROOM_SET_BY_ID, itemById } from '../data/items';
import { SPECIES, SPECIES_BY_ID, STARTERS } from '../data/species';
import { feed, newPet, play, type ActionResult, type PlayKind } from './actions';
import { HOUR, MINUTE } from './clock';
import { CROPS, newGarden, pick, plant, rebaseGarden, sanitizeGarden, water } from './garden';
import { advance, bondLevel, type SimEnv, type SimEvent } from './sim';
import { STAGES, type CareMode, type Crop, type LifePace, type FormId, FORMS, type HistoryEntry, type Look, type MemorialEntry, type PetState, type RoomSetup, type Stage, type TinySave, type WearSlot } from './types';

/**
 * Tiny Tails save data, stored through `sdk.progress`, which the hub keeps separately for every
 * child. All changes are pure functions returning a new save.
 *
 * Opening the game: `loadSave` -> `syncPet(save, now)` advances the pet ONCE from its saved
 * `lastUpdatedAt` to now, and the result is saved immediately. Rewards for growing up are
 * recorded in `paid`, so they can never be given twice however often the game is reopened.
 */

export const START_COINS = 25;
/** Bumped when the default room changes, so untouched rooms get the new look once. */
const ROOM_EDITION = 2;

export function defaultSave(): TinySave {
  return {
    v: 1,
    mode: 'classic',
    pace: 'normal',
    introSeen: false,
    coins: START_COINS,
    coinsEarned: 0,
    pet: null,
    unlocked: [...STARTERS],
    discovered: [],
    owned: [...FREE_ITEMS],
    room: { ...DEFAULT_ROOM },
    garden: newGarden(),
    roomEdition: ROOM_EDITION,
    memorial: [],
    achievements: [],
    played: [],
    settings: { musicOn: true, soundOn: true },
    petsStarted: 0,
    roomChanges: 0,
    paid: [],
  };
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Copies the numbers that are really numbers from `raw`; everything else keeps its default. */
function numbers<T extends object>(defaults: T, raw: unknown, max = Infinity): T {
  const out = { ...defaults } as Record<string, unknown>;
  const r = obj(raw);
  for (const k of Object.keys(out)) if (typeof out[k] === 'number') out[k] = Math.max(0, Math.min(max, num(r[k], out[k] as number)));
  return out as T;
}

const isForm = (v: unknown): v is FormId => FORMS.includes(v as FormId);
const isStage = (v: unknown): v is Stage => STAGES.includes(v as Stage);

function readLook(raw: unknown): Look {
  const r = obj(raw);
  const palette = num(r.palette, 0);
  return {
    palette: palette >= 0 && palette <= 2 ? Math.floor(palette) : 0,
    pattern: (['none', 'spots', 'stripes', 'hearts', 'stars'] as const).find((x) => x === r.pattern) ?? 'none',
    eyes: (['round', 'sparkle', 'lashes', 'button'] as const).find((x) => x === r.eyes) ?? 'round',
  };
}

function readWear(raw: unknown): PetState['wear'] {
  const r = obj(raw);
  const wear: PetState['wear'] = {};
  for (const { slot } of WEAR_SLOTS) if (itemById(r[slot] as string)?.cat === slot) wear[slot] = r[slot] as string;
  return wear;
}

function readHistory(raw: unknown): HistoryEntry[] {
  return (Array.isArray(raw) ? raw : []).filter((h) => isStage(obj(h).stage)).map((h) => ({ ...h, form: isForm(h.form) ? h.form : null, at: num(h.at, 0), ageMs: num(h.ageMs, 0) }));
}

/** Repairs a saved pet field by field, so one bad value never costs the child their pet. */
function readPet(raw: unknown): PetState | null {
  const r = obj(raw);
  if (!SPECIES_BY_ID.has(r.species as string)) return null;
  const p = r as unknown as PetState;
  const now = Date.now();
  const bornAt = num(p.bornAt, now);
  const fresh = newPet({ id: String(p.id ?? `${p.species}-${bornAt.toString(36)}`), species: p.species, name: String(p.name ?? SPECIES_BY_ID.get(p.species)!.name), look: readLook(p.look), now: bornAt, seed: num(p.rng, 1) });
  const history = readHistory(p.history);
  const stage = isStage(p.stage) ? p.stage : (history.at(-1)?.stage ?? fresh.stage);
  const passed = obj(p.passed);
  const mischief = obj(p.mischief);
  const alerts: PetState['alerts'] = {};
  for (const k of ['hungry', 'sad', 'poop', 'sick', 'tired', 'lights', 'attention', 'cheeky'] as const) {
    const a = obj(obj(p.alerts)[k]);
    if (typeof a.since === 'number') alerts[k] = { since: a.since, counted: !!a.counted };
  }
  const pet: PetState = {
    ...numbers(fresh, p),
    rng: num(p.rng, 1) | 0,
    bond: Math.min(100, num(p.bond, 0)),
    bondLevel: Math.min(5, Math.floor(Math.max(num(p.bondLevel, 0), bondLevel(num(p.bond, 0))))),
    needs: numbers(fresh.needs, p.needs, 100),
    care: numbers(fresh.care, p.care),
    totals: numbers(fresh.totals, p.totals),
    stage,
    form: isForm(p.form) ? p.form : stage === 'adult' || stage === 'senior' ? 'star' : null,
    history: history.length ? history : fresh.history,
    wear: readWear(p.wear),
    alerts,
    asleep: !!p.asleep,
    sleepKind: p.asleep ? (p.sleepKind === 'night' ? 'night' : 'nap') : null,
    lightsOn: p.lightsOn !== false,
    weak: !!p.weak,
    sick: p.sick === 1 || p.sick === 2 ? p.sick : 0,
    mischief: typeof mischief.since === 'number' && ['fake-call', 'fussy', 'mess'].includes(mischief.kind as string) ? p.mischief : null,
    passed: typeof passed.at === 'number' ? { at: passed.at, cause: passed.cause === 'illness' ? 'illness' : 'neglect' } : null,
    lightsNight: typeof p.lightsNight === 'string' ? p.lightsNight : null,
    darkNight: typeof p.darkNight === 'string' ? p.darkNight : null,
    lastUpdatedAt: num(p.lastUpdatedAt, now),
  };
  if (pet.sick && !pet.medsNeeded) pet.medsNeeded = pet.sick;
  if (typeof p.clockPeak === 'number' && Number.isFinite(p.clockPeak)) pet.clockPeak = p.clockPeak;
  return pet;
}

function readMemorial(raw: unknown): MemorialEntry | null {
  const m = obj(raw);
  if (!SPECIES_BY_ID.has(m.species as string)) return null;
  const at = num(m.endedAt, num(m.bornAt, 0));
  const blank = newPet({ id: '', species: m.species as string, name: '', look: readLook(m.look), now: 0, seed: 1 });
  return {
    id: String(m.id ?? `${m.species}-${at}`),
    name: String(m.name ?? SPECIES_BY_ID.get(m.species as string)!.name),
    species: m.species as string,
    look: blank.look,
    wear: readWear(m.wear),
    stage: isStage(m.stage) ? m.stage : 'child',
    form: isForm(m.form) ? m.form : null,
    bornAt: num(m.bornAt, at),
    endedAt: at,
    ageMs: Math.max(0, num(m.ageMs, 0)),
    ending: m.ending === 'retired' ? 'retired' : 'passed',
    bondLevel: Math.max(0, Math.min(5, num(m.bondLevel, 0))),
    totals: numbers(blank.totals, m.totals),
    history: readHistory(m.history),
  };
}

/** Reads whatever was saved and repairs anything missing or odd. Never throws. */
export function sanitize(raw: unknown): TinySave {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<TinySave>;
  const room: RoomSetup = { ...d.room };
  if (r.room && typeof r.room === 'object') {
    for (const k of Object.keys(room) as (keyof RoomSetup)[]) {
      const v = (r.room as unknown as Record<string, unknown>)[k];
      if (typeof v === 'string' && (v === '' || itemById(v))) room[k] = v;
    }
  }
  const owned = arr(r.owned);
  let coins = Math.max(0, Math.floor(num(r.coins, d.coins)));
  if (num(r.roomEdition, 1) < ROOM_EDITION) {
    // Rooms still on the old free window and picture get the new ones (both can be put back).
    // These two used to cost coins: give the coins back to anyone who bought them.
    if (room.window === 'win-round') room.window = 'win-arch';
    if (room.art === 'art-sun') room.art = 'art-shelf';
    for (const id of ['win-arch', 'art-shelf']) if (owned.includes(id)) coins += 20;
  }
  const pet = readPet(r.pet);
  return {
    ...d,
    mode: r.mode === 'gentle' ? 'gentle' : 'classic',
    pace: r.pace === 'relaxed' ? 'relaxed' : 'normal',
    introSeen: !!r.introSeen,
    coins,
    coinsEarned: Math.max(0, num(r.coinsEarned, 0)),
    pet,
    unlocked: [...new Set([...STARTERS, ...arr(r.unlocked).filter((id) => SPECIES_BY_ID.has(id))])],
    discovered: [...new Set(arr(r.discovered))],
    owned: [...new Set([...FREE_ITEMS, ...owned.filter((id) => itemById(id))])],
    room,
    garden: sanitizeGarden(r.garden),
    roomEdition: ROOM_EDITION,
    memorial: (Array.isArray(r.memorial) ? r.memorial : []).map(readMemorial).filter((m) => m !== null),
    achievements: arr(r.achievements),
    played: arr(r.played),
    settings: { musicOn: r.settings?.musicOn !== false, soundOn: r.settings?.soundOn !== false },
    petsStarted: Math.max(0, num(r.petsStarted, pet ? 1 : 0)),
    roomChanges: Math.max(0, num(r.roomChanges, 0)),
    paid: arr(r.paid).slice(-300),
  };
}

export function envFor(save: TinySave, clock: SimEnv['clock']): SimEnv {
  return { clock, mode: save.mode, pace: save.pace };
}

// ---- Progress, rewards and unlocks ------------------------------------------------------------

export interface Reward {
  coins: number;
  achievements: string[];
  unlockedSpecies: string[];
  newDiscoveries: string[];
}

const STAGE_COINS: Partial<Record<Stage, number>> = { baby: 5, child: 10, teen: 20, adult: 30, senior: 40 };

function pay(s: TinySave, key: string, coins: number, reward: Reward): TinySave {
  if (s.paid.includes(key) || coins <= 0) return s;
  reward.coins += coins;
  return { ...s, coins: s.coins + coins, coinsEarned: s.coinsEarned + coins, paid: [...s.paid, key].slice(-300) };
}

/** Records discoveries, stage rewards, achievements and pet unlocks. Idempotent. */
export function settle(input: TinySave): { save: TinySave; reward: Reward } {
  const reward: Reward = { coins: 0, achievements: [], unlockedSpecies: [], newDiscoveries: [] };
  let s = input;
  const p = s.pet;
  if (p) {
    const keys = p.history.filter((h) => h.stage !== 'egg').map((h) => `${p.species}:${h.stage}`);
    if (p.form) keys.push(`${p.species}:${p.form}`);
    const fresh = keys.filter((k) => !s.discovered.includes(k));
    if (fresh.length) {
      s = { ...s, discovered: [...s.discovered, ...fresh] };
      reward.newDiscoveries.push(...fresh);
      for (const k of fresh) if (/:(star|sporty|dreamy|scamp)$/.test(k)) s = pay(s, `form:${k}`, 25, reward);
    }
    for (const h of p.history) {
      const c = STAGE_COINS[h.stage];
      if (c) s = pay(s, `stage:${p.id}:${h.stage}`, c, reward);
    }
    const lvl = bondLevel(p.bond);
    for (let l = 1; l <= lvl; l++) s = pay(s, `bond:${p.id}:${l}`, 5 * l, reward);
    // Bond items
    for (const item of ITEMS) {
      if (item.earn?.bond && p.bondLevel >= item.earn.bond && !s.owned.includes(item.id)) s = { ...s, owned: [...s.owned, item.id] };
    }
  }
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.test(s)) {
      s = { ...s, achievements: [...s.achievements, a.id], coins: s.coins + a.coins, coinsEarned: s.coinsEarned + a.coins };
      reward.coins += a.coins;
      reward.achievements.push(a.id);
      for (const item of ITEMS) if (item.earn?.achievement === a.id && !s.owned.includes(item.id)) s = { ...s, owned: [...s.owned, item.id] };
    }
  }
  for (const sp of SPECIES) {
    if (s.unlocked.includes(sp.id) || sp.unlock.kind !== 'milestone') continue;
    const need = sp.unlock.need;
    const ok =
      need === 'teen' ? s.discovered.some((d) => /:(teen)$/.test(d))
      : need === 'adult' ? s.discovered.some((d) => /:(star|sporty|dreamy|scamp)$/.test(d))
      : need === 'friends' ? (s.pet?.bondLevel ?? 0) >= 3 || s.memorial.some((m) => m.bondLevel >= 3)
      : need === 'harvest' ? s.garden.picked >= 5
      : need === 'senior' ? s.discovered.some((d) => d.endsWith(':senior'))
      : s.discovered.filter((d) => /:(star|sporty|dreamy|scamp)$/.test(d)).length >= 4;
    if (ok) {
      s = { ...s, unlocked: [...s.unlocked, sp.id] };
      reward.unlockedSpecies.push(sp.id);
    }
  }
  return { save: s, reward };
}

// ---- Time --------------------------------------------------------------------------------------

export interface AwayReport {
  awayMs: number;
  lines: { icon: string; text: string }[];
  passed: boolean;
}

/**
 * Advances the pet to `now` (exactly once: lastUpdatedAt moves to now) and settles rewards.
 * Returns the events so the room can react, and a friendly "while you were away" report when the
 * game was closed for a while.
 */
export function syncPet(input: TinySave, now: number, env: SimEnv): { save: TinySave; events: SimEvent[]; report: AwayReport | null; reward: Reward } {
  if (!input.pet) return { save: input, events: [], report: null, reward: { coins: 0, achievements: [], unlockedSpecies: [], newDiscoveries: [] } };
  const before = input.pet;
  const r = advance(before, now, env);
  const { save, reward } = settle({ ...input, pet: r.pet });
  const awayMs = Math.max(0, now - before.lastUpdatedAt);
  const report = r.simulatedMs >= 10 * MINUTE ? buildReport(before, r.pet, r.events, awayMs) : null;
  return { save, events: r.events, report, reward };
}

export function buildReport(before: PetState, after: PetState, events: SimEvent[], awayMs: number): AwayReport {
  const name = after.name;
  const lines: AwayReport['lines'] = [];
  const count = (type: SimEvent['type']) => events.filter((e) => e.type === type).length;
  if (events.some((e) => e.type === 'hatch')) lines.push({ icon: 'egg', text: `The egg hatched!` });
  for (const e of events) {
    if (e.type === 'grow') lines.push({ icon: 'grow', text: e.stage === 'adult' ? `${name} grew up!` : `${name} grew into a ${e.stage}!` });
  }
  if (after.passed && !before.passed) {
    // Keep it short and gentle: the farewell screen explains the rest.
    lines.push({ icon: 'heart', text: `${name} became very poorly after a long time without care.` });
    return { awayMs, lines, passed: true };
  }
  const sleeps = events.filter((e) => e.type === 'sleep').length;
  if (sleeps) lines.push({ icon: 'moon', text: sleeps > 1 ? `${name} had ${sleeps} sleeps.` : `${name} had a sleep.` });
  const poops = count('poop');
  if (poops) lines.push({ icon: 'poop', text: poops === 1 ? `A little mess appeared.` : `${poops} little messes appeared.` });
  if (after.needs.fullness < 25 && before.needs.fullness >= 25) lines.push({ icon: 'food', text: `${name} got hungry.` });
  else if (after.needs.fullness < 25) lines.push({ icon: 'food', text: `${name} is still hungry.` });
  if (after.needs.happy < 30) lines.push({ icon: 'sad', text: `${name} missed you and feels a bit lonely.` });
  if (after.needs.energy < 25 && !after.asleep) lines.push({ icon: 'tired', text: `${name} is sleepy.` });
  const sick = events.filter((e) => e.type === 'sick') as Extract<SimEvent, { type: 'sick' }>[];
  if (sick.some((e) => e.level === 2)) lines.push({ icon: 'medicine', text: `${name} is feeling very poorly and needs medicine.` });
  else if (sick.length) lines.push({ icon: 'medicine', text: `${name} caught a cold and needs medicine.` });
  if (events.some((e) => e.type === 'weak')) lines.push({ icon: 'heart', text: `${name} got very tired and is resting. Some care will help it feel stronger.` });
  if (after.asleep && !after.passed) lines.push({ icon: 'moon', text: after.lightsOn ? `${name} is asleep, and the light is still on.` : `${name} is fast asleep.` });
  if (!lines.length) lines.push({ icon: 'heart', text: `${name} had a calm time and is happy to see you!` });
  return { awayMs, lines, passed: !!after.passed && !before.passed };
}

export function awayText(ms: number): string {
  const h = ms / HOUR;
  if (h < 1) return `${Math.round(ms / MINUTE)} minutes`;
  if (h < 48) return `${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'}`;
  return `${Math.round(h / 24)} days`;
}

// ---- Actions that touch coins or the collection -----------------------------------------------

export function startPet(input: TinySave, opts: { species: string; name: string; look: Look; now: number; seed: number }): TinySave {
  if (!input.unlocked.includes(opts.species)) return input;
  const name = opts.name.trim().slice(0, 14) || SPECIES_BY_ID.get(opts.species)!.name;
  const pet = newPet({ id: `${opts.species}-${opts.now.toString(36)}`, species: opts.species, name, look: opts.look, now: opts.now, seed: opts.seed });
  return settle({ ...input, pet, petsStarted: input.petsStarted + 1, introSeen: true }).save;
}

export function applyAction(input: TinySave, result: ActionResult): TinySave {
  if (!result.changed) return input;
  const spent = result.spent ?? 0;
  return settle({ ...input, pet: result.pet, coins: Math.max(0, input.coins - spent) }).save;
}

/** Feeding checks the price first. Free foods always work. */
export function feedPet(input: TinySave, foodId: string): ActionResult & { save: TinySave } {
  const food = foodById(foodId);
  const pet = input.pet!;
  const basket = input.garden.basket;
  if (food?.grown && !basket[food.id]) {
    return { pet, reaction: 'refuse', message: `The basket is empty. Grow some ${food.name} in the garden!`, changed: false, save: input };
  }
  if (food && food.price > input.coins) {
    return { pet, reaction: 'refuse', message: `Not enough Pet Coins for that. The free foods are always here!`, changed: false, save: input };
  }
  const r = feed(pet, foodId);
  const eaten = r.changed && food?.grown ? { ...input, garden: { ...input.garden, basket: { ...basket, [food.id]: basket[food.id] - 1 } } } : input;
  return { ...r, save: applyAction(eaten, r) };
}

export function playWith(input: TinySave, kind: PlayKind, quality = 1): ActionResult & { save: TinySave } {
  const r = play(input.pet!, kind, quality);
  return { ...r, save: applyAction(input, r) };
}

/** Mini-game reward: coins for playing, a little more for doing well. */
export function finishGame(input: TinySave, game: string, score: number, maxScore: number): { save: TinySave; coins: number; result: ActionResult } {
  const quality = maxScore > 0 ? Math.max(0, Math.min(1, score / maxScore)) : 1;
  // A game that was started is always rewarded, even if the pet dozed off before the end.
  const pet = input.pet!;
  if (pet.passed) return { save: input, coins: 0, result: play(pet, 'game', quality) };
  const r = play(pet, 'game', quality);
  const coins = 3 + Math.round(quality * 7);
  let s: TinySave = { ...input, pet: r.pet, coins: input.coins + coins, coinsEarned: input.coinsEarned + coins };
  if (!s.played.includes(game)) s = { ...s, played: [...s.played, game] };
  return { save: settle(s).save, coins, result: r };
}

export function buyItem(input: TinySave, id: string): { ok: boolean; save: TinySave } {
  const item = itemById(id);
  if (!item || input.owned.includes(id) || item.earn || item.price > input.coins) return { ok: false, save: input };
  return { ok: true, save: settle({ ...input, coins: input.coins - item.price, owned: [...input.owned, id] }).save };
}

/** What a room set costs now: one fifth off the pieces that aren't owned yet. */
export function setPrice(input: TinySave, id: string): number {
  const missing = Object.values(ROOM_SET_BY_ID.get(id)?.room ?? {}).filter((x) => !input.owned.includes(x));
  return Math.round(missing.reduce((a, x) => a + (itemById(x)?.price ?? 0), 0) * 0.8);
}

/** Buys whatever is missing from a set and puts the whole set in the room. */
export function applyRoomSet(input: TinySave, id: string): { ok: boolean; save: TinySave } {
  const set = ROOM_SET_BY_ID.get(id);
  const price = setPrice(input, id);
  if (!set || price > input.coins) return { ok: false, save: input };
  return { ok: true, save: settle({ ...input, coins: input.coins - price, owned: [...new Set([...input.owned, ...Object.values(set.room)])], room: { ...input.room, ...set.room }, roomChanges: input.roomChanges + 1 }).save };
}

// ---- Garden -----------------------------------------------------------------------------------

export function plantCrop(input: TinySave, plot: number, crop: Crop, now: number): TinySave {
  const garden = plant(rebaseGarden(input.garden, now), plot, crop, now);
  return garden === input.garden ? input : { ...input, garden };
}

export function waterPlot(input: TinySave, plot: number, now: number): TinySave {
  const garden = water(rebaseGarden(input.garden, now), plot, now);
  return garden === input.garden ? input : { ...input, garden };
}

/** Picks a ready plot into the basket. Returns the food id, or null if it wasn't ready. */
export function pickPlot(input: TinySave, plot: number, now: number): { save: TinySave; food: string | null } {
  const crop = input.garden.plots[plot]?.crop;
  const garden = pick(input.garden, plot, now);
  if (!crop || garden === input.garden) return { save: input, food: null };
  return { save: settle({ ...input, garden }).save, food: CROPS[crop].food };
}

/** Puts something just bought straight to use: worn, or placed in the room. */
export function putToUse(input: TinySave, id: string): TinySave {
  const cat = itemById(id)?.cat;
  if (!cat || !input.owned.includes(id)) return input;
  if (cat === 'toy') return setRoom(input, input.room.toy1 ? 'toy2' : 'toy1', id);
  if (cat in input.room) return setRoom(input, cat as keyof RoomSetup, id);
  return setWear(input, cat as WearSlot, id);
}

// ---- News -------------------------------------------------------------------------------------

export interface News {
  icon: 'award' | 'egg' | 'heart' | 'hat';
  title: string;
  text: string;
}

/** What the child has just earned, so awards, new pets, gifts and friendship are celebrated. */
export function newsBetween(before: TinySave, after: TinySave): News[] {
  const news: News[] = [];
  if (before === after) return news;
  const p = after.pet;
  if (p && before.pet?.id === p.id && p.bondLevel > before.pet.bondLevel) news.push({ icon: 'heart', title: `Friendship level ${p.bondLevel}!`, text: p.bondLevel >= 5 ? `You and ${p.name} are best friends forever.` : `${p.name} trusts you more and more.` });
  for (const a of ACHIEVEMENTS) if (after.achievements.includes(a.id) && !before.achievements.includes(a.id)) news.push({ icon: 'award', title: a.name, text: `New award! +${a.coins} Pet Coins` });
  for (const i of ITEMS) if (i.earn && after.owned.includes(i.id) && !before.owned.includes(i.id)) news.push({ icon: 'hat', title: `You earned the ${i.name}!`, text: i.cat === 'art' ? 'Find it under Decorate.' : 'Find it under Dress up.' });
  for (const sp of SPECIES) if (after.unlocked.includes(sp.id) && !before.unlocked.includes(sp.id)) news.push({ icon: 'egg', title: `New pet: ${sp.name}!`, text: `${sp.name} can hatch from your next egg.` });
  return news;
}

export function setRoom(input: TinySave, slot: keyof RoomSetup, id: string): TinySave {
  if (id !== '' && !input.owned.includes(id)) return input;
  if (input.room[slot] === id) return input;
  // The same toy can't be in both toy spots.
  const room = { ...input.room, [slot]: id };
  if (slot === 'toy1' && room.toy2 === id) room.toy2 = '';
  if (slot === 'toy2' && room.toy1 === id) room.toy1 = '';
  return settle({ ...input, room, roomChanges: input.roomChanges + 1 }).save;
}

export function setWear(input: TinySave, slot: WearSlot, id: string | null): TinySave {
  if (!input.pet) return input;
  if (id && !input.owned.includes(id)) return input;
  const wear = { ...input.pet.wear };
  if (id) wear[slot] = id;
  else delete wear[slot];
  return { ...input, pet: { ...input.pet, wear } };
}

function memorialOf(p: PetState, ending: MemorialEntry['ending'], at: number): MemorialEntry {
  return {
    id: p.id,
    name: p.name,
    species: p.species,
    look: p.look,
    wear: p.wear,
    stage: p.stage,
    form: p.form,
    bornAt: p.bornAt,
    endedAt: at,
    ageMs: p.ageMs,
    ending,
    bondLevel: p.bondLevel,
    totals: p.totals,
    history: p.history,
  };
}

/** After the farewell: the pet moves into the memory album and a new life can begin. */
export function rememberPet(input: TinySave): TinySave {
  const p = input.pet;
  if (!p || !p.passed) return input;
  if (input.memorial.some((m) => m.id === p.id)) return { ...input, pet: null };
  return settle({ ...input, pet: null, memorial: [memorialOf(p, 'passed', p.passed.at), ...input.memorial] }).save;
}

/** A senior can retire to the Sunny Meadow: a happy ending that frees the room for a new egg. */
export function retirePet(input: TinySave, now: number): TinySave {
  const p = input.pet;
  if (!p || p.passed || p.stage !== 'senior') return input;
  return settle({ ...input, pet: null, memorial: [memorialOf(p, 'retired', now), ...input.memorial] }).save;
}

export function setMode(input: TinySave, mode: CareMode): TinySave {
  const p = input.pet;
  if (mode === 'classic' && p && !p.passed && p.needs.health < 60) {
    // Classic Mode starts fair: a pet that was worn out in Gentle Mode gets the
    // rest of the day and the night to be cared for.
    return { ...input, mode, pet: { ...p, weak: false, needs: { ...p.needs, health: 60 } } };
  }
  return { ...input, mode };
}

export function setPace(input: TinySave, pace: LifePace): TinySave {
  return { ...input, pace };
}
