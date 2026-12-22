import { STEP, type Rules } from './constants';
import { inputPlayer, type Inputs } from './inputs';
import type { LevelDef } from './types';
import { World, type WorldState } from './world';

/**
 * Level solver used by the automated tests (and handy when designing levels).
 *
 * It explores every meaningful tap timing, step by step, and keeps one copy of each distinct
 * situation. Because the run speed is constant, Pip's x position depends only on time, so a
 * situation is fully described by height, vertical speed and a few flags.
 *
 * Where holding matters (parasol, cloud ride) it also tries holding and letting go, every
 * HOLD_STEPS steps, and treats nearly identical flights as the same one to stay fast. Whatever
 * it returns is a real run, so `replay` always reproduces it.
 */
export interface SolveOptions {
  /** Only try taps every N simulation steps (N / 120 s). Coarser = proves a wider timing window. */
  granularity?: number;
  /** Bit mask of stars that must be collected on the way. */
  requireStars?: number;
  /** Start here instead of at the beginning, e.g. from a checkpoint. */
  from?: WorldState;
  /** Seconds (game time) before the first tap or hold, like a child getting their bearings. */
  reaction?: number;
}

export interface SolveResult extends Inputs {
  ok: boolean;
  stars: number;
  /** How far the best attempt got, 0..1 (useful when a level is impossible). */
  reached: number;
}

/** A hold is only started or ended every 0.2 s: relaxed timing for a child. */
const HOLD_STEPS = 24;

interface Node {
  state: WorldState;
  held: boolean;
  inputs: InputList | null;
}

interface InputList {
  step: number;
  kind: 'tap' | 'down' | 'up';
  prev: InputList | null;
}

function key(s: WorldState, held: boolean, flying: boolean): string {
  const flight = flying ? `${Math.round(s.y / 0.2)}~${Math.round(s.vy / 1)}~${held ? 1 : 0}` : `${s.y.toFixed(3)}|${s.vy.toFixed(2)}`;
  return `${flight}|${s.grounded ? 1 : 0}|${s.jumped ? 1 : 0}|${s.airTime.toFixed(2)}|${s.stars}|${s.lastPad}|${s.lastOrb}|${s.shield ? 1 : 0}|${s.safe > 0 ? 1 : 0}|${s.lastParasol}`;
}

export function solveLevel(level: LevelDef, rules: Rules, options: SolveOptions = {}): SolveResult {
  const granularity = options.granularity ?? 3;
  const required = options.requireStars ?? 0;
  const world = new World(level, rules);
  if (options.from) world.restore(options.from);
  const ready = Math.round((options.reaction ?? 0) / STEP);
  let frontier: Node[] = [{ state: world.snapshot(), held: false, inputs: null }];
  let step = 0;
  let reached = 0;

  while (frontier.length) {
    const next = new Map<string, Node>();
    const decideTap = step >= ready && step % granularity === 0;
    const decideHold = step >= ready && step % HOLD_STEPS === 0;
    for (const node of frontier) {
      world.restore(node.state);
      const taps = decideTap && world.canAct() ? [false, true] : [false];
      const holds = !world.wantsHold() ? [false] : decideHold ? [false, true] : [node.held];
      for (const tap of taps) {
        for (const held of holds) {
          world.restore(node.state);
          world.events.length = 0;
          world.step(tap, held);
          const s = world.state;
          if (s.dead) continue;
          let inputs = node.inputs;
          if (held !== node.held) inputs = { step, kind: held ? 'down' : 'up', prev: inputs };
          if (tap) inputs = { step, kind: 'tap', prev: inputs };
          if (s.finished) {
            if ((s.stars & required) === required) return { ok: true, ...unroll(inputs, step), stars: s.stars, reached: 1 };
            continue;
          }
          // Drop runs that have passed a required star without collecting it.
          if (required && missedRequiredStar(world, required)) continue;
          const k = key(s, held, world.wantsHold());
          if (!next.has(k)) next.set(k, { state: world.snapshot(), held, inputs });
        }
      }
    }
    frontier = [...next.values()];
    if (frontier.length) {
      world.restore(frontier[0].state);
      reached = Math.max(reached, world.progress);
    }
    step++;
  }
  return { ok: false, taps: [], holds: [], stars: 0, reached };
}

function unroll(list: InputList | null, end: number): Inputs {
  const all: InputList[] = [];
  for (let i = list; i; i = i.prev) all.push(i);
  all.reverse();
  const taps: number[] = [];
  const holds: Array<[number, number]> = [];
  for (const i of all) {
    if (i.kind === 'tap') taps.push(i.step);
    else if (i.kind === 'down') holds.push([i.step, end + 1]);
    else holds[holds.length - 1][1] = i.step;
  }
  return { taps, holds };
}

function missedRequiredStar(world: World, required: number): boolean {
  const x = world.x;
  for (let i = 0; i < world.stars.length; i++) {
    if (required & (1 << i) && !(world.state.stars & (1 << i)) && world.stars[i].x + 1.5 < x) return true;
  }
  return false;
}

/** Replays solved inputs through a fresh world. Returns the final state. */
export function replay(level: LevelDef, rules: Rules, inputs: Inputs): WorldState {
  const world = new World(level, rules);
  const play = inputPlayer(inputs);
  for (let step = 0; step < 400_000; step++) {
    const { tap, held } = play(step);
    world.step(tap, held);
    if (world.state.dead || world.state.finished) break;
  }
  return world.state;
}
