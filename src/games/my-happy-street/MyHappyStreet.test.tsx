import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMockSdk, validateGameDefinition, type GameSDK } from '@game-sdk';
// Integration-only imports: the real hub session + storage, to prove saves are kept per child.
// (Game code itself only uses @game-sdk.)
import { createGameSession } from '../../game-system/createGameSession';
import { createMemoryStore } from '../../storage/keyValueStore';
import { MyHappyStreet } from './MyHappyStreet';
import config from './game.config';
import { ALL_GARMENTS, BY_CAT, garment, randomOutfit, sanitizeOutfit, takeOff, wear } from './character/catalog';
import { Character } from './character/Character';
import { HAIRSTYLES } from './character/hair';
import { HAIR_COLORS, SKIN_TONES } from './character/palette';
import { DEFAULT_LOOK, randomLook } from './character/random';
import type { Outfit } from './character/types';
import { FURNITURE, furn } from './home/furniture';
import { FLOORS, WALLPAPERS } from './home/surfaces';
import { HOUSE_STYLES, HouseArt } from './world/exterior';
import type { World } from './state/types';
import { emptyHouses, loadWorld, newHouse, newResident, newWorld, plotX, removeHouse, removeResident, starterRooms } from './state/world';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];
const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg>{node}</svg>);
const outfitOf = (...items: [string, number][]) => items.reduce<Outfit>((o, [id, v]) => wear(o, garment(id)!, v), { acc: {} });

function worldWith(names: string[]): World {
  const w = newWorld();
  // Fixed random source so tests never start with the item they are about to try on.
  const residents = names.map((n, i) => newResident(n, randomLook(() => 0), randomOutfit(() => 0), 'cheerful', w.houses[i]));
  return { ...w, residents };
}

describe('My Happy Street — registration', () => {
  it('has a valid definition that matches its folder', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.id).toBe('my-happy-street');
    expect(config.orientation).toBe('landscape');
    expect(config.status).toBe('available');
  });
});

describe('content catalogue', () => {
  it('meets the wardrobe size targets with distinct designs', () => {
    expect(HAIRSTYLES.length).toBeGreaterThanOrEqual(12);
    expect(BY_CAT.top.length).toBeGreaterThanOrEqual(12);
    expect(BY_CAT.bottom.length).toBeGreaterThanOrEqual(10);
    expect(BY_CAT.dress.length).toBeGreaterThanOrEqual(12);
    expect(BY_CAT.shoes.length).toBeGreaterThanOrEqual(10);
    expect(BY_CAT.outer.length).toBeGreaterThanOrEqual(8);
    expect(BY_CAT.acc.length).toBeGreaterThanOrEqual(20);
    expect(BY_CAT.special.length).toBeGreaterThanOrEqual(6);
    const ids = ALL_GARMENTS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(HAIRSTYLES.map((h) => h.id)).size).toBe(HAIRSTYLES.length);
  });

  it('has a substantial furniture collection for every room', () => {
    expect(FURNITURE.length).toBeGreaterThanOrEqual(60);
    for (const room of ['living', 'bedroom', 'kitchen', 'bathroom', 'garden'] as const) {
      expect(FURNITURE.filter((f) => f.rooms.includes(room)).length).toBeGreaterThanOrEqual(10);
    }
    expect(FURNITURE.filter((f) => f.act).length).toBeGreaterThanOrEqual(30);
    expect(WALLPAPERS.length).toBeGreaterThanOrEqual(10);
    expect(FLOORS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(FURNITURE.map((f) => f.id)).size).toBe(FURNITURE.length);
  });

  it('every seat-type item defines where characters sit', () => {
    for (const f of FURNITURE) {
      if (f.act && ['sit', 'lie', 'bathe', 'swing', 'slide', 'jump'].includes(f.act)) expect(f.seats?.length, f.id).toBeGreaterThan(0);
    }
  });
});

describe('modular character renderer', () => {
  it('renders every garment in every colour without breaking', () => {
    for (const g of ALL_GARMENTS) {
      g.variants.forEach((_, v) => {
        const html = svg(<Character look={DEFAULT_LOOK} outfit={wear({ acc: {} }, g, v)} />);
        expect(html, `${g.id}/${v}`).toContain('mhs-head');
      });
    }
  });

  it('renders every hairstyle with every hair colour, with and without hats', () => {
    for (const h of HAIRSTYLES) {
      for (const c of HAIR_COLORS) {
        expect(() => svg(<Character look={{ ...DEFAULT_LOOK, hair: h.id, hairColor: c.id, hairTips: 'mint' }} outfit={{ acc: {} }} />)).not.toThrow();
      }
      expect(() => svg(<Character look={{ ...DEFAULT_LOOK, hair: h.id }} outfit={outfitOf(['beanie', 0])} />)).not.toThrow();
    }
  });

  it('survives unusual combinations (costume + coat + every accessory slot, sitting and lying)', () => {
    let o = outfitOf(['dino-suit', 1], ['puffer', 2], ['rain-boots', 3], ['crown', 0], ['heart-shades', 1], ['star-earrings', 0], ['scarf', 4], ['watch', 2], ['backpack', 3], ['sparkle-belt', 1]);
    for (const pose of ['stand', 'sit', 'lie'] as const) expect(() => svg(<Character look={randomLook()} outfit={o} pose={pose} anim="dance" expression="laugh" />)).not.toThrow();
    // 200 random looks + outfits
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) {
      o = randomOutfit(rnd);
      expect(() => svg(<Character look={randomLook(rnd)} outfit={o} expression={(['happy', 'wink', 'love', 'sleepy', 'surprised', 'shy', 'sing'] as const)[i % 7]} />)).not.toThrow();
    }
  });

  it('draws layers in a fixed order: hair back → body → face → hair front → hats', () => {
    const html = svg(<Character look={{ ...DEFAULT_LOOK, hair: 'long-sleek' }} outfit={outfitOf(['sun-hat', 0], ['tea-dress', 0])} />);
    const iBody = html.indexOf('mhs-leg');
    const iFace = html.indexOf('mhs-face');
    const iHatBrim = html.lastIndexOf('M -80,-100 C -80,-84');
    expect(iBody).toBeGreaterThan(-1);
    expect(iFace).toBeGreaterThan(iBody);
    expect(iHatBrim).toBeGreaterThan(iFace);
  });

  it('dresses replace tops and bottoms; costumes replace dresses; accessories keep one per slot', () => {
    let o = outfitOf(['heart-tee', 0], ['jeans', 0]);
    expect(o.top && o.bottom).toBeTruthy();
    o = wear(o, garment('party-dress')!, 2);
    expect(o.top).toBeUndefined();
    expect(o.bottom).toBeUndefined();
    expect(o.dress).toEqual({ id: 'party-dress', v: 2 });
    o = wear(o, garment('fairy')!, 0);
    expect(o.dress).toBeUndefined();
    expect(o.special?.id).toBe('fairy');
    o = wear(o, garment('crown')!, 0);
    o = wear(o, garment('tiara')!, 1);
    expect(o.acc.head).toEqual({ id: 'tiara', v: 1 });
    o = takeOff(o, garment('tiara')!);
    expect(o.acc.head).toBeUndefined();
    expect(sanitizeOutfit({ top: { id: 'nope', v: 0 }, shoes: { id: 'sneakers', v: 99 }, acc: { head: { id: 'jeans', v: 0 } } })).toEqual({ acc: {}, shoes: { id: 'sneakers', v: 0 } });
  });

  it('draws every house style and every furniture item', () => {
    for (const s of HOUSE_STYLES) expect(() => svg(<HouseArt ext={{ ...newHouse(0).ext, style: s.id }} />)).not.toThrow();
    for (const f of FURNITURE) {
      f.colors.forEach((c) => {
        expect(() => svg(<g>{f.draw(c, false)}{f.draw(c, true)}{f.front?.(c, true)}</g>), f.id).not.toThrow();
      });
    }
  });
});

describe('saving', () => {
  it('starts a new player with a few empty houses and no residents', () => {
    const w = loadWorld(null);
    expect(w.residents).toEqual([]);
    expect(w.houses.length).toBe(4);
    expect(emptyHouses(w).length).toBe(4);
  });

  it('round-trips a whole neighbourhood exactly', () => {
    const w = worldWith(['Emma', 'Lily', 'Mia']);
    w.houses[0].ext.wall = '#123456';
    w.houses[0].name = 'Rainbow Palace';
    w.houses[1].rooms.bedroom.items.push({ uid: 'x1', id: 'bunk-bed', x: 300, y: 600, flip: true, v: 2, on: true });
    w.residents[1] = { ...w.residents[1], at: { place: 'house', houseId: w.houses[1].id, room: 'bedroom', x: 400, y: 640, on: 'x1', seat: 1 } };
    const back = loadWorld(JSON.parse(JSON.stringify(w)));
    expect(back).toEqual(w);
  });

  it('repairs corrupt or unknown data instead of crashing', () => {
    expect(loadWorld('garbage').residents).toEqual([]);
    expect(loadWorld({ version: 99 }).houses.length).toBe(4);
    const w = worldWith(['Emma']);
    const raw = JSON.parse(JSON.stringify(w));
    raw.residents.push({ id: 'ghost', houseId: 'missing-house', name: 'Ghost' });
    raw.residents.push({ ...raw.residents[0], id: 'twin' }); // same house twice
    raw.houses[0].rooms.living.items.push({ uid: 'q', id: 'unknown-sofa', x: 1, y: 1 });
    raw.residents[0].look.hair = 'not-a-style';
    raw.residents[0].look.skin = 'purple';
    const fixed = loadWorld(raw);
    expect(fixed.residents.map((r) => r.id)).toEqual([w.residents[0].id]);
    expect(fixed.residents[0].look.hair).toBe(DEFAULT_LOOK.hair);
    expect(SKIN_TONES.some((s) => s.id === fixed.residents[0].look.skin)).toBe(true);
    expect(fixed.houses[0].rooms.living.items.some((i) => i.id === 'unknown-sofa')).toBe(false);
  });

  it('removing a resident keeps their house and its furniture; empty houses can be removed', () => {
    const w = worldWith(['Emma', 'Lily']);
    const before = w.houses[0].rooms.living.items.length;
    const after = removeResident(w, w.residents[0].id);
    expect(after.residents.map((r) => r.name)).toEqual(['Lily']);
    expect(after.houses[0].rooms.living.items.length).toBe(before);
    expect(removeHouse(after, after.houses[1].id)).toBe(after); // Lily still lives there
    expect(removeHouse(after, after.houses[0].id).houses.length).toBe(3);
  });

  it('supports at least 8 residents, each with their own house', () => {
    let w = newWorld();
    for (let i = 0; i < 10; i++) {
      const h = w.houses.find((x) => !w.residents.some((r) => r.houseId === x.id)) ?? newHouse(w.houses.length, w.houses.length);
      if (!w.houses.includes(h)) w = { ...w, houses: [...w.houses, h] };
      w = { ...w, residents: [...w.residents, newResident(`Kid${i}`, randomLook(), randomOutfit(), 'kind', h)] };
    }
    const back = loadWorld(JSON.parse(JSON.stringify(w)));
    expect(back.residents.length).toBe(10);
    expect(new Set(back.residents.map((r) => r.houseId)).size).toBe(10);
    expect(new Set(back.houses.map((h) => h.plot)).size).toBe(10);
  });

  it('starter rooms only use real furniture', () => {
    const rooms = starterRooms(2);
    for (const r of Object.values(rooms)) for (const i of r.items) expect(furn(i.id), i.id).toBeDefined();
  });
});

describe('playing the game', () => {
  afterEach(cleanup);

  function start(sdk?: GameSDK) {
    const mock = createMockSdk({ gameId: 'my-happy-street', player: { nickname: 'Robin' } });
    render(<MyHappyStreet sdk={sdk ?? mock.sdk} />);
    return mock;
  }

  it('opens on the main menu and goes to the street', () => {
    start();
    expect(screen.getByRole('img', { name: 'My Happy Street' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('application', { name: /your street/i })).toBeInTheDocument();
    expect(screen.getByText('Make your first friend!')).toBeInTheDocument();
  });

  it('creates a friend, names them, moves them in and saves it', async () => {
    vi.useFakeTimers();
    const mock = start();
    fireEvent.click(screen.getByRole('button', { name: /new friend/i }));
    // try to move in without a name: the game asks for one
    fireEvent.click(screen.getByRole('button', { name: /move in/i }));
    expect(screen.getByText('What is my name?')).toBeInTheDocument();
    for (const ch of 'MIA') fireEvent.click(screen.getByRole('button', { name: ch }));
    fireEvent.click(screen.getByRole('button', { name: /move in/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Where will Mia live?')).toBeInTheDocument();
    fireEvent.click(within(dialog).getAllByRole('button', { name: /move into/i })[0]);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    const saved = loadWorld(mock.sdk.progress.load());
    expect(saved.residents.map((r) => r.name)).toEqual(['Mia']);
    expect(saved.residents[0].houseId).toBe(saved.houses.find((h) => h.plot === 0)!.id);
    vi.useRealTimers();
  });

  it('changes clothes in the wardrobe, can undo, and saves the outfit', async () => {
    vi.useFakeTimers();
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    mock.sdk.progress.save(worldWith(['Ava']));
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: /wardrobe/i }));
    fireEvent.click(screen.getByRole('button', { name: /ava/i }));
    fireEvent.click(screen.getByRole('tab', { name: 'Dresses' }));
    fireEvent.click(screen.getByRole('option', { name: 'Princess Gown' }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(loadWorld(mock.sdk.progress.load()).residents[0].outfit.dress?.id).toBe('princess-gown');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(loadWorld(mock.sdk.progress.load()).residents[0].outfit.dress?.id).not.toBe('princess-gown');
    vi.useRealTimers();
  });

  it('decorates a room: add furniture, change wallpaper, undo', async () => {
    vi.useFakeTimers();
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    const w = worldWith(['Zoe']);
    w.residents[0].at = { place: 'house', houseId: w.houses[0].id, room: 'living', x: 500, y: 640 };
    mock.sdk.progress.save(w);
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    // open the house through its action bar
    const house = screen.getByRole('button', { name: "Zoe's House" });
    fireEvent.pointerDown(house);
    fireEvent.pointerUp(house);
    fireEvent.click(screen.getByRole('button', { name: /go inside/i }));
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByRole('application', { name: /living room of zoe's house/i })).toBeInTheDocument();
    const before = w.houses[0].rooms.living.items.length;
    fireEvent.click(screen.getByRole('button', { name: 'Decorate' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Add Armchair' }));
    fireEvent.pointerUp(window);
    fireEvent.click(screen.getByRole('tab', { name: /wallpaper/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Starry Night' }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    let room = loadWorld(mock.sdk.progress.load()).houses[0].rooms.living;
    expect(room.items.length).toBe(before + 1);
    expect(room.wallpaper).toBe('stars');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    room = loadWorld(mock.sdk.progress.load()).houses[0].rooms.living;
    expect(room.items.length).toBe(before);
    expect(room.wallpaper).toBe(w.houses[0].rooms.living.wallpaper);
    vi.useRealTimers();
  });

  it('swiping through the catalogue never adds furniture', async () => {
    vi.useFakeTimers();
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    const w = worldWith(['Nina']);
    mock.sdk.progress.save(w);
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const house = screen.getByRole('button', { name: "Nina's House" });
    fireEvent.pointerDown(house);
    fireEvent.pointerUp(house);
    fireEvent.click(screen.getByRole('button', { name: /go inside/i }));
    await act(async () => {
      vi.advanceTimersByTime(3500);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Decorate' }));
    const tile = screen.getByRole('button', { name: 'Add Armchair' });
    // sideways swipe that ends normally
    fireEvent.pointerDown(tile, { clientX: 200, clientY: 500 });
    fireEvent.pointerMove(window, { clientX: 150, clientY: 502 });
    fireEvent.pointerUp(window, { clientX: 80, clientY: 503 });
    // swipe the browser takes over for scrolling
    fireEvent.pointerDown(tile, { clientX: 200, clientY: 500 });
    fireEvent.pointerCancel(window);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    const count = () => loadWorld(mock.sdk.progress.load()).houses[0].rooms.living.items.length;
    expect(count()).toBe(w.houses[0].rooms.living.items.length);
    // a real tap still adds it
    fireEvent.pointerDown(tile, { clientX: 200, clientY: 500 });
    fireEvent.pointerUp(window, { clientX: 202, clientY: 501 });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(count()).toBe(w.houses[0].rooms.living.items.length + 1);
    vi.useRealTimers();
  });

  it('never deletes a friend with a single tap', () => {
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    const w = worldWith(['Ivy']);
    w.residents[0].at = { place: 'street', x: plotX(0) + 150 };
    mock.sdk.progress.save(w);
    render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const ivy = screen.getByRole('button', { name: 'Ivy' });
    fireEvent.pointerDown(ivy);
    fireEvent.pointerUp(window);
    fireEvent.click(screen.getByRole('button', { name: /say goodbye to ivy/i }));
    expect(screen.getByText(/their house stays on your street/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /goodbye \(press and hold\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /keep ivy/i }));
    expect(loadWorld(mock.sdk.progress.load()).residents.length).toBe(1);
  });

  it('pauses with the hub and saves immediately', () => {
    const mock = createMockSdk({ gameId: 'my-happy-street' });
    const { container } = render(<MyHappyStreet sdk={mock.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: /music/i }));
    act(() => mock.pause());
    expect(container.querySelector('.mhs')).toHaveClass('mhs-paused');
    expect(loadWorld(mock.sdk.progress.load()).prefs.music).toBe(false);
    act(() => mock.resume());
    expect(container.querySelector('.mhs')).not.toHaveClass('mhs-paused');
  });

  it('follows calm-motion settings from the hub', () => {
    const mock = createMockSdk({ gameId: 'my-happy-street', settings: { reducedMotion: false } });
    const { container } = render(<MyHappyStreet sdk={mock.sdk} />);
    expect(container.querySelector('.mhs')).not.toHaveClass('mhs-calm');
    act(() => mock.setSettings({ reducedMotion: true }));
    expect(container.querySelector('.mhs')).toHaveClass('mhs-calm');
  });

  it('keeps each child’s street separate', async () => {
    vi.useFakeTimers();
    const kv = createMemoryStore();
    const game = { ...config, version: '1.0.0' };
    const session = (id: string, nickname: string) =>
      createGameSession({
        game,
        player: { id, nickname, avatar: { id: 'lion', emoji: '🦁', color: '#FFD54F', label: 'Lion' } },
        kv,
        getSettings: () => ({ soundEnabled: false, musicEnabled: false, reducedMotion: true }),
        subscribeSettings: () => () => {},
        onExit: () => {},
        onError: (e) => {
          throw e;
        },
      });
    const a = session('child-a', 'Ada');
    a.sdk.progress.save(worldWith(['Emma', 'Lily']));
    const b = session('child-b', 'Ben');
    expect(b.sdk.progress.load()).toBeNull();
    render(<MyHappyStreet sdk={b.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText('Make your first friend!')).toBeInTheDocument();
    cleanup();
    render(<MyHappyStreet sdk={a.sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.queryByText('Make your first friend!')).not.toBeInTheDocument();
    expect(loadWorld(a.sdk.progress.load()).residents.map((r) => r.name)).toEqual(['Emma', 'Lily']);
    expect(loadWorld(b.sdk.progress.load()).residents).toEqual([]);
    a.dispose();
    b.dispose();
    vi.useRealTimers();
  });

  it('works with no network at all', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
