import type { Sfx, Sound } from '../audio/Sound';
import type { BossId } from '../data/creatures';
import { Bot, type BotSkill } from '../engine/bot';
import { Sim, STEP, type Modal, type RunConfig } from '../engine/sim';
import type { SimEvent } from '../engine/types';
import { Fx } from './fx';
import { RAINBOW } from './propArt';
import { boomColor, Renderer, type Look } from './Renderer';

/**
 * Runs one adventure on screen: the fixed-step simulation, keyboard and touch input, the render
 * loop, sounds and sparkles. Nothing here goes through React while you play: the screen gets a
 * few callbacks for the moments that need a panel, and `onHud` about ten times a second, which
 * it writes straight to the page.
 */

export interface RunnerCallbacks {
  /** A level-up choice or chest is waiting (or was answered). */
  onModal(m: Modal | null): void;
  onHud(sim: Sim): void;
  /** Abilities or items changed. */
  onBuild(sim: Sim): void;
  onBossWarn(id: BossId): void;
  onBossIn(id: BossId): void;
  onNote(kind: 'stampede' | 'elite' | 'evoReady' | 'revive', text: string): void;
  /** A good moment to save what has been earned so far. */
  onBank(): void;
  onEnd(sim: Sim): void;
}

export type QualitySetting = 'auto' | 'high' | 'low';

const BANK_EVERY = 15;
const MAX_STEPS = 5;
const STEP_MS = STEP * 1000;
/** A run never needs more than about 60 pictures a second, so faster screens skip some (kinder to the battery)... */
const MIN_GAP = 10.5;
/** ...and behind a panel, where the run stands still, a few are plenty. */
const PANEL_GAP = 48;

/**
 * Seconds to move on after `ms` since the last picture. Screens are never exactly on time, and without this
 * the small differences add up to pictures where nothing moved, followed by one that jumps two steps.
 */
export function smoothGap(ms: number): number {
  const n = Math.round(ms / STEP_MS);
  if (n >= 1 && n <= 4 && Math.abs(ms - n * STEP_MS) < 2.5) return n * STEP;
  return Math.max(0, Math.min(0.1, ms / 1000));
}

export class Runner {
  readonly sim: Sim;
  readonly renderer: Renderer;
  readonly fx = new Fx();
  look: Look = { hat: null, outfit: null };
  private raf = 0;
  private last: number | null = null;
  private acc = 0;
  private paused = false;
  private destroyed = false;
  private calm = false;
  private shakeOn = true;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  /** Touch-and-drag: the critter runs to this spot on the screen (CSS pixels). */
  private target: { x: number; y: number } | null = null;
  private modal: Modal | null = null;
  private hudT = 0;
  private bankT = BANK_EVERY;
  private ended = false;
  /** Stand still for a moment (boss introduction). */
  private hold = 0;
  /** Slow motion that eases back to normal. */
  private slow = 0;
  private sparks = 0;
  /** Seconds left of the drum's bounce (for drawing). */
  beatT = 0;
  private trailT = 0;
  private bot: Bot | null = null;
  private w = 800;
  private h = 400;
  private deviceDpr = 1;
  private setting: QualitySetting = 'auto';
  /** Average milliseconds between frames, and spent working, for the automatic quality. */
  frameMs = 16;
  workMs = 0;
  private slowFrames = 0;
  /** Lowered the detail to see whether that helps: how it was before, and when to look again. */
  private trial: { quality: number; ms: number; left: number } | null = null;
  private steady = false;
  private errors = 0;

  constructor(
    canvas: HTMLCanvasElement,
    cfg: RunConfig,
    private readonly sound: Sound,
    private readonly cb: RunnerCallbacks,
  ) {
    this.sim = new Sim(cfg);
    this.renderer = new Renderer(canvas);
    sound.setMusic('run', this.sim.world.music);
    sound.setPower(0);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.release);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.release);
    this.renderer.dispose();
    this.fx.reset();
    this.sound.setMusic('menu');
    this.sound.setPower(0);
  }

  // ---- Settings -----------------------------------------------------------------------------------

  resize(w: number, h: number, dpr: number): void {
    this.w = w;
    this.h = h;
    this.deviceDpr = dpr;
    this.fit();
  }

  private fit() {
    const cap = [1, 1.5, 2][this.renderer.quality];
    this.renderer.resize(this.w, this.h, Math.min(cap, this.deviceDpr));
    this.sim.halfW = this.renderer.halfW;
    this.sim.halfH = this.renderer.halfH;
    this.renderer.warm(this.sim);
    if (this.paused) this.render(0);
  }

  setPaused(p: boolean): void {
    if (this.paused === p || this.destroyed) return;
    this.paused = p;
    this.release();
    cancelAnimationFrame(this.raf);
    if (!p) {
      this.last = null;
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  setOptions(o: { calm: boolean; shake: boolean; numbers: boolean; quality: QualitySetting }): void {
    this.calm = o.calm;
    this.shakeOn = o.shake && !o.calm;
    this.fx.showNums = o.numbers;
    this.setting = o.quality;
    const q = o.quality === 'low' ? 0 : o.quality === 'high' ? 2 : this.renderer.quality;
    this.setQuality(q);
  }

  private setQuality(q: number) {
    this.fx.amount = (this.calm ? 0.45 : 1) * [0.35, 0.65, 1][q];
    if (q === this.renderer.quality) return;
    this.renderer.quality = q;
    this.fit();
  }

  // ---- Input ----------------------------------------------------------------------------------------

  setStick(x: number, y: number): void {
    this.stick.x = x;
    this.stick.y = y;
  }
  setTarget(t: { x: number; y: number } | null): void {
    this.target = t;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused || this.modal) return;
    const k = e.key.toLowerCase();
    if (!MOVE_KEYS.includes(k)) return;
    e.preventDefault();
    this.keys.add(k);
    this.sound.unlock();
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };
  private release = () => {
    this.keys.clear();
    this.setStick(0, 0);
    this.target = null;
  };

  private readonly mv = { x: 0, y: 0 };
  private input(): { x: number; y: number } {
    if (this.bot) return this.bot.stick();
    const k = this.keys;
    let x = this.stick.x + (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    let y = this.stick.y + (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0);
    if (this.target) {
      const r = this.renderer;
      const px = this.w / 2 + (this.sim.player.x - r.camX) * r.zoom;
      const py = this.h / 2 + (this.sim.player.y - r.camY) * r.zoom;
      const dx = this.target.x - px;
      const dy = this.target.y - py;
      const d = Math.hypot(dx, dy);
      const s = Math.min(1, Math.max(0, d - 12) / 46);
      x += (dx / (d || 1)) * s;
      y += (dy / (d || 1)) * s;
    }
    this.mv.x = x;
    this.mv.y = y;
    return this.mv;
  }

  /** Dev and demo helper: let the practice player drive. */
  autoplay(skill: BotSkill | null): void {
    this.bot = skill ? new Bot(this.sim, skill, 1) : null;
  }

  // ---- The loop ----------------------------------------------------------------------------------------

  private loop = (now: number) => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    const gap = this.last === null ? STEP_MS : now - this.last;
    const fresh = this.last === null;
    const panel = this.modal !== null;
    if (!fresh && gap < (panel ? PANEL_GAP : MIN_GAP)) return;
    this.last = now;
    const dt = smoothGap(gap);
    const t0 = performance.now();
    try {
      this.update(dt);
      this.render(dt);
    } catch (err) {
      // one bad frame shouldn't end a child's run, but don't fill the console either
      if (this.errors++ < 3) console.error('[critter-chaos]', err);
    }
    const work = performance.now() - t0;
    this.workMs += (work - this.workMs) * 0.05;
    if (!fresh && !panel && gap < 400) this.watchSpeed(gap);
  };

  /**
   * Turn the extras down when the device can't keep up. If that makes no difference the device is not
   * struggling, it only shows 30 pictures a second (battery saver does that), so everything goes back on.
   */
  private watchSpeed(gap: number) {
    this.frameMs += (gap - this.frameMs) * 0.05;
    if (this.setting !== 'auto' || this.steady) return;
    if (this.trial && --this.trial.left <= 0) {
      const { quality, ms } = this.trial;
      this.trial = null;
      if (Math.abs(ms - 33.3) < 2.5 && Math.abs(this.frameMs - 33.3) < 2.5) {
        this.steady = true;
        this.setQuality(quality);
        return;
      }
    }
    if (this.trial || this.renderer.quality === 0) return;
    this.slowFrames = this.frameMs > 21.5 ? this.slowFrames + 1 : 0;
    if (this.slowFrames > 75) {
      this.slowFrames = 0;
      this.trial = { quality: this.renderer.quality, ms: this.frameMs, left: 120 };
      this.setQuality(this.renderer.quality - 1);
    }
  }

  /** Advance the run by `dt` seconds (also driven by tests and the dev console). */
  update(dt: number): void {
    const { sim } = this;
    let scale = 1;
    if (this.slow > 0) {
      scale = 0.3 + 0.7 * (1 - Math.min(1, this.slow / 0.6));
      this.slow -= dt;
    }
    if (this.hold > 0) this.hold -= dt;
    else this.acc += dt * scale;
    let steps = 0;
    while (this.acc >= STEP - 1e-6 && steps < MAX_STEPS) {
      this.acc -= STEP;
      steps++;
      const m = this.input();
      sim.step(m.x, m.y);
      if (sim.eventCount) this.drain();
      if (sim.modal || this.hold > 0) break;
    }
    if (steps === MAX_STEPS) this.acc = 0;
    this.fx.feelCrowd(sim.shots.count, dt);
    this.fx.update(dt);
    this.ambient(dt);
    if (sim.modal !== this.modal) {
      this.modal = sim.modal;
      this.acc = 0;
      if (this.modal) this.keys.clear();
      this.cb.onModal(this.modal);
      if (this.bot && this.modal) this.botChoose();
    }
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      this.cb.onHud(sim);
      this.sound.setPower(Math.min(1, sim.player.level / 60 + sim.evolutions.length * 0.17));
    }
    this.bankT -= dt;
    if (this.bankT <= 0) {
      this.bankT = BANK_EVERY;
      this.cb.onBank();
    }
    if (sim.state === 'over' && !this.ended) {
      this.ended = true;
      this.cb.onEnd(sim);
    }
  }

  private botChoose() {
    const m = this.sim.modal;
    if (m?.type === 'level') this.choose(this.bot!.pick(m.cards));
    else if (m?.type === 'perk') this.choose(0);
    else this.closeChest();
  }

  render(dt: number): void {
    if (!this.shakeOn) this.fx.shake = 0;
    this.beatT = Math.max(0, this.beatT - dt);
    this.renderer.draw(this.sim, this.fx, dt, this.look, this.calm, this.beatT);
  }

  // ---- Answers from the panels --------------------------------------------------------------------------

  choose(i: number): void {
    this.sim.choose(i);
    this.afterChoice();
  }
  shuffle(): void {
    if (!this.sim.shuffle()) return;
    this.modal = this.sim.modal;
    this.cb.onModal(this.modal);
  }
  closeChest(): void {
    this.sim.closeChest();
    this.afterChoice();
  }
  private afterChoice() {
    this.drain();
    this.modal = this.sim.modal;
    this.cb.onBuild(this.sim);
    this.cb.onModal(this.modal);
    this.cb.onHud(this.sim);
    if (this.bot && this.modal) this.botChoose();
  }

  // ---- Events to sparkles and sounds ----------------------------------------------------------------------

  private ambient(dt: number) {
    this.sparks = 0;
    const p = this.sim.player;
    this.trailT -= dt;
    if (this.trailT <= 0 && p.moving && !this.sim.modal && this.hold <= 0) {
      this.trailT = p.boost > 0 ? 0.03 : 0.16;
      if (p.boost > 0) this.fx.bit('star', p.x, p.y, 0, -20, 8, 0.5, RAINBOW[(Math.random() * 6) | 0]);
      else this.fx.bit('puff', p.x - p.vx * 0.08, p.y + 12, -p.vx * 0.1, -8, 5, 0.35, '#ffffff');
    }
    if (this.sim.state === 'winning' && Math.random() < dt * 40) this.fx.burst('confetti', p.x + (Math.random() - 0.5) * 700, p.y - 230, 2, 60, 9, 2.6, RAINBOW, 120);
  }

  private drain() {
    const { sim } = this;
    for (let i = 0; i < sim.eventCount; i++) this.handle(sim.events[i]);
    sim.clearEvents();
  }

  private sfx(s: Sfx, pitch = 1) {
    this.sound.play(s, pitch);
  }

  private handle(e: SimEvent) {
    const { fx, sim } = this;
    const { x, y } = e;
    const rnd = 0.9 + Math.random() * 0.25;
    switch (e.k) {
      case 'hit':
        fx.countHit();
        fx.num(x, y, e.a, e.b > 0);
        if (this.sparks++ < fx.allow(9)) fx.burst(e.b ? 'star' : 'dot', x, y, e.b ? 4 : 2, 130, e.b ? 8 : 5, 0.3, e.b ? ['#ffe04a', '#fff6c0'] : [boomColor(e.s, false), '#ffffff']);
        this.sfx(e.b ? 'crit' : 'hit', rnd);
        break;
      case 'pop':
        if (this.sparks++ < fx.allow(14)) {
          fx.burst('dot', x, y - e.a * 0.5, 6, 170, e.a * 0.4, 0.42, [e.s, '#ffffff']);
          fx.burst('star', x, y - e.a * 0.5, 2, 130, 8, 0.5, ['#ffe86a']);
          fx.ring(x, y - e.a * 0.5, e.a * 1.5, e.s, false, 0.22);
        }
        this.sfx('pop', rnd);
        break;
      case 'elitePop':
        fx.burst('star', x, y, 16, 280, 13, 0.8, ['#ffe04a', '#ffffff', e.s]);
        fx.burst('confetti', x, y, 14, 260, 9, 1.1, RAINBOW, 320);
        fx.ring(x, y, 110, '#ffe04a', true, 0.4);
        fx.quake(0.45);
        this.sfx('elitePop');
        break;
      case 'bossPop':
      case 'finalPop':
        fx.burst('star', x, y, 34, 420, 17, 1.2, ['#ffe04a', '#ffffff', e.s]);
        fx.burst('confetti', x, y, 50, 440, 11, 2, RAINBOW, 300);
        for (let i = 0; i < 4; i++) fx.ring(x, y, 120 + i * 80, i % 2 ? '#ffffff' : e.s, true, 0.45 + i * 0.15);
        fx.quake(1);
        fx.flash = 0.8;
        fx.flashColor = '#ffffff';
        this.slow = 1.2;
        if (e.k === 'bossPop') this.sfx('bossPop');
        else this.sfx('victory');
        this.sound.setMusic('run');
        break;
      case 'boom': {
        const col = boomColor(e.s, e.b > 0);
        if (e.s !== 'rainbow' || e.b) fx.ring(x, y, e.a, col, e.b > 0);
        if (this.sparks++ < fx.allow(8)) fx.burst('star', x, y, e.b ? 7 : 4, e.a * 2.4, 9, 0.5, [col, '#ffffff', '#ffe86a']);
        if (e.a > 250) fx.quake(0.6);
        else if (e.a > 100 && fx.busy < 0.3) fx.quake(0.14);
        this.sfx('boom', Math.max(0.6, 1.3 - e.a / 200));
        break;
      }
      case 'throw':
        this.sfx(e.s as Sfx, rnd);
        break;
      case 'gem':
        this.sfx('gem');
        if (this.sparks++ < fx.allow(6)) fx.bit('star', x, y, 0, -50, 7, 0.3, ['#5ac8ff', '#6be06a', '#ff7ac8', '#ffc93c'][e.a] ?? '#5ac8ff');
        break;
      case 'pickup':
        this.sfx(e.s as Sfx);
        if (e.s === 'coin') fx.burst('star', x, y, 2, 80, 7, 0.35, ['#ffd84a']);
        else {
          fx.burst('star', x, y, 12, 200, 11, 0.7, ['#ffffff', '#ffe86a', '#ff9ad0']);
          const say = { heart: ['Yum! +health', '#ff9ab0'], magnet: ['Star magnet!', '#8fe0ff'], snow: ['Freeze!', '#c8f0ff'], bomb: ['Party popper!', '#ffd84a'] }[e.s];
          if (say) fx.say(say[0], sim.player.x, sim.player.y - 60, say[1]);
          if (e.s === 'bomb') {
            fx.flash = 0.9;
            fx.flashColor = '#fff4c0';
            fx.burst('confetti', x, y, 40, 460, 11, 1.6, RAINBOW, 260);
          }
        }
        break;
      case 'hurt':
        fx.burst('star', x, y - 14, 7, 190, 9, 0.5, ['#ff8a9a', '#ffffff', '#ffe04a']);
        fx.quake(0.5);
        this.sfx('hurt');
        break;
      case 'block':
        fx.ring(x, y, e.a * 1.5, '#8be8ff', true);
        fx.say('Blocked!', x, y - 56, '#a8f0ff', 0.9);
        this.sfx('block');
        break;
      case 'shieldUp':
        fx.ring(x, y, e.a, '#a8f0ff');
        this.sfx('shieldUp');
        break;
      case 'levelup':
        fx.ring(x, y, 200, '#ffe04a', true, 0.5);
        fx.burst('star', x, y, 18, 300, 12, 0.9, ['#ffe04a', '#ffffff', '#8fe0ff']);
        this.sfx('levelup');
        break;
      case 'upgrade':
        fx.burst('star', x, y - 10, 10, 190, 10, 0.6, ['#a8ff9a', '#ffffff']);
        break;
      case 'evolve':
        fx.burst('star', x, y, 40, 480, 17, 1.3, RAINBOW);
        for (let i = 0; i < 5; i++) fx.ring(x, y, 140 + i * 80, RAINBOW[i], true, 0.5 + i * 0.12);
        fx.say(e.s, x, y - 80, '#ffe86a', 2);
        fx.quake(0.9);
        this.slow = 0.7;
        break;
      case 'evoReady':
        this.sfx('evoReady');
        this.cb.onNote('evoReady', 'Evolution ready! Find a chest!');
        break;
      case 'bossWarn':
        this.sfx('bossWarn');
        this.sound.setMusic('boss');
        this.cb.onBossWarn(e.s as BossId);
        break;
      case 'bossIn':
        this.sfx('bossIn');
        fx.quake(0.8);
        fx.ring(x, y, 260, '#ffffff', true, 0.6);
        this.hold = this.bot ? 0 : 1.9;
        this.sound.setMusic('boss');
        this.cb.onBossIn(e.s as BossId);
        break;
      case 'bossMove':
        if (e.b) {
          fx.quake(0.6);
          fx.ring(x, y, Math.max(90, e.a), '#fff0c0', true, 0.4);
          fx.burst('puff', x, y + 20, 12, 260, 15, 0.6, ['#ffffff', '#fff0d0']);
          this.sfx('thud');
        } else this.sfx('bossMove');
        break;
      case 'stampede':
        this.sfx('stampede');
        this.cb.onNote('stampede', 'Stampede!');
        break;
      case 'eliteIn':
        this.sfx('eliteIn');
        this.cb.onNote('elite', 'A golden critter has a chest!');
        break;
      case 'land':
        fx.ring(x, y, e.a, e.s || '#ffffff');
        fx.burst('puff', x, y, 4, 110, 9, 0.4, ['#ffffff']);
        this.sfx('land');
        break;
      case 'foeShot':
        this.sfx('foeShot');
        break;
      case 'feature':
        fx.burst('star', x, y, 14, 230, 11, 0.7, RAINBOW);
        fx.ring(x, y, 90, '#ffffff');
        fx.say({ boost: 'Zoom!', heal: 'Ahh, better!', magnet: 'Star magnet!' }[e.s] ?? '', x, y - 50, '#ffffff');
        this.sfx('feature');
        break;
      case 'bounce':
        if (this.sparks++ < fx.allow(8)) fx.burst('puff', x, y + 4, 3, 90, 8, 0.3, ['#ffffff']);
        this.sfx('bounce');
        break;
      case 'trapped':
        if (this.sparks++ < fx.allow(8)) fx.ring(x, y, 30, '#a8f0ff', false, 0.25);
        break;
      case 'revive':
        fx.flash = 1;
        fx.flashColor = '#fff4c0';
        fx.burst('heart', x, y, 18, 300, 14, 1.1, ['#ff7a9a', '#ffb0c8']);
        fx.say('Second chance!', x, y - 70, '#ffb0c8', 1.8);
        this.sfx('revive');
        this.cb.onNote('revive', 'Second chance!');
        break;
      case 'arc':
        fx.arc(x, y, e.a, e.b, e.s === 'jar' ? '#c9b0ff' : '#ffe86a');
        if (this.sparks++ < fx.allow(6)) fx.burst('star', e.a, e.b, 2, 110, 7, 0.3, ['#ffe86a', '#ffffff']);
        break;
      case 'beat': {
        const big = (e.b & 1) > 0;
        const evo = e.b > 1;
        this.beatT = big ? 0.3 : 0.18;
        fx.ring(x, y, e.a, big ? '#ffd84a' : evo ? '#ff9ae0' : '#ff8552', big, big ? 0.45 : 0.3);
        const n = Math.round(fx.allow(big ? 8 : 3));
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          fx.bit('note', x + Math.cos(a) * 30, y - 10 + Math.sin(a) * 24, Math.cos(a) * e.a * 1.5, Math.sin(a) * e.a * 1.2 - 30, big ? 12 : 9, 0.7, RAINBOW[(Math.random() * 6) | 0]);
        }
        this.sfx(big ? 'beatBig' : 'drum', rnd);
        break;
      }
      case 'splash':
        if (this.sparks++ < fx.allow(6)) fx.burst('dot', x, y, 7, e.a * 2.6, 7, 0.45, ['#bfe8ff', '#6fc4ff', '#ffffff'], 320);
        fx.ring(x, y, e.a, '#a8dcff', false, 0.3);
        break;
      case 'burst':
        fx.burst('snow', x, y, 9, 190, 8, 0.6, ['#ffffff', '#cfeeff']);
        break;
      case 'perk':
        fx.burst('star', x, y, 26, 360, 14, 1, RAINBOW);
        fx.ring(x, y, 220, '#ffd84a', true, 0.5);
        if (e.s === 'big') fx.quake(0.5);
        this.sfx('unlock');
        break;
      case 'tonk':
        if (this.sparks++ < fx.allow(6)) fx.burst('star', x, y, 2, 120, 6, 0.28, ['#ffffff', '#d8ccff']);
        this.sfx('tonk', rnd);
        break;
      case 'fluff':
        fx.burst('puff', x, y, 9, 150, 14, 0.8, ['#ffb3dc', '#ffffff', '#ffd6ee']);
        this.sfx('fluff');
        break;
      case 'hatch':
        fx.burst('dot', x, y, 10, 210, 10, 0.6, [e.s, '#ffffff', '#7ce8d8'], 300);
        fx.ring(x, y, 60, e.s, false, 0.3);
        this.sfx('hatch');
        break;
      case 'peek':
        fx.say('Boo!', x, y - 26, '#c8f09a', 0.8);
        fx.burst('puff', x, y + 20, 5, 110, 9, 0.4, ['#ffffff']);
        this.sfx('bounce');
        break;
      case 'beep':
        this.sfx('beep');
        break;
      case 'whizz':
        fx.burst('puff', x, y, 7, 170, 11, 0.5, ['#ffffff', '#ffe0b0']);
        this.sfx('whizz');
        break;
      case 'squirt':
        this.sfx('squirt');
        break;
      case 'defeat':
        fx.burst('star', x, y - 20, 14, 200, 11, 1, ['#ffe04a', '#ffffff']);
        this.sfx('defeat');
        break;
      case 'victory':
        break;
    }
  }
}

const MOVE_KEYS: readonly string[] = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'];
