import { createMockSdk, type GameDefinition } from '@game-sdk';
// Test-only: a real hub session over ONE shared store, to prove two children never share saves.
import { createGameSession } from '../../../game-system/createGameSession';
import { createMemoryStore } from '../../../storage/keyValueStore';
import { LEVELS } from '../levels';
import { CHARACTERS, HATS } from '../render/character';
import {
  activeCharacter,
  activeHat,
  characterForLevel,
  defaultSave,
  isCharacterUnlocked,
  isEndlessUnlocked,
  isPerfect,
  isUnlocked,
  loadSave,
  nextLevelIndex,
  normalizeSave,
  recordAttempt,
  recordCompletion,
  recordEndless,
  recordProgress,
  totalStars,
  writeSave,
} from './progress';

describe('Hop Dash progress', () => {
  it('starts with only level 1 unlocked', () => {
    const save = defaultSave();
    expect(LEVELS.map((_, i) => isUnlocked(save, LEVELS, i))).toEqual(LEVELS.map((_, i) => i === 0));
    expect(nextLevelIndex(save, LEVELS)).toBe(0);
  });

  it('completing a level unlocks the next one and keeps the best stars', () => {
    let save = recordCompletion(defaultSave(), LEVELS[0].id, 0b101).save;
    expect(isUnlocked(save, LEVELS, 1)).toBe(true);
    expect(isUnlocked(save, LEVELS, 2)).toBe(false);
    expect(nextLevelIndex(save, LEVELS)).toBe(1);

    // A later run with fewer stars never lowers the record; new stars are added.
    const again = recordCompletion(save, LEVELS[0].id, 0b010);
    save = again.save;
    expect(save.levels[LEVELS[0].id].stars).toBe(0b111);
    expect(save.levels[LEVELS[0].id].bestRunStars).toBe(2);
    expect(again.newStars).toBe(1);
    expect(again.newBest).toBe(false);
    expect(totalStars(save, LEVELS)).toBe(3);
  });

  it('records attempts and the furthest progress', () => {
    let save = recordAttempt(defaultSave(), 'sunny-start', 40);
    save = recordAttempt(save, 'sunny-start', 25);
    expect(save.levels['sunny-start']).toMatchObject({ attempts: 2, bestPercent: 40, completed: false });
  });

  it('survives missing or damaged save data', () => {
    expect(normalizeSave(null)).toEqual(defaultSave());
    expect(normalizeSave('nonsense')).toEqual(defaultSave());
    const fixed = normalizeSave({ easyMode: 'yes', levels: { a: { completed: true, stars: 99, bestPercent: -5 }, b: null } });
    expect(fixed.easyMode).toBe(false);
    expect(fixed.levels.a).toMatchObject({ completed: true, stars: 7, bestPercent: 0 });
    expect(fixed.levels.b).toBeUndefined();
  });

  it('saves and loads through the SDK', () => {
    const mock = createMockSdk({ gameId: 'hop-dash' });
    const save = { ...recordCompletion(defaultSave(), 'sunny-start', 1).save, easyMode: true };
    expect(writeSave(mock.sdk, save)).toBe(true);
    expect(loadSave(mock.sdk)).toEqual(save);
  });

  it('keeps each child’s progress separate', () => {
    const kv = createMemoryStore();
    const game = { id: 'hop-dash', version: '1.0.0', orientation: 'landscape' } as GameDefinition;
    const session = (id: string) =>
      createGameSession({
        game,
        player: { id, nickname: id, avatar: { id: 'fox', emoji: '🦊', color: '#fff', label: 'Fox' } },
        kv,
        getSettings: () => ({ soundEnabled: false, musicEnabled: false, reducedMotion: true }),
        subscribeSettings: () => () => {},
        onExit: () => {},
        onError: () => {},
      }).sdk;

    const ava = session('ava');
    const ben = session('ben');
    writeSave(ava, { ...recordCompletion(defaultSave(), 'sunny-start', 0b111).save, easyMode: true });
    expect(loadSave(ben)).toEqual(defaultSave());
    writeSave(ben, recordAttempt(defaultSave(), 'sunny-start', 30));
    expect(loadSave(ava).levels['sunny-start'].completed).toBe(true);
    expect(loadSave(ava).easyMode).toBe(true);
    expect(loadSave(ben).levels['sunny-start']).toMatchObject({ completed: false, bestPercent: 30 });
    // A fresh session (e.g. after closing the app) sees the same data.
    expect(loadSave(session('ava')).levels['sunny-start'].stars).toBe(0b111);
  });

  it('has one new character for every level, each unlocked by finishing it', () => {
    expect(CHARACTERS.length).toBe(LEVELS.length + 1);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    for (const level of LEVELS) expect(characterForLevel(CHARACTERS, level.id)).toBeDefined();

    let save = defaultSave();
    expect(CHARACTERS.filter((c) => isCharacterUnlocked(save, c)).map((c) => c.id)).toEqual(['pip']);
    save = recordAttempt(save, LEVELS[0].id, 90);
    expect(isCharacterUnlocked(save, CHARACTERS[1])).toBe(false);
    save = recordCompletion(save, LEVELS[0].id, 0).save;
    expect(CHARACTERS.filter((c) => isCharacterUnlocked(save, c)).map((c) => c.id)).toEqual(['pip', CHARACTERS[1].id]);
  });

  it('plays as the saved character only if it is unlocked', () => {
    const save = { ...defaultSave(), character: CHARACTERS[2].id };
    expect(activeCharacter(save, CHARACTERS).id).toBe('pip');
    const earned = recordCompletion(save, CHARACTERS[2].unlockLevel!, 0).save;
    expect(activeCharacter(earned, CHARACTERS).id).toBe(CHARACTERS[2].id);
    expect(activeCharacter({ ...earned, character: 'nobody' }, CHARACTERS).id).toBe('pip');
    expect(normalizeSave({ character: 42 }).character).toBe('pip');
    expect(normalizeSave({ character: 'clover' }).character).toBe('clover');
  });

  it('unlocks hats with stars, counting stars from before hats existed', () => {
    expect(HATS.at(-1)!.stars).toBe(LEVELS.length * 3);
    let save = normalizeSave({ version: 1, levels: { [LEVELS[0].id]: { completed: true, stars: 7 } }, hat: 'bow' });
    expect(activeHat(save, LEVELS, HATS)).toBe('');
    save = recordCompletion(save, LEVELS[1].id, 0b001).save;
    expect(totalStars(save, LEVELS)).toBe(4);
    expect(activeHat(save, LEVELS, HATS)).toBe('bow');
    expect(activeHat({ ...save, hat: 'crown' }, LEVELS, HATS)).toBe('');
    expect(normalizeSave({ hat: 7 }).hat).toBe('');
  });

  it('keeps the best Endless Hop distance, and opens it after the first finished level', () => {
    expect(isEndlessUnlocked(recordAttempt(defaultSave(), LEVELS[0].id, 99))).toBe(false);
    expect(isEndlessUnlocked(recordCompletion(defaultSave(), LEVELS[0].id, 0).save)).toBe(true);
    const save = recordEndless(defaultSave(), 120);
    expect(save.endlessBest).toBe(120);
    expect(recordEndless(save, 80)).toBe(save);
    expect(normalizeSave({ endlessBest: 'far' }).endlessBest).toBe(0);
    expect(normalizeSave(save).endlessBest).toBe(120);
  });

  it('Play goes to unfinished levels first, then to missing stars', () => {
    let save = defaultSave();
    for (const l of LEVELS) save = recordCompletion(save, l.id, l === LEVELS[3] ? 0b011 : 0b111).save;
    expect(nextLevelIndex(save, LEVELS)).toBe(3);
    expect(isPerfect(save, LEVELS)).toBe(false);
    save = recordCompletion(save, LEVELS[3].id, 0b100).save;
    expect(isPerfect(save, LEVELS)).toBe(true);
  });

  it('leaving part-way keeps the furthest point without counting a try or losing anything', () => {
    const done = recordCompletion(defaultSave(), LEVELS[0].id, 7).save;
    expect(recordProgress(done, LEVELS[0].id, 60)).toBe(done);
    const part = recordProgress(defaultSave(), LEVELS[0].id, 41.7);
    expect(part.levels[LEVELS[0].id]).toMatchObject({ bestPercent: 41, attempts: 0, completed: false });
    expect(normalizeSave(part)).toEqual(part);
  });
});
