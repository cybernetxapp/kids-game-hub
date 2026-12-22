import { act, fireEvent, render, screen } from '@testing-library/react';
import type { GameDefinition } from '@game-sdk';
// Test-only: the hub's own session and store, to prove nothing is lost when a child leaves early.
import { createGameSession } from '../../game-system/createGameSession';
import { createMemoryStore } from '../../storage/keyValueStore';
import { GameEngine } from './engine/GameEngine';
import { HopDash } from './HopDash';
import { LEVELS } from './levels';
import { defaultSave, loadSave, recordCompletion, writeSave } from './progress/progress';

vi.mock('./engine/GameEngine', async (load) => {
  const real = await load<typeof import('./engine/GameEngine')>();
  class Spy extends real.GameEngine {
    static last: Spy;
    constructor(...args: ConstructorParameters<typeof real.GameEngine>) {
      super(...args);
      Spy.last = this;
    }
  }
  return { ...real, GameEngine: Spy };
});

type Inside = { callbacks: { onDeath(i: object): void; onComplete(i: object): void; onSettled(): void }; world: { state: { time: number } } };
const inside = () => (GameEngine as unknown as { last: Inside }).last;

function open(kv = createMemoryStore(), id = 'ava') {
  const session = createGameSession({
    game: { id: 'hop-dash', version: '2.1.0', orientation: 'landscape' } as GameDefinition,
    player: { id, nickname: id, avatar: { id: 'fox', emoji: '🦊', color: '#fff', label: 'Fox' } },
    kv,
    getSettings: () => ({ soundEnabled: false, musicEnabled: false, reducedMotion: true }),
    subscribeSettings: () => () => {},
    onExit: () => {},
    onError: (e) => {
      throw e;
    },
  });
  const view = render(<HopDash sdk={session.sdk} />);
  return { kv, session, view };
}

const start = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('nothing is lost when a child leaves', () => {
  beforeEach(() => {
    const ctx = new Proxy({} as Record<string | symbol, unknown>, {
      get: (t, p) =>
        p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : String(p).startsWith('create') ? () => ({ addColorStop() {} }) : () => {},
      set: (t, p, v) => ((t[p] = v), true),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  });
  afterEach(() => vi.restoreAllMocks());

  it('saves a win before the result panel appears', () => {
    const { session } = open();
    start(/^Start/);
    act(() => inside().callbacks.onComplete({ stars: 5, distance: 497 }));
    expect(screen.queryByText(/Level complete/)).toBeNull();
    expect(loadSave(session.sdk).levels['sunny-start']).toMatchObject({ completed: true, stars: 5, completions: 1 });
    act(() => inside().callbacks.onSettled());
    expect(screen.getByText(/Level complete/)).toBeInTheDocument();
    expect(loadSave(session.sdk).levels['sunny-start'].completions).toBe(1);
  });

  it('keeps the Endless Hop distance when pausing, and still celebrates it afterwards', () => {
    const kv = createMemoryStore();
    writeSave(open(kv).session.sdk, { ...recordCompletion(defaultSave(), LEVELS[0].id, 0).save, endlessBest: 50 });
    document.body.innerHTML = '';
    const { session } = open(kv);
    start(/^Levels/);
    start(/^Endless Hop/);
    inside().world.state.time = 20; // 160 tiles
    act(() => session.pause());
    expect(loadSave(session.sdk).endlessBest).toBe(160);
    act(() => session.resume());
    act(() => {
      inside().callbacks.onDeath({ progress: 0.01, cause: 'spike', hasCheckpoint: false, distance: 160 });
      inside().callbacks.onSettled();
    });
    expect(screen.getByText('New best!')).toBeInTheDocument();
  });

  it('keeps progress when the game is closed mid-run, without counting a try, for that child only', () => {
    const { kv, view, session } = open();
    start(/^Start/);
    inside().world.state.time = 35; // about half way
    view.unmount();
    session.dispose({ finalSave: true });
    const ava = loadSave(open(kv).session.sdk).levels['sunny-start'];
    expect(ava).toMatchObject({ completed: false, attempts: 0 });
    expect(ava.bestPercent).toBeGreaterThan(40);
    expect(loadSave(open(kv, 'ben').session.sdk)).toEqual(defaultSave());
  });

  it('offers Easy Mode after three crashes in a row, and restarts in it', () => {
    const { session } = open();
    start(/^Start/);
    for (let i = 1; i <= 3; i++) {
      act(() => {
        inside().callbacks.onDeath({ progress: 0.2, cause: 'spike', hasCheckpoint: false, distance: 90 });
        inside().callbacks.onSettled();
      });
      if (i < 3) {
        expect(screen.queryByText(/Make it easier/)).toBeNull();
        start(/Try again/);
      }
    }
    start(/Make it easier/);
    expect(loadSave(session.sdk).easyMode).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
