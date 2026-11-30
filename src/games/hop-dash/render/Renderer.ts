import type { LevelDef } from '../engine/types';
import type { World } from '../engine/world';
import { drawPip, type PipAnimator, type Skin } from './character';
import { circle, createCanvas, drawGlow, ellipse, FONT, hash01, mix, roundRect, starPath, vGradient, withAlpha, type Ctx } from './draw';
import type { Particles } from './particles';
import type { Theme, ThemeEnv } from './themes';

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
  /** 0..1 white flash (star collected, level complete). */
  flash: number;
  /** Draw Pip bigger (menus). */
  pipScale?: number;
}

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
  private theme: Theme | null = null;
  private layerTiles: Array<{ canvas: HTMLCanvasElement; parallax: number }> = [];
  private sprites = new Map<string, HTMLCanvasElement>();
  private skyGradient: CanvasGradient | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
  }

  resize(w: number, h: number, dpr: number): void {
    // Cap the backing store on very dense screens: sharper than needed costs battery.
    this.dpr = Math.min(dpr, w * dpr > 2200 ? 2200 / w : dpr, 2.5);
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.unit = unitFor(this.w, this.h);
    this.invalidate();
  }

  setTheme(theme: Theme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.invalidate();
  }

  private invalidate() {
    this.layerTiles = [];
    this.sprites.clear();
    this.skyGradient = null;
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

  private ensureCaches(theme: Theme) {
    if (this.layerTiles.length) return;
    const lw = Math.ceil(this.w);
    const lh = Math.ceil(this.h);
    this.layerTiles = theme.layers.map((layer) => {
      const canvas = createCanvas(lw, lh);
      const g = canvas.getContext('2d');
      if (g) layer.paint(g, lw, lh, this.horizonBase, this.unit);
      return { canvas, parallax: layer.parallax };
    });
    this.skyGradient = vGradient(this.ctx, 0, this.h, theme.sky);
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
    const ctx = this.ctx;
    const theme = f.theme;
    this.setTheme(theme);
    this.ensureCaches(theme);
    const u = this.unit;
    const pulse = beatPulse(f.beat) * (f.reduced ? 0.4 : 1);
    const camX = f.camX;
    const camY = f.camY;
    const horizon = this.horizonBase + camY * u;
    const sx = (x: number) => this.anchorX + (x - camX) * u;
    const sy = (y: number) => horizon - y * u;
    const env: ThemeEnv = { w: this.w, h: this.h, horizon, unit: u, time: f.time, beat: f.beat, pulse, camX, camY, reduced: f.reduced };

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.skyGradient ?? theme.sky[0][1];
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.translate(f.shakeX, f.shakeY);

    theme.backdrop(ctx, env);
    for (const layer of this.layerTiles) {
      const tw = layer.canvas.width;
      const off = (((camX * u * layer.parallax) % tw) + tw) % tw;
      const dy = camY * u * layer.parallax;
      ctx.drawImage(layer.canvas, -off, dy, tw, layer.canvas.height);
      ctx.drawImage(layer.canvas, tw - off, dy, tw, layer.canvas.height);
    }
    theme.ambient(ctx, env);

    // Beat glow along the horizon
    if (pulse > 0.05) {
      ctx.fillStyle = vGradient(ctx, horizon - u * 3, horizon, [
        [0, withAlpha(theme.glow, 0)],
        [1, withAlpha(theme.glow, 0.18 * pulse)],
      ]);
      ctx.fillRect(0, horizon - u * 3, this.w, u * 3);
    }

    // Gaps read as deep holes: shade everything below the ground line before drawing ground.
    if (horizon < this.h) {
      ctx.fillStyle = vGradient(ctx, horizon, this.h, [
        [0, mix(theme.ground.bodyDark, '#000000', 0.25)],
        [1, mix(theme.ground.bodyDark, '#000000', 0.6)],
      ]);
      ctx.fillRect(0, horizon, this.w, this.h - horizon);
    }

    const left = camX - this.anchorX / u - 2;
    const right = camX + this.tilesAhead + 2;
    const world = f.world;
    if (world) {
      this.drawGround(ctx, theme, world.level.ground, left, right, sx, sy, env);
      this.drawObjects(ctx, f, world, left, right, sx, sy, env, pulse);
    } else {
      this.drawGround(ctx, theme, [[left - 10, right + 10]], left, right, sx, sy, env);
    }

    f.particles.draw(ctx, sx, sy, u);
    drawPip(ctx, sx(f.playerX + 0.5), sy(f.playerY), u * (f.pipScale ?? 1), f.pip, f.skin, f.time);
    ctx.restore();

    if (f.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${f.flash * 0.5})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (f.hud) this.drawHud(ctx, f, theme);
  }

  // ---- Ground ---------------------------------------------------------------

  private drawGround(
    ctx: Ctx,
    theme: Theme,
    ground: ReadonlyArray<readonly [number, number]>,
    left: number,
    right: number,
    sx: (x: number) => number,
    sy: (y: number) => number,
    env: ThemeEnv,
  ) {
    const u = this.unit;
    const g = theme.ground;
    const top = sy(0);
    const bottom = this.h + 40;
    if (top > bottom) return;
    const body = vGradient(ctx, top, top + u * 4, [
      [0, g.body],
      [1, g.bodyDark],
    ]);
    for (const [from, to] of ground) {
      if (to < left || from > right) continue;
      const x0 = sx(Math.max(from, left - 2));
      const x1 = sx(Math.min(to, right + 2));
      const w = x1 - x0;
      ctx.fillStyle = body;
      roundRect(ctx, x0, top, w, bottom - top, u * 0.22);
      ctx.fill();

      // Specks / pattern
      const i0 = Math.ceil(Math.max(from, left));
      const i1 = Math.floor(Math.min(to, right));
      if (g.edge === 'neon') {
        ctx.strokeStyle = withAlpha(g.top, 0.35 + env.pulse * 0.3);
        ctx.lineWidth = Math.max(1, u * 0.03);
        ctx.beginPath();
        for (let i = i0; i <= i1; i++) {
          if (i % 2) continue;
          ctx.moveTo(sx(i), top);
          ctx.lineTo(sx(i) + (sx(i) - this.anchorX) * 0.4, bottom);
        }
        for (let k = 1; k < 6; k++) {
          const yy = top + u * 0.35 * k * k;
          if (yy > bottom) break;
          ctx.moveTo(x0, yy);
          ctx.lineTo(x1, yy);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = g.speck;
        for (let i = i0; i <= i1; i++) {
          const r = hash01(i * 7 + 3);
          circle(ctx, sx(i + r), top + u * (0.7 + hash01(i) * 1.6), u * (0.05 + r * 0.06));
          ctx.fill();
        }
      }

      // Top edge
      const band = u * 0.26;
      switch (g.edge) {
        case 'grass':
        case 'moss': {
          ctx.fillStyle = g.topDark;
          roundRect(ctx, x0, top - u * 0.04, w, band + u * 0.08, u * 0.14);
          ctx.fill();
          ctx.fillStyle = g.top;
          roundRect(ctx, x0, top - u * 0.06, w, band, u * 0.13);
          ctx.fill();
          ctx.fillStyle = g.topDark;
          for (let i = i0 - 1; i <= i1; i++) {
            for (let k = 0; k < 2; k++) {
              const cx = sx(i + k * 0.5 + 0.25);
              if (cx < x0 + u * 0.1 || cx > x1 - u * 0.1) continue;
              circle(ctx, cx, top + band - u * 0.02, u * 0.13);
              ctx.fill();
            }
          }
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          roundRect(ctx, x0 + u * 0.1, top - u * 0.03, Math.max(0, w - u * 0.2), u * 0.07, u * 0.04);
          ctx.fill();
          break;
        }
        case 'frosting': {
          ctx.fillStyle = g.topDark;
          roundRect(ctx, x0, top - u * 0.08, w, band + u * 0.04, u * 0.15);
          ctx.fill();
          ctx.fillStyle = g.top;
          roundRect(ctx, x0, top - u * 0.1, w, band, u * 0.14);
          ctx.fill();
          for (let i = i0 - 1; i <= i1; i++) {
            const r = hash01(i * 13);
            const cx = sx(i + r * 0.7 + 0.15);
            if (cx < x0 + u * 0.15 || cx > x1 - u * 0.15) continue;
            const len = u * (0.2 + r * 0.5);
            roundRect(ctx, cx - u * 0.12, top, u * 0.24, len, u * 0.12);
            ctx.fill();
          }
          const colors = ['#FF4F9A', '#55D6BE', '#FFD93D', '#9B7BFF'];
          for (let i = i0; i <= i1; i++) {
            ctx.fillStyle = colors[i & 3];
            const cx = sx(i + hash01(i * 3) * 0.8);
            roundRect(ctx, cx, top - u * 0.02, u * 0.12, u * 0.05, u * 0.025);
            ctx.fill();
          }
          break;
        }
        case 'sand': {
          ctx.fillStyle = g.top;
          roundRect(ctx, x0, top - u * 0.05, w, band, u * 0.12);
          ctx.fill();
          ctx.strokeStyle = g.topDark;
          ctx.lineWidth = u * 0.03;
          for (let i = i0; i <= i1; i++) {
            if (hash01(i * 5) > 0.5) continue;
            ctx.beginPath();
            ctx.arc(sx(i + 0.5), top + u * 0.55, u * 0.25, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
          }
          break;
        }
        case 'neon': {
          drawGlowLine(ctx, x0, x1, top, g.top, u, 0.6 + env.pulse * 0.4);
          break;
        }
      }

      // Ground decorations
      for (let i = i0; i < i1; i++) {
        const r = hash01(i * 31 + 7);
        if (i + 1 > to - 0.6 || i < from + 0.3) continue;
        theme.deco(ctx, sx(i + 0.5), top, u, r, env);
      }
    }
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
    env: ThemeEnv,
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
      this.drawOrb(ctx, theme, sx(o.x), sy(o.y), pulse, f.time, k, hit !== undefined);
    });

    world.bobbers.forEach((b) => {
      if (b.x > right + 1 || b.x < left - 1) return;
      this.drawBobber(ctx, theme, sx(b.x), sy(world.bobberY(b, beat)), b.r * u, f.time, beat);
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
    void env;
  }

  private spikeSprite(theme: Theme, h: number): HTMLCanvasElement {
    const u = this.unit;
    return this.sprite(`spike:${h}`, u, u * h, (g, w, hh) => {
      const c = theme.spike;
      const base = hh;
      const tipY = hh * 0.04;
      const pathFn = () => {
        g.beginPath();
        g.moveTo(w * 0.06, base);
        g.quadraticCurveTo(w * 0.04, base - hh * 0.06, w * 0.1, base - hh * 0.14);
        g.lineTo(w * 0.44, tipY + hh * 0.06);
        g.quadraticCurveTo(w * 0.5, tipY - hh * 0.02, w * 0.56, tipY + hh * 0.06);
        g.lineTo(w * 0.9, base - hh * 0.14);
        g.quadraticCurveTo(w * 0.96, base - hh * 0.06, w * 0.94, base);
        g.closePath();
      };
      pathFn();
      g.fillStyle = vGradient(g, 0, hh, [
        [0, c.fill],
        [1, c.fillDark],
      ]);
      g.fill();
      g.save();
      pathFn();
      g.clip();
      if (theme.id === 'candy') {
        g.fillStyle = '#FFD93D';
        g.fillRect(0, hh * 0.38, w, hh * 0.3);
        g.fillStyle = '#FFFFFF';
        g.fillRect(0, 0, w, hh * 0.38);
      } else {
        g.fillStyle = c.tip;
        g.beginPath();
        g.moveTo(w * 0.5, 0);
        g.lineTo(w * 0.66, hh * 0.32);
        g.lineTo(w * 0.34, hh * 0.32);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.moveTo(w * 0.46, hh * 0.15);
      g.lineTo(w * 0.24, base - hh * 0.12);
      g.lineTo(w * 0.34, base - hh * 0.12);
      g.closePath();
      g.fill();
      g.restore();
      pathFn();
      g.lineJoin = 'round';
      g.lineWidth = Math.max(1.5, u * 0.06);
      g.strokeStyle = c.edge;
      g.stroke();
    });
  }

  private starSprite(ghost: boolean): HTMLCanvasElement {
    const u = this.unit;
    return this.sprite(`star:${ghost}`, u * 1.3, u * 1.3, (g, w) => {
      const c = w / 2;
      const r = w * 0.44;
      starPath(g, c, c + r * 0.05, r, r * 0.5);
      g.lineJoin = 'round';
      g.fillStyle = ghost
        ? '#CDEBFF'
        : vGradient(g, c - r, c + r, [
            [0, '#FFF27A'],
            [0.6, '#FFC93D'],
            [1, '#FF9F1C'],
          ]);
      g.fill();
      g.lineWidth = w * 0.07;
      g.strokeStyle = ghost ? '#7FB8E6' : '#FFFFFF';
      g.stroke();
      if (!ghost) {
        g.fillStyle = 'rgba(255,255,255,0.6)';
        ellipse(g, c - r * 0.2, c - r * 0.2, r * 0.18, r * 0.1, -0.6);
        g.fill();
        // Cute face
        g.fillStyle = '#7A3E00';
        circle(g, c - r * 0.17, c + r * 0.05, r * 0.07);
        g.fill();
        circle(g, c + r * 0.17, c + r * 0.05, r * 0.07);
        g.fill();
        g.strokeStyle = '#7A3E00';
        g.lineWidth = r * 0.06;
        g.beginPath();
        g.arc(c, c + r * 0.12, r * 0.12, 0.3, Math.PI - 0.3);
        g.stroke();
      }
    });
  }

  private drawBlock(ctx: Ctx, theme: Theme, x: number, y: number, w: number, h: number, pulse: number) {
    const u = this.unit;
    const b = theme.block;
    const r = u * 0.18;
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = vGradient(ctx, y, y + h, [
      [0, b.fill],
      [1, b.fillDark],
    ]);
    ctx.fill();
    // Inner pattern
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < Math.floor(w / u); i++) {
      for (let j = 0; j < Math.max(1, Math.floor(h / u)); j++) {
        roundRect(ctx, x + i * u + u * 0.2, y + j * u + u * 0.4, u * 0.6, u * 0.4, u * 0.12);
        ctx.fill();
      }
    }
    // Top
    ctx.fillStyle = b.top;
    roundRect(ctx, x, y - u * 0.04, w, u * 0.24, u * 0.12);
    ctx.fill();
    if (theme.ground.edge === 'grass' || theme.ground.edge === 'moss' || theme.ground.edge === 'frosting') {
      for (let i = 0; i < w / (u * 0.5) - 0.5; i++) {
        circle(ctx, x + u * 0.25 + i * u * 0.5, y + u * 0.2, u * 0.11);
        ctx.fill();
      }
    }
    roundRect(ctx, x, y, w, h, r);
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.strokeStyle = theme.id === 'galaxy' ? withAlpha(b.edge, 0.6 + pulse * 0.4) : b.edge;
    ctx.stroke();
    if (theme.id === 'galaxy') drawGlowLine(ctx, x, x + w, y, b.edge, u, 0.4 + pulse * 0.5);
  }

  private drawPlatform(ctx: Ctx, theme: Theme, x: number, y: number, w: number, pulse: number) {
    const u = this.unit;
    const p = theme.platform;
    const h = u * 0.5;
    drawGlow(ctx, p.fill, x + w / 2, y + h / 2, w * 0.7, 0.35 + pulse * 0.3);
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = withAlpha(p.fill, 0.85);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.strokeStyle = p.edge;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    roundRect(ctx, x + h * 0.4, y + h * 0.15, w * 0.45, h * 0.18, h * 0.09);
    ctx.fill();
    if (theme.id === 'ocean') {
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        circle(ctx, x + w * (0.25 + i * 0.25), y + h + u * (0.2 + ((i * 0.37 + pulse * 0.1) % 0.4)), u * 0.07);
        ctx.stroke();
      }
    }
  }

  private drawPad(ctx: Ctx, theme: Theme, x: number, y: number, squash: number, pulse: number) {
    const u = this.unit;
    const p = theme.pad;
    const sq = 1 - squash * 0.35;
    drawGlow(ctx, p.cap, x, y - u * 0.3, u * (0.8 + pulse * 0.2), 0.5);
    ctx.fillStyle = p.stem;
    roundRect(ctx, x - u * 0.16, y - u * 0.32 * sq, u * 0.32, u * 0.32 * sq, u * 0.1);
    ctx.fill();
    ctx.strokeStyle = theme.ink === '#3CF2FF' ? '#1A0B45' : theme.ink;
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.stroke();
    ctx.fillStyle = p.cap;
    ctx.beginPath();
    ctx.ellipse(x, y - u * 0.3 * sq, u * 0.46 * (1 + squash * 0.2), u * 0.32 * sq, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.spots;
    for (const [dx, dy, r] of [
      [-0.2, -0.42, 0.08],
      [0.12, -0.5, 0.1],
      [0.28, -0.36, 0.06],
    ] as const) {
      circle(ctx, x + dx * u, y + dy * u * sq, r * u);
      ctx.fill();
    }
  }

  private drawOrb(ctx: Ctx, theme: Theme, x: number, y: number, pulse: number, time: number, hit: number, used: boolean) {
    const u = this.unit;
    const r = u * (0.42 + pulse * 0.05 + hit * 0.3);
    drawGlow(ctx, theme.glow, x, y, r * 2.6, used ? 0.3 : 0.7 + pulse * 0.3);
    ctx.lineWidth = u * 0.12;
    ctx.strokeStyle = used ? withAlpha('#FFFFFF', 0.5) : '#FFE14F';
    circle(ctx, x, y, r);
    ctx.stroke();
    ctx.lineWidth = u * 0.05;
    ctx.strokeStyle = '#FFFFFF';
    ctx.setLineDash([u * 0.12, u * 0.14]);
    ctx.lineDashOffset = -time * u * 0.8;
    circle(ctx, x, y, r * 0.68);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = withAlpha('#FFFFFF', 0.25 + pulse * 0.25);
    circle(ctx, x, y, r * 0.4);
    ctx.fill();
  }

  private drawBobber(ctx: Ctx, theme: Theme, x: number, y: number, r: number, time: number, beat: number) {
    const ink = '#2B1E5C';
    ctx.save();
    ctx.translate(x, y);
    switch (theme.bobber) {
      case 'jelly': {
        // Tentacles
        ctx.strokeStyle = '#FF9FCB';
        ctx.lineWidth = r * 0.16;
        ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * r * 0.3, r * 0.2);
          for (let k = 1; k <= 4; k++) ctx.lineTo(i * r * 0.3 + Math.sin(time * 6 + k + i) * r * 0.12, r * 0.2 + k * r * 0.25);
          ctx.stroke();
        }
        drawGlow(ctx, '#FFB3DA', 0, 0, r * 2.2, 0.5);
        ctx.fillStyle = vGradient(ctx, -r, r * 0.3, [
          [0, '#FFC4E1'],
          [1, '#FF6FB0'],
        ]);
        ctx.beginPath();
        ctx.ellipse(0, r * 0.25, r, r * 1.05, 0, Math.PI, 0);
        ctx.quadraticCurveTo(r * 0.5, r * 0.45, 0, r * 0.3);
        ctx.quadraticCurveTo(-r * 0.5, r * 0.45, -r, r * 0.25);
        ctx.fill();
        break;
      }
      case 'bee': {
        const flap = Math.sin(time * 40) * 0.4;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ellipse(ctx, -r * 0.3, -r * 0.9, r * 0.45, r * 0.25, -0.5 + flap);
        ctx.fill();
        ellipse(ctx, r * 0.3, -r * 0.9, r * 0.45, r * 0.25, 0.5 - flap);
        ctx.fill();
        ctx.fillStyle = '#FFD23F';
        circle(ctx, 0, 0, r);
        ctx.fill();
        ctx.save();
        circle(ctx, 0, 0, r);
        ctx.clip();
        ctx.fillStyle = ink;
        ctx.fillRect(-r * 0.15, -r, r * 0.28, r * 2);
        ctx.fillRect(r * 0.45, -r, r * 0.28, r * 2);
        ctx.restore();
        break;
      }
      case 'comet': {
        for (let i = 1; i <= 4; i++) drawGlow(ctx, '#FF9E5E', i * r * 0.5, -i * r * 0.12, r * (1.2 - i * 0.2), 0.5);
        drawGlow(ctx, '#FFE14F', 0, 0, r * 2.2, 0.7);
        ctx.fillStyle = vGradient(ctx, -r, r, [
          [0, '#FFD08A'],
          [1, '#FF7A45'],
        ]);
        circle(ctx, 0, 0, r);
        ctx.fill();
        break;
      }
      case 'gumball': {
        ctx.fillStyle = ['#FF4F9A', '#55D6BE', '#9B7BFF'][Math.floor(beat) % 3];
        circle(ctx, 0, 0, r);
        ctx.fill();
        break;
      }
    }
    // Sleepy friendly face
    ctx.fillStyle = ink;
    const ey = theme.bobber === 'jelly' ? -r * 0.15 : -r * 0.05;
    circle(ctx, -r * 0.3, ey, r * 0.11);
    ctx.fill();
    circle(ctx, r * 0.3, ey, r * 0.11);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.arc(0, ey + r * 0.15, r * 0.14, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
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

  private drawFinish(ctx: Ctx, theme: Theme, x: number, groundY: number, pulse: number, time: number) {
    const u = this.unit;
    const h = u * 4.2;
    const w = u * 2.6;
    drawGlow(ctx, theme.glow, x, groundY - h * 0.5, u * (3 + pulse * 0.6), 0.6);
    // Pillars
    const colors = ['#FF4F7E', '#FFC23D', '#3DD9C9', '#9B7BFF'];
    for (const side of [-1, 1]) {
      const px = x + side * w * 0.5;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = colors[(i + (side > 0 ? 2 : 0)) % 4];
        roundRect(ctx, px - u * 0.18, groundY - (i + 1) * (h / 6), u * 0.36, h / 6 + 1, u * 0.08);
        ctx.fill();
      }
      // Balloons
      for (let k = 0; k < 2; k++) {
        const bx = px + side * u * (0.3 + k * 0.35);
        const by = groundY - h - u * (0.5 + k * 0.4) + Math.sin(time * 2 + k + side) * u * 0.1;
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, groundY - h);
        ctx.lineTo(bx, by + u * 0.3);
        ctx.stroke();
        ctx.fillStyle = colors[(k * 2 + (side > 0 ? 1 : 0)) % 4];
        ellipse(ctx, bx, by, u * 0.26, u * 0.32);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ellipse(ctx, bx - u * 0.08, by - u * 0.1, u * 0.06, u * 0.1);
        ctx.fill();
      }
    }
    // Banner with checkers
    const bannerY = groundY - h - u * 0.1;
    roundRect(ctx, x - w * 0.62, bannerY, w * 1.24, u * 0.75, u * 0.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u * 0.06);
    ctx.strokeStyle = '#2B1E5C';
    ctx.stroke();
    ctx.fillStyle = '#2B1E5C';
    ctx.font = `700 ${Math.round(u * 0.45)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', x, bannerY + u * 0.4);
    // Shimmer curtain
    ctx.fillStyle = withAlpha(theme.glow, 0.15 + pulse * 0.15);
    ctx.fillRect(x - w * 0.5 + u * 0.18, bannerY + u * 0.75, w - u * 0.36, groundY - bannerY - u * 0.75);
  }

  // ---- HUD ----------------------------------------------------------------------

  private drawHud(ctx: Ctx, f: Frame, theme: Theme) {
    const hud = f.hud!;
    const s = this.safe;
    const top = s.top + 14;
    const scale = Math.max(0.8, Math.min(1.3, this.h / 420));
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

    // Level title banner for the first moments of a run
    const t = hud.runTime;
    if (t < 2.4 && hud.attempt <= 1) {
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

function drawGlowLine(ctx: Ctx, x0: number, x1: number, y: number, color: string, u: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = color;
  roundRect(ctx, x0, y - u * 0.09, x1 - x0, u * 0.18, u * 0.09);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x0, y - u * 0.025, x1 - x0, u * 0.05, u * 0.025);
  ctx.fill();
  ctx.restore();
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
      flash: 0,
    });
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
