/// <reference types="node" />
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { createMockSdk } from '../../game-system/sdk/mockSdk';
import { VIEW } from './art';
import { CATEGORIES } from './data/stickers';
import { starterScene } from './data/starters';
import { ALBUM_MAX, emptySave, keepScene, saveCreation, type StudioSave } from './progress/save';
import { StickerShopStudio } from './StickerShopStudio';
import { isPull } from './ui/Library';

/** Plays the game the way a child would, through its buttons and with one or two fingers. */
const BOX = { w: 360, h: 420 };
const FIT = Math.min(BOX.w / VIEW.w, BOX.h / VIEW.h);
const px = (x: number, y: number) => ({ clientX: BOX.w / 2 + (x - VIEW.x - VIEW.w / 2) * FIT, clientY: BOX.h / 2 + (y - VIEW.y - VIEW.h / 2) * FIT });

function play(initial: StudioSave | null = null) {
  const { sdk } = createMockSdk();
  if (initial) sdk.progress.save(initial);
  const view = render(<StickerShopStudio sdk={sdk} />);
  return { sdk, view, saved: () => sdk.progress.load() as StudioSave };
}
const one = (id = 'burger', at = { x: 500, y: 600 }): StudioSave => keepScene(emptySave(), 'burger', [{ uid: 1, id, ...at, k: 1, r: 0, f: false }]);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const stage = () => screen.getByRole('application');
const stickers = () => [...document.querySelectorAll<HTMLElement>('.sss-sticker')];
const down = (id: number, x: number, y: number) => fireEvent.pointerDown(stage(), { pointerId: id, button: 0, ...px(x, y) });
const move = (id: number, x: number, y: number) => fireEvent.pointerMove(stage(), { pointerId: id, ...px(x, y) });
const up = (id: number, x: number, y: number) => fireEvent.pointerUp(stage(), { pointerId: id, ...px(x, y) });
const tap = (x: number, y: number) => (down(1, x, y), up(1, x, y));

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: BOX.w, bottom: BOX.h, width: BOX.w, height: BOX.h, x: 0, y: 0, toJSON: () => ({}) });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('home', () => {
  it('opens each of the four shops, furnished, and saves which one to continue', () => {
    const { saved } = play();
    expect(screen.queryByRole('button', { name: 'Continue decorating' })).toBeNull();
    for (const [name, id] of [['Burger Shop', 'burger'], ['Bakery', 'bakery'], ['Candy Shop', 'candy'], ['Fashion Boutique', 'fashion']] as const) {
      press(`Decorate the ${name}`);
      expect(stickers()).toHaveLength(starterScene(id).length);
      expect(saved().last).toBe(id);
      press('Back to all shops');
    }
    press('Continue decorating');
    expect(stickers()).toHaveLength(starterScene('fashion').length);
  });
});

describe('library', () => {
  it('shows a page for every kind of sticker', () => {
    play(one());
    press('Continue decorating');
    for (const c of CATEGORIES) {
      fireEvent.click(screen.getByRole('tab', { name: c.name }));
      expect(screen.getByRole('tab', { name: c.name })).toHaveAttribute('aria-selected', 'true');
      expect(within(screen.getByRole('tabpanel')).getAllByRole('button').length).toBeGreaterThan(3);
    }
  });

  it('adds a tapped sticker, picked and saved', () => {
    const { saved } = play(one());
    press('Continue decorating');
    fireEvent.click(document.querySelector('[data-sticker-id="bear-chef"]')!);
    expect(saved().shops.burger!.map((s) => s.id)).toEqual(['burger', 'bear-chef']);
    expect(screen.getByTestId('frame')).toBeInTheDocument();
  });

  it('drops a pulled-out sticker where the finger lets go, and puts it back if dropped outside', () => {
    const { saved } = play(one());
    press('Continue decorating');
    const bear = document.querySelector('[data-sticker-id="bear-chef"]')!;
    const pull = (to: { clientX: number; clientY: number }) => {
      fireEvent.pointerDown(bear, { pointerId: 4, button: 0, pointerType: 'touch', clientX: 40, clientY: 600 });
      fireEvent.pointerMove(window, { pointerId: 4, clientX: 0, clientY: 598 });  // sideways: the test window is wide
      expect(screen.getByTestId('ghost')).toBeInTheDocument();
      fireEvent.pointerMove(window, { pointerId: 4, ...to });
      fireEvent.pointerUp(window, { pointerId: 4, ...to });
      fireEvent.click(bear);
      expect(screen.queryByTestId('ghost')).toBeNull();
    };
    const at = px(400, 700);
    pull({ clientX: at.clientX, clientY: at.clientY + 26 });
    expect(saved().shops.burger).toHaveLength(2);
    expect(saved().shops.burger![1]).toMatchObject({ id: 'bear-chef', x: 400, y: 700 });
    pull({ clientX: 40, clientY: 640 });
    expect(saved().shops.burger).toHaveLength(2);
  });

  it('scrolls along the tray, and only pulls stickers out towards the shop', () => {
    expect(isPull(40, 5, false, false)).toBe(false);
    expect(isPull(5, -40, false, false)).toBe(true);
    expect(isPull(5, 40, true, false)).toBe(false);
    expect(isPull(-40, 5, true, false)).toBe(true);
    expect(isPull(7, 0, false, true)).toBe(true);
  });

  it('keeps star stickers closed until earned, then opens them', () => {
    const { view } = play(one());
    press('Continue decorating');
    fireEvent.click(screen.getByRole('tab', { name: CATEGORIES.find((c) => c.id === 'special')!.name }));
    const locked = document.querySelector('.sss-item.is-locked')!;
    fireEvent.click(locked);
    expect(stickers()).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent(/stars/);
    view.unmount();
    play({ ...one(), done: ['burger-friends', 'burger-red', 'bakery-tea', 'candy-rainbow', 'fashion-welcome', 'bakery-colour', 'candy-pink', 'fashion-shine'] });
    press('Continue decorating');
    fireEvent.click(screen.getByRole('tab', { name: CATEGORIES.find((c) => c.id === 'special')!.name }));
    expect(document.querySelector('.sss-item.is-locked')).toBeNull();
  });
});

describe('touching the shop', () => {
  it('taps to pick and taps empty space to let go, without changing anything', () => {
    const { saved } = play(one());
    press('Continue decorating');
    const before = saved();
    tap(500, 600);
    expect(screen.getByTestId('frame')).toBeInTheDocument();
    tap(120, 1100);
    expect(screen.queryByTestId('frame')).toBeNull();
    expect(saved().shops).toEqual(before.shops);
  });

  it('drags a sticker in one go and saves when the finger lifts', () => {
    const { saved } = play(one());
    press('Continue decorating');
    down(1, 500, 600);
    move(1, 600, 750);
    expect(saved().shops.burger![0]).toMatchObject({ x: 500, y: 600 });
    expect(stage()).toHaveClass('is-moving');
    up(1, 600, 750);
    expect(saved().shops.burger![0]).toMatchObject({ x: 600, y: 750 });
    press('Undo');
    expect(saved().shops.burger![0]).toMatchObject({ x: 500, y: 600 });
  });

  it('moves the picked sticker even when another is on top of it', () => {
    const { saved } = play({ ...keepScene(emptySave(), 'burger', [{ uid: 1, id: 'burger-counter', x: 500, y: 600, k: 1.5, r: 0, f: false }, { uid: 2, id: 'burger', x: 800, y: 600, k: 1, r: 0, f: false }]) });
    press('Continue decorating');
    tap(500, 600);
    down(1, 500, 600);
    move(1, 800, 600);
    up(1, 800, 600);
    tap(800, 600); // the burger is on top, so a tap picks it
    press('Bin');
    expect(saved().shops.burger).toMatchObject([{ uid: 1, x: 800 }]);
  });

  it('resizes and turns the picked sticker with two fingers', () => {
    const { saved } = play(one());
    press('Continue decorating');
    tap(500, 600);
    down(1, 450, 600);
    down(2, 550, 600);
    move(1, 500, 500);
    move(2, 500, 700);
    up(1, 500, 500);
    up(2, 500, 700);
    const s = saved().shops.burger![0];
    expect(s.k).toBeCloseTo(2, 1);
    expect(s.r).toBeCloseTo(90, 0);
    expect(saved().shops.burger).toHaveLength(1);
  });

  it('looks closer with two fingers when nothing is picked, leaving stickers alone', () => {
    const { saved } = play(one());
    press('Continue decorating');
    down(1, 200, 900);
    down(2, 400, 900);
    move(2, 700, 900);
    up(2, 700, 900);
    up(1, 200, 900);
    expect(screen.getByRole('button', { name: 'See the whole shop' })).toBeInTheDocument();
    expect(saved().shops.burger).toEqual(one().shops.burger);
    press('See the whole shop');
    expect(screen.getByRole('button', { name: 'Look closer' })).toBeInTheDocument();
  });

  it('resizes with the corner handle', () => {
    const { saved } = play(one());
    press('Continue decorating');
    tap(500, 600);
    fireEvent.pointerDown(document.querySelector('[data-handle]')!, { pointerId: 1, button: 0, ...px(550, 650) });
    move(1, 600, 700);
    up(1, 600, 700);
    expect(saved().shops.burger![0].k).toBeCloseTo(2, 1);
  });

  it('keeps a sticker that is mid-drag when the touch is cancelled, the hub pauses, or the game closes', () => {
    const { saved, view } = play(one());
    press('Continue decorating');
    down(1, 500, 600);
    move(1, 600, 760);
    fireEvent.pointerCancel(stage(), { pointerId: 1 });
    expect(saved().shops.burger![0].x).toBe(600);
    down(1, 600, 760);
    move(1, 700, 760);
    view.unmount();
    expect(saved().shops.burger![0].x).toBe(700);
  });
});

describe('snap helper', () => {
  const counter = { uid: 1, id: 'burger-counter', x: 500, y: 800, k: 1.3, r: 0, f: false };
  const shop = (...rest: StudioSave['shops']['burger'] & object) => keepScene(emptySave(), 'burger', rest);
  const guide = () => document.querySelector('.sss-guides__area')!.getAttribute('d');

  it('lands food on the counter, glowing while it is held there, and in front of it', () => {
    // The burger is under the counter in the pile to begin with.
    const { saved } = play(shop({ uid: 2, id: 'burger', x: 300, y: 1000, k: 0.85, r: 0, f: false }, counter));
    press('Continue decorating');
    down(1, 300, 1000);
    move(1, 440, 750); // over the front of the counter, a little too low
    expect(guide()).toMatch(/^M.*Z$/);
    up(1, 440, 750);
    expect(guide()).toBe('');
    const [first, burger] = saved().shops.burger!;
    expect(first).toEqual(counter);
    expect(burger).toMatchObject({ uid: 2, id: 'burger' });
    expect(burger.y).toBeLessThan(745);
    expect(burger.y).toBeGreaterThan(700);
    press('Undo');
    expect(saved().shops.burger!.map((s) => s.uid)).toEqual([2, 1]);
  });

  it('turns a sign to face along the other wall as it crosses the corner', () => {
    const { saved } = play(shop({ uid: 1, id: 'menu-burger', x: 750, y: 400, k: 1, r: 0, f: false }));
    press('Continue decorating');
    const img = () => document.querySelector<HTMLImageElement>('.sss-sticker img')!.src;
    const facing = img();
    down(1, 750, 400);
    move(1, 250, 400);
    const turned = img();
    expect(turned).not.toBe(facing);
    move(1, 750, 400);
    expect(img()).toBe(facing);
    move(1, 250, 400);
    up(1, 250, 400);
    expect(saved().shops.burger![0]).toMatchObject({ f: true });
    expect(img()).toBe(turned);
  });

  it('can be switched off, which is remembered, and then never moves anything', () => {
    const { saved, view, sdk } = play(shop(counter, { uid: 2, id: 'burger', x: 300, y: 1000, k: 0.85, r: 0, f: false }));
    press('Continue decorating');
    const button = () => screen.getByRole('button', { name: 'Snap helper' });
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    press('Snap helper');
    expect(saved().snap).toBe(false);
    view.unmount();
    render(<StickerShopStudio sdk={sdk} />);
    press('Continue decorating');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    down(1, 300, 1000);
    move(1, 440, 750);
    expect(guide()).toBeFalsy();
    up(1, 440, 750);
    expect(saved().shops.burger![1]).toMatchObject({ x: 440, y: 750 });
  });

  it('shows and keeps the landing spot of a sticker pulled from the tray', () => {
    const { saved } = play(shop(counter));
    press('Continue decorating');
    fireEvent.click(screen.getByRole('tab', { name: 'Food' }));
    const burger = document.querySelector('[data-sticker-id="burger"]')!;
    const at = px(440, 750);
    const to = { clientX: at.clientX, clientY: at.clientY + 26 };
    fireEvent.pointerDown(burger, { pointerId: 4, button: 0, pointerType: 'touch', clientX: 40, clientY: 600 });
    fireEvent.pointerMove(window, { pointerId: 4, clientX: 0, clientY: 598 });
    fireEvent.pointerMove(window, { pointerId: 4, ...to });
    expect(guide()).toMatch(/Z$/);
    fireEvent.pointerUp(window, { pointerId: 4, ...to });
    expect(guide()).toBe('');
    expect(saved().shops.burger![1].y).toBeLessThan(745);
  });
});

describe('tools', () => {
  it('changes only the picked sticker, one undoable step at a time', () => {
    const { saved } = play(one());
    press('Continue decorating');
    const it0 = () => saved().shops.burger![0];
    for (const n of ['Smaller', 'Bigger', 'Turn', 'Flip', 'Copy', 'Bring forward', 'Send back', 'Bin']) expect(screen.getByRole('button', { name: n })).toBeDisabled();
    tap(500, 600);
    press('Bigger');
    expect(it0().k).toBeCloseTo(1.18);
    press('Smaller');
    expect(it0().k).toBeCloseTo(1);
    press('Turn');
    expect(it0().r).toBe(15);
    press('Flip');
    expect(it0().f).toBe(true);
    press('Copy');
    expect(saved().shops.burger).toHaveLength(2);
    press('Send back');
    expect(saved().shops.burger!.map((s) => s.uid)).toEqual([2, 1]);
    press('Bring forward');
    expect(saved().shops.burger!.map((s) => s.uid)).toEqual([1, 2]);
    press('Bin');
    expect(saved().shops.burger!.map((s) => s.uid)).toEqual([1]);
    for (let i = 0; i < 8; i++) press('Undo');
    expect(saved().shops.burger).toEqual(one().shops.burger);
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    for (let i = 0; i < 8; i++) press('Redo');
    expect(it0()).toMatchObject({ r: 15, f: true });
  });

  it('works from a keyboard', () => {
    const { saved } = play(one());
    press('Continue decorating');
    tap(500, 600);
    fireEvent.keyDown(stage(), { key: 'ArrowLeft' });
    expect(saved().shops.burger![0].x).toBe(488);
    fireEvent.keyDown(stage(), { key: 'z', ctrlKey: true });
    expect(saved().shops.burger![0].x).toBe(500);
    fireEvent.keyDown(stage(), { key: 'Delete' });
    expect(saved().shops.burger).toEqual([]);
  });

  it('starts again only after asking, and undo brings everything back', () => {
    const { saved } = play(one());
    press('Continue decorating');
    press('Start again');
    press('Close');
    expect(saved().shops.burger).toHaveLength(1);
    press('Start again');
    press('Empty shop');
    expect(saved().shops.burger).toEqual([]);
    press('Undo');
    expect(saved().shops.burger).toHaveLength(1);
  });
});

describe('challenges', () => {
  it('fills in while decorating, pays its stars, and opens new stickers', () => {
    const { saved } = play({ ...one(), done: ['bakery-fresh'] });
    press(/^Decorating ideas/);
    press(/^Lunch time!/);
    expect(saved().challenge).toBe('burger-lunch');
    expect(screen.getByRole('button', { name: 'Lunch time!: 0 of 2 done' })).toBeInTheDocument();
    const add = (cat: string, n: number) => {
      fireEvent.click(screen.getByRole('tab', { name: CATEGORIES.find((c) => c.id === cat)!.name }));
      [...document.querySelectorAll('.sss-item:not(.is-locked)')].slice(0, n).forEach((b) => fireEvent.click(b));
    };
    add('food', 6);
    add('drinks', 3);
    press('Lunch time!: 2 of 2 done');
    press('I’m finished!');
    expect(screen.getByRole('dialog', { name: 'Beautiful!' })).toHaveTextContent('Party Time');
    expect(saved()).toMatchObject({ done: ['bakery-fresh', 'burger-lunch'], challenge: null });
    press('Hooray!');
    expect(stickers().length).toBeGreaterThan(8);
  });
});

describe('My Creations', () => {
  it('saves a copy, keeps today’s shop when an old one goes back in, and asks before throwing away', () => {
    const { saved } = play(one());
    press('Continue decorating');
    press('Save to My Creations');
    expect(screen.getByRole('status')).toHaveTextContent('Saved in My Creations!');
    press('Save to My Creations');
    expect(saved().album).toHaveLength(1);
    tap(500, 600);
    press('Bin');
    fireEvent.click(document.querySelector('[data-sticker-id="bear-chef"]')!);
    press('Back to all shops');
    press('Look at Burger Shop, creation 1');
    press('Decorate this again');
    expect(saved().shops.burger!.map((s) => s.id)).toEqual(['burger']);
    expect(saved().album.map((c) => c.stickers[0].id)).toEqual(['bear-chef', 'burger']);
    press('Back to all shops');
    press('Look at Burger Shop, creation 1');
    press('Throw this creation away');
    press('Keep it');
    expect(saved().album).toHaveLength(2);
    press('Throw this creation away');
    press('Throw away');
    expect(saved().album.map((c) => c.id)).toEqual([2]);
  });

  it('asks before replacing a shop that no longer fits in a full album', () => {
    let s = one();
    const shot = (i: number) => starterScene('burger').slice(0, 4).map((p) => ({ ...p, x: 100 + i }));
    for (let i = 0; i < ALBUM_MAX; i++) s = saveCreation(keepScene(s, 'burger', shot(i)), 'burger', i).save;
    s = keepScene(s, 'burger', one().shops.burger!);
    expect(s.album).toHaveLength(ALBUM_MAX);
    const { saved } = play(s);
    press('Look at Burger Shop, creation 5');
    press('Decorate this again');
    press('Keep my shop');
    expect(saved().shops.burger).toEqual(one().shops.burger);
    press('Look at Burger Shop, creation 5');
    press('Decorate this again');
    press('Swap it');
    expect(saved().shops.burger).toHaveLength(4);
  });
});

describe('device', () => {
  it('says so when saving fails', () => {
    const { sdk } = createMockSdk();
    render(<StickerShopStudio sdk={{ ...sdk, progress: { ...sdk.progress, save: () => false } }} />);
    press('Decorate the Candy Shop');
    expect(screen.getByRole('alert')).toHaveTextContent(/no room to save/);
  });

  it('puts the tray under the shop on tall screens and beside it on wide ones', () => {
    const size = (w: number, h: number) => {
      vi.stubGlobal('innerWidth', w);
      vi.stubGlobal('innerHeight', h);
      act(() => void window.dispatchEvent(new Event('resize')));
    };
    size(375, 667);
    play(one());
    press('Continue decorating');
    const root = document.querySelector('.sss-decorate')!;
    expect(root).not.toHaveAttribute('data-beside');
    size(667, 375);
    expect(root).toHaveAttribute('data-beside');
    vi.unstubAllGlobals();
  });

  it('keeps its styles to itself, uses nothing from the internet, and gives the shop every touch', () => {
    const css = readFileSync('src/games/sticker-shop-studio/game.css', 'utf8');
    expect(css).not.toMatch(/url\(|@import/);
    const selectors = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').match(/[^{};]+(?=\{)/g)!;
    for (const s of selectors) if (!s.trim().startsWith('@')) expect(s).toMatch(/sticker-shop-studio|\.sss-/);
    expect(css).toMatch(/\.sss-stage \{[^}]*touch-action: none/);
  });

  it('never goes online', () => {
    const net = vi.fn();
    vi.stubGlobal('fetch', net);
    play();
    press('Decorate the Bakery');
    press('Save to My Creations');
    for (const img of document.querySelectorAll('img')) expect(img.src).toMatch(/^(data:|blob:|$)/);
    expect(net).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
