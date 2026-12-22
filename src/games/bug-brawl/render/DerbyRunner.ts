import type { Sfx, Sound } from '../audio/Sound';
import { ARENA_D, arenaById, type ArenaDef } from '../data/arenas';
import type { Look } from '../data/cosmetics';
import { SPECIES_BY_ID } from '../data/species';
import type { PropState } from '../engine/battle';
import { DERBY_LENGTH, DERBY_STEP, Derby, PUSH_COOLDOWN, ballSize, type DerbyEvent, type DerbyResult, type DerbySetup, type Racer, type TrackItem } from '../engine/derby';
import { drawForeground, drawProp, drawSpeck, makeSpecks, paintBackdrop, paintFloor } from './arenaArt';
import { drawInsect, IDLE } from './insectArt';
import { Particles } from './particles';
import { roundRect, type SafeArea } from './Renderer';
import { dropButtonFocus, isShortcut, MAX_BAD_FRAMES, Smooth } from './smooth';

/**
 * Plays and draws a Dung Ball Derby: the same scenery and bugs as the battles, but the camera
 * runs along a long track. The race itself lives in engine/derby.ts.
 */

export interface DerbyHud {
  /** 0 = ready to push, 1 = just used. */
  push: number;
  racing: boolean;
}

const COLORS = ['#FFE04A', '#7FD6FF', '#FF9CC8', '#B8F07A'];
const PLACES = ['1st', '2nd', '3rd', '4th'];
const FONT = 'Fredoka, "Fredoka Variable", system-ui, sans-serif';
/** The floor picture is this many world units long and is laid down again and again. */
const TILE = 16;
const KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'shift'];

export class DerbyRunner {
  readonly derby: Derby;
  readonly particles = new Particles();
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly arena: ArenaDef;
  private raf = 0;
  private last: number | null = null;
  private acc = 0;
  private time = 0;
  private paused = false;
  private destroyed = false;
  private ended = false;
  private decided = false;
  private badFrames = 0;
  private readonly smooth = new Smooth();
  private calm = false;
  private stick = { x: 0, y: 0 };
  private keys = new Set<string>();
  private pushed = false;
  private hudKey = '';
  private beat = 0;
  private banner: { text: string; color: string; t: number; life: number } | null = null;
  // view
  private w = 1;
  private h = 1;
  private dpr = 1;
  private safe: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 };
  private unit = 50;
  private dpu = 30;
  private floorTop = 200;
  private camX = 2;
  private backdrop: HTMLCanvasElement | null = null;
  private floor: HTMLCanvasElement | null = null;
  private pictureKey = '';

  constructor(
    private readonly canvas: HTMLCanvasElement,
    setup: DerbySetup,
    private readonly look: Look | undefined,
    private readonly sound: Sound,
    private readonly cb: { onHud(h: DerbyHud): void; onDecided?(r: DerbyResult[]): void; onEnd(r: DerbyResult[]): void; onError?(error: unknown): void },
  ) {
    this.derby = new Derby(setup);
    this.arena = arenaById(setup.track);
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    this.ctx = ctx;
    sound.setMusic('battle', this.arena.music);
    sound.setIntensity(0.35);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    this.sound.setMusic('menu');
    this.sound.setIntensity(0);
  }

  resize(w: number, h: number, dpr: number, safe: SafeArea) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = Math.min(2, dpr || 1);
    this.safe = safe;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.pictureKey = '';
    if (this.paused) this.render();
  }

  setPaused(p: boolean) {
    if (this.paused === p || this.destroyed) return;
    this.paused = p;
    this.releaseAll();
    cancelAnimationFrame(this.raf);
    if (!p) {
      dropButtonFocus();
      this.last = null;
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  setCalm(v: boolean) {
    this.calm = v;
    this.particles.scale = v ? 0.4 : 1;
  }

  setStick(x: number, y: number) {
    this.stick = { x, y };
  }

  push() {
    this.pushed = true;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused || isShortcut(e)) return;
    const k = e.key.toLowerCase();
    if (!KEYS.includes(k) || (k === ' ' && e.target instanceof HTMLButtonElement)) return;
    e.preventDefault();
    this.sound.unlock();
    this.keys.add(k);
    if ((k === ' ' || k === 'shift') && !e.repeat) this.pushed = true;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private releaseAll = () => {
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.pushed = false;
  };

  private loop = (now: number) => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.last === null ? DERBY_STEP : Math.max(0, Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    try {
      this.update(dt);
      this.render();
      this.badFrames = 0;
    } catch (err) {
      if (this.badFrames++ === 0) console.error('[bug-brawl]', err);
      if (this.badFrames < MAX_BAD_FRAMES) return;
      cancelAnimationFrame(this.raf);
      this.destroyed = true;
      this.cb.onError?.(err);
    }
  };

  /** Advance by `dt` seconds (also used by tests). */
  update(dt: number) {
    const d = this.derby;
    this.time += dt;
    this.acc += dt;
    const on = (...k: string[]) => (k.some((x) => this.keys.has(x)) ? 1 : 0);
    let steps = 0;
    while (this.acc >= DERBY_STEP && steps < 6) {
      this.smooth.remember(d.racers);
      d.step({ mx: this.stick.x + on('arrowright', 'd') - on('arrowleft', 'a'), my: this.stick.y + on('arrowdown', 's') - on('arrowup', 'w'), push: this.pushed });
      this.pushed = false;
      this.acc -= DERBY_STEP;
      steps++;
      for (const ev of d.events) this.handle(ev);
      d.events.length = 0;
    }
    if (steps === 6) this.acc = Math.min(this.acc, DERBY_STEP);
    if (d.phase === 'ready') {
      const n = Math.ceil(3 - d.phaseT);
      if (n !== this.beat && n > 0) {
        this.beat = n;
        this.say(String(n), '#FFFFFF', 0.9);
        this.sound.play('tap');
      }
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > this.banner.life) this.banner = null;
    }
    this.particles.update(dt);
    const p = d.player;
    this.camX += (this.smooth.at(p, this.acc / DERBY_STEP).x - this.camX) * Math.min(1, dt * 8);
    if (p.boostT > 0 && Math.random() < 0.5) this.particles.puff(p.x - 0.5, p.y, 0.1, 1, 'rgba(255,255,255,0.8)', 8, 0.5);
    const hud: DerbyHud = { push: Math.round((p.pushCd / PUSH_COOLDOWN) * 30) / 30, racing: d.phase === 'race' && p.finish === null };
    const key = JSON.stringify(hud);
    if (key !== this.hudKey) {
      this.hudKey = key;
      this.cb.onHud(hud);
    }
    if (d.phase === 'end' && !this.decided) {
      this.decided = true;
      this.cb.onDecided?.(d.results());
    }
    if (d.phase === 'end' && d.phaseT > 1.6 && !this.ended) {
      this.ended = true;
      this.cb.onEnd(d.results());
    }
  }

  private say(text: string, color: string, life = 1.2) {
    this.banner = { text, color, t: 0, life };
  }

  private handle(ev: DerbyEvent) {
    const P = this.particles;
    const play = (s: Sfx, pitch?: number) => this.sound.play(s, { pitch });
    if (ev.type === 'go') {
      this.say('Roll!', '#FFE04A');
      play('fight');
      return;
    }
    const c = ev.racer;
    const me = c.isPlayer;
    switch (ev.type) {
      case 'clump':
        P.burst(ev.x, ev.y, 0.3, me ? 7 : 3, '#B07A48', 3, 'dot', 4, 0.4);
        if (me) play('coins', 0.8 + c.r * 0.5);
        break;
      case 'bump':
        P.burst(ev.x, ev.y, 0.6, 10, '#C98E58', 5, 'dot', 4, 0.5);
        if (me) {
          P.text(c.x, c.y, 2, 'Bonk!', '#FFFFFF', 20);
          play('land');
        }
        break;
      case 'boost':
      case 'push':
        P.ring(c.x, c.y, 0.3, 1, me ? '#FFE45A' : '#FFFFFF', 0.4, 4);
        if (me) play('swish', ev.type === 'boost' ? 1.3 : 1);
        break;
      case 'bounce':
        if (me) play('bounce');
        break;
      case 'splash':
        P.burst(c.x + 0.8, c.y, 0.1, 10, '#9ADCF8', 4, 'bubble', 5, 0.5);
        if (me) play('shot', 0.7);
        break;
      case 'finish':
        if (me) {
          this.say(`${PLACES[c.order - 1]} over the line!`, '#FFE04A', 2.2);
          play('victory');
          if (!this.calm) P.confetti(c.x, c.y, 2, 40);
        }
        break;
    }
  }

  // ---- Drawing ---------------------------------------------------------------------------------

  private project = (x: number, y: number, z: number) => ({
    sx: (x - this.camX) * this.unit + this.w * 0.3,
    sy: this.floorTop + (y + 0.25) * this.dpu - z * this.unit * 0.8,
    k: 0.84 + 0.2 * (y / ARENA_D),
  });

  /** Paints the sky once, and one length of floor that is then repeated (every second one mirrored, so the joins never show). */
  private paintPictures() {
    const key = `${this.w}|${this.h}|${this.dpr}`;
    if (key === this.pictureKey) return;
    this.pictureKey = key;
    const horizon = this.floorTop + 2;
    const back = (this.backdrop ??= document.createElement('canvas'));
    const cw = Math.round(this.w * 1.9);
    back.width = Math.round(cw * this.dpr);
    back.height = Math.round((horizon + 8) * this.dpr);
    const fh = this.h - this.floorTop + 8;
    const floor = (this.floor ??= document.createElement('canvas'));
    floor.width = Math.round(TILE * this.unit * this.dpr);
    floor.height = Math.round(fh * this.dpr);
    try {
      const b = back.getContext('2d');
      if (b) {
        b.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        paintBackdrop(b, this.arena, cw, horizon + 8, horizon);
      }
      const f = floor.getContext('2d');
      if (f) {
        f.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        paintFloor(f, this.arena, 0, TILE * this.unit, 0, fh);
        for (const s of makeSpecks(this.arena)) if (s.x > 0.3 && s.x < TILE - 0.3) drawSpeck(f, s, s.x * this.unit, (s.y + 0.25) * this.dpu, this.unit);
      }
    } catch {
      /* scenery must never break the race */
    }
  }

  render() {
    this.smooth.draw(this.derby.racers, this.acc / DERBY_STEP, () => this.paint());
  }

  private paint() {
    const ctx = this.ctx;
    if (!ctx) return;
    const d = this.derby;
    const { w, h } = this;
    this.unit = w / (w / h < 1.4 ? 10 : 14);
    this.floorTop = Math.max(this.safe.top + 104, h * 0.36);
    this.dpu = Math.max(10, (h - this.floorTop - Math.max(8, this.safe.bottom)) / (ARENA_D + 0.5));
    this.paintPictures();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.arena.ground[1];
    ctx.fillRect(0, 0, w, h);
    const u = this.unit;
    try {
      if (this.backdrop) {
        const shift = Math.max(0, Math.min(1, this.camX / DERBY_LENGTH)) * w * 0.9;
        ctx.drawImage(this.backdrop, shift * this.dpr, 0, w * this.dpr, (this.floorTop + 10) * this.dpr, 0, 0, w, this.floorTop + 10);
      }
      if (this.floor) {
        const fh = h - this.floorTop + 8;
        const from = Math.floor((this.camX - (w * 0.3) / u) / TILE);
        for (let i = from; i < from + 4; i++) {
          const x = Math.round(this.project(i * TILE, 0, 0).sx);
          if (x > w) break;
          const next = Math.round(this.project((i + 1) * TILE, 0, 0).sx);
          if (i % 2) {
            ctx.save();
            ctx.translate(next, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(this.floor, 0, this.floorTop, next - x, fh);
            ctx.restore();
          } else ctx.drawImage(this.floor, x, this.floorTop, next - x, fh);
        }
      }
    } catch {
      /* the plain ground colour is already there */
    }
    this.drawLine(ctx, 3.2, false);
    this.drawLine(ctx, DERBY_LENGTH + 1, true);
    const seen = (x: number) => Math.abs(x - this.camX) < (w / u) * 1.1;
    const me = d.player;
    const items: { y: number; draw: () => void }[] = [];
    for (const it of d.items) {
      if (!seen(it.x)) continue;
      const p = this.project(it.x, it.y, 0);
      if (it.type === 'puddle' || it.type === 'petal') this.drawItem(ctx, it, p.sx, p.sy, u * p.k);
      else if (it.type !== 'clump' || !me.used.has(it.id)) items.push({ y: it.y, draw: () => this.drawItem(ctx, it, p.sx, p.sy, u * p.k) });
    }
    d.racers.forEach((c, i) => seen(c.x) && items.push({ y: c.y, draw: () => this.drawRacer(ctx, c, COLORS[i]) }));
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    this.particles.draw(ctx, this.project, u, this.time);
    drawForeground(ctx, this.arena, w, h, this.camX * u);
    this.drawHud(ctx);
  }

  private drawLine(ctx: CanvasRenderingContext2D, x: number, flag: boolean) {
    const n = 12;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < (flag ? 3 : 1); j++) {
        const a = this.project(x + j * 0.35, -0.1 + (i * (ARENA_D + 0.3)) / n, 0);
        ctx.fillStyle = flag ? ((i + j) % 2 ? '#FFFFFF' : '#2A2230') : 'rgba(255,255,255,0.75)';
        ctx.fillRect(a.sx, a.sy, this.unit * (flag ? 0.36 : 0.16), (this.dpu * (ARENA_D + 0.3)) / n + 0.6);
      }
    if (!flag) return;
    const top = this.project(x + 0.5, -0.1, 0);
    const u = this.unit;
    ctx.fillStyle = '#8A5A34';
    ctx.fillRect(top.sx - 4, top.sy - u * 1.5, 8, u * 1.5);
    ctx.fillStyle = '#FF5A7A';
    roundRect(ctx, top.sx - u * 1.2, top.sy - u * 1.7, u * 2.4, u * 0.7, 10);
    ctx.fill();
    this.label(ctx, 'FINISH', top.sx, top.sy - u * 1.33, u * 0.4);
  }

  private drawItem(ctx: CanvasRenderingContext2D, it: TrackItem, x: number, y: number, u: number) {
    if (it.type === 'stone' || it.type === 'puddle' || it.type === 'mushroom') {
      const p: PropState = { type: it.type, x: it.x, y: it.y, r: it.r, hue: 340, size: 1, vx: 0, vy: 0, spin: 0, cd: 0, squash: 0 };
      drawProp(ctx, p, x, y, u, this.time);
      return;
    }
    if (it.type === 'clump') {
      const r = u * it.r * 1.15;
      const ball = (bx: number, by: number, q: number, col: string) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(bx, by, q, q * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      ball(x, y + 1, r * 1.3, 'rgba(30,20,10,0.22)');
      ball(x - r * 0.45, y - r * 0.5, r * 0.8, '#8A5830');
      ball(x + r * 0.5, y - r * 0.45, r * 0.75, '#7A4A26');
      ball(x, y - r * 0.95, r * 0.78, '#A87240');
      ball(x - r * 0.2, y - r * 1.2, r * 0.25, '#D8A670');
      return;
    }
    // petals: a slippery pink strip with arrows
    const s = u * it.r;
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = i ? '#FF9CC8' : '#FFC2DE';
      ctx.beginPath();
      ctx.ellipse(x + i * s * 0.75, y, s * 0.85, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(3, s * 0.13);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const ax = x + (i - 1) * s * 0.6 + ((this.time * 1.5) % 1) * s * 0.3;
      ctx.beginPath();
      ctx.moveTo(ax - s * 0.14, y - s * 0.2);
      ctx.lineTo(ax + s * 0.12, y);
      ctx.lineTo(ax - s * 0.14, y + s * 0.2);
      ctx.stroke();
    }
  }

  private drawRacer(ctx: CanvasRenderingContext2D, c: Racer, color: string) {
    const sp = SPECIES_BY_ID.get(c.species);
    if (!sp) return;
    const u = this.unit;
    const p = this.project(c.x, c.y, 0);
    const up = c.z * u * 0.8;
    const r = c.r * u * p.k;
    const bx = p.sx + u * 0.5 * p.k + r;
    ctx.fillStyle = 'rgba(20,20,40,0.24)';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + 1, u * 0.55, u * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bx, p.sy + 1, r, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    const flies = sp.art.plan === 'odonata' || sp.art.plan === 'bee';
    const scale = (u * p.k * 1.3) / 100;
    const won = c.order === 1 && this.derby.phase === 'end';
    ctx.save();
    ctx.translate(p.sx - u * 0.1, p.sy - up - (flies ? u * 0.2 : 0));
    ctx.scale(scale, scale);
    try {
      drawInsect(ctx, sp.art, { ...IDLE, t: this.time, walk: c.walk * 2.2, moving: Math.min(1, Math.abs(c.vx) / 4), hit: c.stunT > 0 ? 0.6 : 0, victory: won ? this.time : -1, air: c.z > 0.2 ? 1 : 0 }, c.isPlayer ? this.look : undefined);
    } catch {
      /* the ball is enough */
    }
    ctx.restore();
    // the ball
    const by = p.sy - r * 0.96 - up;
    const g = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.4, 1, bx, by, Math.max(2, r * 1.1));
    g.addColorStop(0, '#C98E58');
    g.addColorStop(0.6, '#94602F');
    g.addColorStop(1, '#5E3A1C');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(c.roll);
    for (let n = 0; n < 8; n++) {
      ctx.fillStyle = n % 2 ? 'rgba(80,46,20,0.55)' : 'rgba(225,180,120,0.5)';
      ctx.beginPath();
      ctx.ellipse(Math.cos(n * 2.4) * r * 0.62, Math.sin(n * 2.4) * r * 0.62, r * 0.14, r * 0.09, n, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#4A2C14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.stroke();
    this.label(ctx, c.isPlayer ? 'You' : c.name, p.sx, p.sy - up - u * 1.35, c.isPlayer ? 17 : 12, color);
  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = '#FFFFFF', align: CanvasTextAlign = 'center') {
    ctx.font = `800 ${Math.round(size)}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size * 0.22);
    ctx.strokeStyle = 'rgba(20,16,40,0.8)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawHud(ctx: CanvasRenderingContext2D) {
    const d = this.derby;
    const { w } = this;
    const top = this.safe.top + 14;
    // keep clear of the hub's home button in the top-left corner
    const left = this.safe.left + 92;
    const right = w - this.safe.right - 16;
    const big = Math.min(30, w * 0.05);
    this.label(ctx, PLACES[d.ranking().indexOf(d.player)], left, top + 14, big, '#FFE04A', 'left');
    this.label(ctx, `Ball ${ballSize(d.player.r)} cm`, right, top + 14, big * 0.8, '#FFFFFF', 'right');
    // the whole track, with everyone on it
    const y = top + 46;
    ctx.fillStyle = 'rgba(20,16,40,0.5)';
    roundRect(ctx, left, y - 5, right - left, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(right - 4, y - 9, 4, 18);
    for (let i = d.racers.length - 1; i >= 0; i--) {
      const c = d.racers[i];
      const x = left + Math.min(1, Math.max(0, c.x / DERBY_LENGTH)) * (right - left - 8);
      ctx.fillStyle = COLORS[i];
      ctx.strokeStyle = 'rgba(20,16,40,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, c.isPlayer ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const b = this.banner;
    if (b) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (b.life - b.t) / 0.3));
      this.label(ctx, b.text, w / 2, this.h * 0.4, Math.min(60, w * 0.085) * (this.calm ? 1 : Math.min(1, 0.6 + b.t * 2)), b.color);
      ctx.globalAlpha = 1;
    }
  }
}
