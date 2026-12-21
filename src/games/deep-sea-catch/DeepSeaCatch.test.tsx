import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { DeepSeaCatch } from './DeepSeaCatch';
import config from './game.config';
import { FISH } from './data/fish';
import { residents } from './data/places';
import { applyDive, defaultSave, type DeepSeaSave } from './progress/save';
import { ResultOverlay } from './ui/screens';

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

function setup(save?: Partial<DeepSeaSave>) {
  const mock = createMockSdk({ gameId: 'deep-sea-catch', player: { nickname: 'Robin' } });
  if (save) mock.sdk.progress.save({ ...defaultSave(), ...save });
  const view = render(<DeepSeaCatch sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<DeepSeaSave>()! };
}

describe('Deep Sea Catch', () => {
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

  it('greets the player on the main menu with their stats', () => {
    const { mock } = setup();
    expect(screen.getByRole('heading', { name: /Deep Sea\s*Catch/ })).toBeInTheDocument();
    expect(screen.getByText(/Ahoy, Robin!/)).toBeInTheDocument();
    expect(screen.getByLabelText('0 Shell Coins')).toBeInTheDocument();
    expect(screen.getByText(`0 / ${FISH.length} fish`)).toBeInTheDocument();
    for (const name of [/^Play$/, /Shop/, /Fish Book/, /Gear/, /Settings/]) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('shows the tips once, then drops the line into a dive with big controls', () => {
    const { saved, mock } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    expect(screen.getByRole('heading', { name: 'How to fish' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Let's fish/ }));
    expect(saved().tutorialDone).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Drop Line/ }));
    expect(screen.getByRole('button', { name: 'Steer left' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Steer right' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reel in/ })).toBeInTheDocument();
    expect(screen.getByRole('application')).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('buys gear in the shop, saving straight away and charging exactly once', () => {
    const { saved } = setup({ coins: 100, lifetimeCoins: 100 });
    fireEvent.click(screen.getByRole('button', { name: /Shop/ }));
    const buyLine = screen.getByRole('button', { name: /Buy Strong Line for 80/ });
    fireEvent.click(buyLine);
    expect(saved().coins).toBe(20);
    expect(saved().equipped.line).toBe('line-strong');
    expect(saved().lifetimeCoins).toBe(100);
    // Too expensive now: nothing changes.
    fireEvent.click(screen.getByRole('button', { name: /Buy Deepwater Line/ }));
    expect(saved().coins).toBe(20);
    expect(saved().owned['line-deepwater']).toBeUndefined();
  });

  it('keeps cosmetics separate and optional', () => {
    setup({ coins: 500 });
    fireEvent.click(screen.getByRole('button', { name: /Shop/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Hats' }));
    expect(screen.getByText('Cosmetic')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Buy Pirate Hat/ })).toBeInTheDocument();
  });

  it('shows undiscovered fish as mystery silhouettes in the book', () => {
    setup({ fish: { clownfish: { count: 3, bestValue: 9, bestDepth: 40 } } });
    fireEvent.click(screen.getByRole('button', { name: /Fish Book/ }));
    expect(screen.getByText(/discovered/).textContent).toContain(`1 / ${FISH.length}`);
    expect(screen.getByText('Clownfish')).toBeInTheDocument();
    // one place at a time: the Open Ocean first
    const ocean = residents('ocean').length;
    expect(screen.getAllByText('???').length).toBe(ocean - 1);
    fireEvent.click(screen.getByRole('button', { name: /Frozen Bay/ }));
    expect(screen.getAllByText('???').length).toBe(residents('frozen').length);
    fireEvent.click(screen.getByRole('button', { name: /Open Ocean/ }));
    fireEvent.click(screen.getByText('Clownfish'));
    expect(screen.getByText(/anemones/)).toBeInTheDocument();
  });

  it('respects the hub settings and saves in-game settings', () => {
    const { mock, saved } = setup();
    act(() => mock.setSettings({ soundEnabled: false, musicEnabled: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('switch', { name: /Sounds/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: /Easy Mode/ }));
    expect(saved().easyMode).toBe(true);
    fireEvent.click(screen.getByRole('switch', { name: /Music/ }));
    expect(saved().musicOn).toBe(false);
  });

  it('pauses and resumes with the hub without errors', () => {
    const { mock } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    act(() => mock.pause());
    act(() => mock.resume());
    expect(mock.errors).toEqual([]);
  });

  it('still rewards the trip if the game is closed mid-dive', () => {
    const { view, mock } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Drop Line/ }));
    view.unmount();
    const after = mock.sdk.progress.load<DeepSeaSave>()!;
    expect(after.dives).toBe(1);
    expect(after.coins).toBeGreaterThan(0);
  });

  it('opens the wish list, map and aquarium from the boat', () => {
    const { saved, mock } = setup({ tutorialDone: true, coins: 400, mapPieces: 4, fish: { clownfish: { count: 1, bestValue: 9, bestDepth: 40 } } });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));

    fireEvent.click(screen.getByRole('button', { name: /wish list/ }));
    expect(screen.getByText('Catch a Clownfish')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /OK/ }));

    fireEvent.click(screen.getByRole('button', { name: /My Aquarium/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Clownfish' }));
    expect(saved().tank.fish).toEqual(['clownfish']);
    fireEvent.click(screen.getByRole('button', { name: 'Decorate' }));
    fireEvent.click(screen.getByRole('button', { name: /Buy Pink Castle for 350/ }));
    expect(saved().coins).toBe(50);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: /Map of places/ }));
    expect(screen.getByLabelText('0 of 4 map pieces')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sail here' }).length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Sail here' }));
    expect(saved().place).toBe('frozen');
    expect(screen.getByText(/Frozen Bay, down to 100 m/)).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('keeps a dive safe the moment the hub pauses, without counting it twice', () => {
    const { mock, saved, view } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Drop Line/ }));
    // Phone locked, tab closed or "Back to games": the hub always pauses first.
    act(() => mock.pause());
    expect(saved().dives).toBe(1);
    const coins = saved().coins;
    expect(coins).toBeGreaterThan(0);
    act(() => mock.resume());
    act(() => mock.pause());
    expect(saved().dives).toBe(1);
    expect(saved().coins).toBe(coins);
    view.unmount();
    expect(saved().dives).toBe(1);
    expect(saved().coins).toBe(coins);
  });

  it('saves the dive when the page is closed before the hub can pause', () => {
    const { saved } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Drop Line/ }));
    window.dispatchEvent(new Event('pagehide'));
    expect(saved().dives).toBe(1);
  });

  it('does not touch the save when pausing at the boat', () => {
    const { mock, saved } = setup({ tutorialDone: true, coins: 7, dives: 3 });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    act(() => mock.pause());
    expect(saved()).toMatchObject({ dives: 3, coins: 7 });
  });

  it('closes panels with Escape', () => {
    setup();
    for (const [open, dialog] of [[/Shop/, 'Tackle Shop'], [/Fish Book/, 'Fish Book'], ['Settings', 'Settings']] as const) {
      fireEvent.click(screen.getByRole('button', { name: open }));
      expect(screen.getByRole('dialog', { name: dialog })).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });

  it('stars a zone in the fish book once all its fish are found', () => {
    const found = Object.fromEntries(FISH.filter((f) => f.zone === 'shallows').map((f) => [f.id, { count: 1, bestValue: 1, bestDepth: 10 }]));
    setup({ fish: found });
    fireEvent.click(screen.getByRole('button', { name: /Fish Book/ }));
    expect(screen.getAllByRole('img', { name: 'All found' }).length).toBe(1);
  });

  it('says where to sail for a wish that belongs to another place', () => {
    setup({ tutorialDone: true, mapPieces: 4, place: 'frozen' });
    fireEvent.click(screen.getByRole('button', { name: /^Play$/ }));
    fireEvent.click(screen.getByRole('button', { name: /wish list/ }));
    // Clownfish and the Coral Kingdom are in the ocean; treasure is everywhere.
    expect(screen.getAllByText('Sail to Open Ocean').length).toBe(2);
  });
});

describe('the catch card', () => {
  beforeEach(stubCanvas);
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
  const show = (id: string, seen = false) => {
    const { reward } = applyDive(defaultSave(), { id: 'x', maxDepth: 95, catch: { speciesId: id, depth: 90 } }, 0)!;
    const calls = { discover: vi.fn(), coins: vi.fn() };
    render(<ResultOverlay reward={reward} seen={seen} coins={reward.total} reducedMotion={false} onContinue={() => {}} onBook={() => {}} onMap={() => {}} onCoins={calls.coins} onDiscover={calls.discover} />);
    return { reward, calls };
  };

  it('uses "a" and "an" properly and shows the true record depth', () => {
    show('anglerfish');
    expect(screen.getByRole('heading').textContent).toBe('You discovered an Anglerfish!');
    expect(screen.getByText(/New depth record: 95 m/)).toBeInTheDocument();
    cleanup();
    show('clownfish');
    expect(screen.getByRole('heading').textContent).toBe('You discovered a Clownfish!');
  });

  it('plays its fanfare once, not again after visiting a panel', () => {
    expect(show('clownfish').calls.discover).toHaveBeenCalledTimes(1);
    cleanup();
    const { reward, calls } = show('clownfish', true);
    expect(calls.discover).not.toHaveBeenCalled();
    expect(screen.getByText(`+${reward.total}`, { exact: false, selector: '.dsc-result__total span' })).toBeInTheDocument();
  });
});
