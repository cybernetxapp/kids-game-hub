import { SPECIES } from '../data/species';
import { bed, clean, feed, medicine, newPet, play, teach, toggleLights } from './actions';
import { DAY, HOUR, MINUTE, createFakeClock, inWindow, type Clock } from './clock';
import { advance, isBedtime, type SimEnv } from './sim';
import { PLANS, careVisit, hatchedPet, runCare } from './scenarios';
import { sanitize } from './save';
import { stageStarts } from './tuning';
import type { CareMode, PetState } from './types';

/**
 * Real-time simulation tests. Nothing here waits: a fake clock jumps minutes, days or weeks.
 * Fake clocks run in UTC unless an offset is given, so 08:00 UTC is 8am local.
 */

// Friday 4 December 2026, 08:00
const FRI_8AM = Date.UTC(2026, 11, 4, 8, 0);

function envFor(clock: Clock, mode: CareMode = 'classic'): SimEnv {
  return { clock, mode, pace: 'normal' };
}

/** A hatched pet looked after perfectly until `until`, then left. */
function caredUntil(species: string, until: number, mode: CareMode = 'classic') {
  const clock = createFakeClock(FRI_8AM);
  const env = envFor(clock, mode);
  let pet = runCare(hatchedPet(species, FRI_8AM, env), until, env, PLANS.perfect()).pet;
  pet = careVisit(pet, until, env);
  return { pet, env, clock };
}

describe('real-time simulation: time away', () => {
  const left = FRI_8AM + 4 * HOUR; // noon, awake
  // Awake and full of beans at noon.
  const base = () => {
    const r = caredUntil('pip', left);
    return { ...r, pet: { ...r.pet, asleep: false, sleepKind: null, lightsOn: true, needs: { ...r.pet.needs, energy: 95 } } };
  };

  it('1 minute away changes needs only a tiny bit', () => {
    const { pet, env } = base();
    const r = advance(pet, left + MINUTE, env).pet;
    expect(pet.needs.fullness - r.needs.fullness).toBeGreaterThan(0);
    expect(pet.needs.fullness - r.needs.fullness).toBeLessThan(0.5);
    expect(r.lastUpdatedAt).toBe(left + MINUTE);
    expect(r.ageMs - pet.ageMs).toBe(MINUTE);
  });

  it('30 minutes away: a little hungrier, nothing serious', () => {
    const { pet, env } = base();
    const r = advance(pet, left + 30 * MINUTE, env).pet;
    expect(r.needs.fullness).toBeLessThan(pet.needs.fullness - 2);
    expect(r.needs.health).toBe(100);
    expect(r.sick).toBe(0);
  });

  it('2 hours away: noticeably hungrier and less happy', () => {
    const { pet, env } = base();
    const r = advance(pet, left + 2 * HOUR, env).pet;
    expect(pet.needs.fullness - r.needs.fullness).toBeGreaterThan(10);
    expect(pet.needs.happy - r.needs.happy).toBeGreaterThan(8);
    expect(r.passed).toBeNull();
  });

  it('12 hours away: hungry, has made messes and is calling', () => {
    const { pet, env } = base();
    const r = advance(pet, left + 12 * HOUR, env).pet;
    expect(r.needs.fullness).toBeLessThan(40);
    expect(r.poops).toBeGreaterThanOrEqual(1);
    expect(r.passed).toBeNull();
  });

  it('24 hours away: very hungry, dirty and unhappy but alive', () => {
    const { pet, env } = base();
    const r = advance(pet, left + 24 * HOUR, env).pet;
    expect(r.needs.fullness).toBe(0);
    expect(r.needs.happy).toBeLessThan(10);
    expect(r.poops).toBeGreaterThanOrEqual(2);
    expect(r.needs.hygiene).toBeLessThan(40);
    expect(r.passed).toBeNull();
    expect(r.care.mistakes).toBeGreaterThan(0);
  });

  it('a weekend away (Friday night to Sunday afternoon): poorly but alive, and recovers with care', () => {
    const fri8pm = FRI_8AM + 12 * HOUR;
    const { pet, env } = caredUntil('pip', fri8pm);
    const sun3pm = fri8pm + 43 * HOUR;
    const r = advance(pet, sun3pm, env).pet;
    expect(r.passed).toBeNull();
    expect(r.sick).toBeGreaterThan(0);
    expect(r.needs.fullness).toBe(0);
    expect(r.needs.health).toBeLessThan(80);
    expect(r.needs.health).toBeGreaterThan(20);
    // Care brings it back.
    let p = careVisit(r, sun3pm, env);
    expect(p.sick).toBe(0);
    p = runCare(p, sun3pm + 30 * HOUR, env, PLANS.perfect()).pet;
    expect(p.needs.health).toBeGreaterThan(90);
    expect(p.passed).toBeNull();
  });

  it('several days alone in Classic Mode: the pet can pass away', () => {
    const { pet, env } = base();
    const r = advance(pet, left + 5 * DAY, env).pet;
    expect(r.passed).not.toBeNull();
    const hoursAlone = (r.passed!.at - left) / HOUR;
    expect(hoursAlone).toBeGreaterThan(48);
    expect(hoursAlone).toBeLessThan(96);
    expect(r.lastUpdatedAt).toBe(left + 5 * DAY);
  });

  it('several weeks away: stops at the passing and does not keep ageing afterwards', () => {
    const { pet, env } = base();
    const t0 = performance.now();
    const r = advance(pet, left + 6 * 7 * DAY, env).pet;
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(r.passed).not.toBeNull();
    expect(r.ageMs).toBeLessThan(pet.ageMs + 5 * DAY);
  });

  it('several weeks away in Gentle Mode: no passing; the pet rests and recovers with care', () => {
    const { pet, env } = caredUntil('mochi', left, 'gentle');
    const r = advance(pet, left + 3 * 7 * DAY, env).pet;
    expect(r.passed).toBeNull();
    expect(r.weak).toBe(true);
    expect(r.needs.health).toBeGreaterThanOrEqual(10);
    expect(r.stage).toBe('senior');
    let p = careVisit(r, left + 21 * DAY, env);
    for (let i = 0; i < 3; i++) p = careVisit(p, left + 21 * DAY, env);
    expect(p.weak).toBe(false);
    p = runCare(p, left + 23 * DAY, env, PLANS.perfect()).pet;
    expect(p.needs.health).toBeGreaterThan(80);
  });

  it('a year-long gap is handled quickly and safely', () => {
    const { pet, env } = caredUntil('pip', left, 'gentle');
    const t0 = performance.now();
    const r = advance(pet, left + 365 * DAY, env);
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(r.pet.stage).toBe('senior');
    expect(r.pet.ageMs).toBeCloseTo(pet.ageMs + 365 * DAY, -3);
  });
});

describe('real-time simulation: exactly once', () => {
  it('advancing to the same time twice changes nothing the second time', () => {
    const { pet, env } = caredUntil('fizz', FRI_8AM + 3 * HOUR);
    const a = advance(pet, FRI_8AM + 9 * HOUR, env).pet;
    const b = advance(a, FRI_8AM + 9 * HOUR, env);
    expect(b.simulatedMs).toBe(0);
    expect(b.pet).toEqual(a);
  });

  it('is deterministic: the same inputs always give the same pet', () => {
    const { pet, env } = caredUntil('nibbles', FRI_8AM + 3 * HOUR);
    const a = advance(pet, FRI_8AM + 40 * HOUR, env).pet;
    const b = advance(pet, FRI_8AM + 40 * HOUR, env).pet;
    expect(a).toEqual(b);
  });

  it('many short visits and one long gap agree closely', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const end = FRI_8AM + 9 * HOUR;
    const once = advance(pet, end, env).pet;
    let p = pet;
    for (let t = pet.lastUpdatedAt + 7 * MINUTE; t < end; t += 7 * MINUTE) p = advance(p, t, env).pet;
    p = advance(p, end, env).pet;
    expect(Math.abs(p.needs.fullness - once.needs.fullness)).toBeLessThan(1);
    expect(p.poops).toBe(once.poops);
    expect(p.ageMs).toBe(once.ageMs);
  });

  it('ignores a clock that jumps backwards a little (no re-running time)', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const a = advance(pet, FRI_8AM + 6 * HOUR, env).pet;
    const back = advance(a, FRI_8AM + 5 * HOUR, env);
    expect(back.simulatedMs).toBe(0);
    expect(back.pet.lastUpdatedAt).toBe(a.lastUpdatedAt);
    const fwd = advance(back.pet, FRI_8AM + 6 * HOUR + MINUTE, env);
    expect(fwd.simulatedMs).toBe(MINUTE);
  });

  it('a device clock reset far into the past restarts counting from the new time', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const r = advance(pet, FRI_8AM - 30 * DAY, env);
    expect(r.simulatedMs).toBe(0);
    expect(r.pet.lastUpdatedAt).toBe(FRI_8AM - 30 * DAY);
    expect(r.pet.needs).toEqual(pet.needs);
  });

  it('a clock that was wrong for a while and is then corrected never costs the pet its life', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    // a flat battery starts the phone in 1970; the game runs for ten minutes; then the time is fixed
    let p = advance(pet, 86_400_000, env).pet;
    p = advance(p, 86_400_000 + 10 * MINUTE, env).pet;
    const fixed = advance(p, FRI_8AM + 4 * HOUR, env);
    expect(fixed.simulatedMs).toBe(HOUR);
    expect(fixed.pet.passed).toBeNull();
    expect(fixed.pet.ageMs - pet.ageMs).toBe(HOUR + 10 * MINUTE);
    expect(fixed.pet.clockPeak).toBeUndefined();
    // and it survives being saved in between
    const saved = sanitize(JSON.parse(JSON.stringify({ pet: p }))).pet!;
    expect(advance(saved, FRI_8AM + 4 * HOUR, env).simulatedMs).toBe(HOUR);
  });

  it('survives broken timestamps', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    expect(advance(pet, Number.NaN, env).simulatedMs).toBe(0);
    const broken = { ...pet, lastUpdatedAt: Number.NaN } as PetState;
    const r = advance(broken, FRI_8AM + 4 * HOUR, env);
    expect(r.pet.lastUpdatedAt).toBe(FRI_8AM + 4 * HOUR);
    expect(r.simulatedMs).toBe(0);
  });
});

describe('sleep and the day/night cycle', () => {
  it('goes to bed at its bedtime and wakes in the morning, even with the game closed', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 10 * HOUR); // 6pm
    const at9pm = advance(pet, FRI_8AM + 13 * HOUR, env);
    expect(at9pm.pet.asleep).toBe(true);
    expect(at9pm.pet.sleepKind).toBe('night');
    const at8am = advance(at9pm.pet, FRI_8AM + 24 * HOUR, env);
    expect(at8am.pet.asleep).toBe(false);
    expect(at8am.pet.lightsOn).toBe(true);
    expect(at8am.events.some((e) => e.type === 'wake')).toBe(true);
  });

  it('recovers energy while asleep with the game closed', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 12 * HOUR);
    const tucked = bed(pet, FRI_8AM + 12 * HOUR, env).pet;
    expect(tucked.sleepKind).toBe('night');
    expect(tucked.asleep).toBe(true);
    expect(tucked.lightsOn).toBe(false);
    const morning = advance(tucked, FRI_8AM + 22.5 * HOUR, env).pet;
    expect(morning.needs.energy).toBeGreaterThan(tucked.needs.energy + 30);
    expect(morning.needs.health).toBe(100);
    expect(morning.care.mistakes).toBe(tucked.care.mistakes);
  });

  it('leaving the lights on at night is a (once per night) care mistake and spoils sleep', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 11 * HOUR);
    const lightsOn = advance(pet, FRI_8AM + 23 * HOUR, env).pet;
    const tucked = bed(advance(pet, FRI_8AM + 12 * HOUR, env).pet, FRI_8AM + 12 * HOUR, env).pet;
    const lightsOff = advance(tucked, FRI_8AM + 23 * HOUR, env).pet;
    expect(lightsOn.care.mistakes).toBe(pet.care.mistakes + 1);
    expect(lightsOff.care.mistakes).toBe(pet.care.mistakes);
    expect(advance(tucked, FRI_8AM + 15 * HOUR, env).pet.needs.energy).toBeGreaterThan(advance(pet, FRI_8AM + 15 * HOUR, env).pet.needs.energy);
    expect(lightsOff.care.sleepGood).toBeGreaterThan(lightsOn.care.sleepGood);
  });

  it('naps when worn out during the day and wakes refreshed', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    let pet = runCare(hatchedPet('pip', FRI_8AM, env), FRI_8AM + 30 * HOUR, env, PLANS.perfect()).pet;
    pet = { ...pet, needs: { ...pet.needs, energy: 1 } };
    const r = advance(pet, pet.lastUpdatedAt + 10 * MINUTE, env).pet;
    expect(r.asleep).toBe(true);
    expect(r.sleepKind).toBe('nap');
    const later = advance(r, r.lastUpdatedAt + 4 * HOUR, env).pet;
    expect(later.needs.energy).toBeGreaterThan(50);
  });

  it('turning the light off while a lively pet is awake: it turns it back on', () => {
    const { pet, env } = caredUntil('fizz', FRI_8AM + 2 * HOUR);
    const dark = toggleLights({ ...pet, needs: { ...pet.needs, energy: 95 } }, pet.lastUpdatedAt).pet;
    const r = advance(dark, pet.lastUpdatedAt + 15 * MINUTE, env);
    expect(r.pet.lightsOn).toBe(true);
    expect(r.events.some((e) => e.type === 'lights-back-on')).toBe(true);
  });

  it('every species has its own schedule; bedtimes wrap past midnight', () => {
    expect(inWindow(23, 20, 7)).toBe(true);
    expect(inWindow(3, 20, 7)).toBe(true);
    expect(inWindow(12, 20, 7)).toBe(false);
    const schedules = new Set(SPECIES.map((s) => `${s.sleep.bed}-${s.sleep.wake}`));
    expect(schedules.size).toBeGreaterThan(6);
    const luna = { ...newPet({ id: 'l', species: 'luna', name: 'L', look: { palette: 0, pattern: 'none', eyes: 'round' }, now: 0, seed: 1 }), stage: 'adult' as const };
    const mochi = { ...luna, species: 'mochi' };
    expect(isBedtime(mochi, 19.5)).toBe(true);
    expect(isBedtime(luna, 19.5)).toBe(false);
    expect(isBedtime(luna, 8.5)).toBe(true);
  });

  it('a sleeping pet can be gently woken in the early morning (school days)', () => {
    const { pet, env } = caredUntil('luna', FRI_8AM + 12 * HOUR);
    const asleep = advance(bed(pet, FRI_8AM + 14 * HOUR, env).pet, FRI_8AM + 23.5 * HOUR, env).pet; // 7:30am, Luna wakes at 9
    expect(asleep.asleep).toBe(true);
    const r = bed(asleep, FRI_8AM + 23.5 * HOUR, env);
    expect(r.reaction).toBe('wake');
    expect(advance(r.pet, FRI_8AM + 24 * HOUR, env).pet.asleep).toBe(false);
    // ...but not in the middle of the night
    const midnight = advance(bed(pet, FRI_8AM + 14 * HOUR, env).pet, FRI_8AM + 16 * HOUR, env).pet;
    expect(bed(midnight, FRI_8AM + 16 * HOUR, env).reaction).toBe('stay-asleep');
  });
});

describe('early nights', () => {
  it.each(SPECIES.map((s) => s.id))('%s can be tucked in at 7pm and sleeps in the dark until morning', (species) => {
    const at7pm = FRI_8AM + 11 * HOUR;
    const { pet, env } = caredUntil(species, at7pm);
    const awake: PetState = { ...pet, asleep: false, sleepKind: null, lightsOn: true, needs: { ...pet.needs, energy: 85 } };
    const tucked = bed(awake, at7pm, env);
    expect(tucked.reaction).toBe('to-bed');
    for (let h = 1; h <= 10; h++) {
      const p = advance(tucked.pet, at7pm + h * HOUR, env).pet;
      expect(p.asleep, `${h}h later`).toBe(true);
      expect(p.lightsOn).toBe(false);
      expect(p.care.mistakes).toBe(awake.care.mistakes);
    }
    expect(advance(tucked.pet, at7pm + 15 * HOUR, env).pet.asleep).toBe(false);
  });

  it('can get up again in the evening, but not once it is really bedtime', () => {
    const at7pm = FRI_8AM + 11 * HOUR;
    const { pet, env } = caredUntil('luna', at7pm);
    const tucked = bed({ ...pet, asleep: false, sleepKind: null }, at7pm, env).pet;
    expect(bed(advance(tucked, at7pm + HOUR, env).pet, at7pm + HOUR, env).reaction).toBe('wake');
    expect(bed(advance(tucked, at7pm + 5 * HOUR, env).pet, at7pm + 5 * HOUR, env).reaction).toBe('stay-asleep');
  });

  it('a lively pet still refuses a bed in the middle of the day', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    expect(bed({ ...pet, asleep: false, sleepKind: null, needs: { ...pet.needs, energy: 85 } }, FRI_8AM + 3 * HOUR, env).reaction).toBe('not-sleepy');
  });
});

describe('time zones and daylight saving', () => {
  it('a daylight saving change never adds or removes real time', () => {
    // Clocks go forward one hour at 01:00 UTC on the second day.
    const switchAt = FRI_8AM + 17 * HOUR;
    const clock = createFakeClock(FRI_8AM, (ms) => (ms >= switchAt ? 1 : 0));
    const env = envFor(clock);
    const plain = envFor(createFakeClock(FRI_8AM, 0));
    const pet = caredUntil('pip', FRI_8AM + 4 * HOUR).pet;
    const a = advance(pet, FRI_8AM + 30 * HOUR, env).pet;
    const b = advance(pet, FRI_8AM + 30 * HOUR, plain).pet;
    expect(a.ageMs).toBe(b.ageMs);
    expect(Math.abs(a.needs.fullness - b.needs.fullness)).toBeLessThan(3);
  });

  it('bedtime follows the local clock after travelling to another time zone', () => {
    const fly = FRI_8AM + 6 * HOUR; // 2pm UTC: arrive somewhere 5 hours ahead (7pm local)
    const clock = createFakeClock(FRI_8AM, (ms) => (ms >= fly ? 5 : 0));
    const env = envFor(clock);
    const pet = caredUntil('pip', FRI_8AM + 5 * HOUR).pet;
    const r = advance(pet, fly + 2 * HOUR, env).pet; // 9pm local, 4pm UTC
    expect(clock.local(fly + 2 * HOUR).hour).toBeCloseTo(21);
    expect(r.asleep).toBe(true);
    // 3 hours of real time passed: age moved by exactly that
    expect(r.ageMs - pet.ageMs).toBe(3 * HOUR);
  });

  it('crossing midnight while closed keeps the pet asleep through the night', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 13 * HOUR);
    const tucked = bed(pet, FRI_8AM + 13 * HOUR, env).pet;
    for (const h of [15, 16, 17, 18, 20]) {
      expect(advance(tucked, FRI_8AM + h * HOUR, env).pet.asleep).toBe(true);
    }
  });
});

describe('needs, waste, sickness and recovery', () => {
  it('waste builds up and cleaning removes it', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const r = advance(pet, FRI_8AM + 13 * HOUR, env).pet;
    expect(r.poops).toBeGreaterThanOrEqual(2);
    const c = clean(r);
    expect(c.pet.poops).toBe(0);
    expect(c.pet.needs.hygiene).toBe(100);
    expect(clean(c.pet).reaction).toBe('already-clean');
  });

  it('a sick pet that gets medicine recovers', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const sick = { ...pet, sick: 1 as const, medsNeeded: 1 };
    const r = medicine(sick);
    expect(r.reaction).toBe('medicine');
    expect(r.pet.sick).toBe(0);
    const later = runCare(r.pet, FRI_8AM + 20 * HOUR, env, PLANS.perfect()).pet;
    expect(later.needs.health).toBeGreaterThan(95);
  });

  it('a sick pet that is ignored gets worse and needs two doses', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const sick = { ...pet, sick: 1 as const, medsNeeded: 1 };
    // fed and cleaned, but no medicine
    const r = runCare(sick, FRI_8AM + 30 * HOUR, env, PLANS.perfect({ medicine: false })).pet;
    expect(r.sick).toBe(2);
    expect(r.needs.health).toBeLessThan(sick.needs.health);
    const one = medicine(r);
    expect(one.reaction).toBe('medicine-more');
    expect(one.pet.sick).toBe(2);
    expect(medicine(one.pet).pet.sick).toBe(0);
  });

  it('ignoring illness for long enough is fatal in Classic Mode even when fed', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const sick = { ...pet, sick: 1 as const, medsNeeded: 1 };
    const r = runCare(sick, FRI_8AM + 10 * DAY, env, PLANS.perfect({ medicine: false })).pet;
    expect(r.passed?.cause).toBe('illness');
  });

  it('...but never in Gentle Mode', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR, 'gentle');
    const sick = { ...pet, sick: 1 as const, medsNeeded: 1 };
    const r = runCare(sick, FRI_8AM + 10 * DAY, env, PLANS.perfect({ medicine: false })).pet;
    expect(r.passed).toBeNull();
    expect(medicine(medicine(r).pet).pet.sick).toBe(0);
  });

  it('medicine is politely refused when the pet is well', () => {
    const { pet } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const r = medicine(pet);
    expect(r.reaction).toBe('not-sick');
    expect(r.changed).toBe(false);
  });

  it('meals fill the tummy, a full pet refuses more, favourites make it extra happy', () => {
    const { pet } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    const hungry = { ...pet, needs: { ...pet.needs, fullness: 30, happy: 50 } };
    const meal = feed(hungry, 'yum-bowl');
    expect(meal.pet.needs.fullness).toBeGreaterThan(55);
    const fav = feed(hungry, 'pancakes');
    expect(fav.reaction).toBe('love-food');
    expect(fav.pet.needs.happy).toBeGreaterThan(meal.pet.needs.happy);
    const full = { ...pet, needs: { ...pet.needs, fullness: 95 } };
    expect(feed(full, 'yum-bowl').reaction).toBe('full');
  });

  it('too many snacks at once gives a wobbly tummy', () => {
    const { pet } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    let p = { ...pet, needs: { ...pet.needs, fullness: 10 } };
    const reactions: string[] = [];
    for (let i = 0; i < 7; i++) {
      const r = feed(p, 'cookie');
      reactions.push(r.reaction);
      p = r.pet;
    }
    expect(reactions).toContain('tummy');
    expect(p.needs.weight).toBeGreaterThan(pet.needs.weight);
  });

  it('time alone never harms a well-cared-for pet: 30 days of care, no passing', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const t0 = performance.now();
    const r = runCare(hatchedPet('clover', FRI_8AM, env), FRI_8AM + 30 * DAY, env, PLANS.perfect()).pet;
    expect(performance.now() - t0).toBeLessThan(5000);
    expect(r.passed).toBeNull();
    expect(r.stage).toBe('senior');
    expect(r.needs.health).toBeGreaterThan(90);
  });

  it('a school-day routine (morning and evening) keeps every pet alive and well', () => {
    for (const sp of SPECIES) {
      const clock = createFakeClock(FRI_8AM);
      const env = envFor(clock);
      const r = runCare(hatchedPet(sp.id, FRI_8AM, env), FRI_8AM + 8 * DAY, env, PLANS.schoolDay()).pet;
      expect(r.passed, sp.id).toBeNull();
      expect(r.needs.health, sp.id).toBeGreaterThan(60);
    }
  });

  it('a frequently neglected pet (fed once a day, nothing else) does badly in Classic Mode', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const r = runCare(hatchedPet('pebble', FRI_8AM, env), FRI_8AM + 7 * DAY, env, PLANS.forgetful).pet;
    expect(r.totals.mistakes).toBeGreaterThan(15);
    expect(r.totals.sicknesses).toBeGreaterThan(0);
    expect(r.passed !== null || r.needs.health < 30).toBe(true);
  });
});

describe('attention, mischief and teaching', () => {
  function awakeTeen(species: string) {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const pet = runCare(hatchedPet(species, FRI_8AM, env), FRI_8AM + 27 * HOUR, env, PLANS.perfect()).pet; // Sat 11am
    return { pet, env };
  }

  it('pets ask for attention when nothing is wrong, and playing answers it', () => {
    const { pet, env } = awakeTeen('pip');
    let p = pet;
    let found = false;
    for (let i = 0; i < 40 && !found; i++) {
      p = careVisit(advance(p, p.lastUpdatedAt + 15 * MINUTE, env).pet, p.lastUpdatedAt + 15 * MINUTE, env, { feed: true, clean: true, medicine: true });
      found = !!p.alerts.attention;
    }
    expect(found).toBe(true);
    expect(teach(p).reaction).toBe('just-wanted-play');
    const played = play(p, 'pet');
    expect(played.pet.alerts.attention).toBeUndefined();
  });

  it('teaching only works when the pet is actually being cheeky', () => {
    const { pet } = awakeTeen('nibbles');
    const calm = { ...pet, mischief: null, alerts: {} };
    const r = teach(calm);
    expect(r.reaction).toBe('nothing-to-teach');
    expect(r.changed).toBe(false);
    const cheeky: PetState = { ...pet, mischief: { kind: 'fake-call', since: pet.lastUpdatedAt }, alerts: { cheeky: { since: pet.lastUpdatedAt, counted: false } } };
    const t = teach(cheeky);
    expect(t.reaction).toBe('taught');
    expect(t.pet.needs.discipline).toBeGreaterThan(pet.needs.discipline);
    expect(teach(t.pet).reaction).toBe('nothing-to-teach');
  });

  it('a fussy pet refuses food until gently taught', () => {
    const { pet } = awakeTeen('nibbles');
    const fussy: PetState = { ...pet, needs: { ...pet.needs, fullness: 40 }, mischief: { kind: 'fussy', since: pet.lastUpdatedAt } };
    expect(feed(fussy, 'yum-bowl').reaction).toBe('refuse');
    expect(feed(teach(fussy).pet, 'yum-bowl').reaction).toBe('eat');
  });

  it('mischievous pets get cheeky more often than calm ones', () => {
    const count = (species: string) => {
      const clock = createFakeClock(FRI_8AM);
      const env = envFor(clock);
      const r = runCare(hatchedPet(species, FRI_8AM, env, 7), FRI_8AM + 4 * DAY, env, PLANS.perfect({ teach: true }));
      return r.events.filter((e) => e.type === 'mischief').length;
    };
    expect(count('nibbles')).toBeGreaterThan(count('luna'));
  });
});

describe('growth and evolution', () => {
  it('hatches after a minute and grows through every stage at the right ages', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const egg = newPet({ id: 'e', species: 'sprout', name: 'Sprout', look: { palette: 0, pattern: 'none', eyes: 'round' }, now: FRI_8AM, seed: 3 });
    expect(advance(egg, FRI_8AM + 30_000, env).pet.stage).toBe('egg');
    const r = runCare(egg, FRI_8AM + 12 * DAY, env, PLANS.perfect());
    const starts = stageStarts('normal');
    const stages = r.pet.history.map((h) => h.stage);
    expect(stages).toEqual(['egg', 'baby', 'child', 'teen', 'adult', 'senior']);
    for (const h of r.pet.history.slice(1)) expect(Math.abs(h.ageMs - starts[h.stage])).toBeLessThan(2 * MINUTE);
    expect(r.events.filter((e) => e.type === 'hatch')).toHaveLength(1);
  });

  it('the relaxed pace doubles how long each stage lasts', () => {
    const r = stageStarts('relaxed');
    const n = stageStarts('normal');
    expect(r.adult - r.baby).toBeCloseTo((n.adult - n.baby) * 2);
  });

  it('different care produces different grown-up forms of the same species', () => {
    const grow = (plan: Parameters<typeof runCare>[3]) => {
      const clock = createFakeClock(FRI_8AM);
      const env = envFor(clock);
      return runCare(hatchedPet('pip', FRI_8AM, env), FRI_8AM + 80 * HOUR, env, plan).pet;
    };
    const perfect = grow(PLANS.perfect());
    const playful = grow(PLANS.perfect({ plays: 3 }));
    const restful = grow(PLANS.perfect({ plays: 0 }));
    const forgetful = grow(PLANS.forgetful);
    expect(perfect.form).toBe('star');
    expect(playful.form).toBe('sporty');
    expect(restful.form).toBe('dreamy');
    expect(forgetful.form).toBe('scamp');
    // the evolution screen can say why
    expect(perfect.history.find((h) => h.stage === 'adult')?.why).toMatch(/looked after so well/);
    expect(playful.history.find((h) => h.stage === 'adult')?.why).toMatch(/playing/);
  });

  it('sleepy pets with cosy nights lean dreamy', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const r = runCare(hatchedPet('mochi', FRI_8AM, env), FRI_8AM + 80 * HOUR, env, PLANS.perfect({ plays: 0 })).pet;
    expect(r.form).toBe('dreamy');
  });

  it('age keeps advancing in real time while closed', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR, 'gentle');
    const r = advance(pet, FRI_8AM + 3 * HOUR + 50 * HOUR, env).pet;
    expect(r.ageMs - pet.ageMs).toBe(50 * HOUR);
    expect(r.stage).toBe('teen');
  });

  it('never passes away from age alone', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const r = runCare(hatchedPet('marshmallow', FRI_8AM, env), FRI_8AM + 45 * DAY, env, PLANS.schoolDay()).pet;
    expect(r.passed).toBeNull();
    expect(r.stage).toBe('senior');
  });
});

describe('bond', () => {
  it('grows with care and never drops below a level already reached', () => {
    const { pet, env } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    // Friendship is built over days of care.
    const p = runCare(pet, pet.lastUpdatedAt + 3 * DAY, env, PLANS.perfect()).pet;
    expect(p.bondLevel).toBeGreaterThanOrEqual(3);
    const lvl = p.bondLevel;
    const later = advance(p, p.lastUpdatedAt + 20 * DAY, { ...env, mode: 'gentle' }).pet;
    expect(later.bond).toBeGreaterThanOrEqual(lvl * 20);
  });

  it('cannot be maxed out by tapping quickly, but every bit still counts', () => {
    const { pet } = caredUntil('pip', FRI_8AM + 3 * HOUR);
    let p: PetState = { ...pet, asleep: false, bond: 0, bondLevel: 0, bondFresh: 12 };
    for (let i = 0; i < 65; i++) {
      const next = play(p, 'pet').pet;
      expect(next.bond).toBeGreaterThan(p.bond);
      p = next;
    }
    expect(p.bondLevel).toBeLessThanOrEqual(1);
  });

  it('a school-day carer reaches best friends within a fortnight', () => {
    const clock = createFakeClock(FRI_8AM);
    const env = envFor(clock);
    const p = runCare(hatchedPet('sprout', FRI_8AM, env), FRI_8AM + 14 * DAY, env, PLANS.schoolDay()).pet;
    expect(p.bondLevel).toBe(5);
  });
});

/** Fake clock sanity, so failures above point at the simulation and not the clock. */
describe('fake clock', () => {
  it('converts absolute time to local hours with an offset', () => {
    const c = createFakeClock(FRI_8AM, 2);
    expect(c.local(FRI_8AM).hour).toBeCloseTo(10);
    expect(c.local(FRI_8AM + 16 * HOUR).dayKey).toBe('2026-12-5');
  });
});
