import { abilityById, type AbilityDef } from '../data/abilities';
import { CLASSES, type ClassDef, type SkillEffect, type SkillFlag, type Stats } from '../data/classes';
import type { OpponentDef } from '../data/opponents';
import type { SpeciesDef } from '../data/species';

/**
 * Pure game rules shared by the battle engine, the progression system and the interface:
 * level curve, stats at a level, which abilities are unlocked, and skill-tree effects.
 */

export const MAX_LEVEL = 40;

/** Level milestones. Shown on the insect screen so children know what's coming. */
export const MILESTONES: { level: number; text: string }[] = [
  { level: 1, text: 'Basic attack, heavy attack and dodge' },
  { level: 3, text: 'First special ability' },
  { level: 5, text: 'Defensive ability' },
  { level: 8, text: 'Choose a combat skill' },
  { level: 10, text: 'Second special ability' },
  { level: 15, text: 'Choose an ability upgrade' },
  { level: 20, text: 'Choose an elite power' },
  { level: 25, text: 'Golden Glory body colour' },
  { level: 30, text: 'Champion Aura and Champion Banner' },
  { level: 35, text: 'Starlight Trail' },
  { level: 40, text: 'Moonbeam Aura: a true Bug Legend' },
];

export const UNLOCK_LEVEL = { special1: 3, defense: 5, special2: 10 } as const;
export type AbilitySlot = keyof typeof UNLOCK_LEVEL;
export const ABILITY_SLOTS: AbilitySlot[] = ['special1', 'defense', 'special2'];

/** Two-player matches: a little more or less health, so every bug wins about as often (measured by simulation). */
export const VERSUS_EDGE: Record<string, number> = {
  'dung-beetle': 0.94,
  'meadow-grasshopper': 1.34,
  'honeybee': 0.65,
  'bombardier-beetle': 1.15,
  'leafcutter-ant': 0.82,
  'european-mantis': 1,
  'stag-beetle': 0.9,
  'damselfly': 1.6,
  'bumblebee': 0.87,
  'rhinoceros-beetle': 0.88,
  'orchid-mantis': 1.12,
  'weaver-ant': 0.94,
  'mason-bee': 1.02,
  'tiger-beetle': 0.6,
  'whirligig-beetle': 1.5,
  'bulldog-ant': 1,
  'emperor-dragonfly': 1.43,
  'devils-flower-mantis': 1.02,
  'hercules-beetle': 0.72,
  'swallowtail': 1.22,
  'stick-insect': 1.52,
  'pond-skater': 1.48,
  'cicada': 0.67,
  'mole-cricket': 0.94,
  'luna-moth': 1,
};

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return 50 + level * 24;
}

/** Total XP from level 1 to reach `level`. */
export function totalXpFor(level: number): number {
  let t = 0;
  for (let l = 1; l < level; l++) t += xpToNext(l);
  return t;
}

/** How much stronger each level is: +8% health/attack/defence per level. */
export function levelMult(level: number): number {
  return 1 + 0.08 * (Math.max(1, level) - 1);
}

/** Every chosen skill: row level → option index (0 or 1). */
export type TreeChoices = Record<number, 0 | 1>;

export function skillEffects(cls: ClassDef, level: number, tree: TreeChoices | undefined): SkillEffect[] {
  const out: SkillEffect[] = [];
  if (!tree) return out;
  for (const row of cls.tree) {
    const pick = tree[row.level];
    if (level >= row.level && (pick === 0 || pick === 1)) out.push(row.options[pick].effect);
  }
  return out;
}

export function skillFlags(effects: SkillEffect[]): Set<SkillFlag> {
  return new Set(effects.flatMap((e) => (e.flag ? [e.flag] : [])));
}

/** An ability with skill-tree upgrades applied. */
export function patchedAbility(base: AbilityDef, slot: AbilitySlot, effects: SkillEffect[]): AbilityDef {
  let a = { ...base };
  for (const e of effects) {
    if (e.target !== slot) continue;
    const next: AbilityDef = { ...a };
    for (const [k, m] of Object.entries(e.mul ?? {})) {
      const key = k as keyof AbilityDef;
      const v = next[key];
      if (typeof v === 'number') (next as unknown as Record<string, number>)[key] = v * (m as number);
    }
    for (const [k, add] of Object.entries(e.add ?? {})) {
      const key = k as keyof AbilityDef;
      const v = next[key];
      (next as unknown as Record<string, number>)[key] = (typeof v === 'number' ? v : 0) + (add as number);
    }
    a = next;
  }
  return a;
}

export interface Loadout {
  special1?: AbilityDef;
  defense?: AbilityDef;
  special2?: AbilityDef;
}

/** The abilities a playable insect has at a level. */
export function loadoutFor(sp: SpeciesDef, level: number, tree?: TreeChoices): Loadout {
  const p = sp.playable;
  if (!p) return {};
  const effects = skillEffects(CLASSES[sp.cls], level, tree);
  const out: Loadout = {};
  for (const slot of ABILITY_SLOTS) {
    if (level >= UNLOCK_LEVEL[slot]) out[slot] = patchedAbility(abilityById(p[slot]), slot, effects);
  }
  return out;
}

/** Stats of a playable insect at a level (before battle-time buffs). */
export function insectStats(sp: SpeciesDef, level: number, tree?: TreeChoices): Stats {
  const cls = CLASSES[sp.cls];
  const mods = sp.playable?.stats ?? {};
  const lm = levelMult(level);
  const flags = skillFlags(skillEffects(cls, level, tree));
  const b = cls.base;
  return {
    hp: Math.round(b.hp * (mods.hp ?? 1) * lm),
    atk: Math.round(b.atk * (mods.atk ?? 1) * lm * 10) / 10,
    def: Math.round(b.def * (mods.def ?? 1) * lm * 10) / 10,
    speed: b.speed * (mods.speed ?? 1) * (1 + 0.004 * (level - 1)) * (flags.has('featherlight') ? 1.15 : 1),
    atkSpeed: b.atkSpeed * (mods.atkSpeed ?? 1) * (flags.has('quickClaws') ? 1.15 : 1),
    mass: b.mass * (mods.mass ?? 1) * sp.size * sp.size,
  };
}

/**
 * Opponent stats. Opponents are a little weaker than a player insect of the same level
 * (they're computer-controlled and children are still learning), champions much tougher.
 */
export function opponentStats(o: OpponentDef, sp: SpeciesDef, level: number): Stats {
  const cls = CLASSES[sp.cls];
  const lm = levelMult(level);
  const b = cls.base;
  const champion = !!o.phases;
  return {
    hp: Math.round(b.hp * 0.6 * (o.hp ?? 1) * lm),
    atk: Math.round(b.atk * 0.56 * (o.atk ?? 1) * lm * 10) / 10,
    def: Math.round(b.def * 0.85 * lm * 10) / 10,
    speed: b.speed * (champion ? 0.88 : 0.9) * (sp.size > 1.3 ? 0.95 : 1),
    atkSpeed: b.atkSpeed * 0.75,
    mass: b.mass * sp.size * sp.size * (champion ? 2 : 1),
  };
}

/** A friendly power number for cards: roughly how strong an insect is overall. */
export function powerScore(s: Stats): number {
  return Math.round((s.hp / 10 + s.atk * 4 + s.def * 3) * (0.8 + s.speed * 0.05));
}

/** Trainer level from total XP ever earned (all insects together). */
export function trainerLevel(trainerXp: number): number {
  let lvl = 1;
  let need = 150;
  let xp = trainerXp;
  while (xp >= need && lvl < 99) {
    xp -= need;
    lvl++;
    need = 150 + lvl * 60;
  }
  return lvl;
}

export function trainerProgress(trainerXp: number): { level: number; into: number; need: number } {
  let lvl = 1;
  let need = 150;
  let xp = trainerXp;
  while (xp >= need && lvl < 99) {
    xp -= need;
    lvl++;
    need = 150 + lvl * 60;
  }
  return { level: lvl, into: xp, need };
}
