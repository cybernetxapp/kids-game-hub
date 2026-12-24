/**
 * Pausable timers for animations. Everything the match screen waits on goes through one Clock,
 * so pausing the game freezes the animation exactly where it is and closing the game clears
 * every timer (no leaks, nothing fires after unmount). It reads `performance.now()`, not the
 * wall clock, so changing the time on the device during a pause can't freeze or rush a match.
 */
export class Clock {
  private timers = new Map<number, { fn: () => void; due: number; handle: ReturnType<typeof setTimeout> | null; left: number }>();
  private next = 1;
  private paused = false;

  after(ms: number, fn: () => void): number {
    const id = this.next++;
    const t = { fn, due: performance.now() + ms, handle: null as ReturnType<typeof setTimeout> | null, left: ms };
    this.timers.set(id, t);
    if (!this.paused) t.handle = setTimeout(() => this.fire(id), ms);
    return id;
  }

  /** Promise version for sequencing. */
  wait(ms: number): Promise<void> {
    return new Promise((res) => this.after(ms, res));
  }

  /** Fires a pending timer right away (used for "tap to skip"). */
  skip(id: number): void {
    const t = this.timers.get(id);
    if (!t) return;
    if (t.handle) clearTimeout(t.handle);
    this.fire(id);
  }

  private fire(id: number) {
    const t = this.timers.get(id);
    if (!t) return;
    this.timers.delete(id);
    t.fn();
  }

  pause(): void {
    if (this.paused) return;
    this.paused = true;
    const now = performance.now();
    for (const t of this.timers.values()) {
      if (t.handle) clearTimeout(t.handle);
      t.handle = null;
      t.left = Math.max(0, t.due - now);
    }
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    const now = performance.now();
    for (const [id, t] of this.timers) {
      t.due = now + t.left;
      t.handle = setTimeout(() => this.fire(id), t.left);
    }
  }

  get isPaused(): boolean {
    return this.paused;
  }

  clear(): void {
    for (const t of this.timers.values()) if (t.handle) clearTimeout(t.handle);
    this.timers.clear();
  }
}
