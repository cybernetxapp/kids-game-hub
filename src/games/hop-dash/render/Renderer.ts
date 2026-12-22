import type { LevelDef } from '../engine/types';
import type { World } from '../engine/world';
import { drawPip, type PipAnimator, type Skin } from './character';
import { drawCreature } from './creatures';
import { circle, createCanvas, drawGlow, ellipse, FONT, hash01, mix, roundRect, starPath, vGradient, withAlpha, type Ctx } from './draw';
import type { Particles } from './particles';
import type { BuriedStyle, Theme, ThemeEnv } from './themes';
import { drawBubble, drawHand, drawParasol, drawRideCloud, drawSpark } from './extras';

export interface SafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface HudState {
  progress: number;
  /** Stars collected this run (bit mask). */
  stars: number;
  /** Time (s) each star was collected, for the pop animation. */
  starPopAt: number[];
  easy: boolean;
  levelName: string;
  /** Seconds since the run started, for the title banner. */
  runTime: number;
  attempt: number;
  /** Endless Hop: show the distance instead of the progress bar and stars. */
  distance?: number;
  best?: number;
  /** Big text while the run is held: counting back in after a pause. */
  countdown?: string;
}

/** `now` is true while touching the screen is the right thing to do. */
export interface Coach {
  kind: 'tap' | 'hold';
  now: boolean;
}

export interface Frame {
  theme: Theme;
  skin: Skin;
  pip: PipAnimator;
  particles: Particles;
  /** Real time in seconds. */
  time: number;
  beat: number;
  camX: number;
  camY: number;
  /** Pip's bottom-left corner in world tiles. */
  playerX: number;
  playerY: number;
  reduced: boolean;
  shakeX: number;
  shakeY: number;
  /** Null in menus: just scenery and Pip. */
  world: World | null;
  /** Stars earned in earlier runs (shown as ghosts). */
  ghostStars: number;
  /** Time each pad / orb was last used, by index. */
  padHits: Map<number, number>;
  orbHits: Map<number, number>;
  checkpointReached: number;
  hud: HudState | null;
  /** Sparkles already picked up this run, by index. */
  sparkHits: ReadonlySet<number>;
  /** Id of the hat Pip is wearing, or ''. */
  hat: string;
  /** 0..1 how far the parasol is open. */
  parasol: number;
  /** 0..1 white flash (star collected, level complete). */
  flash: number;
  /** A hand showing what to do, for children who can't read the signs yet. */
  coach?: Coach | null;
  /** Draw Pip bigger (menus). */
  pipScale?: number;
}

type ToScreen = (v: number) => number;
type Ground = ReadonlyArray<readonly [number, number]>;

const TAU = Math.PI * 2;

const HORIZON = 0.74;
const ANCHOR = 0.3;

/** Pixels per tile for a viewport. Keeps ~9 tiles of height and at least ~15 tiles of width. */
export function unitFor(w: number, h: number): number {
  return Math.max(18, Math.min(150, Math.min(h / 9.2, w / 15)));
}

/** Pulse that peaks on every beat and fades before the next. */
export function beatPulse(beat: number): number {
  const f = beat - Math.floor(beat);
  return Math.exp(-f * 5.5);
}

interface SceneryTile {
  canvas: HTMLCanvasElement;
  parallax: number;
}

/**
 * Draws the game with Canvas 2D. Backgrounds and repeated sprites are pre-rendered to
 * off-screen canvases once per size/theme, so each frame is mostly cheap image copies.
 */
export class Renderer {
  readonly ctx: Ctx;
  w = 1;
  h = 1;
  dpr = 1;
  unit = 40;
  safe: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 };
  private readonly scenery = new Map<string, SceneryTile[]>();
  private sprites = new Map<string, HTMLCanvasElement>();

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
  }

  /** Below 1 draws fewer pixels, for devices that can't keep up. */
  private quality = 1;
  private size: [number, number, number] = [0, 0, 0];

  /** Returns false when nothing changed (repainting all the scenery is slow, so don't). */
  resize(w: number, h: number, dpr: number): boolean {
    const [oldW, oldH, oldDpr] = this.size;
    if (w === oldW && h === oldH && dpr === oldDpr) return false;
    this.size = [w, h, dpr];
    // Cap the backing store on very dense screens: sharper than needed costs battery.
    this.dpr = Math.min(dpr, w * dpr > 2200 ? 2200 / w : dpr, 2.5) * this.quality;
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.unit = unitFor(this.w, this.h);
    this.invalidate();
    return true;
  }

  /** One step less sharp. Stops at 70%, where it still looks fine on a phone. */
  lowerQuality(): void {
    if (this.quality <= 0.7) return;
    this.quality = Math.max(0.7, this.quality - 0.15);
    const [w, h, dpr] = this.size;
    this.size = [0, 0, 0];
    this.resize(w, h, dpr);
  }

  private invalidate() {
    this.scenery.clear();
    this.sprites.clear();
  }

  get horizonBase(): number {
    return this.h * HORIZON;
  }

  get anchorX(): number {
    return this.w * ANCHOR;
  }

  /** How many tiles are visible ahead of / behind Pip. */
  get tilesAhead(): number {
    return (this.w - this.anchorX) / this.unit;
  }

  /**
   * Paints one scenery layer of a theme if any are missing. Endless Hop calls this while running
   * towards the next world, so switching worlds never causes a stutter.
   */
  prepare(theme: Theme): boolean {
    let tiles = this.scenery.get(theme.id);
    if (!tiles) this.scenery.set(theme.id, (tiles = []));
    if (tiles.length >= theme.layers.length) return true;
    const layer = theme.layers[tiles.length];
    const w = Math.ceil(this.w);
    const h = Math.ceil(this.h);
    // Full screen sharpness, capped at 2x to save memory.
    const scale = Math.min(2, this.dpr);
    const canvas = createCanvas(w * scale, h * scale);
    const g = canvas.getContext('2d');
    if (g) {
      g.scale(scale, scale);
      layer.paint(g, w, h, this.horizonBase, this.unit);
    }
    tiles.push({ canvas, parallax: layer.parallax });
    return tiles.length >= theme.layers.length;
  }

  private sceneryFor(theme: Theme): SceneryTile[] {
    while (!this.prepare(theme));
    const tiles = this.scenery.get(theme.id)!;
    if (this.scenery.size > 2) {
      // Keep only the world on screen and the next one.
      for (const id of this.scenery.keys()) {
        if (id === theme.id || this.scenery.size <= 2) continue;
        this.scenery.delete(id);
      }
    }
    return tiles;
  }

  private sprite(key: string, w: number, h: number, paint: (g: Ctx, w: number, h: number) => void): HTMLCanvasElement {
    let c = this.sprites.get(key);
    if (!c) {
      const s = this.dpr;
      c = createCanvas(w * s, h * s);
      const g = c.getContext('2d');
      if (g) {
        g.scale(s, s);
        paint(g, w, h);
      }
      this.sprites.set(key, c);
    }
    return c;
  }

  // -------------------------------------------------------------------------

  draw(f: Frame): void {
    const c = this.ctx;
    const t = f.theme;
    const u = this.unit;
    const tiles = this.sceneryFor(t);
    const pulse = beatPulse(f.beat) * (f.reduced ? 0.4 : 1);
    const hz = this.horizonBase + f.camY * u;
    const sx: ToScreen = (x) => this.anchorX + (x - f.camX) * u;
    const sy: ToScreen = (y) => hz - y * u;
    const env: ThemeEnv = {
      w: this.w,
      h: this.h,
      horizon: hz,
      unit: u,
      time: f.time,
      beat: f.beat,
      pulse,
      camX: f.camX,
      camY: f.camY,
      reduced: f.reduced,
    };

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = vGradient(c, 0, this.horizonBase, t.sky);
    c.fillRect(0, 0, this.w, this.h);
    c.save();
    c.translate(f.shakeX, f.shakeY);

    t.backdrop(c, env);
    const tw = Math.ceil(this.w);
    const th = Math.ceil(this.h);
    for (const tile of tiles) {
      const off = (((f.camX * u * tile.parallax) % tw) + tw) % tw;
      const dy = f.camY * u * tile.parallax;
      c.drawImage(tile.canvas, -off, dy, tw, th);
      c.drawImage(tile.canvas, tw - off, dy, tw, th);
    }
    t.ambient(c, env);

    const left = f.camX - this.anchorX / u - 2;
    const right = f.camX + this.tilesAhead + 2;
    const world = f.world;
    const ground: Ground = world ? world.level.ground : [[left - 10, right + 10]];
    this.drawPits(c, t, ground, left, right, sx, hz, env);
    this.drawGround(c, t, ground, left, right, sx, sy, env);
    if (world) this.drawObjects(c, f, world, left, right, sx, sy, pulse);

    f.particles.draw(c, sx, sy, u);
    this.drawPlayer(c, f, sx(f.playerX + 0.5), sy(f.playerY));
    if (f.coach) drawHand(c, sx(f.playerX + 1.75), sy(f.playerY + 1.9), u, f.coach.kind, f.coach.now, f.time);
    c.restore();

    if (f.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${f.flash * 0.5})`;
      c.fillRect(0, 0, this.w, this.h);
    }
    if (f.hud) this.drawHud(c, f, t);
  }

  /** Pip plus whatever Pip is using: parasol, ride cloud, bubble. */
  private drawPlayer(c: Ctx, f: Frame, x: number, y: number) {
    const u = this.unit * (f.pipScale ?? 1);
    const s = f.world?.state;
    const visible = f.pip.visible;
    if (visible && f.parasol > 0) drawParasol(c, x, y - u * 1.45, u, f.parasol, f.time);
    // Blink softly while a popped bubble still protects Pip.
    if (s && s.safe > 0 && !f.reduced) c.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(f.time * 16));
    drawPip(c, x, y, u, f.pip, f.skin, f.time, f.hat);
    c.globalAlpha = 1;
    if (visible && s && s.riding >= 0) drawRideCloud(c, x, y + u * 0.36, u);
    if (visible && s?.shield) drawBubble(c, x, y - u * 0.55, u * 0.95);
  }

  /** Gaps become places: water, syrup, lava, open sky... with a lit surface and side walls. */
  private drawPits(c: Ctx, t: Theme, ground: Ground, left: number, right: number, sx: ToScreen, hz: number, e: ThemeEnv) {
    const u = this.unit,
      p = t.pit,
      H = this.h - hz;
    if (H <= 0) return;
    c.fillStyle = vGradient(c, hz, this.h, [
      [0, p.far],
      [1, p.deep],
    ]);
    c.fillRect(0, hz, this.w, H);
    for (let i = 0; i + 1 < ground.length; i++) {
      const a = ground[i][1],
        b = ground[i + 1][0];
      if (b < left || a > right) continue;
      const x0 = sx(a),
        x1 = sx(b),
        W = x1 - x0;
      c.save();
      c.beginPath();
      c.rect(x0 - u * 0.2, hz, W + u * 0.4, H + 4);
      c.clip();
      if (p.kind === 'sky') {
        c.fillStyle = vGradient(c, hz, this.h, [
          [0, '#6FA9F2'],
          [1, '#BFE0FF'],
        ]);
        c.fillRect(x0 - u, hz, W + u * 2, H);
        for (let k = 0; k < 3; k++) {
          c.fillStyle = 'rgba(255,255,255,.8)';
          for (const d of [-0.5, 0, 0.5]) {
            circle(c, x0 + W * (0.2 + k * 0.3) + d * u * 0.5, hz + u * (1.1 + k * 0.35) + Math.sin(e.time + k) * 3, u * (0.28 - Math.abs(d) * 0.16));
            c.fill();
          }
        }
      } else if (p.kind === 'stars') {
        drawGlow(c, p.lit, (x0 + x1) / 2, this.h + u * 0.4, W * 0.9 + u, 0.6);
        for (let k = 0; k < 12; k++) {
          c.fillStyle = k % 3 ? '#FFFFFF' : '#8CF0FF';
          c.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(e.time * 2 + k));
          circle(c, x0 + hash01(k + i * 7) * W, hz + hash01(k * 3 + i) * H, u * 0.03);
          c.fill();
        }
        c.globalAlpha = 1;
      } else if (p.kind === 'deep' || p.kind === 'glow') {
        drawGlow(c, p.lit, (x0 + x1) / 2, this.h + u * 0.3, W * 0.8 + u, 0.55);
        c.fillStyle = withAlpha(p.lit, 0.9);
        for (let k = 0; k < 5; k++) {
          const yy = this.h - ((e.time * (14 + k * 5) + k * 37) % H);
          circle(c, x0 + W * (0.15 + k * 0.17), yy, u * (0.035 + (k % 3) * 0.015));
          c.fill();
        }
      } else {
        const y = hz + u * 0.72,
          hot = p.kind === 'lava';
        if (hot) drawGlow(c, p.lit, (x0 + x1) / 2, y, W * 0.7 + u, 0.75 + e.pulse * 0.2);
        const wave = (o: number) => {
          c.beginPath();
          c.moveTo(x0 - u, this.h + 4);
          for (let X = x0 - u; X <= x1 + u; X += 4) c.lineTo(X, y + o + Math.sin((X / u) * 3.2 + e.time * (hot ? 1.2 : 2.2) + o) * u * 0.055);
          c.lineTo(x1 + u, this.h + 4);
          c.closePath();
        };
        wave(0);
        c.fillStyle = p.lit;
        c.fill();
        wave(u * 0.13);
        c.fillStyle = vGradient(
          c,
          y,
          this.h,
          hot
            ? [
                [0, '#FF5A1F'],
                [1, '#A81E1E'],
              ]
            : p.kind === 'syrup'
              ? [
                  [0, '#E8438C'],
                  [1, '#8F1F58'],
                ]
              : [
                  [0, '#2FA6E8'],
                  [1, '#155A9E'],
                ],
        );
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.65)';
        for (let k = 0; k < 2; k++) {
          const X = x0 + W * (0.25 + k * 0.4) + Math.sin(e.time + k) * u * 0.15;
          roundRect(c, X, y + u * 0.2, u * 0.36, u * 0.05, u * 0.025);
          c.fill();
        }
      }
      c.restore();
    }
  }
  private drawGround(c: Ctx, t: Theme, ground: Ground, left: number, right: number, sx: ToScreen, sy: ToScreen, e: ThemeEnv) {
    const u = this.unit,
      g = t.ground,
      top = sy(0),
      bottom = this.h + 40;
    if (top > bottom) return;
    for (const [from, to] of ground) {
      if (to < left || from > right) continue;
      const x0 = sx(Math.max(from, left - 2)),
        x1 = sx(Math.min(to, right + 2)),
        w = x1 - x0,
        i0 = Math.floor(Math.max(from, left)),
        i1 = Math.ceil(Math.min(to, right));
      const shape = () => roundRect(c, x0, top, w, bottom - top, u * 0.2);
      shape();
      c.fillStyle = vGradient(c, top, top + u * 2.8, [
        [0, g.body],
        [1, g.bodyDark],
      ]);
      c.fill();
      c.save();
      shape();
      c.clip();
      if (g.edge === 'neon') {
        c.strokeStyle = withAlpha(g.topDark, 0.45 + e.pulse * 0.35);
        c.lineWidth = Math.max(1, u * 0.035);
        c.beginPath();
        for (let i = i0; i <= i1; i++) {
          const X = sx(i);
          c.moveTo(X, top);
          c.lineTo(X + (X - this.w / 2) * 0.45, bottom);
        }
        for (let k = 1; k < 6; k++) {
          const y = top + u * 0.28 * k * k * 0.8 + u * 0.1;
          c.moveTo(x0, y);
          c.lineTo(x1, y);
        }
        c.stroke();
        c.fillStyle = vGradient(c, top, top + u * 1.6, [
          [0, withAlpha(g.top, 0.32)],
          [1, withAlpha(g.top, 0)],
        ]);
        c.fillRect(x0, top, w, u * 1.6);
      } else {
        // wavy strata, then buried treasures
        for (const [d, al] of [
          [1.05, 0.14],
          [1.75, 0.2],
        ]) {
          c.fillStyle = withAlpha(mix(g.bodyDark, '#000000', 0.15), al);
          c.beginPath();
          c.moveTo(x0, bottom);
          for (let X = x0; X <= x1 + 6; X += 6) {
            const q = (X - this.anchorX) / u + e.camX;
            c.lineTo(X, top + u * (d + Math.sin(q * 0.9 + d * 4) * 0.1 + Math.sin(q * 2.1) * 0.04));
          }
          c.lineTo(x1, bottom);
          c.fill();
        }
        for (let i = i0; i < i1; i++) {
          const r = hash01(i * 7 + 3),
            X = sx(i + 0.15 + r * 0.7),
            Y = top + u * (0.78 + hash01(i) * 1.1);
          if (X < x0 + u * 0.3 || X > x1 - u * 0.3) continue;
          bury(c, g.bury, X, Y, u, r, g);
        }
      }
      for (const [X, d] of [
        [x0, 1],
        [x1, -1],
      ])
        if (g.edge !== 'neon') {
          const gg = c.createLinearGradient(X, 0, X + d * u * 0.5, 0);
          gg.addColorStop(0, 'rgba(30,10,30,.28)');
          gg.addColorStop(1, 'rgba(30,10,30,0)');
          c.fillStyle = gg;
          c.fillRect(d > 0 ? X : X - u * 0.5, top, u * 0.5, bottom - top);
        }
      c.restore();
      this.drawEdge(c, g, x0, x1, top, i0, i1, sx, e);
      for (let i = i0; i < i1; i++) {
        const r = hash01(i * 31 + 7);
        if (i + 1 > to - 0.6 || i < from + 0.3) continue;
        t.deco(c, sx(i + 0.5), top, u, r, e);
      }
    }
  }
  private drawEdge(c: Ctx, g: Theme['ground'], x0: number, x1: number, top: number, i0: number, i1: number, sx: ToScreen, e: ThemeEnv) {
    const u = this.unit,
      w = x1 - x0,
      each = (n: number, fn: (x: number, r: number, i: number) => void, m = 0.12) => {
        for (let i = i0 * n; i < i1 * n; i++) {
          const X = sx((i + 0.5) / n);
          if (X > x0 + u * m && X < x1 - u * m) fn(X, hash01(i * 17 + 5), i);
        }
      };
    if (g.edge === 'neon') {
      c.fillStyle = withAlpha(g.top, 0.35 + e.pulse * 0.2);
      roundRect(c, x0, top - u * 0.12, w, u * 0.26, u * 0.13);
      c.fill();
      c.fillStyle = g.top;
      roundRect(c, x0, top - u * 0.05, w, u * 0.13, u * 0.065);
      c.fill();
      c.fillStyle = '#FFFFFF';
      roundRect(c, x0 + u * 0.06, top - u * 0.025, Math.max(0, w - u * 0.12), u * 0.045, u * 0.02);
      c.fill();
      return;
    }
    if (g.edge === 'cloud' || g.edge === 'snow') {
      const cl = g.edge === 'cloud';
      c.fillStyle = g.topDark;
      each(
        2,
        (X, r) => {
          circle(c, X, top + u * 0.14, u * (0.28 + r * 0.14));
          c.fill();
        },
        0.2,
      );
      roundRect(c, x0 - u * 0.04, top - u * 0.06, w + u * 0.08, u * 0.34, u * 0.16);
      c.fill();
      c.fillStyle = g.top;
      each(
        2,
        (X, r) => {
          circle(c, X + u * 0.03, top + u * 0.05, u * (0.24 + r * 0.12));
          c.fill();
        },
        0.2,
      );
      roundRect(c, x0 - u * 0.04, top - u * (cl ? 0.07 : 0.07), w + u * 0.08, u * 0.28, u * 0.14);
      c.fill();
      c.fillStyle = cl ? 'rgba(255,170,210,.35)' : 'rgba(120,180,240,.35)';
      each(1, (X, r) => {
        if (r > 0.4) {
          roundRect(c, X, top + u * 0.1, u * 0.3, u * 0.05, u * 0.025);
          c.fill();
        }
      });
      return;
    }
    const sand = g.edge === 'sand',
      fr = g.edge === 'frosting';
    c.fillStyle = g.topDark;
    roundRect(c, x0 - u * 0.03, top - u * 0.04, w + u * 0.06, u * 0.36, u * 0.15);
    c.fill();
    if (fr) {
      each(1, (X, r) => {
        const L = u * (0.36 + r * 0.5);
        roundRect(c, X - u * 0.15, top, u * 0.3, L + u * 0.06, u * 0.15);
        c.fill();
      });
    } else if (!sand)
      each(3, (X, r) => {
        c.beginPath();
        c.moveTo(X - u * 0.16, top + u * 0.24);
        c.quadraticCurveTo(X - u * 0.04, top + u * (0.4 + r * 0.2), X + u * 0.02, top + u * (0.46 + r * 0.22));
        c.quadraticCurveTo(X + u * 0.08, top + u * 0.36, X + u * 0.17, top + u * 0.24);
        c.fill();
      });
    c.fillStyle = g.top;
    roundRect(c, x0 - u * 0.03, top - u * 0.07, w + u * 0.06, u * (sand ? 0.28 : 0.27), u * 0.13);
    c.fill();
    if (fr)
      each(1, (X, r) => {
        const L = u * (0.34 + r * 0.5);
        roundRect(c, X - u * 0.13, top, u * 0.26, L, u * 0.13);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.9)';
        roundRect(c, X + u * 0.03, top + u * 0.1, u * 0.045, L * 0.5, u * 0.02);
        c.fill();
        c.fillStyle = g.top;
      });
    else if (!sand)
      each(3, (X, r) => {
        c.beginPath();
        c.moveTo(X - u * 0.15, top + u * 0.16);
        c.quadraticCurveTo(X - u * 0.02, top + u * 0.3, X + u * 0.02, top + u * (0.32 + r * 0.14));
        c.quadraticCurveTo(X + u * 0.09, top + u * 0.26, X + u * 0.16, top + u * 0.16);
        c.fill();
      });
    c.fillStyle = g.lit;
    c.globalAlpha = 0.8;
    roundRect(c, x0 + u * 0.06, top - u * 0.045, Math.max(0, w - u * 0.12), u * 0.06, u * 0.03);
    c.fill();
    c.globalAlpha = 1;
    if (fr) {
      const q = ['#FF4F9A', '#3CC9AE', '#FFC93D', '#9B7BFF'];
      each(3, (X, r, i) => {
        c.save();
        c.translate(X, top + u * (0.02 + r * 0.08));
        c.rotate(r * 6);
        c.fillStyle = q[i & 3];
        roundRect(c, -u * 0.07, -u * 0.025, u * 0.14, u * 0.05, u * 0.025);
        c.fill();
        c.restore();
      });
    }
    if (sand) {
      c.strokeStyle = g.topDark;
      c.lineWidth = u * 0.035;
      c.lineCap = 'round';
      each(1, (X, r) => {
        if (r > 0.3) {
          c.beginPath();
          c.moveTo(X - u * 0.26, top + u * 0.1);
          c.quadraticCurveTo(X, top + u * (0.02 + r * 0.06), X + u * 0.26, top + u * 0.1);
          c.stroke();
        }
      });
    }
  }
  private spikeSprite(t: Theme, h: number): HTMLCanvasElement {
    const u = this.unit,
      P = t.spike;
    return this.sprite(`spike:${t.id}:${h}`, u, u * h, (c: Ctx, w: number, H: number) => {
      const lw = Math.max(1.5, u * 0.06),
        K = P.kind;
      c.lineJoin = 'round';
      const path = () => {
        c.beginPath();
        if (K === 'crystal' || K === 'storm') {
          c.moveTo(w * 0.5, H * 0.04);
          c.lineTo(w * 0.68, H * 0.32);
          c.lineTo(w * 0.94, H * 0.97);
          c.lineTo(w * 0.06, H * 0.97);
          c.lineTo(w * 0.34, H * 0.36);
          c.closePath();
        } else {
          c.moveTo(w * 0.07, H * 0.97);
          c.quadraticCurveTo(w * 0.34, H * 0.6, w * 0.43, H * 0.1);
          c.quadraticCurveTo(w * 0.5, H * 0, w * 0.57, H * 0.1);
          c.quadraticCurveTo(w * 0.66, H * 0.6, w * 0.93, H * 0.97);
          c.closePath();
        }
      };
      path();
      const g = c.createLinearGradient(w * 0.15, 0, w * 0.85, H * 0.4);
      g.addColorStop(0, P.fillDark);
      g.addColorStop(0.55, P.fill);
      g.addColorStop(1, mix(P.fill, '#FFFFFF', 0.25));
      c.fillStyle = g;
      c.fill();
      c.save();
      path();
      c.clip();
      if (K === 'crystal' || K === 'storm') {
        c.fillStyle = 'rgba(255,255,255,.42)';
        c.beginPath();
        c.moveTo(w * 0.5, 0);
        c.lineTo(w * 0.68, H * 0.32);
        c.lineTo(w * 0.6, H);
        c.lineTo(w * 0.46, H * 0.42);
        c.fill();
        c.fillStyle = withAlpha(P.fillDark, 0.55);
        c.beginPath();
        c.moveTo(w * 0.34, H * 0.36);
        c.lineTo(w * 0.46, H * 0.42);
        c.lineTo(w * 0.36, H);
        c.lineTo(0, H);
        c.fill();
        c.fillStyle = P.tip;
        c.beginPath();
        c.moveTo(w * 0.5, 0);
        c.lineTo(w * 0.68, H * 0.32);
        c.lineTo(w * 0.46, H * 0.42);
        c.lineTo(w * 0.34, H * 0.36);
        c.fill();
      }
      if (K === 'storm') {
        c.fillStyle = '#FFE14F';
        c.strokeStyle = P.edge;
        c.lineWidth = w * 0.05;
        c.beginPath();
        c.moveTo(w * 0.56, H * 0.46);
        c.lineTo(w * 0.36, H * 0.72);
        c.lineTo(w * 0.5, H * 0.72);
        c.lineTo(w * 0.42, H * 0.94);
        c.lineTo(w * 0.66, H * 0.66);
        c.lineTo(w * 0.52, H * 0.66);
        c.closePath();
        c.stroke();
        c.fill();
      } else if (K === 'corn') {
        c.fillStyle = '#FF8A24';
        c.fillRect(0, 0, w, H);
        c.fillStyle = '#FFD23F';
        c.beginPath();
        c.moveTo(0, H * 0.7);
        c.quadraticCurveTo(w * 0.5, H * 0.82, w, H * 0.7);
        c.lineTo(w, H);
        c.lineTo(0, H);
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w, 0);
        c.lineTo(w, H * 0.36);
        c.quadraticCurveTo(w * 0.5, H * 0.48, 0, H * 0.36);
        c.fill();
        c.fillStyle = 'rgba(140,40,10,.18)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w * 0.46, 0);
        c.quadraticCurveTo(w * 0.4, H * 0.6, w * 0.3, H);
        c.lineTo(0, H);
        c.fill();
      } else if (K === 'shell') {
        c.fillStyle = withAlpha(P.tip, 0.85);
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          const y = H * (0.2 + k * 0.21);
          c.moveTo(0, y + H * 0.09);
          c.quadraticCurveTo(w * 0.5, y + H * 0.13, w, y - H * 0.04);
          c.lineTo(w, y + H * 0.03);
          c.quadraticCurveTo(w * 0.5, y + H * 0.19, 0, y + H * 0.14);
          c.fill();
        }
      } else if (K === 'thorn') {
        c.fillStyle = P.tip;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w, 0);
        c.lineTo(w, H * 0.22);
        c.quadraticCurveTo(w * 0.5, H * 0.34, 0, H * 0.22);
        c.fill();
        c.strokeStyle = withAlpha(P.fillDark, 0.6);
        c.lineWidth = w * 0.04;
        for (const k of [0.36, 0.64]) {
          c.beginPath();
          c.moveTo(w * 0.5, H * 0.2);
          c.quadraticCurveTo(w * 0.48, H * 0.6, w * k, H);
          c.stroke();
        }
      } else if (K === 'icicle') {
        c.fillStyle = 'rgba(255,255,255,.75)';
        c.beginPath();
        c.moveTo(w * 0.5, 0);
        c.quadraticCurveTo(w * 0.6, H * 0.5, w * 0.8, H);
        c.lineTo(w * 0.62, H);
        c.quadraticCurveTo(w * 0.52, H * 0.5, w * 0.5, 0);
        c.fill();
        c.fillStyle = '#FFFFFF';
        for (const X of [0.1, 0.36, 0.64, 0.9]) {
          circle(c, w * X, H * 1, w * 0.17);
          c.fill();
        }
      } else if (K === 'tooth') {
        c.fillStyle = withAlpha('#B87A50', 0.5);
        for (const y of [0.5, 0.66, 0.82]) {
          c.beginPath();
          c.moveTo(0, H * y);
          c.quadraticCurveTo(w * 0.3, H * (y + 0.06), w * 0.42, H * y);
          c.lineTo(w * 0.42, H * (y + 0.04));
          c.quadraticCurveTo(w * 0.3, H * (y + 0.1), 0, H * (y + 0.04));
          c.fill();
        }
      }
      if (K !== 'crystal' && K !== 'storm' && K !== 'icicle') {
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.lineCap = 'round';
        c.lineWidth = w * 0.05;
        c.beginPath();
        c.moveTo(w * 0.57, H * 0.24);
        c.quadraticCurveTo(w * 0.62, H * 0.5, w * 0.72, H * 0.72);
        c.stroke();
      }
      c.restore();
      path();
      c.lineWidth = lw;
      c.strokeStyle = P.edge;
      c.stroke();
      if (K === 'thorn')
        for (const d of [-1, 1]) {
          c.fillStyle = '#3FAE58';
          c.beginPath();
          c.moveTo(w * 0.5, H * 0.97);
          c.quadraticCurveTo(w * (0.5 + d * 0.16), H * 0.74, w * (0.5 + d * 0.42), H * 0.76);
          c.quadraticCurveTo(w * (0.5 + d * 0.36), H * 0.97, w * 0.5, H * 0.97);
          c.fill();
          c.lineWidth = lw * 0.6;
          c.stroke();
        }
    });
  }
  private starSprite(ghost: boolean): HTMLCanvasElement {
    const u = this.unit;
    return this.sprite(`star:${ghost}`, u * 1.3, u * 1.3, (c: Ctx, w: number) => {
      const m = w / 2,
        r = w * 0.36;
      c.lineJoin = 'round';
      const p = () => starPath(c, m, m + r * 0.06, r, r * 0.56);
      p();
      c.lineWidth = w * 0.2;
      c.strokeStyle = ghost ? '#6FA8DA' : '#C9650A';
      c.stroke();
      c.lineWidth = w * 0.12;
      c.strokeStyle = ghost ? '#CDEBFF' : '#FFC02E';
      c.stroke();
      const g = c.createRadialGradient(m + r * 0.3, m - r * 0.4, 1, m, m, r * 1.2);
      g.addColorStop(0, ghost ? '#FFFFFF' : '#FFFBC2');
      g.addColorStop(0.5, ghost ? '#D9F0FF' : '#FFE04A');
      g.addColorStop(1, ghost ? '#A9D3F2' : '#FFB01F');
      p();
      c.fillStyle = g;
      c.fill();
      if (ghost) return;
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineCap = 'round';
      c.lineWidth = r * 0.1;
      c.beginPath();
      c.moveTo(m + r * 0.14, m - r * 0.66);
      c.lineTo(m + r * 0.28, m - r * 0.34);
      c.stroke();
      c.fillStyle = '#7A3406';
      for (const d of [-1, 1]) {
        ellipse(c, m + d * r * 0.2, m + r * 0.06, r * 0.085, r * 0.12);
        c.fill();
      }
      c.fillStyle = '#FFFFFF';
      for (const d of [-1, 1]) {
        circle(c, m + d * r * 0.2 + r * 0.03, m + r * 0.01, r * 0.035);
        c.fill();
      }
      c.fillStyle = 'rgba(255,110,90,.6)';
      for (const d of [-1, 1]) {
        ellipse(c, m + d * r * 0.4, m + r * 0.2, r * 0.09, r * 0.055);
        c.fill();
      }
      c.strokeStyle = '#7A3406';
      c.lineWidth = r * 0.07;
      c.beginPath();
      c.arc(m, m + r * 0.15, r * 0.12, 0.2, Math.PI - 0.2);
      c.stroke();
    });
  }
  private drawBlock(c: Ctx, t: Theme, x: number, y: number, w: number, h: number, pulse: number) {
    const u = this.unit,
      b = t.block,
      r = u * 0.16,
      lw = Math.max(1.5, u * 0.06),
      nx = Math.max(1, Math.round(w / u)),
      ny = Math.max(1, Math.round(h / u));
    roundRect(c, x, y, w, h, r);
    c.fillStyle = vGradient(c, y, y + h, [
      [0, b.fill],
      [1, b.fillDark],
    ]);
    c.fill();
    c.save();
    roundRect(c, x, y, w, h, r);
    c.clip();
    const dk = withAlpha(b.edge, 0.4),
      lt = 'rgba(255,255,255,.38)';
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const X = x + i * u,
          Y = y + j * u,
          q = hash01(i * 5 + j * 11);
        if (b.kind === 'crate') {
          c.fillStyle = dk;
          c.fillRect(X, Y, u * 0.04, u);
          c.fillRect(X, Y + u * 0.62, u, u * 0.035);
          c.fillStyle = lt;
          c.fillRect(X + u * 0.06, Y + u * 0.3, u * 0.05, u * 0.3);
          c.fillStyle = dk;
          circle(c, X + u * 0.2, Y + u * 0.8, u * 0.05);
          c.fill();
          circle(c, X + u * 0.84, Y + u * 0.8, u * 0.05);
          c.fill();
          c.strokeStyle = withAlpha(b.edge, 0.22);
          c.lineWidth = u * 0.03;
          c.beginPath();
          c.moveTo(X + u * 0.2, Y + u * 0.48);
          c.quadraticCurveTo(X + u * 0.5, Y + u * (0.42 + q * 0.1), X + u * 0.86, Y + u * 0.48);
          c.stroke();
        } else if (b.kind === 'wafer') {
          c.fillStyle = withAlpha('#A9622A', 0.35);
          for (const k of [0, 0.5]) {
            c.fillRect(X + k * u, Y, u * 0.06, u);
            c.fillRect(X, Y + u * (k + 0.42), u, u * 0.06);
          }
          c.fillStyle = lt;
          for (const k of [0, 0.5]) c.fillRect(X + k * u + u * 0.06, Y, u * 0.03, u);
        } else if (b.kind === 'reef') {
          c.fillStyle = withAlpha('#FFFFFF', 0.2);
          for (const [a, d, s] of [
            [0.25, 0.5, 0.09],
            [0.6, 0.74, 0.12],
            [0.82, 0.44, 0.06],
          ]) {
            circle(c, X + a * u, Y + d * u, s * u);
            c.fill();
          }
          c.fillStyle = dk;
          for (const [a, d, s] of [
            [0.27, 0.52, 0.05],
            [0.62, 0.76, 0.07],
          ]) {
            circle(c, X + a * u, Y + d * u, s * u);
            c.fill();
          }
        } else if (b.kind === 'temple') {
          c.fillStyle = dk;
          c.fillRect(X, Y, u * 0.05, u);
          c.fillRect(X, Y, u, u * 0.05);
          c.fillStyle = lt;
          c.fillRect(X + u * 0.05, Y + u * 0.3, u * 0.05, u * 0.6);
          c.strokeStyle = withAlpha(b.edge, 0.5);
          c.lineWidth = u * 0.055;
          c.lineCap = 'round';
          const mx = X + u * 0.53,
            my = Y + u * 0.64;
          c.beginPath();
          if (i % 3 === 0) {
            c.arc(mx, my, u * 0.17, 0, 5.2);
            c.moveTo(mx + u * 0.05, my);
            c.arc(mx, my, u * 0.05, 0, 6.2);
          } else if (i % 3 === 1) {
            c.moveTo(mx - u * 0.18, my + u * 0.14);
            c.lineTo(mx, my - u * 0.14);
            c.lineTo(mx + u * 0.18, my + u * 0.14);
          } else {
            for (const d of [-1, 1]) {
              c.moveTo(mx + d * u * 0.12, my - u * 0.06);
              c.lineTo(mx + d * u * 0.12, my - u * 0.04);
            }
            c.moveTo(mx - u * 0.14, my + u * 0.1);
            c.quadraticCurveTo(mx, my + u * 0.2, mx + u * 0.14, my + u * 0.1);
          }
          c.stroke();
        } else if (b.kind === 'panel') {
          c.strokeStyle = withAlpha(i % 2 ? '#FF6BDD' : '#3CF2FF', 0.55 + pulse * 0.4);
          c.lineWidth = u * 0.04;
          roundRect(c, X + u * 0.18, Y + u * 0.34, u * 0.64, u * 0.5, u * 0.1);
          c.stroke();
          c.fillStyle = withAlpha(i % 2 ? '#FF6BDD' : '#3CF2FF', 0.25 + pulse * 0.4);
          roundRect(c, X + u * 0.28, Y + u * 0.44, u * 0.44, u * 0.3, u * 0.06);
          c.fill();
        } else if (b.kind === 'ice') {
          c.fillStyle = 'rgba(255,255,255,.5)';
          c.beginPath();
          c.moveTo(X + u * 0.6, Y + u * 0.3);
          c.lineTo(X + u * 0.8, Y + u * 0.3);
          c.lineTo(X + u * 0.4, Y + u);
          c.lineTo(X + u * 0.2, Y + u);
          c.fill();
          c.fillStyle = withAlpha(b.edge, 0.25);
          c.fillRect(X, Y, u * 0.04, u);
        } else if (b.kind === 'rock') {
          c.strokeStyle = dk;
          c.lineWidth = u * 0.045;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(X + u * (0.1 + q * 0.3), Y + u * 0.4);
          c.lineTo(X + u * (0.3 + q * 0.2), Y + u * 0.6);
          c.lineTo(X + u * (0.2 + q * 0.3), Y + u * 0.85);
          c.stroke();
          if (q > 0.55) {
            c.strokeStyle = 'rgba(255,240,215,.8)';
            c.beginPath();
            c.arc(X + u * 0.66, Y + u * 0.64, u * 0.14, 0, 4.6);
            c.arc(X + u * 0.68, Y + u * 0.62, u * 0.05, 4.6, 8);
            c.stroke();
          }
        } else {
          c.fillStyle = withAlpha(b.edge, 0.2);
          c.fillRect(X + (j % 2 ? u * 0.5 : 0), Y, u * 0.035, u * 0.5);
          c.fillRect(X, Y + u * 0.5, u, u * 0.035);
          c.fillRect(X + (j % 2 ? 0 : u * 0.5), Y + u * 0.5, u * 0.035, u * 0.5);
        }
      }
    c.fillStyle = withAlpha(b.edge, 0.2);
    c.fillRect(x, y, u * 0.12, h);
    c.fillRect(x, y + h - u * 0.1, w, u * 0.1);
    c.restore();
    roundRect(c, x, y, w, h, r);
    c.lineWidth = lw;
    c.strokeStyle = b.edge;
    c.stroke();
    if (b.kind !== 'panel') {
      const B = u * 0.27;
      c.fillStyle = b.topDark;
      roundRect(c, x - u * 0.05, y - u * 0.05, w + u * 0.1, B, u * 0.12);
      c.fill();
      for (let i = 0; i < w / (u * 0.4) - 0.3; i++) {
        const X = x + u * 0.2 + i * u * 0.4;
        ellipse(c, X, y + B - u * 0.06, u * 0.17, u * (0.1 + hash01(i * 3) * 0.12));
        c.fill();
      }
      c.fillStyle = b.top;
      roundRect(c, x - u * 0.05, y - u * 0.08, w + u * 0.1, B * 0.85, u * 0.11);
      c.fill();
      for (let i = 0; i < w / (u * 0.4) - 0.3; i++) {
        ellipse(c, x + u * 0.22 + i * u * 0.4, y + B - u * 0.14, u * 0.15, u * (0.07 + hash01(i * 3) * 0.1));
        c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,.6)';
      roundRect(c, x + u * 0.08, y - u * 0.04, w - u * 0.16, u * 0.055, u * 0.03);
      c.fill();
    } else {
      c.fillStyle = withAlpha(b.top, 0.4);
      roundRect(c, x, y - u * 0.12, w, u * 0.24, u * 0.12);
      c.fill();
      c.fillStyle = '#FFFFFF';
      roundRect(c, x, y - u * 0.03, w, u * 0.06, u * 0.03);
      c.fill();
    }
  }
  private drawPlatform(c: Ctx, t: Theme, x: number, y: number, w: number, pulse: number) {
    const u = this.unit,
      p = t.platform,
      h = u * 0.5,
      e = t.id === 'galaxy' ? '#FFFFFF' : t.ink;
    drawGlow(c, p.fill, x + w / 2, y + h / 2, w * 0.6, 0.3 + pulse * 0.25);
    if (t.id === 'galaxy' || t.id === 'ocean') {
      roundRect(c, x, y, w, h, h / 2);
      c.fillStyle = vGradient(c, y, y + h, [
        [0, mix(p.fill, '#FFFFFF', 0.45)],
        [1, mix(p.fill, t.id === 'ocean' ? '#3FB0D0' : '#1A50C0', 0.55)],
      ]);
      c.fill();
      c.lineWidth = Math.max(1.5, u * 0.06);
      c.strokeStyle = t.id === 'ocean' ? '#0E5A8A' : e;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)';
      roundRect(c, x + h * 0.4, y + h * 0.14, w - h * 1.6, h * 0.16, h * 0.08);
      c.fill();
      for (let i = 0; i < 3; i++) {
        c.fillStyle = withAlpha('#FFFFFF', 0.5);
        circle(c, x + w * (0.25 + i * 0.25), y + h * 0.64, u * 0.07);
        c.fill();
      }
      return;
    }
    const n = Math.max(2, Math.round(w / (u * 0.7))),
      P = (g: number, col: string) => {
        c.fillStyle = col;
        roundRect(c, x - g, y - g, w + g * 2, h * 0.62 + g * 2, h * 0.3 + g);
        c.fill();
        for (let i = 0; i < n; i++) {
          circle(c, x + ((i + 0.5) * w) / n, y + h * 0.48, (w / n) * 0.52 + g);
          c.fill();
        }
      };
    P(u * 0.06, e);
    P(0, mix(p.fill, p.edge, 0.45));
    c.fillStyle = p.fill;
    roundRect(c, x + u * 0.04, y, w - u * 0.08, h * 0.5, h * 0.25);
    c.fill();
    for (let i = 0; i < n; i++) {
      circle(c, x + ((i + 0.55) * w) / n, y + h * 0.34, (w / n) * 0.4);
      c.fill();
    }
  }
  private drawPad(c: Ctx, t: Theme, x: number, y: number, squash: number, pulse: number) {
    const u = this.unit,
      p = t.pad,
      q = 1 - squash * 0.4,
      e = t.id === 'galaxy' ? '#1A0B45' : t.ink,
      lw = Math.max(1.5, u * 0.055);
    drawGlow(c, p.cap, x, y - u * 0.3, u * (0.85 + pulse * 0.2), 0.45);
    c.lineWidth = lw;
    c.strokeStyle = e;
    c.lineJoin = 'round';
    c.fillStyle = p.stem;
    c.beginPath();
    c.moveTo(x - u * 0.2, y);
    c.quadraticCurveTo(x - u * 0.12, y - u * 0.2 * q, x - u * 0.15, y - u * 0.36 * q);
    c.lineTo(x + u * 0.15, y - u * 0.36 * q);
    c.quadraticCurveTo(x + u * 0.12, y - u * 0.2 * q, x + u * 0.2, y);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(120,70,30,.22)';
    c.fillRect(x - u * 0.13, y - u * 0.34 * q, u * 0.26, u * 0.09);
    const W = u * 0.5 * (1 + squash * 0.2),
      H = u * 0.4 * q,
      cy = y - u * 0.28 * q,
      cap = () => {
        c.beginPath();
        c.moveTo(x - W, cy);
        c.bezierCurveTo(x - W, cy - H * 1.3, x + W, cy - H * 1.3, x + W, cy);
        c.quadraticCurveTo(x, cy + u * 0.13, x - W, cy);
        c.closePath();
      };
    cap();
    c.fillStyle = mix(p.cap, e, 0.28);
    c.fill();
    c.save();
    cap();
    c.clip();
    c.fillStyle = p.cap;
    ellipse(c, x + W * 0.12, cy - H * 0.42, W * 1.02, H * 0.78);
    c.fill();
    c.fillStyle = p.spots;
    for (const [a, b, r] of [
      [-0.5, -0.34, 0.15],
      [0.02, -0.7, 0.2],
      [0.56, -0.36, 0.14],
      [0.2, -0.12, 0.08],
    ]) {
      ellipse(c, x + a * W, cy + b * H, r * W, r * W * 0.8);
      c.fill();
    }
    c.restore();
    cap();
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineCap = 'round';
    c.lineWidth = u * 0.05;
    c.beginPath();
    c.arc(x, cy, W * 0.74, -1.02, -0.62);
    c.stroke();
    c.strokeStyle = withAlpha('#FFFFFF', 0.35 + pulse * 0.6);
    c.lineWidth = u * 0.06;
    for (let i = 0; i < 2; i++) {
      const yy = cy - H - u * (0.16 + i * 0.17 + pulse * 0.06);
      c.beginPath();
      c.moveTo(x - u * 0.13, yy + u * 0.08);
      c.lineTo(x, yy);
      c.lineTo(x + u * 0.13, yy + u * 0.08);
      c.stroke();
    }
  }
  private drawOrb(c: Ctx, x: number, y: number, pulse: number, time: number, hit: number, used: boolean) {
    const u = this.unit,
      r = u * (0.4 + pulse * 0.04 + hit * 0.3);
    drawGlow(c, '#FFE98A', x, y, r * 2.8, used ? 0.25 : 0.75 + pulse * 0.25);
    c.globalAlpha = used ? 0.5 : 1;
    c.fillStyle = 'rgba(255,255,255,.28)';
    circle(c, x, y, r);
    c.fill();
    for (const [w, q] of [
      [0.24, '#A85A08'],
      [0.16, '#FFC02E'],
      [0.06, '#FFF3B0'],
    ] as Array<[number, string]>) {
      c.strokeStyle = q;
      c.lineWidth = u * w;
      circle(c, x, y, r);
      c.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const a = time * 1.6 + (i * TAU) / 4,
        X = x + Math.cos(a) * r,
        Y = y + Math.sin(a) * r;
      c.lineJoin = 'round';
      starPath(c, X, Y, u * 0.12, u * 0.06);
      c.strokeStyle = '#A85A08';
      c.lineWidth = u * 0.07;
      c.stroke();
      c.fillStyle = '#FFFFFF';
      c.fill();
    }
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = u * 0.08;
    c.lineCap = 'round';
    const k = u * (0.02 + pulse * 0.05);
    c.beginPath();
    c.moveTo(x - u * 0.13, y + u * 0.06 - k);
    c.lineTo(x, y - u * 0.09 - k);
    c.lineTo(x + u * 0.13, y + u * 0.06 - k);
    c.stroke();
    c.globalAlpha = 1;
  }
  private drawFinish(c: Ctx, t: Theme, x: number, gy: number, pulse: number, time: number) {
    const u = this.unit,
      h = u * 3.9,
      w = u * 2.7,
      Q = ['#FF4F7E', '#FFC23D', '#3DD9C9', '#9B7BFF'],
      ink = '#2B1E5C';
    drawGlow(c, t.glow, x, gy - h * 0.5, u * (3.2 + pulse * 0.6), 0.55);
    c.fillStyle = vGradient(c, gy - h, gy, [
      [0, withAlpha(t.glow, 0.05)],
      [1, withAlpha(t.glow, 0.4 + pulse * 0.2)],
    ]);
    c.fillRect(x - w / 2, gy - h, w, h);
    const arch = (lw: number, st: string) => {
      c.strokeStyle = st;
      c.lineWidth = lw;
      c.lineCap = 'butt';
      c.beginPath();
      c.moveTo(x - w / 2, gy);
      c.lineTo(x - w / 2, gy - h * 0.72);
      c.bezierCurveTo(x - w / 2, gy - h * 1.12, x + w / 2, gy - h * 1.12, x + w / 2, gy - h * 0.72);
      c.lineTo(x + w / 2, gy);
      c.stroke();
    };
    arch(u * 0.5, ink);
    arch(u * 0.39, '#FFFFFF');
    c.setLineDash([u * 0.42, u * 0.42]);
    arch(u * 0.39, '#FF4F7E');
    c.setLineDash([]);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.08 + i * 0.105),
        X = x + Math.cos(a) * w * 0.62,
        Y = gy - h * 0.72 + Math.sin(a) * h * 0.36 + Math.sin(time * 2 + i) * 2;
      c.fillStyle = ink;
      circle(c, X, Y, u * 0.33);
      c.fill();
      c.fillStyle = Q[i % 4];
      circle(c, X, Y, u * 0.28);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)';
      ellipse(c, X + u * 0.08, Y - u * 0.1, u * 0.08, u * 0.05, 0.6);
      c.fill();
    }
    c.save();
    c.translate(x, gy - h * 0.8);
    roundRect(c, -w * 0.56, -u * 0.4, w * 1.12, u * 0.8, u * 0.24);
    c.fillStyle = '#FFD23F';
    c.fill();
    c.lineWidth = u * 0.07;
    c.strokeStyle = ink;
    c.stroke();
    c.fillStyle = ink;
    c.font = `700 ${Math.round(u * 0.48)}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('FINISH', 0, u * 0.03);
    c.restore();
  }

  // ---- Level objects ----------------------------------------------------------

  private drawObjects(
    ctx: Ctx,
    f: Frame,
    world: World,
    left: number,
    right: number,
    sx: (x: number) => number,
    sy: (y: number) => number,
    pulse: number,
  ) {
    const u = this.unit;
    const theme = f.theme;
    const level = world.level;
    const beat = f.beat;

    for (const o of level.objects) {
      if (o.type !== 'sign' || o.x < left - 6 || o.x > right) continue;
      this.drawSign(ctx, theme, sx(o.x), sy(0), o.text);
    }

    // Checkpoints (Easy Mode)
    if (world.rules.checkpoints) {
      level.checkpoints.forEach((cx, i) => {
        if (cx < left || cx > right) return;
        this.drawFlag(ctx, sx(cx), sy(0), i <= f.checkpointReached, f.time);
      });
    }

    // Finish gate
    if (level.length > left - 4 && level.length < right + 4) this.drawFinish(ctx, theme, sx(level.length), sy(0), pulse, f.time);

    for (const s of world.solids) {
      if (s.x > right || s.x + s.w < left || s.height > 50) continue;
      const top = world.solidTop(s, beat);
      if (s.mover) this.drawPlatform(ctx, theme, sx(s.x), sy(top), s.w * u, pulse);
      else this.drawBlock(ctx, theme, sx(s.x), sy(top), s.w * u, s.height * u, pulse);
    }

    for (const sp of world.spikes) {
      if (sp.x > right || sp.x < left - 1) continue;
      const spr = this.spikeSprite(theme, sp.h);
      const x = sx(sp.x);
      const y = sy(sp.y + sp.h);
      if (theme.id === 'galaxy') drawGlow(ctx, theme.spike.fill, x + u * 0.5, y + u * sp.h * 0.6, u * 0.9, 0.35 + pulse * 0.4);
      ctx.drawImage(spr, x, y, u, u * sp.h);
    }

    world.pads.forEach((p, i) => {
      if (p.x > right || p.x < left - 1) return;
      const hit = f.padHits.get(i);
      const k = hit !== undefined ? Math.max(0, 1 - (f.time - hit) * 4) : 0;
      this.drawPad(ctx, theme, sx(p.x + 0.5), sy(p.y), k, pulse);
    });

    world.orbs.forEach((o, i) => {
      if (o.x > right || o.x < left - 1) return;
      const hit = f.orbHits.get(i);
      const k = hit !== undefined ? Math.max(0, 1 - (f.time - hit) * 3) : 0;
      this.drawOrb(ctx, sx(o.x), sy(o.y), pulse, f.time, k, hit !== undefined);
    });

    world.bobbers.forEach((b) => {
      if (b.x > right + 1 || b.x < left - 1) return;
      ctx.save();
      ctx.translate(sx(b.x), sy(world.bobberY(b, beat)));
      drawCreature(ctx, theme.bobber, b.r * u, f.time, beat);
      ctx.restore();
    });

    for (const r of world.rides) {
      if (r.x > right + 1 || r.until < left || world.x >= r.x) continue;
      drawRideCloud(ctx, sx(r.x + 0.5), sy(0.2) + Math.sin(f.time * 2.5) * u * 0.06, u);
    }
    world.parasols.forEach((p, i) => {
      if (p.x > right + 1 || p.x < left - 1 || i === world.state.lastParasol) return;
      drawGlow(ctx, '#FFFFFF', sx(p.x), sy(p.y), u * 1.3, 0.6);
      drawParasol(ctx, sx(p.x), sy(p.y - 0.1) + Math.sin(f.time * 3) * u * 0.07, u * 0.62, 1, f.time);
    });
    world.bubbles.forEach((b, i) => {
      if (b.x > right + 1 || b.x < left - 1 || i === world.state.lastBubble) return;
      drawBubble(ctx, sx(b.x), sy(b.y + Math.sin(f.time * 3) * 0.08), u * 0.55, true);
    });
    world.sparks.forEach((p, i) => {
      if (p.x > right || p.x < left || f.sparkHits.has(i)) return;
      drawSpark(ctx, sx(p.x), sy(p.y), u * (0.2 + pulse * 0.03), f.time + i);
    });

    const runStars = world.state.stars;
    world.stars.forEach((s, i) => {
      if (s.x > right || s.x < left - 1 || runStars & (1 << i)) return;
      const ghost = (f.ghostStars & (1 << i)) !== 0;
      const bobY = Math.sin(f.time * 3 + i) * 0.1;
      const x = sx(s.x);
      const y = sy(s.y + bobY);
      const size = u * (0.62 + pulse * 0.06);
      drawGlow(ctx, ghost ? '#BFE6FF' : '#FFE14F', x, y, size * 2.2, ghost ? 0.4 : 0.8);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(f.time * 2 + i) * 0.15);
      ctx.globalAlpha = ghost ? 0.55 : 1;
      const spr = this.starSprite(ghost);
      ctx.drawImage(spr, -size, -size, size * 2, size * 2);
      ctx.restore();
    });
  }

  private drawSign(ctx: Ctx, theme: Theme, x: number, groundY: number, text: string) {
    const u = this.unit;
    const neon = theme.id === 'galaxy';
    ctx.font = `600 ${Math.round(u * 0.38)}px ${FONT}`;
    const tw = ctx.measureText(text).width;
    const bw = tw + u * 0.6;
    const bh = u * 0.8;
    const by = groundY - u * 1.9;
    ctx.fillStyle = neon ? '#3CF2FF' : '#8A5A2B';
    roundRect(ctx, x - u * 0.07, by + bh - u * 0.1, u * 0.14, groundY - by - bh + u * 0.1, u * 0.05);
    ctx.fill();
    roundRect(ctx, x - bw / 2, by, bw, bh, u * 0.2);
    ctx.fillStyle = neon ? 'rgba(26,11,69,0.85)' : '#FFF4DC';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.strokeStyle = neon ? '#3CF2FF' : '#8A5A2B';
    ctx.stroke();
    ctx.fillStyle = neon ? '#FFFFFF' : '#5A3A1A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, by + bh / 2 + u * 0.02);
  }

  private drawFlag(ctx: Ctx, x: number, groundY: number, reached: boolean, time: number) {
    const u = this.unit;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x - u * 0.05, groundY - u * 1.6, u * 0.1, u * 1.6, u * 0.05);
    ctx.fill();
    const wave = reached ? Math.sin(time * 6) * u * 0.06 : 0;
    ctx.fillStyle = reached ? '#2BD67B' : 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(x + u * 0.05, groundY - u * 1.58);
    ctx.quadraticCurveTo(x + u * 0.4, groundY - u * 1.5 + wave, x + u * 0.75, groundY - u * 1.35);
    ctx.lineTo(x + u * 0.05, groundY - u * 1.1);
    ctx.fill();
    if (reached) drawGlow(ctx, '#2BD67B', x + u * 0.3, groundY - u * 1.35, u * 0.8, 0.5);
  }

  // ---- HUD ----------------------------------------------------------------------

  private drawHud(ctx: Ctx, f: Frame, theme: Theme) {
    const hud = f.hud!;
    const s = this.safe;
    const top = s.top + 14;
    const scale = Math.max(0.8, Math.min(1.3, this.h / 420));
    if (hud.countdown) this.drawCountdown(ctx, hud.countdown, scale);
    if (hud.distance !== undefined) {
      this.drawDistance(ctx, hud, scale, top);
      this.drawTitle(ctx, f, scale);
      return;
    }
    // Progress bar (centred, clear of the hub's pause button in the top-left)
    const barW = Math.min(this.w * 0.36, 340 * scale);
    const barH = 14 * scale;
    const bx = Math.max(s.left + 90, (this.w - barW) / 2);
    roundRect(ctx, bx, top + 6 * scale, barW, barH, barH / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    const fillW = Math.max(barH, barW * hud.progress);
    roundRect(ctx, bx, top + 6 * scale, fillW, barH, barH / 2);
    ctx.fillStyle = vGradient(ctx, top, top + barH + 6 * scale, [
      [0, mix(theme.accent, '#FFFFFF', 0.35)],
      [1, theme.accent],
    ]);
    ctx.fill();
    ctx.font = `700 ${Math.round(13 * scale)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${Math.floor(hud.progress * 100)}%`, bx + barW / 2, top + 6 * scale + barH / 2 + 1);
    if (hud.easy) {
      ctx.font = `600 ${Math.round(12 * scale)}px ${FONT}`;
      ctx.fillText('🐢 Easy Mode', bx + barW / 2, top + 6 * scale + barH + 12 * scale);
    }

    // Stars (top right)
    const size = 17 * scale;
    for (let i = 0; i < 3; i++) {
      const cx = this.w - s.right - 24 * scale - (2 - i) * size * 2.3;
      const cy = top + 14 * scale;
      const got = (hud.stars & (1 << i)) !== 0;
      const popT = got ? f.time - hud.starPopAt[i] : 99;
      const pop = popT < 0.5 ? 1 + Math.sin((popT / 0.5) * Math.PI) * 0.6 : 1;
      starPath(ctx, cx, cy, size * pop, size * 0.5 * pop);
      ctx.lineJoin = 'round';
      ctx.fillStyle = got ? '#FFD23F' : 'rgba(0,0,0,0.22)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = got ? '#FFFFFF' : 'rgba(255,255,255,0.75)';
      ctx.stroke();
      if (got && popT < 0.5) drawGlow(ctx, '#FFE14F', cx, cy, size * 3, 1 - popT * 2);
    }

    this.drawTitle(ctx, f, scale);
  }

  /** Endless Hop: how far so far, and the distance to beat. */
  private drawDistance(ctx: Ctx, hud: HudState, scale: number, top: number) {
    const beaten = !!hud.best && (hud.distance ?? 0) > hud.best;
    const x = this.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2B1E5C';
    ctx.lineWidth = 6 * scale;
    ctx.font = `700 ${Math.round(32 * scale)}px ${FONT}`;
    const text = `${hud.distance} m`;
    ctx.strokeText(text, x, top + 14 * scale);
    ctx.fillStyle = beaten ? '#FFD23F' : '#FFFFFF';
    ctx.fillText(text, x, top + 14 * scale);
    const note = beaten ? 'New best!' : hud.best ? `Best ${hud.best} m` : '';
    if (!note) return;
    ctx.font = `600 ${Math.round(14 * scale)}px ${FONT}`;
    ctx.lineWidth = 4 * scale;
    ctx.strokeText(note, x, top + 38 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(note, x, top + 38 * scale);
  }

  private drawCountdown(ctx: Ctx, text: string, scale: number) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `700 ${Math.round((text.length > 1 ? 46 : 84) * scale)}px ${FONT}`;
    ctx.strokeStyle = '#2B1E5C';
    ctx.lineWidth = 12 * scale;
    ctx.strokeText(text, this.w / 2, this.h * 0.42);
    ctx.fillStyle = '#FFD23F';
    ctx.fillText(text, this.w / 2, this.h * 0.42);
  }

  /** World name banner for the first moments of a run (and of each world in Endless Hop). */
  private drawTitle(ctx: Ctx, f: Frame, scale: number) {
    const hud = f.hud!;
    const t = hud.runTime;
    if (!hud.countdown && t >= 0 && t < 2.4 && (hud.attempt <= 1 || hud.distance !== undefined)) {
      const a = Math.min(1, t * 4) * Math.min(1, (2.4 - t) * 2);
      ctx.globalAlpha = a;
      ctx.font = `700 ${Math.round(34 * scale)}px ${FONT}`;
      ctx.lineWidth = 6 * scale;
      ctx.strokeStyle = 'rgba(43,30,92,0.55)';
      ctx.lineJoin = 'round';
      const y = this.h * 0.3 - (1 - Math.min(1, t * 3)) * 20;
      ctx.strokeText(hud.levelName, this.w / 2, y);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(hud.levelName, this.w / 2, y);
      ctx.globalAlpha = 1;
    }
  }
}

function bury(c: Ctx, kind: BuriedStyle, x: number, y: number, u: number, r: number, g: Theme['ground']) {
  const pebble = (q = g.speck) => {
    c.fillStyle = withAlpha(mix(g.bodyDark, '#000000', 0.2), 0.5);
    ellipse(c, x, y + u * 0.02, u * (0.08 + r * 0.07), u * (0.06 + r * 0.04));
    c.fill();
    c.fillStyle = q;
    ellipse(c, x + u * 0.01, y, u * (0.07 + r * 0.06), u * (0.05 + r * 0.035));
    c.fill();
  };
  if (r < 0.62 || kind === 'circuit' || kind === 'none') {
    if (kind !== 'none') pebble();
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate((r - 0.8) * 3);
  c.lineCap = 'round';
  const s = u * 0.2;
  if (kind === 'bones' || kind === 'fossils') {
    if (kind === 'fossils' && r > 0.84) {
      c.strokeStyle = '#FFE3C4';
      c.lineWidth = u * 0.06;
      c.beginPath();
      for (let a = 0; a < 11; a += 0.3) {
        const q = a * u * 0.023;
        a ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(0, 0);
      }
      c.stroke();
    } else {
      c.fillStyle = '#F5E6CC';
      c.fillRect(-s, -s * 0.22, s * 2, s * 0.44);
      for (const d of [-1, 1])
        for (const e of [-1, 1]) {
          circle(c, d * s, e * s * 0.28, s * 0.32);
          c.fill();
        }
    }
  } else if (kind === 'cake') {
    c.fillStyle = r > 0.8 ? '#FF6FAE' : '#FFF1D8';
    c.beginPath();
    c.moveTo(0, s * 0.9);
    c.bezierCurveTo(-s * 1.5, 0, -s * 0.8, -s, 0, -s * 0.3);
    c.bezierCurveTo(s * 0.8, -s, s * 1.5, 0, 0, s * 0.9);
    c.fill();
  } else if (kind === 'shells') {
    c.strokeStyle = '#FFF8E6';
    c.lineWidth = u * 0.05;
    c.beginPath();
    for (let a = 0; a < 9; a += 0.3) {
      const q = a * u * 0.024;
      a ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(0, 0);
    }
    c.stroke();
  } else if (kind === 'ice') {
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath();
    c.moveTo(-s, 0);
    c.lineTo(-s * 0.2, -s * 0.8);
    c.lineTo(s, -s * 0.2);
    c.lineTo(s * 0.3, s * 0.7);
    c.fill();
  } else {
    c.strokeStyle = '#E8C08A';
    c.lineWidth = u * 0.045;
    c.beginPath();
    c.moveTo(0, -s * 1.4);
    c.quadraticCurveTo(s * 0.4, 0, -s * 0.2, s * 1.2);
    c.moveTo(s * 0.1, -s * 0.2);
    c.quadraticCurveTo(s * 0.8, 0.2 * s, s, s * 0.9);
    c.stroke();
  }
  c.restore();
}

/** Renders a small preview picture of a level, for the level select cards. */
export function renderThumbnail(
  level: LevelDef,
  world: World,
  theme: Theme,
  width: number,
  height: number,
  pip: PipAnimator,
  skin: Skin,
  particles: Particles,
): string | null {
  try {
    const canvas = createCanvas(width, height);
    const r = new Renderer(canvas);
    r.resize(width, height, 1);
    const star = world.stars[0];
    const camX = star ? star.x - 2 : level.length * 0.2;
    r.draw({
      theme,
      skin,
      pip,
      particles,
      time: 0.4,
      beat: 0.2,
      camX,
      camY: 0,
      playerX: camX - 1,
      playerY: 0,
      reduced: true,
      shakeX: 0,
      shakeY: 0,
      world,
      ghostStars: 0,
      padHits: new Map(),
      orbHits: new Map(),
      checkpointReached: -1,
      hud: null,
      sparkHits: new Set(),
      hat: '',
      parasol: 0,
      flash: 0,
    });
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
