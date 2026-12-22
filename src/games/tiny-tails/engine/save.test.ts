import { createMockSdk } from '@game-sdk';
import { FOODS } from '../data/foods';
import { ITEMS } from '../data/items';
import { DAY, HOUR, MINUTE, createFakeClock } from './clock';
import { PLANS, careVisit, runCare } from './scenarios';
import { buyItem, defaultSave, envFor, feedPet, finishGame, newsBetween, rememberPet, retirePet, sanitize, setMode, setRoom, setWear, settle, startPet, syncPet, putToUse } from './save';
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

describe('damaged saves', () => {
  const clock = createFakeClock(T0);
  const good = syncPet(withPet(), T0 + 5 * HOUR, envFor(withPet(), clock)).save;
  const p = good.pet!;
  const broken: [string, unknown][] = [
    ['unknown stage', { ...good, pet: { ...p, stage: 'zzz' } }],
    ['holes in the history', { ...good, pet: { ...p, history: [null, 4, { stage: 'baby' }] } }],
    ['needs that are not numbers', { ...good, pet: { ...p, needs: { fullness: null, happy: 'x', health: 1e9 } } }],
    ['no look', { ...good, pet: { ...p, look: 5, wear: { hat: 'body-cape', neck: 7 } } }],
    ['nonsense health', { ...good, pet: { ...p, sick: 'yes', poops: null, bond: null, bondLevel: 99, alerts: { hungry: 1 }, mischief: 'mess', passed: true } }],
    ['missing records', { ...good, pet: { species: 'pip' } }],
    ['half a memory', { ...good, memorial: [{ species: 'pip', name: 'Old' }, null, 'x'] }],
  ];
  it.each(broken)('%s: the pet and the game survive', (_name, raw) => {
    const s = sanitize(JSON.parse(JSON.stringify(raw)));
    expect(s.pet!.species).toBe('pip');
    s.pet!.lastUpdatedAt = T0 + 5 * HOUR;
    const later = syncPet(s, T0 + 6 * HOUR, envFor(s, clock)).save.pet!;
    for (const [k, v] of Object.entries({ ...later.needs, bond: later.bond, age: later.ageMs, poops: later.poops })) expect(Number.isFinite(v), k).toBe(true);
    expect(later.passed).toBeNull();
    expect(later.needs.health).toBeLessThanOrEqual(100);
    expect(later.bondLevel).toBeLessThanOrEqual(5);
  });

  it('a healthy save from before this version loads without losing anything', () => {
    const old = JSON.parse(JSON.stringify({ ...good, pet: { ...p, bond: 47, bondLevel: 2 } }));
    delete old.pet.bondFresh;
    const s = sanitize(old);
    expect(s.pet).toEqual({ ...p, bond: 47, bondLevel: 2, bondFresh: 12 });
    expect({ ...s, pet: null }).toEqual({ ...good, pet: null });
  });
});

describe('news', () => {
  it('celebrates awards, gifts, new pets and friendship once, and nothing else', () => {
    const before = withPet();
    expect(newsBetween(before, before)).toEqual([]);
    expect(newsBetween(before, { ...before, coins: 99 })).toEqual([]);
    const pet = { ...before.pet!, stage: 'teen' as const, bond: 61, bondLevel: 3, history: [...before.pet!.history, { stage: 'child' as const, form: null, at: T0, ageMs: 1 }, { stage: 'teen' as const, form: null, at: T0, ageMs: 2 }] };
    const after = settle({ ...before, pet }).save;
    const titles = newsBetween(before, after).map((n) => n.title);
    expect(titles).toEqual(expect.arrayContaining(['Friendship level 3!', 'Growing Up', 'New pet: Luna!', 'New pet: Ember!', 'You earned the Heart Collar!']));
    expect(new Set(titles).size).toBe(titles.length);
    expect(newsBetween(after, settle(after).save)).toEqual([]);
  });

  it('a new pet starting at level 0 is not news', () => {
    const a = { ...withPet(), pet: { ...withPet().pet!, bondLevel: 4 } };
    const b = startPet({ ...a, pet: null }, { species: 'mochi', name: 'M', look, now: T0 + 1, seed: 2 });
    expect(newsBetween(a, b).filter((n) => n.icon === 'heart')).toEqual([]);
  });
});

describe('care mode', () => {
  it('switching a worn-out Gentle Mode pet to Classic gives time to care for it', () => {
    const clock = createFakeClock(T0);
    let s = { ...withPet(), mode: 'gentle' as const } as TinySave;
    s = syncPet(s, T0 + 8 * DAY, envFor(s, clock)).save;
    expect(s.pet!.weak).toBe(true);
    s = setMode(s, 'classic');
    expect(s.pet!.weak).toBe(false);
    const next = syncPet(s, T0 + 8 * DAY + 12 * HOUR, envFor(s, clock)).save;
    expect(next.pet!.passed).toBeNull();
  });
});

describe('economy', () => {
  it('a mini-game that was played always pays, even if the pet dozed off before the end', () => {
    const s = withPet();
    const pet = { ...syncPet(s, T0 + 3 * HOUR, envFor(s, createFakeClock(T0))).save.pet!, asleep: true };
    const r = finishGame({ ...s, pet }, 'stars', 12, 12);
    expect(r.coins).toBe(10);
    expect(r.save.pet!.asleep).toBe(true);
    expect(r.save.played).toContain('stars');
  });

  it('something just bought goes straight on or into the room', () => {
    let s: TinySave = { ...withPet(), coins: 500 };
    for (const id of ['hat-party', 'sleep-nightcap', 'bed-cloud', 'toy-duck']) s = putToUse(buyItem(s, id).save, id);
    expect(s.pet!.wear).toMatchObject({ hat: 'hat-party', sleep: 'sleep-nightcap' });
    expect(s.room).toMatchObject({ bed: 'bed-cloud', toy1: 'toy-ball', toy2: 'toy-duck' });
    expect(putToUse(s, 'hat-top')).toBe(s); // not owned
  });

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
