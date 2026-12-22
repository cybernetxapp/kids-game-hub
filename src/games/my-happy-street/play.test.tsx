import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMockSdk } from '@game-sdk';
import { MyHappyStreet } from './MyHappyStreet';
import { Sound } from './audio/Sound';
import { garment, randomOutfit, wear } from './character/catalog';
import { Character } from './character/Character';
import { DEFAULT_LOOK, randomLook } from './character/random';
import type { PlacedItem, World } from './state/types';
import { loadWorld, newResident, newWorld, plotX, STREET_MIN } from './state/world';

/** Situations real children get into: two hands, interrupted touches, changing their mind half way. */

function worldWith(...names: string[]): World {
  const w = newWorld();
  return { ...w, residents: names.map((n, i) => newResident(n, randomLook(() => 0), randomOutfit(() => 0), 'cheerful', w.houses[i])) };
}
const inRoom = (w: World, i: number, room: 'living' | 'kitchen' | 'garden' | 'playroom', x = 500, y = 640) => {
  w.residents[i].at = { place: 'house', houseId: w.houses[0].id, room, x, y };
};
const item = (id: string, x: number, y: number, extra: Partial<PlacedItem> = {}): PlacedItem => ({ uid: `t-${id}-${x}`, id, x, y, flip: false, v: 0, ...extra });

function start(w: World) {
  const mock = createMockSdk({ gameId: 'my-happy-street' });
  mock.sdk.progress.save(w);
  const view = render(<MyHappyStreet sdk={mock.sdk} />);
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  const tick = (ms = 1000) => act(async () => void vi.advanceTimersByTime(ms));
  const saved = async () => {
    await tick(500);
    return loadWorld(mock.sdk.progress.load());
  };
  return { ...view, mock, tick, saved };
}
const tap = (el: Element) => {
  fireEvent.pointerDown(el, { pointerId: 1, clientX: 100, clientY: 100 });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: 100, clientY: 100 });
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** Opens house 0 (its first friend is already inside) and a room. */
async function visit(game: ReturnType<typeof start>, room?: string) {
  tap(screen.getAllByRole('button', { name: /'s House|Empty House/ })[0]);
  fireEvent.click(button(/go inside/i));
  await game.tick(4000);
  if (room) fireEvent.click(screen.getByRole('tab', { name: room }));
}

describe('street play', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('leaves a friend where they were when the phone interrupts a drag', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: 900 };
    const game = start(w);
    const ivy = button('Ivy');
    fireEvent.pointerDown(ivy, { pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 340, clientY: 300 });
    fireEvent.pointerCancel(window, { pointerId: 1, clientX: 0, clientY: 0 });
    await game.tick(4000);
    expect((await game.saved()).residents[0].at).toEqual({ place: 'street', x: 900 });
  });

  it('ignores a second finger while a friend is being dragged', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: 900 };
    const game = start(w);
    fireEvent.pointerDown(button('Ivy'), { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 340, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 700, clientY: 500 });
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 700, clientY: 500 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 340, clientY: 500 });
    const only = (await game.saved()).residents[0].at as { x: number };
    // same drag again with one finger lands in the same place
    cleanup();
    const again = start(w);
    fireEvent.pointerDown(button('Ivy'), { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 340, clientY: 500 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 340, clientY: 500 });
    expect(only.x).toBe(((await again.saved()).residents[0].at as { x: number }).x);
  });

  it('never drops a friend off the end of the street', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: 900 };
    const game = start(w);
    fireEvent.pointerDown(button('Ivy'), { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: -9000, clientY: 560 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: -9000, clientY: 560 });
    expect(((await game.saved()).residents[0].at as { x: number }).x).toBeGreaterThan(STREET_MIN);
  });

  it('lets a child change their mind while a friend is walking home', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: plotX(0) + 600 };
    const game = start(w);
    tap(button('Ivy'));
    fireEvent.click(button('Go home'));
    await game.tick(400);
    const ivy = button('Ivy');
    fireEvent.pointerDown(ivy, { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 330, clientY: 560 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 330, clientY: 560 });
    await game.tick(5000);
    expect((await game.saved()).residents[0].at.place).toBe('street');
  });

  it('can still pick a friend up when they are already at the open door', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: plotX(0) };
    const game = start(w);
    tap(button('Ivy'));
    fireEvent.click(button('Go home'));
    await game.tick(400); // arrived (300 ms), the door is opening
    fireEvent.pointerDown(button('Ivy'), { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 330, clientY: 560 });
    await game.tick(3000);
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 330, clientY: 560 });
    expect((await game.saved()).residents[0].at.place).toBe('street');
  });

  it('stops everything if the game closes while a friend is being carried', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: 900 };
    const game = start(w);
    fireEvent.pointerDown(button('Ivy'), { pointerId: 1, clientX: 300, clientY: 500 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 340, clientY: 500 });
    await game.tick(100);
    game.unmount();
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    vi.advanceTimersByTime(500);
    expect(frame).not.toHaveBeenCalled();
    frame.mockRestore();
  });

  it('keeps walking smoothly when sent somewhere else half way', async () => {
    const w = worldWith('Ivy');
    w.residents[0].at = { place: 'street', x: 720 };
    const game = start(w);
    tap(button('Ivy'));
    const street = screen.getByRole('application', { name: /your street/i });
    const go = (x: number) => {
      fireEvent.pointerDown(street, { pointerId: 1, clientX: x, clientY: 590 });
      fireEvent.pointerUp(street, { pointerId: 1, clientX: x, clientY: 590 });
    };
    const placed = () => button('Ivy') as unknown as SVGGElement;
    go(790);
    const first = parseFloat(placed().style.transition.match(/([\d.]+)ms/)![1]);
    await game.tick(first - 100);
    go(10);
    await game.tick(200); // the first walk's timer has now passed
    expect(placed().style.transition).toMatch(/ms/);
  });
});

describe('room play', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('gives everyone their own chair at a meal', async () => {
    const w = worldWith('Ivy', 'Leo', 'Mia');
    [0, 1, 2].forEach((i) => inRoom(w, i, 'kitchen', 300 + i * 200));
    const game = start(w);
    await visit(game, 'Kitchen');
    fireEvent.click(button('Fun things to do'));
    fireEvent.click(button('Yummy meal'));
    const seats = (await game.saved()).residents.map((r) => (r.at.place === 'house' && r.at.on ? `${r.at.on}/${r.at.seat}` : null)).filter(Boolean);
    expect(seats).toHaveLength(2); // the starter kitchen has two chairs
    expect(new Set(seats).size).toBe(2);
  });

  it('never shows mirrored writing on a flipped chair', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'kitchen');
    w.houses[0].rooms.kitchen.items = [item('chair', 700, 640, { flip: true })];
    const game = start(w);
    await visit(game, 'Kitchen');
    tap(button('Chair'));
    const text = document.querySelector('.mhs-svg-bubble text')!;
    let flips = 0;
    for (let el: Element | null = text; el; el = el.parentElement) if (/scale\(-1/.test(el.getAttribute('transform') ?? '')) flips++;
    expect(flips % 2).toBe(0);
  });

  it('does not leave anyone stuck on the slide', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'garden');
    w.houses[0].rooms.garden.items = [item('slide', 600, 640)];
    const game = start(w);
    await visit(game, 'Garden');
    tap(button('Slide'));
    await game.tick(600);
    fireEvent.click(button('Back to the street')); // leaves half way down
    const at = (await game.saved()).residents[0].at;
    cleanup();
    const again = start({ ...w, residents: [{ ...w.residents[0], at }] });
    await visit(again, 'Garden');
    await again.tick(3000);
    expect((await again.saved()).residents[0].at).not.toHaveProperty('on');
  });

  it('keeps the birthday cake when a party has only just finished', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'living');
    const game = start(w);
    await visit(game);
    const fun = (name: string) => {
      fireEvent.click(button('Fun things to do'));
      fireEvent.click(button(name));
    };
    fun('Dance party');
    await game.tick(3000);
    fun('Birthday party');
    await game.tick(4000);
    expect(button('Blow out the candles')).toBeInTheDocument();
  });

  it('can still decorate if the birthday cake is out', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'living');
    const game = start(w);
    await visit(game);
    fireEvent.click(button('Fun things to do'));
    fireEvent.click(button('Birthday party'));
    fireEvent.click(button('Decorate'));
    tap(button('Comfy Sofa'));
    expect(screen.getByRole('toolbar', { name: 'Comfy Sofa' })).toBeInTheDocument();
  });

  it('puts furniture back when the phone interrupts a drag', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'living');
    const game = start(w);
    await visit(game);
    fireEvent.click(button('Decorate'));
    fireEvent.pointerDown(button('Comfy Sofa'), { pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 360, clientY: 300 });
    fireEvent.pointerCancel(window, { pointerId: 1, clientX: 0, clientY: 0 });
    const find = (x: World) => x.houses[0].rooms.living.items.find((i) => i.id === 'sofa')!;
    expect(find(await game.saved())).toEqual(find(w));
  });
});

describe('room play: strolling and snacks', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('walks the chosen friend to a tapped spot on the floor, and off a chair first', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'living', 300, 600);
    const game = start(w);
    await visit(game);
    tap(button('Comfy Sofa'));
    tap(button('Ivy'));
    const floor = screen.getByRole('application', { name: /living room/i });
    fireEvent.pointerDown(floor, { pointerId: 1, clientX: 700, clientY: 500 });
    fireEvent.pointerUp(floor, { pointerId: 1, clientX: 700, clientY: 500 });
    await game.tick(60);
    expect((button('Ivy') as unknown as SVGGElement).style.transition).toMatch(/ms/);
    await game.tick(4000);
    const at = (await game.saved()).residents[0].at as { x: number; on?: string };
    expect(at.on).toBeUndefined();
    expect(at.x).toBeGreaterThan(900);
    expect((button('Ivy') as unknown as SVGGElement).style.transition).toBe('');
    // a tap on the wall only lets go of them
    fireEvent.pointerDown(floor, { pointerId: 1, clientX: 700, clientY: 100 });
    fireEvent.pointerUp(floor, { pointerId: 1, clientX: 700, clientY: 100 });
    expect(screen.queryByRole('button', { name: 'Change clothes' })).toBeNull();
  });

  it('eats a bakery treat bite by bite, but only when someone is there', async () => {
    const w = worldWith('Ivy');
    inRoom(w, 0, 'kitchen');
    w.houses[0].rooms.kitchen.items = [item('treat-cookies', 600, 560), item('treat-cake', 800, 560, { n: 7 })];
    const game = start(w);
    await visit(game, 'Kitchen');
    const items = async () => (await game.saved()).houses[0].rooms.kitchen.items.filter((i) => i.id === 'treat-cookies');
    tap(button('Cookies'));
    expect((await items())[0].n).toBe(1);
    expect(document.querySelector('mask')).toBeTruthy();
    tap(button('Cookies'));
    tap(button('Cookies'));
    expect(await items()).toEqual([]);
    // nonsense in a save is repaired, not trusted
    expect((await game.saved()).houses[0].rooms.kitchen.items[0].n).toBe(2);
    fireEvent.click(screen.getByRole('tab', { name: 'Living room' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Kitchen' }));
    tap(button('Ivy'));
    fireEvent.click(button('Go outside'));
    tap(button('Celebration Cake'));
    await game.tick();
    expect((await game.saved()).houses[0].rooms.kitchen.items).toHaveLength(1);
  });

  it('rests when nobody touches the screen, and wakes at a touch', async () => {
    const { container, tick } = start(worldWith('Ivy'));
    const root = container.querySelector('.mhs')!;
    await tick(61_000);
    expect(root).toHaveClass('mhs-paused');
    fireEvent.pointerDown(root);
    expect(root).not.toHaveClass('mhs-paused');
  });
});

describe('wardrobe', () => {
  afterEach(cleanup);

  it('asks before forgetting a saved outfit, and never saves the same one twice', async () => {
    vi.useFakeTimers();
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    mock.sdk.progress.save(worldWith('Ivy'));
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(button(/wardrobe/i));
    fireEvent.click(button(/ivy/i));
    fireEvent.click(screen.getByRole('tab', { name: 'Saved outfits' }));
    fireEvent.click(button('Save this outfit'));
    fireEvent.click(button('Save this outfit'));
    const count = async () => {
      await act(async () => void vi.advanceTimersByTime(500));
      return loadWorld(mock.sdk.progress.load()).residents[0].favorites.length;
    };
    expect(await count()).toBe(1);
    fireEvent.click(button('Forget this outfit'));
    expect(await count()).toBe(1);
    fireEvent.click(button('Yes, forget this outfit'));
    expect(await count()).toBe(0);
    vi.useRealTimers();
  });

  it('draws the hat that comes with the Strawberry Dress, unless another hat is worn', () => {
    const dress = garment('strawberry')!;
    const html = (o: Parameters<typeof wear>[0]) => renderToStaticMarkup(<svg><Character look={DEFAULT_LOOK} outfit={o} /></svg>);
    const stalk = 'M 0,-8 Q 2,-22 12,-26';
    const worn = wear({ acc: {} }, dress, 0);
    expect(html(worn)).toContain(stalk);
    expect(html(wear(worn, garment('crown')!, 0))).not.toContain(stalk);
  });

  it('does not stack a crown on a fire helmet when a costume goes on', () => {
    const o = wear(wear({ acc: {} }, garment('crown')!, 0), garment('firefighter')!, 0);
    expect(o.acc.head).toBeUndefined();
    let seed = 9;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      const r = randomOutfit(rnd);
      if (r.special && garment(r.special.id)!.head) expect(r.acc.head, r.special.id).toBeUndefined();
    }
  });

  it('does not fill Undo with taps that change nothing', () => {
    const w = worldWith('Ivy');
    w.residents[0].outfit = { acc: {} };
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    mock.sdk.progress.save(w);
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(button(/wardrobe/i));
    fireEvent.click(button(/ivy/i));
    fireEvent.click(screen.getByRole('option', { name: 'Take off' }));
    expect(button('Undo')).toBeDisabled();
  });
});

describe('saving when storage is full', () => {
  it('tries again instead of forgetting the change', async () => {
    vi.useFakeTimers();
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    const real = mock.sdk.progress.save;
    let full = true;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sdk = { ...mock.sdk, progress: { ...mock.sdk.progress, save: (<T,>(d: T) => (full ? false : real(d))) as typeof real } };
    render(<MyHappyStreet sdk={sdk} />);
    fireEvent.click(button('Settings'));
    fireEvent.click(button(/music/i));
    await act(async () => void vi.advanceTimersByTime(1000));
    full = false;
    act(() => mock.pause());
    expect(loadWorld(mock.sdk.progress.load()).prefs.music).toBe(false);
    warn.mockRestore();
    cleanup();
    vi.useRealTimers();
  });
});

describe('sound', () => {
  function fakeAudio(state: string) {
    const made: string[] = [];
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
    const node = (kind: string) => {
      made.push(kind);
      const n: Record<string, unknown> = { gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), start() {}, stop() {} };
      n.connect = (x: unknown) => x;
      return n;
    };
    const ctx = {
      state,
      currentTime: 0,
      sampleRate: 100,
      destination: {},
      resume: vi.fn(async () => void (ctx.state = 'running')),
      suspend: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      createBuffer: () => ({ getChannelData: () => new Float32Array(100) }),
      createOscillator: () => node('osc'),
      createGain: () => node('gain'),
      createBufferSource: () => node('src'),
      createBiquadFilter: () => node('filter'),
      createDynamicsCompressor: () => node('comp'),
    };
    vi.stubGlobal('AudioContext', function () {
      return ctx;
    });
    return { ctx, made };
  }
  afterEach(() => void vi.unstubAllGlobals());

  it('comes back after a phone call (iOS leaves the context "interrupted")', () => {
    const { ctx } = fakeAudio('running');
    const s = new Sound();
    s.unlock();
    ctx.state = 'interrupted';
    s.unlock();
    expect(ctx.resume).toHaveBeenCalled();
    s.dispose();
  });

  it('does not play a burst of missed notes after the phone stalls', () => {
    vi.useFakeTimers();
    const { ctx, made } = fakeAudio('running');
    const s = new Sound();
    s.setEnabled(true, true);
    s.unlock();
    vi.advanceTimersByTime(80);
    made.length = 0;
    ctx.currentTime = 60; // a minute passes without the timer running
    vi.advanceTimersByTime(80);
    expect(made.filter((m) => m === 'osc').length).toBeLessThan(12);
    s.dispose();
    vi.useRealTimers();
  });
});
