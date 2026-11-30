/** Short-lived effects in world units: bubbles, sparkles, splashes, sonar rings, coin pops. */

export type ParticleKind = 'bubble' | 'sparkle' | 'splash' | 'ring' | 'star' | 'puff';

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  /** Drawn above the darkness (glowy things). */
  glow: boolean;
}

const MAX = 420;

export class Particles {
  readonly list: Particle[] = [];
  /** Reduced motion: fewer particles. */
  scale = 1;

  clear() {
    this.list.length = 0;
  }

  add(p: Omit<Particle, 'max'> & { max?: number }) {
    if (this.list.length >= MAX) this.list.shift();
    this.list.push({ ...p, max: p.max ?? p.life });
  }

  bubbles(x: number, y: number, n: number, spread = 0.3) {
    const count = Math.max(1, Math.round(n * this.scale));
    for (let i = 0; i < count; i++) {
      this.add({
        kind: 'bubble',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.8 - Math.random() * 1.2,
        life: 1 + Math.random() * 1.2,
        size: 0.05 + Math.random() * 0.09,
        color: '#ffffff',
        glow: false,
      });
    }
  }

  sparkles(x: number, y: number, n: number, color: string, spread = 0.6, speed = 1) {
    const count = Math.max(1, Math.round(n * this.scale));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 1.6) * speed;
      this.add({
        kind: Math.random() < 0.35 ? 'star' : 'sparkle',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.8,
        size: 0.06 + Math.random() * 0.1,
        color,
        glow: true,
      });
    }
  }

  splash(x: number, y: number) {
    const n = Math.round(16 * this.scale);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const v = 2 + Math.random() * 3;
      this.add({ kind: 'splash', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.4, size: 0.06 + Math.random() * 0.08, color: '#E8FBFF', glow: false });
    }
    this.add({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.7, size: 1.2, color: '#ffffff', glow: false });
  }

  ring(x: number, y: number, size: number, color: string, life = 1.2) {
    this.add({ kind: 'ring', x, y, vx: 0, vy: 0, life, size, color, glow: true });
  }

  puff(x: number, y: number, color: string) {
    const n = Math.round(8 * this.scale);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.add({ kind: 'puff', x, y, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, life: 0.5, size: 0.18, color, glow: false });
    }
  }

  update(dt: number) {
    const l = this.list;
    let w = 0;
    for (let i = 0; i < l.length; i++) {
      const p = l[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'bubble') {
        p.vx += Math.sin(p.life * 7 + p.size * 50) * 0.6 * dt;
        if (p.y < 0) p.life = 0;
      } else if (p.kind === 'splash') {
        p.vy += 9 * dt;
      } else if (p.kind === 'sparkle' || p.kind === 'star' || p.kind === 'puff') {
        p.vx *= 1 - Math.min(1, 2.5 * dt);
        p.vy *= 1 - Math.min(1, 2.5 * dt);
      }
      if (p.life > 0) l[w++] = p;
    }
    l.length = w;
  }
}
