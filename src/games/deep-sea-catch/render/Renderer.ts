import { RARITY, rarityRank } from '../data/rarity';
import { OCEAN, WORLD_W, formatDepth, type DecorKind, type World, type ZoneDef } from '../data/zones';
import { BOAT_X, ROD_TIP, clamOpen, type Dive, type FishInst, type ObstacleInst, type TreasureInst } from '../engine/Dive';
import type { Loadout } from '../engine/loadout';
import { hash2, mulberry32, pick } from '../engine/rng';
import { ROD_TIP_OFFSET, drawBoat, type BoatLook } from './boat';
import { hsl, hslHex, isPale, mix, rgba, shade } from './color';
import { drawFishAt, isUpright } from './fishArt';
import type { Particles } from './particles';
import { auroraWater, book, bookshelf, citySky, coinPile, fallenColumn, frostHeart, frostStar, frozenSky, gear, gears, iceberg, icePillar, icicles, lamp, ruin, snowLedge, stall, throne, tower, urn } from './placeArt';
import { bottle, chest, clam, coralGarden, mapPiece, rock } from './props';

type Ctx = CanvasRenderingContext2D;

export interface SafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Banner {
  title: string;
  sub: string;
  color: string;
  /** Seconds since it appeared. */
  age: number;
}

export interface FrameState {
  t: number;
  dive: Dive;
  camX: number;
  camY: number;
  loadout: Loadout;
  look: BoatLook;
  cheer: number;
  wave: boolean;
  particles: Particles;
  hud: boolean;
  bestDepth: number;
  banner: Banner | null;
  toast: { text: string; age: number } | null;
  /** Seconds since the catch was landed (fish shown above the boat), or -1. */
  landedAge: number;
  landedFish: FishInst | null;
  reducedMotion: boolean;
  /** Recent bump (0..1) for a little screen nudge. */
  shake: number;
}

interface DecorItem {
  kind: DecorKind;
  side: -1 | 1;
  x: number;
  y: number;
  size: number;
  seed: number;
  color: string;
}

interface FarItem {
  side: -1 | 1 | 0;
  y: number;
  pts: [number, number][];
}

const FONT = '"Fredoka Variable", "Fredoka", "Baloo 2", system-ui, sans-serif';
const DECOR_BAND = 3;
const FAR_BAND = 7;
const FAR_PAR = 0.45;
/** Fish are drawn a bit bigger than their swim size so they read well on small phones. */
export const ART = 1.3;

/** The changing colour round a mythical fish, in 24 steps so each glow picture is made once and reused. */
export const rainbowGlow = (t: number): string => hslHex((Math.floor(t * 6) % 24) * 15, 100, 70);

/** Water colour at world y (units). */
function waterAt(world: World, y: number): string {
  if (y <= 0) return world.zones[0].water[0];
  if (y >= world.bottomU) return world.zones[world.zones.length - 1].water[1];
  const i = world.zoneIndexAtUnits(y);
  const z = world.zones[i];
  const top = world.tops[i];
  const u = (y - top) / z.height;
  if (u < 0.82) return mix(z.water[0], z.water[1], u / 0.82);
  const next = world.zones[i + 1];
  return next ? mix(z.water[1], next.water[0], (u - 0.82) / 0.18) : z.water[1];
}

/** Smoothly varying per-depth number from the zones (e.g. darkness). */
function valueAt(world: World, y: number, get: (z: ZoneDef) => number): number {
  if (y <= 0) return get(world.zones[0]);
  const i = world.zoneIndexAtUnits(y);
  const z = world.zones[i];
  const u = (y - world.tops[i]) / z.height;
  const next = world.zones[i + 1];
  if (!next || u < 0.75) return get(z);
  return get(z) + (get(next) - get(z)) * ((u - 0.75) / 0.25);
}

export class Renderer {
  readonly ctx: Ctx;
  w = 1;
  h = 1;
  dpr = 1;
  scale = 40;
  viewW = 18;
  viewH = 10;
  safe: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 };
  /** Extra room kept clear at the bottom for the touch controls (px). */
  controlsBottom = 0;
  private readonly decor = new Map<number, DecorItem[]>();
  private readonly far = new Map<number, FarItem[]>();
  private readonly halos = new Map<string, HTMLCanvasElement>();
  private world: World = OCEAN;
  private camX = 0;
  private camY = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
  }

  resize(w: number, h: number, dpr: number) {
    this.dpr = Math.min(dpr, w * dpr > 2400 ? 2400 / w : dpr, 2.5);
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.scale = Math.max(this.w / (WORLD_W + 1.6), this.h / 12.5);
    this.viewW = this.w / this.scale;
    this.viewH = this.h / this.scale;
  }

  /** Camera x that keeps the ocean centred (or follows the hook on narrow screens). */
  cameraX(hookX: number): number {
    if (this.viewW >= WORLD_W) return (WORLD_W - this.viewW) / 2;
    return Math.max(-0.8, Math.min(WORLD_W + 0.8 - this.viewW, hookX - this.viewW / 2));
  }

  sx(x: number) {
    return (x - this.camX) * this.scale;
  }
  sy(y: number) {
    return (y - this.camY) * this.scale;
  }

  draw(f: FrameState) {
    const ctx = this.ctx;
    const s = this.scale;
    let shakeX = 0;
    let shakeY = 0;
    if (f.shake > 0 && !f.reducedMotion) {
      shakeX = Math.sin(f.t * 60) * f.shake * 4;
      shakeY = Math.cos(f.t * 53) * f.shake * 3;
    }
    this.camX = f.camX;
    this.camY = f.camY;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, shakeX * this.dpr, shakeY * this.dpr);
    const top = this.camY;
    const bottom = this.camY + this.viewH;
    const dive = f.dive;
    if (dive.world !== this.world) {
      this.world = dive.world;
      this.decor.clear();
      this.far.clear();
    }

    this.drawWater(top, bottom);
    if (top < 0) this.drawSky(f.t);
    this.drawFar(top, bottom, f.t);
    this.drawAurora(top, bottom, f.t);
    this.drawLightRays(top, bottom, f.t);
    this.drawWalls(top, bottom, f.t);
    this.drawDecor(top, bottom, f.t);
    if (bottom > this.world.bottomU - 3) this.drawFloor(f.t);

    // Obstacles (and soft ones behind fish)
    for (const o of dive.allObstacles()) if (o.y > top - 4 && o.y < bottom + 4) this.drawObstacle(o, f.t);

    for (const q of dive.allTreasures()) if (q.y > top - 3 && q.y < bottom + 3) this.drawTreasure(q, dive, f.t);

    // Fish
    const glowFish: FishInst[] = [];
    for (const fish of dive.allFish()) {
      if (fish.y < top - 3 || fish.y > bottom + 3) continue;
      this.drawOneFish(fish, f.t);
      if (fish.def.art.glow || rarityRank(fish.def.rarity) >= 2) glowFish.push(fish);
    }

    // Surface water over the top of the boat hull
    if (top < 1.5) this.drawSurface(f);

    // Line and hook
    this.drawLine(f);
    if (dive.hooked && f.landedAge < 0) this.drawHookedFish(dive.hooked, f.t);
    this.drawHook(f);

    // Particles under the darkness
    this.drawParticles(f.particles, false);
    this.drawAmbient(top, bottom, f.t);

    // Darkness with a lantern circle around the hook
    const darkness = valueAt(this.world, (top + bottom) / 2, (z) => z.darkness);
    const hx = this.sx(dive.hook.x);
    const hy = this.sy(dive.hook.y);
    if (darkness > 0.01) {
      const R = (dive.loadout.hookGlow ? 5.6 : 4.4) * s;
      const g = ctx.createRadialGradient(hx, hy, R * 0.18, hx, hy, R);
      g.addColorStop(0, 'rgba(2,4,14,0)');
      g.addColorStop(1, `rgba(2,4,14,${darkness})`);
      ctx.fillStyle = g;
      ctx.fillRect(-10, -10, this.w + 20, this.h + 20);
    }

    // Glow layer: bioluminescence and rare-fish halos shine through the dark
    ctx.globalCompositeOperation = 'lighter';
    for (const fish of glowFish) this.drawFishGlow(fish, f.t, darkness);
    if (dive.hooked && f.landedAge < 0) this.drawFishGlow(dive.hooked, f.t, darkness);
    const floorGlow = bottom > this.world.bottomU - 3 && this.world.id !== 'ocean';
    if (floorGlow) this.drawFloorGlow(f.t, darkness);
    if (darkness > 0.05 && dive.mode !== 'ready') {
      // the hook's little lantern
      this.halo(hx, hy - 0.5 * s, 1.6 * s, '#FFE6A8', 0.35 * darkness);
    }
    ctx.globalCompositeOperation = 'source-over';
    // Glowing fish are re-drawn on top so they stay visible in the dark
    if (darkness > 0.15) {
      ctx.globalAlpha = Math.min(0.9, darkness * 1.3);
      for (const fish of glowFish) if (fish.def.art.glow) this.drawOneFish(fish, f.t, true);
      if (floorGlow) this.drawFloorPiece(f.t);
      ctx.globalAlpha = 1;
    }
    this.drawParticles(f.particles, true);

    // Target highlight, sonar
    if (dive.target && dive.active) this.drawTarget(dive.target, dive.targetTooBig, f.t);
    if (dive.sonarT > 0) this.drawSonar(f);

    // Landed fish over the boat
    if (f.landedAge >= 0 && f.landedFish) this.drawLanded(f);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (f.hud) this.drawHud(f);
    if (f.banner) this.drawBanner(f.banner);
    if (f.toast) this.drawToast(f.toast);
  }

  // ------------------------------------------------------------------------------- background

  private drawWater(top: number, bottom: number) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const y = top + (i / n) * (bottom - top);
      g.addColorStop(i / n, waterAt(this.world, Math.max(0.01, y)));
    }
    ctx.fillStyle = g;
    ctx.fillRect(-10, -10, this.w + 20, this.h + 20);
  }

  private drawSky(t: number) {
    const ctx = this.ctx;
    const y0 = this.sy(0);
    if (this.world.id === 'frozen') return frozenSky(ctx, this.w, y0, this.scale * 1.6, t);
    if (this.world.id === 'city') return citySky(ctx, this.w, y0, this.scale * 1.6, t);
    const g = ctx.createLinearGradient(0, Math.min(0, y0 - this.h), 0, y0);
    g.addColorStop(0, '#5EC2FF');
    g.addColorStop(0.7, '#A8E2FF');
    g.addColorStop(1, '#E4F7FF');
    ctx.fillStyle = g;
    ctx.fillRect(-10, -10, this.w + 20, y0 + 10);
    const s = this.scale;
    // sun
    const sunX = this.sx(WORLD_W * 0.82);
    const sunY = this.sy(-6.2);
    this.halo(sunX, sunY, 3.2 * s, '#FFF3B0', 0.8);
    ctx.fillStyle = '#FFE680';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 0.9 * s, 0, Math.PI * 2);
    ctx.fill();
    // far island
    ctx.fillStyle = '#7CC7A6';
    ctx.beginPath();
    const ix = this.sx(2.2);
    ctx.ellipse(ix, y0, 2.6 * s, 0.7 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7A5A3A';
    ctx.lineWidth = 0.12 * s;
    ctx.beginPath();
    ctx.moveTo(ix + 0.3 * s, y0 - 0.6 * s);
    ctx.quadraticCurveTo(ix + 0.5 * s, y0 - 1.6 * s, ix + 0.25 * s, y0 - 2.3 * s);
    ctx.stroke();
    ctx.fillStyle = '#3CCB73';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.6 + Math.sin(t + i) * 0.05;
      ctx.beginPath();
      ctx.ellipse(ix + 0.25 * s + Math.cos(a) * 0.5 * s, y0 - 2.3 * s + Math.sin(a) * 0.3 * s, 0.6 * s, 0.14 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 6.3 + t * 0.25 * (1 + i * 0.2)) % (WORLD_W + 8)) - 4;
      const cy = -4.4 - i * 0.9 - (i % 2) * 0.6;
      const x = this.sx(cx);
      const y = this.sy(cy);
      const r = (0.5 + (i % 3) * 0.15) * s;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.arc(x + r * 1.1, y - r * 0.4, r * 1.2, 0, Math.PI * 2);
      ctx.arc(x + r * 2.3, y, r * 0.95, 0, Math.PI * 2);
      ctx.rect(x, y - r * 0.1, r * 2.3, r * 1.0);
      ctx.fill();
    }
  }

  private drawSurface(f: FrameState) {
    const ctx = this.ctx;
    const s = this.scale;
    const t = f.t;
    // Boat sits on the waves
    const bob = Math.sin(t * 1.3) * 0.08;
    const tilt = Math.sin(t * 0.9) * 0.035;
    ctx.save();
    ctx.translate(this.sx(BOAT_X), this.sy(bob - 0.05));
    ctx.rotate(tilt);
    ctx.scale(s, s);
    drawBoat(ctx, f.look, t, f.cheer, f.wave);
    ctx.restore();

    // Waves: a translucent strip in front of the hull bottom
    const y0 = this.sy(0);
    const step = 0.4;
    const wave = (x: number, k: number) => Math.sin(x * 0.9 + t * 1.6 + k) * 0.1 + Math.sin(x * 2.3 - t * 1.1) * 0.04;
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    for (let x = this.camX - 1; x <= this.camX + this.viewW + 1; x += step) ctx.lineTo(this.sx(x), y0 + wave(x, 0) * s);
    ctx.lineTo(this.w + 10, y0 + 1.6 * s);
    ctx.lineTo(-10, y0 + 1.6 * s);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y0 - 0.2 * s, 0, y0 + 1.6 * s);
    g.addColorStop(0, 'rgba(120,226,255,0.78)');
    g.addColorStop(1, 'rgba(67,211,242,0)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(2, 0.07 * s);
    ctx.beginPath();
    for (let x = this.camX - 1; x <= this.camX + this.viewW + 1; x += step) {
      const px = this.sx(x);
      const py = y0 + wave(x, 0) * s;
      if (x === this.camX - 1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // sparkles on the water
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 10; i++) {
      const x = ((i * 2.7 + t * 0.4) % (this.viewW + 2)) + this.camX - 1;
      const a = Math.max(0, Math.sin(t * 2 + i * 1.9));
      if (a < 0.3) continue;
      ctx.globalAlpha = a;
      ctx.fillRect(this.sx(x), y0 + (0.25 + (i % 3) * 0.2) * s, 0.35 * s, 0.05 * s);
    }
    ctx.globalAlpha = 1;
  }

  private drawLightRays(top: number, bottom: number, t: number) {
    const light = valueAt(this.world, Math.max(0, top + 2), (z) => z.light);
    if (light <= 0.02) return;
    const ctx = this.ctx;
    const s = this.scale;
    const y0 = Math.max(0, this.sy(Math.max(0, top)));
    const len = Math.min(this.h - y0, (30 - Math.max(0, top)) * s);
    if (len <= 0) return;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, `rgba(255,255,240,${0.16 * light})`);
    g.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.fillStyle = g;
    for (let i = 0; i < 6; i++) {
      const bx = this.sx(i * 3.4 - 1 + Math.sin(t * 0.3 + i) * 0.6);
      const w = (0.6 + (i % 3) * 0.35) * s;
      ctx.beginPath();
      ctx.moveTo(bx, y0);
      ctx.lineTo(bx + w, y0);
      ctx.lineTo(bx + w + len * 0.35, y0 + len);
      ctx.lineTo(bx + len * 0.35 - w * 0.5, y0 + len);
      ctx.closePath();
      ctx.fill();
    }
    void bottom;
  }

  private farBand(b: number): FarItem[] {
    let items = this.far.get(b);
    if (items) return items;
    const rng = mulberry32(hash2(9001, b));
    items = [];
    for (const side of [-1, 1] as const) {
      const pts: [number, number][] = [];
      const y0 = b * FAR_BAND;
      const base = side < 0 ? -2 : WORLD_W + 2;
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const depth = 1.5 + rng() * 3.2;
        pts.push([base - side * depth, y0 + (i / n) * FAR_BAND]);
      }
      items.push({ side, y: y0, pts });
    }
    if (rng() < 0.35) {
      // a distant sea-mount in the middle
      const cx = 4 + rng() * (WORLD_W - 8);
      const y0 = b * FAR_BAND + rng() * FAR_BAND;
      const w = 1 + rng() * 1.6;
      const h = 2 + rng() * 3;
      items.push({ side: 0, y: y0, pts: [[cx - w, y0 + h], [cx - w * 0.4, y0], [cx + w * 0.3, y0 + 0.4], [cx + w, y0 + h]] });
    }
    this.far.set(b, items);
    if (this.far.size > 40) {
      for (const k of this.far.keys()) {
        if (Math.abs(k - b) > 6) this.far.delete(k);
      }
    }
    return items;
  }

  private drawFar(top: number, bottom: number, t: number) {
    const ctx = this.ctx;
    const s = this.scale;
    const ftop = Math.max(0, top) * FAR_PAR;
    const fbot = ftop + (bottom - Math.max(0, top));
    const b0 = Math.floor((ftop - 1) / FAR_BAND);
    const b1 = Math.floor((fbot + 1) / FAR_BAND);
    const mid = (top + bottom) / 2;
    const zi = this.world.zoneIndexAtUnits(Math.max(0, mid));
    const color = mix(waterAt(this.world, Math.max(0, mid)), this.world.zones[zi].far, 0.55);
    ctx.fillStyle = color;
    // Far y = 0 sits on the surface; below it the layer scrolls slower (parallax).
    const toY = (fy: number) => (fy - Math.max(0, top) * FAR_PAR - Math.min(0, top)) * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, Math.max(-10, this.sy(0.3)), this.w + 20, this.h + 20);
    ctx.clip();
    if (this.world.id === 'city') {
      // the drowned skyline, one street above another
      for (let b = b0; b <= b1 + 2; b++) {
        if (b < 0) continue;
        const rng = mulberry32(hash2(515, b));
        for (let i = 0; i < 4; i++) {
          const k = 1.5 + rng() * 1.2;
          const x = (i + 0.2 + rng() * 0.6) * (WORLD_W / 4);
          const h = 3 + rng() * 3.4;
          const near = i % 2 === b % 2;
          tower(ctx, this.sx(x), toY((b + 2) * FAR_BAND), k * s, (h + FAR_BAND) * s, near ? mix(color, '#02141E', 0.22) : mix(color, waterAt(this.world, Math.max(0, mid)), 0.4), t, near ? 0.8 : 0);
        }
      }
      ctx.restore();
      return;
    }
    for (let b = b0; b <= b1; b++) {
      if (b * FAR_BAND < -1) continue;
      for (const item of this.farBand(b)) {
        ctx.beginPath();
        if (item.side === 0) {
          ctx.moveTo(this.sx(item.pts[0][0]), toY(item.pts[0][1]));
          for (const p of item.pts) ctx.lineTo(this.sx(p[0]), toY(p[1]));
          ctx.closePath();
          ctx.globalAlpha = 0.55;
          ctx.fill();
          ctx.globalAlpha = 1;
          continue;
        }
        const edge = item.side < 0 ? -20 : WORLD_W + 20;
        ctx.moveTo(this.sx(edge), toY(item.pts[0][1]) - 1);
        for (const p of item.pts) ctx.lineTo(this.sx(p[0]), toY(p[1]));
        ctx.lineTo(this.sx(edge), toY(item.pts[item.pts.length - 1][1]) + 1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    void t;
  }

  private drawWalls(top: number, bottom: number, t: number) {
    // Rocky walls hugging the sides of the ocean.
    if (bottom < 0.5) return;
    const ctx = this.ctx;
    const mid = Math.max(0, (top + bottom) / 2);
    const zi = this.world.zoneIndexAtUnits(mid);
    const col = mix(this.world.zones[zi].far, '#000000', 0.15);
    ctx.fillStyle = col;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      const edge = side < 0 ? this.sx(-30) : this.sx(WORLD_W + 30);
      const y0 = Math.max(0.6, top - 1);
      ctx.moveTo(edge, this.sy(y0));
      for (let y = y0; y <= bottom + 1; y += 0.6) {
        const n = Math.sin(y * 0.7 + side * 3) * 0.35 + Math.sin(y * 1.9 + side) * 0.2;
        const fade = Math.min(1, y / 3);
        const x = side < 0 ? -0.75 + (0.45 + n) * fade : WORLD_W + 0.75 - (0.45 + n) * fade;
        ctx.lineTo(this.sx(x), this.sy(y));
      }
      ctx.lineTo(edge, this.sy(bottom + 1));
      ctx.closePath();
      ctx.fill();
    }
    void t;
  }

  private decorBand(b: number): DecorItem[] {
    let items = this.decor.get(b);
    if (items) return items;
    items = [];
    const y0 = b * DECOR_BAND;
    if (y0 + DECOR_BAND > 1.5 && y0 < this.world.bottomU) {
      const rng = mulberry32(hash2(4242, b));
      const zone = this.world.zones[this.world.zoneIndexAtUnits(Math.max(0, y0 + DECOR_BAND / 2))];
      for (const side of [-1, 1] as const) {
        const n = 1 + (rng() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const kind = pick(rng, zone.decor);
          const y = Math.max(1.6, y0 + rng() * DECOR_BAND);
          items.push({
            kind,
            side,
            x: side < 0 ? -0.2 + rng() * 0.9 : WORLD_W + 0.2 - rng() * 0.9,
            y,
            size: 0.8 + rng() * 0.7,
            seed: Math.floor(rng() * 1e9),
            color: pick(rng, DECOR_COLORS[kind] ?? ['#ffffff']),
          });
        }
      }
    }
    this.decor.set(b, items);
    if (this.decor.size > 60) for (const k of this.decor.keys()) if (Math.abs(k - b) > 10) this.decor.delete(k);
    return items;
  }

  private drawDecor(top: number, bottom: number, t: number) {
    const b0 = Math.floor((top - 6) / DECOR_BAND);
    const b1 = Math.floor((bottom + 2) / DECOR_BAND);
    for (let b = Math.max(0, b0); b <= b1; b++) for (const d of this.decorBand(b)) this.drawDecorItem(d, t);
  }

  private drawDecorItem(d: DecorItem, t: number) {
    const ctx = this.ctx;
    const s = this.scale;
    const x = this.sx(d.x);
    const y = this.sy(d.y);
    const k = d.size * s;
    const rng = mulberry32(d.seed);
    const dir = -d.side; // grows towards the middle
    const zi = this.world.zoneIndexAtUnits(Math.max(0, d.y));
    const dim = this.world.zones[zi].darkness > 0.2 ? 0.25 : 0.1;
    const col = (c: string) => mix(c, waterAt(this.world, d.y), dim);
    // a ledge rock to grow from
    ctx.fillStyle = mix(this.world.zones[zi].far, '#000000', 0.05);
    ctx.beginPath();
    ctx.ellipse(x, y + 0.1 * k, 0.75 * k, 0.28 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    switch (d.kind) {
      case 'coral': {
        ctx.strokeStyle = col(d.color);
        const branch = (bx: number, by: number, a: number, len: number, depth: number) => {
          const ex = bx + Math.cos(a) * len;
          const ey = by + Math.sin(a) * len;
          ctx.lineWidth = Math.max(1, len * 0.32);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          if (depth > 0) {
            branch(ex, ey, a - 0.45 - rng() * 0.2, len * 0.72, depth - 1);
            branch(ex, ey, a + 0.45 + rng() * 0.2, len * 0.72, depth - 1);
          }
        };
        branch(x + dir * 0.2 * k, y, -Math.PI / 2 + dir * 0.35, 0.42 * k, 3);
        break;
      }
      case 'seaweed':
      case 'kelp': {
        const tall = d.kind === 'kelp' ? 3.2 : 1.3;
        ctx.strokeStyle = col(d.color);
        for (let i = 0; i < (d.kind === 'kelp' ? 2 : 3); i++) {
          const bx = x + dir * (0.1 + i * 0.25) * k;
          ctx.lineWidth = (d.kind === 'kelp' ? 0.16 : 0.1) * k;
          ctx.beginPath();
          ctx.moveTo(bx, y);
          const segs = 6;
          for (let j = 1; j <= segs; j++) {
            const u = j / segs;
            ctx.lineTo(bx + Math.sin(t * 1.2 + u * 3 + i) * 0.22 * k * u, y - u * tall * k);
          }
          ctx.stroke();
          if (d.kind === 'kelp') {
            ctx.fillStyle = col(shade(d.color, 0.15));
            for (let j = 1; j < segs; j++) {
              const u = j / segs;
              const lx = bx + Math.sin(t * 1.2 + u * 3 + i) * 0.22 * k * u;
              ctx.beginPath();
              ctx.ellipse(lx + (j % 2 ? 1 : -1) * 0.15 * k, y - u * tall * k, 0.2 * k, 0.07 * k, (j % 2 ? 0.5 : -0.5), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        break;
      }
      case 'icicles':
        this.prop((c) => icicles(c, t), x + dir * 0.12 * k, y, k * 0.85);
        break;
      case 'snowLedge':
        this.prop((c) => snowLedge(c, t, d.seed % 4 === 0), x + dir * 0.15 * k, y - 0.06 * k, k);
        break;
      case 'ruin':
        this.prop((c) => ruin(c, t), x + dir * 0.3 * k, y, k * 1.25);
        break;
      case 'urn':
        this.prop((c) => urn(c, t), x + dir * 0.3 * k, y, k * 1.1, dir);
        break;
      case 'icePillar':
        this.halo(x + dir * 0.3 * k, y - 1.2 * k, 1.2 * k, '#7FE0FF', 0.25);
        this.prop((c) => icePillar(c, t), x + dir * 0.3 * k, y, k * 0.95);
        break;
      case 'frostStar':
        this.halo(x + dir * 0.3 * k, y - 0.6 * k, 0.8 * k, '#BFF2FF', 0.4 + 0.15 * Math.sin(t * 2 + d.seed));
        this.prop((c) => frostStar(c, t + (d.seed % 5)), x + dir * 0.3 * k, y, k);
        break;
      case 'stall':
        this.prop((c) => stall(c, t + (d.seed % 3)), x + dir * 0.45 * k, y, k * 0.95, dir);
        break;
      case 'bookshelf':
        this.prop((c) => bookshelf(c, t, d.seed), x + dir * 0.35 * k, y, k * 0.95, dir);
        break;
      case 'books':
        for (let i = 0; i < 3; i++) {
          const bob = Math.sin(t * 1.1 + i * 2 + d.seed) * 0.12;
          this.prop((c) => book(c, t * (0.8 + i * 0.2) + i), x + dir * (0.4 + i * 0.45) * k, y - (0.6 + i * 0.55 + bob) * k, k * 0.75, 1, Math.sin(t * 0.6 + i) * 0.15);
        }
        break;
      case 'coins':
        this.halo(x + dir * 0.3 * k, y - 0.3 * k, 1 * k, '#FFD15C', 0.3);
        this.prop((c) => coinPile(c, t, d.seed), x + dir * 0.3 * k, y, k);
        break;
      case 'gears':
        this.prop((c) => gears(c, t * (d.seed % 2 ? 1 : -1)), x + dir * 0.3 * k, y, k, dir);
        break;
      case 'throne':
        this.halo(x + dir * 0.35 * k, y - 1 * k, 1.2 * k, '#FFE28A', 0.3);
        this.prop((c) => throne(c, t), x + dir * 0.35 * k, y, k * 0.85);
        break;
      case 'lamp':
        this.halo(x + dir * 0.35 * k, y - 1.15 * k, 1.1 * k, '#FFD27A', 0.45 + 0.1 * Math.sin(t * 2.3 + d.seed));
        this.prop((c) => lamp(c, t + (d.seed % 7)), x + dir * 0.35 * k, y, k);
        break;
      case 'shells': {
        ctx.fillStyle = col(d.color);
        // starfish
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const r = (i % 2 ? 0.08 : 0.2) * k;
          ctx.lineTo(x + Math.cos(a) * r, y - 0.18 * k + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = col('#FFE8D0');
        ctx.beginPath();
        ctx.arc(x + dir * 0.35 * k, y - 0.05 * k, 0.12 * k, Math.PI, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'anemone': {
        ctx.strokeStyle = col(d.color);
        ctx.lineWidth = 0.07 * k;
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.22;
          ctx.beginPath();
          ctx.moveTo(x, y - 0.1 * k);
          ctx.quadraticCurveTo(x + Math.cos(a) * 0.3 * k + Math.sin(t * 2 + i) * 0.05 * k, y - 0.4 * k, x + Math.cos(a) * 0.45 * k + Math.sin(t * 2 + i) * 0.1 * k, y - 0.1 * k + Math.sin(a) * 0.5 * k);
          ctx.stroke();
        }
        ctx.fillStyle = col(shade(d.color, -0.2));
        ctx.beginPath();
        ctx.ellipse(x, y - 0.05 * k, 0.25 * k, 0.12 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'rocks': {
        ctx.fillStyle = col(mix(this.world.zones[zi].far, '#7A8C99', 0.35));
        ctx.beginPath();
        ctx.ellipse(x + dir * 0.2 * k, y - 0.15 * k, 0.45 * k, 0.32 * k, 0, 0, Math.PI * 2);
        ctx.ellipse(x - dir * 0.2 * k, y - 0.08 * k, 0.32 * k, 0.24 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col('#5DBB4A');
        ctx.beginPath();
        ctx.ellipse(x + dir * 0.2 * k, y - 0.42 * k, 0.3 * k, 0.07 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'cave': {
        ctx.fillStyle = mix(this.world.zones[zi].far, '#000000', 0.3);
        ctx.beginPath();
        ctx.ellipse(x, y - 0.4 * k, 0.9 * k, 0.75 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix(this.world.zones[zi].far, '#000000', 0.72);
        ctx.beginPath();
        ctx.ellipse(x + dir * 0.15 * k, y - 0.3 * k, 0.5 * k, 0.4 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        // someone peeking out!
        const blink = (t + d.seed % 7) % 5 < 0.15;
        if (!blink) {
          ctx.fillStyle = '#FFF3B0';
          for (const ex of [-0.1, 0.1]) {
            ctx.beginPath();
            ctx.arc(x + dir * 0.15 * k + ex * k, y - 0.32 * k, 0.05 * k, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'glowPlant':
      case 'glowMoss': {
        const n = d.kind === 'glowPlant' ? 4 : 7;
        for (let i = 0; i < n; i++) {
          const bx = x + dir * (i * 0.15 - 0.1) * k;
          const h = d.kind === 'glowPlant' ? (0.4 + (i % 3) * 0.25) * k : 0.05 * k;
          const sway = Math.sin(t * 1.5 + i) * 0.06 * k;
          if (d.kind === 'glowPlant') {
            ctx.strokeStyle = 'rgba(40,60,80,0.9)';
            ctx.lineWidth = 0.04 * k;
            ctx.beginPath();
            ctx.moveTo(bx, y);
            ctx.lineTo(bx + sway, y - h);
            ctx.stroke();
          }
          const pulse = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.3 + d.seed);
          this.halo(bx + sway, y - h - 0.05 * k, 0.3 * k, d.color, 0.5 * pulse);
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(bx + sway, y - h - 0.05 * k, 0.06 * k, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'tubeWorms': {
        for (let i = 0; i < 4; i++) {
          const bx = x + dir * (i * 0.16 - 0.15) * k;
          const h = (0.4 + (i % 2) * 0.3) * k;
          ctx.strokeStyle = '#E8E4DA';
          ctx.lineWidth = 0.09 * k;
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.lineTo(bx, y - h);
          ctx.stroke();
          ctx.fillStyle = col('#FF4F5E');
          ctx.beginPath();
          ctx.ellipse(bx, y - h - 0.06 * k, 0.08 * k, 0.1 * k + Math.sin(t * 3 + i) * 0.02 * k, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'crystals': {
        for (let i = 0; i < 4; i++) {
          const a = -Math.PI / 2 + dir * (i - 1.5) * 0.35;
          const len = (0.5 + (i % 3) * 0.3) * k;
          const w = 0.12 * k;
          const bx = x + dir * i * 0.1 * k;
          const ex = bx + Math.cos(a) * len;
          const ey = y + Math.sin(a) * len;
          const nx = -Math.sin(a) * w;
          const ny = Math.cos(a) * w;
          const pulse = 0.5 + 0.5 * Math.sin(t * 1.5 + i + d.seed);
          this.halo((bx + ex) / 2, (y + ey) / 2, len * 0.9, d.color, 0.25 * pulse);
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.moveTo(bx + nx, y + ny);
          ctx.lineTo(ex + nx * 0.8, ey + ny * 0.8);
          ctx.lineTo(ex + Math.cos(a) * w * 1.6, ey + Math.sin(a) * w * 1.6);
          ctx.lineTo(ex - nx * 0.8, ey - ny * 0.8);
          ctx.lineTo(bx - nx, y - ny);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.lineTo(ex, ey);
          ctx.lineTo(ex + nx * 0.8, ey + ny * 0.8);
          ctx.lineTo(bx + nx, y + ny);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'vents': {
        ctx.fillStyle = '#2A2228';
        ctx.beginPath();
        ctx.moveTo(x - 0.3 * k, y);
        ctx.lineTo(x - 0.15 * k, y - 0.8 * k);
        ctx.lineTo(x + 0.15 * k, y - 0.8 * k);
        ctx.lineTo(x + 0.3 * k, y);
        ctx.closePath();
        ctx.fill();
        this.halo(x, y - 0.85 * k, 0.5 * k, '#FF8A5C', 0.35 + 0.15 * Math.sin(t * 3));
        ctx.fillStyle = 'rgba(200,190,200,0.35)';
        for (let i = 0; i < 4; i++) {
          const u = ((t * 0.5 + i * 0.25) % 1);
          ctx.beginPath();
          ctx.arc(x + Math.sin(u * 8 + i) * 0.1 * k, y - (0.9 + u * 1.6) * k, (0.12 + u * 0.2) * k, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }
  }

  /** Frozen Bay: northern lights glow in the water of Aurora Waters, and faintly below. */
  private drawAurora(top: number, bottom: number, t: number) {
    if (this.world.id !== 'frozen') return;
    const w = this.world;
    const strength = (u: number) => {
      const id = w.zones[w.zoneIndexAtUnits(Math.max(0, u))].id;
      return id === 'aurora' ? 1 : id === 'midnightice' ? 0.35 : 0;
    };
    const a = (strength(top) + strength((top + bottom) / 2) * 2 + strength(bottom)) / 4;
    if (a > 0.01) auroraWater(this.ctx, this.w, this.h, t, a);
  }

  private drawFloor(t: number) {
    const ctx = this.ctx;
    const y = this.sy(this.world.bottomU);
    const place = this.world.id;
    ctx.fillStyle = place === 'frozen' ? '#A9D4EE' : place === 'city' ? '#8F8A63' : '#0B0912';
    ctx.beginPath();
    ctx.moveTo(-10, this.h + 10);
    for (let x = this.camX - 1; x <= this.camX + this.viewW + 1; x += 0.5) {
      ctx.lineTo(this.sx(x), y + Math.sin(x * 1.3) * 0.25 * this.scale + Math.sin(x * 0.4) * 0.4 * this.scale);
    }
    ctx.lineTo(this.w + 10, this.h + 10);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = 1 + i * 2;
      const py = y + Math.sin(x * 1.3) * 0.25 * this.scale + Math.sin(x * 0.4) * 0.4 * this.scale;
      const c = (place === 'frozen' ? ['#FFFFFF', '#BFF2FF'] : place === 'city' ? ['#FFE28A', '#FFC25C'] : ['#FF8A5C', '#5CFFE1', '#E07BFF', '#FFD15C'])[i % (place === 'ocean' ? 4 : 2)];
      this.halo(this.sx(x), py - 0.2 * this.scale, 0.8 * this.scale, c, 0.35 + 0.2 * Math.sin(t * 2 + i));
    }
    this.drawFloorPiece(t);
  }

  /** The big centrepiece on the floor of Frozen Bay (the Frost Heart) and the Sunken City (the Clockwork Core). */
  private drawFloorPiece(t: number) {
    const s = this.scale;
    const y = this.sy(this.world.bottomU);
    const mid = this.sx(WORLD_W / 2);
    if (this.world.id === 'frozen') {
      this.prop((c) => frostHeart(c, t), mid, y - 1.3 * s, 2.4 * s);
    } else if (this.world.id === 'city') {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(mid, y);
      ctx.scale(s, s);
      gear(ctx, -2.6, -0.4, 1.6, 12, t * 0.25, '#B8733A');
      gear(ctx, 0, -1.2, 1.25, 10, -t * 0.32 + 0.15, '#C9A04A');
      gear(ctx, 2.3, -0.3, 1.1, 9, t * 0.36, '#9C6A3A');
      ctx.restore();
    }
  }

  /** Its glow, drawn in the glow layer so it shines through the dark. */
  private drawFloorGlow(t: number, darkness: number) {
    const s = this.scale;
    const y = this.sy(this.world.bottomU);
    const mid = this.sx(WORLD_W / 2);
    const a = 0.35 + darkness * 0.6;
    if (this.world.id === 'frozen') this.halo(mid, y - 1.3 * s, 5.5 * s, '#9FE4FF', a + 0.1 * Math.sin(t * 1.5));
    else this.halo(mid, y - 0.9 * s, 5 * s, '#FFC86A', a * 0.8 + 0.08 * Math.sin(t * 2));
  }

  /** Draws something made in "about 1 unit wide" space at a pixel position and size. */
  private prop(draw: (c: Ctx) => void, x: number, y: number, size: number, dir = 1, rot = 0) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(size * dir, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw(ctx);
    ctx.restore();
  }

  // ------------------------------------------------------------------------------- treasure

  private drawTreasure(q: TreasureInst, dive: Dive, t: number) {
    const s = this.scale;
    const x = this.sx(q.x);
    const bob = Math.sin(t * 1.4 + q.phase) * 0.08;
    const y = this.sy(q.y + (q.kind === 'bottle' || q.kind === 'map' ? bob : 0));
    this.halo(x, y, 1.7 * s, q.kind === 'clam' ? '#FFC6E6' : '#FFE08A', 0.5 + 0.15 * Math.sin(t * 3 + q.phase));
    if (q.kind === 'chest' || q.kind === 'clam') {
      // a little floating ledge to rest on
      const far = this.world.zones[this.world.zoneIndexAtUnits(q.y)].far;
      const ctx = this.ctx;
      ctx.fillStyle = mix(far, '#0A1428', 0.35);
      ctx.beginPath();
      ctx.ellipse(x, y + 0.6 * s, 1.05 * s, 0.34 * s, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = mix(far, '#E8D9A8', 0.5);
      ctx.beginPath();
      ctx.ellipse(x, y + 0.6 * s, 1.05 * s, 0.15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tt = t + q.phase;
    if (q.kind === 'chest') {
      const d = Math.hypot(q.x - dive.hook.x, q.y - dive.hook.y);
      this.prop((c) => chest(c, tt, Math.max(0.1, Math.min(1, (3.4 - d) / 2))), x, y + 0.14 * s, 1.35 * s);
    } else if (q.kind === 'clam') this.prop((c) => clam(c, tt, clamOpen(dive.time, q.phase)), x, y + 0.3 * s, 1.5 * s);
    else if (q.kind === 'bottle') this.prop((c) => bottle(c, tt), x, y, 1.4 * s);
    else this.prop((c) => mapPiece(c, tt), x, y, 1.4 * s);
  }

  // ------------------------------------------------------------------------------- obstacles

  private drawObstacle(o: ObstacleInst, t: number) {
    const ctx = this.ctx;
    const s = this.scale;
    const x = this.sx(o.x);
    const y = this.sy(o.y);
    const wob = Math.sin(t * 30) * o.wobble * 0.06 * s;
    const rng = mulberry32(o.seed);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    switch (o.kind) {
      case 'rock':
      case 'arch': {
        const zi = this.world.zoneIndexAtUnits(o.y);
        const zone = this.world.zones[zi];
        const sunny = zone.light > 0.3;
        const look = { hi: mix(zone.far, '#C3D2DE', sunny ? 0.75 : 0.45), lo: mix(zone.far, '#5B7187', sunny ? 0.7 : 0.4), mossy: sunny && this.world.id !== 'frozen' };
        if (o.kind === 'arch') {
          // the arch top, in the background
          const l = o.circles[0];
          const r = o.circles[1];
          // edge, stone, sunlit middle, then the joins between blocks
          ctx.lineCap = 'butt';
          for (const [w, col, gap] of [[1.02, shade(look.lo, -0.5), 0], [0.9, shade(look.lo, -0.12), 0], [0.5, look.lo, 0], [0.9, shade(look.lo, -0.4), 0.72]] as const) {
            ctx.strokeStyle = col;
            ctx.lineWidth = w * s;
            ctx.setLineDash(gap ? [0.06 * s, gap * s] : []);
            ctx.beginPath();
            ctx.moveTo(x + l.dx * s, y);
            ctx.bezierCurveTo(x + l.dx * s, y - 3 * s, x + r.dx * s, y - 3 * s, x + r.dx * s, y);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.lineCap = 'round';
          for (const c of o.circles) {
            const dir = c.dx > 0 ? -1 : 1;
            const k = 2.6 * c.r * s;
            this.prop((q) => rock(q, t, { ...look, single: true }), x + c.dx * s + wob + 0.13 * k * dir, y + c.dy * s, k, dir);
          }
          break;
        }
        // The drawing's main boulder is 0.38 in radius and sits a little left of centre.
        const k = (o.circles[0].r / 0.38) * s;
        this.prop((q) => rock(q, t, look), x + 0.13 * k + wob, y, k);
        break;
      }
      case 'coral':
        this.prop((q) => coralGarden(q, t + o.phase), x + wob, y, o.circles[0].r * 2.25 * s, o.dir);
        break;
      case 'iceberg':
        this.prop((q) => iceberg(q, t + o.phase), x + wob, y + Math.sin(t * 0.8 + o.phase) * 0.04 * s, o.circles[0].r * 2 * s, o.dir);
        break;
      case 'column':
        this.prop((q) => fallenColumn(q, t), x + wob, y, s, 1, Math.atan(0.22) * o.dir);
        break;
      case 'crystal': {
        const c = o.circles[0];
        const r = c.r * s;
        const col = pick(rng, ['#C38BFF', '#7FE7FF', '#FF9BE6']);
        this.halo(x, y, r * 2.2, col, 0.35 + 0.15 * Math.sin(t * 2 + o.phase));
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.55;
          const len = r * (0.9 + (i % 2) * 0.35);
          const w = r * 0.28;
          ctx.save();
          ctx.translate(x + wob, y + r * 0.4);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillStyle = i % 2 ? col : shade(col, 0.2);
          ctx.beginPath();
          ctx.moveTo(-w, 0);
          ctx.lineTo(-w, -len);
          ctx.lineTo(0, -len - w * 1.2);
          ctx.lineTo(w, -len);
          ctx.lineTo(w, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = Math.max(1, 0.03 * s);
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'debris': {
        const c = o.circles[0];
        const r = c.r * s;
        const variant = o.seed % 3;
        ctx.save();
        ctx.translate(x + wob, y);
        ctx.rotate(Math.sin(t * 0.5 + o.phase) * 0.15);
        if (variant === 0) {
          // barrel
          ctx.fillStyle = '#B5733E';
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.75, r, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6B4425';
          ctx.lineWidth = Math.max(1.5, 0.05 * s);
          ctx.stroke();
          ctx.strokeStyle = '#5A6270';
          ctx.lineWidth = Math.max(2, 0.08 * s);
          for (const yy of [-0.55, 0.55]) {
            ctx.beginPath();
            ctx.moveTo(-r * 0.68, yy * r);
            ctx.lineTo(r * 0.68, yy * r);
            ctx.stroke();
          }
        } else if (variant === 1) {
          // crate
          ctx.fillStyle = '#C99A5B';
          ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
          ctx.strokeStyle = '#7A5A30';
          ctx.lineWidth = Math.max(1.5, 0.06 * s);
          ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
          ctx.beginPath();
          ctx.moveTo(-r * 0.8, -r * 0.8);
          ctx.lineTo(r * 0.8, r * 0.8);
          ctx.moveTo(r * 0.8, -r * 0.8);
          ctx.lineTo(-r * 0.8, r * 0.8);
          ctx.stroke();
        } else {
          // old anchor
          ctx.strokeStyle = '#6F7A8C';
          ctx.lineWidth = Math.max(2, 0.16 * s);
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(0, r * 0.7);
          ctx.moveTo(-r * 0.75, r * 0.2);
          ctx.quadraticCurveTo(0, r * 1.3, r * 0.75, r * 0.2);
          ctx.moveTo(-r * 0.4, -r * 0.6);
          ctx.lineTo(r * 0.4, -r * 0.6);
          ctx.stroke();
          ctx.lineWidth = Math.max(1.5, 0.08 * s);
          ctx.beginPath();
          ctx.arc(0, -r * 1.1, r * 0.2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'jelly': {
        // Bumble jelly: a grumpy-looking but harmless obstacle (different from catchable jellies).
        const r = o.circles[0].r * s;
        const cx = x + wob;
        ctx.strokeStyle = 'rgba(255,120,200,0.75)';
        ctx.lineWidth = Math.max(1.5, 0.05 * s);
        for (let i = 0; i < 5; i++) {
          const bx = cx - r * 0.6 + i * r * 0.3;
          ctx.beginPath();
          ctx.moveTo(bx, y + r * 0.2);
          for (let k = 1; k <= 4; k++) ctx.lineTo(bx + Math.sin(t * 3 + i + k) * r * 0.15, y + r * 0.2 + k * r * 0.35);
          ctx.stroke();
        }
        this.halo(cx, y - r * 0.1, r * 1.8, '#FF5FC8', 0.25);
        ctx.fillStyle = '#E046B0';
        ctx.beginPath();
        ctx.ellipse(cx, y, r, r * 0.8, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(cx, y + r * 0.45, cx - r, y);
        ctx.fill();
        ctx.fillStyle = '#FFE04D';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(cx + i * r * 0.45, y - r * 0.45, r * 0.09, 0, Math.PI * 2);
          ctx.fill();
        }
        // sleepy face
        ctx.strokeStyle = '#5A1040';
        ctx.lineWidth = Math.max(1.2, 0.04 * s);
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.35, y - r * 0.15);
        ctx.lineTo(cx - r * 0.15, y - r * 0.15);
        ctx.moveTo(cx + r * 0.15, y - r * 0.15);
        ctx.lineTo(cx + r * 0.35, y - r * 0.15);
        ctx.stroke();
        if (o.wobble > 0.1) {
          ctx.strokeStyle = '#FFE04D';
          ctx.lineWidth = Math.max(1.5, 0.05 * s);
          for (let i = 0; i < 3; i++) {
            const a = -Math.PI / 2 + (i - 1) * 0.8;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1);
            ctx.lineTo(cx + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
            ctx.stroke();
          }
        }
        break;
      }
      case 'kelp': {
        const a = o.area!;
        const ax = this.sx(o.x + a.dx);
        const ay = this.sy(o.y + a.dy);
        const w = a.w * s;
        const h = a.h * s;
        for (let i = 0; i < 4; i++) {
          const bx = ax + (i + 0.5) * (w / 4);
          ctx.strokeStyle = i % 2 ? '#3F9B4A' : '#56B35A';
          ctx.lineWidth = 0.2 * s;
          ctx.beginPath();
          ctx.moveTo(bx, ay + h + 0.4 * s);
          for (let k = 1; k <= 8; k++) {
            const u = k / 8;
            ctx.lineTo(bx + Math.sin(t * 1.4 + u * 4 + i) * 0.25 * s, ay + h + 0.4 * s - u * (h + 0.8 * s));
          }
          ctx.stroke();
          ctx.fillStyle = '#6CC764';
          for (let k = 1; k < 8; k++) {
            const u = k / 8;
            const lx = bx + Math.sin(t * 1.4 + u * 4 + i) * 0.25 * s;
            ctx.beginPath();
            ctx.ellipse(lx + (k % 2 ? 0.2 : -0.2) * s, ay + h + 0.4 * s - u * (h + 0.8 * s), 0.25 * s, 0.08 * s, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'current': {
        const a = o.area!;
        const ax = this.sx(o.x + a.dx);
        const ay = this.sy(o.y + a.dy);
        const w = a.w * s;
        const h = a.h * s;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = Math.max(2, 0.05 * s);
        for (let i = 0; i < 7; i++) {
          const u = ((t * 0.6 * o.dir + i / 7) % 1 + 1) % 1;
          const lx = ax + u * w;
          const ly = ay + ((i * 0.37) % 1) * h;
          const len = 0.9 * s;
          ctx.globalAlpha = Math.sin(u * Math.PI);
          ctx.beginPath();
          ctx.moveTo(lx - (len / 2) * o.dir, ly);
          ctx.quadraticCurveTo(lx, ly - 0.1 * s, lx + (len / 2) * o.dir, ly);
          ctx.lineTo(lx + (len / 2 - 0.15 * s) * o.dir, ly - 0.12 * s);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'vent': {
        const c = o.circles[0];
        const cx = x + c.dx * s + wob;
        const cy = y + c.dy * s;
        const r = c.r * s;
        ctx.fillStyle = '#3A2F38';
        ctx.beginPath();
        ctx.moveTo(cx - r * 1.1, cy + r);
        ctx.lineTo(cx - r * 0.45, cy - r);
        ctx.lineTo(cx + r * 0.45, cy - r);
        ctx.lineTo(cx + r * 1.1, cy + r);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1C161B';
        ctx.lineWidth = Math.max(1.5, 0.05 * s);
        ctx.stroke();
        this.halo(cx, cy - r, r * 1.5, '#FF8A5C', 0.4 + 0.15 * Math.sin(t * 4));
        ctx.fillStyle = 'rgba(220,210,230,0.35)';
        const a = o.area!;
        for (let i = 0; i < 7; i++) {
          const u = (t * 0.45 + i / 7) % 1;
          ctx.beginPath();
          ctx.arc(cx + Math.sin(u * 9 + i) * 0.2 * s, cy - r - u * a.h * s, (0.1 + u * 0.25) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }
  }

  // ------------------------------------------------------------------------------- fish

  private drawOneFish(fish: FishInst, t: number, bodyOnly = false) {
    const s = this.scale;
    const x = this.sx(fish.x);
    const y = this.sy(fish.y);
    const tilt = Math.max(-0.35, Math.min(0.35, Math.cos((fish.t + fish.phase) * 1.3) * 0.08));
    const effort = Math.min(1, Math.abs(fish.vx) / (fish.def.speed * 2 + 0.01));
    const excite = fish.excite > 0 ? Math.sin(fish.excite * 20) * 0.08 * fish.excite : 0;
    drawFishAt(this.ctx, fish.def, x, y, s * ART, fish.dir, tilt + excite, { t: fish.t + fish.phase, inflate: fish.inflate, effort: 0.3 + effort * 0.7 });
    void t;
    void bodyOnly;
  }

  private drawFishGlow(fish: FishInst, t: number, darkness: number) {
    const s = this.scale;
    const x = this.sx(fish.x);
    const y = this.sy(fish.y);
    const r = RARITY[fish.def.rarity];
    const L = fish.def.length * s * ART;
    if (fish.def.art.glow) this.halo(x, y, L * 1.1, fish.def.art.glow, 0.18 + darkness * 0.45);
    if (r.glow > 0) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 3 + fish.phase);
      const col = fish.def.rarity === 'mythical' ? rainbowGlow(t) : r.color;
      this.halo(x, y, L * (0.9 + r.glow * 0.6), col, r.glow * 0.55 * pulse);
    }
  }

  private drawHookedFish(fish: FishInst, t: number) {
    const s = this.scale;
    const x = this.sx(fish.x);
    const y = this.sy(fish.y);
    const upright = isUpright(fish.def);
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 9) * 0.25 + (upright ? 0 : -Math.PI / 2));
    drawFishAt(ctx, fish.def, 0, 0, s * ART, 1, 0, { t: t * 2, effort: 1, inflate: fish.def.art.form === 'puffer' ? 1 : 0 });
    ctx.restore();
  }

  private drawLanded(f: FrameState) {
    const fish = f.landedFish!;
    const s = this.scale;
    const a = f.landedAge;
    const ctx = this.ctx;
    const pop = Math.min(1, a / 0.35);
    const ease = 1 - Math.pow(1 - pop, 3);
    const x = this.sx(ROD_TIP.x);
    const y = this.sy(ROD_TIP.y + 0.6 + fish.def.length * 0.3) - ease * 0.4 * s;
    const R = RARITY[fish.def.rarity];
    ctx.globalCompositeOperation = 'lighter';
    this.halo(x, y, fish.def.length * s * (1.2 + R.glow), R.color, 0.5);
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(f.t * 10) * 0.2 * (1 - pop * 0.5) - Math.PI / 2 + (isUpright(fish.def) ? Math.PI / 2 : 0));
    const sc = (0.6 + ease * 0.4) * ART;
    drawFishAt(ctx, fish.def, 0, 0, s * sc, 1, 0, { t: f.t * 2, effort: 1 });
    ctx.restore();
  }

  private drawTarget(fish: FishInst, tooBig: boolean, t: number) {
    const ctx = this.ctx;
    const s = this.scale;
    const x = this.sx(fish.x);
    const y = this.sy(fish.y);
    const r = Math.max(0.7, fish.def.length * 0.6 * ART) * s;
    const pulse = 1 + Math.sin(t * 8) * 0.06;
    ctx.strokeStyle = tooBig ? 'rgba(255,170,120,0.9)' : 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(2.5, 0.06 * s);
    ctx.setLineDash([0.22 * s, 0.16 * s]);
    ctx.lineDashOffset = -t * 0.8 * s;
    ctx.beginPath();
    ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // little bubble label
    const label = tooBig ? 'Too big!' : 'HOOK!';
    const fs = Math.max(13, 0.42 * s);
    ctx.font = `700 ${fs}px ${FONT}`;
    const tw = ctx.measureText(label).width;
    const bx = x;
    const gap = r * pulse + fs * 1.1 + Math.abs(Math.sin(t * 5)) * 4;
    // Near the top the depth counter would cover it, so it goes under the fish instead.
    const up = y - gap - fs < this.safe.top + this.hudHeight() && Math.abs(x - this.w / 2) < tw / 2 + 110 ? 1 : -1;
    const by = y + gap * up;
    ctx.fillStyle = tooBig ? '#FF8A5C' : '#FFD43B';
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2 - fs * 0.5, by - fs * 0.75, tw + fs, fs * 1.5, fs * 0.75);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - fs * 0.3, by - up * fs * 0.7);
    ctx.lineTo(bx + fs * 0.3, by - up * fs * 0.7);
    ctx.lineTo(bx, by - up * fs * 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2B1E5C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 1);
  }

  private drawSonar(f: FrameState) {
    const ctx = this.ctx;
    const s = this.scale;
    const d = f.dive;
    const hx = this.sx(d.hook.x);
    const hy = this.sy(d.hook.y);
    const age = 6 - d.sonarT;
    // rings
    ctx.strokeStyle = 'rgba(80,255,180,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const u = ((age * 0.7 + i / 3) % 1);
      ctx.globalAlpha = (1 - u) * Math.min(1, d.sonarT);
      ctx.beginPath();
      ctx.arc(hx, hy, u * 14 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, d.sonarT);
    // fish markers, sorted by rarity so the best show up most
    const margin = 28;
    for (const fish of d.allFish()) {
      const dist = Math.hypot(fish.x - d.hook.x, fish.y - d.hook.y);
      if (dist > 16) continue;
      const R = RARITY[fish.def.rarity];
      let x = this.sx(fish.x);
      let y = this.sy(fish.y);
      const off = x < margin || x > this.w - margin || y < margin + this.safe.top || y > this.h - margin - this.controlsBottom;
      x = Math.max(margin, Math.min(this.w - margin, x));
      y = Math.max(margin + this.safe.top, Math.min(this.h - margin - this.controlsBottom, y));
      const size = (rarityRank(fish.def.rarity) >= 2 ? 0.32 : 0.2) * s;
      ctx.fillStyle = R.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (off) {
        // arrow pointing towards it
        const a = Math.atan2(this.sy(fish.y) - y, this.sx(fish.x) - x);
        ctx.moveTo(x + Math.cos(a) * size * 1.4, y + Math.sin(a) * size * 1.4);
        ctx.lineTo(x + Math.cos(a + 2.4) * size, y + Math.sin(a + 2.4) * size);
        ctx.lineTo(x + Math.cos(a - 2.4) * size, y + Math.sin(a - 2.4) * size);
      } else {
        const yy = y - fish.def.length * 0.4 * s - size;
        ctx.moveTo(x, yy - size);
        ctx.lineTo(x + size * 0.8, yy);
        ctx.lineTo(x, yy + size);
        ctx.lineTo(x - size * 0.8, yy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------------------- line & hook

  private rodTip(t: number): [number, number] {
    const bob = Math.sin(t * 1.3) * 0.08 - 0.05;
    const tilt = Math.sin(t * 0.9) * 0.035;
    const ox = ROD_TIP_OFFSET.x;
    const oy = ROD_TIP_OFFSET.y;
    const x = BOAT_X + ox * Math.cos(tilt) - oy * Math.sin(tilt);
    const y = bob + ox * Math.sin(tilt) + oy * Math.cos(tilt);
    return [x, y];
  }

  private drawLine(f: FrameState) {
    const ctx = this.ctx;
    const s = this.scale;
    const d = f.dive;
    const L = f.loadout;
    const [tx, ty] = this.rodTip(f.t);
    const hx = d.hook.x;
    const hy = d.hook.y - 0.55;
    const x0 = this.sx(tx);
    const y0 = this.sy(ty);
    const x1 = this.sx(hx);
    const y1 = this.sy(hy);
    // Gentle sag while hanging, nearly straight while sinking.
    const sag = d.mode === 'ready' || d.mode === 'landed' ? 0.25 : 0.05;
    const mx = (x0 + x1) / 2 + (x0 - x1) * 0.1;
    const my = (y0 + y1) / 2 + sag * s;
    const draw = () => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, my, x1, y1);
      ctx.stroke();
    };
    ctx.lineCap = 'round';
    if (L.lineStyle === 'glow') {
      ctx.strokeStyle = rgba(L.lineColor, 0.3);
      ctx.lineWidth = Math.max(5, 0.16 * s);
      draw();
    }
    if (L.lineStyle === 'rainbow') {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      const n = 6;
      for (let i = 0; i <= n; i++) g.addColorStop(i / n, hsl(i * 60 + f.t * 60, 95, 65));
      ctx.strokeStyle = g;
    } else ctx.strokeStyle = rgba(L.lineColor, 0.9);
    ctx.lineWidth = Math.max(1.6, 0.045 * s);
    draw();
  }

  private drawHook(f: FrameState) {
    const ctx = this.ctx;
    const s = this.scale * 1.3;
    const d = f.dive;
    const L = f.loadout;
    const x = this.sx(d.hook.x);
    const y = this.sy(d.hook.y);
    const t = f.t;
    // sinker
    ctx.fillStyle = L.sinkerColor;
    ctx.strokeStyle = shade(L.sinkerColor, -0.4);
    ctx.lineWidth = Math.max(1.5, 0.04 * s);
    ctx.beginPath();
    ctx.ellipse(x, y - 0.42 * s, 0.13 * s, 0.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // shield bubble
    if (d.shieldLeft > 0 && d.active) {
      ctx.strokeStyle = 'rgba(160,240,255,0.7)';
      ctx.fillStyle = 'rgba(160,240,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 0.15 * s, 0.6 * s + Math.sin(t * 3) * 0.03 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (d.ghostT > 0) {
      ctx.strokeStyle = `rgba(160,240,255,${d.ghostT})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 0.15 * s, (0.6 + (1.1 - d.ghostT)) * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    // hook
    const hc = L.hookColor;
    if (L.hookGlow) this.halo(x, y, 0.9 * s, hc, 0.5);
    ctx.strokeStyle = shade(hc, -0.2);
    ctx.lineWidth = Math.max(2.5, 0.075 * s);
    ctx.lineCap = 'round';
    if (L.hookLook === 'magnet') {
      ctx.strokeStyle = hc;
      ctx.lineWidth = Math.max(4, 0.13 * s);
      ctx.beginPath();
      ctx.arc(x, y - 0.02 * s, 0.18 * s, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#E8ECF2';
      ctx.beginPath();
      ctx.moveTo(x - 0.18 * s, y - 0.02 * s);
      ctx.lineTo(x - 0.18 * s, y - 0.14 * s);
      ctx.moveTo(x + 0.18 * s, y - 0.02 * s);
      ctx.lineTo(x + 0.18 * s, y - 0.14 * s);
      ctx.stroke();
    } else if (L.hookLook === 'star') {
      ctx.fillStyle = hc;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + t;
        const r = (i % 2 ? 0.1 : 0.24) * s;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      const k = L.hookLook === 'wide' ? 1.35 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y - 0.25 * s);
      ctx.lineTo(x, y + 0.05 * s);
      ctx.arc(x - 0.13 * s * k, y + 0.05 * s, 0.13 * s * k, 0, Math.PI, false);
      ctx.lineTo(x - 0.26 * s * k, y - 0.06 * s);
      if (L.hookLook === 'key') {
        // the key's teeth
        ctx.moveTo(x, y - 0.14 * s);
        ctx.lineTo(x + 0.13 * s, y - 0.14 * s);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.1 * s, y);
      }
      ctx.stroke();
    }
    // bait wiggle
    if (!d.hooked && d.mode !== 'landed') {
      ctx.strokeStyle = L.baitColor;
      ctx.lineWidth = Math.max(3, 0.09 * s);
      ctx.beginPath();
      const bx = x - 0.12 * s;
      const by = y + 0.15 * s;
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + Math.sin(t * 6) * 0.08 * s, by + 0.1 * s, bx + Math.sin(t * 6 + 1) * 0.06 * s, by + 0.2 * s);
      ctx.stroke();
    }
  }

  // ------------------------------------------------------------------------------- particles

  private drawParticles(p: Particles, glow: boolean) {
    const ctx = this.ctx;
    const s = this.scale;
    for (const q of p.list) {
      if (q.glow !== glow) continue;
      const x = this.sx(q.x);
      const y = this.sy(q.y);
      if (x < -50 || x > this.w + 50 || y < -50 || y > this.h + 50) continue;
      const a = Math.min(1, q.life / Math.min(0.4, q.max));
      const r = q.size * s;
      switch (q.kind) {
        case 'bubble':
          ctx.strokeStyle = `rgba(255,255,255,${0.7 * a})`;
          ctx.lineWidth = Math.max(1, r * 0.25);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${0.5 * a})`;
          ctx.beginPath();
          ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'splash':
          ctx.fillStyle = rgba(q.color, a);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'ring': {
          const u = 1 - q.life / q.max;
          ctx.strokeStyle = rgba(q.color, (1 - u) * 0.8);
          ctx.lineWidth = Math.max(2, 0.06 * s);
          ctx.beginPath();
          ctx.ellipse(x, y, q.size * s * (0.3 + u), q.size * s * (0.3 + u) * (q.glow ? 1 : 0.35), 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'sparkle':
          ctx.fillStyle = rgba(q.color, a);
          ctx.beginPath();
          ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'star':
          ctx.fillStyle = rgba(q.color, a);
          ctx.beginPath();
          ctx.moveTo(x, y - r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.quadraticCurveTo(x, y, x, y + r);
          ctx.quadraticCurveTo(x, y, x - r, y);
          ctx.quadraticCurveTo(x, y, x, y - r);
          ctx.fill();
          break;
        case 'puff':
          ctx.fillStyle = rgba(q.color, a * 0.6);
          ctx.beginPath();
          ctx.arc(x, y, r * (1.5 - a * 0.5), 0, Math.PI * 2);
          ctx.fill();
          break;
      }
    }
  }

  /** Drifting specks of "marine snow" and glowing plankton, cheap and endless. */
  private drawAmbient(top: number, bottom: number, t: number) {
    if (bottom < 0) return;
    const ctx = this.ctx;
    const mid = Math.max(0, (top + bottom) / 2);
    const z = this.world.zones[this.world.zoneIndexAtUnits(mid)];
    const s = this.scale;
    const span = this.viewH + 2;
    const surfaceY = this.sy(0);
    const snow = Math.round(40 * z.particles.snow);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < snow; i++) {
      const h = hash2(i, 77);
      const wx = ((h % 1000) / 1000) * (this.viewW + 2) + Math.sin(t * 0.3 + i) * 0.3;
      const wy = ((((h >> 10) % 1000) / 1000) * span + t * 0.15 - top * 0.9) % span;
      const y = (wy < 0 ? wy + span : wy) * s - s;
      if (y < surfaceY) continue;
      const r = 1 + (h % 3) * 0.6;
      ctx.fillRect(wx * s - s, y, r, r);
    }
    const glowN = Math.round(26 * z.particles.glow);
    if (glowN > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < glowN; i++) {
        const h = hash2(i, 191);
        const wx = ((h % 1000) / 1000) * (this.viewW + 2) + Math.sin(t * 0.4 + i) * 0.5;
        const wy = ((((h >> 10) % 1000) / 1000) * span - top * 0.7 + Math.sin(t * 0.3 + i) * 0.4) % span;
        const y = (wy < 0 ? wy + span : wy) * s - s;
        const c = z.glowColors[i % z.glowColors.length];
        const tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * (1 + (i % 5) * 0.3) + i));
        this.halo(wx * s - s, y, 0.22 * s, c, 0.5 * tw);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (z.particles.sparkle > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 12; i++) {
        const h = hash2(i, 313);
        const tw = Math.max(0, Math.sin(t * 2.5 + i * 1.7));
        if (tw < 0.6) continue;
        const wx = ((h % 1000) / 1000) * this.viewW;
        const wy = ((((h >> 10) % 1000) / 1000) * span - top * 0.95) % span;
        const y = (wy < 0 ? wy + span : wy) * s - s;
        const r = tw * 0.1 * s;
        ctx.fillRect(wx * s - r / 6, y - r, r / 3, r * 2);
        ctx.fillRect(wx * s - r, y - r / 6, r * 2, r / 3);
      }
    }
  }

  /** A soft round glow, drawn from a cached sprite per colour (fast). */
  halo(x: number, y: number, r: number, color: string, alpha: number) {
    if (alpha <= 0.01 || r <= 0) return;
    let sprite = this.halos.get(color);
    if (!sprite) {
      sprite = document.createElement('canvas');
      sprite.width = 64;
      sprite.height = 64;
      const c = sprite.getContext('2d');
      if (c) {
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, rgba(color, 1));
        g.addColorStop(0.35, rgba(color, 0.45));
        g.addColorStop(1, rgba(color, 0));
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      }
      this.halos.set(color, sprite);
      if (this.halos.size > 200) this.halos.clear();
    }
    const ctx = this.ctx;
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * Math.min(1, alpha);
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = prev;
  }

  // ------------------------------------------------------------------------------- HUD

  /** Size of the depth counter's text. */
  private hudSize = () => Math.max(26, Math.min(46, this.h * 0.085));
  /** How far down the depth counter and zone name reach. */
  private hudHeight = () => 10 + this.hudSize() * 1.32 + Math.max(13, this.hudSize() * 0.38);

  private drawHud(f: FrameState) {
    const ctx = this.ctx;
    const d = f.dive;
    const safe = this.safe;
    const depth = d.depthM;
    const zi = d.zoneIndex;
    const zone = this.world.zones[zi];
    const big = this.hudSize();
    const cx = this.w / 2;
    const y = safe.top + 10 + big * 0.6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${big}px ${FONT}`;
    ctx.lineWidth = big * 0.16;
    ctx.strokeStyle = 'rgba(10,20,50,0.55)';
    ctx.lineJoin = 'round';
    const text = formatDepth(depth);
    ctx.strokeText(text, cx, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, y);

    // zone chip
    const fs = Math.max(13, big * 0.38);
    ctx.font = `700 ${fs}px ${FONT}`;
    const zw = ctx.measureText(zone.name).width + fs * 1.4;
    const zy = y + big * 0.72;
    ctx.fillStyle = rgba(zone.accent, 0.92);
    ctx.beginPath();
    ctx.roundRect(cx - zw / 2, zy - fs * 0.72, zw, fs * 1.44, fs * 0.72);
    ctx.fill();
    if (isPale(zone.accent)) ctx.fillStyle = '#12234a';
    else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = rgba('#000000', 0.25);
      ctx.lineWidth = 3;
      ctx.strokeText(zone.name, cx, zy + 1);
    }
    ctx.fillText(zone.name, cx, zy + 1);

    // best + line on the right
    const rx = this.w - safe.right - 14;
    ctx.textAlign = 'right';
    ctx.font = `700 ${fs}px ${FONT}`;
    const bestText = `Best ${formatDepth(Math.max(f.bestDepth, d.maxDepthM))}`;
    const bw = ctx.measureText(bestText).width + fs * 1.2;
    ctx.fillStyle = 'rgba(10,20,50,0.45)';
    ctx.beginPath();
    ctx.roundRect(rx - bw, safe.top + 10, bw, fs * 1.5, fs * 0.75);
    ctx.fill();
    ctx.fillStyle = '#FFE680';
    ctx.fillText(bestText, rx - fs * 0.6, safe.top + 10 + fs * 0.78);

    this.drawGauge(f, rx, safe.top + 18 + fs * 1.6, fs);

    // depth scanner
    if (f.loadout.scanner && d.active) {
      const next = this.world.zones[zi + 1];
      const lines: string[] = [];
      if (next && next.top < f.loadout.maxDepthM) lines.push(`${next.name} in ${Math.max(0, Math.round(next.top - depth))} m`);
      else if (next) lines.push('Need a longer line for the next zone');
      let special = false;
      for (const fish of d.allFish()) {
        if (fish.y > d.hook.y + 1 && fish.y < d.hook.y + 12 && rarityRank(fish.def.rarity) >= 3) special = true;
      }
      if (special) lines.push('✦ Something special below!');
      ctx.textAlign = 'center';
      ctx.font = `600 ${fs * 0.9}px ${FONT}`;
      lines.forEach((l, i) => {
        const ly = zy + fs * (1.6 + i * 1.3);
        ctx.fillStyle = i === 1 || l.startsWith('✦') ? '#FFD43B' : 'rgba(255,255,255,0.9)';
        ctx.strokeStyle = 'rgba(10,20,50,0.6)';
        ctx.lineWidth = 3;
        ctx.strokeText(l, cx, ly);
        ctx.fillText(l, cx, ly);
      });
    }
  }

  private drawGauge(f: FrameState, right: number, top: number, fs: number) {
    const ctx = this.ctx;
    const d = f.dive;
    const bottomY = this.h - this.controlsBottom - 58; // clear of the Reel in button
    const h = bottomY - top;
    if (h < 80) return;
    const w = Math.max(10, fs * 0.75);
    const x = right - w;
    const total = this.world.metresToUnits(this.world.zones[this.world.zones.length - 1].bottom);
    const yOf = (u: number) => top + (u / total) * h;
    const lineU = f.loadout.maxDepthU;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, w / 2);
    ctx.clip();
    for (let i = 0; i < this.world.zones.length; i++) {
      const z = this.world.zones[i];
      const a = yOf(this.world.tops[i]);
      const b = yOf(this.world.tops[i] + z.height);
      ctx.fillStyle = this.world.tops[i] < lineU - 0.01 ? z.accent : 'rgba(40,50,80,0.75)';
      ctx.fillRect(x, a, w, b - a + 1);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, yOf(lineU), w, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, w / 2);
    ctx.stroke();
    // line limit tick
    const ly = yOf(lineU);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, ly);
    ctx.lineTo(x + w + 2, ly);
    ctx.stroke();
    // best depth flag
    const by = yOf(this.world.metresToUnits(f.bestDepth));
    if (f.bestDepth > 1) {
      ctx.fillStyle = '#FFE680';
      ctx.beginPath();
      ctx.moveTo(x - 4, by);
      ctx.lineTo(x - 14, by - 6);
      ctx.lineTo(x - 14, by + 6);
      ctx.closePath();
      ctx.fill();
    }
    // hook marker
    const hy = yOf(Math.max(0, d.hook.y));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2B1E5C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + w / 2, hy, w * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private drawBanner(b: Banner) {
    const ctx = this.ctx;
    const dur = 3;
    if (b.age > dur) return;
    const inT = Math.min(1, b.age / 0.35);
    const outT = Math.max(0, (b.age - (dur - 0.4)) / 0.4);
    const a = Math.min(inT, 1 - outT);
    const y = this.h * 0.36 - (1 - inT) * 20;
    const fs = Math.max(26, Math.min(52, this.h * 0.1));
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fs}px ${FONT}`;
    const tw = ctx.measureText(b.title).width;
    const g = ctx.createLinearGradient(this.w / 2 - tw, 0, this.w / 2 + tw, 0);
    g.addColorStop(0, rgba(b.color, 0));
    g.addColorStop(0.25, rgba(b.color, 0.55));
    g.addColorStop(0.75, rgba(b.color, 0.55));
    g.addColorStop(1, rgba(b.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(this.w / 2 - tw, y - fs * 0.9, tw * 2, fs * 2.4);
    ctx.lineWidth = fs * 0.14;
    ctx.strokeStyle = 'rgba(10,20,50,0.6)';
    ctx.strokeText(b.title, this.w / 2, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.title, this.w / 2, y);
    if (b.sub) {
      ctx.font = `600 ${fs * 0.45}px ${FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeText(b.sub, this.w / 2, y + fs * 0.85);
      ctx.fillStyle = '#FFE680';
      ctx.fillText(b.sub, this.w / 2, y + fs * 0.85);
    }
    ctx.globalAlpha = 1;
  }

  private drawToast(toast: { text: string; age: number }) {
    if (toast.age > 2.2) return;
    const ctx = this.ctx;
    const a = Math.min(1, toast.age / 0.2, (2.2 - toast.age) / 0.3);
    const fs = Math.max(16, Math.min(26, this.h * 0.05));
    ctx.globalAlpha = a;
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(toast.text).width + fs * 1.6;
    const y = this.h * 0.62 - toast.age * 12;
    ctx.fillStyle = '#FFD43B';
    ctx.beginPath();
    ctx.roundRect(this.w / 2 - tw / 2, y - fs, tw, fs * 2, fs);
    ctx.fill();
    ctx.fillStyle = '#2B1E5C';
    ctx.fillText(toast.text, this.w / 2, y + 1);
    ctx.globalAlpha = 1;
  }
}

const DECOR_COLORS: Partial<Record<DecorKind, string[]>> = {
  coral: ['#FF7AA8', '#FF9A5C', '#B48CFF', '#FFC83A', '#FF5F6D'],
  seaweed: ['#3CB371', '#5DBB4A', '#2E9C6A'],
  kelp: ['#4E9B3E', '#3F8A3A', '#5FAE48'],
  shells: ['#FF9A5C', '#FF7AA8', '#FFC83A'],
  anemone: ['#FF8AC8', '#FF9A5C', '#B48CFF'],
  glowPlant: ['#3BE0D0', '#7FE7FF', '#C27BFF', '#7DFF9E'],
  glowMoss: ['#3BE0D0', '#5DA8FF', '#FF8A5C', '#7DFF9E'],
  crystals: ['#C38BFF', '#7FE7FF', '#FF9BE6'],
};
