import { speciesById } from '../data/species';
import type { FormId, PetState } from './types';

/**
 * How a teen chooses its grown-up form.
 *
 * Four simple, explainable care styles, scored from the whole child + teen stages:
 *   - Care points: how full, happy, clean and healthy the pet stayed, minus missed calls.
 *   - Play points: how often it was played with.
 *   - Rest points: how well it slept (lights off at bedtime), plus a bonus for sleepy/calm pets.
 *   - If a lot of calls were missed, it becomes a "scamp": a cheeky, scruffier form.
 * The evolution screen tells the child in one sentence why.
 */

export interface EvolutionScores {
  care: number;
  play: number;
  rest: number;
  mistakes: number;
}

export function evolutionScores(pet: PetState): EvolutionScores {
  const c = pet.care;
  const avg = c.hours >= 1 ? c.careSum / c.hours : 70;
  const days = Math.max(0.5, c.hours / 14);
  const sleepRatio = c.sleepTotal >= 1 ? c.sleepGood / c.sleepTotal : 0.5;
  const pers = speciesById(pet.species).personality;
  const care = avg - c.mistakes * 2 + pet.needs.discipline / 10 + c.taught * 2 - c.missedTeach * 2;
  const play = (c.plays / days) * 5 + (pers === 'energetic' || pers === 'playful' ? 8 : 0) + Math.max(0, 50 - pet.needs.weight) * 0.4;
  const rest = sleepRatio * 70 + (pers === 'sleepy' || pers === 'calm' ? 16 : 0) - (c.plays / days) * 2;
  return { care, play, rest, mistakes: c.mistakes };
}

export function chooseForm(pet: PetState): { form: FormId; why: string } {
  const s = evolutionScores(pet);
  const name = pet.name;
  if (s.care < 30 || s.mistakes >= 18) {
    return { form: 'scamp', why: `${name} missed out on some care while growing up, so it became a cheeky little scamp.` };
  }
  // Very good care wins unless play or rest clearly stood out more.
  const star = s.care + 8;
  if (s.play >= 75 && s.play >= star - 10 && s.play >= s.rest) {
    return { form: 'sporty', why: `All that playing made ${name} super sporty!` };
  }
  if (s.rest >= 75 && s.rest >= star - 12) {
    return { form: 'dreamy', why: `Lots of good, cosy sleep made ${name} calm and dreamy.` };
  }
  if (s.care >= 72) {
    return { form: 'star', why: `${name} was looked after so well that it shines like a star!` };
  }
  // Good-enough care: the bigger of play and rest decides.
  if (s.play >= s.rest) return { form: 'sporty', why: `Playing together made ${name} sporty and bouncy!` };
  return { form: 'dreamy', why: `Peaceful nights made ${name} calm and dreamy.` };
}

/** Short, friendly hints shown in the Pet Book about how to reach each form. */
export const FORM_HINTS: Record<FormId, string> = {
  star: 'Keep it fed, happy, clean and healthy, and answer its calls.',
  sporty: 'Play lots of games and toys together.',
  dreamy: 'Turn the lights off at bedtime so it sleeps well. Calm and sleepy pets love this.',
  scamp: 'Happens when lots of calls are missed while it is growing up.',
};
