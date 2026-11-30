import { useSyncExternalStore } from 'react';
import { createPersistentStore, type PersistentStore } from '../storage/createStore';
import { defaultStore, StorageKeys, type KeyValueStore } from '../storage/keyValueStore';

export interface Settings {
  /** Tap sounds in the hub and sound effects in games. */
  soundEnabled: boolean;
  /** Background music in games. */
  musicEnabled: boolean;
  /** "system" follows the phone's accessibility setting; "reduced" always calms animations down. */
  motion: 'system' | 'reduced';
  /** Ask the browser for full screen when a game starts (Android; ignored where unsupported). */
  fullScreenGames: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  musicEnabled: true,
  motion: 'system',
  fullScreenGames: true,
};

function sanitize(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const r = raw as Partial<Settings>;
  return {
    soundEnabled: typeof r.soundEnabled === 'boolean' ? r.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    musicEnabled: typeof r.musicEnabled === 'boolean' ? r.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    motion: r.motion === 'reduced' ? 'reduced' : 'system',
    fullScreenGames: typeof r.fullScreenGames === 'boolean' ? r.fullScreenGames : DEFAULT_SETTINGS.fullScreenGames,
  };
}

export function createSettingsStore(kv: KeyValueStore = defaultStore): PersistentStore<Settings> {
  return createPersistentStore(kv, StorageKeys.settings, sanitize);
}

export const settingsStore = createSettingsStore();

export function updateSettings(patch: Partial<Settings>, store = settingsStore) {
  store.set((s) => ({ ...s, ...patch }));
}

export function useSettings(store = settingsStore): Settings {
  return useSyncExternalStore(store.subscribe, store.get);
}

const reducedMotionQuery =
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

export function systemPrefersReducedMotion(): boolean {
  return reducedMotionQuery?.matches ?? false;
}

export function isReducedMotion(settings: Settings): boolean {
  return settings.motion === 'reduced' || systemPrefersReducedMotion();
}

function subscribeSystemMotion(cb: () => void) {
  reducedMotionQuery?.addEventListener?.('change', cb);
  return () => reducedMotionQuery?.removeEventListener?.('change', cb);
}

/** True when animations should be minimised (setting or phone accessibility preference). */
export function useReducedMotion(): boolean {
  const settings = useSettings();
  const system = useSyncExternalStore(subscribeSystemMotion, systemPrefersReducedMotion, () => false);
  return settings.motion === 'reduced' || system;
}
