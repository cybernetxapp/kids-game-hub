import { buildRegistry, formatAgeRange, validateGameDefinition } from './registry';
import { makeGame } from '../test/fixtures';

const entry = (def: unknown, folder = (def as { id?: string })?.id ?? 'x') => ({
  source: `../games/${folder}/game.config.ts`,
  definition: def,
});

describe('validateGameDefinition', () => {
  it('accepts a complete definition', () => {
    expect(validateGameDefinition(makeGame(), 'test-game')).toEqual([]);
  });

  it('reports every missing or wrong field', () => {
    const problems = validateGameDefinition({ id: 'Bad Id', category: 'nope', status: 'live', orientation: 'up' });
    expect(problems.join('\n')).toMatch(/kebab-case/);
    expect(problems.join('\n')).toMatch(/"title" is required/);
    expect(problems.join('\n')).toMatch(/"category"/);
    expect(problems.join('\n')).toMatch(/"status"/);
    expect(problems.join('\n')).toMatch(/"orientation"/);
    expect(problems.join('\n')).toMatch(/"load"/);
  });

  it('requires the id to match the folder name', () => {
    expect(validateGameDefinition(makeGame({ id: 'shape-sorter' }), 'test-game')[0]).toMatch(/folder name/);
  });

  it('validates the library section', () => {
    expect(validateGameDefinition(makeGame({ section: 'learning' }))).toEqual([]);
    expect(validateGameDefinition(makeGame({ section: 'school' as never }))).toHaveLength(1);
  });

  it('validates age ranges', () => {
    expect(validateGameDefinition(makeGame({ ageRange: { min: 6, max: 3 } }))).toHaveLength(1);
    expect(validateGameDefinition(makeGame({ ageRange: { min: 3 } }))).toEqual([]);
  });

  it('rejects non-objects', () => {
    expect(validateGameDefinition(undefined)).toHaveLength(1);
  });
});

describe('buildRegistry', () => {
  it('registers valid games and defaults orientation to "any"', () => {
    const reg = buildRegistry([entry(makeGame())]);
    expect(reg.errors).toEqual([]);
    expect(reg.get('test-game')?.orientation).toBe('any');
  });

  it('skips invalid games without throwing and records why', () => {
    const reg = buildRegistry([entry(makeGame()), entry({ id: 'broken' }, 'broken')]);
    expect(reg.all.map((g) => g.id)).toEqual(['test-game']);
    expect(reg.errors[0]).toMatch(/broken/);
  });

  it('rejects duplicate ids', () => {
    const reg = buildRegistry([entry(makeGame()), { source: 'other/test-game/game.config.ts', definition: makeGame() }]);
    expect(reg.all).toHaveLength(1);
    expect(reg.errors[0]).toMatch(/duplicate/);
  });

  it('hides hidden games and lists available before coming soon, then by order and title', () => {
    const reg = buildRegistry([
      entry(makeGame({ id: 'zebra', title: 'Zebra' })),
      entry(makeGame({ id: 'apple', title: 'Apple', status: 'coming-soon' })),
      entry(makeGame({ id: 'bear', title: 'Bear' })),
      entry(makeGame({ id: 'first', title: 'Zzz First', order: 1 })),
      entry(makeGame({ id: 'secret', title: 'Secret', status: 'hidden' })),
    ]);
    expect(reg.visible.map((g) => g.id)).toEqual(['first', 'bear', 'zebra', 'apple']);
    expect(reg.all.map((g) => g.id)).toContain('secret');
  });

  it('sorts games into the Fun & Games and Learning tabs', () => {
    const reg = buildRegistry([
      entry(makeGame({ id: 'plain' })),
      entry(makeGame({ id: 'abc', category: 'learning' })),
      entry(makeGame({ id: 'sums', section: 'learning', category: 'puzzle' })),
      entry(makeGame({ id: 'quiz', section: 'fun', category: 'learning' })),
      entry(makeGame({ id: 'wip', section: 'learning', status: 'hidden' })),
    ]);
    expect(reg.get('plain')!.section).toBe('fun');
    expect(reg.inSection('fun').map((g) => g.id)).toEqual(['plain', 'quiz']);
    expect(reg.inSection('learning').map((g) => g.id).sort()).toEqual(['abc', 'sums']);
  });

  it('handles an empty catalogue', () => {
    const reg = buildRegistry([]);
    expect(reg.visible).toEqual([]);
    expect(reg.inSection('learning')).toEqual([]);
    expect(reg.get('anything')).toBeUndefined();
  });
});

describe('formatAgeRange', () => {
  it('formats ranges for display', () => {
    expect(formatAgeRange()).toBeNull();
    expect(formatAgeRange({ min: 3 })).toBe('Ages 3+');
    expect(formatAgeRange({ min: 3, max: 6 })).toBe('Ages 3–6');
    expect(formatAgeRange({ min: 5, max: 5 })).toBe('Age 5');
  });
});
