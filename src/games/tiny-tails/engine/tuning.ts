import type { LifePace, Stage } from './types';
import { HOUR, MINUTE } from './clock';

/**
 * Every number that controls how fast a pet's life moves. Rates are per REAL hour.
 *
 * Balanced so that:
 *  - a pet checked on morning and evening (a school day) stays healthy, if a little hungry;
 *  - a weekend away leaves a hungry, messy, poorly pet that recovers with care;
 *  - in Classic Mode a pet left completely alone for roughly two and a half days or more can
 *    pass away. Time on its own never harms a pet: only unmet needs do.
 */
export const TUNING = {
  /** Simulation step for short gaps, and for longer ones. */
  fineStepMs: MINUTE,
  coarseStepMs: 5 * MINUTE,
  coarseAfterMs: 6 * HOUR,
  /** Beyond this, the pet's state has long since settled; only age keeps advancing. */
  maxSimMs: 120 * 24 * HOUR,
  /** Clock jumped backwards by more than this: assume the device clock was reset. */
  clockResetMs: 6 * HOUR,

  hunger: { awake: 6, asleep: 2 },
  boredom: { awake: 4.8, asleep: 0.6, hungry: 2, dirty: 1, sick: 2, lightsOnAsleep: 0.5 },
  energy: { awake: 6, night: 12, nap: 30, lightsOnFactor: 0.6 },
  hygiene: { base: 1, perPoop: 2 },
  poop: { everyHours: 4, babyEveryHours: 2.5, asleepFactor: 0.25, maxPoops: 8 },
  germs: { perPoopFrom2: 0.35, starving: 0.6, dirty: 0.5, sad: 0.3, lightsOnAsleep: 0.1, recover: 0.4, sickAt: 8 },
  sick: { worseAfterHours: 16, sadPerHour: 2, tiredPerHour: 2 },
  health: {
    starving: 1.4,
    veryHungry: 0.4,
    sick1: 0.7,
    sick2: 1.4,
    sad: 0.3,
    filthy: 0.3,
    asleepFactor: 0.6,
    recover: 2,
    gentleFloor: 10,
    gentleWakeAt: 30,
  },
  calls: {
    /** Minutes an unanswered call may last before it counts as a care mistake. */
    graceMinutes: { hungry: 15, sad: 15, sick: 60, lights: 30 } as Record<string, number>,
    /** If still unanswered this long after counting, it counts again. */
    repeatHours: 4,
    hungryBelow: 25,
    sadBelow: 25,
    tiredBelow: 20,
    attentionLastsMinutes: 30,
    mischiefLastsMinutes: 45,
  },
  /** Friendship earned at full value: at most `freshMax` at once, refilling every hour. Beyond that each bit of care still counts a little. */
  bond: { freshMax: 12, freshPerHour: 1.5, extra: 0.1 },
  /** From this local hour a pet can be tucked in for the whole night, before its own bedtime. */
  eveningFrom: 18,
  /** Bond drifts down very slowly, never below a level already reached. */
  bondDriftPerHour: 0.02,
  weightDriftPerHour: 0.15,
  snackDecayPerHour: 1.5,
  snackAche: 5,
};

/** Hours each stage lasts at the normal pace. Seniors live on until something else happens. */
const STAGE_HOURS: Record<Exclude<Stage, 'senior'>, number> = {
  egg: 1 / 60,
  baby: 2,
  child: 24,
  teen: 48,
  adult: 168,
};

/** Age (ms) at which each stage starts. */
export function stageStarts(pace: LifePace): Record<Stage, number> {
  const k = pace === 'relaxed' ? 2 : 1;
  const egg = STAGE_HOURS.egg * HOUR;
  const baby = egg + STAGE_HOURS.baby * HOUR * k;
  const child = baby + STAGE_HOURS.child * HOUR * k;
  const teen = child + STAGE_HOURS.teen * HOUR * k;
  const adult = teen + STAGE_HOURS.adult * HOUR * k;
  return { egg: 0, baby: egg, child: baby, teen: child, adult: teen, senior: adult };
}

export function stageForAge(ageMs: number, pace: LifePace): Stage {
  const s = stageStarts(pace);
  if (ageMs >= s.senior) return 'senior';
  if (ageMs >= s.adult) return 'adult';
  if (ageMs >= s.teen) return 'teen';
  if (ageMs >= s.child) return 'child';
  if (ageMs >= s.baby) return 'baby';
  return 'egg';
}

/** How fast needs change at each stage (babies need care more often). */
export const STAGE_RATES: Record<Stage, { hunger: number; boredom: number; tire: number; poop: number }> = {
  egg: { hunger: 0, boredom: 0, tire: 0, poop: 0 },
  baby: { hunger: 1.5, boredom: 1.3, tire: 1.8, poop: 1 },
  child: { hunger: 1.15, boredom: 1.1, tire: 1.1, poop: 1 },
  teen: { hunger: 1.05, boredom: 1.05, tire: 1, poop: 1 },
  adult: { hunger: 1, boredom: 1, tire: 1, poop: 1 },
  senior: { hunger: 0.9, boredom: 0.9, tire: 1.15, poop: 0.9 },
};
