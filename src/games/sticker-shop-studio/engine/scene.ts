/** A decorated shop is a list of stickers, bottom layer first. Every change returns a new list. */
export interface Placed {
  /** Unique within its shop. */
  uid: number;
  /** Which sticker it is. */
  id: string;
  /** Middle of the sticker, in scene units. */
  x: number;
  y: number;
  /** Size (1 = as drawn). */
  k: number;
  /** Turn, in degrees clockwise. */
  r: number;
  /** Mirrored, to face the other way. */
  f: boolean;
}
export type Scene = readonly Placed[];
export type SizeOf = (id: string) => { w: number; h: number };

export const MIN_SIZE = 0.35;
export const MAX_SIZE = 3;
export const MAX_STICKERS = 120;
/** The middle of a sticker always stays inside these edges, so none can be lost off the page. */
export const EDGE = { x0: 50, x1: 950, y0: 110, y1: 1140 } as const;

const round = (v: number, p: number) => Math.round(v * p) / p;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Rounds and limits a sticker's numbers. Scenes only ever hold tidy stickers, so saves restore exactly. */
export function tidy(s: Placed): Placed {
  const r = ((round(s.r, 10) % 360) + 360) % 360;
  return { ...s, x: round(clamp(s.x, EDGE.x0, EDGE.x1), 10), y: round(clamp(s.y, EDGE.y0, EDGE.y1), 10), k: round(clamp(s.k, MIN_SIZE, MAX_SIZE), 1000), r: r > 180 ? round(r - 360, 10) : r };
}

export const find = (scene: Scene, uid: number | null) => scene.find((s) => s.uid === uid);
const nextUid = (scene: Scene) => scene.reduce((m, s) => Math.max(m, s.uid), 0) + 1;

/** Adds a sticker on top. Returns the same scene if the shop is full. */
export function add(scene: Scene, s: Omit<Placed, 'uid'>): Scene {
  return scene.length >= MAX_STICKERS ? scene : [...scene, tidy({ ...s, uid: nextUid(scene) })];
}

/** Changes where a sticker is, its size, turn or mirror. Returns the same scene if nothing changed. */
export function change(scene: Scene, uid: number, patch: Partial<Omit<Placed, 'uid' | 'id'>>): Scene {
  const was = find(scene, uid);
  if (!was) return scene;
  const now = tidy({ ...was, ...patch });
  return (['x', 'y', 'k', 'r', 'f'] as const).every((key) => now[key] === was[key]) ? scene : scene.map((s) => (s.uid === uid ? now : s));
}

export const remove = (scene: Scene, uid: number): Scene => (find(scene, uid) ? scene.filter((s) => s.uid !== uid) : scene);

/** Copies a sticker, a little to one side and on top. */
export function duplicate(scene: Scene, uid: number): Scene {
  const s = find(scene, uid);
  if (!s) return scene;
  const { uid: _, ...rest } = s;
  return add(scene, { ...rest, x: s.x + (s.x > 860 ? -46 : 46), y: s.y + (s.y > 1060 ? -30 : 30) });
}

/** Makes sure a sticker is drawn on top of another, right after it, when it is not already. */
export function raise(scene: Scene, uid: number, over: number): Scene {
  const at = scene.findIndex((s) => s.uid === uid);
  const below = scene.findIndex((s) => s.uid === over);
  if (at < 0 || below < 0 || at > below) return scene;
  return [...scene.slice(0, at), ...scene.slice(at + 1, below + 1), scene[at], ...scene.slice(below + 1)];
}

function box(s: Placed, size: SizeOf) {
  const { w, h } = size(s.id);
  const a = (s.r * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const n = Math.abs(Math.sin(a));
  return { x: ((w * c + h * n) / 2) * s.k, y: ((w * n + h * c) / 2) * s.k };
}
const touching = (a: Placed, b: Placed, size: SizeOf) => {
  const p = box(a, size);
  const q = box(b, size);
  return Math.abs(a.x - b.x) < p.x + q.x && Math.abs(a.y - b.y) < p.y + q.y;
};

/**
 * One layer forward (1) or back (-1). It steps past the next sticker it actually touches, so every
 * tap makes a difference you can see. Returns the same scene when there is nothing to pass.
 */
export function reorder(scene: Scene, uid: number, dir: 1 | -1, size: SizeOf): Scene {
  const at = scene.findIndex((s) => s.uid === uid);
  if (at < 0) return scene;
  for (let i = at + dir; i >= 0 && i < scene.length; i += dir)
    if (touching(scene[at], scene[i], size)) {
      const next = scene.filter((s) => s.uid !== uid);
      next.splice(i, 0, scene[at]);
      return next;
    }
  return scene;
}
