import { DEFAULT_ROOM } from '../data/items';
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
    call: null, cheeky: false, personality: 'affectionate', bondLevel: 0, hour: 12, room: DEFAULT_ROOM, calm: false,
    paused: true, // the tests step time themselves
    ...patch,
  };
}

function open(memory: SceneMemory, i: SceneInput, width = W) {
  const canvas = document.createElement('canvas');
  const size = { width };
  canvas.getBoundingClientRect = () => ({ width: size.width, height: 400, left: 0, top: 0 }) as DOMRect;
  const scene = new PetScene(canvas, { onPetTap() {}, onToyTap() {}, onEggTap() {}, onCall() {}, onSfx() {} }, memory);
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
