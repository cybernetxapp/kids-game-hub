import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMockSdk } from '@game-sdk';
import { SafariAudio } from './audio/voice';
import { PRESET_EXPLORERS } from './data/rewards';
import { recordSkill } from './engine/mastery';
import { completeMission, completePractice, defaultSave, nextTreasure } from './engine/progress';
import { repairSave } from './engine/save';
import { TOLERANCE, TraceTracker } from './engine/trace';
import type { ActiveRun, SafariSave } from './engine/types';
import { LETTER_BY_ID } from './data/letters';
import { LetterSafari } from './LetterSafari';

/**
 * What a child actually hears and sees while moving around the game: which spoken lines finish,
 * what happens on leaving, pausing and coming back, and that damaged saves are survivable.
 *
 * jsdom has no Web Audio, so this stand-in "plays" every clip for CLIP_MS and logs what happened.
 */

const CLIP_MS = 100;
let started: string[] = [];
let finished: string[] = [];

class FakeSource {
  buffer: { id: string } | null = null;
  onended: (() => void) | null = null;
  private timer = 0;
  connect<T>(n: T) {
    return n;
  }
  start() {
    const id = this.buffer!.id;
    started.push(id);
    this.timer = window.setTimeout(() => {
      finished.push(id);
      this.onended?.();
    }, CLIP_MS);
  }
  stop() {
    window.clearTimeout(this.timer);
    this.onended?.();
  }
}
const param = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ gain: param(), frequency: param(), type: '', connect: (n: unknown) => n, disconnect() {}, start() {}, stop() {} });
class FakeAudioContext {
  static last: FakeAudioContext;
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  constructor() {
    FakeAudioContext.last = this;
  }
  createGain = node;
  createOscillator = node;
  createBiquadFilter = node;
  createBuffer = () => ({ id: 'noise', getChannelData: () => new Float32Array(1) });
  createBufferSource = () => new FakeSource();
  decodeAudioData = (id: string) => Promise.resolve({ id, duration: CLIP_MS / 1000 });
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  suspend = vi.fn(() => {
    this.state = 'suspended';
    return Promise.resolve();
  });
  close = () => Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
  started = [];
  finished = [];
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('fetch', (url: string) => Promise.resolve({ arrayBuffer: () => Promise.resolve(/([^/]+)\.mp3/.exec(url)![1]) }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Lets time go by in small steps, so React shows each change before the next clip or timer. */
async function pass(ms: number) {
  for (let t = 0; t < ms; t += 50) await act(() => vi.advanceTimersByTimeAsync(50));
}
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

function explorer(change: (s: SafariSave) => void = () => undefined): SafariSave {
  const s = defaultSave();
  s.explorer = PRESET_EXPLORERS[0];
  change(s);
  return s;
}
function open(save: SafariSave) {
  const mock = createMockSdk({ gameId: 'letter-safari', player: { nickname: 'Robin' }, settings: { soundEnabled: true, musicEnabled: false } });
  mock.sdk.progress.save(save);
  const view = render(<LetterSafari sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<SafariSave>()! };
}
const run = (r: Partial<ActiveRun>): ActiveRun => ({ kind: 'mission', id: 'a', steps: [], step: 0, results: [], startedAt: 5, ...r });

describe('Letter Safari: spoken lines are heard to the end', () => {
  it('welcomes the child before asking where to go', async () => {
    open(explorer());
    tap(/Play/);
    await pass(1500);
    expect(finished.slice(0, 2)).toEqual(['line-welcome', 'line-map']);
  });

  it('introduces an old friend, then asks the question once', async () => {
    open(explorer((s) => {
      s.active = run({ steps: [{ type: 'find-letter', target: 'l', variant: 'upper', review: true }, { type: 'meet', target: 'a' }] });
    }));
    tap(/Continue/);
    expect(screen.getByText('An old friend!')).toBeInTheDocument();
    await pass(4000);
    expect(finished).toEqual(['line-review', 'line-find-big', 'name-l']);
    expect(started).toEqual(finished);
  });

  it('starts Ranger Patrol with its own line, and does not repeat an introduction before every question', async () => {
    open(explorer((s) => {
      s.active = run({ kind: 'practice', id: 'practice', steps: [{ type: 'find-letter', target: 'l', variant: 'upper', review: true }, { type: 'find-letter', target: 'e', variant: 'lower', review: true }] });
    }));
    tap(/Continue/);
    await pass(3000);
    expect(finished[0]).toBe('line-practice');
    tap('Letter L');
    await pass(3000);
    expect(screen.getByText(/Find the small letter E/)).toBeInTheDocument();
    expect(finished).not.toContain('line-review');
  });

  it('says well done after an activity from the Letters board, and turns the music back on', async () => {
    const music = vi.spyOn(SafariAudio.prototype, 'setMusic');
    open(explorer());
    tap('Letters');
    tap(/^B b/);
    tap('Meet');
    tap('Next');
    await pass(1500);
    expect(finished).toContain('line-practice-done');
    expect(music).toHaveBeenLastCalledWith(true);
    music.mockRestore();
  });
});

describe('Letter Safari: leaving, pausing and coming back', () => {
  const lastQuestion = () => explorer((s) => {
    s.active = run({ steps: [{ type: 'meet', target: 'a' }, { type: 'find-letter', target: 'a', variant: 'upper' }], step: 1 });
  });

  it('stays where the child went when they leave during the praise', async () => {
    const { saved } = open(lastQuestion());
    tap(/Continue/);
    tap('Letter A');
    tap('Back to the map');
    await pass(3000);
    expect(screen.getByRole('heading', { name: 'Sunny Savannah' })).toBeInTheDocument();
    expect(saved().active).toMatchObject({ id: 'a', step: 1 }); // still there to carry on with
  });

  it('a word being blended goes quiet when the child leaves', async () => {
    open(explorer((s) => {
      s.active = run({ kind: 'trail', id: 'satpin', steps: [{ type: 'blend', target: 'pin' }] });
    }));
    tap(/Continue/);
    tap('Blend the sounds');
    await pass(150);
    tap('Back to the map');
    started = [];
    await pass(5000);
    expect(started.filter((id) => id.startsWith('snd-') || id.startsWith('line-blend'))).toEqual([]);
  });

  it('holds the game still while paused, then says the interrupted line again', async () => {
    const { mock } = open(lastQuestion());
    tap(/Continue/);
    await pass(CLIP_MS / 2);
    act(() => mock.pause());
    await pass(10_000);
    expect(finished).toEqual([]);
    act(() => mock.resume());
    await pass(1500);
    expect(finished).toEqual(['line-find-big', 'name-a']);
  });

  it('does not move on to the next question behind the pause screen', async () => {
    const { mock, saved } = open(explorer((s) => {
      s.active = run({ steps: [{ type: 'find-letter', target: 'a', variant: 'upper' }, { type: 'find-letter', target: 'a', variant: 'lower' }] });
    }));
    tap(/Continue/);
    tap('Letter A');
    act(() => mock.pause());
    await pass(10_000);
    expect(saved().active?.step).toBe(0);
    act(() => mock.resume());
    await pass(2000);
    expect(saved().active?.step).toBe(1);
  });

  it('keeps an unfinished mission when the child plays a single activity from the Letters board', async () => {
    const { saved } = open(lastQuestion());
    tap('Letters');
    tap(/^B b/);
    tap('Meet');
    tap('Next');
    await pass(500);
    expect(saved().active).toMatchObject({ kind: 'mission', id: 'a', step: 1 });
  });

  it('carries on with a half-finished mission when its bush is tapped again', async () => {
    const { saved } = open(lastQuestion());
    tap(/Continue/);
    tap('Back to the map');
    tap('Hiding place, letter A');
    expect(saved().active).toMatchObject({ id: 'a', step: 1 });
    expect(screen.getByText(/Find the big letter A/)).toBeInTheDocument();
  });

  it('goes back to the map from the camp and the book when that is where the child came from', () => {
    open(explorer());
    tap(/Play/);
    tap('Safari camp');
    tap('Home');
    expect(screen.getByRole('heading', { name: 'Safari Map' })).toBeInTheDocument();
    tap('Animal Book');
    tap('Home');
    expect(screen.getByRole('heading', { name: 'Safari Map' })).toBeInTheDocument();
  });

  it('wakes the sound after a phone call (iPhones call that state "interrupted")', () => {
    const audio = new SafariAudio();
    audio.open();
    FakeAudioContext.last.state = 'interrupted';
    audio.unlock();
    expect(FakeAudioContext.last.resume).toHaveBeenCalled();
    audio.dispose();
  });
});

describe('Letter Safari: help and rewards', () => {
  it('shows the answer once every wrong choice has gone', async () => {
    const { view } = open(explorer((s) => {
      s.active = run({ steps: [{ type: 'find-letter', target: 'a', variant: 'upper' }] });
    }));
    tap(/Continue/);
    const wrong = () => [...view.container.querySelectorAll<HTMLButtonElement>('.ls-choices button:not(:disabled)')].find((b) => b.textContent !== 'A')!;
    fireEvent.click(wrong());
    expect(view.container.querySelector('.is-reveal')).toBeNull();
    fireEvent.click(wrong());
    expect(view.container.querySelector('.is-reveal')).toHaveTextContent('A');
    await pass(1500);
    expect(finished).toContain('line-try-3');
  });

  it('announces the Sound Trail when the sixth animal opens it', () => {
    const s = defaultSave();
    const opened = ['a', 'h', 'l', 'e', 'z', 'v'].map((l) => completeMission(s, l, [1]).trailOpened);
    expect(opened).toEqual([false, false, false, false, false, true]);
  });

  it('announces the last of the 26 animals once', () => {
    const s = defaultSave();
    const all = 'abcdefghijklmnopqrstuvwxyz'.split('').map((l) => completeMission(s, l, [1]).allFound);
    expect(all.filter(Boolean)).toHaveLength(1);
    expect(all[25]).toBe(true);
    expect(completeMission(s, 'a', [1]).allFound).toBe(false);
  });

  it('shows a perfect Ranger Patrol as perfect, while it still adds two stars', () => {
    const s = defaultSave();
    expect(completePractice(s, [1, 1, 1, 1, 1, 1])).toMatchObject({ stars: 3, starsGained: 2 });
    expect(s.practiceStars).toBe(2);
  });

  it('names the next treasure that stars will win, and none once they are all won', () => {
    const s = defaultSave();
    expect(nextTreasure(s)).toEqual({ id: 'campfire', need: 3 });
    s.practiceStars = 3;
    expect(nextTreasure(s)).toEqual({ id: 'flag', need: 3 });
    s.practiceStars = 70;
    expect(nextTreasure(s)).toBeNull();
  });

  it('ends a Sound Trail stage with its own words, and says how close the next treasure is', async () => {
    open(explorer((s) => {
      s.practiceStars = 3;
      s.active = run({ kind: 'trail', id: 'satpin', steps: [{ type: 'sound-match', target: 's' }] });
      s.trail.satpin = { best: 3, plays: 1 };
    }));
    tap(/Continue/);
    tap('Letter s');
    await pass(2500);
    expect(screen.getByRole('heading', { name: 'Trail complete!' })).toBeInTheDocument();
    expect(finished).toContain('line-trail-done');
    expect(finished).not.toContain('line-mission-done');
    expect(screen.getByText(/more stars$/)).toBeInTheDocument();
  });

  it('keeps grown-up settings when progress is cleared', () => {
    const { saved, mock } = open(explorer((s) => {
      s.difficulty = 'beginner';
      s.slow = true;
      s.practiceStars = 9;
    }));
    void mock;
    tap('Progress');
    tap('Grown-ups');
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    for (const w of screen.getByText(/^\w+( - \w+){3}$/).textContent!.split(' - ')) tap(String(words.indexOf(w)));
    tap(/Clear Robin's/);
    tap('Yes, clear it');
    expect(saved()).toMatchObject({ practiceStars: 0, difficulty: 'beginner', slow: true, explorer: PRESET_EXPLORERS[0] });
  });
});

describe('Letter Safari: damaged saves', () => {
  it.each([
    ['an unknown activity', { type: 'juggle', target: 'a' }],
    ['an unknown letter', { type: 'find-letter', target: '?' }],
    ['a word that cannot be blended', { type: 'blend', target: 'elephant' }],
    ['a word that cannot be built', { type: 'build-word', target: 'elephant' }],
    ['nothing at all', null],
  ])('drops an unfinished run holding %s, so Play still works', (_, step) => {
    const s = repairSave({ active: { ...run({}), steps: [step] } });
    expect(s.active).toBeNull();
    open(explorer((x) => {
      x.active = { ...run({}), steps: [step] } as ActiveRun;
    }));
    tap(/Play/);
    expect(screen.getByRole('heading', { name: 'Safari Map' })).toBeInTheDocument();
  });

  it('keeps a good unfinished run exactly as it was', () => {
    const active = run({ steps: [{ type: 'meet', target: 'a' }, { type: 'trace', target: 'a', variant: 'lower' }, { type: 'sound-match', target: 'b', review: true }], step: 2, results: [1] });
    expect(repairSave({ active }).active).toEqual(active);
    const trail = run({ kind: 'trail', id: 'teams', steps: [{ type: 'sound-match', target: 'sh' }, { type: 'blend', target: 'ship' }, { type: 'middle-sound', target: 'chip' }] });
    expect(repairSave({ active: trail }).active).toEqual(trail);
  });

  it('replaces explorer choices that do not exist', () => {
    const e = repairSave({ explorer: { ...PRESET_EXPLORERS[1], hairStyle: 'mohawk', hat: 7 } }).explorer!;
    expect(e.hairStyle).toBe(PRESET_EXPLORERS[0].hairStyle);
    expect(e.hat).toBe(PRESET_EXPLORERS[0].hat);
    expect(e.shirt).toBe(PRESET_EXPLORERS[1].shirt);
  });

  it('loads a save from the previous version with nothing lost', () => {
    const old = explorer((s) => {
      completeMission(s, 'a', [1, 1, 0]);
      recordSkill(s, 'a', 'sound', true, 1000);
      s.trail.satpin = { best: 2, plays: 4 };
      s.practiceStars = 11;
      s.confusions = { 'b>d': 2 };
      s.words = { pin: { blended: 2, built: 1, attempts: 3 } };
      s.camp = { placed: { '3': 'campfire' }, seen: ['tent', 'campfire'] };
      s.totalAnswers = 9;
      s.firstTryAnswers = 7;
    });
    expect(repairSave(JSON.parse(JSON.stringify(old)))).toEqual(old);
  });
});

describe('Letter Safari: forgiving finger tracing', () => {
  const l = () => new TraceTracker(LETTER_BY_ID.l.trace.lower, TOLERANCE.standard);

  it('starts when a finger that landed in the wrong place slides to the green dot', () => {
    const t = l();
    const points = t.current!.points;
    expect(t.down({ x: points[0].x + 45, y: points[0].y })).toBe(false);
    expect(t.move({ x: points[0].x + 30, y: points[0].y })).toBe(false);
    for (const p of points) t.move(p);
    expect(t.done).toBe(true);
  });

  it('ignores a second finger or a resting palm', () => {
    // jsdom has no SVG geometry, so letter units and screen units are the same here.
    const proto = SVGElement.prototype as unknown as Record<string, unknown>;
    proto.getScreenCTM = () => ({ inverse: () => null });
    proto.createSVGPoint = () => ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } });
    const { view } = open(explorer((s) => {
      s.active = run({ steps: [{ type: 'trace', target: 'l', variant: 'lower' }] });
    }));
    tap(/Continue/);
    const pad = view.container.querySelector('.ls-trace__svg')!;
    const at = (type: string, id: number, p: { x: number; y: number }) => {
      const e = new MouseEvent(type, { bubbles: true, clientX: p.x, clientY: p.y });
      Object.defineProperty(e, 'pointerId', { value: id });
      fireEvent(pad, e);
    };
    const points = l().current!.points;
    const palm = { x: 95, y: 130 };
    at('pointerdown', 1, palm); // the palm lands first
    at('pointerdown', 2, points[0]);
    points.slice(0, 10).forEach((p) => at('pointermove', 2, p));
    at('pointerup', 1, palm); // lifting it must not stop the finger
    points.slice(10).forEach((p) => at('pointermove', 2, p));
    expect(view.container.querySelector('.ls-trace .ls-sparkles')).not.toBeNull();
    delete proto.getScreenCTM;
    delete proto.createSVGPoint;
  });

  it('follows a quick finger that reports only a few places', () => {
    for (const level of ['beginner', 'standard', 'challenge'] as const) {
      const t = new TraceTracker([[['L', 50, 10, 10, 100]]], TOLERANCE[level]);
      t.down({ x: 50, y: 10 });
      t.move({ x: 30, y: 55 });
      t.move({ x: 10, y: 100 });
      expect(t.done).toBe(true);
    }
  });

  it('still needs the finger to go round a curve, not straight across it', () => {
    const t = new TraceTracker([[['A', 50, 55, 45, 0, 180]]], TOLERANCE.beginner);
    t.down({ x: 95, y: 55 });
    t.move({ x: 5, y: 55 });
    expect(t.done).toBe(false);
  });

  it('needs a finger on the screen', () => {
    const t = l();
    for (const p of t.current!.points) t.move(p);
    expect(t.progress).toBe(0);
  });
});
