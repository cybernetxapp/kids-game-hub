import { createProfileService, MAX_PROFILES, ProfileError } from './profileStore';
import { createMemoryStore, StorageKeys } from '../storage/keyValueStore';
import { listProgressGameIds, saveProgress } from '../game-system/progress';

describe('profile service', () => {
  it('creates profiles and makes the first one active', () => {
    const svc = createProfileService(createMemoryStore());
    const a = svc.create({ nickname: '  Super   Sam ', avatarId: 'lion' });
    svc.create({ nickname: 'Mia', avatarId: 'panda' });
    expect(a.nickname).toBe('Super Sam');
    expect(svc.store.get().profiles).toHaveLength(2);
    expect(svc.store.get().activeId).toBe(a.id);
  });

  it('validates nicknames and avatars', () => {
    const svc = createProfileService(createMemoryStore());
    svc.create({ nickname: 'Sam', avatarId: 'lion' });
    expect(() => svc.create({ nickname: '   ', avatarId: 'lion' })).toThrow(ProfileError);
    expect(() => svc.create({ nickname: 'sam', avatarId: 'lion' })).toThrow(/already/);
    expect(() => svc.create({ nickname: 'x'.repeat(17), avatarId: 'lion' })).toThrow(/up to/);
    expect(() => svc.create({ nickname: 'Ok', avatarId: 'not-an-avatar' })).toThrow(/avatar/);
  });

  it(`allows at most ${MAX_PROFILES} profiles`, () => {
    const svc = createProfileService(createMemoryStore());
    for (let i = 0; i < MAX_PROFILES; i++) svc.create({ nickname: `Kid ${i}`, avatarId: 'fox' });
    expect(() => svc.create({ nickname: 'One more', avatarId: 'fox' })).toThrow(/up to/);
  });

  it('edits a profile and allows keeping the same nickname', () => {
    const svc = createProfileService(createMemoryStore());
    const p = svc.create({ nickname: 'Sam', avatarId: 'lion' });
    svc.update(p.id, { nickname: 'Sam', avatarId: 'robot' });
    expect(svc.store.get().profiles[0]).toMatchObject({ nickname: 'Sam', avatarId: 'robot' });
  });

  it('switches the active profile', () => {
    const svc = createProfileService(createMemoryStore());
    svc.create({ nickname: 'A', avatarId: 'lion' });
    const b = svc.create({ nickname: 'B', avatarId: 'lion' });
    svc.setActive(b.id);
    expect(svc.store.get().activeId).toBe(b.id);
    svc.setActive('missing');
    expect(svc.store.get().activeId).toBe(b.id);
  });

  it('deletes a profile with its progress, leaving other players untouched', () => {
    const kv = createMemoryStore();
    const svc = createProfileService(kv);
    const a = svc.create({ nickname: 'A', avatarId: 'lion' });
    const b = svc.create({ nickname: 'B', avatarId: 'lion' });
    saveProgress(kv, a.id, 'game-one', '1.0.0', { x: 1 });
    saveProgress(kv, b.id, 'game-one', '1.0.0', { x: 2 });

    svc.remove(a.id);

    expect(svc.store.get().profiles.map((p) => p.id)).toEqual([b.id]);
    expect(svc.store.get().activeId).toBe(b.id);
    expect(listProgressGameIds(kv, a.id)).toEqual([]);
    expect(listProgressGameIds(kv, b.id)).toEqual(['game-one']);
  });

  it('persists to storage and reloads', () => {
    const kv = createMemoryStore();
    const p = createProfileService(kv).create({ nickname: 'Sam', avatarId: 'frog' });
    const reloaded = createProfileService(kv);
    expect(reloaded.store.get()).toEqual({ profiles: [p], activeId: p.id });
  });

  it('recovers from corrupt or partial stored data', () => {
    const kv = createMemoryStore({ [StorageKeys.profiles]: '{not json' });
    expect(createProfileService(kv).store.get()).toEqual({ profiles: [], activeId: null });

    const kv2 = createMemoryStore({
      [StorageKeys.profiles]: JSON.stringify({ profiles: [{ id: 'a', nickname: 'A', avatarId: 'gone' }, null], activeId: 'zzz' }),
    });
    const state = createProfileService(kv2).store.get();
    expect(state.profiles).toHaveLength(1);
    expect(state.profiles[0].avatarId).toBe('lion');
    expect(state.activeId).toBe('a');
  });
});
