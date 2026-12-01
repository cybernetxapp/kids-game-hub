import { createMockSdk } from '@game-sdk';
import { FOODS } from '../data/foods';
import { ITEMS } from '../data/items';
import { DAY, HOUR, MINUTE, createFakeClock } from './clock';
import { PLANS, careVisit, runCare } from './scenarios';
import { buyItem, defaultSave, envFor, feedPet, finishGame, rememberPet, retirePet, sanitize, setRoom, setWear, settle, startPet, syncPet } from './save';
import type { TinySave } from './types';

const T0 = Date.UTC(2026, 11, 4, 8, 0);
const look = { palette: 0, pattern: 'none' as const, eyes: 'round' as const };

function withPet(species = 'pip', s: TinySave = { ...defaultSave(), introSeen: true }) {
  return startPet(s, { species, name: 'Bean', look, now: T0, seed: 42 });
}

describe('save data', () => {
  it('repairs missing or broken saves without throwing', () => {
    expect(sanitize(null)).toEqual(defaultSave());
    expect(sanitize('nonsense')).toEqual(defaultSave());
    const odd = sanitize({ coins: -5, mode: 'chaos', unlocked: ['pip', 'not-a-pet'], owned: ['nope'], pet: { species: 'pip', needs: { happy: 20 }, lastUpdatedAt: 'x' } });
    expect(odd.coins).toBe(0);
    expect(odd.mode).toBe('classic');
    expect(odd.unlocked).not.toContain('not-a-pet');
    expect(odd.owned).not.toContain('nope');
    expect(odd.pet?.needs.happy).toBe(20);
    expect(odd.pet?.needs.fullness).toBeGreaterThan(0);
    expect(Number.isFinite(odd.pet?.lastUpdatedAt)).toBe(true);
  });

  it('round-trips through JSON (what sdk.progress stores)', () => {
    const clock = createFakeClock(T0);
    const s = syncPet(withPet(), T0 + 5 * HOUR, envFor(withPet(), clock)).save;
    expect(sanitize(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('opening the game simulates the time away exactly once', () => {
    const clock = createFakeClock(T0);
    const s0 = withPet();
    const first = syncPet(s0, T0 + 14 * HOUR, envFor(s0, clock));
    expect(first.report).not.toBeNull();
    expect(first.save.pet!.lastUpdatedAt).toBe(T0 + 14 * HOUR);
    // reopening at the same moment: nothing new happens, nothing is paid twice
    const again = syncPet(first.save, T0 + 14 * HOUR, envFor(s0, clock));
    expect(again.report).toBeNull();
    expect(again.events).toHaveLength(0);
    expect(again.save).toEqual(first.save);
  });

  it('growing-up rewards are paid once, however often the game is reopened', () => {
    const clock = createFakeClock(T0);
    let s = withPet();
    const coins0 = s.coins;
    s = syncPet(s, T0 + 30 * HOUR, envFor(s, clock)).save;
    const afterGrow = s.coins;
    expect(afterGrow).toBeGreaterThan(coins0);
    for (let i = 1; i <= 5; i++) s = syncPet(s, T0 + 30 * HOUR + i * MINUTE, envFor(s, clock)).save;
    expect(s.coins).toBe(afterGrow);
    expect(settle(s).save.coins).toBe(afterGrow);
  });

  it('the away report sums up what happened in kind words', () => {
    const clock = createFakeClock(T0);
    const s0 = withPet();
    const r = syncPet(s0, T0 + 20 * HOUR, envFor(s0, clock)).report!;
    const text = r.lines.map((l) => l.text).join(' ');
    expect(text).toMatch(/hatched/);
    expect(text).toMatch(/mess/);
    expect(text).not.toMatch(/bad|fault|your fault|neglect/i);
  });

  it('a pet that passed away is reported gently and can be remembered', () => {
    const clock = createFakeClock(T0);
    const s0 = withPet();
    const r = syncPet(s0, T0 + 10 * DAY, envFor(s0, clock));
    expect(r.save.pet!.passed).not.toBeNull();
    expect(r.report!.passed).toBe(true);
    const lines = r.report!.lines.map((l) => l.text).join(' ');
    expect(lines).toMatch(/became very poorly/);
    expect(lines).not.toMatch(/medicine|lonely/);
    const after = rememberPet(r.save);
    expect(after.pet).toBeNull();
    expect(after.memorial[0]).toMatchObject({ name: 'Bean', ending: 'passed' });
    // remembering twice never duplicates the entry
    expect(rememberPet(after).memorial).toHaveLength(1);
  });

  it('a senior can retire happily to the memory album', () => {
    const clock = createFakeClock(T0);
    let s = withPet('clover');
    const env = envFor(s, clock);
    const pet = runCare(s.pet!, T0 + 11 * DAY, env, PLANS.perfect()).pet;
    s = settle({ ...s, pet }).save;
    expect(s.pet!.stage).toBe('senior');
    const r = retirePet(s, T0 + 11 * DAY);
    expect(r.pet).toBeNull();
    expect(r.memorial[0]).toMatchObject({ ending: 'retired', stage: 'senior' });
    expect(r.unlocked).toContain('marshmallow');
  });
});

describe('economy', () => {
  it('basic meals, a snack and medicine are always free', () => {
    expect(FOODS.filter((f) => f.kind === 'meal' && f.price === 0).length).toBeGreaterThanOrEqual(2);
    expect(FOODS.some((f) => f.kind === 'snack' && f.price === 0)).toBe(true);
    const clock = createFakeClock(T0);
    let s = withPet();
    s = syncPet(s, T0 + 6 * HOUR, envFor(s, clock)).save;
    s = { ...s, coins: 0, pet: { ...s.pet!, needs: { ...s.pet!.needs, fullness: 20 } } };
    const r = feedPet(s, 'yum-bowl');
    expect(r.changed).toBe(true);
    expect(r.spent ?? 0).toBe(0);
    expect(feedPet(s, 'pancakes').changed).toBe(false);
  });

  it('shop purchases check the price, are never repeated and never use real money', () => {
    const s = { ...withPet(), coins: 20 };
    const hat = ITEMS.find((i) => i.id === 'hat-party')!;
    const r = buyItem(s, hat.id);
    expect(r.ok).toBe(true);
    expect(r.save.coins).toBe(20 - hat.price);
    expect(buyItem(r.save, hat.id).ok).toBe(false);
    expect(buyItem({ ...s, coins: 1 }, 'bed-shell').ok).toBe(false);
    // milestone items can't be bought
    expect(buyItem({ ...s, coins: 999 }, 'hat-crown').ok).toBe(false);
  });

  it('cosmetics and room changes never touch needs, health or evolution', () => {
    let s = { ...withPet(), coins: 100 };
    s = buyItem(s, 'hat-party').save;
    const before = s.pet!;
    s = setWear(s, 'hat', 'hat-party');
    s = setRoom(buyItem({ ...s, coins: 100 }, 'wall-mint').save, 'wall', 'wall-mint');
    expect(s.pet!.wear.hat).toBe('hat-party');
    expect(s.pet!.needs).toEqual(before.needs);
    expect(s.pet!.care).toEqual(before.care);
    expect(s.room.wall).toBe('wall-mint');
    // can't wear things you don't own
    expect(setWear(s, 'hat', 'hat-top').pet!.wear.hat).toBe('hat-party');
  });

  it('mini-games give a few coins and count as play', () => {
    const clock = createFakeClock(T0);
    let s = withPet();
    s = syncPet(s, T0 + 3 * HOUR, envFor(s, clock)).save;
    s = { ...s, pet: { ...careVisit(s.pet!, T0 + 3 * HOUR, envFor(s, clock), { feed: true }), asleep: false, needs: { ...s.pet!.needs, energy: 80 } } };
    const r = finishGame(s, 'stars', 9, 12);
    expect(r.coins).toBeGreaterThanOrEqual(3);
    expect(r.coins).toBeLessThanOrEqual(10);
    expect(r.save.played).toContain('stars');
    expect(r.save.pet!.totals.games).toBe(1);
    expect(r.save.pet!.needs.happy).toBeGreaterThan(s.pet!.needs.happy);
  });
});

describe('separate children', () => {
  it('each child has their own pet, coins and mode (saved through their own sdk.progress)', () => {
    const a = createMockSdk({ gameId: 'tiny-tails', player: { id: 'kid-a', nickname: 'Ada' } });
    const b = createMockSdk({ gameId: 'tiny-tails', player: { id: 'kid-b', nickname: 'Bo' } });
    a.sdk.progress.save(withPet('pip'));
    b.sdk.progress.save({ ...withPet('mochi'), mode: 'gentle', coins: 3 });
    const sa = sanitize(a.sdk.progress.load());
    const sb = sanitize(b.sdk.progress.load());
    expect(sa.pet!.species).toBe('pip');
    expect(sb.pet!.species).toBe('mochi');
    expect(sa.mode).toBe('classic');
    expect(sb.mode).toBe('gentle');
    expect(sb.coins).toBe(3);
  });
});
