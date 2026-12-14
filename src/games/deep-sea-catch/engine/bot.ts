import { RARITY, rarityRank } from '../data/rarity';
import type { Dive, FishInst, SteerInput } from './Dive';

/**
 * A simple autopilot used by the balance tests and the dev helper (`__deepSea.bot(true)`).
 * It plays like a sensible child: sinks to the end of the line, steers towards the most
 * valuable fish it can see below, and hooks the best catch it can reach.
 */
export interface BotState {
  /** Seconds spent waiting at the end of the line. */
  waited: number;
}

export function createBot(): BotState {
  return { waited: 0 };
}

const worth = (f: FishInst) => f.def.value * (1 + rarityRank(f.def.rarity) * 0.1);

export function botStep(dive: Dive, bot: BotState, dt: number): SteerInput {
  if (!dive.active) return { steer: 0, dragX: null };
  const L = dive.loadout;
  const nearEnd = dive.mode === 'bottom' || dive.hook.y > L.maxDepthU - 3;
  if (dive.mode === 'bottom') bot.waited += dt;

  // Like a child chasing depth: keep going down past ordinary fish, hook something good near
  // the end of the line, or a genuinely special fish (epic and up) wherever it shows up.
  if (dive.target && !dive.targetTooBig) {
    const rank = rarityRank(dive.target.def.rarity);
    const deepEnough = dive.hook.y > L.maxDepthU * 0.7;
    if (rank >= 3 || (rank >= 2 && deepEnough) || nearEnd) dive.strike();
  }
  if (dive.mode === 'bottom' && bot.waited > 12) dive.reelIn();
  if (!dive.active) return { steer: 0, dragX: null };

  // Treasure is worth a detour, if it can still be reached on the way down.
  for (const q of dive.allTreasures()) {
    const dy = q.y - dive.hook.y;
    if (dy > -0.5 && dy < 6) return { steer: 0, dragX: q.x };
  }

  let best: FishInst | null = null;
  let score = -Infinity;
  for (const f of dive.allFish()) {
    if (f.def.size > L.maxFishSize) continue;
    const dy = f.y - dive.hook.y;
    if (dy < -1 || dy > 8) continue;
    const dx = Math.abs(f.x - dive.hook.x);
    const sc = worth(f) * (RARITY[f.def.rarity].stars >= 3 ? 2 : 1) - dx * 2 - Math.max(0, dy) * 3;
    if (sc > score) {
      score = sc;
      best = f;
    }
  }
  return { steer: 0, dragX: best ? best.x : null };
}
