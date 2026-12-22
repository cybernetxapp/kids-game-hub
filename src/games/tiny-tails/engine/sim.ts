import { personalityMods, speciesById } from '../data/species';
import { HOUR, MINUTE, inWindow, type Clock } from './clock';
import { chooseForm } from './evolution';
import { STAGE_RATES, TUNING as T, stageForAge } from './tuning';
import type { CallKind, CareMode, LifePace, MischiefKind, PetState, Stage, StageCare } from './types';

/**
 * The real-time life simulation.
 *
 * `advance(pet, now, env)` moves a pet from `pet.lastUpdatedAt` to `now` in small fixed steps
 * using only arithmetic, so a few weeks away takes a few milliseconds and never needs the game
 * to be running. It is deterministic: the same pet, times and clock always give the same result
 * (randomness comes from a seed stored in the pet).
 *
 * Absolute time drives every need, age and illness. Local time is only asked "is it night?".
 * `lastUpdatedAt` moves forward to `now` afterwards, so the same interval is never simulated twice.
 */

export interface SimEnv {
  clock: Clock;
  mode: CareMode;
  pace: LifePace;
}

export type SimEvent =
  | { t: number; type: 'hatch' }
  | { t: number; type: 'grow'; stage: Stage; form: PetState['form']; why?: string }
  | { t: number; type: 'sleep'; kind: 'night' | 'nap' }
  | { t: number; type: 'wake' }
  | { t: number; type: 'poop' }
  | { t: number; type: 'sick'; level: 1 | 2 }
  | { t: number; type: 'call'; kind: CallKind }
  | { t: number; type: 'mistake'; kind: CallKind }
  | { t: number; type: 'mischief'; kind: MischiefKind }
  | { t: number; type: 'lights-back-on' }
  | { t: number; type: 'weak' }
  | { t: number; type: 'passed'; cause: 'neglect' | 'illness' };

export interface AdvanceResult {
  pet: PetState;
  events: SimEvent[];
  /** Absolute ms actually simulated. */
  simulatedMs: number;
}

const clamp = (v: number, lo = 0, hi = 100) => (v < lo ? lo : v > hi ? hi : v);

// ---- Deterministic random (mulberry32) --------------------------------------------------------

export function nextRandom(pet: PetState): number {
  let t = (pet.rng = (pet.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function between(pet: PetState, [a, b]: [number, number]) {
  return a + (b - a) * nextRandom(pet);
}

// ---- Helpers shared with actions and the UI ---------------------------------------------------

export function emptyCare(): StageCare {
  return { hours: 0, careSum: 0, mistakes: 0, plays: 0, sleepGood: 0, sleepTotal: 0, taught: 0, missedTeach: 0 };
}

export function bondLevel(bond: number): number {
  return Math.min(5, Math.floor(bond / 20));
}

/** Whether the pet's own schedule says it should be asleep at this local hour. */
export function isBedtime(pet: PetState, hour: number): boolean {
  if (pet.stage === 'egg' || pet.stage === 'baby') return false;
  const sp = speciesById(pet.species);
  const bed = pet.stage === 'senior' ? sp.sleep.bed - 0.5 : sp.sleep.bed;
  return inWindow(hour, bed, sp.sleep.wake);
}

/**
 * The evening before the pet's own bedtime. It can be tucked in for the night from now on, so a
 * young child who goes to bed first can still turn the light off for a late-night pet.
 */
export function isEvening(pet: PetState, hour: number): boolean {
  return pet.stage !== 'egg' && pet.stage !== 'baby' && hour >= T.eveningFrom && !isBedtime(pet, hour);
}

/** Woken up in the last 2 hours before its wake time: it stays up (it is morning). */
function morningAwake(pet: PetState, hour: number): boolean {
  const wakeAt = speciesById(pet.species).sleep.wake;
  const toWake = (wakeAt - hour + 24) % 24;
  return toWake > 0 && toWake <= 2;
}

export function careScoreNow(pet: PetState): number {
  const n = pet.needs;
  return (n.fullness + n.happy + n.hygiene + n.health) / 4 - (pet.sick ? 20 : 0);
}

/** Night identity for once-per-night records: the local day the evening belongs to. */
export function nightKey(clock: Clock, t: number): string {
  return clock.local(t - 12 * HOUR).dayKey;
}

export function isAlive(pet: PetState): boolean {
  return !pet.passed;
}

// ---- The simulation ---------------------------------------------------------------------------

export function advance(input: PetState, now: number, env: SimEnv): AdvanceResult {
  const pet: PetState = structuredClone(input);
  const events: SimEvent[] = [];
  const push = (e: SimEvent) => {
    if (events.length < 400) events.push(e);
  };

  if (!Number.isFinite(now)) return { pet, events, simulatedMs: 0 };
  if (!Number.isFinite(pet.lastUpdatedAt)) pet.lastUpdatedAt = now;

  if (pet.clockPeak !== undefined && now >= pet.clockPeak) {
    // The clock was wrong (a flat battery can start a phone in 1970) and is right again. Only the
    // time since the pet was last really seen counts, never the years in between.
    pet.lastUpdatedAt = Math.max(pet.lastUpdatedAt, pet.clockPeak);
    delete pet.clockPeak;
  }

  let elapsed = now - pet.lastUpdatedAt;
  if (elapsed <= 0) {
    // The clock went backwards. A small jump: wait until real time catches up (never re-run an
    // interval). A big jump means the device clock was reset: start counting from here.
    // Remember how far the pet had already lived, in case the clock is corrected again.
    if (-elapsed > T.clockResetMs) {
      pet.clockPeak = Math.max(pet.clockPeak ?? 0, pet.lastUpdatedAt);
      pet.lastUpdatedAt = now;
    }
    return { pet, events, simulatedMs: 0 };
  }
  if (pet.passed) {
    pet.lastUpdatedAt = now;
    return { pet, events, simulatedMs: 0 };
  }

  // Extremely long gaps: the state settles long before this. Simulate the first part fully,
  // then only age (Gentle Mode pets keep resting; Classic pets will already have passed away).
  let ageOnly = 0;
  if (elapsed > T.maxSimMs) {
    ageOnly = elapsed - T.maxSimMs;
    elapsed = T.maxSimMs;
  }

  const stepMs = elapsed > T.coarseAfterMs ? T.coarseStepMs : T.fineStepMs;
  let t = pet.lastUpdatedAt;
  const end = t + elapsed;
  let simulated = 0;
  while (t < end && !pet.passed) {
    const dt = Math.min(stepMs, end - t);
    step(pet, t, dt, env, push);
    t += dt;
    simulated += dt;
  }
  if (!pet.passed && ageOnly > 0) {
    pet.ageMs += ageOnly;
    updateStage(pet, now, env, push);
  }
  pet.lastUpdatedAt = now;
  return { pet, events, simulatedMs: simulated + ageOnly };
}

function updateStage(pet: PetState, t: number, env: SimEnv, push: (e: SimEvent) => void) {
  const target = stageForAge(pet.ageMs, env.pace);
  if (target === pet.stage) return;
  const order: Stage[] = ['egg', 'baby', 'child', 'teen', 'adult', 'senior'];
  // Walk through each stage in turn so nothing is skipped in the history.
  while (order.indexOf(pet.stage) < order.indexOf(target)) {
    const next = order[order.indexOf(pet.stage) + 1];
    let why: string | undefined;
    if (next === 'adult') {
      const pick = chooseForm(pet);
      pet.form = pick.form;
      why = pick.why;
    }
    pet.stage = next;
    pet.history.push({ stage: next, form: pet.form, at: t, ageMs: pet.ageMs, why });
    if (next === 'baby') {
      push({ t, type: 'hatch' });
      pet.lightsOn = true;
      pet.needs = { ...pet.needs, fullness: 70, happy: 80, energy: 90, hygiene: 100, health: 100 };
    } else push({ t, type: 'grow', stage: next, form: pet.form, why });
    if (next === 'baby' || next === 'child' || next === 'adult') pet.care = emptyCare();
  }
}

function setAlert(pet: PetState, kind: CallKind, on: boolean, t: number, push: (e: SimEvent) => void) {
  const a = pet.alerts[kind];
  if (on && !a) {
    pet.alerts[kind] = { since: t, counted: false };
    push({ t, type: 'call', kind });
  } else if (!on && a) {
    delete pet.alerts[kind];
  }
}

function step(pet: PetState, t: number, dtMs: number, env: SimEnv, push: (e: SimEvent) => void) {
  const h = dtMs / HOUR;
  const mid = t + dtMs / 2;
  pet.ageMs += dtMs;
  updateStage(pet, t + dtMs, env, push);
  if (pet.stage === 'egg') return;

  const sp = speciesById(pet.species);
  const mods = personalityMods(sp.personality);
  const rates = STAGE_RATES[pet.stage];
  const n = pet.needs;
  const local = env.clock.local(mid);
  const bedtime = isBedtime(pet, local.hour);
  const evening = isEvening(pet, local.hour);

  // ---- Sleep and waking ----------------------------------------------------------------------
  if (!pet.asleep) {
    if (bedtime && !morningAwake(pet, local.hour)) fallAsleep(pet, 'night', t, push);
    else if (n.energy <= 2 || pet.weak) fallAsleep(pet, 'nap', t, push);
    else if (!pet.lightsOn) {
      pet.darkAwakeHours += h;
      if (pet.darkAwakeHours >= 10 / 60) {
        if (n.energy < 75) fallAsleep(pet, 'nap', t, push);
        else {
          pet.lightsOn = true;
          pet.darkAwakeHours = 0;
          push({ t, type: 'lights-back-on' });
        }
      }
    }
  } else if (pet.sleepKind === 'night' && !bedtime && !evening) {
    wake(pet, t, push);
  } else if (pet.sleepKind === 'nap') {
    // An evening nap with the light off simply carries on into the night.
    if (bedtime || (evening && !pet.lightsOn)) pet.sleepKind = 'night';
    else if (n.energy >= 90 && !pet.weak) wake(pet, t, push);
  }
  const asleep = pet.asleep;

  // ---- Needs ---------------------------------------------------------------------------------
  const hungerRate = (asleep ? T.hunger.asleep : T.hunger.awake) * rates.hunger * mods.hungerRate;
  n.fullness = clamp(n.fullness - hungerRate * h);

  let bored = (asleep ? T.boredom.asleep : T.boredom.awake) * rates.boredom * mods.boredRate;
  if (!asleep) {
    if (n.fullness < T.calls.hungryBelow) bored += T.boredom.hungry;
    if (pet.poops > 0) bored += T.boredom.dirty;
  }
  if (pet.sick) bored += T.sick.sadPerHour;
  if (asleep && pet.lightsOn) bored += T.boredom.lightsOnAsleep;
  n.happy = clamp(n.happy - bored * h);

  if (asleep) {
    const rest = (pet.sleepKind === 'night' ? T.energy.night : T.energy.nap) * mods.restRate * (pet.lightsOn ? T.energy.lightsOnFactor : 1);
    n.energy = clamp(n.energy + rest * h);
    pet.care.sleepTotal += h;
    if (!pet.lightsOn) {
      pet.care.sleepGood += h;
      if (pet.sleepKind === 'night') {
        const key = nightKey(env.clock, mid);
        if (pet.darkNight !== key) {
          pet.darkNight = key;
          pet.totals.nightsLightsOff++;
        }
      }
    }
  } else {
    n.energy = clamp(n.energy - (T.energy.awake * rates.tire * mods.tireRate + (pet.sick ? T.sick.tiredPerHour : 0)) * h);
  }

  pet.snackLoad = Math.max(0, pet.snackLoad - T.snackDecayPerHour * h);
  n.weight += (50 - n.weight > 0 ? 1 : -1) * Math.min(Math.abs(50 - n.weight), T.weightDriftPerHour * h);

  // ---- Poops and cleanliness -----------------------------------------------------------------
  if (n.fullness > 5) {
    pet.poopTimer += h * (asleep ? T.poop.asleepFactor : 1) * rates.poop;
    const every = pet.stage === 'baby' ? T.poop.babyEveryHours : T.poop.everyHours;
    if (pet.poopTimer >= every) {
      pet.poopTimer -= every;
      if (pet.poops < T.poop.maxPoops) {
        pet.poops++;
        push({ t, type: 'poop' });
      }
    }
  }
  n.hygiene = clamp(n.hygiene - (T.hygiene.base + T.hygiene.perPoop * Math.min(pet.poops, 4)) * h);

  // ---- Germs and sickness --------------------------------------------------------------------
  let germs = 0;
  if (pet.poops >= 2) germs += T.germs.perPoopFrom2 * pet.poops;
  if (n.fullness < 10) germs += T.germs.starving;
  if (n.hygiene < 20) germs += T.germs.dirty;
  if (n.happy < 10) germs += T.germs.sad;
  if (asleep && pet.lightsOn) germs += T.germs.lightsOnAsleep;
  if (germs === 0 && n.fullness > 30) germs = -T.germs.recover;
  pet.germs = Math.max(0, pet.germs + germs * h);
  if (!pet.sick && pet.germs >= T.germs.sickAt) {
    pet.sick = 1;
    pet.sickHours = 0;
    pet.medsNeeded = 1;
    pet.germs = 0;
    pet.totals.sicknesses++;
    push({ t, type: 'sick', level: 1 });
  } else if (pet.sick) {
    pet.sickHours += h;
    if (pet.sick === 1 && pet.sickHours >= T.sick.worseAfterHours) {
      pet.sick = 2;
      pet.medsNeeded = Math.max(pet.medsNeeded, 2);
      push({ t, type: 'sick', level: 2 });
    }
  }

  // ---- Health --------------------------------------------------------------------------------
  let drain = 0;
  if (n.fullness <= 0) drain += T.health.starving;
  else if (n.fullness < 10) drain += T.health.veryHungry;
  if (pet.sick === 1) drain += T.health.sick1;
  if (pet.sick === 2) drain += T.health.sick2;
  if (n.happy <= 0) drain += T.health.sad;
  if (n.hygiene <= 0) drain += T.health.filthy;
  if (asleep) drain *= T.health.asleepFactor;
  if (drain > 0) n.health = clamp(n.health - drain * h);
  else if (!pet.sick && n.fullness >= 25 && n.happy >= 20 && n.hygiene >= 20) n.health = clamp(n.health + T.health.recover * h);

  if (env.mode === 'gentle') {
    if (n.health <= T.health.gentleFloor) {
      n.health = T.health.gentleFloor;
      if (!pet.weak) {
        pet.weak = true;
        push({ t, type: 'weak' });
      }
    }
  } else if (n.health <= 0) {
    pet.passed = { at: t + dtMs, cause: pet.sick ? 'illness' : 'neglect' };
    pet.asleep = true;
    pet.alerts = {};
    pet.mischief = null;
    push({ t: t + dtMs, type: 'passed', cause: pet.passed.cause });
    return;
  }

  if (pet.weak && n.health >= T.health.gentleWakeAt) pet.weak = false;

  // ---- Calls, attention and mischief ---------------------------------------------------------
  const C = T.calls;
  setAlert(pet, 'hungry', !asleep && n.fullness < C.hungryBelow, t, push);
  setAlert(pet, 'sad', !asleep && n.happy < C.sadBelow, t, push);
  setAlert(pet, 'sick', pet.sick > 0, t, push);
  setAlert(pet, 'poop', pet.poops > 0, t, push);
  setAlert(pet, 'tired', !asleep && n.energy < C.tiredBelow, t, push);
  setAlert(pet, 'lights', asleep && pet.lightsOn && !pet.weak, t, push);

  const needy = n.fullness < C.hungryBelow || n.happy < C.sadBelow || pet.sick > 0 || pet.poops > 0;
  if (asleep) {
    delete pet.alerts.attention;
    delete pet.alerts.cheeky;
    pet.mischief = null;
  } else {
    pet.attentionIn -= h;
    if (pet.attentionIn <= 0) {
      pet.attentionIn = between(pet, mods.attentionEvery);
      if (!needy && !pet.mischief && !pet.alerts.attention) setAlert(pet, 'attention', true, t, push);
    }
    const att = pet.alerts.attention;
    if (att && (needy || t - att.since >= C.attentionLastsMinutes * MINUTE)) {
      if (!needy) n.happy = clamp(n.happy - 3);
      delete pet.alerts.attention;
    }

    if (pet.stage !== 'baby') {
      pet.mischiefIn -= h;
      if (pet.mischiefIn <= 0) {
        pet.mischiefIn = between(pet, mods.mischiefEvery) * (1 + n.discipline / 60);
        const chance = 1 - n.discipline / 110;
        if (!pet.mischief && nextRandom(pet) < chance) {
          const r = nextRandom(pet);
          const kind: MischiefKind = n.fullness < 80 && r < 0.34 ? 'fussy' : r < 0.67 ? 'fake-call' : 'mess';
          pet.mischief = { kind, since: t };
          setAlert(pet, 'cheeky', true, t, push);
          push({ t, type: 'mischief', kind });
        }
      }
    }
    if (pet.mischief && t - pet.mischief.since >= C.mischiefLastsMinutes * MINUTE) {
      pet.mischief = null;
      delete pet.alerts.cheeky;
      pet.care.missedTeach++;
    }
  }

  // Ignored calls become care mistakes (and keep counting every few hours if still ignored).
  for (const kind of ['hungry', 'sad', 'sick', 'lights'] as const) {
    const a = pet.alerts[kind];
    if (!a) continue;
    // Sadness caused by hunger is the same problem: only the hunger call counts.
    if (kind === 'sad' && pet.alerts.hungry) continue;
    if (kind === 'lights') {
      const key = nightKey(env.clock, mid);
      if (!a.counted && t - a.since >= C.graceMinutes.lights * MINUTE && pet.lightsNight !== key) {
        a.counted = true;
        pet.lightsNight = key;
        countMistake(pet, kind, t, push);
      }
      continue;
    }
    const grace = (a.counted ? C.repeatHours * 60 : C.graceMinutes[kind]) * MINUTE;
    if (t - a.since >= grace) {
      a.since = t;
      a.counted = true;
      countMistake(pet, kind, t, push);
    }
  }

  // ---- Bond and growth records ---------------------------------------------------------------
  pet.bondFresh = Math.min(T.bond.freshMax, pet.bondFresh + T.bond.freshPerHour * h);
  const floor = pet.bondLevel * 20;
  pet.bond = Math.max(floor, pet.bond - T.bondDriftPerHour * h);
  if (!asleep) {
    pet.care.hours += h;
    pet.care.careSum += careScoreNow(pet) * h;
  }
}

function countMistake(pet: PetState, kind: CallKind, t: number, push: (e: SimEvent) => void) {
  pet.care.mistakes++;
  pet.totals.mistakes++;
  push({ t, type: 'mistake', kind });
}

export function fallAsleep(pet: PetState, kind: 'night' | 'nap', t: number, push?: (e: SimEvent) => void) {
  pet.asleep = true;
  pet.sleepKind = kind;
  pet.darkAwakeHours = 0;
  delete pet.alerts.hungry;
  delete pet.alerts.sad;
  delete pet.alerts.tired;
  push?.({ t, type: 'sleep', kind });
}

export function wake(pet: PetState, t: number, push?: (e: SimEvent) => void) {
  pet.asleep = false;
  pet.sleepKind = null;
  pet.lightsOn = true;
  pet.darkAwakeHours = 0;
  delete pet.alerts.lights;
  push?.({ t, type: 'wake' });
}
