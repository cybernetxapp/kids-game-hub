import type { Season } from '../engine/types';
import { Backdrop } from './backdrop';
import { type GardenLayout, type PlotView, drawGarden, drawGardenFront, gardenLayout } from './gardenArt';
import { type Expr, basePose, heartPath, starPath } from './kit';
import { type PetLook, drawPet } from './petArt';

/**
 * The garden's animated scene. The pet potters about on the lawn, sits on the swing, splashes in
 * the pond and celebrates when something is planted or picked. Like the room scene it only draws
 * and reports taps: the game decides what they do.
 */

export interface GardenInput {
  /** Null while the pet is an egg or asleep indoors. */
  pet: PetLook | null;
  expr: Expr;
  hour: number;
  season: Season;
  plots: (PlotView | null)[];
  calm: boolean;
  paused: boolean;
}

export interface GardenCallbacks {
  onPlot(i: number): void;
  onSwing(): void;
  onPond(): void;
  onPet(): void;
}

export type GardenPlay = 'swing' | 'splash' | 'cheer' | 'pet';

interface Bit {
  kind: 'heart' | 'star' | 'drop';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class GardenScene {
  private ctx: CanvasRenderingContext2D;
  private input: GardenInput | null = null;
  private L: GardenLayout | null = null;
  private raf = 0;
  private dpr = 1;
  private backdrop = new Backdrop();
  private last = 0;
  private running = false;
  private t = 0;
  /** The pet's place on the lawn, as a fraction of the width. */
  private x = 0.45;
  private target = 0.45;
  private wait = 2;
  private facing: 1 | -1 = 1;
  private walk = 0;
  private play: { kind: GardenPlay; t: number; there: boolean } | null = null;
  private bits: Bit[] = [];
  private petBox = { x: 0, y: 0, w: 0, h: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    private cb: GardenCallbacks,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    this.ctx = ctx;
    // 'click', not 'pointerup': a tap can open the planting menu, and a touchscreen's late click
    // must not land on that menu
    canvas.addEventListener('click', this.onTap);
  }

  setInput(input: GardenInput) {
    this.input = input;
    if (!input.pet) this.play = null;
    if (!this.L) this.resize();
    if (input.paused) this.stop();
    else this.start();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const W = Math.max(200, r.width || 360);
    const H = Math.max(160, r.height || 400);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.dpr = dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.L = gardenLayout(W, H);
    this.draw();
  }

  react(kind: GardenPlay) {
    if (!this.input?.pet) return;
    this.play = { kind, t: 0, there: kind === 'cheer' || kind === 'pet' };
  }

  private start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      // at most 60 frames a second (30 with calm motion), also on 120 Hz screens
      if (now >= this.last && now - this.last < (this.input?.calm ? 30 : 14)) return;
      // the first frame's timestamp can be slightly earlier than start(): never step backwards
      this.step(Math.max(0, Math.min(0.1, (now - this.last) / 1000)));
      this.last = now;
    };
    this.raf = requestAnimationFrame(loop);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    this.backdrop.dispose();
    this.canvas.removeEventListener('click', this.onTap);
  }

  private onTap = (e: MouseEvent) => {
    const L = this.L;
    if (!L) return;
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const b = this.petBox;
    if (this.input?.pet && Math.abs(x - b.x) < b.w / 2 && y < b.y + 8 && y > b.y - b.h) return this.cb.onPet();
    const plot = L.plots.findIndex((p) => Math.abs(x - p.x) < 18 * L.u && y > p.y - 56 * L.u && y < p.y + 30 * L.u);
    if (plot >= 0) return this.cb.onPlot(plot);
    if (Math.hypot((x - L.pond.x) / L.pond.rx, (y - L.pond.y) / (L.pond.ry * 1.5)) < 1) return this.cb.onPond();
    if (Math.abs(x - L.swing.x) < 44 * L.u && y > L.swing.y && y < L.swing.y + L.swing.len + 30 * L.u) this.cb.onSwing();
  };

  step(dt: number) {
    const I = this.input;
    const L = this.L;
    if (!I || !L) return;
    this.t += dt;
    const speed = I.calm ? 0.1 : 0.15;
    const p = this.play;
    if (p) {
      const spot = p.kind === 'swing' ? L.swing.x / L.W : p.kind === 'splash' ? L.pond.x / L.W : this.x;
      if (!p.there) {
        p.there = this.go(spot, speed * 2.2, dt);
      } else {
        const before = p.t;
        p.t += dt;
        if (p.kind === 'splash' && Math.floor(before * 2.5) !== Math.floor(p.t * 2.5) && p.t < 3) this.throwBits('drop', I.calm ? 4 : 9, L.pond.x, L.pond.y);
        if (before === 0 && (p.kind === 'cheer' || p.kind === 'pet')) this.throwBits(p.kind === 'pet' ? 'heart' : 'star', 5, this.petBox.x, this.petBox.y - this.petBox.h * 0.7);
        if (p.t > (p.kind === 'swing' ? 5 : p.kind === 'splash' ? 3.4 : 1.4)) {
          this.play = null;
          this.target = p.kind === 'swing' || p.kind === 'splash' ? 0.45 : this.x;
          this.wait = 0;
        }
      }
    } else if (this.go(this.target, speed, dt)) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = 2 + Math.random() * 3;
        this.target = 0.3 + Math.random() * 0.32;
      }
    }
    for (const b of this.bits) {
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.kind === 'drop') b.vy += 320 * L.u * dt;
    }
    this.bits = this.bits.filter((b) => b.life < 1);
    this.draw();
  }

  private go(to: number, speed: number, dt: number): boolean {
    const d = to - this.x;
    if (Math.abs(d) < 0.006) {
      this.walk = 0;
      return true;
    }
    this.facing = d > 0 ? 1 : -1;
    this.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    this.walk += dt * 1.8;
    return false;
  }

  private throwBits(kind: Bit['kind'], n: number, x: number, y: number) {
    const u = this.L!.u;
    for (let i = 0; i < n; i++) this.bits.push({ kind, x: x + (Math.random() - 0.5) * 50 * u, y, vx: (Math.random() - 0.5) * 110 * u, vy: (kind === 'drop' ? -120 - Math.random() * 70 : -50) * u, life: 0 });
  }

  private draw() {
    const I = this.input;
    const L = this.L;
    if (!I || !L) return;
    const c = this.ctx;
    const { u } = L;
    const t = I.calm ? this.t * 0.4 : this.t;
    const p = this.play;
    const swinging = p?.kind === 'swing' && p.there;
    // the swing builds up and settles again
    const push = swinging ? Math.min(1, p.t, 5 - p.t) : 0;
    const swing = Math.sin(this.t * (swinging ? 2.4 : 1.2)) * (swinging ? (I.calm ? 0.2 : 0.42) * push : 0.06);
    const splashing = p?.kind === 'splash' && p.there;
    const state = { hour: I.hour, season: I.season, t, plots: I.plots, swing, splash: splashing ? 1 : 0 };
    c.clearRect(0, 0, L.W, L.H);
    this.backdrop.paint(c, L.W, L.H, this.dpr, this.t, `${I.season} ${I.hour.toFixed(1)}`, (b) => drawGarden(b, L, state, 'far'));
    drawGarden(c, L, state, 'near');
    if (I.pet) {
      const pose = basePose(this.t);
      pose.calm = I.calm;
      pose.expr = p?.there ? 'happy' : I.expr;
      pose.facing = this.facing;
      pose.squash = 1 + Math.sin(this.t * 2.2) * (I.calm ? 0.008 : 0.018);
      const b = this.t % 3.7;
      pose.blink = b < 0.16 ? 1 - b / 0.16 : 0;
      pose.walk = this.walk;
      pose.hop = this.walk ? Math.abs(Math.sin(this.walk * Math.PI)) * (I.calm ? 1.5 : 3.5) : 0;
      let x = this.x * L.W;
      let y = L.ground;
      if (swinging) {
        x = L.swing.x - Math.sin(swing) * L.swing.len;
        y = L.swing.y + Math.cos(swing) * L.swing.len;
        pose.tilt = swing;
        pose.facing = 1;
      } else if (splashing) {
        x = L.pond.x;
        y = L.pond.y + 4 * u;
        pose.hop = Math.abs(Math.sin(p.t * 7.8)) * (I.calm ? 5 : 16);
      } else if (p?.there) {
        pose.hop = Math.abs(Math.sin(p.t * 7)) * (I.calm ? 4 : 12);
        pose.blush = 1;
      }
      const box = drawPet(c, I.pet, pose, x, y, swinging || splashing ? L.size * 0.85 : L.size);
      this.petBox = { x: box.x, y: box.y, w: Math.max(50, box.w), h: Math.max(50, box.y - box.headY + 10) };
      if (splashing) {
        // water in front of its feet
        c.fillStyle = 'rgba(120,200,235,0.85)';
        c.beginPath();
        c.ellipse(x, y + 5 * u, 34 * u, 7 * u, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    for (const b of this.bits) {
      c.globalAlpha = 1 - b.life;
      if (b.kind === 'drop') {
        c.fillStyle = '#7CC8FF';
        c.beginPath();
        c.arc(b.x, b.y, 4 * u, 0, Math.PI * 2);
        c.fill();
      } else if (b.kind === 'heart') {
        c.fillStyle = '#FF7AA8';
        heartPath(c, b.x, b.y, 7 * u, true);
      } else {
        c.fillStyle = '#FFD34D';
        starPath(c, b.x, b.y, 7 * u, true);
      }
    }
    c.globalAlpha = 1;
    drawGardenFront(c, L, state, I.calm);
  }
}
