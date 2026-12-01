import { HOUR, type Clock } from './clock';
import { bed, clean, feed, medicine, newPet, play, teach, toggleLights, type PlayKind } from './actions';
import { advance, isBedtime, type SimEnv, type SimEvent } from './sim';
import type { PetState } from './types';

/**
 * Scripted carers for long-term tests and balancing. Each visit advances the pet to the visit
 * time (exactly like opening the game), then does what that kind of carer would do.
 */

export interface Visit {
  /** Feed until full, clean, medicine, teach, lights, play `plays` times. */
  plays?: number;
  feed?: boolean;
  clean?: boolean;
  medicine?: boolean;
  teach?: boolean;
  lights?: boolean;
  bedtime?: boolean;
  playKind?: PlayKind;
  /** Gently wake the pet if it is early morning. */
  wake?: boolean;
}

export const FULL_VISIT: Visit = { plays: 1, feed: true, clean: true, medicine: true, teach: true, lights: true, bedtime: true };

export function careVisit(pet: PetState, now: number, env: SimEnv, v: Visit = FULL_VISIT): PetState {
  let p = pet;
  if (p.passed || p.stage === 'egg') return p;
  if (v.wake && p.asleep) p = bed(p, now, env).pet;
  if (v.medicine) for (let i = 0; i < 3 && p.sick; i++) p = medicine(p).pet;
  if (v.clean) p = clean(p).pet;
  if (v.teach && p.mischief) p = teach(p).pet;
  if (v.feed) for (let i = 0; i < 4 && p.needs.fullness < 85; i++) p = feed(p, 'yum-bowl').pet;
  for (let i = 0; i < (v.plays ?? 0); i++) p = play(p, v.playKind ?? 'ball').pet;
  if (v.feed && p.needs.happy < 60) p = feed(p, 'apple').pet;
  const night = isBedtime(p, env.clock.local(now).hour);
  if (v.bedtime && !p.asleep && (night || p.needs.energy < 40)) p = bed(p, now, env).pet;
  if (v.lights && p.asleep && p.lightsOn) p = toggleLights(p, now).pet;
  return p;
}

export interface RunLog {
  pet: PetState;
  events: SimEvent[];
}

/**
 * Advance from the pet's current time to `end`, visiting at every time `visitAt` returns true
 * for (checked every `everyMs`).
 */
export function runCare(pet: PetState, end: number, env: SimEnv, plan: { everyMs: number; visitAt: (t: number, clock: Clock) => Visit | null }): RunLog {
  let p = pet;
  const events: SimEvent[] = [];
  let t = p.lastUpdatedAt;
  while (t < end && !p.passed) {
    t = Math.min(end, t + plan.everyMs);
    const r = advance(p, t, env);
    p = r.pet;
    events.push(...r.events);
    const v = plan.visitAt(t, env.clock);
    if (v) p = careVisit(p, t, env, v);
  }
  if (p.lastUpdatedAt < end) {
    const r = advance(p, end, env);
    p = r.pet;
    events.push(...r.events);
  }
  return { pet: p, events };
}

/** A fresh pet that has already hatched (so tests start with a baby). */
export function hatchedPet(species: string, start: number, env: SimEnv, seed = 1): PetState {
  const egg = newPet({ id: 'test', species, name: 'Tester', look: { palette: 0, pattern: 'none', eyes: 'round' }, now: start, seed });
  return advance(egg, start + 2 * 60_000, env).pet;
}

/** Visit plans. Hours are local hours. */
export const PLANS = {
  /** Checks in every 2 hours from 7am to 9pm and does everything. */
  perfect: (extra: Partial<Visit> = {}) => ({
    everyMs: HOUR,
    visitAt: (t: number, c: Clock) => {
      const h = Math.floor(c.local(t).hour);
      return h >= 7 && h <= 21 && h % 2 === 1 ? { ...FULL_VISIT, ...extra } : null;
    },
  }),
  /** Morning (7:30) and evening (18:00 + bedtime) like a school day. */
  schoolDay: (extra: Partial<Visit> = {}) => ({
    everyMs: HOUR / 2,
    visitAt: (t: number, c: Clock) => {
      const h = c.local(t).hour;
      const near = (x: number) => h >= x && h < x + 0.5;
      if (near(7.5)) return { ...FULL_VISIT, wake: true, ...extra };
      return near(18) || near(20.5) ? { ...FULL_VISIT, ...extra } : null;
    },
  }),
  /** Once a day in the evening, feeding only. */
  forgetful: {
    everyMs: HOUR,
    visitAt: (t: number, c: Clock) => (Math.floor(c.local(t).hour) === 18 ? { feed: true, plays: 1 } : null),
  },
  never: { everyMs: 6 * HOUR, visitAt: () => null },
};
