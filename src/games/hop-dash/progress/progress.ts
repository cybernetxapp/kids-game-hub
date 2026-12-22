import type { GameSDK } from '@game-sdk';
import type { LevelDef } from '../engine/types';

/**
 * Hop Dash save data. Stored through `sdk.progress`, which the hub keeps separately for
 * every child profile, so each child has their own stars and unlocked levels.
 */
export interface LevelRecord {
  completed: boolean;
  /** Bit i set once star i has been collected in a finished run (any run). */
  stars: number;
  /** Most stars collected in a single finished run. */
  bestRunStars: number;
  /** Furthest progress reached, 0..100. */
  bestPercent: number;
  attempts: number;
  completions: number;
}

export interface HopDashSave {
  version: 1;
  levels: Record<string, LevelRecord>;
  easyMode: boolean;
  /** In-game toggles. They can only turn things OFF; the hub's settings always win. */
  musicOn: boolean;
  soundOn: boolean;
  /** Id of the character this child plays as (see render/character.ts). */
  character: string;
  /** Id of the hat being worn, or '' for none. */
  hat: string;
  /** Furthest distance in Endless Hop. */
  endlessBest: number;
}

export const EMPTY_RECORD: LevelRecord = {
  completed: false,
  stars: 0,
  bestRunStars: 0,
  bestPercent: 0,
  attempts: 0,
  completions: 0,
};

export function defaultSave(): HopDashSave {
  return { version: 1, levels: {}, easyMode: false, musicOn: true, soundOn: true, character: 'pip', hat: '', endlessBest: 0 };
}

const num = (v: unknown, min: number, max: number, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;

/** Reads saved data defensively: anything missing or malformed falls back to defaults. */
export function normalizeSave(raw: unknown): HopDashSave {
  const save = defaultSave();
  if (!raw || typeof raw !== 'object') return save;
  const r = raw as Partial<HopDashSave>;
  if (typeof r.easyMode === 'boolean') save.easyMode = r.easyMode;
  if (typeof r.musicOn === 'boolean') save.musicOn = r.musicOn;
  if (typeof r.soundOn === 'boolean') save.soundOn = r.soundOn;
  if (typeof r.character === 'string' && r.character.length < 40) save.character = r.character;
  if (typeof r.hat === 'string' && r.hat.length < 40) save.hat = r.hat;
  save.endlessBest = Math.floor(num(r.endlessBest, 0, 1e7));
  if (r.levels && typeof r.levels === 'object') {
    for (const [id, rec] of Object.entries(r.levels)) {
      if (!rec || typeof rec !== 'object') continue;
      const l = rec as Partial<LevelRecord>;
      save.levels[id] = {
        completed: l.completed === true,
        stars: num(l.stars, 0, 7) | 0,
        bestRunStars: num(l.bestRunStars, 0, 3) | 0,
        bestPercent: num(l.bestPercent, 0, 100),
        attempts: num(l.attempts, 0, 1e9) | 0,
        completions: num(l.completions, 0, 1e9) | 0,
      };
    }
  }
  return save;
}

export function loadSave(sdk: GameSDK): HopDashSave {
  try {
    return normalizeSave(sdk.progress.load());
  } catch {
    return defaultSave();
  }
}

export function writeSave(sdk: GameSDK, save: HopDashSave): boolean {
  return sdk.progress.save(save);
}

export function record(save: HopDashSave, levelId: string): LevelRecord {
  return save.levels[levelId] ?? EMPTY_RECORD;
}

export function starCount(mask: number): number {
  return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
}

/** Level 1 is always open; every other level opens when the one before it is completed. */
export function isUnlocked(save: HopDashSave, levels: readonly LevelDef[], index: number): boolean {
  if (index <= 0) return true;
  const prev = levels[index - 1];
  return !!prev && record(save, prev.id).completed;
}

/**
 * The level a child should play next: the first unlocked one not yet completed, then the first
 * with stars still to find, then level 1.
 */
export function nextLevelIndex(save: HopDashSave, levels: readonly LevelDef[]): number {
  const i = levels.findIndex((l, idx) => isUnlocked(save, levels, idx) && !record(save, l.id).completed);
  if (i !== -1) return i;
  return Math.max(
    0,
    levels.findIndex((l) => starCount(record(save, l.id).stars) < 3),
  );
}

/** Every level finished with every star. */
export function isPerfect(save: HopDashSave, levels: readonly LevelDef[]): boolean {
  return totalStars(save, levels) === levels.length * 3;
}

export function totalStars(save: HopDashSave, levels: readonly LevelDef[]): number {
  return levels.reduce((n, l) => n + starCount(record(save, l.id).stars), 0);
}

/** A run was left part-way: keep how far it got, without counting it as a try. */
export function recordProgress(save: HopDashSave, levelId: string, percent: number): HopDashSave {
  const prev = record(save, levelId);
  const best = Math.floor(percent);
  if (best <= prev.bestPercent) return save;
  return { ...save, levels: { ...save.levels, [levelId]: { ...prev, bestPercent: best } } };
}

/** A run ended without finishing. */
export function recordAttempt(save: HopDashSave, levelId: string, percent: number): HopDashSave {
  const prev = record(save, levelId);
  return {
    ...save,
    levels: {
      ...save.levels,
      [levelId]: { ...prev, attempts: prev.attempts + 1, bestPercent: Math.max(prev.bestPercent, Math.floor(percent)) },
    },
  };
}

export interface CompletionResult {
  save: HopDashSave;
  previous: LevelRecord;
  firstClear: boolean;
  newStars: number;
  newBest: boolean;
}

/** A run reached the finish line with `starsMask` collected. */
export function recordCompletion(save: HopDashSave, levelId: string, starsMask: number): CompletionResult {
  const previous = record(save, levelId);
  const runStars = starCount(starsMask);
  const merged = previous.stars | starsMask;
  const next: LevelRecord = {
    completed: true,
    stars: merged,
    bestRunStars: Math.max(previous.bestRunStars, runStars),
    bestPercent: 100,
    attempts: previous.attempts + 1,
    completions: previous.completions + 1,
  };
  return {
    save: { ...save, levels: { ...save.levels, [levelId]: next } },
    previous,
    firstClear: !previous.completed,
    newStars: starCount(merged) - starCount(previous.stars),
    newBest: runStars > previous.bestRunStars,
  };
}

/** Characters are earned by completing their level; starters (no `unlockLevel`) are always open. */
export function isCharacterUnlocked(save: HopDashSave, character: { unlockLevel?: string }): boolean {
  return !character.unlockLevel || record(save, character.unlockLevel).completed;
}

/**
 * The character to play as: the saved choice if it is unlocked, otherwise the first character.
 * (A save could name a character that no longer exists, or one that is somehow still locked.)
 */
export function activeCharacter<T extends { id: string; unlockLevel?: string }>(save: HopDashSave, characters: readonly T[]): T {
  const chosen = characters.find((c) => c.id === save.character);
  return chosen && isCharacterUnlocked(save, chosen) ? chosen : characters[0];
}

/** Hats are earned by the total number of stars collected. */
export function isHatUnlocked(stars: number, hat: { stars: number }): boolean {
  return stars >= hat.stars;
}

/** The hat to wear: the saved one if it has been earned, otherwise none (''). */
export function activeHat(save: HopDashSave, levels: readonly LevelDef[], hats: ReadonlyArray<{ id: string; stars: number }>): string {
  const hat = hats.find((h) => h.id === save.hat);
  return hat && isHatUnlocked(totalStars(save, levels), hat) ? hat.id : '';
}

/** Endless Hop opens once any level has been finished. */
export function isEndlessUnlocked(save: HopDashSave): boolean {
  return Object.values(save.levels).some((l) => l.completed);
}

export function recordEndless(save: HopDashSave, distance: number): HopDashSave {
  return distance > save.endlessBest ? { ...save, endlessBest: Math.floor(distance) } : save;
}

/** The character that completing `levelId` unlocks, if any. */
export function characterForLevel<T extends { unlockLevel?: string }>(characters: readonly T[], levelId: string): T | undefined {
  return characters.find((c) => c.unlockLevel === levelId);
}
