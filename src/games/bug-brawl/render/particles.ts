import { alpha, hsl } from './color';
import { heart, star } from './cosmeticArt';

/**
 * Lightweight particle system in screen space. Positions are in world units (x, y on the floor,
 * z height) and are projected by the renderer each frame, so effects follow the camera.
 */

export type PKind = 'dot' | 'spark' | 'ring' | 'puff' | 'star' | 'leaf' | 'petal' | 'bubble' | 'text' | 'confetti' | 'heart' | 'note' | 'flash';

export interface Particle {
  kind: PKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  life: number;
  max: number;
  size: number;
  grow: number;
  color: string;
  color2?: string;
  rot: number;
  vr: number;
  text?: string;
  /** Rainbow colour cycling. */
  rainbow?: boolean;
  drag: number;
}

export type Project = (x: number, y: number, z: number) => { sx: number; sy: number; k: number };

export class Particles {
  list: Particle[] = [];
  /** Fewer, calmer effects when Calm Motion is on. */
  scale = 1;
  max = 600;

  add(p: Partial<Particle> & { kind: PKind; x: number; y: number }): void {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 1, max: p.life ?? 1, size: 4, grow: 0, color: '#fff', rot: 0, vr: 0, drag: 0, ...p } as Particle);
  }

  private n(count: number) {
    return Math.max(1, Math.round(count * this.scale));
  }

  burst(x: number, y: number, z: number, count: number, color: string, speed = 4, kind: PKind = 'spark', size = 4, life = 0.45) {
    for (let i = 0; i < this.n(count); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.add({ kind, x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.4, vz: Math.sin(a) * s * 0.8 + speed * 0.2, g: kind === 'spark' ? 6 : 3, life: life * (0.7 + Math.random() * 0.6), size: size * (0.7 + Math.random() * 0.6), color, rot: a, vr: (Math.random() - 0.5) * 10, drag: 2 });
    }
  }

  ring(x: number, y: number, z: number, r: number, color: string, life = 0.4, width = 4) {
    this.add({ kind: 'ring', x, y, z, size: r, grow: 0, life, color, rot: width });
  }

  puff(x: number, y: number, z: number, count: number, color: string, size = 10, life = 0.7) {
    for (let i = 0; i < this.n(count); i++) {
      const a = Math.random() * Math.PI * 2;
      this.add({ kind: 'puff', x: x + Math.cos(a) * 0.2, y: y + Math.sin(a) * 0.1, z: z + Math.random() * 0.2, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 0.4, vz: 0.6 + Math.random() * 0.8, life: life * (0.7 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.6), grow: size * 0.8, color, drag: 2 });
    }
  }

  text(x: number, y: number, z: number, text: string, color: string, size = 20, life = 0.9) {
    this.add({ kind: 'text', x: x + (Math.random() - 0.5) * 0.3, y, z, vz: 2.6, g: 3.2, life, size, color, text, vx: (Math.random() - 0.5) * 0.6 });
  }

  confetti(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < this.n(count); i++) {
      const a = Math.random() * Math.PI * 2;
      this.add({ kind: 'confetti', x, y, z, vx: Math.cos(a) * 3, vy: Math.sin(a) * 1, vz: 4 + Math.random() * 5, g: 6, life: 1.6 + Math.random(), size: 5, color: hsl(Math.random() * 360, 90, 62), rot: a, vr: (Math.random() - 0.5) * 14, drag: 1.2 });
    }
  }

  clear() {
    this.list.length = 0;
  }

  update(dt: number) {
    const keep: Particle[] = [];
    for (const p of this.list) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.drag) {
        const k = Math.max(0, 1 - p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      p.vz -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.z < 0 && p.kind !== 'text' && p.kind !== 'ring') {
        p.z = 0;
        p.vz *= -0.3;
        p.vx *= 0.7;
      }
      p.rot += p.vr * dt;
      p.size += p.grow * dt;
      keep.push(p);
    }
    this.list = keep;
  }

  draw(ctx: CanvasRenderingContext2D, project: Project, unit: number, t: number) {
    for (const p of this.list) {
      const { sx, sy, k } = project(p.x, p.y, p.z);
      const fade = Math.min(1, p.life / (p.max * 0.35));
      const s = p.size * k * (unit / 50);
      const color = p.rainbow ? hsl(t * 300 + p.rot * 40, 90, 65) : p.color;
      ctx.globalAlpha = fade;
      switch (p.kind) {
        case 'dot':
        case 'bubble':
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.5, s), 0, Math.PI * 2);
          if (p.kind === 'bubble') {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = alpha('#ffffff', 0.25);
          } else ctx.fillStyle = color;
          ctx.fill();
          break;
        case 'spark': {
          const len = s * 2.2;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1, s * 0.45);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - Math.cos(p.rot) * len, sy - Math.sin(p.rot) * len * 0.6);
          ctx.stroke();
          break;
        }
        case 'ring': {
          const prog = 1 - p.life / p.max;
          const r = p.size * unit * (0.3 + prog * 0.9);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1, p.rot * (1 - prog) * (unit / 50));
          ctx.beginPath();
          ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'puff':
          ctx.globalAlpha = fade * 0.55;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, s), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'star':
          ctx.fillStyle = color;
          star(ctx, sx, sy, Math.max(1, s), Math.max(0.5, s * 0.45), 5);
          ctx.fill();
          break;
        case 'heart':
          ctx.fillStyle = color;
          heart(ctx, sx, sy, Math.max(1, s * 0.7));
          ctx.fill();
          break;
        case 'leaf':
        case 'petal':
        case 'confetti':
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(p.rot);
          ctx.fillStyle = color;
          ctx.beginPath();
          if (p.kind === 'confetti') ctx.rect(-s / 2, -s / 4, s, s / 2);
          else ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        case 'note':
        case 'text': {
          const fs = Math.round(p.size * (p.kind === 'text' ? Math.min(1.25, 0.8 + (1 - p.life / p.max) * 2) : 1));
          ctx.font = `800 ${fs}px Fredoka, "Fredoka Variable", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = Math.max(3, fs * 0.2);
          ctx.strokeStyle = 'rgba(30,20,40,0.85)';
          ctx.lineJoin = 'round';
          ctx.strokeText(p.text ?? '', sx, sy);
          ctx.fillStyle = color;
          ctx.fillText(p.text ?? '', sx, sy);
          break;
        }
        case 'flash': {
          const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(1, s * 3));
          g.addColorStop(0, alpha(color, 0.9));
          g.addColorStop(1, alpha(color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, s * 3), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}
