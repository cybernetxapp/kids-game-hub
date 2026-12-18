import { aiUseKey, AI_STYLES } from './ai';
import { currentPlayer, takeTurn, type MatchState, type Step, type TurnContext } from './match';
import { fairRandom, rollDie, type Rand } from './rng';

/**
 * The one place a match changes. It owns the state and a simple lock:
 *
 *   ready ──roll()──▶ animating ──finishAnimation()──▶ ready (next player) … ──▶ over
 *
 * - Only `ready` accepts a roll, and only from the player whose turn it is, so double taps,
 *   two players tapping at once, or tapping during a computer turn all do nothing.
 * - The whole turn is worked out (and saved) the moment the die is rolled. The screen then plays
 *   the script; if the app is closed half way, the saved state is already the finished turn.
 * - Computer players roll by themselves after a short pause, with the same `rollDie` as humans.
 */

export type Phase = 'ready' | 'animating' | 'over';

export interface Timers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export interface ControllerOptions {
  state: MatchState;
  rand?: Rand;
  pickToy?: TurnContext['pickToy'];
  /** Called with every committed turn, before it is animated (save here). */
  onCommit?: (state: MatchState, steps: Step[]) => void;
  timers?: Timers;
  /** Multiplies computer thinking time (e.g. 0.5 for fast animations). */
  pace?: number;
  /** Start paused: computer players wait until `resume()` (the match screen calls it once it is showing). */
  startPaused?: boolean;
}

export class MatchController {
  state: MatchState;
  phase: Phase;
  /** Steps of the turn being animated. */
  script: Step[] | null = null;
  /** Increases with every turn so stale animation callbacks are ignored. */
  scriptId = 0;
  paused = false;
  private rand: Rand;
  private opts: ControllerOptions;
  private timers: Timers;
  private aiTimer: unknown = null;
  private listeners = new Set<() => void>();
  private disposed = false;

  constructor(opts: ControllerOptions) {
    this.opts = opts;
    this.state = opts.state;
    this.rand = opts.rand ?? fairRandom;
    this.timers = opts.timers ?? realTimers;
    this.phase = opts.state.winner !== null ? 'over' : 'ready';
    this.paused = opts.startPaused ?? false;
    this.scheduleAi();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const l of [...this.listeners]) l();
  }

  get current(): number {
    return currentPlayer(this.state);
  }

  /** True when a human may press Roll right now. */
  canHumanRoll(): boolean {
    return !this.disposed && !this.paused && this.phase === 'ready' && this.state.players[this.current].kind === 'human';
  }

  /** A human presses Roll. Ignored unless it is `player`'s turn and nothing else is happening. */
  roll(player: number, useKey = false): boolean {
    if (!this.canHumanRoll() || player !== this.current) return false;
    return this.commit(useKey);
  }

  private commit(useKey: boolean): boolean {
    if (this.phase !== 'ready' || this.disposed) return false;
    const value = rollDie(this.rand);
    const { state, steps } = takeTurn(this.state, { roll: value, useKey }, { rand: this.rand, pickToy: this.opts.pickToy });
    this.state = state;
    this.script = steps;
    this.scriptId++;
    this.phase = 'animating';
    this.opts.onCommit?.(state, steps);
    this.emit();
    return true;
  }

  /** The screen has finished showing the turn with this id. */
  finishAnimation(id = this.scriptId): void {
    if (id !== this.scriptId || this.phase !== 'animating') return;
    this.script = null;
    this.phase = this.state.winner !== null ? 'over' : 'ready';
    this.emit();
    this.scheduleAi();
  }

  pause(): void {
    this.paused = true;
    this.cancelAi();
    this.emit();
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.emit();
    this.scheduleAi();
  }

  dispose(): void {
    this.disposed = true;
    this.cancelAi();
    this.listeners.clear();
  }

  private cancelAi() {
    if (this.aiTimer !== null) this.timers.clear(this.aiTimer);
    this.aiTimer = null;
  }

  private scheduleAi() {
    this.cancelAi();
    if (this.disposed || this.paused || this.phase !== 'ready') return;
    const p = this.state.players[this.current];
    if (p.kind !== 'ai') return;
    const style = AI_STYLES[this.state.difficulty];
    const ms = Math.round(style.thinkMs * (this.opts.pace ?? 1));
    const id = this.scriptId;
    this.aiTimer = this.timers.set(() => {
      this.aiTimer = null;
      if (id !== this.scriptId || this.paused || this.phase !== 'ready') return;
      this.commit(aiUseKey(this.state, this.state.difficulty, this.rand));
    }, ms);
  }
}
