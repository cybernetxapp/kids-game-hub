import { CLASSIC_MAP, eventAt, FINISH, rampAt, slideAt, trainStop, type BoardMap } from './board';
import { BOUNCY_MAX, BOUNCY_MIN, JACK_BACK, JACK_FORWARD, JACK_FORWARD_CHANCE, ROCKET, SLIPPERY, TUMBLE } from './events';
import { currentPlayer, mapOf, type Difficulty, type MatchState } from './match';
import type { Rand } from './rng';

/**
 * Computer opponents. They roll with exactly the same fair die as everyone else; difficulty only
 * changes how they decide and how quickly they play.
 *
 * The one real decision in a turn is when to spend a Wind-Up Key (an extra roll):
 * - Easy: a casual player who forgets about the key and uses it whenever the fancy takes it.
 * - Normal: uses the key on the very next turn.
 * - Hard: saves it for the best moment: a ramp within reach, the final stretch (an extra chance
 *   at the exact roll) or when a rival is close to winning.
 */

export interface AiStyle {
  label: string;
  blurb: string;
  /** Pause before the computer rolls, so children can follow along. */
  thinkMs: number;
}

export const AI_STYLES: Readonly<Record<Difficulty, AiStyle>> = {
  easy: { label: 'Easy', blurb: 'Relaxed and friendly', thinkMs: 1100 },
  normal: { label: 'Normal', blurb: 'A good fair game', thinkMs: 850 },
  hard: { label: 'Hard', blurb: 'Plays clever with bonuses', thinkMs: 650 },
};

/** Where a single die roll from `pos` is expected to leave you, on average. */
export function expectedLanding(pos: number, roll: number, shield = false, map: BoardMap = CLASSIC_MAP): number {
  const to = pos + roll;
  if (to > FINISH) return pos;
  if (to === FINISH) return FINISH;
  const ramp = rampAt(to, map);
  if (ramp) return ramp.to;
  const slide = slideAt(to, map);
  if (slide) return shield ? to : slide.to;
  switch (eventAt(to, map)) {
    case 'rocket':
      return Math.min(FINISH - 1, to + ROCKET);
    case 'train':
      return trainStop(to, map);
    case 'bouncy':
      return Math.min(FINISH - 1, to + (BOUNCY_MIN + BOUNCY_MAX) / 2);
    case 'jack':
      return shield ? to + JACK_FORWARD * JACK_FORWARD_CHANCE : to + JACK_FORWARD * JACK_FORWARD_CHANCE - JACK_BACK * (1 - JACK_FORWARD_CHANCE);
    case 'tumble':
      return shield ? to : to - TUMBLE;
    case 'slippery':
      return shield ? to : to - SLIPPERY;
    default:
      return to;
  }
}

/** Average squares gained by one roll from `pos`. */
export function expectedGain(pos: number, shield = false, map: BoardMap = CLASSIC_MAP): number {
  let sum = 0;
  for (let d = 1; d <= 6; d++) sum += expectedLanding(pos, d, shield, map) - pos;
  return sum / 6;
}

/** Should the computer player whose turn it is spend their Wind-Up Key before rolling? */
export function aiUseKey(state: MatchState, difficulty: Difficulty, rand: Rand): boolean {
  if (state.bonusRoll) return false;
  const who = currentPlayer(state);
  const me = state.players[who];
  if (!me.key) return false;
  switch (difficulty) {
    case 'easy':
      return rand() < 0.35;
    case 'normal':
      return true;
    case 'hard': {
      const toGo = FINISH - me.pos;
      if (toGo <= 6) return true;
      const rivalClose = state.players.some((p, i) => i !== who && FINISH - p.pos <= 12);
      if (rivalClose) return true;
      return expectedGain(me.pos, me.shield, mapOf(state)) >= 5;
    }
  }
}
