import { NORMAL_RULES } from '../engine/constants';
import { World } from '../engine/world';
import type { LevelObject, ThemeId } from '../engine/types';
import { LEVELS } from '../levels';
import { CHARACTERS, HATS, PipAnimator, drawPip, type Mood } from './character';
import { Particles } from './particles';
import { Renderer, type Frame } from './Renderer';
import { THEMES } from './themes';

/**
 * Draws everything on a canvas that is as strict as a real browser: negative radii, broken
 * numbers, unknown colours and unbalanced save/restore fail the test instead of the game.
 */
function strictContext() {
  let depth = 0;
  const color = (v: unknown) => {
    if (typeof v !== 'string') return;
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) && !/^rgba?\([\d., ]*\)$/i.test(v)) throw new Error(`bad colour "${v}"`);
  };
  const radii: Record<string, number[]> = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5], arcTo: [4] };
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string | symbol, unknown>, {
    get(target, prop) {
      if (prop in target) return target[prop];
      const name = String(prop);
      if (name === 'measureText') return () => ({ width: 40 });
      return (...args: unknown[]) => {
        for (const a of args.flat()) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${name}(${args.join(', ')})`);
        for (const i of radii[name] ?? []) if ((args[i] as number) < 0) throw new Error(`${name}: negative radius ${args[i]}`);
        if (name === 'save') depth++;
        if (name === 'restore' && --depth < 0) throw new Error('restore without save');
        if (!name.startsWith('create')) return undefined;
        return {
          addColorStop(at: number, c: string) {
            if (!(at >= 0 && at <= 1)) throw new Error(`colour stop ${at}`);
            color(c);
          },
        };
      };
    },
    set(target, prop, value) {
      if (prop === 'fillStyle' || prop === 'strokeStyle') color(value);
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`${String(prop)} = ${value}`);
      target[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, balanced: () => depth === 0 };
}

const OBJECTS: LevelObject[] = [
  { type: 'block', x: 8, y: 0, w: 3, h: 1 },
  { type: 'block', x: 12, y: 0, w: 4, h: 3 },
  { type: 'spike', x: 3, y: 0, h: 1 },
  { type: 'spike', x: 4, y: 0, h: 0.5 },
  { type: 'pad', x: 5, y: 0 },
  { type: 'orb', x: 6, y: 3 },
  { type: 'star', x: 2, y: 2 },
  { type: 'star', x: 7, y: 2 },
  { type: 'platform', x: -3, y: 1, w: 3, amp: 0.5, period: 4, phase: 0 },
  { type: 'bobber', x: 1, y: 2, amp: 0.5, period: 2, phase: 0, r: 0.55 },
  { type: 'sign', x: 0, text: 'Hop!' },
  { type: 'bubble', x: 2.5, y: 0.6 },
  { type: 'parasol', x: 4.5, y: 0.8, until: 40 },
  { type: 'ride', x: 9, until: 30 },
  { type: 'spark', x: 6, y: 1 },
];

function frame(theme: ThemeId, extra: Partial<Frame> = {}): Frame {
  const level = { ...LEVELS[0], theme, length: 10, ground: [[-40, 0.5], [2, 60]] as Array<[number, number]>, objects: OBJECTS };
  return {
    theme: THEMES[theme],
    skin: CHARACTERS[0],
    pip: new PipAnimator(),
    particles: new Particles(4),
    time: 1.3,
    beat: 2.1,
    camX: 0,
    camY: 0,
    playerX: 0,
    playerY: 0,
    reduced: false,
    shakeX: 0,
    shakeY: 0,
    world: new World(level, NORMAL_RULES),
    ghostStars: 1,
    padHits: new Map([[0, 1.2]]),
    orbHits: new Map([[0, 1.2]]),
    sparkHits: new Set(),
    hat: '',
    parasol: 0,
    checkpointReached: -1,
    hud: { progress: 0.4, stars: 1, starPopAt: [1.2, 0, 0], easy: true, levelName: 'Test', runTime: 1, attempt: 1 },
    flash: 0.2,
    ...extra,
  };
}

describe('artwork draws cleanly on a strict canvas', () => {
  const contexts: Array<() => boolean> = [];
  beforeEach(() => {
    contexts.length = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      const { ctx, balanced } = strictContext();
      contexts.push(balanced);
      return ctx as never;
    });
  });
  afterEach(() => {
    expect(contexts.every((ok) => ok())).toBe(true);
    vi.restoreAllMocks();
  });

  it.each(Object.keys(THEMES) as ThemeId[])('%s: every object, at several moments and screen sizes', (id) => {
    for (const [w, h, dpr] of [
      [800, 360, 3],
      [1280, 720, 1],
      [320, 180, 1],
    ]) {
      const r = new Renderer(document.createElement('canvas'));
      r.resize(w, h, dpr);
      for (const [time, camX] of [
        [0, 0],
        [7.77, 3.3],
        [4000.1, 5000.5],
      ]) {
        r.draw(frame(id, { time, beat: time * 2, camX }));
        r.draw(frame(id, { time, camX, reduced: true, camY: 3, world: null, hud: null, pipScale: 2.4 }));
      }
    }
  });

  it('bubble, parasol, cloud ride and the endless distance', () => {
    const r = new Renderer(document.createElement('canvas'));
    r.resize(800, 360, 2);
    const f = frame('cloud', { parasol: 0.4, hud: { progress: 0, stars: 0, starPopAt: [0, 0, 0], easy: false, levelName: 'Test', runTime: 1, attempt: 3, distance: 120, best: 90 } });
    Object.assign(f.world!.state, { shield: true, safe: 0.5, riding: 0 });
    r.draw(f);
  });

  it('every friend in every hat, mood and pose', () => {
    const { ctx, balanced } = strictContext();
    for (const skin of CHARACTERS)
      for (const hat of ['', ...HATS.map((h) => h.id)])
        for (const mood of ['happy', 'jump', 'wow'] as Mood[])
          for (const grounded of [true, false]) {
            const a = new PipAnimator();
            Object.assign(a, { mood, grounded, running: grounded, blink: mood === 'wow' ? 1 : 0, leafAngle: grounded ? 0.3 : -2, scaleY: grounded ? 0.6 : 1.4, runPhase: 2 });
            drawPip(ctx, 100, 100, 60, a, skin, 3, hat);
          }
    expect(balanced()).toBe(true);
  });

  it('keeps only the world on screen and the next one in memory', () => {
    const r = new Renderer(document.createElement('canvas'));
    r.resize(800, 360, 1);
    for (const id of Object.keys(THEMES) as ThemeId[]) r.draw(frame(id));
    expect((r as unknown as { scenery: Map<string, unknown> }).scenery.size).toBeLessThanOrEqual(2);
  });

  it('hand hints and the count back in', () => {
    const r = new Renderer(document.createElement('canvas'));
    r.resize(800, 360, 2);
    for (const kind of ['tap', 'hold'] as const)
      for (const now of [true, false])
        for (const countdown of ['3', 'Ready?', undefined]) r.draw(frame('dino', { coach: { kind, now }, hud: { ...frame('dino').hud!, countdown } }));
  });

  it('avoids canvas features that iOS 15 does not have', () => {
    const files = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });
    for (const [name, code] of Object.entries(files)) if (!name.includes('.test.')) expect(`${name} ${/\.roundRect\(/.test(code)}`).toBe(`${name} false`);
  });

  it('Pip settles calmly after a bounce at any frame rate', () => {
    for (const fps of [10, 20, 60, 120]) {
      const a = new PipAnimator();
      a.bounce();
      for (let i = 0; i < fps * 2; i++) a.update(1 / fps, 0, 5, false);
      expect(Math.abs(a.scaleY - 1)).toBeLessThan(0.02);
      expect(Math.abs(a.leafAngle)).toBeLessThan(0.1);
    }
  });
});
