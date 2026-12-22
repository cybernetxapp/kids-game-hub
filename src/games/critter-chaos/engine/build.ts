import { ABILITIES, MAX_ABILITY_LEVEL, abilityById, baseStats, type AbilityId, type AbilityStats } from '../data/abilities';
import { LEVEL_DMG, LEVEL_HP, critterById, type CritterId } from '../data/critters';
import type { DifficultyDef } from '../data/difficulty';
import { PACE } from '../data/pace';
import { PASSIVES, PASSIVE_VALUES as V, maxPassiveLevel, type PassiveId } from '../data/passives';
import type { Rng } from './rng';

/** What the critter has collected this run: abilities, passive items, and the rules for choosing more. */

export const ABILITY_SLOTS = 5;
export const PASSIVE_SLOTS = 5;

export interface OwnedAbility {
  id: AbilityId;
  level: number;
  evolved: boolean;
}
export interface OwnedPassive {
  id: PassiveId;
  level: number;
}
export interface Build {
  abilities: OwnedAbility[];
  passives: OwnedPassive[];
}

export interface Stats {
  maxHp: number;
  speed: number;
  dmg: number;
  haste: number;
  area: number;
  amount: number;
  duration: number;
  pickup: number;
  xp: number;
  armour: number;
  crit: number;
  friend: number;
  boom: number;
  /** How much a hit slows a creature (0 = not at all). */
  chill: number;
  reach: number;
  ground: number;
  spark: number;
  push: number;
  regen: number;
}

export const passiveLevel = (b: Build, id: PassiveId): number => b.passives.find((p) => p.id === id)?.level ?? 0;

export function computeStats(critter: CritterId, critterLevel: number, diff: DifficultyDef, b: Build): Stats {
  const c = critterById(critter);
  const l = (id: PassiveId) => passiveLevel(b, id);
  const lv = critterLevel - 1;
  return {
    maxHp: c.hp + diff.hp + lv * LEVEL_HP + l('pearl') * V.pearlHp,
    speed: c.speed * (1 + l('boots') * V.boots),
    dmg: (c.dmg ?? 1) * (1 + lv * LEVEL_DMG) * (1 + l('power') * V.power),
    haste: (c.haste ?? 1) * (1 + l('wind') * V.wind),
    area: 1 + l('moon') * V.moon,
    amount: l('basket') * V.basket,
    duration: 1 + l('glow') * V.glow,
    pickup: 62 * (1 + l('clover') * V.clover),
    xp: diff.xp * (1 + l('golden') * V.golden),
    armour: (c.armour ?? 0) + l('pearl') * V.pearlArmour,
    crit: 0.03 + l('stardust') * V.stardust,
    friend: 1 + l('crown') * V.crown,
    boom: 1 + l('sap') * V.sap,
    chill: l('scarf') ? V.scarfBase + l('scarf') * V.scarf : 0,
    reach: 1 + l('twig') * V.twig,
    ground: 1 + l('cloud') * V.cloud,
    spark: l('jar') * V.jar,
    push: 1 + l('drumstick') * V.drumstick,
    regen: 0.35 + l('can') * V.can,
  };
}

const FRIENDS: readonly AbilityId[] = ['fairy', 'firefly'];
const BOOMS: readonly AbilityId[] = ['rainbow', 'star', 'mushroom', 'mine'];
/** Things that lie, stand or land on the ground. */
const GROUND: readonly AbilityId[] = ['star', 'mushroom', 'mine', 'puddle', 'sunflower'];
/** Things that fly or roll. */
const FLYERS: readonly AbilityId[] = ['acorn', 'fairy', 'berry', 'snowball', 'banana'];
/** The leaves, the rainbow and the drum are one big thing, so "one more" doesn't apply to them. */
const NO_EXTRA: readonly AbilityId[] = ['leaf', 'rainbow', 'drum', 'thunder'];

/** Final numbers for an ability, with every bonus included. */
export function effective(id: AbilityId, level: number, evolved: boolean, st: Stats): AbilityStats {
  const s = baseStats(abilityById(id), level, evolved);
  const boom = BOOMS.includes(id) ? st.boom : 1;
  s.dmg *= st.dmg * (FRIENDS.includes(id) ? st.friend : 1) * boom;
  s.cd /= st.haste;
  if (!NO_EXTRA.includes(id)) s.count += st.amount;
  s.area *= st.area * (1 + (boom - 1) * 0.6);
  if (id === 'bubble') s.dur /= st.haste;
  else s.dur *= st.duration;
  if (GROUND.includes(id)) s.area *= st.ground;
  if (FLYERS.includes(id)) {
    s.dur *= st.reach;
    s.speed *= st.reach;
  }
  // an extra cloud would be a lot: one more jump instead
  if (id === 'thunder') s.bounce += st.amount;
  if (id === 'mushroom') s.bounce += Math.floor((st.duration - 1) * 4);
  return s;
}

/** Abilities that are ready to evolve: full power, and the matching helper item. */
export function evolvable(b: Build): AbilityId[] {
  return b.abilities.filter((a) => !a.evolved && a.level >= MAX_ABILITY_LEVEL && passiveLevel(b, abilityById(a.id).evo.needs) > 0).map((a) => a.id);
}

export type Card =
  | { kind: 'ability'; id: AbilityId; level: number; isNew: boolean; /** Part of an evolution recipe you're building. */ combo: boolean }
  | { kind: 'passive'; id: PassiveId; level: number; isNew: boolean; combo: boolean }
  | { kind: 'snack' }
  | { kind: 'coins' };

const ABILITY_FOR_PASSIVE = new Map<PassiveId, AbilityId>(ABILITIES.map((a) => [a.evo.needs, a.id]));
export const abilityForPassive = (id: PassiveId): AbilityId | undefined => ABILITY_FOR_PASSIVE.get(id);

/** Every card that would do something right now, with how likely it should be. */
export function possibleCards(b: Build, unlocked: readonly AbilityId[]): { card: Card; w: number }[] {
  const out: { card: Card; w: number }[] = [];
  const owned = new Map(b.abilities.map((a) => [a.id, a]));
  const hasPassive = (id: PassiveId) => passiveLevel(b, id) > 0;
  // However many powers a child has unlocked, "something new" turns up about as often.
  const fresh = ABILITIES.filter((d) => !owned.has(d.id) && unlocked.includes(d.id)).length;
  const few = Math.min(1, 6 / Math.max(1, fresh));
  for (const def of ABILITIES) {
    const have = owned.get(def.id);
    const combo = hasPassive(def.evo.needs);
    if (have) {
      if (have.evolved || have.level >= MAX_ABILITY_LEVEL) continue;
      out.push({ card: { kind: 'ability', id: def.id, level: have.level + 1, isNew: false, combo }, w: 12 + have.level * 2 + (combo ? 4 : 0) });
    } else if (b.abilities.length < ABILITY_SLOTS && unlocked.includes(def.id)) {
      out.push({ card: { kind: 'ability', id: def.id, level: 1, isNew: true, combo }, w: (b.abilities.length < 3 ? 13 : combo ? 9 : 6) * few });
    }
  }
  for (const def of PASSIVES) {
    const level = passiveLevel(b, def.id);
    const partner = ABILITY_FOR_PASSIVE.get(def.id);
    const p = partner ? owned.get(partner) : undefined;
    const combo = !!p && !p.evolved;
    if (level >= maxPassiveLevel(def.id) || !helps(b, def.id)) continue;
    if (level > 0) out.push({ card: { kind: 'passive', id: def.id, level: level + 1, isNew: false, combo: false }, w: 7 });
    else if (b.passives.length < PASSIVE_SLOTS) out.push({ card: { kind: 'passive', id: def.id, level: 1, isNew: true, combo }, w: combo ? (p!.level >= MAX_ABILITY_LEVEL ? 34 : 12 + p!.level * 2) : 2.6 });
  }
  return out;
}

/** Helper items that only help some powers. The others are useful to everybody. */
const ONLY_HELPS: Partial<Record<PassiveId, (id: AbilityId) => boolean>> = {
  crown: (id) => FRIENDS.includes(id),
  sap: (id) => BOOMS.includes(id),
  cloud: (id) => GROUND.includes(id),
  twig: (id) => FLYERS.includes(id),
  basket: (id) => id === 'thunder' || !NO_EXTRA.includes(id),
};
/** Would this helper item do anything for the powers in this build? */
export function helps(b: Build, id: PassiveId): boolean {
  const only = ONLY_HELPS[id];
  return !only || b.abilities.some((a) => only(a.id));
}

const keyOf = (c: Card) => (c.kind === 'ability' || c.kind === 'passive' ? `${c.kind}:${c.id}` : c.kind);

/**
 * Deals `n` different cards. There is always an attack card while one is possible, and the first
 * few level-ups always include something brand new, so every choice is worth making.
 */
export function dealCards(b: Build, unlocked: readonly AbilityId[], rng: Rng, n = 3, avoid: readonly Card[] = []): Card[] {
  let pool = possibleCards(b, unlocked);
  const skip = new Set(avoid.map(keyOf));
  const fresh = pool.filter((p) => !skip.has(keyOf(p.card)));
  if (fresh.length >= n) pool = fresh;
  const cards: Card[] = [];
  const take = (filter: (c: Card) => boolean) => {
    const list = pool.filter((p) => filter(p.card) && !cards.includes(p.card));
    if (list.length) cards.push(rng.weighted(list, (p) => p.w).card);
  };
  take((c) => c.kind === 'ability');
  if (b.abilities.length < 3) take((c) => c.kind === 'ability' && c.isNew);
  while (cards.length < n && cards.length < pool.length) take(() => true);
  if (cards.length < n) cards.push({ kind: 'snack' });
  if (cards.length < n) cards.push({ kind: 'coins' });
  // shuffle so the attack card isn't always first
  for (let i = cards.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** Adds a card to the build (changes `b`). Snacks and coins are handled by the run itself. */
export function applyCard(b: Build, card: Card): void {
  if (card.kind === 'ability') {
    const have = b.abilities.find((a) => a.id === card.id);
    if (have) have.level = Math.min(MAX_ABILITY_LEVEL, have.level + 1);
    else if (b.abilities.length < ABILITY_SLOTS) b.abilities.push({ id: card.id, level: 1, evolved: false });
  } else if (card.kind === 'passive') {
    const have = b.passives.find((p) => p.id === card.id);
    if (have) have.level = Math.min(maxPassiveLevel(card.id), have.level + 1);
    else if (b.passives.length < PASSIVE_SLOTS) b.passives.push({ id: card.id, level: 1 });
  }
}

export interface ChestReward {
  evolve: AbilityId | null;
  cards: Card[];
  coins: number;
}

/**
 * What's in the box? An evolution if one is ready, otherwise upgrades for things you own.
 * `canEvolve` is false while it is too early for the next evolution.
 */
export function rollChest(b: Build, rng: Rng, tier: number, canEvolve = true): ChestReward {
  const ready = canEvolve ? evolvable(b) : [];
  const coins = (tier > 0 ? PACE.bossChestCoins : PACE.chestCoins) + rng.int(6);
  if (ready.length) return { evolve: rng.pick(ready), cards: [], coins };
  const want = tier > 0 ? PACE.bossChest : PACE.chest;
  const copy: Build = { abilities: b.abilities.map((a) => ({ ...a })), passives: b.passives.map((p) => ({ ...p })) };
  const cards: Card[] = [];
  for (let i = 0; i < want; i++) {
    const pool = possibleCards(copy, []).filter((p) => p.card.kind === 'ability' || (p.card.kind === 'passive' && !p.card.isNew));
    if (!pool.length) break;
    const card = rng.weighted(pool, (p) => p.w).card;
    applyCard(copy, card);
    cards.push(card);
  }
  return { evolve: null, cards, coins: cards.length ? coins : coins + 25 };
}
