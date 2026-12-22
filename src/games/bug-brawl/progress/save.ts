import type { GameSDK } from '@game-sdk';
import { ABILITY_BY_ID } from '../data/abilities';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from '../data/achievements';
import { arenaById, ARENAS } from '../data/arenas';
import { BATTLES, BATTLE_BY_ID, MAX_TIER, battlesInTier, type BattleDef } from '../data/campaign';
import { CLASSES, CLASS_IDS, type ClassId } from '../data/classes';
import { COSMETICS, COSMETIC_BY_ID, fitsPlan, type CosmeticSlot, type Look, SLOTS } from '../data/cosmetics';
import { OPPONENT_BY_ID, OPPONENTS } from '../data/opponents';
import { PLAYABLE, PLAYABLE_IDS, SPECIES, SPECIES_BY_ID, STARTER_ID, type UnlockRule } from '../data/species';
import type { BattleResultSummary } from '../engine/battle';
import { MAX_LEVEL, UNLOCK_LEVEL, totalXpFor, trainerLevel, xpToNext, type TreeChoices } from '../engine/rules';

/**
 * Bug Brawl save data, stored through `sdk.progress`, which the hub keeps separately for every
 * child. Each change is a pure function that returns a new save, so rewards can't be applied
 * twice (battle results carry an id) and purchases always check the price first.
 *
 * Nothing is ever taken away: losing a battle keeps every insect, level and token.
 */

export interface HistoryEntry {
  at: number;
  vs: string;
  win: boolean;
  battle: string;
}

export interface InsectRecord {
  level: number;
  /** XP into the current level. */
  xp: number;
  tree: TreeChoices;
  look: Look;
  wins: number;
  losses: number;
  bossWins: number;
  history: HistoryEntry[];
}

export interface BugSave {
  version: 1;
  tokens: number;
  lifetimeTokens: number;
  trainerXp: number;
  insects: Record<string, InsectRecord>;
  selected: string;
  owned: string[];
  /** Battle id → best stars (1-3). */
  cleared: Record<string, number>;
  /** Champion opponent ids beaten. */
  bosses: string[];
  achievements: string[];
  /** Species met in battle (Bug Book). */
  seen: string[];
  stats: { wins: number; losses: number; battles: number; perfect: number; finishers: number; helpers: number; healed: number; dodges: number; maxHit: number; buddyWins: number; versus: number; derbyWins: number; derbies: number; climbs: number };
  /** Beanstalk Climb: the highest leaf reached. */
  climbBest: number;
  /** Dung Ball Derby: best score on each track. */
  derbyBest: Record<string, number>;
  /** Bug Buddies: the last bug picked as a buddy ('' = none yet). */
  buddy: string;
  classWins: Partial<Record<ClassId, number>>;
  /** Insects unlocked but not opened yet ("New!" badge). */
  fresh: string[];
  lastBattle: string;
  easy: boolean;
  musicOn: boolean;
  soundOn: boolean;
  tutorialDone: boolean;
}

export function newInsect(level = 1): InsectRecord {
  return { level, xp: 0, tree: {}, look: {}, wins: 0, losses: 0, bossWins: 0, history: [] };
}

export function defaultSave(): BugSave {
  return {
    version: 1,
    tokens: 0,
    lifetimeTokens: 0,
    trainerXp: 0,
    insects: { [STARTER_ID]: newInsect() },
    selected: STARTER_ID,
    owned: [],
    cleared: {},
    bosses: [],
    achievements: [],
    seen: [],
    stats: { wins: 0, losses: 0, battles: 0, perfect: 0, finishers: 0, helpers: 0, healed: 0, dodges: 0, maxHit: 0, buddyWins: 0, versus: 0, derbyWins: 0, derbies: 0, climbs: 0 },
    climbBest: 0,
    derbyBest: {},
    buddy: '',
    classWins: {},
    fresh: [],
    lastBattle: '',
    easy: false,
    musicOn: true,
    soundOn: true,
    tutorialDone: false,
  };
}

const num = (v: unknown, lo: number, hi: number, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const int = (v: unknown, hi = 1e12) => Math.floor(num(v, 0, hi));
const strs = (v: unknown, ok: (s: string) => boolean) => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);

/** Reads saved data defensively: anything missing or malformed falls back to defaults. */
export function normalizeSave(raw: unknown): BugSave {
  const s = defaultSave();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Partial<Record<keyof BugSave, unknown>>;
  s.tokens = int(r.tokens);
  s.lifetimeTokens = Math.max(s.tokens, int(r.lifetimeTokens));
  s.trainerXp = int(r.trainerXp);
  if (r.insects && typeof r.insects === 'object') {
    for (const [id, rec] of Object.entries(r.insects as Record<string, unknown>)) {
      const sp = SPECIES_BY_ID.get(id);
      if (!sp?.playable || !rec || typeof rec !== 'object') continue;
      const x = rec as Partial<Record<keyof InsectRecord, unknown>>;
      const ins = newInsect(Math.max(1, int(x.level, MAX_LEVEL)));
      ins.xp = Math.min(int(x.xp), Math.max(0, xpToNext(ins.level) - 1));
      if (x.tree && typeof x.tree === 'object') {
        for (const row of CLASSES[sp.cls].tree) {
          const v = (x.tree as Record<string, unknown>)[row.level];
          if (v === 0 || v === 1) ins.tree[row.level] = v;
        }
      }
      if (x.look && typeof x.look === 'object') {
        for (const slot of SLOTS) {
          const v = (x.look as Record<string, unknown>)[slot.id];
          const c = typeof v === 'string' ? COSMETIC_BY_ID.get(v) : undefined;
          if (c && c.slot === slot.id && fitsPlan(c, sp.art.plan)) ins.look[slot.id] = c.id;
        }
      }
      ins.wins = int(x.wins);
      ins.losses = int(x.losses);
      ins.bossWins = int(x.bossWins);
      if (Array.isArray(x.history))
        ins.history = x.history
          .filter((h): h is HistoryEntry => !!h && typeof h === 'object' && typeof (h as HistoryEntry).vs === 'string')
          .slice(-8)
          .map((h) => ({ at: int(h.at), vs: String(h.vs), win: !!h.win, battle: String(h.battle ?? '') }));
      s.insects[id] = ins;
    }
  }
  if (!s.insects[STARTER_ID]) s.insects[STARTER_ID] = newInsect();
  s.selected = typeof r.selected === 'string' && s.insects[r.selected] ? r.selected : STARTER_ID;
  s.owned = strs(r.owned, (id) => COSMETIC_BY_ID.has(id));
  // equipped items must be owned
  for (const ins of Object.values(s.insects)) for (const [slot, id] of Object.entries(ins.look)) if (id && !s.owned.includes(id)) delete ins.look[slot as CosmeticSlot];
  if (r.cleared && typeof r.cleared === 'object') for (const [id, v] of Object.entries(r.cleared as Record<string, unknown>)) if (BATTLE_BY_ID.has(id)) s.cleared[id] = Math.max(1, int(v, 3));
  s.bosses = strs(r.bosses, (id) => !!OPPONENT_BY_ID.get(id)?.phases);
  s.achievements = strs(r.achievements, (id) => ACHIEVEMENT_BY_ID.has(id));
  s.seen = strs(r.seen, (id) => SPECIES_BY_ID.has(id));
  if (r.stats && typeof r.stats === 'object') {
    const st = r.stats as Record<string, unknown>;
    for (const k of Object.keys(s.stats) as (keyof BugSave['stats'])[]) s.stats[k] = int(st[k]);
  }
  if (r.classWins && typeof r.classWins === 'object') for (const c of CLASS_IDS) s.classWins[c] = int((r.classWins as Record<string, unknown>)[c]);
  s.climbBest = int(r.climbBest, 9999);
  if (r.derbyBest && typeof r.derbyBest === 'object') for (const t of ARENAS) if ((r.derbyBest as Record<string, unknown>)[t.id]) s.derbyBest[t.id] = int((r.derbyBest as Record<string, unknown>)[t.id], 1e6);
  s.buddy = typeof r.buddy === 'string' && s.insects[r.buddy] && r.buddy !== s.selected ? r.buddy : '';
  s.fresh = strs(r.fresh, (id) => !!s.insects[id]);
  s.lastBattle = typeof r.lastBattle === 'string' ? r.lastBattle : '';
  s.easy = r.easy === true;
  s.musicOn = r.musicOn !== false;
  s.soundOn = r.soundOn !== false;
  s.tutorialDone = r.tutorialDone === true;
  return s;
}

export function loadSave(sdk: GameSDK): BugSave {
  try {
    return normalizeSave(sdk.progress.load());
  } catch {
    return defaultSave();
  }
}

export function writeSave(sdk: GameSDK, s: BugSave): boolean {
  try {
    return sdk.progress.save(s);
  } catch {
    return false;
  }
}

// ---- Progress queries --------------------------------------------------------------------------

/** Highest tier the child can play (tier n opens when every battle in tier n-1 is cleared). */
export function currentTier(s: BugSave): number {
  let tier = 1;
  for (let t = 1; t < MAX_TIER; t++) {
    if (battlesInTier(t).every((b) => s.cleared[b.id])) tier = t + 1;
    else break;
  }
  return tier;
}

/** A battle is open when its tier is open and the battle before it in the tier is cleared. */
export function battleOpen(s: BugSave, b: BattleDef): boolean {
  if (b.tier > currentTier(s)) return false;
  const list = battlesInTier(b.tier);
  const i = list.findIndex((x) => x.id === b.id);
  return i <= 0 || !!s.cleared[list[i - 1].id];
}

/** The next battle to play (first open, uncleared one), or null when everything is beaten. */
export function nextBattle(s: BugSave): BattleDef | null {
  return BATTLES.find((b) => battleOpen(s, b) && !s.cleared[b.id]) ?? null;
}

export function arenaOpen(s: BugSave, arenaId: string): boolean {
  const a = arenaById(arenaId);
  return a.tier <= currentTier(s) || BATTLES.some((b) => b.arena === arenaId && battleOpen(s, b));
}

export function openArenas(s: BugSave) {
  return ARENAS.filter((a) => arenaOpen(s, a.id));
}

export function highestLevel(s: BugSave): number {
  return Math.max(1, ...Object.values(s.insects).map((i) => i.level));
}

/** How many different opponents are in the Bug Book. */
const opponentsMet = (s: BugSave) => s.seen.filter((id) => !SPECIES_BY_ID.get(id)?.playable || OPPONENTS.some((o) => o.species === id)).length;

export function unlockMet(s: BugSave, rule: UnlockRule): boolean {
  switch (rule.type) {
    case 'start':
      return true;
    case 'wins':
      return s.stats.wins >= rule.n;
    case 'tier':
      return currentTier(s) >= rule.tier;
    case 'boss':
      return s.bosses.includes(rule.boss);
    case 'classWins':
      return (s.classWins[rule.cls] ?? 0) >= rule.n;
    case 'tokensEarned':
      return s.lifetimeTokens >= rule.n;
    case 'trainerLevel':
      return trainerLevel(s.trainerXp) >= rule.n;
    case 'achievements':
      return s.achievements.length >= rule.n;
    case 'discover':
      return opponentsMet(s) >= rule.n;
  }
}

/** Progress towards an unlock rule: [current, needed]. */
export function unlockProgress(s: BugSave, rule: UnlockRule): [number, number] {
  switch (rule.type) {
    case 'start':
      return [1, 1];
    case 'wins':
      return [Math.min(rule.n, s.stats.wins), rule.n];
    case 'tier':
      return [Math.min(rule.tier, currentTier(s)), rule.tier];
    case 'boss':
      return [s.bosses.includes(rule.boss) ? 1 : 0, 1];
    case 'classWins':
      return [Math.min(rule.n, s.classWins[rule.cls] ?? 0), rule.n];
    case 'tokensEarned':
      return [Math.min(rule.n, s.lifetimeTokens), rule.n];
    case 'trainerLevel':
      return [Math.min(rule.n, trainerLevel(s.trainerXp)), rule.n];
    case 'achievements':
      return [Math.min(rule.n, s.achievements.length), rule.n];
    case 'discover':
      return [Math.min(rule.n, opponentsMet(s)), rule.n];
  }
}

export function unlockDescription(rule: UnlockRule): string {
  switch (rule.type) {
    case 'start':
      return 'Your very first bug!';
    case 'wins':
      return `Win ${rule.n} battles.`;
    case 'tier':
      return `Reach Tier ${rule.tier} of the championship.`;
    case 'boss':
      return `Beat ${OPPONENT_BY_ID.get(rule.boss)?.name ?? 'a champion'}.`;
    case 'classWins':
      return `Win ${rule.n} battles with ${rule.cls === 'support' ? 'a bee (Support class)' : rule.cls === 'tactician' ? 'an ant (Tactician class)' : `a ${CLASSES[rule.cls].name}`}.`;
    case 'tokensEarned':
      return `Earn ${rule.n} Battle Tokens in total (spending doesn't count against you).`;
    case 'trainerLevel':
      return `Reach Trainer Level ${rule.n}.`;
    case 'achievements':
      return `Earn ${rule.n} awards.`;
    case 'discover':
      return `Discover ${rule.n} different opponents for your Bug Book.`;
  }
}

// ---- Unlocks ---------------------------------------------------------------------------------

/** New insects join near the level of your strongest bug, so they're ready to fight. */
export function joinLevel(s: BugSave): number {
  return Math.max(1, Math.min(MAX_LEVEL - 3, highestLevel(s) - 2));
}

function grantInsects(s: BugSave, out: string[]) {
  for (const sp of PLAYABLE) {
    if (s.insects[sp.id] || !unlockMet(s, sp.playable!.unlock)) continue;
    s.insects[sp.id] = newInsect(joinLevel(s));
    s.fresh = [...s.fresh, sp.id];
    if (!s.seen.includes(sp.id)) s.seen = [...s.seen, sp.id];
    out.push(sp.id);
  }
}

function cosmeticEarned(s: BugSave, id: string): boolean {
  const c = COSMETIC_BY_ID.get(id);
  if (!c) return false;
  const u = c.unlock;
  switch (u.type) {
    case 'shop':
      return false;
    case 'level':
      return highestLevel(s) >= u.level;
    case 'boss':
      return s.bosses.includes(u.boss);
    case 'tier':
      return currentTier(s) >= u.tier;
    case 'achievement':
      return s.achievements.includes(u.id);
  }
}

function grantCosmetics(s: BugSave, out: string[]) {
  for (const c of COSMETICS) {
    if (s.owned.includes(c.id) || !cosmeticEarned(s, c.id)) continue;
    s.owned = [...s.owned, c.id];
    out.push(c.id);
  }
}

const BACKYARD_CHAMPIONS = ['great-stag', 'garden-mantis', 'crimson-hornet', 'giant-dragonfly', 'ancient-rhino'];

function achievementMet(s: BugSave, id: string): boolean {
  const opponentSpecies = new Set(OPPONENTS.filter((o) => o.personality !== 'dummy').map((o) => o.species));
  const metOpp = s.seen.filter((x) => opponentSpecies.has(x)).length;
  switch (id) {
    case 'first-win':
      return s.stats.wins >= 1;
    case 'wins-10':
      return s.stats.wins >= 10;
    case 'wins-25':
      return s.stats.wins >= 25;
    case 'wins-50':
      return s.stats.wins >= 50;
    case 'first-champion':
      return s.bosses.length >= 1;
    case 'all-champions':
      // the first five, so it means the same as before the pond, dunes and moonlit garden opened
      return BACKYARD_CHAMPIONS.every((id) => s.bosses.includes(id));
    case 'grand-champion':
      return OPPONENTS.filter((o) => o.phases).every((o) => s.bosses.includes(o.id));
    case 'perfect':
      return s.stats.perfect >= 1;
    case 'combo-master':
      return s.stats.finishers >= 25;
    case 'level-10':
      return highestLevel(s) >= 10;
    case 'level-20':
      return highestLevel(s) >= 20;
    case 'level-30':
      return highestLevel(s) >= 30;
    case 'level-40':
      return highestLevel(s) >= 40;
    case 'buddies':
      return s.stats.buddyWins >= 3;
    case 'versus':
      return s.stats.versus >= 1;
    case 'derby-win':
      return s.stats.derbyWins >= 1;
    case 'climb-10':
      return s.climbBest >= 10;
    case 'climb-25':
      return s.climbBest >= 25;
    case 'collect-4':
      return Object.keys(s.insects).length >= 4;
    case 'collect-10':
      return Object.keys(s.insects).length >= 10;
    case 'collect-all':
      return PLAYABLE_IDS.every((p) => s.insects[p]);
    case 'discover-10':
      return metOpp >= 10;
    case 'discover-all':
      return metOpp >= opponentSpecies.size;
    case 'all-classes':
      return CLASS_IDS.every((c) => (s.classWins[c] ?? 0) > 0);
    case 'dresser':
      return s.owned.length >= 10;
    case 'helpers':
      return s.stats.helpers >= 20;
    case 'healer':
      return s.stats.healed >= 5000;
    case 'dodger':
      return s.stats.dodges >= 100;
    case 'big-hit':
      return s.stats.maxHit >= 400;
  }
  return false;
}

export interface LevelUp {
  insect: string;
  level: number;
  unlocks: string[];
}

/** Adds XP to one insect, levelling it up as needed. Returns the level-ups. */
function addXp(s: BugSave, insectId: string, amount: number, levelUps: LevelUp[]): number {
  const ins = s.insects[insectId];
  if (!ins || amount <= 0) return 0;
  const sp = SPECIES_BY_ID.get(insectId)!;
  let tokens = 0;
  ins.xp += Math.round(amount);
  while (ins.level < MAX_LEVEL && ins.xp >= xpToNext(ins.level)) {
    ins.xp -= xpToNext(ins.level);
    ins.level++;
    tokens += 10 + ins.level * 2;
    const unlocks: string[] = [];
    const p = sp.playable!;
    if (ins.level === UNLOCK_LEVEL.special1) unlocks.push(`New special: ${abilityName(p.special1)}`);
    if (ins.level === UNLOCK_LEVEL.defense) unlocks.push(`New defence: ${abilityName(p.defense)}`);
    if (ins.level === UNLOCK_LEVEL.special2) unlocks.push(`New special: ${abilityName(p.special2)}`);
    for (const row of CLASSES[sp.cls].tree) if (row.level === ins.level) unlocks.push(`Choose a skill: ${row.title}`);
    if (ins.level === 25) unlocks.push('Golden Glory body colour');
    if (ins.level === 30) unlocks.push('Champion Aura and Champion Banner!');
    if (ins.level === 35) unlocks.push('Starlight Trail!');
    if (ins.level === 40) unlocks.push('Moonbeam Aura!');
    unlocks.push('Stronger health, attack and defence');
    levelUps.push({ insect: insectId, level: ins.level, unlocks });
  }
  if (ins.level >= MAX_LEVEL) ins.xp = 0;
  return tokens;
}

function abilityName(id: string): string {
  return ABILITY_BY_ID.get(id)?.name ?? id;
}

// ---- Battle results ----------------------------------------------------------------------------

export interface BattleInput {
  /** Unique id for this battle (stops double rewards). */
  id: string;
  insect: string;
  /** Campaign battle id, or null for training. */
  battle: string | null;
  /** Opponent ids fought, with levels. */
  foes: { opp: string; level: number }[];
  waves: number;
  summary: BattleResultSummary;
  easier?: boolean;
  /** One of the other ways to play (championship and training battles leave this out). */
  mode?: ModeInfo;
}

export type ModeInfo =
  | { kind: 'buddies'; buddy: string }
  | { kind: 'versus'; rival: string }
  | { kind: 'climb'; leaf: number }
  | { kind: 'derby'; track: string; place: number; score: number };

export interface Reward {
  win: boolean;
  xp: number;
  xpParts: { label: string; amount: number }[];
  tokens: number;
  tokenParts: { label: string; amount: number }[];
  stars: number;
  firstClear: boolean;
  levelBefore: number;
  levelAfter: number;
  xpInto: number;
  xpNeed: number;
  levelUps: LevelUp[];
  newInsects: string[];
  newCosmetics: string[];
  achievements: string[];
  discovered: string[];
  tierUp: number | null;
  bossBeaten: string | null;
  teamXp: number;
  mode?: ModeInfo;
  /** Beanstalk Climb and Dung Ball Derby: a new personal best. */
  newBest?: boolean;
}

export function starsFor(summary: BattleResultSummary): number {
  if (!summary.win) return 0;
  if (summary.stats.damageTaken === 0 || summary.hpLeft >= 0.75) return 3;
  if (summary.hpLeft >= 0.4) return 2;
  return 1;
}

export function applyBattle(prev: BugSave, inp: BattleInput): { save: BugSave; reward: Reward } | null {
  if (!prev.insects[inp.insect] || inp.id === prev.lastBattle) return null;
  const s: BugSave = structuredCloneSave(prev);
  s.lastBattle = inp.id;
  const sum = inp.summary;
  const win = sum.win;
  const ins = s.insects[inp.insect];
  const sp = SPECIES_BY_ID.get(inp.insect)!;
  const levelBefore = ins.level;
  const tierBefore = currentTier(s);
  const def = inp.battle ? BATTLE_BY_ID.get(inp.battle) : undefined;
  const training = !def || !!inp.easier;
  const boss = inp.foes.some((f) => OPPONENT_BY_ID.get(f.opp)?.phases);
  const dummy = inp.foes.every((f) => OPPONENT_BY_ID.get(f.opp)?.personality === 'dummy');
  const oppLevel = Math.max(1, ...inp.foes.map((f) => f.level));
  const firstClear = !!def && win && !inp.easier && !s.cleared[def.id];
  const mode = inp.mode;
  const friendly = mode && mode.kind !== 'buddies'; // not a win-or-lose battle
  const stars = mode?.kind === 'derby' ? Math.max(0, 4 - mode.place) : friendly ? 0 : starsFor(sum);
  let newBest = false;

  // ---- XP ----
  const xpParts: Reward['xpParts'] = [];
  const tokenParts: Reward['tokenParts'] = [];
  if (mode?.kind === 'versus') {
    s.stats.versus++;
    xpParts.push({ label: 'Playing together', amount: 60 });
    tokenParts.push({ label: 'Playing together', amount: 20 });
  } else if (mode?.kind === 'climb') {
    const leaves = Math.max(0, mode.leaf - 1);
    s.stats.climbs++;
    xpParts.push({ label: `${leaves} ${leaves === 1 ? 'leaf' : 'leaves'} climbed`, amount: 20 + leaves * (14 + Math.round(levelBefore * 3.2)) });
    tokenParts.push({ label: 'Climbing', amount: 5 + leaves * 8 });
    if (mode.leaf > s.climbBest) {
      newBest = s.climbBest > 0;
      s.climbBest = mode.leaf;
      if (newBest) tokenParts.push({ label: 'New best height', amount: 30 });
    }
  } else if (mode?.kind === 'derby') {
    s.stats.derbies++;
    if (mode.place === 1) s.stats.derbyWins++;
    xpParts.push({ label: ['1st place', '2nd place', '3rd place', 'Great rolling'][mode.place - 1] ?? 'Great rolling', amount: Math.round((110 - mode.place * 20) * (1 + levelBefore * 0.12)) });
    tokenParts.push({ label: 'Derby prize', amount: 55 - mode.place * 10 });
    const best = s.derbyBest[mode.track] ?? 0;
    if (mode.score > best) {
      newBest = best > 0;
      s.derbyBest[mode.track] = mode.score;
      if (newBest) tokenParts.push({ label: 'New best score', amount: 20 });
    }
  } else if (dummy) {
    xpParts.push({ label: 'Practice', amount: 12 });
    tokenParts.push({ label: 'Practice', amount: 2 });
  } else {
    let base = 26 + oppLevel * 9;
    if (inp.waves > 1) base *= 1 + 0.6 * (inp.waves - 1);
    if (boss) base *= 2.2;
    if (win) xpParts.push({ label: boss ? 'Champion victory' : 'Victory', amount: Math.round(base * (training ? 0.55 : 1)) });
    else xpParts.push({ label: 'Practice for next time', amount: Math.round(base * 0.35) });
    if (win && oppLevel > levelBefore) xpParts.push({ label: 'Beat a stronger bug', amount: Math.round(base * Math.min(0.6, 0.15 * (oppLevel - levelBefore))) });
    if (firstClear) xpParts.push({ label: 'First time clear', amount: Math.round(base * 0.35) });
    if (win && def && !firstClear && !training) xpParts[0].amount = Math.round(xpParts[0].amount * 0.8);
    // tokens
    let tb = 10 + oppLevel * 2.4;
    if (boss) tb *= 3;
    if (inp.waves > 1) tb *= 1 + 0.5 * (inp.waves - 1);
    if (win) tokenParts.push({ label: boss ? 'Champion prize' : 'Victory', amount: Math.round(tb * (training ? 0.4 : 1)) });
    else tokenParts.push({ label: 'Brave try', amount: 5 });
    if (firstClear) tokenParts.push({ label: 'First time clear', amount: Math.round(tb * 0.5) });
    if (win && stars >= 2) tokenParts.push({ label: stars === 3 ? '3-star performance' : '2-star performance', amount: Math.round(tb * (stars === 3 ? 0.5 : 0.25) * (training ? 0.5 : 1)) });
  }
  // discoveries
  const discovered = sum.met.filter((id) => !s.seen.includes(id));
  if (discovered.length) {
    s.seen = [...s.seen, ...discovered];
    xpParts.push({ label: discovered.length > 1 ? `${discovered.length} new bugs discovered` : 'New bug discovered', amount: 15 * discovered.length });
    tokenParts.push({ label: 'Bug Book discovery', amount: 10 * discovered.length });
  }

  // ---- Records ----
  s.stats.battles++;
  if (mode?.kind === 'buddies' && win) s.stats.buddyWins++;
  if (friendly) {
    // nobody loses a race, a climb or a game with a friend
  } else if (win) {
    s.stats.wins++;
    ins.wins++;
    s.classWins[sp.cls] = (s.classWins[sp.cls] ?? 0) + 1;
    if (sum.stats.damageTaken === 0) s.stats.perfect++;
  } else {
    s.stats.losses++;
    ins.losses++;
  }
  s.stats.finishers += sum.stats.finishers;
  s.stats.helpers += sum.stats.helpers;
  s.stats.healed += sum.stats.healed;
  s.stats.dodges += sum.stats.dodges;
  s.stats.maxHit = Math.max(s.stats.maxHit, sum.stats.maxHit);
  if (!friendly) {
    const vs = OPPONENT_BY_ID.get(inp.foes[inp.foes.length - 1]?.opp ?? '')?.name ?? 'Opponent';
    ins.history = [...ins.history, { at: Date.now(), vs, win, battle: def?.name ?? (mode ? 'Bug Buddies' : 'Training') }].slice(-8);
  }
  let bossBeaten: string | null = null;
  if (win) {
    for (const id of sum.defeated) {
      if (OPPONENT_BY_ID.get(id)?.phases && !s.bosses.includes(id)) {
        s.bosses = [...s.bosses, id];
        bossBeaten = id;
      }
    }
    if (boss) ins.bossWins++;
    if (def && !inp.easier) s.cleared[def.id] = Math.max(s.cleared[def.id] ?? 0, stars);
  }

  // ---- Apply XP, tokens, unlocks, achievements ----
  const levelUps: LevelUp[] = [];
  const xp = xpParts.reduce((a, p) => a + p.amount, 0);
  const levelTokens = addXp(s, inp.insect, xp, levelUps);
  // a buddy fought too, so it learns just as much
  const buddy = mode?.kind === 'buddies' ? mode.buddy : '';
  if (buddy && buddy !== inp.insect) addXp(s, buddy, xp, levelUps);
  // the rest of the team trains along a little
  const teamXp = dummy ? 0 : Math.round(xp * 0.35);
  if (teamXp > 0) for (const id of Object.keys(s.insects)) if (id !== inp.insect && id !== buddy) addXp(s, id, teamXp, []);
  s.trainerXp += xp;
  if (levelTokens) tokenParts.push({ label: 'Level up bonus', amount: levelTokens });

  const newInsects: string[] = [];
  const newCosmetics: string[] = [];
  const achievements: string[] = [];
  // tokens count towards token-based unlocks straight away; achievements can unlock insects and
  // cosmetics, which can complete more achievements, so repeat until nothing changes
  let credited = 0;
  const credit = () => {
    const total = tokenParts.reduce((a, p) => a + p.amount, 0);
    const add = total - credited;
    if (add <= 0) return false;
    s.tokens += add;
    s.lifetimeTokens += add;
    credited = total;
    return true;
  };
  credit();
  for (let pass = 0; pass < 6; pass++) {
    grantInsects(s, newInsects);
    grantCosmetics(s, newCosmetics);
    let any = false;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements.includes(a.id) || !achievementMet(s, a.id)) continue;
      s.achievements = [...s.achievements, a.id];
      achievements.push(a.id);
      tokenParts.push({ label: `Award: ${a.name}`, amount: a.tokens });
      if (a.xp) xpParts.push({ label: `Award: ${a.name}`, amount: a.xp });
      if (a.xp) {
        const lt = addXp(s, inp.insect, a.xp, levelUps);
        if (lt) tokenParts.push({ label: 'Level up bonus', amount: lt });
      }
      s.trainerXp += a.xp;
      any = true;
    }
    if (credit()) any = true;
    if (!any) break;
  }
  const tokens = tokenParts.reduce((a, p) => a + p.amount, 0);
  const tierAfter = currentTier(s);
  const after = s.insects[inp.insect];
  return {
    save: s,
    reward: {
      win,
      xp: xpParts.reduce((a, p) => a + p.amount, 0),
      xpParts,
      tokens,
      tokenParts,
      stars,
      firstClear,
      levelBefore,
      levelAfter: after.level,
      xpInto: after.xp,
      xpNeed: xpToNext(after.level),
      levelUps,
      newInsects,
      newCosmetics,
      achievements,
      discovered,
      tierUp: tierAfter > tierBefore ? tierAfter : null,
      bossBeaten,
      teamXp,
      mode,
      newBest,
    },
  };
}

function structuredCloneSave(s: BugSave): BugSave {
  return JSON.parse(JSON.stringify(s)) as BugSave;
}

// ---- Shop, wardrobe, skills ----------------------------------------------------------------

/** Shopping can earn awards too, and those can bring a new bug along. */
export type BuyResult = { ok: true; save: BugSave; awards: string[]; insects: string[] } | { ok: false; reason: 'owned' | 'poor' | 'locked' | 'unknown' };

export function buy(s: BugSave, id: string): BuyResult {
  const c = COSMETIC_BY_ID.get(id);
  if (!c) return { ok: false, reason: 'unknown' };
  if (s.owned.includes(id)) return { ok: false, reason: 'owned' };
  if (c.unlock.type !== 'shop') return { ok: false, reason: 'locked' };
  if (s.tokens < c.unlock.price) return { ok: false, reason: 'poor' };
  const next = structuredCloneSave(s);
  next.tokens -= c.unlock.price;
  next.owned = [...next.owned, id];
  const awards: string[] = [];
  const insects: string[] = [];
  // an award can unlock a bug, and a bug can complete an award, so repeat until nothing changes
  for (let pass = 0, any = true; any && pass < 6; pass++) {
    any = false;
    grantInsects(next, insects);
    grantCosmetics(next, []);
    for (const a of ACHIEVEMENTS) {
      if (next.achievements.includes(a.id) || !achievementMet(next, a.id)) continue;
      next.achievements = [...next.achievements, a.id];
      const tokens = a.tokens + addXp(next, next.selected, a.xp, []);
      next.tokens += tokens;
      next.lifetimeTokens += tokens;
      next.trainerXp += a.xp;
      awards.push(a.id);
      any = true;
    }
  }
  return { ok: true, save: next, awards, insects };
}

export function equip(s: BugSave, insectId: string, slot: CosmeticSlot, id: string | null): BugSave {
  const ins = s.insects[insectId];
  const sp = SPECIES_BY_ID.get(insectId);
  if (!ins || !sp) return s;
  if (id) {
    const c = COSMETIC_BY_ID.get(id);
    if (!c || c.slot !== slot || !s.owned.includes(id) || !fitsPlan(c, sp.art.plan)) return s;
  }
  const next = structuredCloneSave(s);
  if (id) next.insects[insectId].look[slot] = id;
  else delete next.insects[insectId].look[slot];
  return next;
}

export function chooseSkill(s: BugSave, insectId: string, rowLevel: number, option: 0 | 1): BugSave {
  const ins = s.insects[insectId];
  const sp = SPECIES_BY_ID.get(insectId);
  if (!ins || !sp) return s;
  const row = CLASSES[sp.cls].tree.find((r) => r.level === rowLevel);
  if (!row || ins.level < rowLevel) return s;
  const next = structuredCloneSave(s);
  next.insects[insectId].tree[rowLevel] = option;
  return next;
}

/** Has this bug reached a skill row the child hasn't picked from yet? */
export function skillWaiting(s: BugSave, insectId: string): boolean {
  const ins = s.insects[insectId];
  const sp = SPECIES_BY_ID.get(insectId);
  return !!ins && !!sp && CLASSES[sp.cls].tree.some((r) => ins.level >= r.level && ins.tree[r.level] === undefined);
}

/** Skills can be changed for free at any time. */
export function resetSkills(s: BugSave, insectId: string): BugSave {
  if (!s.insects[insectId]) return s;
  const next = structuredCloneSave(s);
  next.insects[insectId].tree = {};
  return next;
}

export function select(s: BugSave, insectId: string): BugSave {
  if (!s.insects[insectId] || s.selected === insectId) return s;
  return { ...s, selected: insectId };
}

export function markSeen(s: BugSave, insectId: string): BugSave {
  if (!s.fresh.includes(insectId)) return s;
  return { ...s, fresh: s.fresh.filter((x) => x !== insectId) };
}

/** Total XP an insect has earned (for progress bars). */
export function insectTotalXp(r: InsectRecord): number {
  return totalXpFor(r.level) + r.xp;
}

export const SPECIES_COUNT = SPECIES.length;
