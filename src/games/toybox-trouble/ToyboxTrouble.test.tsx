import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { ToyboxTrouble } from './ToyboxTrouble';
import config from './game.config';
import { createMatch, type MatchState } from './engine/match';
import { seeded } from './engine/rng';
import { defaultSave, type ToySave } from './progress/save';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];

type Mock = ReturnType<typeof createMockSdk>;

function setup(save?: Partial<ToySave>, mock: Mock = createMockSdk({ gameId: 'toybox-trouble', player: { nickname: 'Robin' } })) {
  // Animations off so tests run quickly (the hub mock also asks for calm motion).
  const base = defaultSave();
  mock.sdk.progress.save({ ...base, settings: { ...base.settings, motion: 'off' }, ...save });
  const view = render(<ToyboxTrouble sdk={mock.sdk} />);
  return { mock, view, saved: () => mock.sdk.progress.load<ToySave>()! };
}

async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function makeMatch(opts: { mode?: 'ai' | 'local'; pos?: number[]; difficulty?: 'easy' | 'normal' | 'hard'; n?: number } = {}): MatchState {
  const mode = opts.mode ?? 'ai';
  const n = opts.n ?? 2;
  const chars = ['teddy', 'bolt', 'dino', 'bubbles'];
  const m = createMatch({
    mode,
    difficulty: opts.difficulty ?? 'normal',
    players: Array.from({ length: n }, (_, i) => ({ name: i === 0 ? 'Robin' : `Toy ${i}`, character: chars[i], kind: i === 0 || mode === 'local' ? ('human' as const) : ('ai' as const), home: i === 0 })),
    rand: seeded(4),
  });
  m.order = m.players.map((_, i) => i);
  (opts.pos ?? []).forEach((p, i) => (m.players[i].pos = p));
  return m;
}

/** Makes every die roll (and event) use this random value: 0 rolls a 1. */
function fixRandom(v: number) {
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((arr: Uint32Array) => {
    if (arr instanceof Uint32Array) arr[0] = Math.floor(v * 4294967296);
    return arr;
  }) as typeof crypto.getRandomValues);
}

const rollButton = () => screen.queryByRole('button', { name: /^Roll! \(/ });

/** Presses Roll whenever it's a human's turn until the results screen shows. */
async function playToEnd(max = 600) {
  for (let i = 0; i < max; i++) {
    if (screen.queryByRole('region', { name: 'Match results' })) return;
    const b = rollButton();
    if (b && !(b as HTMLButtonElement).disabled) fireEvent.click(b);
    await tick(1500);
  }
  throw new Error('match did not finish');
}

describe('Toybox Trouble', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('has a valid definition that matches its folder, in Fun & Games', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.id).toBe('toybox-trouble');
    expect(config.status).toBe('available');
    expect(config.section).toBe('fun');
    expect(config.orientation).toBe('any');
  });

  it('shows the menu with the player, their stars and every section', () => {
    const { mock } = setup({ stars: 12 });
    expect(screen.getByRole('heading', { name: 'Toybox Trouble' })).toBeInTheDocument();
    expect(screen.getByText(/Hi Robin!/)).toBeInTheDocument();
    expect(screen.getByLabelText('Robin has 12 stars')).toBeInTheDocument();
    for (const name of [/^Play!/, /Toy Shop/, /Collection/, /Awards/, /How to play/, /Settings/]) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.getByText('3/12 characters · 0/18 toys')).toBeInTheDocument();
    expect(mock.errors).toEqual([]);
  });

  it('explains every square in How to play', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'How to play' }));
    const guide = screen.getByRole('dialog', { name: 'How to play' });
    for (const name of ['Jack-in-the-Box', 'Treasure Chest', 'Rocket Boost', 'Wind-Up Robot', 'Toybox Tumble', 'Bouncy Castle', 'Mystery Gift', 'Toy Train', 'Slippery Blocks', 'Golden Ticket', 'Bubble Shield']) {
      expect(within(guide).getByText(name, { exact: false })).toBeInTheDocument();
    }
    expect(within(guide).getByText(/doesn.t give an extra turn/)).toBeInTheDocument();
  });

  it('plays a whole match against the computer and pays out once at the end', async () => {
    const { saved, mock } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play!/ }));
    expect(screen.getByRole('region', { name: 'New match' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Easy/ }));
    fireEvent.click(screen.getByRole('button', { name: /Let.s play/ }));
    expect(screen.getByRole('dialog', { name: 'Turn order' })).toBeInTheDocument();
    expect(saved().match).not.toBeNull();
    expect(saved().lastSetup).toMatchObject({ mode: 'ai', difficulty: 'easy', count: 2 });
    await tick(1500);
    expect(screen.getByRole('region', { name: 'Toybox Trouble match' })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /^Player \d/ })).toHaveLength(2);

    await playToEnd();
    const s = saved();
    expect(s.match).toBeNull();
    expect(s.stats.matches).toBe(1);
    expect(s.stars).toBeGreaterThanOrEqual(2);
    expect(s.achievements).toContain('first-game');
    expect(screen.getByRole('button', { name: /Play again/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View collection/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Toybox Trouble menu/ })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();

    // The results stay up: nothing sends the child back to the menu on its own.
    await tick(20000);
    expect(screen.getByRole('region', { name: 'Match results' })).toBeInTheDocument();
    expect(saved().stats.matches).toBe(1);
    expect(mock.errors).toEqual([]);
  });

  it('wins with an exact roll: 10 + 2 stars and awards, shown on the results screen', async () => {
    fixRandom(0); // every roll is a 1
    const { saved } = setup({ match: makeMatch({ pos: [99, 50] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(rollButton()!);
    await tick(4000);
    expect(screen.getByRole('heading', { name: 'You win!' })).toBeInTheDocument();
    const s = saved();
    // 2 for playing + 10 for winning + First Game (5) + First Victory (5)
    expect(s.stars).toBe(22);
    expect(s.achievements).toEqual(expect.arrayContaining(['first-game', 'first-victory']));
    expect(screen.getByLabelText('You earned 22 stars')).toBeInTheDocument();
    expect(screen.getByText('New award: First Victory!')).toBeInTheDocument();
  });

  it('does not move when the roll would go past 100', async () => {
    fixRandom(0.99); // every roll is a 6
    const { saved } = setup({ match: makeMatch({ mode: 'local', pos: [97, 10] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(rollButton()!);
    expect(saved().match!.players[0].pos).toBe(97);
    await tick(400);
    expect(screen.getByText(/You need exactly 3/)).toBeInTheDocument();
  });

  it('ignores a second tap on Roll while the first turn is still moving', () => {
    const { saved } = setup({ match: makeMatch({ mode: 'local', pos: [2, 2] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    const b = rollButton()!;
    fireEvent.click(b);
    fireEvent.click(b);
    fireEvent.click(screen.getByRole('button', { name: /Roll the dice|Dice showing/ }));
    const m = saved().match!;
    expect(m.turnCount).toBe(1);
    expect(m.players[0].stats.rolls).toBe(1);
    expect(m.players[1].stats.rolls).toBe(0);
  });

  it('when a computer goes first it waits for the turn-order reveal, then its move plays out', async () => {
    const { saved } = setup({ settings: { ...defaultSave().settings, motion: 'calm' } });
    fixRandom(0); // the shuffle puts the computer first; every roll is a 1
    fireEvent.click(screen.getByRole('button', { name: /^Play!/ }));
    fireEvent.click(screen.getByRole('button', { name: /Let.s play/ }));
    const m = saved().match!;
    expect(m.players[m.order[0]].kind).toBe('ai');
    expect(screen.getByRole('dialog', { name: 'Turn order' })).toBeInTheDocument();
    await tick(1000); // longer than any computer's thinking time
    expect(saved().match!.turnCount).toBe(0);
    for (let i = 0; i < 40 && !screen.queryByRole('region', { name: 'Toybox Trouble match' }); i++) await tick(250);
    expect(screen.getByRole('region', { name: 'Toybox Trouble match' })).toBeInTheDocument();
    // The computer moves, the screen finishes showing it, and it is Robin's turn.
    for (let i = 0; i < 60 && !rollButton(); i++) await tick(250);
    expect(saved().match!.turnCount).toBe(1);
    expect(rollButton()).toHaveAccessibleName('Roll! (Robin)');
    expect(rollButton()).toBeEnabled();
  });

  it('pass-and-play: four players take turns in order on one device', async () => {
    const { saved } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play!/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Pass & Play/ }));
    fireEvent.click(screen.getByRole('radio', { name: '4' }));
    expect(screen.getAllByRole('button', { name: /^Player \d, .*Change character/ })).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: /Let.s play/ }));
    await tick(1500);
    const m = saved().match!;
    expect(m.mode).toBe('local');
    expect(m.players.every((p) => p.kind === 'human')).toBe(true);
    expect(within(screen.getByRole('list', { name: 'Standings' })).getAllByRole('listitem')).toHaveLength(4);
    const rollers: string[] = [];
    for (let i = 0; i < 8; i++) {
      const b = rollButton()!;
      rollers.push(b.getAttribute('aria-label')!);
      fireEvent.click(b);
      await tick(6000);
      if (!rollButton()) break;
    }
    const expected = m.order.map((p) => `Roll! (${m.players[p].name})`);
    rollers.slice(0, 4).forEach((r, i) => expect(r).toBe(expected[i]));
  });

  it('never lets two players pick the same toy, and keeps locked toys for later', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /^Play!/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Player 2,/ }));
    const picker = screen.getByRole('dialog');
    fireEvent.click(within(picker).getByRole('button', { name: /^Teddy \(swap with player 1\)/ }));
    const slots = screen.getAllByRole('button', { name: /^Player \d,/ }).map((b) => b.getAttribute('aria-label'));
    expect(slots[0]).toMatch(/Robin: Bolt/);
    expect(slots[1]).toMatch(/: Teddy/);
    fireEvent.click(screen.getByRole('button', { name: /^Player 1,/ }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Captain Zoom (locked)' })).toBeDisabled();
  });

  it('saves after every turn and resumes after a refresh, even mid-move', async () => {
    const mock = createMockSdk({ gameId: 'toybox-trouble', player: { nickname: 'Robin' } });
    const first = setup({ match: makeMatch({ mode: 'local', pos: [5, 5] }) }, mock);
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(rollButton()!);
    const after = first.saved().match!;
    expect(after.turnCount).toBe(1);
    // "Refresh" in the middle of the move animation.
    first.view.unmount();
    render(<ToyboxTrouble sdk={mock.sdk} />);
    expect(screen.getByRole('button', { name: 'Continue match' })).toHaveTextContent(`Robin on square ${after.players[0].pos}`);
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    expect(screen.getByRole('img', { name: new RegExp(`Player 1, Robin .* on square ${after.players[0].pos}`) })).toBeInTheDocument();
    expect(rollButton()).toHaveAccessibleName('Roll! (Toy 1)');
  });

  it('computer turns wait while the game is paused', async () => {
    const m = makeMatch({ pos: [5, 5] });
    m.order = [1, 0];
    const { mock, saved } = setup({ match: m });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    act(() => mock.pause());
    await tick(5000);
    expect(saved().match!.turnCount).toBe(0);
    act(() => mock.resume());
    await tick(3000);
    expect(saved().match!.turnCount).toBeGreaterThanOrEqual(1);
  });

  it('the board fills the screen with the panels floating over it, and can show the whole board', () => {
    setup({ match: makeMatch({ mode: 'local', pos: [40, 2] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    const match = screen.getByRole('region', { name: 'Toybox Trouble match' });
    expect(match.querySelector('.tt-cam .tt-board')).not.toBeNull();
    expect(match.querySelector('[data-hud="dock"] .tt-turn')).not.toBeNull();
    expect(screen.getByRole('list', { name: 'Standings' })).toHaveAttribute('data-hud', 'lead');
    const rig = match.querySelector<HTMLElement>('.tt-cam__rig')!;
    const close = parseFloat(rig.style.width);
    fireEvent.click(screen.getByRole('button', { name: 'See the whole board' }));
    expect(screen.getByRole('button', { name: 'Follow the toys' })).toHaveAttribute('aria-pressed', 'true');
    expect(parseFloat(rig.style.width)).toBeLessThan(close);
    fireEvent.click(screen.getByRole('button', { name: 'Follow the toys' }));
    expect(parseFloat(rig.style.width)).toBe(close);
  });

  it('restart and leave both ask first; leaving keeps the match', async () => {
    const { saved } = setup({ match: makeMatch({ mode: 'local', pos: [30, 40] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(screen.getByRole('button', { name: 'Match menu' }));
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to game menu/ }));
    expect(screen.getByRole('dialog', { name: 'Leave the match?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Yes, go to menu/ }));
    expect(saved().match!.players[0].pos).toBe(30);
    expect(screen.getByRole('button', { name: 'Continue match' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(screen.getByRole('button', { name: 'Match menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Restart match/ }));
    expect(screen.getByRole('dialog', { name: 'Start again?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Yes, start again/ }));
    const m = saved().match!;
    expect(m.players.every((p) => p.pos === 1)).toBe(true);
    expect(saved().stars).toBe(0);
    expect(saved().stats.matches).toBe(0);
  });

  it('starting a new match over a saved one asks first and pays nothing for the old one', () => {
    const { saved } = setup({ match: makeMatch({ pos: [80, 10] }) });
    fireEvent.click(screen.getByRole('button', { name: 'New match' }));
    expect(screen.getByRole('dialog', { name: 'Start a new match?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Yes, new match/ }));
    fireEvent.click(screen.getByRole('button', { name: /Let.s play/ }));
    expect(saved().match!.players[0].pos).toBe(1);
    expect(saved().stars).toBe(0);
  });

  it('Toy Shop: confirms, buys with stars and can then equip', () => {
    const { saved } = setup({ stars: 100 });
    fireEvent.click(screen.getByRole('button', { name: /Toy Shop/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Buy Bubbles for 30 stars' }));
    expect(screen.getByRole('dialog', { name: 'Buy Bubbles?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, buy it!' }));
    expect(saved().stars).toBe(70);
    expect(saved().characters).toContain('bubbles');
    expect(saved().purchases).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Yay!' }));
    expect(screen.queryByRole('button', { name: 'Buy Bubbles for 30 stars' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'Hats' }));
    fireEvent.click(screen.getByRole('button', { name: 'Buy Party Hat for 15 stars' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, buy it!' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yay!' }));
    const card = screen.getByText('Party Hat').closest('li')!;
    fireEvent.click(within(card).getByRole('button', { name: 'Use' }));
    expect(saved().equipped.hat).toBe('hat-party');
    expect(saved().stars).toBe(55);
  });

  it('Toy Shop: explains when there are not enough stars and award-only items', () => {
    const { saved } = setup({ stars: 5 });
    fireEvent.click(screen.getByRole('button', { name: /Toy Shop/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Buy Rocky for 40 stars' }));
    expect(screen.getByRole('dialog', { name: 'Not enough stars yet' })).toHaveTextContent('earn 35 more');
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(saved().stars).toBe(5);
    expect(screen.getByText('Award: Treasure Hunter')).toBeInTheDocument();
  });

  it('collection shows found and locked items with how to get them', () => {
    setup({ toys: ['red-racer'], fresh: ['red-racer'] });
    fireEvent.click(screen.getByRole('button', { name: /Collection/ }));
    expect(screen.getByRole('tab', { name: 'Characters 3/12' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pirate Duck (locked)' }));
    expect(screen.getByText(/Earn the Treasure Hunter award/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Toys 1/18' }));
    expect(screen.getByRole('button', { name: 'Red Racer' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bath Duck (not found yet)' }));
    expect(screen.getByText(/Treasure Chest or Mystery Gift/)).toBeInTheDocument();
  });

  it('awards show progress and stats', () => {
    setup({ achievements: ['first-game'], stats: { ...defaultSave().stats, matches: 1, wins: 2 } });
    fireEvent.click(screen.getByRole('button', { name: /Awards/ }));
    expect(screen.getByRole('listitem', { name: 'First Game: earned' })).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Toybox Champion: not earned yet' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Toybox Champion progress' })).toHaveAttribute('aria-valuenow', '2');
  });

  it('settings: volumes, mute and animations are saved per child', () => {
    const { saved } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Music volume' }), { target: { value: '30' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Sound effects volume' }), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: /Mute all sound/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Calm/ }));
    expect(saved().settings).toEqual({ music: 0.3, sfx: 0.5, muted: true, motion: 'calm' });
  });

  it('tells the child when a grown-up has switched sound off', () => {
    const mock = createMockSdk({ gameId: 'toybox-trouble', player: { nickname: 'Robin' }, settings: { soundEnabled: false, musicEnabled: false } });
    setup({}, mock);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByText(/Sound effects are switched off in the Grown-ups area/)).toBeInTheDocument();
  });

  it('a toy found in a chest is kept straight away, and the chest pays only once', async () => {
    fixRandom(0); // rolls of 1
    const { saved } = setup({ match: makeMatch({ mode: 'local', pos: [10, 3] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Continue match' }));
    fireEvent.click(rollButton()!); // Robin 10 -> 11: Treasure Chest
    expect(saved().toys).toHaveLength(1);
    expect(saved().match!.players[0].stars).toBe(3);
    for (let i = 0; i < 30 && !screen.queryByRole('alertdialog'); i++) await tick(100);
    expect(screen.getByRole('alertdialog', { name: 'Treasure Chest' })).toBeInTheDocument();
    expect(saved().stars).toBe(0); // bonus stars are paid when the match finishes
  });
});
