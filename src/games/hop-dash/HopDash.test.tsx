import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { HopDash } from './HopDash';
import config from './game.config';
import { LEVELS } from './levels';
import { CHARACTERS } from './render/character';
import { defaultSave, recordCompletion, type HopDashSave } from './progress/progress';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];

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
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
}

describe('Hop Dash', () => {
  beforeEach(stubCanvas);
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('has a valid definition that matches its folder', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.orientation).toBe('landscape');
    expect(config.status).toBe('available');
  });

  it('greets the player on the main menu', () => {
    const mock = createMockSdk({ gameId: 'hop-dash', player: { nickname: 'Robin' } });
    render(<HopDash sdk={mock.sdk} />);
    expect(screen.getByRole('heading', { name: 'Hop Dash' })).toBeInTheDocument();
    expect(screen.getByText(/Hi Robin!/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start.*Sunny Start/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('shows only level 1 unlocked for a new player', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Levels/ }));
    expect(screen.getByRole('button', { name: /Level 1, Sunny Start, Very easy/ })).toBeInTheDocument();
    for (let i = 2; i <= LEVELS.length; i++) expect(screen.getByRole('button', { name: new RegExp(`Level ${i}, .*locked`) })).toBeInTheDocument();
  });

  it('opens levels the player has unlocked and shows their stars', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    mock.sdk.progress.save<HopDashSave>(recordCompletion(defaultSave(), LEVELS[0].id, 0b011).save);
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Levels/ }));
    expect(screen.getByRole('button', { name: /Level 1, Sunny Start, Very easy, 2 of 3 stars, completed/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Level 2, Candy Bounce, Easy, 0 of 3 stars/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Level 3, .*locked/ })).toBeInTheDocument();
  });

  it('starts a level from Play and pauses with the hub', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Start/ }));
    const playArea = screen.getByRole('application', { name: /Sunny Start/ });
    fireEvent.pointerDown(playArea, { pointerId: 1 });
    fireEvent.pointerUp(playArea, { pointerId: 1 });
    act(() => mock.pause());
    expect(mock.sdk.lifecycle.isPaused()).toBe(true);
    act(() => mock.resume());
    expect(mock.errors).toEqual([]);
  });

  it('saves Easy Mode per player from the settings', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('switch', { name: /Easy Mode/ }));
    expect(mock.sdk.progress.load<HopDashSave>()?.easyMode).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Done/ }));
    expect(screen.getByText(/Easy Mode is on/)).toBeInTheDocument();
  });

  it('respects the hub turning music and sound off', () => {
    const mock = createMockSdk({ gameId: 'hop-dash', settings: { musicEnabled: false, soundEnabled: true } });
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    const music = screen.getByRole('switch', { name: /Music/ });
    expect(music).toBeDisabled();
    expect(music).not.toBeChecked();
    expect(screen.getByText(/Turned off by a grown-up/)).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /Sounds/ })).toBeChecked();
    act(() => mock.setSettings({ musicEnabled: true }));
    expect(screen.getByRole('switch', { name: /Music/ })).toBeEnabled();
  });

  it('lets a child pick from the friends they have unlocked', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    mock.sdk.progress.save<HopDashSave>(recordCompletion(defaultSave(), LEVELS[0].id, 0).save);
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Friends. Playing as Pip/ }));
    expect(screen.getByRole('button', { name: /Pip the sprout, playing/ })).toHaveAttribute('aria-pressed', 'true');
    const second = CHARACTERS[1];
    const locked = CHARACTERS[2];
    expect(screen.getByRole('button', { name: new RegExp(`${locked.name}, locked. Finish ${LEVELS[1].name}`) })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${locked.name}, locked`) }));
    expect(mock.sdk.progress.load<HopDashSave>()?.character).toBe('pip');

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${second.name} ${second.species}`) }));
    expect(mock.sdk.progress.load<HopDashSave>()?.character).toBe(second.id);
    expect(screen.getByRole('button', { name: new RegExp(`${second.name} ${second.species}, playing`) })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByRole('button', { name: new RegExp(`Friends. Playing as ${second.name}`) })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('lets a child wear hats they have earned', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    let save = defaultSave();
    for (const l of LEVELS.slice(0, 2)) save = recordCompletion(save, l.id, 0b011).save;
    mock.sdk.progress.save<HopDashSave>(save);
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Friends. Playing as/ }));
    fireEvent.click(screen.getByRole('tab', { name: /Hats 1 \/ 6/ }));
    expect(screen.getByRole('button', { name: /No hat, chosen/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Party hat, locked. Collect 8 stars/ }));
    expect(mock.sdk.progress.load<HopDashSave>()?.hat ?? '').toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Big bow' }));
    expect(mock.sdk.progress.load<HopDashSave>()?.hat).toBe('bow');
    expect(screen.getByRole('button', { name: 'Big bow, wearing' })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('opens Endless Hop after the first finished level', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    const { unmount } = render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Levels/ }));
    expect(screen.getByRole('button', { name: /Endless Hop, locked/ })).toBeDisabled();
    unmount();
    mock.sdk.progress.save<HopDashSave>({ ...recordCompletion(defaultSave(), LEVELS[0].id, 0).save, endlessBest: 77 });
    render(<HopDash sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /Levels/ }));
    fireEvent.click(screen.getByRole('button', { name: /Endless Hop. Best 77 metres/ }));
    expect(screen.getByRole('application', { name: /Endless Hop/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });
});
