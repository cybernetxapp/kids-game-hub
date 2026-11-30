import type { Rules } from './constants';
import type { LevelDef } from './types';
import { World, type WorldState } from './world';

/**
 * Level solver used by the automated tests (and handy when designing levels).
 *
 * It explores every meaningful tap timing, step by step, and keeps one copy of each distinct
 * situation. Because the run speed is constant, Pip's x position depends only on time, so a
 * situation is fully described by height, vertical speed and a few flags.
 */
export interface SolveOptions {
  /** Only try taps every N simulation steps (N / 120 s). Coarser = proves a wider timing window. */
  granularity?: number;
  /** Bit mask of stars that must be collected on the way. */
  requireStars?: number;
}

export interface SolveResult {
  ok: boolean;
  /** Simulation steps at which to tap, for a winning run. */
  taps: number[];
  stars: number;
  /** How far the best attempt got, 0..1 (useful when a level is impossible). */
  reached: number;
}

interface Node {
  state: WorldState;
  taps: TapList | null;
}

interface TapList {
  step: number;
  prev: TapList | null;
}

function key(s: WorldState): string {
  return `${s.y.toFixed(3)}|${s.vy.toFixed(2)}|${s.grounded ? 1 : 0}|${s.jumped ? 1 : 0}|${s.airTime.toFixed(2)}|${s.stars}|${s.lastPad}|${s.lastOrb}`;
}

export function solveLevel(level: LevelDef, rules: Rules, options: SolveOptions = {}): SolveResult {
  const granularity = options.granularity ?? 3;
  const required = options.requireStars ?? 0;
  const world = new World(level, rules);
  let frontier: Node[] = [{ state: world.snapshot(), taps: null }];
  let step = 0;
  let reached = 0;

  while (frontier.length) {
    const next = new Map<string, Node>();
    const decide = step % granularity === 0;
    for (const node of frontier) {
      world.restore(node.state);
      const options = decide && world.canAct() ? [false, true] : [false];
      for (const tap of options) {
        world.restore(node.state);
        world.events.length = 0;
        world.step(tap, false);
        const s = world.state;
        if (s.dead) continue;
        const taps = tap ? { step, prev: node.taps } : node.taps;
        if (s.finished) {
          if ((s.stars & required) === required) {
            const list: number[] = [];
            for (let t: TapList | null = taps; t; t = t.prev) list.push(t.step);
            return { ok: true, taps: list.reverse(), stars: s.stars, reached: 1 };
          }
          continue;
        }
        // Drop runs that have passed a required star without collecting it.
        if (required && missedRequiredStar(world, required)) continue;
        const k = key(s);
        if (!next.has(k)) next.set(k, { state: world.snapshot(), taps });
      }
    }
    frontier = [...next.values()];
    if (frontier.length) {
      world.restore(frontier[0].state);
      reached = Math.max(reached, world.progress);
    }
    step++;
  }
  return { ok: false, taps: [], stars: 0, reached };
}

function missedRequiredStar(world: World, required: number): boolean {
  const x = world.x;
  for (let i = 0; i < world.stars.length; i++) {
    if (required & (1 << i) && !(world.state.stars & (1 << i)) && world.stars[i].x + 1.5 < x) return true;
  }
  return false;
}

/** Replays a list of tap steps through a fresh world. Returns the final state. */
export function replay(level: LevelDef, rules: Rules, taps: number[]): WorldState {
  const world = new World(level, rules);
  const set = new Set(taps);
  for (let step = 0; step < 200_000; step++) {
    world.step(set.has(step), false);
    if (world.state.dead || world.state.finished) break;
  }
  return world.state;
}
