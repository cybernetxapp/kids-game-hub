import { FOODS } from '../data/foods';
import { DEFAULT_ROOM, ITEMS, ROOM_SLOTS } from '../data/items';
import { SPECIES } from '../data/species';
import { FORMS, STAGES, type RoomSetup, type Season } from '../engine/types';
import { GardenScene } from './GardenScene';
import { drawCrop, drawGarden, drawGardenFront, gardenLayout } from './gardenArt';
import { drawFood } from './itemArt';
import { type Expr, basePose } from './kit';
import { drawEgg, drawPet } from './petArt';
import { drawRoom, layoutRoom } from './roomArt';

/**
 * Draws everything on a canvas that is as strict as a real browser: negative radii, broken
 * numbers, unknown colours and unbalanced save/restore fail the test instead of the game.
 */
function strictContext() {
  let depth = 0;
  let calls = 0;
  const color = (v: unknown) => {
    if (typeof v !== 'string') return;
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) && !/^(rgba?|hsla?)\([^a-z]*\)$/i.test(v)) throw new Error(`bad colour "${v}"`);
  };
  const radiusArgs: Record<string, number[]> = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] };
  const props: Record<string | symbol, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(props, {
    get(target, prop) {
      if (prop in target) return target[prop];
      const name = String(prop);
      return (...args: unknown[]) => {
        calls++;
        for (const a of args.flat()) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${name}(${args.join(', ')})`);
        for (const i of radiusArgs[name] ?? []) if ((args[i] as number) < 0) throw new Error(`${name}: negative radius ${args[i]}`);
        if (name === 'save') depth++;
        if (name === 'restore' && --depth < 0) throw new Error('restore without save');
        if (name.startsWith('create')) return { addColorStop: (at: number, c: string) => {
          if (!(at >= 0 && at <= 1)) throw new Error(`colour stop ${at}`);
          color(c);
        } };
        return undefined;
      };
    },
    set(target, prop, value) {
      if (prop === 'fillStyle' || prop === 'strokeStyle') color(value);
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`${String(prop)} = ${value}`);
      target[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, done: () => {
    expect(depth).toBe(0);
    expect(calls).toBeGreaterThan(5);
  } };
}

const TIMES = [0, 0.7, 13.37, 4000.1];
const look = { palette: 0, pattern: 'none' as const, eyes: 'round' as const };

describe('artwork draws cleanly on a strict canvas', () => {
  it.each(SPECIES.map((s) => s.id))('%s: every stage, form, mood and flourish', (species) => {
    const exprs: Expr[] = ['normal', 'happy', 'sad', 'sleepy', 'asleep', 'sick', 'surprised', 'cheeky', 'love', 'yum', 'cry', 'confused', 'bitter', 'calling'];
    const { ctx, done } = strictContext();
    for (const stage of STAGES.filter((s) => s !== 'egg')) for (const form of stage === 'adult' || stage === 'senior' ? [null, ...FORMS] : [null]) exprs.forEach((expr, i) => {
      const pose = { ...basePose(TIMES[i % 4]), expr, special: (i % 3) / 2, shy: (i % 3) / 2, blink: (i % 2) as number, walk: i / 5, asleep: expr === 'asleep' };
      const patterns = ['none', 'spots', 'stripes', 'hearts', 'stars'] as const;
      const eyes = ['round', 'sparkle', 'lashes', 'button'] as const;
      drawPet(ctx, { species, stage, form, look: { palette: i % 3, pattern: patterns[i % 5], eyes: eyes[i % 4] }, wear: {} }, pose, 100, 200, 150);
    });
    drawEgg(ctx, species, look, 100, 200, 100, 1, 0.8, false);
    done();
  });

  it('every accessory on every creature', () => {
    const { ctx, done } = strictContext();
    for (const s of SPECIES) for (const item of ITEMS.filter((i) => ['hat', 'face', 'neck', 'body', 'sleep', 'effect'].includes(i.cat))) {
      drawPet(ctx, { species: s.id, stage: 'teen', form: null, look, wear: { [item.cat]: item.id } }, { ...basePose(2.2), asleep: item.cat === 'sleep' }, 100, 200, 150);
    }
    done();
  });

  it('every food, whole and half eaten', () => {
    const { ctx, done } = strictContext();
    for (const f of FOODS) for (const eaten of [0, 0.5, 1]) drawFood(ctx, f.id, 50, 50, 40, eaten, 3);
    done();
  });

  it('every room item, at every time of day, tidy or messy, in any shape of room', () => {
    const { ctx, done } = strictContext();
    for (const { slot, cat } of ROOM_SLOTS) for (const item of ITEMS.filter((i) => i.cat === cat)) {
      const room: RoomSetup = { ...DEFAULT_ROOM, [slot]: item.id };
      [0, 6.2, 12, 18.3, 23.9].forEach((hour, i) => {
        const [W, H] = [[360, 620], [700, 300], [200, 200], [1200, 700], [192, 192]][i];
        const L = layoutRoom(W, H, room);
        for (const layer of ['back', 'bed', 'light'] as const) drawRoom(ctx, L, room, { messy: i % 2 === 1, hour, lightsOn: i % 2 === 0, poops: i * 2, t: TIMES[i % 4], calm: i === 1, grime: i / 4, tucked: i / 4 }, layer);
      });
    }
    done();
  });

  it('the garden in every season, time of day and shape', () => {
    const { ctx, done } = strictContext();
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as Season[]) for (const hour of [0, 6, 12, 18, 21]) for (const [W, H] of [[340, 420], [760, 280], [200, 160]]) for (const t of TIMES) {
      const L = gardenLayout(W, H);
      const state = { hour, season, t, swing: 0.3, splash: t > 1 ? 1 : 0, plots: [null, { crop: 'corn' as const, growth: 1, thirsty: false }, { crop: 'carrot' as const, growth: 0.6, thirsty: true }, { crop: 'strawberry' as const, growth: 0.8, thirsty: false }, { crop: 'corn' as const, growth: 0, thirsty: true }] };
      drawGarden(ctx, L, state);
      drawGardenFront(ctx, L, state, t > 1);
    }
    for (const crop of ['corn', 'carrot', 'strawberry'] as const) for (let g = 0; g <= 1; g += 0.05) drawCrop(ctx, crop, g, 20, 40, 0.7);
    done();
  });

  it('the garden scene runs from its very first frame, through swinging and splashing', () => {
    const { ctx } = strictContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
    // a first frame stamped earlier than the start used to crash the game
    let frame: FrameRequestCallback = () => {};
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
      frame = f;
      return 1;
    });
    const scene = new GardenScene(document.createElement('canvas'), { onPlot() {}, onSwing() {}, onPond() {}, onPet() {} });
    scene.setInput({ pet: { species: 'flap', stage: 'child', form: null, look, wear: {} }, expr: 'normal', hour: 12, season: 'spring', plots: [null, null, null, null, null], calm: false, paused: false });
    frame(performance.now() - 500);
    for (const play of ['swing', 'splash', 'cheer', 'pet'] as const) {
      scene.react(play);
      for (let i = 0; i < 400; i++) scene.step(1 / 30);
    }
    scene.dispose();
    vi.restoreAllMocks();
  });
});
