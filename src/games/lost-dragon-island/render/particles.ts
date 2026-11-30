import type { ParticleKind } from '../data/elements';

/** A small particle system for sparkles, hearts, embers, bubbles, leaves, snow, dust and confetti. */

export type FxKind = ParticleKind | 'heart' | 'dust' | 'confetti' | 'sparkle' | 'zzz' | 'note' | 'flame' | 'ray';

interface P {
  kind: FxKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  spin: number;
  rot: number;
  gravity: number;
}

const CONFETTI = ['#FF7AB8', '#FFD84A', '#7FE0F2', '#8FF2A8', '#B98CFF', '#FF8A5C'];

export class Particles {
  private list: P[] = [];
  calm = false;

  emit(kind: FxKind, x: number, y: number, n: number, opts: { spread?: number; speed?: number; up?: number; color?: string; size?: number; life?: number; gravity?: number; dir?: number } = {}) {
    const count = this.calm ? Math.ceil(n / 3) : n;
    for (let i = 0; i < count; i++) {
      if (this.list.length > 500) this.list.shift();
      const a = opts.dir !== undefined ? opts.dir + (Math.random() - 0.5) * (opts.spread ?? 0.6) : Math.random() * Math.PI * 2;
      const sp = (opts.speed ?? 40) * (0.4 + Math.random() * 0.8);
      const life = (opts.life ?? 1.2) * (0.7 + Math.random() * 0.6);
      this.list.push({
        kind,
        x: x + (opts.dir === undefined ? (Math.random() - 0.5) * (opts.spread ?? 10) : 0),
        y: y + (opts.dir === undefined ? (Math.random() - 0.5) * (opts.spread ?? 10) * 0.5 : 0),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (opts.up ?? 0),
        life,
        max: life,
        size: (opts.size ?? 4) * (0.7 + Math.random() * 0.6),
        color: opts.color ?? (kind === 'confetti' ? CONFETTI[Math.floor(Math.random() * CONFETTI.length)] : '#FFFFFF'),
        spin: (Math.random() - 0.5) * 6,
        rot: Math.random() * 6,
        gravity: opts.gravity ?? (kind === 'confetti' || kind === 'pebble' ? 120 : kind === 'bubble' || kind === 'zzz' || kind === 'note' || kind === 'flame' || kind === 'ember' ? -30 : 10),
      });
    }
  }

  update(dt: number) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.vx *= 1 - dt * 0.8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.kind === 'leaf' || p.kind === 'feather' || p.kind === 'snow') p.x += Math.sin(p.life * 4) * 12 * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  get count() {
    return this.list.length;
  }

  clear() {
    this.list = [];
  }

  /** Draws in world space (ctx already transformed). */
  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const s = p.size * (p.kind === 'flame' ? 0.5 + k * 0.8 : 1);
      switch (p.kind) {
        case 'heart':
          ctx.rotate(-p.rot);
          ctx.fillStyle = '#FF5C8A';
          ctx.beginPath();
          ctx.moveTo(0, s * 0.9);
          ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.6, -s * 1.4, 0, -s * 0.5);
          ctx.bezierCurveTo(s * 0.6, -s * 1.4, s * 1.6, -s * 0.2, 0, s * 0.9);
          ctx.fill();
          break;
        case 'ember':
        case 'flame':
          ctx.fillStyle = k > 0.5 ? '#FFE14D' : '#FF7A1F';
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'bubble':
          ctx.strokeStyle = 'rgba(220,245,255,0.95)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillRect(-s * 0.4, -s * 0.5, s * 0.35, s * 0.35);
          break;
        case 'pebble':
          ctx.fillStyle = '#A89A86';
          ctx.fillRect(-s / 2, -s / 2, s, s * 0.8);
          break;
        case 'leaf':
          ctx.fillStyle = p.color === '#FFFFFF' ? '#6FCB4A' : p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'feather':
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(0, 0, s * 1.2, s * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'snow':
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 3; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(-s, 0);
            ctx.lineTo(s, 0);
            ctx.stroke();
          }
          break;
        case 'spark':
          ctx.strokeStyle = '#FFF27A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.lineTo(0, -s * 0.4);
          ctx.lineTo(s * 0.2, s * 0.3);
          ctx.lineTo(s, 0);
          ctx.stroke();
          break;
        case 'glow':
        case 'sparkle':
        case 'star':
        case 'rune': {
          const c = p.kind === 'star' ? '#E6DAFF' : p.kind === 'rune' ? '#FFE7A3' : p.color;
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.6);
          ctx.quadraticCurveTo(0, 0, s * 1.6, 0);
          ctx.quadraticCurveTo(0, 0, 0, s * 1.6);
          ctx.quadraticCurveTo(0, 0, -s * 1.6, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s * 1.6);
          ctx.fill();
          break;
        }
        case 'dust':
          ctx.fillStyle = 'rgba(230,220,200,0.8)';
          ctx.beginPath();
          ctx.arc(0, 0, s * (1.5 - k * 0.5), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'confetti':
          ctx.fillStyle = p.color;
          ctx.fillRect(-s / 2, -s / 4, s, s / 2);
          break;
        case 'zzz':
          ctx.rotate(-p.rot);
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#5A6AA8';
          ctx.lineWidth = 2;
          ctx.font = `bold ${s * 3}px sans-serif`;
          ctx.strokeText('z', 0, 0);
          ctx.fillText('z', 0, 0);
          break;
        case 'note':
          ctx.rotate(-p.rot);
          ctx.fillStyle = p.color === '#FFFFFF' ? '#7A4CD9' : p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s * 0.8, s * 0.6, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(s * 0.55, -s * 2.2, 1.6, s * 2.2);
          break;
        case 'ray':
          ctx.fillStyle = 'rgba(255,240,180,0.5)';
          ctx.fillRect(-1.5, -s * 6, 3, s * 6);
          break;
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
