/**
 * Object pool. Live things sit in `items[0 .. count-1]`; everything after that is waiting to be
 * reused, so a busy run creates no garbage. Loop backwards when you may `kill` while looping.
 */
export class Pool<T> {
  readonly items: T[] = [];
  count = 0;
  readonly max: number;
  private readonly make: () => T;

  constructor(make: () => T, max: number) {
    this.make = make;
    this.max = max;
  }

  /** Returns a recycled object (reset every field you use), or null when the pool is full. */
  spawn(): T | null {
    if (this.count >= this.max) return null;
    if (this.count === this.items.length) this.items.push(this.make());
    return this.items[this.count++];
  }

  kill(i: number): void {
    const last = --this.count;
    const dead = this.items[i];
    this.items[i] = this.items[last];
    this.items[last] = dead;
  }

  clear(): void {
    this.count = 0;
  }
}
