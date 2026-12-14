/** When to tap, and when to hold, in simulation steps. */
export interface Inputs {
  taps: number[];
  /** [from, to) steps during which the screen is held. */
  holds: Array<[number, number]>;
}

/** Turns solved inputs into a function the game loop can ask "tap now? holding?". */
export function inputPlayer({ taps, holds }: Inputs): (step: number) => { tap: boolean; held: boolean } {
  const set = new Set(taps);
  return (step) => ({ tap: set.has(step), held: holds.some(([a, b]) => step >= a && step < b) });
}
