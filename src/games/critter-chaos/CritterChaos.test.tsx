import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { CritterChaos } from './CritterChaos';
import { ABILITY_IDS, MAX_ABILITY_LEVEL } from './data/abilities';
import { PACE } from './data/pace';
import { needXp } from './engine/sim';
import config from './game.config';
import { defaultSave, type CritterSave } from './progress/save';
import type { Runner } from './render/Runner';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];

/** jsdom has no canvas: give the renderer a do-nothing 2D context and path. */
class StubPath {}
for (const k of ['addPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo']) (StubPath.prototype as Record<string, unknown>)[k] = () => {};
function stubCanvas() {
  vi.stubGlobal('Path2D', StubPath);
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

const win = window as unknown as { __critter?: Runner };
const runner = () => win.__critter!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const tap = (name: string | RegExp) => fireEvent.click(button(name));

function setup(save: Partial<CritterSave> = {}) {
  const mock = createMockSdk({ gameId: 'critter-chaos', player: { nickname: 'Robin' } });
  mock.sdk.progress.save({ ...defaultSave(), tutorial: true, ...save });
  const view = render(<CritterChaos sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<CritterSave>()! };
}
function startRun() {
  tap('Play');
  tap(/^Play as/);
  tap(/^Whispering Woods/);
  tap(/^Start/);
}
/** Plays `n` steps of a quiet run: no critters unless the test adds them. */
function play(n: number) {
  act(() => {
    for (let i = 0; i < n; i++) runner().update(1 / 60);
  });
}
const quiet = () => {
  runner().sim.director.update = () => {};
};
const touch = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number, y: number, pointerId = 1) => {
  const e = new MouseEvent(type.toLowerCase(), { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(e, 'pointerId', { value: pointerId });
  fireEvent(screen.getByRole('application'), e);
};

describe('Critter Chaos', () => {
  beforeEach(() => {
    stubCanvas();
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('has a valid definition that matches its folder', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config).toMatchObject({ orientation: 'landscape', status: 'available' });
    expect(config.section ?? 'fun').toBe('fun');
  });

  it('shows the main menu with the player’s name and every section', () => {
    const { mock } = setup({ coins: 42 });
    expect(screen.getByRole('heading', { name: 'Critter Chaos' })).toBeInTheDocument();
    expect(screen.getByText('Robin')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    for (const name of ['Play', 'Dress Up', /^Critter Book/, /^Awards/, 'How to play', 'Settings']) expect(button(name)).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('opens and closes every menu screen', () => {
    const { mock } = setup({ coins: 500, owned: ['leafcap'], book: { slime: 4, giantslime: 1 }, evolutions: ['leaf'] });
    for (const [name, title] of [['Dress Up', 'Dress Up'], [/^Critter Book/, 'Critter Book'], [/^Awards/, 'Awards'], ['Settings', 'Settings']] as const) {
      tap(name);
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
      tap('Back');
    }
    expect(button('Play')).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('shows locked critters and worlds with what to do, and will not start with them', () => {
    setup();
    tap('Play');
    expect(screen.getAllByText('???')).toHaveLength(3);
    tap(/^Play as/);
    expect(button(/^Sugarland/)).toBeDisabled();
    expect(button(/^Whispering Woods/)).toBeEnabled();
  });

  it('buys a hat and puts it on', () => {
    const { saved } = setup({ coins: 100 });
    tap('Dress Up');
    tap(/^Leaf Cap/);
    expect(saved().owned).toEqual([]);
    tap(/^Get Leaf Cap/);
    expect(saved()).toMatchObject({ coins: 60, owned: ['leafcap'] });
    expect(saved().critters.nutty.hat).toBe('leafcap');
    tap(/^Leaf Cap, wearing it/);
    expect(saved().critters.nutty.hat).toBeNull();
  });

  it('shows how to play before the very first run only', () => {
    const { saved } = setup({ tutorial: false });
    startRun();
    const how = screen.getByRole('dialog', { name: 'How to play' });
    const t = runner().sim.t;
    act(() => vi.advanceTimersByTime(500));
    expect(runner().sim.t).toBe(t);
    fireEvent.click(within(how).getByRole('button', { name: /Let's go/ }));
    expect(saved().tutorial).toBe(true);
    act(() => vi.advanceTimersByTime(500));
    expect(runner().sim.t).toBeGreaterThan(t);
  });

  it('starts a run with the chosen critter, world and difficulty', () => {
    const { saved, mock } = setup({ stats: { ...defaultSave().stats, longest: 300 } });
    tap('Play');
    pick(/Bubbles/);
    tap(/^Play as Bubbles/);
    tap(/^Whispering Woods/);
    pick(/^Normal/);
    tap(/^Start/);
    expect(runner().sim.cfg).toMatchObject({ critter: 'bubbles', world: 'woods', difficulty: 'normal', mode: 'adventure' });
    expect(runner().sim.build.abilities[0].id).toBe('bubble');
    expect(saved().last).toMatchObject({ critter: 'bubbles', difficulty: 'normal' });
    expect(mock.errors).toEqual([]);
  });

  it('steers with a thumb anywhere on the screen, and stops when it lifts', () => {
    setup();
    startRun();
    quiet();
    touch('pointerDown', 200, 200);
    touch('pointerMove', 260, 200);
    play(40);
    const { player } = runner().sim;
    expect(player.x).toBeGreaterThan(40);
    expect(Math.abs(player.y)).toBeLessThan(1);
    // a second finger doesn't take the stick away when it lifts
    touch('pointerUp', 0, 0, 2);
    play(10);
    expect(player.vx).toBeGreaterThan(50);
    touch('pointerUp', 260, 200);
    play(60);
    expect(Math.abs(player.vx)).toBeLessThan(1);
  });

  it('can follow a finger instead', () => {
    setup({ settings: { ...defaultSave().settings, control: 'touch' } });
    startRun();
    quiet();
    touch('pointerDown', 5000, 0);
    play(30);
    expect(runner().sim.player.x).toBeGreaterThan(20);
    touch('pointerUp', 5000, 0);
    play(60);
    expect(Math.abs(runner().sim.player.vx)).toBeLessThan(1);
  });

  it('steers with the arrow keys and WASD', () => {
    setup();
    startRun();
    quiet();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    play(30);
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    const { x } = runner().sim.player;
    expect(x).toBeGreaterThan(30);
    fireEvent.keyDown(window, { key: 'w' });
    play(30);
    expect(runner().sim.player.y).toBeLessThan(-20);
    fireEvent.keyUp(window, { key: 'w' });
  });

  it('offers three cards at a level-up, ignores a stray tap, then carries on', () => {
    setup();
    startRun();
    quiet();
    runner().sim.gainXp(needXp(1));
    play(2);
    const panel = screen.getByRole('dialog', { name: /Pick one/ });
    const cards = () => panel.querySelectorAll<HTMLButtonElement>('.cc-upcard');
    expect(cards()).toHaveLength(3);
    fireEvent.click(cards()[0]);
    expect(runner().sim.modal).not.toBeNull();
    act(() => vi.advanceTimersByTime(500));
    tap(/^Shuffle the cards/);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(document.querySelectorAll('.cc-upcard')[1]);
    expect(runner().sim.modal).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('turns a chest into an evolution with a big announcement', () => {
    const { saved } = setup();
    startRun();
    quiet();
    const { sim } = runner();
    sim.t = PACE.evolveFrom;
    sim.build.abilities = [{ id: 'acorn', level: MAX_ABILITY_LEVEL, evolved: false }];
    sim.build.passives = [{ id: 'power', level: 1 }];
    sim.refresh();
    sim.dropPickup('chest', sim.player.x, sim.player.y, 0);
    play(40);
    expect(screen.getByRole('dialog', { name: 'Treasure chest' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(800));
    act(() => vi.advanceTimersByTime(1700));
    expect(screen.getByRole('dialog', { name: /^Evolution!/ })).toBeInTheDocument();
    tap('Wow!');
    expect(sim.evolutions).toEqual(['acorn']);
    tap('My stuff');
    expect(saved().evolutions).toEqual(['acorn']);
  });

  it('offers a perk after a boss, and shows it in My stuff', () => {
    setup();
    startRun();
    quiet();
    const { sim } = runner();
    sim.hit(sim.spawnBoss('giantslime', sim.player.x + 900, sim.player.y, 1)!, 1e9, 0, 0, 'acorn');
    for (let i = 0; i < 40 && sim.modal?.type !== 'perk'; i++) {
      if (sim.modal?.type === 'chest') act(() => runner().closeChest());
      else if (sim.modal) act(() => runner().choose(0));
      play(10);
    }
    const panel = screen.getByRole('dialog', { name: /Pick a perk/ });
    const cards = panel.querySelectorAll<HTMLButtonElement>('.cc-upcard');
    expect(cards).toHaveLength(3);
    fireEvent.click(cards[0]);
    expect(sim.perks).toHaveLength(0);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(cards[0]);
    expect(sim.perks).toHaveLength(1);
    expect(screen.queryByRole('dialog', { name: /Pick a perk/ })).toBeNull();
    tap('My stuff');
    expect(screen.getByText('Boss perks')).toBeInTheDocument();
  });

  it('freezes and saves when the hub pauses, then carries on', () => {
    const { mock, saved } = setup();
    startRun();
    quiet();
    play(120);
    runner().sim.coins = 10;
    act(() => mock.pause());
    expect(saved().stats.runs).toBe(1);
    expect(saved().coins).toBeGreaterThanOrEqual(10);
    const { t } = runner().sim;
    act(() => vi.advanceTimersByTime(3000));
    expect(runner().sim.t).toBe(t);
    act(() => mock.resume());
    act(() => vi.advanceTimersByTime(300));
    expect(runner().sim.t).toBeGreaterThan(t);
  });

  it('can finish a run early from "My stuff" and keeps what was earned', () => {
    const { saved } = setup();
    startRun();
    quiet();
    play(120);
    tap('My stuff');
    tap('Finish run');
    tap('Keep playing');
    tap('Finish run');
    const ask = screen.getByRole('dialog', { name: 'Finish this run?' });
    fireEvent.click(within(ask).getByRole('button', { name: 'Finish run' }));
    expect(screen.getByRole('heading', { name: 'Nice run!' })).toBeInTheDocument();
    expect(saved().stats.runs).toBe(1);
    expect(saved().achievements).toContain('first-run');
    tap('Menu');
    expect(button('Play')).toBeInTheDocument();
  });

  it('shows a kind screen after a defeat and plays again', () => {
    const { mock } = setup();
    startRun();
    quiet();
    play(120);
    const { sim } = runner();
    sim.player.revives = 0;
    sim.player.invuln = 0;
    sim.hurt(9999, 1, 0);
    play(3);
    act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole('region', { name: 'Game over' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Good try!' })).toBeInTheDocument();
    tap('Play again');
    expect(runner().sim).not.toBe(sim);
    expect(runner().sim.state).toBe('play');
    expect(mock.errors).toEqual([]);
  });

  it('says how close it was, and offers an easier go', () => {
    const { saved } = setup({ last: { critter: 'nutty', world: 'woods', difficulty: 'normal', mode: 'adventure' } });
    vi.useFakeTimers();
    startRun();
    quiet();
    const { sim } = runner();
    sim.t = sim.world.minutes * 60 * 0.8;
    sim.player.revives = 0;
    sim.player.invuln = 0;
    sim.hurt(9999, 0, 0);
    play(2);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText(/Nearly there! You were not far from the big boss/)).toBeInTheDocument();
    tap('Try Easy');
    expect(saved().last.difficulty).toBe('easy');
    expect(runner().sim.cfg.difficulty).toBe('easy');
  });

  it('keeps steering with a thumb that stayed down while a panel was open', () => {
    setup();
    startRun();
    quiet();
    const pad = screen.getByRole('application');
    const drag = (x: number, y: number, buttons: number) => {
      const e = new MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: y, buttons });
      Object.defineProperty(e, 'pointerId', { value: 1 });
      act(() => void pad.dispatchEvent(e));
    };
    act(() => touch('pointerDown', 200, 200));
    act(() => runner().sim.gainXp(needXp(1)));
    play(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    drag(260, 200, 1);
    act(() => runner().choose(0));
    play(1);
    const x = runner().sim.player.x;
    drag(260, 200, 0);
    drag(320, 200, 0);
    play(10);
    expect(runner().sim.player.x).toBeCloseTo(x, 1);
    drag(260, 200, 1);
    drag(320, 200, 1);
    play(20);
    expect(runner().sim.player.x).toBeGreaterThan(x + 20);
  });

  it('shows second chances left, and opens "My stuff" with Escape', () => {
    setup();
    startRun();
    quiet();
    const lives = () => document.querySelector('.cc-hud__lives')!.textContent;
    play(1);
    expect(lives()).toBe('♥♥');
    runner().sim.player.revives = 1;
    play(12);
    expect(lives()).toBe('♥');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'My stuff' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('celebrates a win, opens the next world and goes there', () => {
    const { saved } = setup();
    startRun();
    quiet();
    play(90);
    runner().sim.state = 'winning';
    play(260);
    act(() => vi.advanceTimersByTime(700));
    expect(screen.getByRole('region', { name: 'Victory' })).toBeInTheDocument();
    expect(saved().wins.woods).toEqual({ easy: 1 });
    expect(screen.getByRole('list', { name: 'New!' })).toHaveTextContent('Sugarland is open!');
    tap('Sugarland');
    expect(screen.getByRole('heading', { name: 'Sugarland' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Endless Chaos' })).toBeEnabled();
  });

  it('remembers settings', () => {
    const { saved } = setup();
    tap('Settings');
    fireEvent.click(screen.getByRole('radio', { name: 'Follow my finger' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Screen shake' }));
    expect(saved().settings).toMatchObject({ control: 'touch', shake: false });
  });

  it('cleans up completely when leaving in the middle of a run', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { view, mock } = setup();
    startRun();
    act(() => vi.advanceTimersByTime(400));
    const r = runner();
    const { t } = r.sim;
    view.unmount();
    expect(win.__critter).toBeUndefined();
    vi.advanceTimersByTime(2000);
    expect(r.sim.t).toBe(t);
    for (const type of ['keydown', 'keyup', 'blur']) {
      const fns = (spy: typeof add) => spy.mock.calls.filter((c) => c[0] === type).map((c) => c[1]);
      for (const f of fns(add)) if (String(f).includes('Key') || type === 'blur') expect(fns(remove as unknown as typeof add)).toContain(f);
    }
    expect(mock.errors).toEqual([]);
  });

  it('works when React mounts everything twice', () => {
    const mock = createMockSdk({ gameId: 'critter-chaos' });
    mock.sdk.progress.save({ ...defaultSave(), tutorial: true });
    render(
      <StrictMode>
        <CritterChaos sdk={mock.sdk} />
      </StrictMode>,
    );
    startRun();
    act(() => vi.advanceTimersByTime(300));
    expect(runner().sim.t).toBeGreaterThan(0.1);
    expect(mock.errors).toEqual([]);
  });

  it('draws every world, boss and evolved power without trouble', () => {
    const save = { ...defaultSave(), wins: { woods: { easy: 1 }, sugar: { easy: 1 }, bay: { easy: 1 } } };
    const problem = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const world of [/^Whispering/, /^Sugarland/, /^Bubble Bay/, /^Starfall/]) {
      const { view } = setup(save);
      tap('Play');
      tap(/^Play as/);
      tap(world);
      tap(/^Start/);
      const { sim } = runner();
      sim.god = true;
      sim.build.abilities = ABILITY_IDS.map((id) => ({ id, level: MAX_ABILITY_LEVEL, evolved: true }));
      sim.refresh();
      for (const b of sim.world.bosses) sim.spawnBoss(b.id, 100, 50, 1);
      act(() => {
        for (let i = 0; i < 400; i++) {
          runner().update(1 / 60);
          if (sim.modal?.type === 'level') runner().choose(0);
          else if (sim.modal) runner().closeChest();
          if (i % 10 === 0) runner().render(1 / 60);
        }
      });
      view.unmount();
    }
    expect(problem).not.toHaveBeenCalled();
  });
});
