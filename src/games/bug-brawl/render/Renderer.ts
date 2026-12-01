import { ARENA_D, ARENA_W, type ArenaDef } from '../data/arenas';
import { cosmeticById } from '../data/cosmetics';
import type { Battle, Cloud, Fighter, Projectile, Telegraph, Trap } from '../engine/battle';
import { drawForeground, drawProp, drawSpeck, makeSpecks, paintBackdrop, paintFloor, type Speck } from './arenaArt';
import { alpha, hsl, shade } from './color';
import { star } from './cosmeticArt';
import { drawInsect, type Anchors, type Pose } from './insectArt';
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
}

const HUB_CLEAR = 92;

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
  private specks: Speck[] = [];
  private specksFor = '';
  private hpShown = new Map<number, number>();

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
    const focus = b.nearestEnemy(b.player) ?? live.find((f) => f.side === 1);
    if (focus) {
      lo = Math.min(lo, focus.x);
      hi = Math.max(hi, focus.x);
    }
    const narrow = this.w / this.h < 1.5;
    const big = b.fighters.some((f) => f.alive && f.size > 1.3);
    const minView = (narrow ? 8.5 : 10) + (big ? 2 : 0);
    const wantView = Math.max(minView, Math.min(narrow ? 13 : 14.5, hi - lo + 5.5));
    this.viewW += (wantView - this.viewW) * Math.min(1, dt * 2.5);
    this.unit = this.w / this.viewW;
    const half = this.viewW / 2;
    // the camera may look a little past the arena edges, so bugs at the edge are never
    // hidden under the buttons in the corners
    // keep the action a little left of centre (the buttons sit bottom-right), and let the
    // camera look past the right wall so bugs there are never hidden under the buttons
    const wantX = Math.max(half - 1.2, Math.min(ARENA_W - half + this.viewW * 0.32, (lo + hi) / 2 + this.viewW * 0.08));
    this.camX += (wantX - this.camX) * Math.min(1, dt * 3.5);
    // vertical layout: the floor fills the lower part of the screen
    const top = this.safe.top + 70;
    this.floorTop = Math.max(top + this.unit * 1.4, this.h * 0.44);
    const floorBottom = this.h - Math.max(10, this.safe.bottom);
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
    ctx.save();
    ctx.translate(ox, oy);
    this.drawArena(ctx, b.arena, s.t);
    this.drawTelegraphs(ctx, b.telegraphs, s.t);
    for (const c of b.clouds) this.drawCloud(ctx, c, s.t, true);
    for (const tr of b.traps) this.drawTrap(ctx, tr, s.t);
    // shadows first, then depth-sorted bodies and props
    for (const f of b.fighters) if (!f.gone) this.drawShadow(ctx, f);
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
    for (const f of b.fighters) if (!f.gone) items.push({ y: f.y, draw: () => this.drawFighter(ctx, f, b, s) });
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
    const key = `${a.id}|${cw}|${Math.round(horizon)}|${this.dpr}`;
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
        ctx.drawImage(this.backdrop, shift * this.dpr, 0, this.w * this.dpr, (horizon + 8) * this.dpr, 0, 0, this.w, horizon + 8);
      } catch {
        ctx.fillStyle = a.sky[1];
        ctx.fillRect(0, 0, this.w, horizon);
      }
    }
    // floor
    const left = this.project(-1, 0, 0).sx;
    const right = this.project(ARENA_W + 1, 0, 0).sx;
    paintFloor(ctx, a, Math.min(0, left), Math.max(this.w, right), this.floorTop, this.h);
    // arena boundary markers: little pebble walls at the far edges
    for (const ex of [0, ARENA_W]) {
      const sx = this.project(ex, 0, 0).sx;
      if (sx < -40 || sx > this.w + 40) continue;
      ctx.fillStyle = alpha('#000000', 0.12);
      ctx.fillRect(ex === 0 ? sx - 400 : sx, this.floorTop, 400, this.h);
      for (let y = 0; y <= ARENA_D; y += 0.8) {
        const p = this.project(ex, y, 0);
        ctx.fillStyle = shade(a.ground[1], -0.2 + ((y * 7) % 3) * 0.08);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, this.unit * 0.28 * p.k, this.unit * 0.18 * p.k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (this.specksFor !== a.id) {
      this.specks = makeSpecks(a);
      this.specksFor = a.id;
    }
    for (const sp of this.specks) {
      const p = this.project(sp.x, sp.y, 0);
      if (p.sx < -20 || p.sx > this.w + 20) continue;
      drawSpeck(ctx, sp, p.sx, p.sy, this.unit * p.k);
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
          else pose.attack = 0.5;
          pose.heavy = true;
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
    if (f.side === 1 && a?.kind === 'ability' && a.phase === 'windup' && !f.ko) {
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
    // heavy charge meter
    if (f.isPlayer && a?.kind === 'charging') {
      const k = f.charge;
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
    if (!f.ko && (f.isHelper || (f.side === 1 && b.opponents.filter((o) => !o.ko).length > 1))) {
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
      ctx.fillStyle = '#FFE04A';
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
    this.bar(ctx, pl, left, top + 22, barW, bh, '#5CD65C', dt);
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
