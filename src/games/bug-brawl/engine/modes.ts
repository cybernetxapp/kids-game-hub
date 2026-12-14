import { ARENAS } from '../data/arenas';
import { OPPONENTS, type OpponentDef } from '../data/opponents';
import { PLAYABLE_IDS, SPECIES_BY_ID } from '../data/species';
import { openArenas, type BugSave } from '../progress/save';
import type { BattleResultSummary, BattleSetup, FighterSetup } from './battle';
import type { DerbySetup } from './derby';
import { mulberry32 } from './rng';

/**
 * The other ways to play: Bug Buddies, two players on one screen, Beanstalk Climb and Dung Ball
 * Derby. Each function turns a child's save into a ready-to-start game; the battle engine itself
 * only knows about "a buddy", "a rival" and "waves that never end".
 */

/** Both bugs in a two-player match fight at this level, so nobody has a head start. */
export const VERSUS_LEVEL = 20;
/** Every fifth leaf of the beanstalk is a little tougher. */
const BIG_LEAF = 5;

const pick = <T>(rng: () => number, list: T[]): T => list[Math.floor(rng() * list.length) % list.length];
const foeSetup = (o: OpponentDef, level: number): FighterSetup => ({ species: o.species, level: Math.max(1, Math.round(level)), opponent: o.id });

/** Ordinary opponents this child has met (a few easy ones when they're just starting). */
function metOpponents(s: BugSave): OpponentDef[] {
  const met = OPPONENTS.filter((o) => !o.phases && o.personality !== 'dummy' && s.seen.includes(o.species));
  const easy = OPPONENTS.filter((o) => ['garden-ant', 'ladybird', 'field-cricket'].includes(o.id) && !met.includes(o));
  return met.length >= 4 ? met : [...met, ...easy];
}

const me = (s: BugSave, id: string): FighterSetup => {
  const ins = s.insects[id];
  return { species: id, level: ins.level, tree: ins.tree, look: ins.look };
};

/** Bug Buddies: three rounds against bugs you've met, with a buddy to swap in. */
export function buddySetup(s: BugSave, buddy: string, seed: number): BattleSetup {
  const rng = mulberry32(seed);
  const level = (s.insects[s.selected].level + s.insects[buddy].level) / 2;
  const pool = metOpponents(s);
  const one = () => foeSetup(pick(rng, pool), level - 1 + Math.floor(rng() * 2));
  const champs = OPPONENTS.filter((o) => o.phases && s.bosses.includes(o.id));
  const waves = [[one()], [one(), one()], champs.length && rng() < 0.4 ? [foeSetup(pick(rng, champs), level - 1)] : [one(), one()]];
  return { arena: pick(rng, openArenas(s)).id, player: me(s, s.selected), buddy: me(s, buddy), waves, easy: s.easy, seed, waveHeal: 0.25, foeHp: 0.8 };
}

/** Bugs both players can pick: everyone on the team, plus a few friendly visitors to borrow. */
export function versusBugs(s: BugSave): string[] {
  const guests = ['dung-beetle', 'meadow-grasshopper', 'honeybee', 'european-mantis', 'damselfly', 'leafcutter-ant'];
  return PLAYABLE_IDS.filter((id) => s.insects[id] || guests.includes(id));
}

/** Two players: a friendly match on even terms. */
export function versusSetup(s: BugSave, one: string, two: string, arena: string, seed: number): BattleSetup {
  const bug = (id: string): FighterSetup => ({ species: id, level: VERSUS_LEVEL, tree: { 8: 0, 15: 0, 20: 0, ...(s.insects[id]?.tree ?? {}) }, look: s.insects[id]?.look });
  return { arena, player: bug(one), rival: bug(two), waves: [], easy: false, seed };
}

/** Beanstalk Climb: one quick fight per leaf, a touch harder each time, for ever. */
export function climbSetup(s: BugSave, seed: number): BattleSetup {
  const base = s.insects[s.selected].level;
  const pool = metOpponents(s);
  const champs = OPPONENTS.filter((o) => o.phases && s.bosses.includes(o.id));
  let last = '';
  return {
    arena: 'beanstalk',
    player: me(s, s.selected),
    waves: [],
    endless: (wave) => {
      const rng = mulberry32(seed + wave * 7919);
      const leaf = wave + 1;
      // starts gently below your level and creeps up; after a while nobody can keep going
      const level = Math.max(1, base - Math.min(5, base * 0.3) + wave * 0.35);
      if (leaf % (BIG_LEAF * 2) === 0 && champs.length) return [foeSetup(pick(rng, champs), level - 4)];
      const a = pick(rng, pool.length > 1 ? pool.filter((o) => o.id !== last) : pool);
      last = a.id;
      return leaf % BIG_LEAF === 0 ? [foeSetup(a, level - 2), foeSetup(pick(rng, pool), level - 2)] : [foeSetup(a, level)];
    },
    foeHp: 0.3,
    foeAtk: (wave) => 0.8 + wave * 0.1 + wave * wave * 0.012,
    waveHeal: 0.06,
    easy: s.easy,
    seed,
  };
}

export const derbyTracks = (s: BugSave) => openArenas(s);

export function derbySetup(s: BugSave, track: string, seed: number): DerbySetup {
  const rng = mulberry32(seed);
  const names = [...new Set([...PLAYABLE_IDS.slice(0, 6), ...s.seen.filter((id) => SPECIES_BY_ID.get(id) && !SPECIES_BY_ID.get(id)!.champion)])].filter((id) => id !== s.selected);
  const rivals: DerbySetup['rivals'] = [];
  while (rivals.length < 3 && names.length) {
    const [id] = names.splice(Math.floor(rng() * names.length), 1);
    rivals.push({ species: id, name: SPECIES_BY_ID.get(id)!.name });
  }
  return { track: ARENAS.some((a) => a.id === track) ? track : 'garden', seed, player: s.selected, rivals, easy: s.easy };
}

/** The derby isn't a battle, but rewards are worked out from the same summary. */
export const noBattle = (win: boolean): BattleResultSummary => ({
  win,
  hpLeft: 1,
  stats: { damageDealt: 0, damageTaken: 0, maxHit: 0, finishers: 0, dodges: 0, helpers: 0, healed: 0, abilities: 0, time: 0 },
  met: [],
  defeated: [],
  waves: 0,
});
