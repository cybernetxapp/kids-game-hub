import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { BugBrawl } from './BugBrawl';
import config from './game.config';
import { battlesInTier } from './data/campaign';
import { PLAYABLE } from './data/species';
import { xpToNext } from './engine/rules';
import { defaultSave, type BugSave } from './progress/save';
import type { BattleRunner } from './render/BattleRunner';
import type { DerbyRunner } from './render/DerbyRunner';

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
}

function setup(save?: Partial<BugSave>) {
  const mock = createMockSdk({ gameId: 'bug-brawl', player: { nickname: 'Robin' } });
  if (save) mock.sdk.progress.save({ ...defaultSave(), ...save });
  const view = render(<BugBrawl sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<BugSave>()! };
}

const runner = () => (window as unknown as { __bugBattle: BattleRunner }).__bugBattle;

describe('Bug Brawl', () => {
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

  it('shows the main menu with the logo, the player, tokens and every section', () => {
    const { mock } = setup();
    expect(screen.getByRole('heading', { name: /Bug Brawl/ })).toBeInTheDocument();
    expect(screen.getByText('Robin')).toBeInTheDocument();
    expect(screen.getByLabelText('0 Battle Tokens')).toBeInTheDocument();
    for (const name of [/^Play/, /^My Bugs/, /Training/, /Dress Up/, /Shop/, /Bug Book/, /Awards/, /Settings/]) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.getByText(`1/${PLAYABLE.length}`)).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('opens the championship and starts a battle with big touch controls', () => {
    const { saved, mock } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    expect(screen.getByRole('heading', { name: 'Championship' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Spotty Surprise \(locked\)/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Fight!/ }));
    // first battle: how to play
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Let's brawl/ }));
    expect(saved().tutorialDone).toBe(true);
    expect(screen.getByRole('button', { name: /Attack/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Brace|Dodge/ })).toBeInTheDocument();
    expect(screen.getByRole('application', { name: /Move your bug/ })).toBeInTheDocument();
    // level 1: no specials yet
    expect(screen.queryByRole('button', { name: /Mud Ball/ })).toBeNull();
    expect(mock.errors).toEqual([]);
  });

  it('shows one tier at a time on the fight screen, and can go back to an old one', () => {
    const cleared = Object.fromEntries(battlesInTier(1).map((b) => [b.id, 2]));
    const { mock } = setup({ tutorialDone: true, cleared });
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    expect(screen.getByRole('heading', { name: /Garden Fighter/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Backyard Rookie/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Next tier (locked)' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Tier before' }));
    expect(screen.getByRole('heading', { name: /Backyard Rookie/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Fight again/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next tier' }));
    expect(screen.getByRole('button', { name: /^Fight!/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('pauses the battle with the hub and can leave without losing anything', () => {
    const { mock, saved } = setup({ tutorialDone: true, tokens: 50, lifetimeTokens: 50 });
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Fight!/ }));
    act(() => mock.pause());
    act(() => mock.resume());
    fireEvent.click(screen.getByRole('button', { name: 'Leave battle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('heading', { name: 'Championship' })).toBeInTheDocument();
    expect(saved().tokens).toBe(50);
    expect(mock.errors).toEqual([]);
  });

  it('wins a battle and shows the rewards, saving straight away', () => {
    const { saved, mock } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Fight!/ }));
    const r = runner();
    act(() => {
      for (let i = 0; i < 130; i++) r.update(1 / 60);
      const b = r.battle;
      const foe = b.opponents[0];
      b.dealHit(b.player, foe, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: foe.hp + 1 });
      for (let i = 0; i < 60 * 4; i++) r.update(1 / 60);
    });
    expect(screen.getByRole('heading', { name: 'Victory!' })).toBeInTheDocument();
    const s = saved();
    expect(s.stats.wins).toBe(1);
    expect(s.cleared['t1-1']).toBeGreaterThanOrEqual(1);
    expect(s.tokens).toBeGreaterThan(0);
    // level up celebration first, then the results
    const dialog = screen.getByRole('dialog', { name: 'Level up' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Awesome!' }));
    expect(screen.getByRole('button', { name: /Next battle/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('opens the ways to play, and locks Bug Buddies until there is a second bug', () => {
    const { mock } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /Ways to Play/ }));
    expect(screen.getByRole('button', { name: /Bug Buddies/ })).toBeDisabled();
    for (const name of [/Two Players/, /Dung Ball Derby/, /Beanstalk Climb/]) expect(screen.getByRole('button', { name })).toBeEnabled();
    expect(mock.errors).toEqual([]);
  });

  it('gives two players their own controls, and nobody loses', () => {
    const { saved, mock } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /Ways to Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /Two Players/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Fight!/ }));
    expect(screen.getByRole('button', { name: /Player 1: Attack/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Player 2: Attack/ })).toBeInTheDocument();
    act(() => {
      const r = runner();
      for (let i = 0; i < 200; i++) r.update(1 / 60);
      r.battle.dealHit(r.battle.rival, r.battle.player, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
      for (let i = 0; i < 60 * 5; i++) r.update(1 / 60);
    });
    expect(screen.getByRole('heading', { name: 'Player 2 wins!' })).toBeInTheDocument();
    expect(saved().stats).toMatchObject({ versus: 1, losses: 0 });
    expect(mock.errors).toEqual([]);
  });

  it('runs a Dung Ball Derby to the score table', () => {
    const { saved, mock } = setup({ tutorialDone: true });
    fireEvent.click(screen.getByRole('button', { name: /Ways to Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /Dung Ball Derby/ }));
    fireEvent.click(screen.getByRole('button', { name: /Start rolling/ }));
    act(() => {
      const r = (window as unknown as { __bugDerby: DerbyRunner }).__bugDerby;
      for (let i = 0; i < 60 * 60; i++) r.update(1 / 60);
    });
    expect(saved().stats.derbies).toBe(1);
    expect(screen.getByRole('button', { name: /Race again/ })).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('buys a cosmetic in the shop after a confirmation, and wears it', () => {
    const { saved } = setup({ tokens: 100, lifetimeTokens: 100 });
    fireEvent.click(screen.getByRole('button', { name: /Shop/ }));
    expect(screen.getByRole('heading', { name: 'Battle Shop' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Hats/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Party Hat, 40 tokens/ }));
    fireEvent.click(screen.getByRole('button', { name: /Buy Party Hat for 40 Battle Tokens/ }));
    const dialog = screen.getByRole('dialog', { name: 'Buy this?' });
    expect(within(dialog).getByText(/you'll have/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Buy/ }));
    const s = saved();
    expect(s.tokens).toBe(60);
    expect(s.owned).toContain('head-party');
    expect(s.insects['dung-beetle'].look.head).toBe('head-party');
  });

  it('cannot buy what it cannot afford', () => {
    const { saved } = setup({ tokens: 10, lifetimeTokens: 10 });
    fireEvent.click(screen.getByRole('button', { name: /Shop/ }));
    fireEvent.click(screen.getByRole('tab', { name: /Hats/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Party Hat, 40 tokens/ }));
    fireEvent.click(screen.getByRole('button', { name: /Buy Party Hat/ }));
    expect(screen.queryByRole('dialog', { name: 'Buy this?' })).toBeNull();
    expect(saved()?.tokens ?? 10).toBe(10);
    expect(screen.getByText(/You need 30 more tokens/)).toBeInTheDocument();
  });

  it('shows the collection with locked bugs and how to get them, and bug details', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /^My Bugs/ }));
    expect(screen.getAllByRole('button', { name: /Locked bug/ }).length).toBe(PLAYABLE.length - 1);
    expect(screen.getByRole('button', { name: /Locked bug\. Win 5 battles/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dung Beetle, level 1\. See details/ }));
    expect(screen.getByRole('heading', { name: 'Dung Beetle' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Moves' }));
    expect(screen.getByText(/Unlocks at level 3/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Skills/ }));
    expect(screen.getAllByRole('button', { name: /Thick Shell|Spiky Shell/ })[0]).toBeDisabled();
  });

  it('goes back to the fight after changing bug', () => {
    setup();
    const title = (name: string) => expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /Change bug/ }));
    title('My Bugs');
    fireEvent.click(screen.getByRole('button', { name: /^Back/ }));
    title('Championship');
    fireEvent.click(screen.getByRole('button', { name: /^Back/ }));
    // opened from the menu, My Bugs goes back to the menu
    fireEvent.click(screen.getByRole('button', { name: /^My Bugs/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Back/ }));
    title('Bug Brawl: Backyard Champions');
  });

  it('has a Bug Book with silhouettes and real facts', () => {
    setup({ seen: ['ladybird'] });
    fireEvent.click(screen.getByRole('button', { name: /Bug Book/ }));
    fireEvent.click(screen.getByRole('tab', { name: /Opponents/ }));
    expect(screen.getAllByRole('button', { name: 'Undiscovered bug' }).length).toBeGreaterThan(10);
    fireEvent.click(screen.getByRole('button', { name: 'Seven-spot Ladybird' }));
    const entry = screen.getByRole('dialog', { name: 'Seven-spot Ladybird' });
    expect(within(entry).getByText(/Real bug facts/)).toBeInTheDocument();
    expect(within(entry).getByText(/aphids/)).toBeInTheDocument();
  });

  it('turns on Easy Mode and respects the grown-up sound settings', () => {
    const { saved } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Settings/ }));
    fireEvent.click(screen.getByRole('switch', { name: 'Easy Mode' }));
    expect(saved().easy).toBe(true);
    // the mock hub has sound and music turned off
    expect(screen.getByRole('switch', { name: 'Music' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Sound effects' })).toBeDisabled();
  });

  const winNow = (seconds: number) =>
    act(() => {
      const r = runner();
      for (let i = 0; i < 600 && r.battle.phase !== 'fight'; i++) r.update(1 / 60);
      for (const f of r.battle.opponents) if (f.alive) r.battle.dealHit(r.battle.player, f, { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
      for (let i = 0; i < seconds * 60; i++) r.update(1 / 60);
    });
  const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));
  const leave = () => {
    press('Leave battle');
    press('Leave');
  };

  it('leaving during the victory pose goes to the rewards, paid once', () => {
    const { saved } = setup({ tutorialDone: true });
    press(/^Play/);
    press(/^Fight!/);
    winNow(0.5);
    const tokens = saved().tokens;
    expect(tokens).toBeGreaterThan(0);
    leave();
    expect(screen.getByRole('heading', { name: 'Victory!' })).toBeInTheDocument();
    expect(saved().tokens).toBe(tokens);
    expect(saved().stats.wins).toBe(1);
  });

  it('a climb can be stopped and kept, but not farmed from the first leaf', () => {
    const { saved } = setup({ tutorialDone: true });
    press(/Ways to Play/);
    press(/Beanstalk Climb/);
    leave();
    expect(screen.getByRole('heading', { name: 'Ways to Play' })).toBeInTheDocument();
    expect(saved().stats.climbs).toBe(0);
    press(/Beanstalk Climb/);
    winNow(2);
    leave();
    expect(screen.getByRole('heading', { name: 'Leaf 2!' })).toBeInTheDocument();
    expect(screen.getByText('You climbed past 1 leaf.')).toBeInTheDocument();
    expect(saved().climbBest).toBe(2);
  });

  it('goes straight from a level-up to choosing the new skill, and back to the results', () => {
    const bug = defaultSave().insects['dung-beetle'];
    setup({ tutorialDone: true, insects: { 'dung-beetle': { ...bug, level: 7, xp: xpToNext(7) - 1 } } });
    press(/^Play/);
    press(/^Fight!/);
    winNow(4);
    press('Choose a skill');
    expect(screen.getByRole('tab', { name: /Skills/ })).toHaveAttribute('aria-selected', 'true');
    press('Back');
    expect(screen.queryByRole('dialog', { name: /level/i })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Victory!' })).toBeInTheDocument();
  });

  it('goes back to the bug after dressing it up or reading its facts', () => {
    setup();
    press(/^My Bugs/);
    press(/See details/);
    const tabs = screen.getAllByRole('tab').length;
    for (const name of [/Dress up/i, /Facts/i]) {
      press(name);
      press('Back');
      expect(screen.getAllByRole('tab')).toHaveLength(tabs);
      expect(screen.getByRole('tab', { name: /Skills/ })).toBeInTheDocument();
    }
    press('Back');
    expect(screen.getByRole('heading', { name: 'My Bugs' })).toBeInTheDocument();
    press('Back');
    expect(screen.getByRole('button', { name: /^Play/ })).toBeInTheDocument();
  });

  it("keeps the first battle's hint up until How to play has been read", () => {
    vi.useFakeTimers();
    try {
      setup();
      press(/^Play/);
      press(/^Fight!/);
      const hint = () => document.querySelector('.bb-hint');
      act(() => void vi.advanceTimersByTime(20_000));
      expect(hint()).not.toBeNull();
      press(/Let's brawl/);
      act(() => void vi.advanceTimersByTime(5000));
      expect(hint()).not.toBeNull();
      act(() => void vi.advanceTimersByTime(1500));
      expect(hint()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('says so when the device is full, and saves again when it can', () => {
    const mock = createMockSdk({ gameId: 'bug-brawl' });
    mock.sdk.progress.save({ ...defaultSave(), tutorialDone: true });
    const saved = () => mock.sdk.progress.load<BugSave>()!;
    let full = true;
    const progress = { ...mock.sdk.progress, save: (data: unknown) => !full && mock.sdk.progress.save(data) };
    const view = render(<BugBrawl sdk={{ ...mock.sdk, progress }} />);
    press(/Settings/);
    fireEvent.click(screen.getByRole('switch', { name: 'Easy Mode' }));
    expect(screen.getByRole('status')).toHaveTextContent('This device is full!');
    expect(saved().easy).toBe(false);
    full = false;
    view.unmount();
    expect(saved().easy).toBe(true);
  });
});
