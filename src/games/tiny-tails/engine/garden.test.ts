import { FOODS } from '../data/foods';
import { ITEMS, ROOM_SETS } from '../data/items';
import { SPECIES } from '../data/species';
import { DAY, HOUR } from './clock';
import { CROPS, CROP_IDS, PER_PICK, WET_MS, growth, isSouthern, isThirsty, newGarden, pick, plant, sanitizeGarden, seasonOf, water } from './garden';
import { applyRoomSet, defaultSave, feedPet, pickPlot, plantCrop, sanitize, setPrice, setRoom, startPet, syncPet, envFor, waterPlot } from './save';
import { createFakeClock } from './clock';
import type { TinySave } from './types';

const T0 = Date.UTC(2026, 11, 4, 8, 0);
const look = { palette: 0, pattern: 'none' as const, eyes: 'round' as const };

function grownUpSave(patch: Partial<TinySave> = {}): TinySave {
  const s = startPet({ ...defaultSave(), introSeen: true }, { species: 'clover', name: 'Bean', look, now: T0, seed: 4 });
  const r = syncPet(s, T0 + 3 * HOUR, envFor(s, createFakeClock(T0))).save;
  return { ...r, ...patch, pet: { ...r.pet!, asleep: false, mischief: null, needs: { ...r.pet!.needs, fullness: 40, happy: 50, energy: 80 } } };
}

describe('garden', () => {
  it('grows in real time while the game is closed', () => {
    for (const crop of CROP_IDS) {
      let g = plant(newGarden(), 0, crop, T0);
      expect(growth(g.plots[0]!, T0)).toBe(0);
      for (let t = T0 + WET_MS; growth(g.plots[0]!, t) < 1; t += WET_MS) g = water(g, 0, t);
      const p = plant(newGarden(), 0, crop, T0).plots[0]!;
      expect(growth(p, T0 + CROPS[crop].hours * HOUR * 0.5)).toBeGreaterThan(0.3);
    }
  });

  it('watering speeds plants up, but dry plants still finish and never die', () => {
    const start = plant(newGarden(), 2, 'corn', T0);
    const at = T0 + 9 * HOUR;
    const wateredLater = water(start, 2, T0 + WET_MS);
    expect(growth(wateredLater.plots[2]!, at)).toBeGreaterThan(growth(start.plots[2]!, at));
    expect(isThirsty(start.plots[2]!, T0 + HOUR)).toBe(false);
    expect(isThirsty(start.plots[2]!, T0 + WET_MS)).toBe(true);
    // left alone for months: simply ready to pick
    expect(growth(start.plots[2]!, T0 + 90 * DAY)).toBe(1);
    expect(isThirsty(start.plots[2]!, T0 + 90 * DAY)).toBe(false);
  });

  it('watering again and again gives nothing extra, and early picking does nothing', () => {
    const g = plant(newGarden(), 0, 'carrot', T0);
    expect(water(g, 0, T0 + HOUR)).toBe(g);
    expect(pick(g, 0, T0 + HOUR)).toBe(g);
    expect(plant(g, 0, 'corn', T0 + HOUR)).toBe(g);
  });

  it('picked food goes in the basket once and is eaten for free', () => {
    let s = grownUpSave({ coins: 0 });
    s = plantCrop(s, 1, 'carrot', T0);
    expect(feedPet(s, 'big-carrot').changed).toBe(false);
    const r = pickPlot(s, 1, T0 + DAY);
    expect(r.food).toBe('big-carrot');
    expect(r.save.garden.basket['big-carrot']).toBe(PER_PICK);
    expect(pickPlot(r.save, 1, T0 + DAY).food).toBeNull();
    const eat = feedPet(r.save, 'big-carrot');
    expect(eat.changed).toBe(true);
    expect(eat.spent).toBe(0);
    expect(eat.save.garden.basket['big-carrot']).toBe(PER_PICK - 1);
    // Clover loves carrots, and a garden carrot counts
    expect(eat.reaction).toBe('love-food');
  });

  it('a device clock set back does not freeze the garden', () => {
    let s = plantCrop(defaultSave(), 0, 'strawberry', T0 + 300 * DAY);
    expect(growth(s.garden.plots[0]!, T0)).toBe(0);
    s = waterPlot(s, 0, T0);
    expect(growth(s.garden.plots[0]!, T0 + DAY)).toBe(1);
  });

  it('repairs broken garden saves', () => {
    expect(sanitizeGarden('x')).toEqual(newGarden());
    const g = sanitizeGarden({ plots: [{ crop: 'corn', grown: 7, at: T0, wetUntil: T0 }, { crop: 'weed' }, null, 4], basket: { corn: 2.7, gold: 99 }, picked: 'lots' });
    expect(g.plots).toHaveLength(5);
    expect(g.plots[0]).toMatchObject({ crop: 'corn', grown: 1 });
    expect(g.plots[1]).toBeNull();
    expect(g.basket).toEqual({ corn: 2 });
    expect(g.picked).toBe(0);
  });

  it('seasons follow the date and the hemisphere', () => {
    expect(seasonOf('2026-12-14', false)).toBe('winter');
    expect(seasonOf('2026-12-14', true)).toBe('summer');
    expect(seasonOf('2026-4-1', false)).toBe('spring');
    expect(seasonOf('2026-4-1', true)).toBe('autumn');
    expect(typeof isSouthern()).toBe('boolean');
  });

  it('every grown food can actually be grown', () => {
    expect(FOODS.filter((f) => f.grown).map((f) => f.id).sort()).toEqual(CROP_IDS.map((c) => CROPS[c].food).sort());
  });
});

describe('new unlocks and room sets', () => {
  it('Swirl is open straight away, also for existing players', () => {
    expect(defaultSave().unlocked).toContain('swirl');
    expect(sanitize({ coins: 5, unlocked: ['pip'] }).unlocked).toContain('swirl');
  });

  it('Flap unlocks by gardening and Ember through friendship', () => {
    let s = grownUpSave();
    for (let i = 0; i < 5; i++) {
      expect(s.unlocked).not.toContain('flap');
      s = pickPlot(plantCrop(s, i, 'strawberry', T0), i, T0 + 2 * DAY).save;
    }
    expect(s.unlocked).toContain('flap');
    expect(s.achievements).toContain('green-thumb');
    expect(s.unlocked).not.toContain('ember');
    const friends = setRoom({ ...s, pet: { ...s.pet!, bond: 60, bondLevel: 3 } }, 'rug', 'rug-none');
    expect(friends.unlocked).toContain('ember');
  });

  it('a room set charges only for missing pieces and puts them all in the room', () => {
    const s = { ...grownUpSave(), coins: 500 };
    for (const set of ROOM_SETS) {
      for (const id of Object.values(set.room)) expect(ITEMS.some((i) => i.id === id), id).toBe(true);
      const price = setPrice(s, set.id);
      expect(price).toBeGreaterThan(0);
      const r = applyRoomSet(s, set.id);
      expect(r.ok).toBe(true);
      expect(r.save.room).toMatchObject(set.room);
      expect(r.save.room.toy1).toBe(s.room.toy1);
      expect(setPrice(r.save, set.id)).toBe(0);
      // using it again later is free
      expect(applyRoomSet({ ...r.save, coins: 0 }, set.id).ok).toBe(true);
    }
    expect(applyRoomSet({ ...s, coins: 3 }, 'ocean')).toMatchObject({ ok: false });
  });

  it('old saves get the new default window and shelf once, with coins back if they had bought them', () => {
    const old = { coins: 10, owned: ['win-arch'], room: { ...defaultSave().room, window: 'win-round', art: 'art-sun' } };
    const s = sanitize(old);
    expect(s.room).toMatchObject({ window: 'win-arch', art: 'art-shelf' });
    expect(s.coins).toBe(30);
    // choosing the round window afterwards sticks, and nothing is refunded twice
    const again = sanitize(JSON.parse(JSON.stringify(setRoom(s, 'window', 'win-round'))));
    expect(again.room.window).toBe('win-round');
    expect(again.coins).toBe(30);
    // a room the child had decorated is left alone
    expect(sanitize({ ...old, room: { ...old.room, window: 'win-big', art: 'art-map' } }).room).toMatchObject({ window: 'win-big', art: 'art-map' });
  });

  it('there are fifteen creatures', () => {
    expect(SPECIES).toHaveLength(15);
  });
});
