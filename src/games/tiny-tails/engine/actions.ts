import { foodById, isFavourite, type FoodDef } from '../data/foods';
import { personalityMods, speciesById } from '../data/species';
import { HOUR } from './clock';
import { bondLevel, emptyCare, fallAsleep, isBedtime, isEvening, wake, type SimEnv } from './sim';
import { TUNING } from './tuning';
import type { Look, PetState } from './types';

/**
 * Care actions. Each is a pure function: it takes a pet that has already been advanced to `now`
 * and returns a new pet plus a reaction the room scene animates and a short line of text.
 * Messages are always kind and never blame the child.
 */

export type Reaction =
  | 'eat'
  | 'love-food'
  | 'full'
  | 'refuse'
  | 'tummy'
  | 'asleep'
  | 'too-tired'
  | 'too-poorly'
  | 'play'
  | 'pet'
  | 'tickle'
  | 'clean'
  | 'already-clean'
  | 'medicine'
  | 'medicine-more'
  | 'not-sick'
  | 'to-bed'
  | 'not-sleepy'
  | 'lights-off'
  | 'lights-on'
  | 'wake'
  | 'stay-asleep'
  | 'taught'
  | 'nothing-to-teach'
  | 'just-wanted-play'
  | 'egg'
  | 'gone';

export interface ActionResult {
  pet: PetState;
  reaction: Reaction;
  message: string;
  /** True if anything changed and should be saved. */
  changed: boolean;
  /** Pet Coins spent (food). */
  spent?: number;
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));

function same(pet: PetState, reaction: Reaction, message: string): ActionResult {
  return { pet, reaction, message, changed: false };
}

function blocked(pet: PetState): ActionResult | null {
  if (pet.passed) return same(pet, 'gone', `${pet.name} is resting peacefully now.`);
  if (pet.stage === 'egg') return same(pet, 'egg', 'The egg is still warming up. Not long now!');
  return null;
}

function addBond(pet: PetState, amount: number) {
  const mods = personalityMods(speciesById(pet.species).personality);
  const earned = amount * mods.bondRate;
  const fresh = Math.min(pet.bondFresh, earned);
  pet.bondFresh -= fresh;
  pet.bond = Math.min(100, pet.bond + fresh + (earned - fresh) * TUNING.bond.extra);
  pet.bondLevel = Math.max(pet.bondLevel, bondLevel(pet.bond));
}

/** A Gentle Mode pet that is resting gets a little stronger with every bit of care. */
function gentleBoost(pet: PetState) {
  if (pet.weak) pet.needs.health = clamp(pet.needs.health + 8);
  if (pet.weak && pet.needs.health >= TUNING.health.gentleWakeAt) pet.weak = false;
}

export function newPet(opts: { id: string; species: string; name: string; look: Look; now: number; seed: number }): PetState {
  return {
    id: opts.id,
    species: opts.species,
    name: opts.name,
    look: opts.look,
    wear: {},
    bornAt: opts.now,
    ageMs: 0,
    stage: 'egg',
    form: null,
    lastUpdatedAt: opts.now,
    needs: { fullness: 70, happy: 80, energy: 90, hygiene: 100, health: 100, discipline: 0, weight: 50 },
    asleep: false,
    sleepKind: null,
    lightsOn: true,
    darkAwakeHours: 0,
    poops: 0,
    poopTimer: 0,
    sick: 0,
    sickHours: 0,
    medsNeeded: 0,
    germs: 0,
    snackLoad: 0,
    alerts: {},
    mischief: null,
    attentionIn: 1.5,
    mischiefIn: 3,
    bond: 0,
    bondFresh: TUNING.bond.freshMax,
    weak: false,
    passed: null,
    care: emptyCare(),
    totals: { meals: 0, snacks: 0, plays: 0, games: 0, cleans: 0, cures: 0, taught: 0, pets: 0, mistakes: 0, nightsLightsOff: 0, sicknesses: 0 },
    history: [{ stage: 'egg', form: null, at: opts.now, ageMs: 0 }],
    rng: opts.seed | 0,
    lightsNight: null,
    darkNight: null,
    bondLevel: 0,
  };
}

export function feed(input: PetState, foodId: string): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const food: FoodDef | undefined = foodById(foodId);
  if (!food) return same(input, 'full', '');
  const name = input.name;
  // A resting (Gentle Mode) pet can still be fed: food helps it get stronger.
  if (input.asleep && !input.weak) return same(input, 'asleep', `Shh… ${name} is sleeping.`);
  if (input.mischief?.kind === 'fussy') {
    return same(input, 'refuse', `${name} is being fussy and won't eat! Maybe some gentle teaching will help.`);
  }
  const n = input.needs;
  if (food.kind === 'meal' && n.fullness >= 92) return same(input, 'full', `${name}'s tummy is full!`);
  if (food.kind === 'snack' && n.fullness >= 99) return same(input, 'full', `No room for snacks right now!`);

  const pet = structuredClone(input);
  const fav = isFavourite(food, speciesById(pet.species).favourite);
  pet.needs.fullness = clamp(n.fullness + food.full);
  pet.needs.happy = clamp(n.happy + food.happy + (fav ? 10 : 0));
  pet.needs.weight = clamp(n.weight + food.weight);
  if (food.kind === 'meal') pet.totals.meals++;
  else {
    pet.totals.snacks++;
    pet.snackLoad += 1;
  }
  addBond(pet, fav ? 2 : 1);
  if (food.kind === 'meal') gentleBoost(pet);
  if (pet.needs.fullness >= TUNING.calls.hungryBelow) delete pet.alerts.hungry;
  if (pet.needs.happy >= TUNING.calls.sadBelow) delete pet.alerts.sad;
  const spent = food.price;
  if (pet.snackLoad > TUNING.snackAche) {
    pet.germs += 4;
    pet.snackLoad = TUNING.snackAche - 1;
    return { pet, reaction: 'tummy', message: `Too many snacks! ${name}'s tummy feels a bit wobbly.`, changed: true, spent };
  }
  if (fav) return { pet, reaction: 'love-food', message: `${food.name}! ${name}'s favourite!`, changed: true, spent };
  return { pet, reaction: 'eat', message: food.kind === 'meal' ? `Yum! ${name} enjoyed the ${food.name}.` : `Crunch! A tasty snack.`, changed: true, spent };
}

export type PlayKind = 'pet' | 'tickle' | 'ball' | 'toy' | 'dance' | 'game';

const PLAY_COST: Record<PlayKind, { energy: number; happy: number; weight: number; bond: number }> = {
  pet: { energy: 0, happy: 5, weight: 0, bond: 1.2 },
  tickle: { energy: 1, happy: 6, weight: 0, bond: 1 },
  ball: { energy: 6, happy: 12, weight: -3, bond: 1.5 },
  toy: { energy: 4, happy: 10, weight: -2, bond: 1.5 },
  dance: { energy: 5, happy: 11, weight: -3, bond: 1.5 },
  game: { energy: 7, happy: 16, weight: -3, bond: 2.5 },
};

export function play(input: PetState, kind: PlayKind, quality = 1): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const name = input.name;
  if (input.asleep) return same(input, 'asleep', `Shh… ${name} is sleeping.`);
  const cost = PLAY_COST[kind];
  if (cost.energy > 0 && input.needs.energy < 8) return same(input, 'too-tired', `${name} is too tired to play. Time for a rest?`);
  if (kind !== 'pet' && input.sick === 2) return same(input, 'too-poorly', `${name} feels too poorly to play. Some medicine first?`);

  const pet = structuredClone(input);
  const mods = personalityMods(speciesById(pet.species).personality);
  const joy = kind === 'pet' || kind === 'tickle' ? mods.petJoy : mods.playJoy;
  const n = pet.needs;
  n.happy = clamp(n.happy + cost.happy * joy * (0.6 + 0.4 * quality));
  n.energy = clamp(n.energy - cost.energy);
  n.weight = clamp(n.weight + cost.weight);
  addBond(pet, cost.bond);
  if (kind === 'pet') pet.totals.pets++;
  if (kind !== 'pet' && kind !== 'tickle') {
    pet.totals.plays++;
    pet.care.plays++;
  }
  if (kind === 'game') pet.totals.games++;
  if (pet.alerts.attention) {
    delete pet.alerts.attention;
    n.discipline = clamp(n.discipline + 3);
    addBond(pet, 2);
  }
  if (n.happy >= TUNING.calls.sadBelow) delete pet.alerts.sad;
  const reaction: Reaction = kind === 'pet' ? 'pet' : kind === 'tickle' ? 'tickle' : 'play';
  const msg = kind === 'pet' ? `${name} loves that!` : kind === 'tickle' ? `Hee hee hee!` : `${name} had so much fun!`;
  return { pet, reaction, message: msg, changed: true };
}

export function clean(input: PetState): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  if (input.poops === 0 && input.needs.hygiene >= 95) return same(input, 'already-clean', `Everything is already sparkly clean!`);
  const pet = structuredClone(input);
  pet.poops = 0;
  pet.needs.hygiene = 100;
  pet.germs = Math.max(0, pet.germs - 3);
  pet.totals.cleans++;
  delete pet.alerts.poop;
  addBond(pet, 1);
  gentleBoost(pet);
  return { pet, reaction: 'clean', message: 'Squeaky clean!', changed: true };
}

export function medicine(input: PetState): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const name = input.name;
  if (!input.sick) {
    if (input.weak) {
      const pet = structuredClone(input);
      gentleBoost(pet);
      return { pet, reaction: 'medicine', message: `A little tonic helps ${name} feel stronger.`, changed: true };
    }
    return same(input, 'not-sick', `${name} is feeling fine, thank you! No medicine needed.`);
  }
  const pet = structuredClone(input);
  pet.medsNeeded = Math.max(0, pet.medsNeeded - 1);
  addBond(pet, 2);
  if (pet.medsNeeded > 0) {
    return { pet, reaction: 'medicine-more', message: `That helped! ${name} needs one more dose to feel all better.`, changed: true };
  }
  pet.sick = 0;
  pet.sickHours = 0;
  pet.germs = 0;
  pet.needs.health = Math.min(100, pet.needs.health + 15);
  pet.totals.cures++;
  delete pet.alerts.sick;
  gentleBoost(pet);
  return { pet, reaction: 'medicine', message: `${name} feels much better now!`, changed: true };
}

/** The Bed button: tuck the pet in (and turn the lights off), or wake it from a nap. */
export function bed(input: PetState, now: number, env: SimEnv): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const name = input.name;
  const hour = env.clock.local(now).hour;
  const night = isBedtime(input, hour);
  const evening = isEvening(input, hour);
  if (input.asleep) {
    const sp = speciesById(input.species);
    const toWake = (sp.sleep.wake - hour + 24) % 24;
    const morning = input.sleepKind === 'night' && toWake > 0 && toWake <= 2;
    if (morning && !input.weak) {
      const pet = structuredClone(input);
      wake(pet, now);
      return { pet, reaction: 'wake', message: `Rise and shine, ${input.name}! An early start today.`, changed: true };
    }
    if (night || (input.sleepKind === 'night' && !evening)) return same(input, 'stay-asleep', `${name} is fast asleep. It wakes up in the morning.`);
    if (input.weak) return same(input, 'stay-asleep', `${name} needs to rest a little longer.`);
    const pet = structuredClone(input);
    wake(pet, now);
    pet.needs.happy = clamp(pet.needs.happy - (pet.needs.energy < 50 ? 4 : 0));
    return { pet, reaction: 'wake', message: evening ? `${name} is up again for a little while!` : `Good morning, ${name}!`, changed: true };
  }
  if (!night && !evening && input.needs.energy >= 60) return same(input, 'not-sleepy', `${name} isn't sleepy yet!`);
  const pet = structuredClone(input);
  fallAsleep(pet, night || evening ? 'night' : 'nap', now);
  pet.lightsOn = false;
  delete pet.alerts.lights;
  addBond(pet, 0.5);
  return { pet, reaction: 'to-bed', message: evening ? `An early night. Sleep tight, ${name}!` : `Night night, ${name}.`, changed: true };
}

export function toggleLights(input: PetState, now: number): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const pet = structuredClone(input);
  pet.lightsOn = !pet.lightsOn;
  pet.darkAwakeHours = 0;
  if (!pet.lightsOn) delete pet.alerts.lights;
  else if (pet.asleep && !pet.weak) pet.alerts.lights = { since: now, counted: false };
  return { pet, reaction: pet.lightsOn ? 'lights-on' : 'lights-off', message: pet.lightsOn ? 'Lights on!' : pet.asleep ? 'Lights off. Sweet dreams!' : 'Lights off.', changed: true };
}

/** Gentle teaching. Only does anything when the pet is actually being cheeky. */
export function teach(input: PetState): ActionResult {
  const stop = blocked(input);
  if (stop) return stop;
  const name = input.name;
  if (input.asleep) return same(input, 'asleep', `Shh… ${name} is sleeping.`);
  if (!input.mischief) {
    if (input.alerts.attention) return same(input, 'just-wanted-play', `${name} isn't being naughty: it just wants to play with you!`);
    return same(input, 'nothing-to-teach', `${name} is being good! Nothing to teach right now.`);
  }
  const pet = structuredClone(input);
  const mischievous = speciesById(pet.species).personality === 'mischievous';
  pet.needs.discipline = clamp(pet.needs.discipline + (mischievous ? 24 : 20));
  pet.mischief = null;
  delete pet.alerts.cheeky;
  pet.care.taught++;
  pet.totals.taught++;
  addBond(pet, 1);
  return { pet, reaction: 'taught', message: `${name} understands. Good listening, ${name}!`, changed: true };
}

/** Age in friendly words. */
export function ageText(ageMs: number): string {
  const hours = ageMs / HOUR;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min old`;
  if (hours < 24) return `${Math.floor(hours)} hour${Math.floor(hours) === 1 ? '' : 's'} old`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} old`;
}

export function lifetimeText(ms: number): string {
  const hours = ms / HOUR;
  if (hours < 24) return `${Math.max(1, Math.round(hours))} hour${Math.round(hours) === 1 ? '' : 's'}`;
  const days = Math.floor(hours / 24);
  const rest = Math.floor(hours - days * 24);
  return `${days} day${days === 1 ? '' : 's'}${rest ? ` and ${rest} hour${rest === 1 ? '' : 's'}` : ''}`;
}
