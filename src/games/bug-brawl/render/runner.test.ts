import { Sound } from '../audio/Sound';
import { BattleRunner } from './BattleRunner';
import { Smooth } from './smooth';

const make = (cb: Partial<ConstructorParameters<typeof BattleRunner>[3]> = {}) => {
  const sound = new Sound();
  const mood = vi.spyOn(sound, 'setIntensity');
  const r = new BattleRunner(
    document.createElement('canvas'),
    { arena: 'garden', player: { species: 'dung-beetle', level: 12 }, waves: [[{ species: 'garden-ant', opponent: 'training-dummy', level: 12 }]], easy: false, seed: 7 },
    sound,
    { onHud: () => {}, onEnd: () => {}, ...cb },
    'Bug',
  );
  const run = (s: number) => {
    for (let i = 0; i < s * 60; i++) r.update(1 / 60);
  };
  run(2.1);
  return { r, run, mood };
};
const key = (k: string, o: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true, ...o });
  (document.activeElement ?? document.body).dispatchEvent(e);
  return e;
};

describe('battle runner', () => {
  let r: BattleRunner | null = null;
  beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
  afterEach(() => {
    r?.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('forgets presses made just before a pause', () => {
    const t = make();
    r = t.r;
    r.press('dodge');
    r.setAttack(true);
    r.setPaused(true);
    r.setPaused(false);
    t.run(0.05);
    expect(r.battle.player.action).toBeNull();
  });

  it('leaves browser shortcuts alone', () => {
    r = make().r;
    expect(key('r', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(key('d', { metaKey: true }).defaultPrevented).toBe(false);
    expect(key('r').defaultPrevented).toBe(true);
  });

  it('attacks with Space after the pause menu gave its button the focus back', () => {
    const t = make();
    r = t.r;
    const b = document.body.appendChild(document.createElement('button'));
    r.setPaused(true);
    b.focus();
    r.setPaused(false);
    key(' ');
    t.run(0.05);
    expect(r.battle.player.action?.kind).toBe('basic');
  });

  it('calms the music down again when the bug feels better', () => {
    const t = make();
    r = t.r;
    const p = r.battle.player;
    p.hp = p.maxHp * 0.2;
    t.run(0.1);
    expect(t.mood).toHaveBeenLastCalledWith(0.8);
    p.hp = p.maxHp * 0.4;
    t.run(0.1);
    expect(t.mood).toHaveBeenLastCalledWith(0.8);
    p.hp = p.maxHp;
    t.run(0.1);
    expect(t.mood).toHaveBeenLastCalledWith(0.2);
  });

  it('reports the result once as soon as the battle is decided, and ends after the pose', () => {
    const onDecided = vi.fn();
    const onEnd = vi.fn();
    const t = make({ onDecided, onEnd });
    r = t.r;
    const b = r.battle;
    b.dealHit(b.player, b.opponents[0], { power: 0, knock: 0, stun: 0, dirX: 1, dirY: 0, melee: true, fx: 'horn', flat: 1e6 });
    t.run(0.1);
    expect(onDecided).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
    t.run(4);
    expect(onDecided).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe('smooth movement', () => {
  it('draws part-way between steps and puts everything back', () => {
    const s = new Smooth();
    const o = { x: 1, y: 2, z: 0 };
    s.remember([o]);
    o.x = 1.2;
    let drawn = 0;
    s.draw([o], 0.5, () => (drawn = o.x));
    expect(drawn).toBeCloseTo(1.1);
    expect(o.x).toBe(1.2);
    expect(() =>
      s.draw([o], 0.5, () => {
        throw new Error('x');
      }),
    ).toThrow();
    expect(o.x).toBe(1.2);
  });

  it('never smears a jump across the arena, or something brand new', () => {
    const s = new Smooth();
    const o = { x: 1, y: 2, z: 0 };
    expect(s.at(o, 0.5).x).toBe(1);
    s.remember([o]);
    o.x = 9;
    expect(s.at(o, 0.5).x).toBe(9);
  });
});
