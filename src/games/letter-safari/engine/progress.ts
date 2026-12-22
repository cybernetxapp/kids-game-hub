import { ANIMALS, ANIMAL_BY_LETTER } from '../data/animals';
import { ENVIRONMENTS, type EnvironmentDef } from '../data/environments';
import { CAMP_ITEMS } from '../data/rewards';
import { PHONICS_STAGES } from '../data/sequence';
import { LETTERS } from '../data/letters';
import type { SafariSave } from './types';

/**
 * Progression and rewards. Pure functions over the save, so they are easy to test.
 *
 * - Stars: 1 to 3 per mission or trail stage (best result kept, so replaying never loses any),
 *   plus stars from practice trips. Finishing always earns at least one star.
 * - Environments open after a few missions in the previous one (never all of them).
 * - Camp treasures unlock at star totals and when an environment is complete. Stars are never spent.
 */

/** Children unlock the Sound Trail by discovering this many animals. */
export const TRAIL_UNLOCK_ANIMALS = 6;

export function defaultSave(): SafariSave {
  return {
    v: 1,
    explorer: null,
    difficulty: 'standard',
    slow: false,
    openAll: false,
    missions: {},
    trail: {},
    practiceStars: 0,
    discovered: [],
    unseenAnimals: [],
    skills: {},
    words: {},
    confusions: {},
    camp: { placed: { '1': 'tent' }, seen: ['tent'] },
    active: null,
    sessions: 0,
    totalAnswers: 0,
    firstTryAnswers: 0,
  };
}

/** Stars for a run from its per-step results (1 = right first time). Never below 1. */
export function starsFor(results: number[]): number {
  if (!results.length) return 3;
  const ratio = results.reduce((a, b) => a + b, 0) / results.length;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

export function totalStars(save: SafariSave): number {
  const m = Object.values(save.missions).reduce((a, r) => a + r.best, 0);
  const t = Object.values(save.trail).reduce((a, r) => a + r.best, 0);
  return m + t + save.practiceStars;
}

export function missionsDoneIn(save: SafariSave, env: EnvironmentDef): number {
  return env.letters.filter((l) => save.missions[l]).length;
}

export function envUnlocked(save: SafariSave, envId: string): boolean {
  const i = ENVIRONMENTS.findIndex((e) => e.id === envId);
  if (i <= 0 || save.openAll) return true;
  const env = ENVIRONMENTS[i];
  return missionsDoneIn(save, ENVIRONMENTS[i - 1]) >= env.unlockAfter && envUnlocked(save, ENVIRONMENTS[i - 1].id);
}

export function envComplete(save: SafariSave, env: EnvironmentDef): boolean {
  return env.letters.every((l) => save.missions[l]);
}

export function trailUnlocked(save: SafariSave): boolean {
  return save.openAll || save.discovered.length >= TRAIL_UNLOCK_ANIMALS;
}

/** A stage opens once the one before it has been played through once (no perfect score needed). */
export function stageUnlocked(save: SafariSave, index: number): boolean {
  const stage = PHONICS_STAGES[index];
  if (!stage || stage.future) return false;
  if (!trailUnlocked(save)) return false;
  if (index === 0 || save.openAll) return true;
  return !!save.trail[PHONICS_STAGES[index - 1].id];
}

export function campItemUnlocked(save: SafariSave, itemId: string): boolean {
  const item = CAMP_ITEMS.find((c) => c.id === itemId);
  if (!item) return false;
  if (item.environment) {
    const env = ENVIRONMENTS.find((e) => e.id === item.environment);
    return !!env && envComplete(save, env);
  }
  return totalStars(save) >= item.stars;
}

export function unlockedCampItems(save: SafariSave): string[] {
  return CAMP_ITEMS.filter((c) => campItemUnlocked(save, c.id)).map((c) => c.id);
}

export function newCampItems(save: SafariSave): string[] {
  return unlockedCampItems(save).filter((id) => !save.camp.seen.includes(id));
}

/** The next treasure that stars will unlock, and how many more are needed. Null when all are won. */
export function nextTreasure(save: SafariSave): { id: string; need: number } | null {
  const stars = totalStars(save);
  const item = CAMP_ITEMS.find((c) => !c.environment && c.stars > stars);
  return item ? { id: item.id, need: item.stars - stars } : null;
}

export interface RunOutcome {
  stars: number;
  /** Improvement in the best result (what was added to the star total). */
  starsGained: number;
  newAnimal: string | null;
  envUnlocked: string | null;
  envCompleted: string | null;
  /** This run opened the Sound Trail. */
  trailOpened: boolean;
  /** This run found the last of the 26 animals. */
  allFound: boolean;
  newCampItems: string[];
}

function snapshot(save: SafariSave) {
  return {
    envs: ENVIRONMENTS.filter((e) => envUnlocked(save, e.id)).map((e) => e.id),
    done: ENVIRONMENTS.filter((e) => envComplete(save, e)).map((e) => e.id),
    items: unlockedCampItems(save),
    trail: trailUnlocked(save),
  };
}

/** Applies the end of a letter mission: stars, discovery, unlocks. Mutates `save`. */
export function completeMission(save: SafariSave, letterId: string, results: number[]): RunOutcome {
  const before = snapshot(save);
  const stars = starsFor(results);
  const prev = save.missions[letterId];
  const best = Math.max(prev?.best ?? 0, stars);
  save.missions[letterId] = { best, plays: (prev?.plays ?? 0) + 1 };
  let newAnimal: string | null = null;
  const animal = ANIMAL_BY_LETTER[letterId];
  if (animal && !save.discovered.includes(animal.id)) {
    save.discovered.push(animal.id);
    save.unseenAnimals.push(animal.id);
    newAnimal = animal.id;
  }
  return finish(save, before, stars, best - (prev?.best ?? 0), newAnimal);
}

export function completeTrailStage(save: SafariSave, stageId: string, results: number[]): RunOutcome {
  const before = snapshot(save);
  const stars = starsFor(results);
  const prev = save.trail[stageId];
  const best = Math.max(prev?.best ?? 0, stars);
  save.trail[stageId] = { best, plays: (prev?.plays ?? 0) + 1 };
  return finish(save, before, stars, best - (prev?.best ?? 0), null);
}

/** Practice trips always add stars (one or two): practising is never wasted. A perfect trip still shows three. */
export function completePractice(save: SafariSave, results: number[]): RunOutcome {
  const before = snapshot(save);
  const gained = results.length >= 4 ? Math.min(2, starsFor(results)) : 1;
  save.practiceStars += gained;
  return finish(save, before, starsFor(results), gained, null);
}

function finish(save: SafariSave, before: ReturnType<typeof snapshot>, stars: number, gained: number, newAnimal: string | null): RunOutcome {
  const after = snapshot(save);
  return {
    stars,
    starsGained: gained,
    newAnimal,
    envUnlocked: after.envs.find((e) => !before.envs.includes(e)) ?? null,
    envCompleted: after.done.find((e) => !before.done.includes(e)) ?? null,
    trailOpened: after.trail && !before.trail,
    allFound: !!newAnimal && save.discovered.length === ANIMALS.length,
    newCampItems: after.items.filter((i) => !before.items.includes(i)),
  };
}

/** Summary used by the map and progress screens. */
export function overview(save: SafariSave) {
  return {
    stars: totalStars(save),
    animals: save.discovered.length,
    animalsTotal: ANIMALS.length,
    missions: Object.keys(save.missions).length,
    lettersTotal: LETTERS.length,
  };
}
