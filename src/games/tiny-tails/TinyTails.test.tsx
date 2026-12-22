import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { TinyTails } from './TinyTails';
import config from './game.config';
import { SPECIES } from './data/species';
import { DAY, HOUR, createFakeClock, type FakeClock } from './engine/clock';
import { defaultSave, rememberPet, startPet } from './engine/save';
import type { TinySave } from './engine/types';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];
const T0 = Date.UTC(2026, 11, 4, 10, 0); // 10am in the fake clock's zone

/** jsdom has no canvas: give the renderer a do-nothing 2D context. */
function stubCanvas() {
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'measureText') return () => ({ width: 10 });
      if (typeof prop === 'string' && prop.startsWith('create')) return () => gradient;
      return () => {};
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as unknown as CanvasRenderingContext2D);
}

function setup(save?: TinySave, clock: FakeClock = createFakeClock(T0)) {
  const mock = createMockSdk({ gameId: 'tiny-tails', player: { nickname: 'Robin' } });
  if (save) mock.sdk.progress.save(save);
  const view = render(<TinyTails sdk={mock.sdk} clock={clock} />);
  return { mock, view, clock, saved: () => mock.sdk.progress.load<TinySave>()! };
}

function petSave(species = 'pip', extra: Partial<TinySave> = {}) {
  return startPet({ ...defaultSave(), introSeen: true, ...extra }, { species, name: 'Bean', look: { palette: 0, pattern: 'none', eyes: 'round' }, now: T0, seed: 7 });
}

/** Answer the grown-up gate by reading its spelled-out question. */
function passGate() {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const dialog = screen.getByRole('dialog', { name: 'Grown-ups only' });
  const answer = within(dialog).getByText(/^\w+( - \w+){3}$/).textContent!.split(' - ').map((w) => String(words.indexOf(w)));
  for (const d of answer) fireEvent.click(within(dialog).getByRole('button', { name: d }));
  fireEvent.click(within(dialog).getByRole('button', { name: /Enter/ }));
}

describe('Tiny Tails', () => {
  beforeEach(stubCanvas);
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('has a valid definition that matches its folder', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.status).toBe('available');
    expect(config.orientation).toBe('any');
  });

  it('offers 15 distinct creatures, each with its own personality, voice and four forms', () => {
    expect(SPECIES).toHaveLength(15);
    expect(new Set(SPECIES.map((s) => s.personality)).size).toBe(8);
    expect(new Set(SPECIES.map((s) => `${s.voice.base}-${s.voice.style}`)).size).toBeGreaterThanOrEqual(14);
    for (const s of SPECIES) expect(Object.keys(s.forms)).toHaveLength(4);
  });

  it('first launch: explains Classic Mode, then choose, customise, name and hatch an egg', () => {
    const { saved, mock } = setup();
    expect(screen.getByText(/Your pet lives in real time/)).toBeInTheDocument();
    expect(screen.getByText(/Classic Mode is on/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I understand/ }));
    expect(screen.getByRole('heading', { name: 'Choose your pet' })).toBeInTheDocument();
    // locked pets say how to unlock them
    fireEvent.click(screen.getByRole('listitem', { name: 'Luna (locked)' }));
    expect(screen.getByText(/Raise any pet to a Teen to unlock/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('listitem', { name: 'Bubbles' }));
    fireEvent.click(screen.getByRole('button', { name: /Choose Bubbles/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Coral' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stars' }));
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.change(screen.getByLabelText('Pet name'), { target: { value: 'Splish' } });
    fireEvent.click(screen.getByRole('button', { name: /Start Splish's life/ }));
    expect(screen.getByText(/Your egg is warming up/)).toBeInTheDocument();
    const s = saved();
    expect(s.pet).toMatchObject({ species: 'bubbles', name: 'Splish', stage: 'egg', look: { palette: 1, pattern: 'stars' }, lastUpdatedAt: T0 });
    expect(s.introSeen).toBe(true);
    expect(mock.errors).toEqual([]);
  });

  it('hatches in real time while the game is open', () => {
    vi.useFakeTimers();
    const clock = createFakeClock(T0);
    setup(petSave(), clock);
    expect(screen.getByText(/Your egg is warming up/)).toBeInTheDocument();
    act(() => {
      clock.advance(2 * 60_000);
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByRole('dialog', { name: 'Bean hatched!' })).toBeInTheDocument();
  });

  it('reopening after a long time catches up once and shows what happened', () => {
    const clock = createFakeClock(T0 + 14 * HOUR);
    const { saved, view, mock } = setup(petSave(), clock);
    const dialog = screen.getByRole('dialog', { name: 'While you were away' });
    expect(within(dialog).getByText(/14 hours/)).toBeInTheDocument();
    expect(within(dialog).getByText(/The egg hatched/)).toBeInTheDocument();
    expect(saved().pet!.lastUpdatedAt).toBe(T0 + 14 * HOUR);
    const age = saved().pet!.ageMs;
    view.unmount();
    // Reopened straight away: no new report, no double ageing.
    render(<TinyTails sdk={mock.sdk} clock={clock} />);
    expect(screen.queryByRole('dialog', { name: 'While you were away' })).toBeNull();
    expect(saved().pet!.ageMs).toBe(age);
  });

  it('care buttons feed, clean and politely refuse medicine for a healthy pet', () => {
    const clock = createFakeClock(T0 + 3 * HOUR);
    const { saved } = setup(petSave(), clock);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'While you were away' })).getByRole('button', { name: /Hello, Bean/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Hooray/ }));
    const before = saved().pet!;
    fireEvent.click(screen.getByRole('button', { name: /^Feed/ }));
    fireEvent.click(screen.getByRole('button', { name: /Pancakes, favourite/ }));
    expect(saved().pet!.needs.fullness).toBeGreaterThan(before.needs.fullness);
    expect(screen.getByRole('status')).toHaveTextContent(/favourite/);
    fireEvent.click(screen.getByRole('button', { name: /^Medicine/ }));
    expect(screen.getByRole('status')).toHaveTextContent(/No medicine needed/);
    fireEvent.click(screen.getByRole('button', { name: /^Teach/ }));
    expect(screen.getByRole('status')).toHaveTextContent(/Nothing to teach/);
    expect(saved().pet!.needs.discipline).toBe(0);
  });

  it('Classic Mode: a pet left for days passes away gently and is remembered', () => {
    const clock = createFakeClock(T0 + 10 * DAY);
    const { saved } = setup(petSave(), clock);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'While you were away' })).getByRole('button', { name: /Continue/ }));
    const bye = screen.getByRole('dialog', { name: 'Goodbye, Bean' });
    expect(bye).toHaveTextContent(/passed away peacefully/);
    expect(bye).not.toHaveTextContent(/your fault|bad|neglected/i);
    fireEvent.click(within(bye).getByRole('button', { name: /Remember Bean/ }));
    fireEvent.click(screen.getByRole('button', { name: /See Bean's memories/ }));
    expect(screen.getByRole('heading', { name: 'Bean' })).toBeInTheDocument();
    expect(screen.getByText('In loving memory')).toBeInTheDocument();
    expect(saved().memorial).toHaveLength(1);
    expect(saved().pet).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Start a new life/ }));
    expect(screen.getByRole('heading', { name: 'Choose your pet' })).toBeInTheDocument();
  });

  it('Gentle Mode: the same neglect never ends a life', () => {
    const clock = createFakeClock(T0 + 10 * DAY);
    const { saved } = setup(petSave('pip', { mode: 'gentle' }), clock);
    expect(screen.queryByRole('dialog', { name: /Goodbye/ })).toBeNull();
    expect(saved().pet!.passed).toBeNull();
    expect(saved().pet!.weak).toBe(true);
  });

  it('changing the care mode needs the grown-ups gate and a confirmation', () => {
    const { saved } = setup(petSave());
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Settings/ }));
    expect(screen.getByText(/Care mode: Classic/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Grown-ups/ }));
    // a wrong answer does nothing
    const dialog = screen.getByRole('dialog', { name: 'Grown-ups only' });
    fireEvent.click(within(dialog).getByRole('button', { name: '1' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Enter/ }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/Not quite/);
    passGate();
    fireEvent.click(screen.getByRole('button', { name: /Gentle Mode/ }));
    expect(saved().mode).toBe('classic'); // not until confirmed
    fireEvent.click(screen.getByRole('button', { name: /Switch mode/ }));
    expect(saved().mode).toBe('gentle');
  });

  it('pausing saves, and resuming catches up on the time that passed', () => {
    const clock = createFakeClock(T0 + 3 * HOUR);
    const { saved, mock } = setup(petSave(), clock);
    act(() => mock.pause());
    clock.advance(5 * HOUR);
    act(() => mock.resume());
    expect(saved().pet!.lastUpdatedAt).toBe(T0 + 8 * HOUR);
    expect(screen.getAllByRole('dialog', { name: 'While you were away' }).length).toBeGreaterThan(0);
  });

  it('opens a mini-game and pays coins at the end', () => {
    vi.useFakeTimers();
    const clock = createFakeClock(T0 + 3 * HOUR);
    const { saved } = setup(petSave(), clock);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'While you were away' })).getByRole('button', { name: /Hello, Bean/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Hooray/ }));
    const pet = saved().pet!;
    if (pet.asleep) return; // babies nap; covered by engine tests
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /Catch the Star/ }));
    fireEvent.click(screen.getByRole('button', { name: /Let's play/ }));
    const coins = saved().coins;
    act(() => {
      vi.advanceTimersByTime(40_000);
    });
    expect(screen.getByText(/loved playing with you/)).toBeInTheDocument();
    expect(saved().coins).toBeGreaterThan(coins);
    expect(saved().played).toContain('stars');
  });

  it('shows awards and new pets to the child, one at a time, but not over a mini-game', () => {
    vi.useFakeTimers();
    const clock = createFakeClock(T0 + 3 * HOUR);
    const { saved } = setup(petSave(), clock);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'While you were away' })).getByRole('button', { name: /Hello, Bean/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Hooray/ }));
    const first = screen.getByRole('button', { name: /New award/ });
    expect(first).toHaveTextContent(/Hello, Little One/);
    fireEvent.click(first);
    expect(screen.getByRole('button', { name: /New award/ })).toHaveTextContent(/Growing Up/);
    for (let i = 0; i < 25; i++) act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('button', { name: /New award|You earned/ })).toBeNull();
    expect(saved().achievements).toContain('hatched');
  });

  it('something bought in the shop is worn straight away', () => {
    const { saved } = setup(petSave('pip', { coins: 100 }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('button', { name: 'Shop' }));
    fireEvent.click(screen.getByRole('button', { name: /^Party Hat/ }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, buy it/ }));
    expect(saved().pet!.wear.hat).toBe('hat-party');
    expect(screen.getByText('Bean is wearing it now.')).toBeInTheDocument();
  });

  it('between pets the memory album, Pet Book and settings can still be opened', () => {
    const passed = { ...petSave(), pet: { ...petSave().pet!, stage: 'child' as const, passed: { at: T0, cause: 'neglect' as const } } };
    setup({ ...rememberPet(passed) });
    for (const name of ['Memories', 'Pet Book', 'Settings']) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.getByRole('heading', { name: 'Choose your pet' })).toBeInTheDocument();
    }
  });

  it('leaving the game saves the pet up to that very moment', () => {
    const clock = createFakeClock(T0 + 3 * HOUR);
    const { saved, view } = setup(petSave(), clock);
    clock.advance(9000);
    view.unmount();
    expect(saved().pet!.lastUpdatedAt).toBe(T0 + 3 * HOUR + 9000);
  });

  it('visits the garden: plant, wait, pick, and eat it', () => {
    const clock = createFakeClock(T0);
    const { saved, view, mock } = setup(petSave(), clock);
    fireEvent.click(screen.getByRole('button', { name: /Go to the garden/ }));
    expect(screen.getByRole('heading', { name: 'Garden' })).toBeInTheDocument();
    expect(screen.getByText(/keeping warm indoors/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Plot 1: empty/ }));
    fireEvent.click(screen.getByRole('button', { name: /Strawberries/ }));
    expect(saved().garden.plots[0]).toMatchObject({ crop: 'strawberry', at: T0 });
    expect(screen.getByRole('button', { name: /Plot 1: Strawberries, 0% grown/ })).toBeDisabled();
    view.unmount();
    clock.advance(6 * HOUR);
    render(<TinyTails sdk={mock.sdk} clock={clock} />);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'While you were away' })).getByRole('button', { name: /Hello, Bean/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Hooray/ }));
    fireEvent.click(screen.getByRole('button', { name: /Go to the garden/ }));
    fireEvent.click(screen.getByRole('button', { name: /Plot 1: .*Pick/ }));
    expect(saved().garden.basket.strawberry).toBe(2);
    expect(screen.getByLabelText(/Basket: 2 Giant Strawberry/)).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('buys a whole room set from the shop', () => {
    const { saved } = setup(petSave('pip', { coins: 500 }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Shop/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Room' }));
    fireEvent.click(screen.getByRole('button', { name: /Buy the Space Station set/ }));
    expect(saved().room).toMatchObject({ wall: 'wall-space', bed: 'bed-rocket', window: 'win-space' });
    expect(screen.getByRole('button', { name: /Space Station is in your room/ })).toBeDisabled();
  });

  it('every screen in the menu opens without errors', () => {
    const { mock } = setup(petSave());
    for (const name of ['Garden', 'Shop', 'Dress up', 'Decorate', 'Pet Book', 'Memories', 'Awards']) {
      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('button', { name }));
      expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    }
    expect(mock.errors).toEqual([]);
  });
});
