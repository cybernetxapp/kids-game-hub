import { DEFAULT_ROOM } from '../data/items';
import * as roomArt from './roomArt';
import type { RoomLayout } from './roomArt';
import { PetScene, newSceneMemory, type SceneInput, type SceneMemory } from './Scene';

/** The room scene is rebuilt whenever the child comes back from another screen. */

const W = 400;
/** Where the bed stands, as a fraction of the room. */
const BED = 0.77;

function stubContext() {
  const gradient = { addColorStop() {} };
  return new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, p) => (p in t ? t[p] : typeof p === 'string' && p.startsWith('create') ? () => gradient : () => {}),
    set: (t, p, v) => {
      t[p] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

interface Inside {
  x: number;
  act: { kind: string; t: number; dur: number; reaction?: string };
  ball: unknown;
  parts: { kind: string }[];
  facing: number;
}
const inside = (s: PetScene) => s as unknown as Inside;

function input(patch: Partial<SceneInput> = {}): SceneInput {
  return {
    pet: { species: 'pip', stage: 'child', form: null, look: { palette: 0, pattern: 'none', eyes: 'round' }, wear: {} },
    egg: false, hatchIn: 0, passed: false, asleep: false, lightsOn: true, weak: false, sick: 0, poops: 0,
    needs: { fullness: 80, happy: 80, energy: 80, hygiene: 100, health: 100, discipline: 0, weight: 50 },
    call: null, cheeky: false, messy: false, personality: 'affectionate', bondLevel: 0, hour: 12, room: DEFAULT_ROOM, calm: false,
    paused: true, // the tests step time themselves
    ...patch,
  };
}

function open(memory: SceneMemory, i: SceneInput, width = W) {
  const canvas = document.createElement('canvas');
  const size = { width };
  canvas.getBoundingClientRect = () => ({ width: size.width, height: 400, left: 0, top: 0 }) as DOMRect;
  const scene = new PetScene(canvas, { onThing() {}, onPetTap() {}, onToyTap() {}, onEggTap() {}, onCall() {}, onSfx() {} }, memory);
  scene.setInput(i);
  return { scene, size };
}
const run = (s: PetScene, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) s.step(1 / 30);
};

describe('room scene', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => stubContext());
  });
  afterEach(() => vi.restoreAllMocks());

  it('a sleeping pet is already in bed when the room opens, every time', () => {
    const memory = newSceneMemory();
    for (let visit = 0; visit < 3; visit++) {
      const { scene } = open(memory, input({ asleep: true }));
      expect(inside(scene).x).toBeCloseTo(W * BED);
      run(scene, 1);
      expect(inside(scene).x).toBeCloseTo(W * BED);
      scene.dispose();
    }
  });

  it('a pet put to bed while we watch still walks there', () => {
    const { scene } = open(newSceneMemory(), input());
    const start = inside(scene).x;
    scene.setInput(input({ asleep: true }));
    run(scene, 0.2);
    expect(inside(scene).x).toBeGreaterThan(start);
    expect(inside(scene).x).toBeLessThan(W * BED - 4);
    run(scene, 8);
    expect(Math.abs(inside(scene).x - W * BED)).toBeLessThanOrEqual(4);
  });

  it('an awake pet is where we left it after visiting another screen', () => {
    const memory = newSceneMemory();
    const first = open(memory, input()).scene;
    inside(first).x = 100;
    inside(first).facing = -1;
    first.dispose();
    const second = open(memory, input()).scene;
    expect(inside(second).x).toBeCloseTo(100);
    expect(inside(second).facing).toBe(-1);
  });

  it('falling asleep ends dancing, toys and balls', () => {
    const { scene } = open(newSceneMemory(), input());
    scene.react('ball');
    expect(inside(scene).ball).not.toBeNull();
    scene.setInput(input({ asleep: true }));
    expect(inside(scene).ball).toBeNull();
    expect(inside(scene).act.kind).toBe('idle');
    scene.react('dance');
    run(scene, 12);
    expect(inside(scene).act.kind).toBe('idle');
    expect(inside(scene).parts.some((p) => p.kind === 'note')).toBe(false);
  });

  it('messes, the bowl, the lamp and the bed can be tapped, and only act on the click', () => {
    const onThing = vi.fn();
    const canvas = document.createElement('canvas');
    canvas.getBoundingClientRect = () => ({ width: W, height: 400, left: 0, top: 0 }) as DOMRect;
    const scene = new PetScene(canvas, { onThing, onPetTap() {}, onToyTap() {}, onEggTap() {}, onCall() {}, onSfx() {} });
    scene.setInput(input({ poops: 1 }));
    const L = (scene as unknown as { L: RoomLayout }).L;
    const tap = (x: number, y: number) => {
      const at = { clientX: x, clientY: y, bubbles: true };
      canvas.dispatchEvent(new MouseEvent('pointerdown', at));
      canvas.dispatchEvent(new MouseEvent('pointerup', at));
      const early = onThing.mock.calls.length;
      canvas.dispatchEvent(new MouseEvent('click', at));
      return [early, onThing.mock.calls.length, onThing.mock.lastCall?.[0]];
    };
    expect(tap(L.poops[0].x, L.poops[0].y - 8)).toEqual([0, 1, 'poop']);
    expect(tap(L.bowl.x, L.bowl.y)).toEqual([1, 2, 'bowl']);
    expect(tap(W * 0.07, L.floorTop - 20)).toEqual([2, 3, 'lamp']);
    expect(tap(L.bed.x, L.bed.y - 30)).toEqual([3, 4, 'bed']);
    expect(tap(W * 0.5, 20)[1]).toBe(4); // bare wall
    expect(tap(L.poops[3].x, L.poops[3].y)[1]).toBe(4); // a mess that isn't there
  });

  it('draws the slow scenery a few times a second, not on every frame', () => {
    const { scene } = open(newSceneMemory(), input());
    const spy = vi.spyOn(roomArt, 'drawRoom');
    run(scene, 2);
    const layers = spy.mock.calls.map((c) => c[4]);
    expect(layers.filter((l) => l === 'things')).toHaveLength(60);
    expect(layers.filter((l) => l === 'scenery').length).toBeLessThanOrEqual(26);
    expect(layers.filter((l) => l === 'scenery').length).toBeGreaterThan(10);
  });

  it('turning the phone keeps a sleeping pet in its bed', () => {
    const { scene, size } = open(newSceneMemory(), input({ asleep: true }));
    size.width = 800;
    scene.resize();
    expect(inside(scene).x).toBeCloseTo(800 * BED);
  });

  it('chasing the ball does not flip back and forth every frame', () => {
    const { scene } = open(newSceneMemory(), input());
    scene.react('ball');
    let flips = 0;
    let last = inside(scene).facing;
    for (let i = 0; i < 90; i++) {
      scene.step(1 / 30);
      if (inside(scene).facing !== last) flips++;
      last = inside(scene).facing;
    }
    expect(flips).toBeLessThanOrEqual(5);
  });
});
