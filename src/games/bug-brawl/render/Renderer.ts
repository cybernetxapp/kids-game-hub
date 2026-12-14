import { ARENA_D, ARENA_W, type ArenaDef } from '../data/arenas';
import { cosmeticById } from '../data/cosmetics';
import type { Battle, Cloud, Fighter, Projectile, Telegraph, Trap } from '../engine/battle';
import { drawForeground, drawProp, drawSpeck, makeSpecks, paintBackdrop, paintFloor } from './arenaArt';
import { alpha, hsl, shade } from './color';
import { star } from './cosmeticArt';
import { drawInsect, IDLE, type Anchors, type Pose } from './insectArt';
import type { Particles } from './particles';

/**
 * Draws a battle: the arena from a bug's-eye view, telegraph warnings on the floor, the insects
 * (sorted by depth), shots, clouds and traps, particles, and the health bars.
 *
 * The camera frames the player and the nearest opponent, zooming out when they're far apart.
 * The top-left corner is kept clear for the hub's pause button.
 */

export interface SafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Banner {
  text: string;
  sub?: string;
  color: string;
  age: number;
  life: number;
  big?: boolean;
}

export interface DrawState {
  battle: Battle;
  t: number;
  shake: number;
  calm: boolean;
  banner: Banner | null;
  particles: Particles;
  /** Name shown for the player's insect. */
  playerName: string;
  /** Two players: the second child's bug. */
  rivalName?: string;
}

const HUB_CLEAR = 92;
/** The floor picture covers a little more than the arena, as far as the camera can see. */
const FLOOR_X0 = -4;
const FLOOR_X1 = 27;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D | null;
  w = 800;
  h = 400;
  dpr = 1;
  safe: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 };
  camX = ARENA_W / 2;
  viewW = 14;
  unit = 50;
  floorTop = 200;
  dpu = 30;
  private backdrop: HTMLCanvasElement | null = null;
  private backdropKey = '';
  private floor: HTMLCanvasElement | null = null;
  private floorKey = '';
  private hpShown = new Map<number, number>();
  /** How far the scenery has slid down (px) while climbing to the next leaf. */
  private climb = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    this.ctx = ctx;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = Math.min(2, dpr || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.backdropKey = '';
    this.floorKey = '';
  }

  /** World → screen. */
  project = (x: number, y: number, z: number) => {
    const sx = (x - this.camX) * this.unit + this.w / 2;
    const sy = this.floorTop + (y + 0.25) * this.dpu - z * this.unit * 0.8;
    const k = 0.88 + 0.14 * (y / ARENA_D);
    return { sx, sy, k };
  };

  private layout(b: Battle, dt: number) {
    // frame the player and opponents
    const live = b.fighters.filter((f) => f.alive && !f.isHelper);
    let lo = b.player.x;
    let hi = b.player.x;
    const focus = b.rival ?? b.nearestEnemy(b.player) ?? live.find((f) => f.side === 1);
    if (focus) {
      lo = Math.min(lo, focus.x);
      hi = Math.max(hi, focus.x);
    }
    const narrow = this.w / this.h < 1.5;
    const big = b.fighters.some((f) => f.alive && f.size > 1.3);
    const minView = (narrow ? 8.5 : 10) + (big ? 2 : 0) + (b.rival ? 1.5 : 0);
    const wantView = Math.max(minView, Math.min(b.rival ? 17 : narrow ? 13 : 14.5, hi - lo + (b.rival ? 6.5 : 5.5)));
    this.viewW += (wantView - this.viewW) * Math.min(1, dt * 2.5);
    this.unit = this.w / this.viewW;
    const half = this.viewW / 2;
    // the camera may look a little past the arena edges, so bugs at the edge are never
    // hidden under the buttons in the corners
    // keep the action a little left of centre (the buttons sit bottom-right), and let the
    // camera look past the right wall so bugs there are never hidden under the buttons
    const wantX = Math.max(half - 1.2, Math.min(ARENA_W - half + this.viewW * 0.32, (lo + hi) / 2 + (b.rival ? 0 : this.viewW * 0.08)));
    this.camX += (wantX - this.camX) * Math.min(1, dt * 3.5);
    // vertical layout: the floor fills the lower part of the screen
    const top = this.safe.top + 70;
    // two players: both bottom corners of each half are full of buttons, so play a bit higher up
    const two = !!b.rival;
    this.floorTop = two ? Math.max(top + this.unit * 0.8, this.h * 0.36) : Math.max(top + this.unit * 1.4, this.h * 0.44);
    const floorBottom = two ? this.h * 0.8 : this.h - Math.max(10, this.safe.bottom);
    this.dpu = Math.max(10, (floorBottom - this.floorTop) / (ARENA_D + 0.5));
  }

  draw(s: DrawState, dt: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const b = s.battle;
    this.layout(b, dt);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sh = s.calm ? 0 : s.shake;
    const ox = sh > 0 ? (Math.random() - 0.5) * sh * 10 : 0;
    const oy = sh > 0 ? (Math.random() - 0.5) * sh * 6 : 0;
    // Beanstalk Climb: between fights the old leaf drops away and the next one comes down to meet you
    this.climb = 0;
    if (b.setup.endless && b.phase === 'break' && !s.calm) {
      const k = Math.min(1, b.phaseT / 1.8);
      const far = this.h * 0.75;
      this.climb = k < 0.5 ? (k * 2) ** 2 * far : -((1 - (k - 0.5) * 2) ** 2) * far;
    }
    ctx.save();
    ctx.translate(ox, oy + this.climb);
    this.drawArena(ctx, b.arena, s.t);
    const held = !b.setup.endless || b.phase !== 'break' || b.phaseT < 0.9; // last leaf's bugs stay behind on it
    this.drawTelegraphs(ctx, b.telegraphs, s.t);
    for (const c of b.clouds) this.drawCloud(ctx, c, s.t, true);
    for (const tr of b.traps) this.drawTrap(ctx, tr, s.t);
    // shadows first, then depth-sorted bodies and props
    for (const f of b.fighters) if (!f.gone && !f.under && (held || f.side === 0)) this.drawShadow(ctx, f);
    type Item = { y: number; draw: () => void };
    const items: Item[] = [];
    for (const p of b.props) {
      if (p.type === 'vine' || p.type === 'leaf') {
        const { sx, sy } = this.project(p.x, p.y, 0);
        drawProp(ctx, p, sx, sy, this.unit, s.t);
        continue;
      }
      items.push({
        y: p.y,
        draw: () => {
          const { sx, sy, k } = this.project(p.x, p.y, 0);
          drawProp(ctx, p, sx, sy, this.unit * k, s.t);
        },
      });
    }
    for (const f of b.fighters) if (!f.gone && (held || f.side === 0)) items.push({ y: f.y, draw: () => this.drawFighter(ctx, f, b, s) });
    items.sort((a, c) => a.y - c.y);
    for (const it of items) it.draw();
    for (const c of b.clouds) this.drawCloud(ctx, c, s.t, false);
    for (const p of b.projectiles) if (p.age >= 0) this.drawProjectile(ctx, p, s.t);
    s.particles.draw(ctx, this.project, this.unit, s.t);
    drawForeground(ctx, b.arena, this.w, this.h, this.camX * this.unit);
    ctx.restore();
    this.drawHud(ctx, b, s, dt);
    if (s.banner) this.drawBanner(ctx, s.banner, s.calm);
  }

  // ---- Arena ---------------------------------------------------------------------------------

  private drawArena(ctx: CanvasRenderingContext2D, a: ArenaDef, t: number) {
    const horizon = this.floorTop + 2;
    const cw = Math.round(this.w * 1.6);
    const key = `${a.id}${a.sky[0]}|${cw}|${Math.round(horizon)}|${this.dpr}`;
    if (key !== this.backdropKey) {
      this.backdropKey = key;
      if (!this.backdrop) this.backdrop = document.createElement('canvas');
      const c = this.backdrop;
      c.width = Math.round(cw * this.dpr);
      c.height = Math.round((horizon + 8) * this.dpr);
      const bctx = c.getContext('2d');
      if (bctx) {
        bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        try {
          paintBackdrop(bctx, a, cw, horizon + 8, horizon);
        } catch {
          /* scenery must never break the battle */
        }
      }
    }
    const half = this.viewW / 2;
    const lo = half - 1.2;
    const hi = ARENA_W - half + this.viewW * 0.32;
    const k = Math.max(0, Math.min(1, (this.camX - lo) / Math.max(0.001, hi - lo)));
    const shift = k * (cw - this.w);
    if (this.backdrop) {
      try {
        // the far-away sky hardly moves while climbing
        ctx.drawImage(this.backdrop, shift * this.dpr, 0, this.w * this.dpr, (horizon + 8) * this.dpr, 0, -this.climb, this.w, horizon + 8);
        if (this.climb > 0) {
          ctx.fillStyle = a.sky[2];
          ctx.fillRect(0, horizon - this.climb + 7, this.w, this.climb);
        } else if (this.climb < 0) {
          ctx.fillStyle = a.sky[2];
          ctx.fillRect(0, this.h - 12, this.w, -this.climb + 20);
        }
      } catch {
        ctx.fillStyle = a.sky[1];
        ctx.fillRect(0, 0, this.w, horizon);
      }
    }
    // floor: a picture of the whole arena, stretched to the current zoom
    this.paintFloorPicture(a);
    const x0 = this.project(FLOOR_X0, 0, 0).sx;
    const x1 = this.project(FLOOR_X1, 0, 0).sx;
    ctx.fillStyle = a.ground[1];
    ctx.fillRect(0, this.floorTop, this.w, this.h - this.floorTop + 10);
    if (this.floor) {
      try {
        ctx.drawImage(this.floor, x0, this.floorTop, x1 - x0, this.h - this.floorTop + 8);
      } catch {
        /* the plain ground colour is already there */
      }
    }
    // floating motes
    ctx.fillStyle = a.motes === 'fireflies' ? 'rgba(220,255,140,0.8)' : a.motes === 'spores' ? 'rgba(255,255,255,0.5)' : a.motes === 'drips' ? 'rgba(200,255,220,0.5)' : 'rgba(255,240,170,0.7)';
    for (let i = 0; i < 18; i++) {
      const x = ((i * 137.5 + t * (a.motes === 'drips' ? 6 : 14) * ((i % 3) + 1)) % (this.w + 40)) - 20;
      const y = a.motes === 'drips' ? ((i * 71 + t * 60) % (this.floorTop + 20)) : this.floorTop * (0.2 + ((i * 0.618) % 0.75)) + Math.sin(t * 1.3 + i) * 12;
      const r = a.motes === 'fireflies' ? 2 + Math.sin(t * 3 + i) * 1.2 : 1.6;
      ctx.globalAlpha = a.motes === 'fireflies' ? 0.5 + Math.sin(t * 2 + i * 2) * 0.5 : 0.7;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (a.light !== 'rgba(255,250,220,0.0)') {
      ctx.fillStyle = a.light;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  /** Paints the floor, its little details and the pebble walls once, at a middling zoom. */
  private paintFloorPicture(a: ArenaDef) {
    const h = this.h - this.floorTop + 8;
    const unit = this.w / (this.w / this.h < 1.5 ? 10.5 : 12);
    const key = `${a.id}${a.ground[0]}|${Math.round(this.w)}|${Math.round(h / 12)}|${this.dpr}`;
    if (key === this.floorKey) return;
    this.floorKey = key;
    if (!this.floor) this.floor = document.createElement('canvas');
    const c = this.floor;
    const w = (FLOOR_X1 - FLOOR_X0) * unit;
    const q = Math.min(this.dpr, 4096 / w);
    c.width = Math.round(w * q);
    c.height = Math.round(h * q);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(q, 0, 0, q, 0, 0);
    const at = (x: number, y: number) => ({ x: (x - FLOOR_X0) * unit, y: (y + 0.25) * this.dpu, k: 0.88 + 0.14 * (y / ARENA_D) });
    try {
      paintFloor(ctx, a, 0, w, 0, h);
      for (const ex of [0, ARENA_W]) {
        const { x } = at(ex, 0);
        ctx.fillStyle = alpha('#000000', 0.12);
        ctx.fillRect(ex === 0 ? 0 : x, 0, ex === 0 ? x : w - x, h);
        for (let y = 0; y <= ARENA_D; y += 0.8) {
          const p = at(ex, y);
          ctx.fillStyle = shade(a.ground[1], -0.2 + ((y * 7) % 3) * 0.08);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, unit * 0.28 * p.k, unit * 0.18 * p.k, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const sp of makeSpecks(a)) {
        const p = at(sp.x, sp.y);
        drawSpeck(ctx, sp, p.x, p.y, unit * p.k);
      }
    } catch {
      /* scenery must never break the battle */
    }
  }

  // ---- Telegraphs, clouds, traps, shots ---------------------------------------------------

  private drawTelegraphs(ctx: CanvasRenderingContext2D, list: Telegraph[], t: number) {
    for (const tg of list) {
      const k = Math.min(1, tg.t / Math.max(0.01, tg.dur));
      const base = tg.danger ? '#FF3A2A' : '#FFFFFF';
      const pulse = 0.5 + 0.5 * Math.sin(t * 18);
      if (tg.shape === 'circle') {
        const p = this.project(tg.x, tg.y, 0);
        const rx = tg.r * this.unit * p.k;
        const ry = tg.r * this.dpu;
        ctx.fillStyle = alpha(base, tg.danger ? 0.16 : 0.1);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = alpha(base, tg.danger ? 0.34 : 0.18);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx * k, ry * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = alpha(base, tg.danger ? 0.6 + pulse * 0.4 : 0.5);
        ctx.lineWidth = tg.danger ? 3.5 : 2;
        ctx.setLineDash(tg.danger ? [] : [8, 6]);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const a = this.project(tg.x, tg.y, 0);
        const b = this.project(tg.x2 ?? tg.x, tg.y2 ?? tg.y, 0);
        const wpx = tg.r * this.dpu * 1.6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = alpha(base, tg.danger ? 0.18 : 0.12);
        ctx.lineWidth = wpx * 2;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
        ctx.strokeStyle = alpha(base, tg.danger ? 0.38 : 0.2);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(a.sx + (b.sx - a.sx) * k, a.sy + (b.sy - a.sy) * k);
        ctx.stroke();
        // arrow head
        const ang = Math.atan2(b.sy - a.sy, b.sx - a.sx);
        ctx.fillStyle = alpha(base, tg.danger ? 0.5 + pulse * 0.4 : 0.4);
        ctx.beginPath();
        ctx.moveTo(b.sx + Math.cos(ang) * wpx * 1.2, b.sy + Math.sin(ang) * wpx * 1.2);
        ctx.lineTo(b.sx + Math.cos(ang + 2.4) * wpx * 1.4, b.sy + Math.sin(ang + 2.4) * wpx * 1.4);
        ctx.lineTo(b.sx + Math.cos(ang - 2.4) * wpx * 1.4, b.sy + Math.sin(ang - 2.4) * wpx * 1.4);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private cloudColor(c: Cloud, t: number, i: number): string {
    switch (c.fx) {
      case 'moon':
        return i % 2 ? 'rgba(190,200,255,0.26)' : 'rgba(190,255,215,0.26)';
      case 'scales':
        return hsl(t * 50 + i * 51, 85, 78, 0.3);
      case 'mist':
        return hsl(t * 60 + i * 50, 90, 70, 0.32);
      case 'pollen':
        return 'rgba(255,224,74,0.3)';
      case 'smoke':
        return 'rgba(170,170,190,0.4)';
      case 'stink':
        return 'rgba(160,210,90,0.32)';
      case 'honey':
        return 'rgba(255,190,40,0.32)';
      case 'mud':
        return 'rgba(140,100,60,0.35)';
      case 'sand':
        return 'rgba(240,220,160,0.32)';
      default:
        return alpha(c.color, 0.3);
    }
  }

  private drawCloud(ctx: CanvasRenderingContext2D, c: Cloud, t: number, floor: boolean) {
    if (c.color === 'transparent') return;
    if (c.fx === 'sandpit') {
      if (floor) this.drawSandpit(ctx, c, t);
      return;
    }
    const p = this.project(c.x, c.y, 0);
    const fade = Math.min(1, c.life / 0.6) * Math.min(1, (c.max - c.life) / 0.25 + 0.2);
    const rx = c.r * this.unit * p.k;
    const ry = c.r * this.dpu;
    if (floor) {
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = this.cloudColor(c, t, 0);
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    // puffs floating above the floor
    ctx.globalAlpha = fade;
    if (c.fx === 'moon' || c.fx === 'scales') {
      // ribbons of light swirling round, with twinkles
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = c.fx === 'moon' ? (i % 2 ? 'rgba(225,230,255,0.75)' : 'rgba(190,255,215,0.7)') : hsl(i * 80 + t * 60, 90, 80, 0.7);
        ctx.lineWidth = 3 - i * 0.4;
        ctx.beginPath();
        const a = t * (2.2 - i * 0.3) + i * 1.7;
        ctx.ellipse(p.sx, p.sy - this.unit * (0.25 + i * 0.28), rx * (0.95 - i * 0.14), ry * (0.6 - i * 0.07), 0, a, a + 2.4);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 7; i++) {
        const k = (t * 0.45 + i * 0.143) % 1;
        ctx.globalAlpha = fade * Math.sin(k * Math.PI);
        star(ctx, p.sx + Math.cos(i * 2.4 + t) * rx * 0.75, p.sy + Math.sin(i * 2.4 + t) * ry * 0.4 - k * this.unit * 1.3, 4.5, 1.6, 4);
        ctx.fill();
      }
      ctx.globalAlpha = fade;
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + t * 0.4;
      const px = p.sx + Math.cos(a) * rx * 0.55;
      const py = p.sy + Math.sin(a) * ry * 0.5 - this.unit * (0.35 + 0.15 * Math.sin(t * 2 + i));
      const r = this.unit * (0.45 + 0.12 * Math.sin(t * 1.5 + i * 2)) * Math.min(1.4, c.r / 1.8);
      ctx.fillStyle = this.cloudColor(c, t, i);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, r), 0, Math.PI * 2);
      ctx.fill();
    }
    if (c.fx === 'pollen' || c.heal > 0) {
      ctx.fillStyle = 'rgba(255,255,200,0.9)';
      for (let i = 0; i < 6; i++) {
        const px = p.sx + Math.sin(t * 1.7 + i * 2.1) * rx * 0.7;
        const py = p.sy - this.unit * (0.2 + ((t * 0.5 + i * 0.17) % 1) * 1.1);
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** An antlion's pit: sand sliding down into the middle, with two jaws waiting at the bottom. */
  private drawSandpit(ctx: CanvasRenderingContext2D, c: Cloud, t: number) {
    const p = this.project(c.x, c.y, 0);
    const open = Math.min(1, (c.max - c.life) / 0.4) * Math.min(1, c.life / 0.5);
    const rx = c.r * this.unit * p.k * open;
    const ry = c.r * this.dpu * open;
    if (rx < 2) return;
    const rim = ['#F9DDA4', '#E9B970', '#D39A52', '#B67B3C', '#8E5A2A', '#5E3818'];
    rim.forEach((col, i) => {
      const k = 1 - i * 0.165;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy + i * ry * 0.035, rx * k, ry * k, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,236,190,0.75)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const k = 1 - ((t * 0.55 + i * 0.37) % 1);
      const a = i * 0.524 + (1 - k) * 1.3;
      ctx.globalAlpha = Math.min(1, k * 2) * 0.9;
      ctx.beginPath();
      ctx.moveTo(p.sx + Math.cos(a) * rx * k, p.sy + Math.sin(a) * ry * k);
      ctx.lineTo(p.sx + Math.cos(a + 0.16) * rx * k * 0.86, p.sy + Math.sin(a + 0.16) * ry * k * 0.86);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const snap = 0.35 + Math.abs(Math.sin(t * 4)) * 0.3;
    ctx.strokeStyle = '#3A2110';
    ctx.lineWidth = Math.max(3, rx * 0.05);
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.sx + d * rx * 0.05, p.sy + ry * 0.2);
      ctx.quadraticCurveTo(p.sx + d * rx * snap * 0.6, p.sy - ry * 0.05, p.sx + d * rx * 0.05, p.sy - ry * 0.22);
      ctx.stroke();
    }
  }

  /** A wave rolling along the ground, as wide as its lane. */
  private drawWave(ctx: CanvasRenderingContext2D, pr: Projectile, t: number) {
    const wide = pr.wide ?? 1;
    const dir = Math.sign(pr.vx) || 1;
    const big = pr.side === 1 ? 1 : 0.72;
    const tall = this.unit * big * (1 + Math.sin(t * 9) * 0.06) * Math.min(1, pr.age * 4 + 0.2);
    const a = this.project(pr.x, pr.y - wide, 0);
    const b = this.project(pr.x, pr.y + wide, 0);
    const back = this.unit * 1.15 * big;
    ctx.save();
    ctx.globalAlpha = 0.92;
    const g = ctx.createLinearGradient(a.sx - dir * back, 0, a.sx + dir * back * 0.5, 0);
    g.addColorStop(0, 'rgba(120,205,245,0.15)');
    g.addColorStop(0.6, '#4FB4EA');
    g.addColorStop(1, '#BFF0FF');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(a.sx - dir * back, a.sy);
    ctx.quadraticCurveTo(a.sx - dir * back * 0.2, a.sy - tall, a.sx + dir * back * 0.35, a.sy - tall * 0.85);
    ctx.quadraticCurveTo(a.sx + dir * back * 0.6, a.sy - tall * 0.5, a.sx + dir * back * 0.3, a.sy);
    ctx.lineTo(b.sx + dir * back * 0.3, b.sy);
    ctx.lineTo(b.sx - dir * back, b.sy);
    ctx.closePath();
    ctx.fill();
    // the curling front edge
    ctx.fillStyle = '#7CCDF4';
    ctx.beginPath();
    ctx.moveTo(b.sx - dir * back, b.sy);
    ctx.quadraticCurveTo(b.sx - dir * back * 0.2, b.sy - tall, b.sx + dir * back * 0.35, b.sy - tall * 0.85);
    ctx.quadraticCurveTo(b.sx + dir * back * 0.62, b.sy - tall * 0.45, b.sx + dir * back * 0.2, b.sy - tall * 0.5);
    ctx.quadraticCurveTo(b.sx + dir * back * 0.05, b.sy - tall * 0.2, b.sx + dir * back * 0.3, b.sy);
    ctx.closePath();
    ctx.fill();
    // foam along the top
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      const fx = a.sx + (b.sx - a.sx) * k + dir * back * (0.36 + Math.sin(t * 7 + i * 2) * 0.05);
      const fy = a.sy + (b.sy - a.sy) * k - tall * (0.86 + Math.sin(t * 8 + i) * 0.05);
      ctx.beginPath();
      ctx.arc(fx, fy, this.unit * 0.13 * big, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTrap(ctx: CanvasRenderingContext2D, tr: Trap, t: number) {
    const p = this.project(tr.x, tr.y, 0);
    const rx = tr.r * this.unit * p.k;
    const ry = tr.r * this.dpu;
    ctx.save();
    ctx.globalAlpha = tr.armed > 0 ? 0.5 : 0.9;
    ctx.strokeStyle = tr.fx === 'silk' ? 'rgba(255,255,255,0.85)' : 'rgba(255,220,120,0.85)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(p.sx + Math.cos(a) * rx, p.sy + Math.sin(a) * ry);
      ctx.stroke();
    }
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, (rx * k) / 3, (ry * k) / 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(t * 4) * 0.2})`;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, pr: Projectile, t: number) {
    if (pr.wide) {
      this.drawWave(ctx, pr, t);
      return;
    }
    const p = this.project(pr.x, pr.y, pr.z);
    const g = this.project(pr.x, pr.y, 0);
    const r = Math.max(3, pr.r * this.unit * p.k);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(g.sx, g.sy, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    const ang = Math.atan2(pr.vy * 0.6, pr.vx);
    ctx.save();
    ctx.translate(p.sx, p.sy);
    switch (pr.fx) {
      case 'wind':
      case 'bolt': {
        ctx.rotate(ang);
        ctx.strokeStyle = pr.fx === 'bolt' ? 'rgba(255,250,170,0.95)' : 'rgba(230,250,255,0.9)';
        ctx.lineWidth = Math.max(2, r * 0.25);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(-i * r * 0.5, 0, r * (1 - i * 0.2), -1.1, 1.1);
          ctx.stroke();
        }
        break;
      }
      case 'snake': {
        // a wingtip that looks like a snake: a wiggly tail and a friendly, surprised face
        ctx.rotate(ang);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const [w, col] of [[0.95, '#5E2A14'], [0.72, '#D8743A'], [0.2, '#F8CF8A']] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = r * w;
          ctx.beginPath();
          for (let i = 0; i <= 10; i++) ctx.lineTo(-i * r * 0.42, Math.sin(t * 14 - i * 0.8) * r * 0.07 * i);
          ctx.stroke();
        }
        ctx.fillStyle = '#E8884A';
        ctx.strokeStyle = '#5E2A14';
        ctx.lineWidth = Math.max(1.5, r * 0.12);
        ctx.beginPath();
        ctx.ellipse(r * 0.45, 0, r * 0.85, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const d of [-1, 1]) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.55, d * r * 0.32, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2A1410';
          ctx.beginPath();
          ctx.arc(r * 0.63, d * r * 0.32, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'scales': {
        const hue = (pr.id * 47 + t * 120) % 360;
        ctx.rotate(t * 6 + pr.id);
        ctx.fillStyle = hsl(hue, 90, 72);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.25, r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        star(ctx, -r * 0.2, -r * 0.1, r * 0.5, r * 0.2, 4);
        ctx.fill();
        break;
      }
      case 'moon': {
        const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
        gl.addColorStop(0, 'rgba(250,250,255,0.95)');
        gl.addColorStop(0.4, 'rgba(190,220,255,0.6)');
        gl.addColorStop(1, 'rgba(170,190,255,0)');
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF6C8';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0.6, Math.PI * 2 - 0.6);
        ctx.quadraticCurveTo(-r * 0.5, 0, Math.cos(0.6) * r, Math.sin(0.6) * r);
        ctx.fill();
        break;
      }
      case 'sting':
        ctx.rotate(ang);
        ctx.fillStyle = '#3A2A20';
        ctx.beginPath();
        ctx.moveTo(r * 1.6, 0);
        ctx.lineTo(-r, -r * 0.35);
        ctx.lineTo(-r, r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pr.color;
        ctx.fillRect(-r * 1.4, -r * 0.3, r * 0.5, r * 0.6);
        break;
      case 'mud':
        ctx.fillStyle = '#8A5A2E';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#A8784A';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.3, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'glow': {
        const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
        gl.addColorStop(0, 'rgba(255,255,220,1)');
        gl.addColorStop(0.35, alpha(pr.color, 0.9));
        gl.addColorStop(1, alpha(pr.color, 0));
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'sand':
        ctx.fillStyle = '#E8D090';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(Math.cos(i * 1.7) * r * 0.6, Math.sin(i * 2.3) * r * 0.6, r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'ripple':
        ctx.strokeStyle = 'rgba(180,230,255,0.95)';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(200,240,255,0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.35, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        break;
      default: {
        // colourful foam blobs (spray, mist, honey...)
        const hue = (t * 240 + pr.id * 50) % 360;
        const col = pr.fx === 'spray' || pr.fx === 'mist' ? hsl(hue, 90, 65) : pr.color;
        ctx.rotate(ang);
        ctx.fillStyle = alpha(col, 0.35);
        ctx.beginPath();
        ctx.ellipse(-r * 1.2, 0, r * 1.4, r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.35, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- Fighters ------------------------------------------------------------------------------

  private drawShadow(ctx: CanvasRenderingContext2D, f: Fighter) {
    const p = this.project(f.x, f.y, 0);
    const lift = Math.min(1, f.height / 3);
    const r = f.size * this.unit * 0.9 * p.k * (1 - lift * 0.4);
    ctx.fillStyle = `rgba(20,30,10,${0.28 * (1 - lift * 0.5) * (f.ko && f.koT > 1.6 ? 0.5 : 1)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  poseOf(f: Fighter, t: number): Pose {
    const a = f.action;
    const pose: Pose = {
      t: t + f.id * 1.7,
      walk: f.walk * 2.2,
      moving: Math.min(1, f.speedNow / Math.max(1, f.base.speed * 0.55)),
      attack: 0,
      heavy: false,
      windup: 0,
      hit: Math.min(1, f.hitT / 0.22),
      dizzy: f.stunT > 0.25 || (f.ko && f.koT < 1.6),
      guard: 0,
      air: Math.min(1, f.z / 1.2),
      victory: f.victoryT,
      charge: f.charge,
    };
    if (!a) return pose;
    switch (a.kind) {
      case 'basic': {
        const w = a.power ?? 0;
        if (a.t < w) pose.windup = Math.min(1, a.t / Math.max(0.01, w)) * 0.7;
        else pose.attack = Math.min(1, (a.t - w) / Math.max(0.05, Math.min(0.35, a.dur - w)));
        pose.heavy = a.idx === f.basic.chain.length - 1;
        break;
      }
      case 'heavy':
        pose.attack = Math.min(1, a.t / Math.max(0.05, a.dur * 0.7));
        pose.heavy = true;
        break;
      case 'charging':
        pose.windup = 0.4 + f.charge * 0.6;
        break;
      case 'guard':
        pose.guard = 1;
        break;
      case 'dodge':
        pose.moving = 1;
        break;
      case 'ability': {
        const ab = a.ability!;
        if (a.phase === 'windup') pose.windup = Math.min(1, a.t / Math.max(0.05, a.dur));
        else if (a.phase === 'active') {
          if (ab.kind === 'flurry') pose.attack = ((a.next ?? 0) <= 0.13 ? 1 - (a.next ?? 0) / 0.13 : 0) * 0.9 + 0.05;
          else if (ab.kind === 'charge' || ab.kind === 'dash') pose.attack = 0.5;
          else if (ab.kind === 'counter') pose.guard = 0.6;
          else if (ab.kind === 'song') pose.windup = 0.35 + (a.power ?? 0) * 0.65;
          else pose.attack = 0.5;
          if (ab.kind !== 'song') pose.heavy = true;
        } else pose.attack = Math.max(0, 0.6 - a.t);
        break;
      }
    }
    return pose;
  }

  private drawFighter(ctx: CanvasRenderingContext2D, f: Fighter, b: Battle, s: DrawState) {
    const t = s.t;
    const p = this.project(f.x, f.y, f.height);
    const scale = (this.unit * 1.9 * f.size * p.k) / 100;
    if (p.sx < -scale * 120 || p.sx > this.w + scale * 120) return;
    if (f.under) {
      // tunnelling: a moving heap of crumbly soil
      const r = scale * 46;
      for (let i = 0; i < 7; i++) {
        const k = i / 6 - 0.5;
        ctx.fillStyle = i % 2 ? '#9A683E' : '#7A4E2C';
        ctx.beginPath();
        ctx.ellipse(p.sx + k * r * 1.9, p.sy - Math.cos(k * Math.PI) * r * 0.22 + Math.sin(t * 22 + i * 2) * 2, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!s.calm && Math.random() < 0.5) s.particles.puff(f.x, f.y, 0.1, 1, '#A8784A', 6, 0.5);
      return;
    }
    const pose = this.poseOf(f, t);
    let x = p.sx;
    let y = p.sy;
    let rot = 0;
    let sx = f.facing;
    let sy = 1;
    let alphaMul = 1;
    // entrances
    if (b.phase === 'intro' || (b.phase === 'break' && f.side === 1) || f.enterT < 1.2) {
      const e = Math.min(1, f.enterT / 1.2);
      const ent = f.isPlayer ? cosmeticById(f.look.entrance)?.art : undefined;
      if (!f.isHelper && f.enterT < 1.2) {
        if (ent === 'drop') y -= (1 - e) * (1 - e) * this.h * 0.8;
        else if (ent === 'dig') {
          sy = Math.min(1, e * 1.3);
          if (e < 0.5) s.particles.puff(f.x, f.y, 0, 1, '#8A6A3E', 6, 0.5);
        } else if (ent === 'leaf') {
          y -= (1 - e) * this.h * 0.5;
          x += Math.sin(e * 10) * 20 * (1 - e);
        } else if (ent === 'sparkle') {
          const k = Math.min(1, e * 2);
          sx *= k;
          sy *= k;
          if (e < 0.5) s.particles.burst(f.x, f.y, 0.5, 1, '#FFE04A', 3, 'star', 4, 0.6);
        } else x += (1 - e) * (1 - e) * (f.side === 0 ? -1 : 1) * this.unit * 5;
      }
    }
    // hiding: you can still just see your own bug; opponents can't
    if (f.hideT > 0) alphaMul = f.hidden ? 0.26 + Math.sin(t * 3) * 0.05 : 0.65;
    if (f.decoy) {
      alphaMul = 0.72 + Math.sin(t * 8) * 0.12;
      if (!s.calm && Math.random() < 0.12) s.particles.add({ kind: 'star', x: f.x + (Math.random() - 0.5), y: f.y, z: f.height + Math.random(), vz: 0.4, life: 0.6, size: 4, color: '#FFF0A8' });
    }
    // swapped in: a big jump from the side. Climbing: hop up to the next leaf.
    if (f.swapT > 0) {
      const k = f.swapT / 0.45;
      x -= (f.side === 0 ? 1 : -1) * k * k * this.unit * 5;
      y -= Math.sin((1 - k) * Math.PI) * this.unit * 1.4;
    }
    if (this.climb !== 0 && f === b.player) {
      y -= this.climb + Math.sin(Math.min(1, b.phaseT / 1.8) * Math.PI) * this.unit * 0.8;
      pose.air = 1;
    }
    // knocked out: tumble, dizzy, then walk off
    if (f.ko) {
      if (f.koT < 0.5) rot = -f.facing * Math.min(1, f.koT / 0.5) * Math.PI;
      else if (f.koT < 1.6) {
        rot = -f.facing * Math.PI;
        y += Math.sin(f.koT * 14) * 2;
      } else rot = 0;
      if (f.isHelper) alphaMul = Math.max(0, 1 - f.koT * 1.2);
    }
    // dodge spins
    const a = f.action;
    if (a?.kind === 'dodge') {
      const k = Math.min(1, a.t / f.dodgeStyle.duration);
      if (f.dodgeStyle.kind === 'roll') rot = f.facing * k * Math.PI * 2 * Math.sign(a.dx ?? 1) * f.facing;
      if (f.dodgeStyle.kind === 'backflip') rot = -f.facing * k * Math.PI * 2;
    }
    // victory poses
    if (f.victoryT >= 0) {
      const v = f.victoryT;
      const kind = f.isPlayer ? cosmeticById(f.look.victory)?.art : undefined;
      if (kind === 'flip') rot = -((v % 1.6) / 1.6 < 0.4 ? ((v % 1.6) / 0.64) * Math.PI * 2 : 0) * f.facing;
      else if (kind === 'spin') sx *= Math.cos(v * 6);
      else if (kind === 'flex') {
        pose.windup = 0.6 + Math.sin(v * 5) * 0.4;
        sy *= 1 + Math.abs(Math.sin(v * 5)) * 0.06;
      } else if (kind === 'dance') {
        rot = Math.sin(v * 8) * 0.2;
        x += Math.sin(v * 4) * 6;
      } else y -= Math.abs(Math.sin(v * 5)) * this.unit * 0.35;
      if (kind === 'fireworks' && Math.random() < 0.04) s.particles.confetti(f.x + (Math.random() - 0.5) * 3, f.y, 3 + Math.random() * 2, 18);
    }
    // flinch
    if (pose.hit > 0 && !f.ko) x += Math.sin(t * 90) * 3 * pose.hit;
    // dash afterimages
    const fast = (a?.kind === 'dodge' && f.dodgeStyle.kind !== 'guard') || (a?.kind === 'ability' && a.phase === 'active' && (a.ability?.kind === 'dash' || a.ability?.kind === 'charge'));
    if (fast && !s.calm) {
      for (let i = 1; i <= 3; i++) {
        ctx.save();
        ctx.globalAlpha = 0.18 / i;
        ctx.translate(x - f.vx * this.unit * 0.025 * i, y - f.vy * this.dpu * 0.025 * i);
        ctx.scale(sx * scale, sy * scale);
        drawInsect(ctx, f.sp.art, pose, f.look, { noAccessories: true });
        ctx.restore();
      }
    }
    // champion glow (level 30 insects and champions)
    const champion = !!f.opp?.phases || (f.isPlayer && f.level >= 30);
    if (champion && !f.ko) {
      const g = ctx.createRadialGradient(x, y - scale * 35, 0, x, y - scale * 35, scale * 80);
      g.addColorStop(0, f.opp?.phases ? `rgba(255,120,80,${0.22 + Math.sin(t * 3) * 0.06})` : `rgba(255,220,90,${0.25 + Math.sin(t * 3) * 0.08})`);
      g.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - scale * 80, y - scale * 115, scale * 160, scale * 160);
    }
    ctx.save();
    ctx.globalAlpha = alphaMul;
    ctx.translate(x, y);
    if (rot) {
      ctx.translate(0, -scale * 30);
      ctx.rotate(rot);
      ctx.translate(0, scale * 30);
    }
    ctx.scale(sx * scale, sy * scale);
    let anchors: Anchors;
    try {
      anchors = drawInsect(ctx, f.sp.art, pose, f.isHelper ? undefined : f.look);
      if (pose.hit > 0.5 && !s.calm) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (pose.hit - 0.5) * 0.9 * alphaMul;
        drawInsect(ctx, f.sp.art, pose, undefined, { noAccessories: true });
        ctx.globalCompositeOperation = 'source-over';
      }
    } catch {
      anchors = { head: { x: 0, y: -40, s: 1, ang: 0 }, neck: { x: 0, y: -30, s: 1 }, back: { x: 0, y: -40, w: 40, h: 20, ang: 0 }, top: -60, front: 40 };
    }
    ctx.restore();
    const topY = y + anchors.top * scale * sy;
    // overlays
    if (f.shield > 0 && !f.ko) {
      const k = Math.min(1, f.shield / Math.max(1, f.shieldMax));
      const cy = y - scale * 32;
      const rx = scale * 62;
      const ry = scale * 46;
      const honey = f.sp.cls === 'support' || f.fxColor === '#FFC21A';
      ctx.fillStyle = honey ? `rgba(255,200,60,${0.12 + k * 0.12})` : `rgba(170,220,255,${0.1 + k * 0.12})`;
      ctx.strokeStyle = honey ? `rgba(255,180,30,${0.5 + k * 0.4})` : `rgba(200,240,255,${0.5 + k * 0.4})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.4, cy - ry * 0.5, rx * 0.22, ry * 0.12, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (a?.kind === 'guard') {
      ctx.strokeStyle = `rgba(255,255,255,${0.6 + Math.sin(t * 20) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + f.facing * scale * 30, y - scale * 30, scale * 40, -0.9, 0.9);
      ctx.stroke();
    }
    if (f.armorT > 0 && !f.ko && !s.calm) {
      ctx.strokeStyle = `rgba(255,230,150,${0.35 + Math.sin(t * 10) * 0.2})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y - scale * 30, scale * 58, scale * 40, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (f.buffMult('atk') > 1.01 && !f.ko) {
      ctx.fillStyle = `rgba(255,90,60,${0.5 + Math.sin(t * 8) * 0.3})`;
      for (let i = 0; i < 3; i++) {
        const ang = t * 3 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * scale * 50, y - scale * 10 - ((t * 40 + i * 20) % 50) * scale);
        ctx.lineTo(x + Math.cos(ang) * scale * 50 - 3, y - scale * 10 - ((t * 40 + i * 20) % 50) * scale + 7);
        ctx.lineTo(x + Math.cos(ang) * scale * 50 + 3, y - scale * 10 - ((t * 40 + i * 20) % 50) * scale + 7);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (f.buffMult('speed') > 1.01 && !f.ko && f.speedNow > 0.5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const ly = y - scale * (15 + i * 15);
        ctx.beginPath();
        ctx.moveTo(x - f.facing * scale * 55, ly);
        ctx.lineTo(x - f.facing * scale * (80 + i * 8), ly);
        ctx.stroke();
      }
    }
    if (f.slowT > 0 && !f.ko) {
      ctx.fillStyle = 'rgba(140,200,255,0.75)';
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * scale * 25;
        const dy = ((t * 30 + i * 13) % 20) * scale;
        ctx.beginPath();
        ctx.arc(x + dx, y - scale * 20 + dy, Math.max(1.5, scale * 4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (f.blindT > 0 && !f.ko) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + f.facing * scale * 30, topY + scale * 10, scale * 10, t * 6, t * 6 + 4);
      ctx.stroke();
    }
    if (f.rootT > 0 && !f.ko) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x - scale * 40 + i * scale * 20, y);
        ctx.lineTo(x - scale * 30 + i * scale * 15, y - scale * 25);
        ctx.stroke();
      }
    }
    // dizzy stars
    if (pose.dizzy && !(f.ko && f.koT > 1.6)) {
      for (let i = 0; i < 3; i++) {
        const ang = t * 5 + (i * Math.PI * 2) / 3;
        const px = x + Math.cos(ang) * scale * 28;
        const py = (f.ko ? y - scale * 10 : topY) - scale * 6 + Math.sin(ang) * scale * 8;
        ctx.fillStyle = i === 1 ? '#FFFFFF' : '#FFE04A';
        star(ctx, px, py, Math.max(3, scale * 7), Math.max(1.5, scale * 3), 5);
        ctx.fill();
      }
    }
    // opponent wind-up warning "!"
    if (f.foe && a?.kind === 'ability' && a.phase === 'windup' && !f.ko) {
      const bob = Math.abs(Math.sin(t * 10)) * 4;
      const ey = topY - 16 - bob;
      ctx.fillStyle = '#FF3A2A';
      ctx.beginPath();
      ctx.arc(x, ey, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 16px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', x, ey + 1);
    }
    // heavy charge meter (and the cicada's song)
    const singing = a?.kind === 'ability' && a.phase === 'active' && a.ability?.kind === 'song';
    if (f.isPlayer && (a?.kind === 'charging' || singing)) {
      const k = singing ? (a?.power ?? 0) : f.charge;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, topY - 14, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = k >= 1 ? '#FFE04A' : '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, topY - 14, 11, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
      ctx.stroke();
    }
    // small health bars over helpers and extra opponents
    if (!f.ko && !f.decoy && (f.isHelper || (f.side === 1 && b.opponents.filter((o) => !o.ko).length > 1))) {
      const bw = Math.max(26, scale * 60);
      const by = topY - 8;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(ctx, x - bw / 2 - 1, by - 1, bw + 2, 7, 3);
      ctx.fill();
      ctx.fillStyle = f.side === 0 ? '#5CD65C' : '#FF6A4A';
      roundRect(ctx, x - bw / 2, by, bw * Math.max(0, f.hp / f.maxHp), 5, 2.5);
      ctx.fill();
    }
    // player marker
    if (f.isPlayer && !f.ko && b.phase !== 'end') {
      if (b.rival) {
        const p2 = f === b.rival;
        this.label(ctx, p2 ? 'P2' : 'P1', x, topY - (a?.kind === 'charging' ? 50 : 28), 14, 'center', p2 ? '#FF9CC8' : '#7FD6FF');
      }
      ctx.fillStyle = b.rival ? (f === b.rival ? '#FF8ABF' : '#6AC8FF') : '#FFE04A';
      ctx.strokeStyle = 'rgba(60,40,0,0.7)';
      ctx.lineWidth = 1.5;
      const my = topY - (a?.kind === 'charging' ? 34 : 12) + Math.sin(t * 4) * 2;
      ctx.beginPath();
      ctx.moveTo(x - 7, my - 8);
      ctx.lineTo(x + 7, my - 8);
      ctx.lineTo(x, my);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // ---- HUD ------------------------------------------------------------------------------------

  private bar(ctx: CanvasRenderingContext2D, f: Fighter, x: number, y: number, w: number, h: number, color: string, dt: number, right = false) {
    const frac = Math.max(0, f.hp / f.maxHp);
    const shown = this.hpShown.get(f.id) ?? frac;
    const next = shown > frac ? Math.max(frac, shown - dt * 0.5) : frac;
    this.hpShown.set(f.id, next);
    ctx.fillStyle = 'rgba(20,16,40,0.55)';
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, (h + 6) / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    // recent damage (white chunk that drains)
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, right ? x + w * (1 - next) : x, y, w * next, h, h / 2);
    ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    const col = frac < 0.25 ? '#FF5A4A' : color;
    g.addColorStop(0, shade(col, 0.3));
    g.addColorStop(1, shade(col, -0.1));
    ctx.fillStyle = g;
    roundRect(ctx, right ? x + w * (1 - frac) : x, y, Math.max(h * 0.5, w * frac) * (frac > 0 ? 1 : 0), h, h / 2);
    ctx.fill();
    if (f.shield > 0) {
      const sk = Math.min(1, f.shield / f.maxHp);
      ctx.fillStyle = 'rgba(200,240,255,0.75)';
      roundRect(ctx, right ? x + w * (1 - sk) : x, y + h * 0.55, w * sk, h * 0.45, h * 0.2);
      ctx.fill();
    }
  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, align: CanvasTextAlign, color = '#fff') {
    ctx.font = `800 ${size}px Fredoka, "Fredoka Variable", system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * 0.22);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20,16,40,0.75)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawHud(ctx: CanvasRenderingContext2D, b: Battle, s: DrawState, dt: number) {
    const top = this.safe.top + 12;
    const left = Math.max(HUB_CLEAR, this.safe.left + HUB_CLEAR);
    const right = this.w - this.safe.right - 14;
    const small = this.w < 640;
    const barW = Math.min(this.w * (small ? 0.3 : 0.33), 300);
    const bh = small ? 12 : 15;
    const fs = small ? 13 : 15;
    // player
    const pl = b.player;
    const plate = cosmeticById(pl.look.nameplate);
    this.nameplate(ctx, `${s.playerName}  Lv ${pl.level}`, left, top + 8, fs, plate?.colors, plate?.art);
    this.bar(ctx, pl, left, top + 22, barW, bh, b.rival ? '#6AC8FF' : '#5CD65C', dt);
    if (b.bench) this.drawBench(ctx, b, left, top + 22 + bh + 20, barW * 0.62, s, dt);
    if (b.rival) {
      const rv = b.rival;
      const rw = barW;
      this.label(ctx, `${s.rivalName ?? rv.name}  Lv ${rv.level}`, right, top + 8, fs, 'right', '#FFC2DC');
      this.bar(ctx, rv, right - rw, top + 22, rw, bh, '#FF8ABF', dt, true);
      return;
    }
    if (b.setup.endless) this.label(ctx, `Leaf ${b.wave + 1}`, this.w / 2, top + 12, fs + 5, 'center', '#FFE45A');
    // opponents
    const boss = b.boss;
    const foes = b.opponents.filter((f) => !f.gone);
    if (boss) {
      const bw = Math.min(this.w * 0.5, 420);
      const x = right - bw;
      this.label(ctx, `${boss.name}  Lv ${boss.level}`, right, top + 8, fs, 'right', '#FFD24A');
      this.bar(ctx, boss, x, top + 22, bw, bh + 4, '#FF7A3A', dt, true);
      // phase pips
      const phases = boss.opp?.phases?.length ?? 0;
      for (let i = 0; i <= phases; i++) {
        ctx.fillStyle = i <= boss.phase ? '#FFD24A' : 'rgba(255,255,255,0.35)';
        star(ctx, right - i * 18 - 8, top + 22 + bh + 16, 6, 2.6, 5);
        ctx.fill();
      }
    } else {
      foes.slice(0, 3).forEach((f, i) => {
        const y = top + i * (bh + 26);
        this.label(ctx, `${f.name}  Lv ${f.level}`, right, y + 8, i ? fs - 2 : fs, 'right');
        this.bar(ctx, f, right - barW, y + 22, barW, i ? bh - 3 : bh, '#FF7A3A', dt, true);
      });
    }
    if (b.setup.waves.length > 1) this.label(ctx, `Round ${b.wave + 1} of ${b.setup.waves.length}`, this.w / 2, top + 10, fs, 'center', '#FFE04A');
  }

  /** Bug Buddies: a little picture and health bar for the bug that's resting. */
  private drawBench(ctx: CanvasRenderingContext2D, b: Battle, x: number, y: number, w: number, s: DrawState, dt: number) {
    const f = b.bench!;
    const r = 17;
    const cx = x + r;
    const cy = y + 6;
    ctx.fillStyle = f.hp > 0 && b.swapCd <= 0 ? '#FFE45A' : 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3E6E52';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx - 2, cy + 11);
    ctx.scale(0.3, 0.3);
    try {
      drawInsect(ctx, f.sp.art, { ...IDLE, t: s.t }, f.look, { noAccessories: true });
    } catch {
      /* the bar is enough */
    }
    ctx.restore();
    this.bar(ctx, f, cx + r + 8, cy - 3, w, 8, '#8AD8FF', dt);
    this.label(ctx, 'Resting', cx + r + 9, cy - 12, 11, 'left', '#DDF4FF');
  }

  private nameplate(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colors?: string[], art?: string) {
    if (colors && art) {
      ctx.font = `800 ${size}px Fredoka, "Fredoka Variable", system-ui, sans-serif`;
      const w = ctx.measureText(text).width + 18;
      let fill: string | CanvasGradient = colors[0];
      if (art === 'rainbow') {
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
        fill = g;
      }
      ctx.fillStyle = fill;
      roundRect(ctx, x - 6, y - size * 0.75, w, size * 1.5, art === 'bubble' ? size * 0.75 : 6);
      ctx.fill();
      ctx.strokeStyle = colors[1] ?? '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      this.label(ctx, text, x + 3, y, size, 'left');
      return;
    }
    this.label(ctx, text, x, y, size, 'left');
  }

  private drawBanner(ctx: CanvasRenderingContext2D, bn: Banner, calm: boolean) {
    const k = bn.age / bn.life;
    const appear = Math.min(1, bn.age / 0.25);
    const fade = Math.min(1, (bn.life - bn.age) / 0.35);
    const scale = calm ? 1 : 0.6 + 0.4 * (1 - Math.pow(1 - appear, 3)) + (bn.big ? Math.sin(Math.min(1, k * 4) * Math.PI) * 0.06 : 0);
    const size = (bn.big ? Math.min(64, this.w * 0.09) : Math.min(36, this.w * 0.05)) * scale;
    const cy = this.h * (bn.big ? 0.36 : 0.3);
    ctx.globalAlpha = Math.max(0, fade);
    if (bn.sub) {
      const subSize = Math.min(20, this.w * 0.03);
      ctx.fillStyle = 'rgba(20,16,40,0.45)';
      roundRect(ctx, this.w * 0.12, cy - size * 0.9, this.w * 0.76, size * 1.6 + subSize * 1.6, 22);
      ctx.fill();
    }
    ctx.font = `900 ${Math.round(size)}px Fredoka, "Fredoka Variable", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, size * 0.18);
    ctx.strokeStyle = 'rgba(30,20,50,0.85)';
    ctx.strokeText(bn.text, this.w / 2, cy);
    ctx.fillStyle = bn.color;
    ctx.fillText(bn.text, this.w / 2, cy);
    if (bn.sub) this.label(ctx, bn.sub, this.w / 2, cy + size * 0.85, Math.min(20, this.w * 0.03), 'center');
    ctx.globalAlpha = 1;
  }
}
