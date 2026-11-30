import { circle, drawGlow, roundRect, starPath, type Ctx } from './draw';

export type ParticleShape = 'dot' | 'star' | 'square' | 'ring' | 'puff' | 'confetti';

interface Particle {
  alive: boolean;
  /** World coordinates (tiles), or screen pixels when `screen` is true. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  grow: number;
  color: string;
  shape: ParticleShape;
  rot: number;
  spin: number;
  glow: boolean;
  screen: boolean;
}

export interface EmitOptions {
  count: number;
  colors: readonly string[];
  shape?: ParticleShape;
  speed?: [number, number];
  /** Direction in radians (0 = right, PI/2 = up). */
  angle?: number;
  spread?: number;
  life?: [number, number];
  size?: [number, number];
  gravity?: number;
  drag?: number;
  grow?: number;
  glow?: boolean;
  screen?: boolean;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** A fixed pool of particles: no allocation while playing. */
export class Particles {
  private readonly pool: Particle[];
  private cursor = 0;
  scale = 1;

  constructor(size = 420) {
    this.pool = Array.from({ length: size }, () => ({
      alive: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      gravity: 0,
      drag: 0,
      life: 0,
      maxLife: 1,
      size: 0,
      grow: 0,
      color: '#fff',
      shape: 'dot' as ParticleShape,
      rot: 0,
      spin: 0,
      glow: false,
      screen: false,
    }));
  }

  clear(): void {
    for (const p of this.pool) p.alive = false;
  }

  emit(x: number, y: number, o: EmitOptions): void {
    const n = Math.max(1, Math.round(o.count * this.scale));
    for (let i = 0; i < n; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      const a = (o.angle ?? Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const sp = rand(...(o.speed ?? [2, 6]));
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.gravity = o.gravity ?? 0;
      p.drag = o.drag ?? 1.5;
      p.maxLife = p.life = rand(...(o.life ?? [0.4, 0.8]));
      p.size = rand(...(o.size ?? [0.08, 0.18]));
      p.grow = o.grow ?? 0;
      p.color = o.colors[Math.floor(Math.random() * o.colors.length)];
      p.shape = o.shape ?? 'dot';
      p.rot = Math.random() * Math.PI * 2;
      p.spin = rand(-8, 8);
      p.glow = o.glow ?? false;
      p.screen = o.screen ?? false;
    }
  }

  update(dt: number): void {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d - p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.size += p.grow * dt;
    }
  }

  /** `toScreen` maps world tiles to pixels; `unit` is pixels per tile. */
  draw(ctx: Ctx, toScreenX: (x: number) => number, toScreenY: (y: number) => number, unit: number): void {
    for (const p of this.pool) {
      if (!p.alive) continue;
      const t = p.life / p.maxLife;
      const sx = p.screen ? p.x : toScreenX(p.x);
      // Screen-space particles use y-down pixels and inverted gravity sign is handled by caller.
      const sy = p.screen ? p.y : toScreenY(p.y);
      const r = p.size * (p.screen ? 1 : unit);
      const alpha = p.shape === 'confetti' ? Math.min(1, t * 3) : t;
      if (p.glow) drawGlow(ctx, p.color, sx, sy, r * 3, alpha * 0.8);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      switch (p.shape) {
        case 'dot':
          circle(ctx, sx, sy, r);
          ctx.fill();
          break;
        case 'puff':
          ctx.globalAlpha = alpha * 0.6;
          circle(ctx, sx, sy, r);
          ctx.fill();
          break;
        case 'ring':
          ctx.lineWidth = Math.max(1, r * 0.25 * t);
          circle(ctx, sx, sy, r);
          ctx.stroke();
          break;
        case 'star':
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(p.rot);
          starPath(ctx, 0, 0, r, r * 0.45);
          ctx.fill();
          ctx.restore();
          break;
        case 'square':
        case 'confetti':
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(p.rot);
          ctx.scale(1, p.shape === 'confetti' ? Math.abs(Math.cos(p.rot * 1.3)) + 0.15 : 1);
          roundRect(ctx, -r, -r * 0.6, r * 2, r * 1.2, r * 0.3);
          ctx.fill();
          ctx.restore();
          break;
      }
    }
    ctx.globalAlpha = 1;
  }
}
