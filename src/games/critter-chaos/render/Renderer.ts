import { abilityById } from '../data/abilities';
import type { EnemyId } from '../data/creatures';
import type { HatId, OutfitId } from '../data/outfits';
import { PERK_VALUES } from '../data/perks';
import { riverCentre, RIVER_GAP } from '../data/worlds';
import { FEATURE_CELL, featureAt, type Sim } from '../engine/sim';
import type { Enemy, Pickup, Shot, Weapon } from '../engine/types';
import { cyclone, fireflyAt } from '../engine/weapons';
import { drawBoss, drawEnemy } from './creatureArt';
import { drawCritter, type Pose } from './critterArt';
import type { Fx } from './fx';
import { alpha, ball, crown, flat, line, puffyStar, shade, shape, starPath, TAU, type Ctx } from './kit';
import * as P from './propArt';
import { box, Sprites, type Sprite } from './sprites';
import { decorAt, DECOR_CELL, drawDecor, drawFeature, drawGround, RIVER, TILE, type Decor } from './worldArt';

/**
 * Draws a run on a 2D canvas. Creatures, scenery and shots are cached bitmaps (see sprites.ts);
 * only the hero, the boss and the big magic shapes are drawn as vectors each frame.
 *
 * Order matters for readability: your own magic is drawn under the creatures, and anything that
 * can bump you (marked circles, enemy magic) is drawn bright and near the top.
 */

const FRAMES = 8;
const FRAME_IDS = Array.from({ length: FRAMES }, (_, i) => i);
/** World units that should be visible: about 1000 x 480 whatever the shape of the screen. */
const VIEW_AREA = 1000 * 480;

const GEM_COLORS = ['#5ac8ff', '#6be06a', '#ff7ac8', '#ffc93c'];

interface Item {
  y: number;
  kind: 0 | 1 | 2 | 3;
  enemy: Enemy | null;
  decor: Decor | null;
  i: number;
}

export interface Look {
  hat: HatId | null;
  outfit: OutfitId | null;
}

export class Renderer {
  readonly sprites = new Sprites();
  readonly c: Ctx;
  /** Screen size in CSS pixels. */
  w = 800;
  h = 400;
  dpr = 1;
  /** CSS pixels per world unit. */
  zoom = 1;
  private K = 1;
  camX = 0;
  camY = 0;
  private tx = 0;
  private ty = 0;
  private enemyFrames = new Map<string, Sprite[]>();
  private whiteFrames = new Map<string, Sprite[]>();
  private list: Item[] = [];
  private spare: Item[] = [];
  private time = 0;
  /** 2 = everything, 1 = fewer extras, 0 = simplest. Set by the runner from the frame rate. */
  quality = 2;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const c = canvas.getContext('2d', { alpha: false });
    if (!c) throw new Error('This device cannot draw the game (no 2D canvas).');
    this.c = c;
  }

  /** Your own shots fade a little when the screen is busy. */
  private shotAlpha = 1;
  private beat = 0;
  private heroSize = 1;

  resize(w: number, h: number, dpr: number): void {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = dpr;
    const pw = Math.round(this.w * dpr);
    const ph = Math.round(this.h * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.zoom = Math.sqrt((this.w * this.h) / VIEW_AREA);
    this.K = this.zoom * dpr;
    this.sprites.setScale(this.K);
    this.enemyFrames.clear();
    this.whiteFrames.clear();
  }

  get halfW(): number {
    return this.w / this.zoom / 2;
  }
  get halfH(): number {
    return this.h / this.zoom / 2;
  }

  dispose(): void {
    this.sprites.clear();
    this.enemyFrames.clear();
    this.whiteFrames.clear();
    this.canvas.width = this.canvas.height = 1;
  }

  // ---- Small helpers ------------------------------------------------------------------------------

  /** Draw in world coordinates from here on. */
  private world() {
    this.c.setTransform(this.K, 0, 0, this.K, this.tx, this.ty);
  }

  private stamp(s: Sprite, x: number, y: number, sx = 1, sy = sx, rot = 0) {
    const K = this.K;
    const c = this.c;
    if (rot) {
      const cos = Math.cos(rot) * K;
      const sin = Math.sin(rot) * K;
      c.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, x * K + this.tx, y * K + this.ty);
    } else c.setTransform(K * sx, 0, 0, K * sy, x * K + this.tx, y * K + this.ty);
    c.drawImage(s.img, -s.ox, -s.oy, s.w, s.h);
  }

  private enemySprite(id: EnemyId, frame: number, elite: boolean, white: boolean): Sprite {
    const key = elite ? `${id}!` : id;
    const maps = white ? this.whiteFrames : this.enemyFrames;
    let arr = maps.get(key);
    if (!arr) {
      arr = [];
      maps.set(key, arr);
    }
    let s = arr[frame];
    if (s) return s;
    if (white) s = this.sprites.white(`e:${key}:${frame}`, this.enemySprite(id, frame, elite, false));
    else {
      const k = elite ? 1.7 : 1;
      s = this.sprites.get(`e:${key}:${frame}`, { l: 36 * k, r: 36 * k, t: 56 * k, b: 12 * k }, (c) => {
        c.scale(k, k);
        drawEnemy(c, id, frame / FRAMES);
      });
    }
    arr[frame] = s;
    return s;
  }

  /** Build the pictures a world needs before the run starts, so nothing hitches later. */
  warm(sim: Sim): void {
    const ids = new Set<EnemyId>();
    for (const w of sim.world.waves) for (const [id] of w.mix) ids.add(id);
    for (const id of ids) for (const f of FRAME_IDS) this.enemySprite(id, f, false, false);
    this.ground(sim);
  }

  private ground(sim: Sim) {
    return this.sprites.get(`ground:${sim.world.id}`, { l: 0, r: TILE, t: 0, b: TILE }, (c) => drawGround(c, sim.world.id));
  }
  private glow(col: string): Sprite {
    return this.sprites.get(`glow:${col}`, box(32), (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 32);
      g.addColorStop(0, alpha(col, 0.85));
      g.addColorStop(0.35, alpha(col, 0.4));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      c.fillRect(-32, -32, 64, 64);
    });
  }
  private shadow(): Sprite {
    return this.sprites.get('shadow', { l: 22, r: 22, t: 8, b: 8 }, (c) => flat(c, 'rgba(38,18,60,.26)', () => c.ellipse(0, 0, 20, 7, 0, 0, TAU)));
  }

  // ---- The frame ----------------------------------------------------------------------------------

  draw(sim: Sim, fx: Fx, dt: number, look: Look, calm: boolean, beat = 0): void {
    this.time += dt;
    this.beat = beat;
    // the Big Friend perk: grow, with a little wobble
    const grow = sim.perks.includes('big') ? PERK_VALUES.grow : 1;
    this.heroSize += (grow - this.heroSize) * Math.min(1, dt * 4);
    const c = this.c;
    const p = sim.player;
    const K = this.K;
    const k = Math.min(1, dt * 9);
    const lookX = p.x + p.vx * 0.16;
    const lookY = p.y - 10 + p.vy * 0.12;
    if (Math.abs(lookX - this.camX) > 400 || Math.abs(lookY - this.camY) > 400) {
      this.camX = lookX;
      this.camY = lookY;
    }
    this.camX += (lookX - this.camX) * k;
    this.camY += (lookY - this.camY) * k;
    const sh = calm ? 0 : fx.shake * fx.shake * 13;
    const ox = sh * Math.sin(this.time * 61);
    const oy = sh * Math.cos(this.time * 53);
    this.tx = this.canvas.width / 2 - (this.camX + ox) * K;
    this.ty = this.canvas.height / 2 - (this.camY + oy) * K;

    const L = this.camX - this.halfW - 10;
    const R = this.camX + this.halfW + 10;
    const T = this.camY - this.halfH - 10;
    const B = this.camY + this.halfH + 10;

    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.drawFloor(sim, L, R, T, B);
    this.drawScenery(sim, L, R, T, B);
    this.drawZones(sim);
    this.drawShadows(sim, L, R, T, B);
    this.drawUnderMagic(sim);
    this.drawLoot(sim, L, R, T, B);
    if (fx.busy > 0.05) {
      // a soft light under the critter, so it is easy to find in a crowd
      c.globalAlpha = fx.busy * 0.7;
      this.stamp(this.glow('#ffffff'), p.x, p.y - 10, 1.9, 1.6);
      c.globalAlpha = 1;
    }
    this.drawStanding(sim, look, L, R, T, B);
    this.shotAlpha = 1 - fx.busy * 0.35;
    c.globalAlpha = this.shotAlpha;
    this.drawShots(sim, L, R, T, B);
    c.globalAlpha = 1;
    this.drawOverMagic(sim);
    this.drawFx(fx);
    this.drawFoeShots(sim);
    this.drawPlayerBar(sim);
    this.drawNumbers(fx);
    this.drawSky(sim, fx, L, R, T, B, calm);
    this.drawArrows(sim);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
  }

  private drawFloor(sim: Sim, L: number, R: number, T: number, B: number) {
    const g = this.ground(sim);
    // whole device pixels, so the squares never show a seam
    const c = this.c;
    const size = Math.round(TILE * this.K);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const x0 = Math.floor(L / TILE);
    const y0 = Math.floor(T / TILE);
    const bx = Math.floor(x0 * TILE * this.K + this.tx);
    const by = Math.floor(y0 * TILE * this.K + this.ty);
    for (let y = by; y < this.canvas.height; y += size) for (let x = bx; x < this.canvas.width; x += size) c.drawImage(g.img, x, y, size, size);
    this.world();
    if (sim.world.feature.kind !== 'river') return;
    const first = Math.floor((T - 420 - 200) / RIVER_GAP);
    for (let n = first; n <= first + 2; n++) {
      const base = n * RIVER_GAP + 420;
      if (base + 220 < T || base - 220 > B) continue;
      c.beginPath();
      for (let x = Math.floor(L / 24) * 24 - 24; x <= R + 48; x += 24) {
        const y = base + riverCentre(x);
        if (x < L - 24) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineCap = 'butt';
      c.lineJoin = 'round';
      for (const r of RIVER) {
        c.lineWidth = r.w;
        c.strokeStyle = r.col;
        c.stroke();
      }
      // lazy shiny ripples
      for (let x = Math.floor(L / 90) * 90; x < R; x += 90) {
        const q = x + ((this.time * 26) % 90);
        const y = base + riverCentre(q) + (((x / 90) % 3) - 1) * 14;
        line(c, 'rgba(255,225,190,.5)', 3.4, () => {
          c.moveTo(q - 12, y);
          c.quadraticCurveTo(q, y - 5, q + 12, y);
        });
      }
    }
  }

  private drawScenery(sim: Sim, L: number, R: number, T: number, B: number) {
    const world = sim.world.id;
    // recycle last frame's draw list
    for (const it of this.list) this.spare.push(it);
    this.list.length = 0;
    const river = sim.world.feature.kind === 'river';
    for (let cy = Math.floor((T - 20) / DECOR_CELL); cy <= Math.floor((B + 140) / DECOR_CELL); cy++) {
      for (let cx = Math.floor((L - 60) / DECOR_CELL); cx <= Math.floor((R + 60) / DECOR_CELL); cx++) {
        const d = decorAt(world, cx, cy);
        if (!d) continue;
        if (river) {
          const off = (((d.y - 420 - riverCentre(d.x)) % RIVER_GAP) + RIVER_GAP) % RIVER_GAP;
          if (off < 82 || off > RIVER_GAP - 68) continue;
        }
        if (d.def.tall) this.push(d.y, 0, null, d, 0);
        else this.stamp(this.decorSprite(d), d.x, d.y, d.flip ? -1 : 1, 1);
      }
    }
    const kind = sim.world.feature.kind;
    if (kind === 'river') return;
    for (let cy = Math.floor(T / FEATURE_CELL); cy <= Math.floor(B / FEATURE_CELL); cy++) {
      for (let cx = Math.floor(L / FEATURE_CELL); cx <= Math.floor(R / FEATURE_CELL); cx++) {
        const f = featureAt(cx, cy);
        if (!f || f.x < L - 50 || f.x > R + 50 || f.y < T - 50 || f.y > B + 60) continue;
        this.world();
        this.c.translate(f.x, f.y);
        drawFeature(this.c, kind, this.time, sim.featureUsed(cx, cy));
      }
    }
  }

  private decorSprite(d: Decor): Sprite {
    return this.sprites.get(`d:${d.def.kind}:${d.v}`, d.def.box, (c) => drawDecor(c, d.def.kind, d.v));
  }

  private push(y: number, kind: Item['kind'], enemy: Enemy | null, decor: Decor | null, i: number) {
    const it = this.spare.pop() ?? { y: 0, kind: 0, enemy: null, decor: null, i: 0 };
    it.y = y;
    it.kind = kind;
    it.enemy = enemy;
    it.decor = decor;
    it.i = i;
    this.list.push(it);
  }

  private drawZones(sim: Sim) {
    const c = this.c;
    this.world();
    for (let i = 0; i < sim.zones.count; i++) {
      const z = sim.zones.items[i];
      const k = Math.min(1, z.age / z.life);
      if (z.kind === 'goo') {
        flat(c, alpha(z.color, 0.4 * (1 - k)), () => c.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, TAU));
        continue;
      }
      const pulse = 0.5 + Math.sin(this.time * 14) * 0.5;
      if (z.kind === 'slam') {
        flat(c, `rgba(255,70,90,${0.16 + pulse * 0.08})`, () => c.ellipse(z.x, z.y, z.r, z.r * 0.82, 0, 0, TAU));
        flat(c, `rgba(255,90,80,${0.2 + k * 0.2})`, () => c.ellipse(z.x, z.y, z.r * k, z.r * 0.82 * k, 0, 0, TAU));
        line(c, '#fff4d0', 4.5, () => c.ellipse(z.x, z.y, z.r, z.r * 0.82, 0, 0, TAU));
        line(c, '#ff5a6a', 2.4, () => c.ellipse(z.x, z.y, z.r, z.r * 0.82, 0, 0, TAU));
      } else {
        c.save();
        c.translate(z.x, z.y);
        c.rotate(z.ang);
        flat(c, `rgba(255,70,90,${0.17 + pulse * 0.1})`, () => c.roundRect(-z.r, -z.r, z.len + z.r, z.r * 2, z.r));
        line(c, '#ff5a6a', 2.4, () => c.roundRect(-z.r, -z.r, z.len + z.r, z.r * 2, z.r));
        line(c, 'rgba(255,255,255,.8)', 6, () => {
          for (let q = 0; q < 4; q++) {
            const x = ((q / 4 + this.time * 1.2) % 1) * (z.len - 30) + 20;
            c.moveTo(x - 9, -13);
            c.lineTo(x + 5, 0);
            c.lineTo(x - 9, 13);
          }
        });
        c.restore();
      }
    }
  }

  private drawShadows(sim: Sim, L: number, R: number, T: number, B: number) {
    const s = this.shadow();
    const { enemies, player: p } = sim;
    for (let i = 0; i < enemies.count; i++) {
      const e = enemies.items[i];
      if (e.x < L - 60 || e.x > R + 60 || e.y < T - 60 || e.y > B + 70) continue;
      const k = (e.r / 20) * (1 - Math.min(0.5, e.z / 260));
      this.stamp(s, e.x, e.y + e.r * 0.62, k, k);
      if (e.boss) this.push(e.y + e.r * 0.62, 2, e, null, 0);
      else this.push(e.y + e.r * 0.62, 1, e, null, 0);
    }
    this.stamp(s, p.x, p.y + 12, 0.95, 0.95);
    for (let i = 0; i < sim.shots.count; i++) {
      const q = sim.shots.items[i];
      if (q.z > 1) this.stamp(s, q.x, q.y + 4, 0.55, 0.55);
    }
  }

  // ---- Your magic, underneath everybody ---------------------------------------------------------------

  private drawUnderMagic(sim: Sim) {
    const c = this.c;
    const p = sim.player;
    for (const w of sim.weapons) {
      if (w.id === 'leaf') this.drawLeaves(sim, w);
      else if (w.id === 'bubble' && p.shield < p.shieldMax) {
        this.world();
        const a = (w.queueT / w.s.dur) * TAU;
        line(c, 'rgba(255,255,255,.35)', 3, () => c.arc(p.x, p.y, 30, 0, TAU));
        line(c, '#8be8ff', 3, () => c.arc(p.x, p.y, 30, -Math.PI / 2, -Math.PI / 2 + a));
      }
    }
    this.world();
    // puddles and the big wave lie under everybody
    for (let i = 0; i < sim.shots.count; i++) {
      const s = sim.shots.items[i];
      if (s.kind === 'puddle') this.drawPuddle(s);
      else if (s.kind === 'tide') this.drawTide(s);
    }
    this.world();
    // expanding rainbows
    for (let i = 0; i < sim.shots.count; i++) {
      const s = sim.shots.items[i];
      if (s.kind !== 'wave' || s.age < 0 || s.r < 4) continue;
      const k = s.age / s.life;
      const bw = s.evo ? 11 : 7;
      c.globalAlpha = Math.min(1, (1 - k) * 1.7) * (s.evo ? 0.62 : 0.88) * this.shotAlpha;
      for (let b = 0; b < 6; b++) {
        const r = s.r - b * bw;
        if (r <= 1) break;
        c.beginPath();
        c.arc(s.x, s.y, r, 0, TAU);
        c.lineWidth = bw + 0.8;
        c.strokeStyle = P.RAINBOW[b];
        c.stroke();
      }
      c.beginPath();
      c.arc(s.x, s.y, s.r + bw * 0.6, 0, TAU);
      c.lineWidth = 2.5;
      c.strokeStyle = '#ffffff';
      c.stroke();
    }
    c.globalAlpha = 1;
    // where falling stars will land
    for (let i = 0; i < sim.shots.count; i++) {
      const s = sim.shots.items[i];
      if (s.kind === 'star') flat(c, `rgba(255,240,140,${0.14 + (s.age / s.life) * 0.2})`, () => c.ellipse(s.x, s.y, s.area * 0.7, s.area * 0.5, 0, 0, TAU));
      else if (s.kind === 'mine') {
        const sp = this.sprites.get('mine', box(27), (q) => P.mine(q));
        const pop = Math.min(1, s.age / 0.2);
        const wob = Math.sin(this.time * 6 + s.rot) * 0.06;
        this.stamp(sp, s.x, s.y, 0.72 * pop, 0.72 * pop * (1 + wob), wob);
        this.world();
      }
    }
  }

  private drawPuddle(s: Shot) {
    const c = this.c;
    if (s.r === 0) {
      // the drop is still falling
      const up = Math.max(0, s.tick) * 420;
      const sp = this.sprites.get('drop', box(20), (q) => {
        ball(q, 0, 2, 10, 11, '#58b4ff', 1.8);
        flat(q, 'rgba(255,255,255,.85)', () => q.ellipse(-4, -2, 2.4, 4, 0.3, 0, TAU));
      });
      this.stamp(sp, s.x, s.y - up);
      return;
    }
    const sp = this.sprites.get(`puddle${s.evo}`, box(92), (q) => {
      q.scale(1.8, 1.8);
      P.puddle(q, s.evo);
    });
    const k = (s.area / 82.8) * Math.min(1, s.age * 5) * (1 + Math.sin(this.time * 5 + s.rot) * 0.025);
    c.globalAlpha = Math.min(1, (s.life - s.age) * 1.6) * 0.8;
    this.stamp(sp, s.x, s.y, k, k * 0.74);
    c.globalAlpha = 1;
  }

  private drawTide(s: Shot) {
    const c = this.c;
    const dir = Math.sign(s.vx);
    const h = s.area;
    const edge = Math.min(1, s.age * 4, (s.life - s.age) * 4);
    this.world();
    c.translate(s.x, s.y);
    c.scale(dir, 1);
    c.globalAlpha = 0.78 * edge;
    // a curved wall of water with a trail of thinner water behind it
    const g = c.createLinearGradient(-150, 0, 40, 0);
    g.addColorStop(0, 'rgba(120,205,255,0)');
    g.addColorStop(0.65, 'rgba(90,180,255,.65)');
    g.addColorStop(1, 'rgba(60,150,245,.95)');
    c.beginPath();
    c.moveTo(-150, -h);
    c.quadraticCurveTo(66, -h * 0.75, 40, 0);
    c.quadraticCurveTo(66, h * 0.75, -150, h);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.globalAlpha = edge;
    line(c, '#ffffff', 7, () => {
      c.moveTo(-60, -h * 0.94);
      c.quadraticCurveTo(62, -h * 0.66, 40, 0);
      c.quadraticCurveTo(62, h * 0.66, -60, h * 0.94);
    });
    for (let i = 0; i < 9; i++) {
      const q = i / 8 - 0.5;
      const wob = Math.sin(this.time * 9 + i * 1.9) * 5;
      flat(c, '#ffffff', () => c.arc(44 - q * q * 130 + wob, q * h * 1.7, 9 + (i % 3) * 3, 0, TAU));
    }
    c.globalAlpha = 1;
    this.world();
  }

  private drawLeaves(sim: Sim, w: Weapon) {
    const c = this.c;
    const p = sim.player;
    const R = w.s.area;
    this.world();
    c.globalAlpha = 0.2;
    flat(c, w.evolved ? '#9affd8' : '#c8ffa8', () => c.arc(p.x, p.y, R, 0, TAU));
    c.globalAlpha = 0.5;
    line(c, '#ffffff', 2.6, () => {
      for (let i = 0; i < 3; i++) {
        const a = w.ang * 1.2 + (i / 3) * TAU;
        c.moveTo(p.x + Math.cos(a) * R * 0.94, p.y + Math.sin(a) * R * 0.94);
        c.arc(p.x, p.y, R * 0.94, a, a + 1.1);
        c.moveTo(p.x + Math.cos(a + 1) * R * 0.66, p.y + Math.sin(a + 1) * R * 0.66);
        c.arc(p.x, p.y, R * 0.66, a + 1, a + 1.9);
      }
    });
    c.globalAlpha = 1;
    const cols = w.evolved ? ['#5ff0c0', '#b8f060', '#ffe04a'] : ['#5fce5a', '#9fdc4a', '#ffb03c'];
    const n = Math.min(20, w.s.count);
    for (let i = 0; i < n; i++) {
      const a = w.ang + (i / n) * TAU;
      const r = R * (0.58 + 0.36 * ((i * 0.618) % 1));
      const s = this.sprites.get(`leaf${i % 3}${w.evolved}`, box(23), (q) => P.leaf(q, cols[i % 3]));
      this.stamp(s, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0.62, 0.62, a + 1.9);
    }
  }

  // ---- Stars, treats, chests ----------------------------------------------------------------------------

  private drawLoot(sim: Sim, L: number, R: number, T: number, B: number) {
    const { gems, pickups } = sim;
    for (let i = 0; i < gems.count; i++) {
      const g = gems.items[i];
      if (g.x < L || g.x > R || g.y < T || g.y > B) continue;
      const s = this.sprites.get(`gem${g.tier}`, box(26), (c) => {
        const r = c.createRadialGradient(0, 0, 2, 0, 0, 26);
        r.addColorStop(0, alpha(GEM_COLORS[g.tier], 0.65));
        r.addColorStop(1, alpha(GEM_COLORS[g.tier], 0));
        c.fillStyle = r;
        c.fillRect(-26, -26, 52, 52);
        puffyStar(c, 0, 0, 14, GEM_COLORS[g.tier]);
        flat(c, 'rgba(255,255,255,.85)', () => c.ellipse(-4, -5, 3.4, 2.2, -0.5, 0, TAU));
      });
      const size = [0.5, 0.6, 0.72, 0.92][g.tier];
      const bob = g.pull ? 0 : Math.sin(this.time * 4 + g.x) * 2;
      this.stamp(s, g.x, g.y + bob, size, size, Math.sin(this.time * 2.5 + g.y) * 0.25);
    }
    for (let i = 0; i < pickups.count; i++) {
      const k = pickups.items[i];
      if (k.x < L - 40 || k.x > R + 40 || k.y < T - 40 || k.y > B + 40) continue;
      const hop = k.age < 0.4 ? Math.sin((k.age / 0.4) * Math.PI) * 26 : Math.abs(Math.sin(this.time * 3 + k.x)) * 5;
      if (k.kind !== 'coin') {
        this.stamp(this.glow(k.kind === 'chest' ? '#ffe04a' : '#ffffff'), k.x, k.y - 6, 1.5 + Math.sin(this.time * 5) * 0.12);
        this.stamp(this.shadow(), k.x, k.y + 12, 0.8, 0.8);
      }
      const sc = k.kind === 'coin' ? 0.48 : k.kind === 'chest' ? (k.tier ? 1.5 : 1.15) : 0.85;
      this.stamp(this.lootSprite(k), k.x, k.y - hop, sc, sc, k.kind === 'chest' ? Math.sin(this.time * 9) * 0.05 : 0);
    }
  }

  private lootSprite(k: Pickup): Sprite {
    const key = k.kind === 'chest' ? `chest${k.tier}` : k.kind;
    return this.sprites.get(`loot:${key}`, box(30), (c) => {
      if (k.kind === 'chest') P.chest(c, 0, k.tier > 0);
      else P[k.kind](c);
    });
  }

  // ---- Everyone who stands on the ground, back to front ---------------------------------------------------

  private drawStanding(sim: Sim, look: Look, L: number, R: number, T: number, B: number) {
    const p = sim.player;
    // the hero is always drawn on top: a child must never lose track of who they are
    this.push(1e9, 3, null, null, 0);
    this.list.sort((a, b) => a.y - b.y);
    const c = this.c;
    for (const it of this.list) {
      if (it.kind === 0) {
        const d = it.decor!;
        // see-through when the hero is behind it
        const hide = d.y > p.y + 8 && d.y - p.y < d.def.box.t && Math.abs(d.x - p.x) < d.def.box.r;
        c.globalAlpha = hide ? 0.4 : 1;
        this.stamp(this.decorSprite(d), d.x, d.y, d.flip ? -1 : 1, 1);
        c.globalAlpha = 1;
      } else if (it.kind === 1) this.drawEnemy(sim, it.enemy!, L, R, T, B);
      else if (it.kind === 2) this.drawBossBody(sim, it.enemy!);
      else this.drawHero(sim, look);
    }
  }

  private drawEnemy(sim: Sim, e: Enemy, _L: number, _R: number, _T: number, _B: number) {
    const ai = e.def.ai;
    const rate = ai === 'chase' ? 1.1 + e.speed / 90 : ai === 'charge' && e.state === 2 ? 2.4 : ai === 'circle' ? 1.7 : 1.2;
    const still = sim.freeze > 0 || e.stun > 0;
    const f = Math.floor((((e.t * rate + e.phase) % 1) + 1) % 1 * FRAMES) % FRAMES;
    const k = e.def.r / 20;
    const gy = e.y + e.r * 0.62;
    let sx = k;
    let sy = k;
    if (ai === 'hop') {
      const up = e.z > 0.5 ? 1 + Math.min(0.16, e.z / 60) : 1 - 0.13 * Math.abs(Math.sin(e.t * 8));
      sy *= up;
      sx *= 2 - up;
    }
    if (ai === 'charge' && e.state === 1) sx *= 1 + Math.sin(this.time * 40) * 0.08;
    if (ai === 'shoot' && e.state === 1) sy *= 1 - 0.14 * Math.sin((0.55 - e.st) * 5.5);
    if (e.flash > 0) {
      const q = e.flash / 0.11;
      sx *= 1 + q * 0.16;
      sy *= 1 - q * 0.14;
    }
    const face = e.def.ai === 'charge' && e.state === 2 ? Math.sign(Math.cos(e.ang)) || 1 : Math.abs(e.vx) > 4 ? Math.sign(e.vx) : sim.player.x >= e.x ? 1 : -1;
    const dancing = e.dance > 0;
    const rot = dancing ? Math.sin(this.time * 13 + e.phase * 6) * 0.3 : Math.max(-0.14, Math.min(0.14, e.kx * 0.0006));
    const hop = dancing ? Math.abs(Math.sin(this.time * 13 + e.phase * 6)) * 9 : 0;
    if (e.slowT > 0) this.stamp(this.glow('#8fdcff'), e.x, gy - 2, e.r / 17, e.r / 30);
    if (e.elite) this.stamp(this.glow('#ffd23f'), e.x, e.y - e.r * 0.4, (e.r / 16) * (1 + Math.sin(this.time * 5) * 0.08));
    this.stamp(this.enemySprite(e.def.id, f, e.elite, e.flash > 0.04), e.x, gy - e.z - hop, sx * face, sy, rot);
    if (dancing) this.stamp(this.bitSprite('note', P.RAINBOW[(e.phase * 6) | 0]), e.x + 12, gy - e.r * 2.3 - hop, 0.7, 0.7, Math.sin(this.time * 6) * 0.3);
    if (e.elite) {
      const cr = this.sprites.get('crown', { l: 18, r: 18, t: 26, b: 6 }, (c) => crown(c, 0, 0, 30));
      this.stamp(cr, e.x, gy - e.z - e.r * 2.15, 0.9, 0.9, Math.sin(this.time * 4) * 0.08);
      this.world();
      const w = e.r * 1.7;
      const c = this.c;
      flat(c, 'rgba(50,20,70,.65)', () => c.roundRect(e.x - w / 2 - 2, gy + 6, w + 4, 8, 4));
      flat(c, '#ffc93c', () => c.roundRect(e.x - w / 2, gy + 8, Math.max(2, (w * e.hp) / e.maxHp), 4, 2));
    }
    if (e.bubbled > 0) {
      const s = this.sprites.get('bubble', box(20), (c) => P.bubble(c));
      this.stamp(s, e.x, gy - e.r * 0.9 - Math.sin(this.time * 5) * 2, (e.r / 18) * 1.5);
    } else if (still && sim.freeze > 0) {
      const s = this.sprites.get('ice', box(22), (c) => {
        flat(c, 'rgba(170,230,255,.5)', () => c.roundRect(-18, -18, 36, 36, 9));
        line(c, 'rgba(255,255,255,.9)', 2, () => c.roundRect(-18, -18, 36, 36, 9));
        flat(c, 'rgba(255,255,255,.7)', () => c.roundRect(-13, -14, 5, 12, 2.5));
      });
      this.stamp(s, e.x, gy - e.r * 0.85, e.r / 15);
    }
  }

  private drawBossBody(sim: Sim, e: Enemy) {
    const c = this.c;
    const b = e.boss!;
    const k = e.r / 20;
    const wind = e.state === 1 ? Math.min(1, 1 - e.st / 1.1) : 0;
    const face = sim.player.x >= e.x ? 1 : -1;
    const air = e.z / 170;
    const sq = e.state === 1 ? 1 - wind * 0.14 + Math.sin(this.time * 34) * 0.02 * wind : 1 + Math.sin(this.time * 4) * 0.025 + air * 0.14;
    this.stamp(this.glow(b.color), e.x, e.y - e.r * 0.2, e.r / 13);
    this.world();
    c.translate(e.x, e.y + e.r * 0.62 - e.z);
    c.scale(k * face * (2 - sq), k * sq);
    const rolling = e.move === 'roll' && e.state === 2;
    if (e.flash > 0.05 && Math.sin(this.time * 70) > 0) c.globalAlpha = 0.75;
    drawBoss(c, b.id, { t: this.time, wind, busy: e.state === 2, roll: rolling ? this.time * 9 : 0, angry: e.hp < e.maxHp * 0.4 });
    c.globalAlpha = 1;
  }

  private drawHero(sim: Sim, look: Look) {
    const p = sim.player;
    const c = this.c;
    // a soft spotlight so you can always find yourself
    this.stamp(this.glow('#fff8c8'), p.x, p.y + 8, 1.15, 0.6);
    this.world();
    line(c, 'rgba(255,255,255,.85)', 2.4, () => c.ellipse(p.x, p.y + 13, 21, 8, 0, 0, TAU));
    if (p.boost > 0) line(c, 'rgba(255,255,255,.7)', 3, () => {
      for (const d of [-14, 0, 14]) {
        c.moveTo(p.x - p.vx * 0.07, p.y - 10 + d);
        c.lineTo(p.x - p.vx * 0.2, p.y - 10 + d - p.vy * 0.1);
      }
    });
    if (p.invuln > 0 && p.hurtT <= 0 && Math.sin(this.time * 26) > 0.45) c.globalAlpha = 0.55;
    c.translate(p.x, p.y + 13);
    c.scale(p.face * 1.02 * this.heroSize, 1.02 * this.heroSize);
    const pose: Pose = {
      t: this.time,
      run: sim.state === 'play' ? Math.min(1, Math.hypot(p.vx, p.vy) / 110) : 0,
      cast: Math.max(0, p.castT / 0.2),
      hurt: Math.max(0, p.hurtT / 0.35),
      win: sim.state === 'winning' || sim.result === 'victory',
      sleepy: sim.result === 'defeat',
      hat: look.hat,
      outfit: look.outfit,
    };
    drawCritter(c, sim.cfg.critter, pose);
    c.globalAlpha = 1;
  }

  // ---- Things flying about --------------------------------------------------------------------------------

  private drawShots(sim: Sim, L: number, R: number, T: number, B: number) {
    const c = this.c;
    const { shots } = sim;
    this.world();
    // trails in a few big batches
    if (this.quality > 0) {
      c.lineCap = 'round';
      for (const kind of ['acorn', 'berry', 'bolt', 'zap'] as const) {
        c.beginPath();
        let any = false;
        for (let i = 0; i < shots.count; i++) {
          const s = shots.items[i];
          if (s.kind !== kind) continue;
          any = true;
          c.moveTo(s.x, s.y);
          c.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06);
        }
        if (!any) continue;
        c.lineWidth = kind === 'bolt' || kind === 'zap' ? 5 : 8;
        c.strokeStyle = kind === 'acorn' ? 'rgba(255,220,140,.45)' : kind === 'berry' ? 'rgba(255,150,190,.5)' : kind === 'zap' ? 'rgba(240,255,120,.8)' : 'rgba(225,180,255,.75)';
        c.stroke();
      }
    }
    for (let i = 0; i < shots.count; i++) {
      const s = shots.items[i];
      if (s.kind === 'puddle' || s.kind === 'tide' || s.x < L - 60 || s.x > R + 60 || s.y < T - 60 || s.y > B + 60) continue;
      this.drawShot(s);
    }
  }

  private drawShot(s: Shot) {
    const c = this.c;
    switch (s.kind) {
      case 'acorn': {
        const sp = this.sprites.get(s.evo ? 'acornG' : 'acorn', box(24), (q) => P.acorn(q, s.evo));
        const k = (s.r / 20) * 1.35;
        this.stamp(sp, s.x, s.y, k, k, s.rot);
        break;
      }
      case 'berry': {
        const sp = this.sprites.get(`berry${s.tint}`, box(23), (q) => P.berry(q, P.BERRIES[s.tint]));
        const k = (s.r / 17) * 1.15;
        this.stamp(sp, s.x, s.y, k, k, s.rot);
        break;
      }
      case 'bolt':
      case 'zap': {
        const col = s.kind === 'zap' ? '#e6ff6a' : s.evo ? '#ffd0f4' : '#d8b4ff';
        this.stamp(this.glow(col), s.x, s.y, 0.55);
        const sp = this.sprites.get(`spark${s.kind}${s.evo}`, box(10), (q) => flat(q, '#ffffff', () => starPath(q, 0, 0, 9, 0.4, 4)));
        this.stamp(sp, s.x, s.y, 1, 1, s.rot + s.age * 12);
        break;
      }
      case 'bubble': {
        const sp = this.sprites.get('bubble', box(20), (q) => P.bubble(q));
        const w = 1 + Math.sin(s.age * 9 + s.rot) * 0.07;
        const end = Math.min(1, (s.life - s.age) * 6 + 0.2);
        this.stamp(sp, s.x, s.y - 6, (s.r / 17) * w * end, (s.r / 17) * (2 - w) * end);
        break;
      }
      case 'mushroom':
      case 'mini': {
        const cols = ['#ff6a50', '#ff8a3c', '#b45af0', '#4ab4ff', '#f0527a', '#58c05a'];
        const sp = this.sprites.get(`mush${s.tint}`, box(24), (q) => P.mushroom(q, cols[s.tint]));
        const k = s.kind === 'mini' ? 0.6 : s.evo ? 1.7 : 1;
        const st = 1 + Math.min(0.25, Math.abs(s.vz) / 2600);
        this.stamp(sp, s.x, s.y - s.z - 12 * k, k * (2 - st), k * st, s.vx * 0.0011);
        break;
      }
      case 'snowball': {
        // drawn big, so a giant one is still crisp
        const sp = this.sprites.get('snowball', box(54), (q) => {
          q.scale(2.6, 2.6);
          P.snowball(q);
        });
        this.stamp(sp, s.x, s.y - s.r * 0.35, s.r / 46.8, s.r / 46.8, s.rot);
        break;
      }
      case 'banana': {
        const sp = this.sprites.get(`banana${s.evo}`, box(46), (q) => {
          q.scale(1.8, 1.8);
          P.banana(q, s.evo);
        });
        const k = ((s.r / 19) * 1.25) / 1.8;
        this.stamp(sp, s.x, s.y, k, k, s.rot);
        break;
      }
      case 'flower': {
        const grow = Math.min(1, s.age * 4) * Math.min(1, (s.life - s.age) * 4);
        const k = (s.evo ? 0.95 : 0.8) * grow;
        const shot = s.rate - s.tick < 0.14 ? 1.14 : 1;
        const stem = this.sprites.get('stem', { l: 24, r: 24, t: 32, b: 5 }, (q) => P.sunflowerStem(q));
        const head = this.sprites.get(`sun${s.evo}`, box(27), (q) => P.sunflowerHead(q, s.evo, 'mischief'));
        this.stamp(this.shadow(), s.x, s.y, k * 0.8, k * 0.8);
        this.stamp(stem, s.x, s.y, k, k);
        this.stamp(head, s.x + Math.cos(s.rot) * 2, s.y - 29 * k, k * 0.82 * shot, k * 0.82 * (2 - shot), Math.sin(this.time * 3 + s.x) * 0.12);
        break;
      }
      case 'seed': {
        const sp = this.sprites.get(`seed${s.evo}`, box(17), (q) => P.seed(q, s.evo));
        this.stamp(sp, s.x, s.y, 0.85, 0.85, Math.atan2(s.vy, s.vx));
        break;
      }
      case 'bomblet': {
        const sp = this.sprites.get('acorn', box(24), (q) => P.acorn(q, false));
        this.stamp(sp, s.x, s.y - s.z, 0.5, 0.5, s.rot);
        break;
      }
      case 'star': {
        const k = s.age / s.life;
        const up = (1 - k) * 330;
        const x = s.x + up * 0.35;
        const y = s.y - up;
        const size = (s.area / 60) * (s.evo ? 1.15 : 1);
        this.world();
        c.globalAlpha = 0.55 * this.shotAlpha;
        const col = s.evo ? P.RAINBOW[s.tint] : '#fff0a0';
        flat(c, col, () => {
          c.moveTo(x - 11 * size, y + 2);
          c.lineTo(x + 36 * size, y - 96 * size);
          c.lineTo(x + 11 * size, y + 4);
        });
        c.globalAlpha = this.shotAlpha;
        const sp = this.sprites.get(s.evo ? `starE${s.tint % 3}` : 'star', box(24), (q) => P.star(q, s.evo ? ['#ffe04a', '#ffb0ec', '#a0e8ff'][s.tint % 3] : '#ffd84a', s.evo));
        this.stamp(sp, x, y, size, size, s.rot);
        break;
      }
      default:
        break;
    }
  }

  private drawOverMagic(sim: Sim) {
    const p = sim.player;
    const c = this.c;
    for (const w of sim.weapons) {
      if (w.id === 'leaf' && w.evolved) {
        const f = Math.floor(this.time * 14) % 6;
        const s = this.sprites.get(`cyc${f}`, { l: 52, r: 52, t: 112, b: 14 }, (q) => drawCyclone(q, f / 6));
        for (let i = 0; i < 3; i++) {
          const q = cyclone(sim, w, i, PT);
          const k = (w.s.area * 0.56) / 62;
          c.globalAlpha = 0.86;
          this.stamp(s, q.x, q.y + 20, k, k, Math.sin(this.time * 5 + i) * 0.06);
          c.globalAlpha = 1;
        }
      } else if (w.id === 'fairy') {
        const f = Math.floor(this.time * 18) % 4;
        const s = this.sprites.get(`fairy${f}${w.evolved}`, box(27), (q) => P.fairy(q, f / 4, w.evolved));
        for (let i = 0; i < Math.min(w.s.count, w.friends.length); i++) {
          const q = w.friends[i];
          this.stamp(this.glow(w.evolved ? '#ffb0ec' : '#c8b0ff'), q.x, q.y, 0.8);
          this.stamp(s, q.x, q.y, (Math.cos(q.ang) < 0 ? -1 : 1) * 0.72, 0.72);
        }
      } else if (w.id === 'thunder') {
        for (let i = 0; i < Math.min(w.s.count, w.friends.length); i++) {
          const q = w.friends[i];
          const zap = q.ang > 0;
          const col = w.evolved ? ['#dccfff', '#ffc8ec', '#c8f0ff'][i % 3] : '#dfe6ff';
          const s = this.sprites.get(`cloud${col}${zap}`, box(28), (k) => P.cloud(k, col, zap ? 'ooh' : w.evolved ? 'happy' : 'mischief'));
          if (zap) this.stamp(this.glow('#ffe86a'), q.x, q.y, 1.5);
          this.stamp(s, q.x, q.y + Math.sin(this.time * 3 + i) * 3, zap ? 1.04 : 0.9, zap ? 0.82 : 0.9);
        }
      } else if (w.id === 'drum') {
        const hit = Math.min(1, this.beat / 0.2);
        const s = this.sprites.get(`drum${w.evolved}`, box(26), (q) => P.drum(q, w.evolved ? '#c05af0' : '#ff6a4a'));
        this.stamp(s, p.x - p.face * 44 * this.heroSize, p.y - 2 + Math.sin(this.time * 4) * 2, 0.8 * (1 + hit * 0.2), 0.8 * (1 - hit * 0.22));
      } else if (w.id === 'firefly' && w.queueT > 0.05) {
        const f = Math.floor(this.time * 20) % 4;
        const s = this.sprites.get(`fly${f}`, box(24), (q) => P.firefly(q, f / 4));
        for (let i = 0; i < w.s.count; i++) {
          const q = fireflyAt(sim, w, i, PT);
          this.stamp(this.glow('#e8ff6a'), q.x, q.y, 0.95 * w.queueT);
          this.stamp(s, q.x, q.y, 0.66 * w.queueT, 0.66 * w.queueT, 0);
        }
      } else if (w.id === 'bubble' && p.shield > 0) {
        const s = this.sprites.get('bigBubble', box(72), (q) => {
          q.scale(3.6, 3.6);
          P.bubble(q);
        });
        for (let i = 0; i < p.shield; i++) {
          const r = (w.s.area * (w.evolved ? 0.8 : 0.72) * (1 - i * 0.13)) / 65;
          const wob = 1 + Math.sin(this.time * 4 + i) * 0.025;
          c.globalAlpha = 0.62;
          this.stamp(s, p.x, p.y - 12, r * wob, r * (2 - wob));
          c.globalAlpha = 1;
        }
      }
    }
  }

  private drawFoeShots(sim: Sim) {
    // lobbed things in the air
    for (let i = 0; i < sim.zones.count; i++) {
      const z = sim.zones.items[i];
      if (z.kind !== 'slam' || !z.lob) continue;
      const k = z.age / z.life;
      const x = z.fromX + (z.x - z.fromX) * k;
      const y = z.fromY + (z.y - z.fromY) * k - Math.sin(k * Math.PI) * 150;
      this.stamp(this.magicBall(z.color), x, y, 1.4, 1.4, this.time * 4);
    }
    for (let i = 0; i < sim.foeShots.count; i++) {
      const s = sim.foeShots.items[i];
      const k = (s.r / 12) * 1.25 * (1 + Math.sin(this.time * 10 + i) * 0.07);
      this.stamp(this.magicBall(s.color), s.x, s.y, k, k, this.time * 3);
    }
  }

  private magicBall(col: string): Sprite {
    return this.sprites.get(`ball:${col}`, box(17), (c) => {
      flat(c, 'rgba(255,255,255,.95)', () => c.arc(0, 0, 14, 0, TAU));
      flat(c, '#ff3f6a', () => c.arc(0, 0, 12, 0, TAU));
      ball(c, 0, 0, 9, 9, shade(col, 0.1), 0);
      flat(c, '#ffffff', () => starPath(c, 0, 0, 5.5, 0.45, 4));
    });
  }

  private drawFx(fx: Fx) {
    const c = this.c;
    this.world();
    for (let i = 0; i < fx.rings.count; i++) {
      const r = fx.rings.items[i];
      const k = r.age / r.life;
      const e = 1 - (1 - k) * (1 - k);
      const soft = r.big ? 1 : 1 - fx.busy * 0.5;
      c.globalAlpha = (1 - k) * (r.big ? 0.42 : 0.34) * soft;
      flat(c, r.color, () => c.arc(r.x, r.y, r.r * e, 0, TAU));
      c.globalAlpha = (1 - k) * 0.95 * soft;
      line(c, '#ffffff', (1 - k) * (r.big ? 9 : 6) + 1, () => c.arc(r.x, r.y, r.r * e, 0, TAU));
    }
    c.globalAlpha = 1;
    for (let i = 0; i < fx.arcs.count; i++) {
      const a = fx.arcs.items[i];
      const dx = a.x2 - a.x;
      const dy = a.y2 - a.y;
      const d = Math.hypot(dx, dy) || 1;
      c.globalAlpha = 1 - a.age / 0.2;
      const path = () => {
        c.moveTo(a.x, a.y);
        for (let j = 1; j < 5; j++) {
          const off = Math.sin(j * 37 + a.x * 3 + Math.floor(a.age * 30) * 5) * Math.min(14, d * 0.12);
          c.lineTo(a.x + (dx * j) / 5 - (dy / d) * off, a.y + (dy * j) / 5 + (dx / d) * off);
        }
        c.lineTo(a.x2, a.y2);
      };
      line(c, a.color, 8, path);
      line(c, '#ffffff', 3.4, path);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < fx.bits.count; i++) {
      const b = fx.bits.items[i];
      const k = b.age / b.life;
      const fade = Math.min(1, (1 - k) * 2.2);
      const s = b.size * (b.kind === 'puff' ? 0.6 + k : 1 - k * 0.5);
      c.globalAlpha = fade;
      this.stamp(this.bitSprite(b.kind, b.color), b.x, b.y, s / 10, s / 10, b.rot);
    }
    c.globalAlpha = 1;
  }

  private bitSprite(kind: string, col: string): Sprite {
    return this.sprites.get(`bit:${kind}:${col}`, box(13), (c) => {
      if (kind === 'star') puffyStar(c, 0, 0, 10, col);
      else if (kind === 'confetti') flat(c, col, () => c.roundRect(-6, -3.4, 12, 6.8, 2));
      else if (kind === 'leaf') {
        c.scale(0.55, 0.55);
        P.leaf(c, col);
      } else if (kind === 'heart') {
        c.scale(0.55, 0.55);
        P.heart(c, col);
      } else if (kind === 'note') {
        c.scale(0.62, 0.62);
        P.note(c, col);
      } else if (kind === 'puff') flat(c, alpha(col, 0.6), () => c.arc(0, 0, 11, 0, TAU));
      else {
        flat(c, col, () => c.arc(0, 0, 9, 0, TAU));
        flat(c, 'rgba(255,255,255,.7)', () => c.arc(-3, -3, 3, 0, TAU));
      }
    });
  }

  private drawPlayerBar(sim: Sim) {
    const p = sim.player;
    const k = Math.max(0, p.hp / sim.stats.maxHp);
    if (sim.state === 'winning') return;
    const c = this.c;
    this.world();
    const w = 46;
    const y = p.y + 24;
    flat(c, 'rgba(255,255,255,.95)', () => c.roundRect(p.x - w / 2 - 2.6, y - 2.6, w + 5.2, 11.2, 5.6));
    flat(c, '#4a2a5a', () => c.roundRect(p.x - w / 2 - 0.6, y - 0.6, w + 1.2, 7.2, 3.6));
    if (k > 0) flat(c, k > 0.5 ? '#4fdc6a' : k > 0.25 ? '#ffb83c' : Math.sin(this.time * 12) > 0 ? '#ff5a6a' : '#ff9aa4', () => c.roundRect(p.x - w / 2, y, Math.max(5, w * k), 6, 3));
  }

  private drawNumbers(fx: Fx) {
    for (let i = 0; i < fx.nums.count; i++) {
      const n = fx.nums.items[i];
      const k = n.age / 0.62;
      const size = (n.crit ? 1.25 : 0.82) * (k < 0.18 ? 0.5 + (k / 0.18) * 0.65 : 1.15 - k * 0.2);
      const text = String(n.v);
      this.c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      const step = 11 * size;
      const x0 = n.x - ((text.length - 1) * step) / 2;
      const y = n.y - 10 - k * 26;
      for (let j = 0; j < text.length; j++) this.stamp(this.digit(text[j], n.crit), x0 + j * step, y, size);
    }
    this.c.globalAlpha = 1;
    this.world();
    for (const s of fx.says) {
      const k = s.age / s.life;
      const pop = k < 0.12 ? k / 0.12 : 1;
      this.c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      this.text(s.text, s.x, s.y - k * 34, 19 * pop, s.color);
    }
    this.c.globalAlpha = 1;
  }

  private digit(d: string, crit: boolean): Sprite {
    return this.sprites.get(`n:${d}:${crit}`, box(13), (c) => this.text(d, 0, 0, 19, crit ? '#ffdc3c' : '#ffffff', c));
  }

  private text(t: string, x: number, y: number, size: number, col: string, c: Ctx = this.c) {
    c.font = `700 ${size}px "Fredoka Variable", Fredoka, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.26;
    c.strokeStyle = '#4a2458';
    c.strokeText(t, x, y);
    c.fillStyle = col;
    c.fillText(t, x, y);
  }

  // ---- Weather, light and arrows ---------------------------------------------------------------------------

  private drawSky(sim: Sim, fx: Fx, L: number, R: number, T: number, B: number, calm: boolean) {
    const c = this.c;
    const W = R - L;
    const H = B - T;
    if (this.quality > 0 && !calm) {
      const n = this.quality > 1 ? 14 : 7;
      const world = sim.world.id;
      for (let i = 0; i < n; i++) {
        const sp = 14 + (i % 5) * 9;
        const t = this.time;
        const drift = world === 'bay' ? -1 : 1;
        const wx = (i * 197.3 + t * sp * (world === 'starfall' ? 2.4 : 0.8)) % (W + 80);
        const wy = (i * 131.7 + drift * t * sp) % (H + 60);
        const x = L - 40 + ((wx - this.camX * 0.25) % (W + 80) + W + 80) % (W + 80);
        const y = T - 30 + ((wy - this.camY * 0.25) % (H + 60) + H + 60) % (H + 60);
        c.globalAlpha = 0.6;
        if (world === 'woods') this.stamp(this.bitSprite('leaf', i % 2 ? '#9fdc4a' : '#ffc04a'), x, y, 0.7, 0.7, t * 1.5 + i);
        else if (world === 'sugar') this.stamp(this.bitSprite('confetti', P.RAINBOW[i % 6]), x, y, 0.55, 0.55, t * 2 + i);
        else if (world === 'bay') this.stamp(this.sprites.get('bubble', box(20), (q) => P.bubble(q)), x, y, 0.25 + (i % 4) * 0.1);
        else this.stamp(this.bitSprite('star', '#fff0a0'), x, y, 0.28 + (i % 3) * 0.12, 0.28 + (i % 3) * 0.12, t);
      }
      c.globalAlpha = 1;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (sim.freeze > 0) {
      c.fillStyle = `rgba(150,215,255,${Math.min(0.2, sim.freeze * 0.1)})`;
      c.fillRect(0, 0, cw, ch);
    }
    const low = sim.player.hp / sim.stats.maxHp;
    if (low < 0.3 && sim.state === 'play') this.edgeGlow('#ff5a7a', 0.34 + Math.sin(this.time * 5) * 0.1);
    if (fx.flash > 0 && !calm) {
      c.globalAlpha = Math.min(0.5, fx.flash * 0.55);
      c.fillStyle = fx.flashColor;
      c.fillRect(0, 0, cw, ch);
      c.globalAlpha = 1;
    }
  }

  private edgeGlow(col: string, a: number) {
    const s = this.sprites.get(`edge:${col}`, box(60), (q) => {
      const g = q.createRadialGradient(0, 0, 34, 0, 0, 80);
      g.addColorStop(0, alpha(col, 0));
      g.addColorStop(1, col);
      q.fillStyle = g;
      q.fillRect(-60, -60, 120, 120);
    });
    this.c.globalAlpha = Math.max(0, a);
    this.c.drawImage(s.img, 0, 0, this.canvas.width, this.canvas.height);
    this.c.globalAlpha = 1;
  }

  /** Arrows on the edge of the screen towards chests, treats, bosses and golden critters. */
  private drawArrows(sim: Sim) {
    const point = (x: number, y: number, col: string, icon: Sprite | null, size: number) => {
      const dx = x - this.camX;
      const dy = y - this.camY;
      const hw = this.halfW - 34;
      const hh = this.halfH - 40;
      if (Math.abs(dx) < this.halfW - 8 && Math.abs(dy) < this.halfH - 8) return;
      const k = Math.min(hw / Math.abs(dx || 1), hh / Math.abs(dy || 1));
      const px = this.camX + dx * k;
      const py = this.camY + dy * k;
      const a = Math.atan2(dy, dx);
      const pulse = 1 + Math.sin(this.time * 7) * 0.1;
      const c = this.c;
      this.world();
      c.translate(px, py);
      c.rotate(a);
      shape(c, 14, 0, 14, col, () => {
        c.moveTo(27 * pulse, 0);
        c.lineTo(12, -11);
        c.lineTo(12, 11);
        c.closePath();
      }, 2);
      this.world();
      ball(c, px, py, 17, 17, '#ffffff', 2);
      if (icon) this.stamp(icon, px, py, size);
    };
    let n = 0;
    for (let i = 0; i < sim.pickups.count && n < 5; i++) {
      const k = sim.pickups.items[i];
      if (k.kind === 'coin') continue;
      if (k.kind !== 'chest' && Math.hypot(k.x - sim.player.x, k.y - sim.player.y) > 900) continue;
      point(k.x, k.y, k.kind === 'chest' ? '#ffd23f' : '#7cdcff', this.lootSprite(k), 0.52);
      n++;
    }
    for (let i = 0; i < sim.enemies.count; i++) {
      const e = sim.enemies.items[i];
      if (e.boss) {
        const s = this.sprites.get(`face:${e.boss.id}`, { l: 30, r: 30, t: 56, b: 8 }, (c) => drawBoss(c, e.boss!.id, { t: 0, wind: 0, busy: false, roll: 0, angry: false }));
        point(e.x, e.y, '#ff5a6a', null, 0);
        if (!sim.onScreen(e.x, e.y, -8)) {
          const dx = e.x - this.camX;
          const dy = e.y - this.camY;
          const k = Math.min((this.halfW - 34) / Math.abs(dx || 1), (this.halfH - 40) / Math.abs(dy || 1));
          this.stamp(s, this.camX + dx * Math.min(1, k), this.camY + dy * Math.min(1, k) + 12, 0.48);
        }
      } else if (e.elite) {
        point(e.x, e.y, '#ffc93c', this.sprites.get('crown', { l: 18, r: 18, t: 26, b: 6 }, (c) => crown(c, 0, 0, 30)), 0.7);
      }
    }
  }
}

const PT = { x: 0, y: 0 };

function drawCyclone(c: Ctx, t: number): void {
  const col = '#6ff0cc';
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const w = 12 + k * 34;
    const y = -4 - k * 92;
    const x = Math.sin((t + k) * TAU) * (2 + k * 5);
    c.beginPath();
    c.ellipse(x, y, w, 7 + k * 5, 0, 0, TAU);
    c.fillStyle = alpha(shade(col, -0.2 + k * 0.4), 0.72);
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = alpha('#ffffff', 0.75);
    c.beginPath();
    c.ellipse(x, y, w * 0.9, 5 + k * 4, 0, t * TAU + i, t * TAU + i + 2.6);
    c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = (t + i / 4) * TAU;
    const k = 0.25 + i * 0.22;
    c.save();
    c.translate(Math.cos(a) * (16 + k * 34), -6 - k * 92 + Math.sin(a) * 8);
    c.rotate(a * 2);
    c.scale(0.42, 0.42);
    P.leaf(c, ['#5fce5a', '#b8f060', '#ffc04a', '#5fce5a'][i]);
    c.restore();
  }
}

/** Colour for an ability's booms and rings. */
export const boomColor = (src: string, evo: boolean): string => {
  const a = abilityById(src as Parameters<typeof abilityById>[0]);
  return a ? (evo ? a.evo.color : a.color) : '#ffffff';
};
