import { useEffect, useSyncExternalStore } from 'react';
import { defaultStore, readJson, StorageKeys, writeJson } from '../storage/keyValueStore';

/**
 * The list behind the Videos tab. It comes from `videos.json` on the hub's own site, so nothing is
 * requested from YouTube until a child opens the tab. The last list is kept on the phone.
 */
export interface Video {
  id: string;
  title: string;
  published: string;
  thumbnail: string;
}

export interface VideoList {
  channel: string;
  videos: readonly Video[];
}

const EMPTY: VideoList = { channel: '', videos: [] };

/** Checks the file's shape, so a broken list can never crash the hub or load another site's picture. */
export function parseVideoList(raw: unknown): VideoList | null {
  const r = raw as Partial<VideoList> | null;
  if (!r || typeof r !== 'object' || !Array.isArray(r.videos)) return null;
  const videos = r.videos.filter(
    (v: Partial<Video> | null): v is Video =>
      !!v &&
      typeof v.id === 'string' &&
      /^[\w-]{11}$/.test(v.id) &&
      typeof v.title === 'string' &&
      typeof v.thumbnail === 'string' &&
      v.thumbnail.startsWith('https://i.ytimg.com/'),
  );
  return { channel: typeof r.channel === 'string' ? r.channel : '', videos };
}

/** "Byte's Big Adventure | Episode 04: The Tiny Garden Giants" → "Episode 04: The Tiny Garden Giants" */
export function shortTitle(title: string): string {
  return title.replace(/^Byte['’]s Big Adventures?\s*\|\s*/i, '');
}

let current: VideoList = parseVideoList(readJson(defaultStore, StorageKeys.videos)) ?? EMPTY;
const listeners = new Set<() => void>();

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function setVideoList(list: VideoList) {
  current = list;
  listeners.forEach((l) => l());
}

export async function refreshVideos(): Promise<void> {
  try {
    const res = await fetch('./videos.json', { cache: 'no-cache' });
    const list = res.ok ? parseVideoList(await res.json()) : null;
    if (!list || JSON.stringify(list) === JSON.stringify(current)) return;
    writeJson(defaultStore, StorageKeys.videos, list);
    setVideoList(list);
  } catch {
    /* offline: keep showing the last list */
  }
}

/** The current list; checks for new videos each time a screen using it opens. */
export function useVideos(): VideoList {
  useEffect(() => {
    void refreshVideos();
  }, []);
  return useSyncExternalStore(subscribe, () => current);
}

const subscribeOnline = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
};

export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine);
}
