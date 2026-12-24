import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMockSdk } from '@game-sdk';
import { Sound } from './audio/Sound';
import { CLASSIC_MAP } from './engine/board';
import { createMatch, repairMatch, type MatchState } from './engine/match';
import { generateMap } from './engine/mapgen';
import { seeded } from './engine/rng';
import { defaultSave, equip, finishMatch, freshCounts, normalizeSave, startMatch, type LastSetup, type ToySave } from './progress/save';
import { ToyboxTrouble } from './ToyboxTrouble';
import { Clock } from './ui/clock';
import { brisk, TIMING } from './ui/GameScreen';
import { chooseCharacter } from './ui/Setup';

/** Regression tests for everything fixed in the 1.1 review. */
function match(pos: number[] = [1, 1], edit?: (m: MatchState) => void): MatchState {
  const chars = ['teddy', 'bolt', 'dino', 'bubbles'];
  const m = createMatch({
    mode: 'ai',
    difficulty: 'easy',
    players: pos.map((_, i) => ({ name: i ? `Toy ${i}` : 'Robin', character: chars[i], kind: i ? ('ai' as const) : ('human' as const), home: !i })),
    rand: seeded(4),
  });
  m.order = pos.map((_, i) => i);
  pos.forEach((p, i) => (m.players[i].pos = p));
  edit?.(m);
  return m;
}

function setup(save: Partial<ToySave> = {}, motion: 'off' | 'lively' = 'off') {
  const mock = createMockSdk({ gameId: 'toybox-trouble', player: { nickname: 'Robin' } });
  const base = defaultSave();
  mock.sdk.progress.save({ ...base, settings: { ...base.settings, motion }, ...save });
  render(<ToyboxTrouble sdk={mock.sdk} />);
  return () => mock.sdk.progress.load<ToySave>()!;
}
const tick = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));
const nextRoll = (v: number) =>
  vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((a: Uint32Array) => {
    a[0] = Math.floor(((v - 0.5) / 6) * 4294967296);
    return a;
  }) as typeof crypto.getRandomValues);
const setupOf = (characters: string[]): LastSetup => ({ mode: 'ai', difficulty: 'easy', board: 'classic', count: 2, characters, names: [] });

describe('damaged saved matches', () => {
  const load = (edit: (m: Record<string, any>) => void) => {
    const raw = JSON.parse(JSON.stringify({ ...defaultSave(), match: match([20, 5]) }));
    edit(raw.match);
    return normalizeSave(raw);
  };

  it('missing counts never turn the child’s totals into NaN', () => {
    const s = load((m) => {
      m.players[0].stats = {};
      m.players[0].stars = null;
      delete m.turnCount;
    });
    const { save } = finishMatch(s, { ...s.match!, winner: 0 });
    expect(save.stats.rolls).toBe(0);
    expect(Object.values(save.stats).filter((v) => typeof v === 'number').every(Number.isFinite)).toBe(true);
    expect(save.stars).toBeGreaterThanOrEqual(12);
  });

  it('gives the match back to the child when nobody is marked as home', () => {
    const s = load((m) => m.players.forEach((p: any) => (p.home = false)));
    expect(s.match!.players.map((p) => p.home)).toEqual([true, false]);
    expect(finishMatch(s, { ...s.match!, winner: 0 }).reward).not.toBeNull();
  });

  it('a missing difficulty becomes Normal, and the match opens', () => {
    const s = load((m) => delete m.difficulty);
    expect(s.match!.difficulty).toBe('normal');
    setup({ match: s.match });
    press('Continue match');
    expect(screen.getByRole('region', { name: 'Toybox Trouble match' })).toBeInTheDocument();
    cleanup();
  });

  it('leaves a healthy match exactly as it was, map included', () => {
    const m = { ...match([20, 5]), map: generateMap(seeded(7)) };
    expect(repairMatch(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });

  it('refuses a match with no human in it', () => {
    expect(repairMatch(match([1, 1], (m) => (m.players[0].kind = 'ai')))).toBeNull();
  });
});

describe('the child’s toy', () => {
  it('a toy chosen with Use is the one in the next match', () => {
    const s = { ...defaultSave(), characters: ['teddy', 'bolt', 'dino', 'bubbles'], lastSetup: setupOf(['teddy', 'bubbles', 'dino', 'bolt']) };
    const next = equip(s, 'bubbles', 'character');
    expect(next.equipped.character).toBe('bubbles');
    expect(next.lastSetup!.characters).toEqual(['bubbles', 'teddy', 'dino', 'bolt']);
  });

  it('starting a match with another toy makes it the toy on the menu', () => {
    const m = match([1, 1], (x) => (x.players[0].character = 'dino'));
    expect(startMatch(defaultSave(), m).equipped.character).toBe('dino');
  });

  it('swapping toys never hands the child one they have not unlocked', () => {
    const own = ['teddy', 'bolt', 'dino'];
    for (const chars of [
      ['teddy', 'zoom', 'bolt', 'dino'],
      ['teddy', 'zoom', 'rocky', 'chug'],
    ])
      for (let slot = 1; slot < 4; slot++) {
        const next = chooseCharacter(chars, slot, 'teddy', own);
        expect(next[slot]).toBe('teddy');
        expect(own).toContain(next[0]);
        expect(new Set(next).size).toBe(4);
      }
    expect(chooseCharacter(['teddy', 'bolt', 'zoom', 'dino'], 0, 'bolt', own)).toEqual(['bolt', 'teddy', 'zoom', 'dino']);
  });
});

describe('Toybox Trouble 1.1 on screen', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('a new hat is announced on the shop, not the collection, and clears once seen', async () => {
    const save = { fresh: ['hat-crown', 'duck'], owned: ['dice-classic', 'fx-confetti', 'hat-crown'] };
    expect(freshCounts({ ...defaultSave(), ...save })).toEqual({ shop: 1, collection: 1 });
    const saved = setup(save);
    expect(screen.getByRole('button', { name: 'My Collection, 1 new' })).toBeInTheDocument();
    press('Toy Shop, 1 new');
    fireEvent.click(screen.getByRole('tab', { name: /Hats/ }));
    await tick(3000);
    expect(saved().fresh).toEqual(['duck']);
  });

  it('shows an award earned by buying something', () => {
    const saved = setup({ stars: 50, characters: ['teddy', 'bolt', 'dino', 'bubbles', 'rocky'] });
    press(/Toy Shop/);
    press(/^Buy Chug/);
    press('Yes, buy it!');
    expect(within(screen.getByRole('dialog', { name: 'Chug is yours!' })).getByText(/Champion Collector/)).toBeInTheDocument();
    expect(saved().owned).toContain('dice-rainbow');
  });

  it('the collection lets the child play as a toy they own', () => {
    const saved = setup();
    press(/My Collection/);
    press('Dino');
    press('Play as Dino');
    expect(saved().equipped.character).toBe('dino');
  });

  it('a key appears in the standings only when the surprise is revealed', async () => {
    const robot = Number(Object.entries(CLASSIC_MAP.events).find(([, k]) => k === 'windup')![0]);
    nextRoll(2);
    setup({ match: match([robot - 2, 1]) }, 'lively');
    press('Continue match');
    fireEvent.click(screen.getByRole('button', { name: /^Roll! \(/ }));
    await tick(500);
    expect(screen.queryByLabelText('Has a Wind-Up Key')).toBeNull();
    for (let i = 0; i < 40 && !screen.queryByRole('alertdialog'); i++) await tick(100);
    expect(screen.getByLabelText('Has a Wind-Up Key')).toBeInTheDocument();
  });

  it('opening the menu during the winning celebration leads to the results, not to "match saved"', async () => {
    nextRoll(1);
    const saved = setup({ match: match([99, 50]) }, 'lively');
    press('Continue match');
    expect(screen.getByText('Robin: roll a 1 to win!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Roll! \(/ }));
    for (let i = 0; i < 40 && !document.querySelector('.tt-win-flash'); i++) await tick(100);
    press('Match menu');
    expect(screen.queryByRole('button', { name: /Restart match|Back to game menu/ })).toBeNull();
    press('See the results');
    expect(screen.getByRole('heading', { name: 'You win!' })).toBeInTheDocument();
    expect(saved().stats.wins).toBe(1);
  });

  it('How to play goes back to the pause menu it was opened from; Escape closes a dialog', () => {
    setup({ match: match() });
    press('Continue match');
    press('Match menu');
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Paused' })).getByRole('button', { name: 'How to play' }));
    press('Got it!');
    const paused = screen.getByRole('dialog', { name: 'Paused' });
    fireEvent.keyDown(paused, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the first tap after dragging the board still works', () => {
    setup({ match: match() });
    press('Continue match');
    const cam = document.querySelector('.tt-cam')!;
    const at = (x: number) => ({ pointerId: 1, button: 0, clientX: x, clientY: 100 });
    fireEvent.pointerDown(cam, at(100));
    fireEvent.pointerMove(cam, at(180));
    expect(cam.className).toContain('tt-cam--drag');
    fireEvent.pointerUp(cam, at(180)); // a touch drag sends no click
    const star = document.querySelector('.tt-sq--finish')!;
    fireEvent.pointerDown(star, at(50));
    fireEvent.pointerUp(star, at(50));
    fireEvent.click(star);
    expect(document.querySelector('.tt-toast--info')).not.toBeNull();
  });

  it('changing the phone’s clock during a pause does not freeze the match', async () => {
    const clock = new Clock();
    const done = vi.fn();
    clock.after(1000, done);
    await vi.advanceTimersByTimeAsync(400);
    vi.setSystemTime(Date.now() - 86_400_000);
    clock.pause();
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).not.toHaveBeenCalled();
    clock.resume();
    await vi.advanceTimersByTimeAsync(650);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('computer turns are quicker than the child’s, but surprises stay readable', () => {
    const fast = brisk(TIMING.lively);
    expect(fast.step).toBeLessThan(TIMING.lively.step);
    expect(fast.event).toBeGreaterThanOrEqual(1500);
  });
});

describe('sound', () => {
  let ctx: any;
  const notes: number[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    notes.length = 0;
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => {
      const n: any = { gain: param(), frequency: param(), threshold: param(), ratio: param(), Q: param(), connect: (x: any) => x, start: (t?: number) => t !== undefined && notes.push(t), stop() {} };
      return n;
    };
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running';
        currentTime = 0;
        sampleRate = 100;
        destination = node();
        resume = vi.fn(async () => {});
        suspend = vi.fn(async () => {});
        close = vi.fn(async () => {});
        createGain = node;
        createOscillator = node;
        createBiquadFilter = node;
        createBufferSource = node;
        createDynamicsCompressor = node;
        createBuffer = () => ({ getChannelData: () => new Float32Array(100) });
        constructor() {
          ctx = this;
        }
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('comes back after a phone call (iPhone "interrupted")', () => {
    const s = new Sound();
    s.unlock();
    ctx.state = 'interrupted';
    s.unlock();
    expect(ctx.resume).toHaveBeenCalled();
    s.close();
  });

  it('does not play missed music all at once after a hiccup', () => {
    const s = new Sound();
    s.setHub(true, true);
    s.unlock();
    vi.advanceTimersByTime(100);
    notes.length = 0;
    ctx.currentTime = 30;
    vi.advanceTimersByTime(100);
    expect(notes.length).toBeLessThan(10);
    expect(notes.every((t) => t >= 30)).toBe(true);
    s.close();
  });

  it('works again after being closed and reopened', () => {
    const s = new Sound();
    s.close();
    ctx = null;
    s.open();
    s.unlock();
    expect(ctx).not.toBeNull();
    s.close();
  });
});
