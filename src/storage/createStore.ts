import { readJson, writeJson, type KeyValueStore } from './keyValueStore';

type Listener = () => void;

/**
 * A minimal observable store persisted as JSON under one key.
 * Designed for React's useSyncExternalStore: `get` returns a stable snapshot.
 */
export interface PersistentStore<T> {
  get(): T;
  set(update: T | ((prev: T) => T)): void;
  subscribe(listener: Listener): () => void;
}

export function createPersistentStore<T>(
  kv: KeyValueStore,
  key: string,
  sanitize: (raw: unknown) => T,
): PersistentStore<T> {
  let state = sanitize(readJson<unknown>(kv, key));
  const listeners = new Set<Listener>();

  return {
    get: () => state,
    set(update) {
      const next = typeof update === 'function' ? (update as (prev: T) => T)(state) : update;
      if (Object.is(next, state)) return;
      state = next;
      writeJson(kv, key, state);
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
