import { challengeById, CHALLENGES } from '../data/challenges';
import { SHOP_IDS } from '../data/shops';
import { STICKER_BY_ID } from '../data/stickers';
import type { ShopId } from '../data/types';
import { MAX_STICKERS, tidy, type Placed, type Scene } from '../engine/scene';

/**
 * One child's save, kept by the hub through `sdk.progress`:
 * each shop as they left it, their album of saved creations, and the challenges they have finished.
 */
export interface Creation {
  id: number;
  shop: ShopId;
  /** When it was saved. */
  at: number;
  stickers: Scene;
}
export interface StudioSave {
  v: 1;
  /** null until the shop is opened for the first time. */
  shops: Record<ShopId, Scene | null>;
  /** The shop "Continue decorating" opens. */
  last: ShopId | null;
  album: Creation[];
  /** Finished challenges. Stars are worked out from these, so they can never disagree. */
  done: string[];
  /** The challenge being tried now, if any. */
  challenge: string | null;
  /** The snap helper. On until it is switched off. */
  snap: boolean;
}
export const ALBUM_MAX = 24;

export const emptySave = (): StudioSave => ({ v: 1, shops: { burger: null, bakery: null, candy: null, fashion: null }, last: null, album: [], done: [], challenge: null, snap: true });

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isShop = (v: unknown): v is ShopId => SHOP_IDS.includes(v as ShopId);

function readScene(raw: unknown): Scene | null {
  if (!Array.isArray(raw)) return null;
  const out: Placed[] = [];
  const used = new Set<number>();
  for (const s of raw as Partial<Placed>[]) {
    if (!s || typeof s.id !== 'string' || !STICKER_BY_ID.has(s.id) || !num(s.x) || !num(s.y)) continue;
    let uid = num(s.uid) && s.uid > 0 ? Math.floor(s.uid) : 1;
    while (used.has(uid)) uid++;
    used.add(uid);
    out.push(tidy({ uid, id: s.id, x: s.x, y: s.y, k: num(s.k) ? s.k : 1, r: num(s.r) ? s.r : 0, f: s.f === true }));
  }
  return out.slice(0, MAX_STICKERS);
}

/** Reads whatever is stored, keeping everything that makes sense and never throwing. */
export function readSave(raw: unknown): StudioSave {
  const save = emptySave();
  if (!raw || typeof raw !== 'object') return save;
  const r = raw as Partial<Record<keyof StudioSave, unknown>>;
  const shops = (r.shops && typeof r.shops === 'object' ? r.shops : {}) as Record<string, unknown>;
  for (const id of SHOP_IDS) save.shops[id] = readScene(shops[id]);
  if (isShop(r.last)) save.last = r.last;
  if (Array.isArray(r.album)) {
    const ids = new Set<number>();
    for (const c of r.album as Partial<Creation>[]) {
      const stickers = c && isShop(c.shop) ? readScene(c.stickers) : null;
      if (!stickers || !num(c.id) || ids.has(c.id)) continue;
      ids.add(c.id);
      save.album.push({ id: c.id, shop: c.shop!, at: num(c.at) ? c.at : 0, stickers });
    }
  }
  if (Array.isArray(r.done)) save.done = CHALLENGES.filter((c) => (r.done as unknown[]).includes(c.id)).map((c) => c.id);
  if (typeof r.challenge === 'string' && challengeById(r.challenge)) save.challenge = r.challenge;
  save.snap = r.snap !== false;
  return save;
}

export const starsOf = (s: StudioSave): number => s.done.reduce((n, id) => n + (challengeById(id)?.stars ?? 0), 0);

export const keepScene = (s: StudioSave, shop: ShopId, scene: Scene): StudioSave => ({ ...s, last: shop, shops: { ...s.shops, [shop]: scene } });

const key = (scene: Scene) => JSON.stringify(scene.map(({ uid: _, ...rest }) => rest));
/** The saved creation that looks exactly like this shop does now, if there is one. */
export const savedAs = (s: StudioSave, shop: ShopId): Creation | undefined => {
  const scene = s.shops[shop];
  if (!scene) return undefined;
  const k = key(scene);
  return s.album.find((c) => c.shop === shop && key(c.stickers) === k);
};

export type AlbumResult = { save: StudioSave; result: 'saved' | 'already' | 'full' };
/** Puts a copy of the shop in the album, newest first. Later decorating never changes the copy. */
export function saveCreation(s: StudioSave, shop: ShopId, at: number): AlbumResult {
  const scene = s.shops[shop];
  if (!scene || savedAs(s, shop)) return { save: s, result: 'already' };
  if (s.album.length >= ALBUM_MAX) return { save: s, result: 'full' };
  const id = s.album.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  return { save: { ...s, album: [{ id, shop, at, stickers: scene }, ...s.album] }, result: 'saved' };
}
export const deleteCreation = (s: StudioSave, id: number): StudioSave => ({ ...s, album: s.album.filter((c) => c.id !== id) });

export const finishChallenge = (s: StudioSave, id: string): StudioSave => ({
  ...s,
  challenge: s.challenge === id ? null : s.challenge,
  done: s.done.includes(id) || !challengeById(id) ? s.done : [...s.done, id],
});
