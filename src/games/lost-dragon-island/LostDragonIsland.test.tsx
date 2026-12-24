import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { LostDragonIsland } from './LostDragonIsland';
import config from './game.config';
import { SPECIES } from './data/dragons';
import * as L from './engine/logic';
import { defaultSave, type LdiSave } from './engine/state';
import { SitePanel, type SiteActions } from './ui/SitePanel';
import { HOP_TIME, flightHeight, hop } from './render/dragonArt';
import { DAY_LENGTH, eveningAmount } from './render/evening';
import { World } from './render/World';
import { DragonPic } from './ui/art';
import { Sound } from './audio/Sound';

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
  // ...and no Path2D, which the art uses for dragons and leaves
  vi.stubGlobal('Path2D', class {
    moveTo() {}
    lineTo() {}
    closePath() {}
    ellipse() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAA');
}

function setup(opts: { save?: LdiSave; nickname?: string; id?: string } = {}) {
  const mock = createMockSdk({ gameId: 'lost-dragon-island', player: { nickname: opts.nickname ?? 'Robin', id: opts.id ?? 'p1' } });
  if (opts.save) mock.sdk.progress.save(opts.save);
  const view = render(<LostDragonIsland sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<LdiSave>()! };
}

/** A save that skips the intro story. */
function started(extra?: (s: LdiSave) => LdiSave): LdiSave {
  const s = { ...defaultSave(Date.now(), 5), stories: ['intro'] };
  return extra ? extra(s) : s;
}

/** The first dragon, hatched (and grown enough to help, unless it should stay a baby). */
function hatched(x: LdiSave, stage: 0 | 1 = 0): LdiSave {
  for (const _ of L.HATCH_STEPS) x = must(L.tendEgg(x, 0, 100));
  x = must(L.hatch(x, 0, Date.now()));
  return { ...x, dragons: x.dragons.map((d) => ({ ...d, stage })) };
}

function must(r: L.Result): LdiSave {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.save;
}

describe('Lost Dragon Island', () => {
  beforeEach(stubCanvas);
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('has a valid definition that matches its folder', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.orientation).toBe('landscape');
    expect(config.status).toBe('available');
  });

  it('opens with the story, then remembers it was seen', () => {
    const { saved, mock } = setup();
    expect(screen.getByRole('dialog', { name: 'Lost Dragon Island' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Okay/ }));
    expect(saved().stories).toContain('intro');
    expect(screen.getByLabelText('Your resources')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Quests\. Hatch the mystery egg/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('hatches the first egg in three gentle steps, names it, and saves it', async () => {
    const { saved, mock } = setup({ save: started() });
    fireEvent.click(screen.getByRole('button', { name: 'Eggs' }));
    for (const name of ['Hold the egg to warm it', 'Rock the egg from side to side']) {
      const egg = screen.getByRole('button', { name });
      // taps work for every step too, for little hands and keyboards
      for (let i = 0; i < 12; i++) {
        fireEvent.pointerDown(egg);
        fireEvent.pointerUp(egg);
      }
    }
    expect(L.hatchStep(saved().nests[0]!.warmth).step).toBe('sing');
    for (const i of [1, 2, 3]) fireEvent.click(screen.getByRole('button', { name: `Note ${i}` }));
    await screen.findByText(/It's an Emberwing!/, undefined, { timeout: 2000 });
    expect(saved().dragons).toHaveLength(1);
    expect(screen.getByText('New dragon discovered!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Give it a name/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete a letter' }));
    for (let i = 0; i < 10; i++) fireEvent.click(screen.getByRole('button', { name: 'Delete a letter' }));
    for (const ch of 'ZIP') fireEvent.click(screen.getByRole('button', { name: ch }));
    fireEvent.click(screen.getByRole('button', { name: /Done/ }));
    expect(saved().dragons[0].name).toBe('Zip');
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Your first dragon!' })).toBeInTheDocument());
    expect(mock.errors).toEqual([]);
  });

  it('warms while held, and keeps its place if the game is closed half-way', () => {
    vi.useFakeTimers();
    const { view, saved } = setup({ save: started() });
    fireEvent.click(screen.getByRole('button', { name: 'Eggs' }));
    const egg = screen.getByRole('button', { name: 'Hold the egg to warm it' });
    fireEvent.pointerDown(egg);
    act(() => void vi.advanceTimersByTime(1500));
    fireEvent.pointerUp(egg);
    const warmth = saved().nests[0]!.warmth;
    expect(warmth).toBeGreaterThan(10);
    act(() => void vi.advanceTimersByTime(3000));
    expect(saved().nests[0]!.warmth).toBe(warmth);
    view.unmount();
    expect(saved().nests[0]!.warmth).toBe(warmth);
    expect(saved().dragons).toHaveLength(0);
  });

  it('gives each child their own island and dragons', () => {
    const a = setup({ save: started((s) => hatched(s)), nickname: 'Ava', id: 'ava' });
    const b = setup({ nickname: 'Ben', id: 'ben' });
    expect(a.saved().dragons).toHaveLength(1);
    expect(b.mock.sdk.progress.load()).toBeNull();
    expect(b.mock.sdk.player.nickname).toBe('Ben');
  });

  it('shows the dragon book with silhouettes for undiscovered dragons', () => {
    const s = started((x) => hatched(x));
    setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: 'Dragons' }));
    expect(screen.getByText(`1 / ${SPECIES.length} dragons discovered`)).toBeInTheDocument();
    expect(screen.getAllByText('???').length).toBe(SPECIES.length - 1);
    fireEvent.click(screen.getByRole('tab', { name: /My dragons/ }));
    expect(screen.getByRole('button', { name: /Emberwing/ })).toBeInTheDocument();
  });

  it('collects quest rewards from the quest book', () => {
    const s = started((x) => hatched(x));
    const { saved } = setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: /Quests\. .*reward is ready/ }));
    fireEvent.click(screen.getByRole('button', { name: /Collect!/ }));
    expect(saved().quests).toContain('hatch1');
    expect(saved().res.gold).toBe(s.res.gold + 30);
  });

  it('cares for a dragon: feeding saves growth and the panel shows actions', () => {
    let s = started((x) => hatched(x));
    s = { ...s, res: { ...s.res, sunfruit: 3 } };
    const { saved } = setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: 'Dragons' }));
    fireEvent.click(screen.getByRole('tab', { name: /My dragons/ }));
    fireEvent.click(screen.getByRole('button', { name: /Emberwing/ }));
    for (const name of ['Pet', 'Play', 'Dance', 'Jump', 'Fly', 'Nap', 'Stretch', 'Magic', 'Photo']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Feed' }));
    fireEvent.click(screen.getByRole('button', { name: /Sunfruit.*Favourite/ }));
    expect(saved().dragons[0].xp).toBeGreaterThan(0);
    expect(saved().res.sunfruit).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Photo' }));
    expect(saved().photos).toHaveLength(1);
  });

  it('only offers decorating and the map once they are unlocked', () => {
    setup({ save: started() });
    expect(screen.queryByRole('button', { name: 'Decorate' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Map' })).toBeNull();
    cleanup();
    const s = started((x) => {
      let n = hatched(x, 1);
      n = { ...n, res: { ...n.res, gold: 9999, wood: 999, stone: 999 } };
      n = must(L.clearObstacle(n, 'lost', 'rubble'));
      return must(L.upgradeSite(n, 'lost', 'castle', Date.now()));
    });
    setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: 'Decorate' }));
    fireEvent.click(screen.getByRole('button', { name: /Got it/ }));
    expect(screen.getByRole('button', { name: /Undo/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add Flower Bed' })).toBeInTheDocument();
  });

  it('respects the hub settings and saves in-game sound settings', () => {
    const { mock, saved } = setup({ save: started() });
    act(() => mock.setSettings({ soundEnabled: false, musicEnabled: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('switch', { name: 'Sounds' })).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: 'Music' }));
    expect(saved().musicOn).toBe(false);
  });

  it('pauses and resumes with the hub without errors', () => {
    const { mock } = setup({ save: started() });
    act(() => mock.pause());
    act(() => mock.resume());
    expect(mock.errors).toEqual([]);
  });

  it('only builds a habitat after choosing one and pressing Build', () => {
    const s = started((x) => ({ ...x, res: { ...x.res, gold: 9999, wood: 999, stone: 999 } }));
    const build = vi.fn();
    const actions = new Proxy({ build } as unknown as SiteActions, { get: (t, k) => (t as unknown as Record<string, unknown>)[k as string] ?? (() => {}) });
    render(<SitePanel save={s} island="lost" siteId="plotA" now={Date.now()} actions={actions} onClose={() => {}} />);
    expect(screen.queryByRole('button', { name: /^Build / })).toBeNull();
    // a locked habitat can be looked at but not built
    fireEvent.click(screen.getByRole('radio', { name: /Storm Habitat/ }));
    expect(screen.getByRole('button', { name: 'Build Storm Habitat' })).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Fire Habitat' }));
    expect(build).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Fire Habitat' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Build Fire Habitat' }));
    expect(build).toHaveBeenCalledWith('plotA', 'fire');
  });

  it('upgrades the Hatchery from its own panel', () => {
    const s = started((x) => {
      let n = hatched(x, 1);
      n = { ...n, res: { ...n.res, gold: 9999, wood: 999, stone: 999 } };
      return must(L.upgradeSite(n, 'lost', 'hatchery', Date.now()));
    });
    // level 2 needs the Castle: the panel says so and nothing is spent
    const first = setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: 'Eggs' }));
    expect(screen.getByText('Upgrade to level 2')).toBeInTheDocument();
    expect(screen.getByText(/Castle/)).toBeInTheDocument();
    cleanup();
    const ready = must(L.upgradeSite(must(L.clearObstacle(first.saved(), 'lost', 'rubble')), 'lost', 'castle', Date.now()));
    const { saved } = setup({ save: ready });
    fireEvent.click(screen.getByRole('button', { name: 'Eggs' }));
    fireEvent.click(screen.getByRole('button', { name: /Upgrade!/ }));
    expect(saved().islands.lost.sites.hatchery.level).toBe(2);
  });

  it('grants a wish from the card on the island', () => {
    const s = started((x) => {
      const n = hatched(x);
      return { ...n, quests: ['hatch1', 'habitat1', 'assign1', 'feed1'], stories: [...n.stories, 'tip-wish'], wish: { dragon: n.dragons[0].id, kind: 'cuddle' as const } };
    });
    const { saved, mock } = setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: /wishes for a cuddle/ }));
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Cuddle' }));
    expect(saved().wish).toBeNull();
    expect(saved().stats.wishes).toBe(1);
    expect(screen.queryByRole('button', { name: 'Cuddle' })).toBeNull();
    expect(mock.errors).toEqual([]);
  });

  it('lets a wish be left for later, and evenings be switched off', () => {
    const s = started((x) => {
      const n = hatched(x);
      return { ...n, quests: ['feed1'], stories: [...n.stories, 'tip-wish'], wish: { dragon: n.dragons[0].id, kind: 'song' as const } };
    });
    const { saved } = setup({ save: s });
    fireEvent.click(screen.getByRole('button', { name: /wishes for a song/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }));
    expect(saved().wish).toBeNull();
    expect(saved().stats.wishes).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Evenings' }));
    expect(saved().evenings).toBe(false);
  });

  it('has a long day, a shorter evening and soft changes between them', () => {
    expect(eveningAmount(0)).toBe(0);
    expect(eveningAmount(DAY_LENGTH.day - 1)).toBe(0);
    expect(eveningAmount(DAY_LENGTH.day + DAY_LENGTH.dusk + 10)).toBe(1);
    let prev = 0;
    for (let t = 0; t < 1300; t += 0.5) {
      const e = eveningAmount(t);
      expect(e).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(1);
      expect(Math.abs(e - prev)).toBeLessThan(0.05);
      prev = e;
    }
  });

  it('repaints a still picture when its dragon grows', () => {
    const view = render(<DragonPic species="emberwing" stage={0} size={60} />);
    const ctx = HTMLCanvasElement.prototype.getContext as unknown as ReturnType<typeof vi.fn>;
    const before = ctx.mock.calls.length;
    view.rerender(<DragonPic species="emberwing" stage={0} size={60} />);
    expect(ctx.mock.calls.length).toBe(before); // nothing changed: nothing to paint
    view.rerender(<DragonPic species="emberwing" stage={2} size={60} />);
    expect(ctx.mock.calls.length).toBeGreaterThan(before);
  });

  it('carries on the evening from last time, and saves it when the phone goes to sleep', () => {
    const { mock, saved, view } = setup({ save: { ...started(), dayTime: 380 } });
    act(() => mock.pause());
    expect(saved().dayTime).toBeGreaterThanOrEqual(380);
    view.unmount();
    expect(saved().dayTime).toBeLessThan(400);
  });

  it('shows how much a cuddle helped, and offers to collect everything with a big Storehouse', () => {
    vi.useFakeTimers();
    const s = started((x) => {
      const n = hatched(x);
      const built = (['plotA', 'plotB', 'plotC'] as const).reduce<LdiSave>((g, id) => ({ ...g, islands: { ...g.islands, lost: { ...g.islands.lost, sites: { ...g.islands.lost.sites, [id]: { level: 1, habitat: 'fire' as const, bank: { gold: 30 }, since: Date.now() - 3e5 } } } } }), n);
      return { ...built, islands: { ...built.islands, lost: { ...built.islands.lost, sites: { ...built.islands.lost.sites, storage: { level: 2 } } } }, dragons: ['plotA', 'plotB', 'plotC'].map((site, i) => ({ ...n.dragons[0], id: `d${i + 50}`, home: { island: 'lost' as const, site } })) };
    });
    const { saved } = setup({ save: s });
    act(() => void vi.advanceTimersByTime(1100));
    const gold = saved().res.gold;
    fireEvent.click(screen.getByRole('button', { name: /Collect everything\. 3 places/ }));
    expect(saved().res.gold).toBeGreaterThanOrEqual(gold + 60);
    expect(screen.queryByRole('button', { name: /Collect everything/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Dragons' }));
    fireEvent.click(screen.getByRole('tab', { name: /My dragons/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /Emberwing/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Pet' }));
    expect(screen.getByText('+4')).toBeInTheDocument();
  });

  it('tells the child when the device is too full to save', () => {
    const mock = createMockSdk({ gameId: 'lost-dragon-island', player: { nickname: 'Robin', id: 'p1' } });
    mock.sdk.progress.save(started((x) => hatched(x)));
    const sdk = { ...mock.sdk, progress: { ...mock.sdk.progress, save: () => false } };
    render(<LostDragonIsland sdk={sdk} />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Evenings' }));
    expect(screen.getByText(/can’t be saved/)).toBeInTheDocument();
  });

  it('sends friends over to play and dragons to the pool, and brings them home again', () => {
    let s = started((x) => hatched(x, 1));
    const at = (site: string) => ({ island: 'lost' as const, site });
    const sites = s.islands.lost.sites;
    s = { ...s, islands: { ...s.islands, lost: { ...s.islands.lost, sites: { ...sites, plotA: { level: 1, habitat: 'fire', since: 0 }, plotB: { level: 1, habitat: 'water', since: 0 } } } }, dragons: [{ ...s.dragons[0], id: 'a', home: at('plotA') }, { ...s.dragons[0], id: 'b', species: 'bubblefin', home: at('plotB') }] };
    const w = new World(document.createElement('canvas'), { onTap() {}, onDecorDrop() {} });
    w.setPaused(true);
    w.setSave(s);
    const step = (sec: number) => {
      for (let i = 0; i < sec * 30; i++) (w as unknown as { update(dt: number): void }).update(1 / 30);
    };
    const gap = (id: string, site: string) => {
      const d = w.dragonState(id)!;
      const p = w.siteXY(site)!;
      return Math.hypot(d.x - p.x, d.y - p.y);
    };
    step(1);
    expect(w.visitFriend('b', 'a')).toBe(true);
    step(5);
    expect(gap('b', 'plotA')).toBeLessThan(90);
    expect(w.dragonState('b')).toMatchObject({ mode: 'play', buddy: 'a' });
    step(20);
    expect(gap('b', 'plotB')).toBeLessThan(130);
    expect(w.visitPool('a')).toEqual({ x: w.siteXY('plotB')!.x, y: w.siteXY('plotB')!.y });
    step(4);
    expect(gap('a', 'plotB')).toBeLessThan(90);
    step(20);
    expect(gap('a', 'plotA')).toBeLessThan(130);
    // nobody pops up or down, even when told to fly again in mid-air
    let last = w.dragonState('a')!.z;
    for (let i = 0; i < 300; i++) {
      if (i % 40 === 0) w.dragonReact('a', i % 80 ? 'jump' : 'fly');
      step(1 / 30);
      const z = w.dragonState('a')!.z;
      expect(Math.abs(z - last)).toBeLessThan(18);
      last = z;
    }
    w.destroy();
  });

  it('lets the sound engine rest when everything is off or paused', () => {
    const node = () => new Proxy({}, { get: (_, k) => (k === 'connect' ? (n: unknown) => n : k === 'then' ? undefined : k === 'getChannelData' ? () => [] : ['gain', 'frequency', 'delayTime', 'threshold', 'ratio'].includes(String(k)) ? { value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} } : () => {}), set: () => true });
    const calls: string[] = [];
    class Ctx {
      state = 'interrupted';
      currentTime = 0;
      sampleRate = 100;
      destination = {};
      createGain = node;
      createDynamicsCompressor = node;
      createDelay = node;
      createBiquadFilter = node;
      createBuffer = node;
      createBufferSource = node;
      createOscillator = node;
      resume = async () => void (calls.push('resume'), (this.state = 'running'));
      suspend = async () => void (calls.push('suspend'), (this.state = 'suspended'));
      close = async () => {};
    }
    vi.stubGlobal('AudioContext', Ctx);
    const s = new Sound();
    s.setEnabled(true, true);
    s.unlock();
    expect(calls).toEqual(['resume']); // also wakes from an iPhone's "interrupted" state
    s.setEnabled(false, false);
    expect(calls).toEqual(['resume', 'suspend']);
    s.unlock();
    s.setPaused(true);
    s.setPaused(false);
    expect(calls.filter((c) => c === 'resume')).toHaveLength(1);
    s.setEnabled(true, false);
    expect(calls.at(-1)).toBe('resume');
    s.dispose();
  });

  it('jumps and flies smoothly: no sudden pops in height or squash', () => {
    let prev = hop(0);
    for (let k = 0.01; k <= HOP_TIME * 2; k += 0.01) {
      const h = hop(k);
      expect(Math.abs(h.z - prev.z)).toBeLessThan(0.1);
      expect(Math.abs(h.squash - prev.squash)).toBeLessThan(0.15);
      prev = h;
    }
    expect(flightHeight(0, 3)).toBe(0);
    expect(flightHeight(1.5, 3)).toBe(1);
    expect(flightHeight(3, 3)).toBe(0);
  });

  it('restores the exact world when reopened', () => {
    const s = started((x) => {
      let n = hatched(x);
      n = must(L.buildHabitat(n, 'lost', 'plotA', 'fire', Date.now()));
      return must(L.renameDragon(n, n.dragons[0].id, 'Blaze'));
    });
    const first = setup({ save: s });
    first.view.unmount();
    const after = first.mock.sdk.progress.load<LdiSave>()!;
    expect(after.dragons[0]).toMatchObject({ name: 'Blaze', home: { island: 'lost', site: 'plotA' } });
    expect(after.islands.lost.sites.plotA.habitat).toBe('fire');
  });
});
