import { arenaById } from '../data/arenas';
import { cosmeticById } from '../data/cosmetics';
import { OPPONENT_BY_ID } from '../data/opponents';
import type { Sound, Sfx } from '../audio/Sound';
import { Battle, STEP, type BattleEvent, type BattleResultSummary, type BattleSetup, type Fighter, type Input } from '../engine/battle';
import { Particles } from './particles';
import { Renderer, type Banner, type SafeArea } from './Renderer';
import { dropButtonFocus, isShortcut, MAX_BAD_FRAMES, Smooth } from './smooth';

/**
 * Runs one battle on screen: the fixed-step simulation, keyboard and touch input, the render
 * loop, sounds and effects. The React battle screen creates one and listens for the HUD state
 * (cooldowns) and the end of the battle.
 */

export interface HudState {
  /** 0 = ready, 1 = just used; null when not unlocked. */
  s1: number | null;
  s2: number | null;
  def: number | null;
  dodge: number;
  fighting: boolean;
  charging: boolean;
  /** Which insect these buttons belong to (changes when buddies swap). */
  species: string;
  /** Bug Buddies: 0 = ready to swap, 1 = just swapped; null when there's nobody to swap with. */
  swap: number | null;
}

export interface RunnerCallbacks {
  /** `player` is 0, or 1 for the second child in a two-player match. */
  onHud(h: HudState, player: number): void;
  /** The battle has just been decided (the victory pose is still to come): time to save. */
  onDecided?(result: BattleResultSummary): void;
  onEnd(result: BattleResultSummary): void;
  /** Something keeps going wrong, so the battle has stopped. */
  onError?(error: unknown): void;
}

export type Button = 'dodge' | 's1' | 's2' | 'def' | 'swap';

/** One player's touch controls. */
interface Pad {
  stick: { x: number; y: number };
  touchAttack: boolean;
  /** A tap can press and release between two steps: remember it until a step sees it. */
  attackTap: boolean;
  tapSteps: number;
  edges: Set<Button>;
  held: Set<Button>;
}
const newPad = (): Pad => ({ stick: { x: 0, y: 0 }, touchAttack: false, attackTap: false, tapSteps: 0, edges: new Set(), held: new Set() });

interface KeyMap {
  left: string[];
  right: string[];
  up: string[];
  down: string[];
  attack: string[];
  buttons: Record<string, Button>;
}
const KEYS_ONE: KeyMap[] = [{ left: ['arrowleft', 'a'], right: ['arrowright', 'd'], up: ['arrowup', 'w'], down: ['arrowdown', 's'], attack: [' '], buttons: { q: 's1', e: 's2', r: 'def', f: 'def', shift: 'dodge', c: 'swap' } }];
const KEYS_TWO: KeyMap[] = [
  { left: ['a'], right: ['d'], up: ['w'], down: ['s'], attack: [' '], buttons: { q: 's1', e: 's2', r: 'def', shift: 'dodge' } },
  { left: ['arrowleft'], right: ['arrowright'], up: ['arrowup'], down: ['arrowdown'], attack: ['enter'], buttons: { i: 's1', o: 's2', p: 'def', l: 'dodge' } },
];

export class BattleRunner {
  readonly battle: Battle;
  readonly renderer: Renderer;
  readonly particles = new Particles();
  private raf = 0;
  private last: number | null = null;
  private acc = 0;
  private time = 0;
  private paused = false;
  private destroyed = false;
  private shake = 0;
  private banner: Banner | null = null;
  private calm = false;
  private ended = false;
  private hudKeys = ['', ''];
  private hudT = 0;
  private trailT = 0;
  private keys = new Set<string>();
  private pads = [newPad(), newPad()];
  private low = false;
  private readonly mood: number;
  private decided = false;
  private badFrames = 0;
  private readonly smooth = new Smooth();

  constructor(
    canvas: HTMLCanvasElement,
    setup: BattleSetup,
    private readonly sound: Sound,
    private readonly cb: RunnerCallbacks,
    private playerName: string,
    private readonly names: { buddy?: string; rival?: string } = {},
  ) {
    this.battle = new Battle(setup);
    this.renderer = new Renderer(canvas);
    const a = arenaById(setup.arena);
    this.sound.setMusic('battle', a.music);
    this.mood = setup.waves.some((w) => w.some((f) => f.opponent && OPPONENT_BY_ID.get(f.opponent)?.phases)) ? 0.6 : 0.2;
    this.sound.setIntensity(this.mood);
    this.banner = { text: 'Ready?', color: '#FFFFFF', age: 0, life: 1.6, big: true };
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
    this.renderer.safe = safe;
    this.renderer.resize(w, h, dpr);
    if (this.paused) this.render(0);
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

  // ---- Input ---------------------------------------------------------------------------------

  setStick(x: number, y: number, player = 0) {
    this.pads[player].stick = { x, y };
  }

  setAttack(down: boolean, player = 0) {
    const p = this.pads[player];
    p.touchAttack = down;
    if (down) p.attackTap = true;
  }

  press(b: Button, player = 0) {
    this.pads[player].edges.add(b);
    this.pads[player].held.add(b);
  }

  release(b: Button, player = 0) {
    this.pads[player].held.delete(b);
  }

  private get keyMaps(): KeyMap[] {
    return this.battle.rival ? KEYS_TWO : KEYS_ONE;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused || isShortcut(e)) return;
    const k = e.key.toLowerCase();
    if (k === ' ' && e.target instanceof HTMLButtonElement) return;
    this.keyMaps.forEach((m, i) => {
      const pad = this.pads[i];
      const btn = m.buttons[k];
      if (m.attack.includes(k) || m.left.includes(k) || m.right.includes(k) || m.up.includes(k) || m.down.includes(k)) {
        e.preventDefault();
        this.keys.add(k);
        if (m.attack.includes(k) && !e.repeat) pad.attackTap = true;
        this.sound.unlock();
      } else if (btn) {
        e.preventDefault();
        if (!e.repeat) this.press(btn, i);
        this.sound.unlock();
      }
    });
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keys.delete(k);
    this.keyMaps.forEach((m, i) => m.buttons[k] && this.release(m.buttons[k], i));
  };

  private releaseAll = () => {
    this.keys.clear();
    for (const p of this.pads) {
      p.stick = { x: 0, y: 0 };
      p.touchAttack = false;
      p.attackTap = false;
      p.tapSteps = 0;
      p.edges.clear();
      p.held.clear();
    }
  };

  private input(i: number): Input {
    const m = this.keyMaps[i];
    const p = this.pads[i];
    const on = (list: string[]) => (list.some((k) => this.keys.has(k)) ? 1 : 0);
    const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
    return {
      mx: clamp1(p.stick.x + on(m.right) - on(m.left)),
      my: clamp1(p.stick.y + on(m.down) - on(m.up)),
      attack: p.touchAttack || on(m.attack) > 0 || p.attackTap,
      dodge: p.edges.has('dodge'),
      s1: p.edges.has('s1'),
      s2: p.edges.has('s2'),
      def: p.edges.has('def'),
      hold1: p.held.has('s1'),
      hold2: p.held.has('s2'),
      holdDef: p.held.has('def'),
      swap: p.edges.has('swap'),
    };
  }

  /** After each step: forget one-off presses, and keep a quick tap "down" for two steps so the battle sees a press, then a release. */
  private settle(i: number) {
    const p = this.pads[i];
    p.edges.clear();
    if (p.attackTap && !p.touchAttack && !this.keyMaps[i].attack.some((k) => this.keys.has(k))) {
      p.tapSteps++;
      if (p.tapSteps >= 2) {
        p.attackTap = false;
        p.tapSteps = 0;
      }
    } else if (!p.attackTap) p.tapSteps = 0;
  }

  // ---- Loop ----------------------------------------------------------------------------------

  private loop = (now: number) => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.last === null ? STEP : Math.max(0, Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    try {
      this.update(dt);
      this.render(dt);
      this.badFrames = 0;
    } catch (err) {
      // one bad frame is skipped; if it never gets better, the hub can offer to start again
      if (this.badFrames++ === 0) console.error('[bug-brawl]', err);
      if (this.badFrames < MAX_BAD_FRAMES) return;
      cancelAnimationFrame(this.raf);
      this.destroyed = true;
      this.cb.onError?.(err);
    }
  };

  /** Advance the battle by `dt` seconds (also used by tests and the dev autoplay). */
  update(dt: number) {
    this.time += dt;
    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 6) {
      this.smooth.remember(this.battle.fighters);
      this.smooth.remember(this.battle.projectiles);
      this.battle.step(this.input(0), this.battle.rival ? this.input(1) : undefined);
      this.settle(0);
      this.settle(1);
      this.acc -= STEP;
      steps++;
      for (const ev of this.battle.events) this.handle(ev);
      this.battle.events.length = 0;
    }
    if (steps === 6) this.acc = Math.min(this.acc, STEP); // too slow to keep up: don't try to catch up
    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.banner) {
      this.banner.age += dt;
      if (this.banner.age > this.banner.life) this.banner = null;
    }
    this.trails(dt);
    const b = this.battle;
    const pl = b.player;
    // exciting music while the child's bug is nearly dizzy, and back again once it feels better
    const low = pl.alive && b.phase === 'fight' && pl.hp / pl.maxHp < (this.low ? 0.45 : 0.3);
    if (low !== this.low) {
      this.low = low;
      this.sound.setIntensity(low ? 0.8 : this.mood);
    }
    // HUD
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.08;
      const q = (v: number) => Math.round(v * 30) / 30;
      (b.rival ? [b.player, b.rival] : [b.player]).forEach((f, i) => {
        const hud: HudState = {
          s1: f.abilities.special1 ? q(b.cooldownFrac('special1', f)) : null,
          s2: f.abilities.special2 ? q(b.cooldownFrac('special2', f)) : null,
          def: f.abilities.defense ? q(b.cooldownFrac('defense', f)) : null,
          dodge: q(b.cooldownFrac('dodge', f)),
          fighting: b.phase === 'fight' && f.alive,
          charging: f.action?.kind === 'charging',
          species: f.sp.id,
          swap: i === 0 && b.bench && b.bench.hp > 0 ? q(Math.min(1, b.swapCd / 4)) : null,
        };
        const key = JSON.stringify(hud);
        if (key === this.hudKeys[i]) return;
        this.hudKeys[i] = key;
        this.cb.onHud(hud, i);
      });
    }
    if (b.result && !this.decided) {
      this.decided = true;
      this.cb.onDecided?.(b.result);
    }
    if (b.phase === 'end' && b.result && !this.ended && b.phaseT > 2.6) {
      this.ended = true;
      this.cb.onEnd(b.result);
    }
  }

  render(dt: number) {
    const b = this.battle;
    this.smooth.draw([...b.fighters, ...b.projectiles], this.acc / STEP, () =>
      this.renderer.draw({ battle: b, t: this.time, shake: this.shake, calm: this.calm, banner: this.banner, particles: this.particles, playerName: this.playerName, rivalName: this.names.rival }, dt),
    );
  }

  private say(text: string, color = '#FFFFFF', life = 1.3, big = false, sub?: string) {
    this.banner = { text, color, age: 0, life, big, sub };
  }

  private sfx(s: Sfx, pitch?: number) {
    this.sound.play(s, { pitch });
  }

  private fighter(id: number): Fighter | undefined {
    return this.battle.fighters.find((f) => f.id === id);
  }

  private trails(dt: number) {
    const f = this.battle.player;
    const trail = cosmeticById(f.look.trail);
    if (!trail || !f.alive) return;
    this.trailT -= dt;
    const moving = f.speedNow > 0.8 || trail.art === 'aura';
    if (!moving || this.trailT > 0) return;
    this.trailT = (trail.art === 'aura' ? 0.12 : 0.05) / Math.max(0.3, this.particles.scale);
    const col = trail.colors[Math.floor(Math.random() * trail.colors.length)];
    const z = f.height + f.size * 0.3;
    const x = f.x - f.facing * f.size * 0.5;
    switch (trail.art) {
      case 'sparkle':
        this.particles.add({ kind: 'star', x, y: f.y, z: z + Math.random() * 0.4, vz: 0.3, life: 0.6, size: 4, color: col });
        break;
      case 'leaf':
        this.particles.add({ kind: 'leaf', x, y: f.y, z: z + 0.3, vz: 0.5, g: 1, vr: 4, life: 1, size: 5, color: col, rot: Math.random() * 6 });
        break;
      case 'petal':
        this.particles.add({ kind: 'petal', x, y: f.y, z: z + 0.3, vz: 0.5, g: 1, vr: 4, life: 1, size: 4, color: col, rot: Math.random() * 6 });
        break;
      case 'pollen':
        this.particles.add({ kind: 'dot', x, y: f.y, z: z + Math.random() * 0.5, vz: 0.4, life: 0.8, size: 2.5, color: col });
        break;
      case 'bubble':
        this.particles.add({ kind: 'bubble', x, y: f.y, z: z + Math.random() * 0.4, vz: 1, life: 0.9, size: 4, color: col });
        break;
      case 'glow':
        this.particles.add({ kind: 'flash', x, y: f.y, z: z + Math.random() * 0.4, vz: 0.3, life: 0.7, size: 3, color: col });
        break;
      case 'rainbow':
        this.particles.add({ kind: 'dot', x, y: f.y, z: z + 0.2, life: 0.7, size: 4, color: col, rainbow: true, rot: this.time * 3 });
        break;
      case 'aura':
        this.particles.add({ kind: 'star', x: f.x + (Math.random() - 0.5) * f.size, y: f.y, z: Math.random() * f.size * 1.2, vz: 0.8, life: 0.8, size: 3.5, color: col });
        break;
    }
  }

  private handle(ev: BattleEvent) {
    const P = this.particles;
    const b = this.battle;
    const pl = b.player;
    switch (ev.type) {
      case 'hit': {
        const tgt = this.fighter(ev.target);
        const src = this.fighter(ev.source);
        const fromPlayerSide = ev.side === 1 || !!b.rival;
        const hitsLook = src?.isPlayer ? cosmeticById(src.look.hits) : undefined;
        const col = hitsLook ? hitsLook.colors[Math.floor(Math.random() * hitsLook.colors.length)] : fromPlayerSide ? ev.color : '#FFFFFF';
        const z = ev.z * 0.6;
        if (ev.blocked) {
          P.burst(ev.x, ev.y, z, 6, '#CDEBFF', 4, 'spark', 4);
          this.sfx('block');
        } else {
          P.burst(ev.x, ev.y, z, ev.heavy ? 14 : 7, col, ev.heavy ? 6 : 4, 'spark', ev.heavy ? 6 : 4);
          if (hitsLook?.art === 'rainbow') P.burst(ev.x, ev.y, z, 6, '#fff', 4, 'star', 5);
          P.add({ kind: 'flash', x: ev.x, y: ev.y, z, life: 0.15, size: ev.heavy ? 9 : 6, color: col });
          if (ev.heavy) P.ring(ev.x, ev.y, z * 0.5, 0.9, col, 0.35, 5);
          this.sfx(ev.crit ? 'crit' : ev.heavy ? 'heavy' : 'hit', 0.9 + Math.random() * 0.25);
        }
        if (ev.dmg > 0) {
          const big = ev.crit || ev.heavy;
          const color = ev.side === 0 ? (tgt?.isPlayer ? '#FF8A7A' : '#FFC2B8') : ev.crit ? '#FFE04A' : '#FFFFFF';
          P.text(ev.x, ev.y, ev.z + 0.3, ev.crit ? `${ev.dmg}!` : `${ev.dmg}`, color, big ? 26 : 19, big ? 1.1 : 0.85);
        }
        if (ev.heavy && (tgt?.isPlayer || src?.isPlayer)) this.shake = Math.max(this.shake, tgt?.opp?.phases || src?.opp?.phases ? 0.45 : 0.3);
        if (ev.heavy && hitsLook?.art === 'golden') P.burst(ev.x, ev.y, z, 8, '#FFD24A', 5, 'star', 5);
        break;
      }
      case 'dodge': {
        const f = this.fighter(ev.target);
        if (f?.isPlayer) P.text(ev.x, ev.y, f.height + 1.6, 'Dodge!', '#BFEAFF', 17, 0.8);
        break;
      }
      case 'miss':
        P.puff(ev.x, ev.y, 0.3, 2, 'rgba(255,255,255,0.8)', 5, 0.3);
        break;
      case 'swing': {
        const f = this.fighter(ev.source);
        if (!f || f.isHelper) break;
        this.sfx(f.basic.kind === 'projectile' ? 'shot' : 'swish', (1.3 - f.size * 0.25) * (ev.heavy ? 0.8 : 1));
        if (f.flying && f.sp.art.plan === 'bee' && Math.random() < 0.3) this.sfx('buzz', 1.2 - f.size * 0.2);
        break;
      }
      case 'windup': {
        const f = this.fighter(ev.source);
        if (!f) break;
        if (f.foe && !f.isHelper) this.sfx('warn');
        if (f.isPlayer) {
          P.text(f.x, f.y, f.height + f.size * 1.4 + 0.6, ev.ability.name, '#FFFFFF', 15, 1.0);
          if (ev.ability.kind === 'charge' || ev.ability.kind === 'dash') this.sfx('charge');
        } else if (!f.isHelper && f.opp?.phases) P.text(f.x, f.y, f.height + f.size * 1.4 + 0.8, ev.ability.name, '#FFB8A8', 16, 1.2);
        break;
      }
      case 'ability': {
        const f = this.fighter(ev.source);
        const ab = ev.ability;
        if (!f) break;
        const z = f.height + f.size * 0.6;
        switch (ab.kind) {
          case 'buff':
            P.burst(f.x, f.y, z, 12, f.fxColor, 3, 'star', 5, 0.8);
            P.ring(f.x, f.y, 0.1, 1.4, f.fxColor, 0.5, 4);
            this.sfx('pollen');
            break;
          case 'counter':
            this.sfx('block');
            P.ring(f.x, f.y, z * 0.5, 1, '#FFFFFF', 0.4, 3);
            break;
          case 'cloud':
            this.sfx(ab.fx === 'pollen' ? 'pollen' : 'spray');
            P.puff(f.x, f.y, 0.4, 6, ab.fx === 'smoke' ? '#C8C8D8' : f.fxColor, 12, 0.8);
            break;
          case 'projectile':
            this.sfx(ab.fx === 'spray' || ab.fx === 'mist' || ab.fx === 'sand' ? 'spray' : 'shot');
            break;
          case 'leap':
            this.sfx('dodge');
            P.puff(f.x, f.y, 0, 5, 'rgba(255,255,255,0.7)', 8, 0.5);
            break;
          case 'charge':
          case 'dash':
            this.sfx('dodge');
            break;
          case 'trap':
            this.sfx('trap');
            break;
          case 'song':
            this.sfx('charge');
            break;
        }
        break;
      }
      case 'slam': {
        const f = this.fighter(ev.source);
        P.ring(ev.x, ev.y, 0.05, ev.r, ev.color, 0.5, 7);
        P.ring(ev.x, ev.y, 0.05, ev.r * 0.6, '#FFFFFF', 0.35, 4);
        P.puff(ev.x, ev.y, 0, 10, ev.fx === 'pollen' ? '#FFE04A' : 'rgba(200,180,150,0.9)', 12, 0.7);
        if (ev.fx === 'petal') for (let i = 0; i < 10; i++) P.add({ kind: 'petal', x: ev.x, y: ev.y, z: 0.5, vx: (Math.random() - 0.5) * 6, vz: 3 + Math.random() * 3, g: 4, vr: 6, life: 1.2, size: 5, color: '#FF9BD0' });
        this.sfx('slam');
        if (f?.isPlayer || ev.r > 2.5 || f?.opp?.phases) this.shake = Math.max(this.shake, f?.opp?.phases ? 0.6 : 0.35);
        break;
      }
      case 'land':
        P.puff(ev.x, ev.y, 0, ev.big ? 10 : 5, 'rgba(210,190,160,0.9)', ev.big ? 14 : 9, 0.6);
        this.sfx('land');
        if (ev.big) this.shake = Math.max(this.shake, 0.4);
        break;
      case 'shield': {
        const f = this.fighter(ev.target);
        if (f) {
          P.ring(f.x, f.y, f.height + f.size * 0.6, 1.2 * f.size, ev.color, 0.5, 5);
          if (!f.isHelper) this.sfx('shield');
        }
        break;
      }
      case 'shieldBreak': {
        const f = this.fighter(ev.target);
        if (f) {
          P.burst(f.x, f.y, f.height + f.size * 0.6, 12, '#CDEBFF', 5, 'spark', 5);
          this.sfx('shieldBreak');
        }
        break;
      }
      case 'heal': {
        const f = this.fighter(ev.target);
        if (f) {
          for (let i = 0; i < 8; i++) P.add({ kind: 'heart', x: f.x + (Math.random() - 0.5) * f.size, y: f.y, z: f.height + Math.random() * f.size, vz: 1.2, life: 1, size: 5, color: '#FF7AA8' });
          P.text(f.x, f.y, f.height + f.size * 1.5, `+${ev.amount}`, '#7CFF8A', 20, 1);
          this.sfx('heal');
        }
        break;
      }
      case 'summon':
        P.puff(ev.x, ev.y, 0.2, 6, 'rgba(230,220,200,0.9)', 9, 0.5);
        this.sfx('summon');
        break;
      case 'shot':
        break;
      case 'counter':
        P.add({ kind: 'flash', x: ev.x, y: ev.y, z: 0.8, life: 0.25, size: 14, color: '#FFFFFF' });
        P.text(ev.x, ev.y, 2.4, 'Counter!', '#FFE04A', 20, 1);
        this.sfx('counter');
        this.shake = Math.max(this.shake, 0.25);
        break;
      case 'trap':
        P.burst(ev.x, ev.y, 0.2, 8, '#FFFFFF', 3, 'dot', 3);
        this.sfx('trap');
        break;
      case 'stun': {
        const f = this.fighter(ev.target);
        if (f && !f.isHelper) this.sfx('stun');
        break;
      }
      case 'finisher': {
        const f = this.fighter(ev.source);
        if (f?.isPlayer) {
          P.text(f.x + f.facing * 0.8, f.y, f.height + f.size * 1.6, 'Combo!', '#FFD24A', 22, 0.9);
          this.sfx('finisher');
        }
        break;
      }
      case 'ko': {
        const f = this.fighter(ev.target);
        if (!f) break;
        P.puff(f.x, f.y, 0.3, ev.helper ? 5 : 10, 'rgba(255,255,255,0.9)', ev.helper ? 7 : 12, 0.6);
        if (!ev.helper) {
          this.sfx('ko');
          P.burst(f.x, f.y, f.height + 0.6, 10, '#FFE04A', 4, 'star', 6, 0.8);
          if (ev.side === 1) this.shake = Math.max(this.shake, 0.3);
        }
        break;
      }
      case 'bounce':
        P.ring(ev.x, ev.y, 0.6, 0.8, '#FFFFFF', 0.35, 3);
        this.sfx('bounce');
        break;
      case 'pollen':
        P.burst(ev.x, ev.y, 1, 16, '#FFE04A', 2.5, 'dot', 3, 1.2);
        this.sfx('pollen');
        break;
      case 'dash':
        this.sfx('dodge');
        break;
      case 'phase':
        this.say(ev.message, '#FFB070', 2.4, false);
        this.sfx('phase');
        this.shake = Math.max(this.shake, 0.6);
        {
          const f = this.fighter(ev.source);
          if (f) P.ring(f.x, f.y, 0.1, 4, '#FF8A5A', 0.8, 8);
        }
        break;
      case 'swap': {
        const f = this.fighter(ev.source);
        const was = this.playerName;
        this.playerName = this.names.buddy ?? was;
        this.names.buddy = was;
        if (f) P.ring(f.x, f.y, 0.1, 1.6, '#FFE45A', 0.45, 5);
        this.say(ev.forced ? 'Buddy to the rescue!' : 'Swap!', '#FFE45A', 1, ev.forced);
        this.sfx('summon');
        break;
      }
      case 'decoy':
        P.burst(ev.x, ev.y, 1, 16, '#FFE98A', 4, 'star', 5, 0.8);
        this.sfx('pollen');
        break;
      case 'vanish':
        P.puff(ev.x, ev.y, 0.4, 7, 'rgba(200,220,150,0.8)', 10, 0.6);
        P.text(ev.x, ev.y, 2.4, 'Where did it go?', '#D8F0A0', 15, 1.1);
        this.sfx('dodge', 0.7);
        break;
      case 'dig':
        P.burst(ev.x, ev.y, 0.1, ev.up ? 18 : 12, '#8A5A2E', ev.up ? 6 : 4, 'dot', 4, 0.7);
        P.puff(ev.x, ev.y, 0, 8, '#A8784A', 12, 0.6);
        this.sfx(ev.up ? 'bounce' : 'land');
        break;
      case 'wave':
        this.say(b.setup.endless ? `Leaf ${ev.n}!` : `Round ${ev.n}!`, '#FFE04A', b.setup.endless ? 1 : 1.6, true);
        this.sfx('fight');
        break;
      case 'fight':
        this.say('Fight!', '#FFE04A', 1.1, true);
        this.sfx('fight');
        break;
      case 'end':
        if (b.rival) {
          this.say(ev.win ? 'Player 1 wins!' : 'Player 2 wins!', ev.win ? '#7FD6FF' : '#FF9CC8', 2.6, true, 'Great match, both of you!');
          this.sfx('victory');
          const w = ev.win ? b.player : b.rival;
          P.confetti(w.x, w.y, 2.5, 40);
        } else if (b.setup.endless) {
          this.say(`You reached leaf ${b.wave + 1}!`, '#FFE04A', 2.6, true, 'What a climb!');
          this.sfx('victory');
        } else if (ev.win) {
          this.say('Victory!', '#FFE04A', 2.6, true);
          this.sfx('victory');
          P.confetti(pl.x, pl.y, 2.5, 40);
        } else {
          this.say('Nice try!', '#BFEAFF', 2.6, true, 'Your bug is a bit dizzy. Have another go!');
          this.sfx('defeat');
        }
        break;
    }
  }
}
