import { Pool } from '../engine/pool';

/** Sparkles, confetti, expanding rings and floating numbers. All pooled, all capped. */

export type BitKind = 'dot' | 'star' | 'confetti' | 'puff' | 'leaf' | 'heart' | 'snow' | 'note';

export interface Bit {
  kind: BitKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  size: number;
  age: number;
  life: number;
  rot: number;
  spin: number;
  color: string;
}

export interface Ring {
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  color: string;
  /** 0 = plain, 1 = fancy (evolved). */
  big: boolean;
}

export interface Num {
  x: number;
  y: number;
  v: number;
  crit: boolean;
  age: number;
}

/** A jagged flash of lightning between two spots. */
export interface Arc {
  x: number;
  y: number;
  x2: number;
  y2: number;
  age: number;
  color: string;
}

export interface Say {
  text: string;
  x: number;
  y: number;
  age: number;
  life: number;
  color: string;
}

export class Fx {
  readonly bits = new Pool<Bit>(() => ({ kind: 'dot', x: 0, y: 0, vx: 0, vy: 0, g: 0, size: 0, age: 0, life: 0, rot: 0, spin: 0, color: '' }), 420);
  readonly rings = new Pool<Ring>(() => ({ x: 0, y: 0, r: 0, age: 0, life: 0, color: '', big: false }), 46);
  readonly nums = new Pool<Num>(() => ({ x: 0, y: 0, v: 0, crit: false, age: 0 }), 44);
  readonly arcs = new Pool<Arc>(() => ({ x: 0, y: 0, x2: 0, y2: 0, age: 0, color: '' }), 40);
  readonly says: Say[] = [];
  /** 0..1, how much sparkle the device (or the Calm Motion setting) allows. */
  amount = 1;
  shake = 0;
  flash = 0;
  flashColor = '#ffffff';
  showNums = true;
  /** 0..1, how much is going on. Small effects step back when it is high, so the critter stands out. */
  busy = 0;
  private hits = 0;
  private numBudget = 0;

  reset(): void {
    this.bits.clear();
    this.rings.clear();
    this.nums.clear();
    this.arcs.clear();
    this.says.length = 0;
    this.shake = this.flash = this.busy = this.hits = 0;
  }

  bit(kind: BitKind, x: number, y: number, vx: number, vy: number, size: number, life: number, color: string, g = 0): void {
    const b = this.bits.spawn();
    if (!b) return;
    b.kind = kind;
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.g = g;
    b.size = size;
    b.age = 0;
    b.life = life;
    b.rot = Math.random() * 6.28;
    b.spin = (Math.random() - 0.5) * 10;
    b.color = color;
  }

  burst(kind: BitKind, x: number, y: number, n: number, speed: number, size: number, life: number, colors: readonly string[], g = 0): void {
    const m = Math.max(1, Math.round(n * this.amount));
    for (let i = 0; i < m; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.bit(kind, x, y, Math.cos(a) * s, Math.sin(a) * s * 0.85 - (g ? speed * 0.35 : 0), size * (0.6 + Math.random() * 0.6), life * (0.6 + Math.random() * 0.5), colors[i % colors.length], g);
    }
  }

  ring(x: number, y: number, r: number, color: string, big = false, life = 0.34): void {
    const q = this.rings.spawn();
    if (!q) return;
    q.x = x;
    q.y = y;
    q.r = r;
    q.age = 0;
    q.life = life;
    q.color = color;
    q.big = big;
  }

  arc(x: number, y: number, x2: number, y2: number, color: string): void {
    const a = this.arcs.spawn();
    if (!a) return;
    a.x = x;
    a.y = y;
    a.x2 = x2;
    a.y2 = y2;
    a.age = 0;
    a.color = color;
  }

  num(x: number, y: number, v: number, crit: boolean): void {
    if (!this.showNums || this.numBudget <= 0) return;
    if (!crit && (this.nums.count > 14 || Math.random() < this.busy * 0.75)) return;
    this.numBudget--;
    const n = this.nums.spawn();
    if (!n) return;
    n.x = x + (Math.random() - 0.5) * 16;
    n.y = y;
    n.v = Math.max(1, Math.round(v));
    n.crit = crit;
    n.age = 0;
  }

  say(text: string, x: number, y: number, color: string, life = 1.3): void {
    if (this.says.length > 4) this.says.shift();
    this.says.push({ text, x, y, age: 0, life, color });
  }

  /** One more hit landed (for `busy`). */
  countHit(): void {
    this.hits++;
  }
  /** How many small effects of one kind may start in a frame. */
  allow(n: number): number {
    return n * (1 - this.busy * 0.6);
  }
  /** Ease `busy` towards what the last `dt` seconds looked like. */
  feelCrowd(shots: number, dt: number): void {
    if (dt <= 0) return;
    const load = this.hits / dt / 90 + shots / 130 - 0.25;
    this.hits = 0;
    this.busy += (Math.max(0, Math.min(1, load)) - this.busy) * Math.min(1, dt * 2);
  }

  quake(v: number): void {
    this.shake = Math.min(1, Math.max(this.shake, v));
  }

  update(dt: number): void {
    this.numBudget = 3;
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    const { bits, rings, nums, says } = this;
    for (let i = bits.count - 1; i >= 0; i--) {
      const b = bits.items[i];
      b.age += dt;
      if (b.age >= b.life) {
        bits.kill(i);
        continue;
      }
      b.vy += b.g * dt;
      const k = 1 - Math.min(0.9, dt * 2.4);
      b.vx *= k;
      if (!b.g) b.vy *= k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
    }
    for (let i = rings.count - 1; i >= 0; i--) {
      rings.items[i].age += dt;
      if (rings.items[i].age >= rings.items[i].life) rings.kill(i);
    }
    for (let i = this.arcs.count - 1; i >= 0; i--) {
      this.arcs.items[i].age += dt;
      if (this.arcs.items[i].age > 0.2) this.arcs.kill(i);
    }
    for (let i = nums.count - 1; i >= 0; i--) {
      nums.items[i].age += dt;
      if (nums.items[i].age > 0.62) nums.kill(i);
    }
    for (let i = says.length - 1; i >= 0; i--) {
      says[i].age += dt;
      if (says[i].age > says[i].life) says.splice(i, 1);
    }
  }
}
