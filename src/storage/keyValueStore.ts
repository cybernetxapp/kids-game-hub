/**
 * Tiny synchronous key/value abstraction over localStorage.
 *
 * Everything the hub stores (profiles, settings, game progress) goes through this,
 * so storage can be swapped for an in-memory store in tests, and failures
 * (private mode, quota exceeded, corrupt JSON) are handled in one place.
 */
export interface KeyValueStore {
  get(key: string): string | null;
  /** Returns false if the value could not be written (e.g. storage full). */
  set(key: string, value: string): boolean;
  remove(key: string): void;
  keys(): string[];
}

export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const map = new Map(Object.entries(initial));
  return {
    get: (key) => map.get(key) ?? null,
    set: (key, value) => {
      map.set(key, value);
      return true;
    },
    remove: (key) => {
      map.delete(key);
    },
    keys: () => [...map.keys()],
  };
}

export function createLocalStorageStore(storage: Storage): KeyValueStore {
  return {
    get: (key) => {
      try {
        return storage.getItem(key);
      } catch {
        return null;
      }
    },
    set: (key, value) => {
      try {
        storage.setItem(key, value);
        return true;
      } catch (error) {
        console.error(`[storage] Could not save "${key}"`, error);
        return false;
      }
    },
    remove: (key) => {
      try {
        storage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
    keys: () => {
      try {
        const result: string[] = [];
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k !== null) result.push(k);
        }
        return result;
      } catch {
        return [];
      }
    },
  };
}

function detectStore(): KeyValueStore {
  try {
    const probe = '__kgh_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return createLocalStorageStore(window.localStorage);
  } catch {
    console.warn('[storage] localStorage unavailable; data will not persist this session.');
    return createMemoryStore();
  }
}

/** The app-wide store. Tests pass their own store into the functions that need one. */
export const defaultStore: KeyValueStore = typeof window === 'undefined' ? createMemoryStore() : detectStore();

export function readJson<T>(store: KeyValueStore, key: string): T | null {
  const raw = store.get(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    console.warn(`[storage] Ignoring corrupt data in "${key}"`);
    return null;
  }
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  let raw: string;
  try {
    raw = JSON.stringify(value);
  } catch (error) {
    console.error(`[storage] Value for "${key}" is not serialisable`, error);
    return false;
  }
  return store.set(key, raw);
}

/** All keys the hub owns start with this prefix. */
export const STORAGE_PREFIX = 'kgh.';
export const StorageKeys = {
  profiles: 'kgh.profiles.v1',
  settings: 'kgh.settings.v1',
  videos: 'kgh.videos.v1',
  progressPrefix: 'kgh.progress.',
  progress: (profileId: string, gameId: string) => `kgh.progress.${profileId}.${gameId}`,
} as const;
