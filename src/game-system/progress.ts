import { readJson, StorageKeys, writeJson, type KeyValueStore } from '../storage/keyValueStore';

/** Envelope stored for each player + game. Games only see `data`. */
export interface SavedProgress<T = unknown> {
  gameVersion: string;
  updatedAt: number;
  data: T;
}

export function loadProgress<T>(kv: KeyValueStore, profileId: string, gameId: string): SavedProgress<T> | null {
  const saved = readJson<SavedProgress<T>>(kv, StorageKeys.progress(profileId, gameId));
  if (!saved || typeof saved !== 'object' || !('data' in saved)) return null;
  return saved;
}

export function saveProgress<T>(kv: KeyValueStore, profileId: string, gameId: string, gameVersion: string, data: T) {
  const envelope: SavedProgress<T> = { gameVersion, updatedAt: Date.now(), data };
  return writeJson(kv, StorageKeys.progress(profileId, gameId), envelope);
}

export function clearProgress(kv: KeyValueStore, profileId: string, gameId: string): void {
  kv.remove(StorageKeys.progress(profileId, gameId));
}

/** Game ids that have saved progress for this player. */
export function listProgressGameIds(kv: KeyValueStore, profileId: string): string[] {
  const prefix = `${StorageKeys.progressPrefix}${profileId}.`;
  return kv.keys().filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
}

export function clearAllProgressForProfile(kv: KeyValueStore, profileId: string): void {
  const prefix = `${StorageKeys.progressPrefix}${profileId}.`;
  kv.keys().filter((k) => k.startsWith(prefix)).forEach((k) => kv.remove(k));
}

export function clearProgressForGame(kv: KeyValueStore, gameId: string): void {
  kv.keys()
    .filter((k) => k.startsWith(StorageKeys.progressPrefix) && k.endsWith(`.${gameId}`))
    .forEach((k) => kv.remove(k));
}

export function clearAllProgress(kv: KeyValueStore): void {
  kv.keys().filter((k) => k.startsWith(StorageKeys.progressPrefix)).forEach((k) => kv.remove(k));
}

export function countPlayersWithProgress(kv: KeyValueStore, gameId: string): number {
  return kv.keys().filter((k) => k.startsWith(StorageKeys.progressPrefix) && k.endsWith(`.${gameId}`)).length;
}
