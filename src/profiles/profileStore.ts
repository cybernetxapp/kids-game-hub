import { useSyncExternalStore } from 'react';
import { createPersistentStore, type PersistentStore } from '../storage/createStore';
import { defaultStore, StorageKeys, type KeyValueStore } from '../storage/keyValueStore';
import { AVATARS, DEFAULT_AVATAR } from './avatars';
import { clearAllProgressForProfile } from '../game-system/progress';

export interface Profile {
  id: string;
  nickname: string;
  avatarId: string;
  createdAt: number;
}

export interface ProfilesState {
  profiles: Profile[];
  activeId: string | null;
}

export const MAX_PROFILES = 8;
export const MAX_NICKNAME_LENGTH = 16;

export type ProfileInput = Pick<Profile, 'nickname' | 'avatarId'>;

export class ProfileError extends Error {}

export function normaliseNickname(nickname: string): string {
  return nickname.replace(/\s+/g, ' ').trim();
}

/** Returns a child-friendly error message, or null if the input is valid. */
export function validateProfileInput(input: ProfileInput, others: Profile[], editingId?: string): string | null {
  const name = normaliseNickname(input.nickname);
  if (!name) return 'Please type a nickname.';
  if (name.length > MAX_NICKNAME_LENGTH) return `Nicknames can be up to ${MAX_NICKNAME_LENGTH} letters.`;
  if (others.some((p) => p.id !== editingId && p.nickname.toLowerCase() === name.toLowerCase()))
    return 'Someone already has that nickname.';
  if (!AVATARS.some((a) => a.id === input.avatarId)) return 'Please pick an avatar.';
  return null;
}

function createId(): string {
  // crypto.randomUUID is unavailable on plain-http LAN addresses, so fall back.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function sanitize(raw: unknown): ProfilesState {
  const empty: ProfilesState = { profiles: [], activeId: null };
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<ProfilesState>;
  const profiles = Array.isArray(r.profiles)
    ? r.profiles
        .filter((p): p is Profile => !!p && typeof p.id === 'string' && typeof p.nickname === 'string')
        .map((p) => ({
          id: p.id,
          nickname: p.nickname,
          avatarId: AVATARS.some((a) => a.id === p.avatarId) ? p.avatarId : DEFAULT_AVATAR.id,
          createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
        }))
    : [];
  const activeId = profiles.some((p) => p.id === r.activeId) ? (r.activeId as string) : (profiles[0]?.id ?? null);
  return { profiles, activeId };
}

export interface ProfileService {
  store: PersistentStore<ProfilesState>;
  create(input: ProfileInput): Profile;
  update(id: string, input: ProfileInput): void;
  /** Deletes the profile and all of its saved game progress. */
  remove(id: string): void;
  setActive(id: string): void;
}

export function createProfileService(kv: KeyValueStore = defaultStore): ProfileService {
  const store = createPersistentStore(kv, StorageKeys.profiles, sanitize);

  return {
    store,
    create(input) {
      const { profiles } = store.get();
      if (profiles.length >= MAX_PROFILES) throw new ProfileError(`You can have up to ${MAX_PROFILES} players.`);
      const problem = validateProfileInput(input, profiles);
      if (problem) throw new ProfileError(problem);
      const profile: Profile = {
        id: createId(),
        nickname: normaliseNickname(input.nickname),
        avatarId: input.avatarId,
        createdAt: Date.now(),
      };
      store.set((s) => ({ profiles: [...s.profiles, profile], activeId: s.activeId ?? profile.id }));
      return profile;
    },
    update(id, input) {
      const { profiles } = store.get();
      if (!profiles.some((p) => p.id === id)) throw new ProfileError('That player no longer exists.');
      const problem = validateProfileInput(input, profiles, id);
      if (problem) throw new ProfileError(problem);
      store.set((s) => ({
        ...s,
        profiles: s.profiles.map((p) =>
          p.id === id ? { ...p, nickname: normaliseNickname(input.nickname), avatarId: input.avatarId } : p,
        ),
      }));
    },
    remove(id) {
      clearAllProgressForProfile(kv, id);
      store.set((s) => {
        const profiles = s.profiles.filter((p) => p.id !== id);
        const activeId = s.activeId === id ? (profiles[0]?.id ?? null) : s.activeId;
        return { profiles, activeId };
      });
    },
    setActive(id) {
      if (!store.get().profiles.some((p) => p.id === id)) return;
      store.set((s) => (s.activeId === id ? s : { ...s, activeId: id }));
    },
  };
}

export const profileService = createProfileService();

export function useProfiles(service: ProfileService = profileService) {
  const state = useSyncExternalStore(service.store.subscribe, service.store.get);
  const active = state.profiles.find((p) => p.id === state.activeId) ?? null;
  return { ...state, active };
}
