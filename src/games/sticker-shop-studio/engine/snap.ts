import { artOf } from '../art';
import { iso, type Pt } from '../art/kit';
import { RAIL, ROOM_SHELVES, shapeOf, topsOf, type Rect, type Shape, type Top } from '../data/shapes';
import { onLeftWall, STICKER_BY_ID } from '../data/stickers';
import type { ShopId } from '../data/types';
import type { Point } from './gesture';
import { tidy, type Placed, type Scene } from './scene';

/**
 * The snap helper: a gentle magnet that puts things where they look right.
 *
 * - Little things land on counters, tables, shelves and seats, and animals on seats
 * - Dresses hook onto the clothes rail
 * - Furniture stays on the floor, goes flat against a wall, and lines up with its neighbours
 * - Signs and shelves turn to face along their wall, stay on it, and line up with each other
 *
 * It only ever moves a sticker by `reach`, always starting from where the finger really is, so pulling
 * a little further lets go. Pure functions in scene units; the stage draws the guides.
 */
const FLOOR = 500;
const WALL = 480;
const C30 = Math.cos(Math.PI / 6);
/** Lining up is a much lighter tug than landing on something. */
const LINE_UP = 0.45;
/** Once snapped, it holds on a little longer, so it never flickers on the edge. */
const HOLD = 1.4;
/** Neighbours further away than this are not worth lining up with. */
const NEAR = 380;

export interface Guides {
  /** The surface being landed on. */
  area: Point[] | null;
  lines: [Point, Point][];
}
export interface Snap {
  x: number;
  y: number;
  f: boolean;
  /** What it is holding on to. Pass this back in on the next move. */
  held: readonly string[];
  /** It should be drawn on top of this sticker. */
  over: number | null;
  guides: Guides;
}

const room = (x: number, y: number, z = 0): Point => {
  const [a, b] = iso(x, y, z);
  return { x: 500 + a, y: 600 + b };
};
/** Where a point stands on the floor, in room units along the right wall (x) and the left wall (y). */
const onFloor = (p: Point) => {
  const a = (p.x - 500) / C30;
  const b = (p.y - 600) * 2;
  return { x: (a + b) / 2, y: (b - a) / 2 };
};
/** Where a point of the sticker's own drawing is in the scene. */
export function spotOf(s: Placed, [x, y]: Pt): Point {
  const art = artOf(s.id, s.f);
  const a = (s.r * Math.PI) / 180;
  const px = ((s.f ? -x : x) + art.ox) * s.k;
  const py = (y + art.oy) * s.k;
  return { x: s.x + px * Math.cos(a) - py * Math.sin(a), y: s.y + px * Math.sin(a) + py * Math.cos(a) };
}
const middleOf = (r: Rect): Pt => iso(r.x + r.w / 2, r.y + r.d / 2);
const baseOf = (s: Placed, foot?: Rect) => spotOf(s, foot ? middleOf(foot) : [0, 0]);

/** The nearest point of a convex shape, which may be squashed down to a line or a dot. */
export function nearest(poly: readonly Point[], p: Point): Point {
  let best = poly[0];
  let far = Infinity;
  let left = false;
  let right = false;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const side = dx * (p.y - a.y) - dy * (p.x - a.x);
    if (side > 1e-6) left = true;
    if (side < -1e-6) right = true;
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const q = { x: a.x + dx * t, y: a.y + dy * t };
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < far) {
      far = d;
      best = q;
    }
  });
  return left !== right ? p : best;
}

/** Half the floor a sticker covers, along the room's two directions. */
function halfOf(s: Placed, foot: Rect | undefined, round: number): readonly [number, number] {
  if (!foot) return [round * artOf(s.id, s.f).w * s.k, round * artOf(s.id, s.f).w * s.k];
  const h = [(foot.w * s.k) / 2, (foot.d * s.k) / 2] as const;
  return s.f ? [h[1], h[0]] : h;
}

const rectPoly = (x0: number, y0: number, x1: number, y1: number, z: number): Pt[] => [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)];
/** A surface's outline, drawn in by a margin so things don't hang over its edge. */
function topPoly(top: Top, mx = 0, my = 0): Pt[] {
  if ('oval' in top) {
    const [y, rx, ry] = top.oval;
    const s = Math.max(0, 1 - mx / rx);
    return Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8) * rx * s, y + Math.sin((i * Math.PI) / 8) * ry * s] as const);
  }
  const { x, y, w, d } = top.rect;
  const a = Math.min(mx, w / 2);
  const b = Math.min(my, d / 2);
  return rectPoly(x + a, y + b, x + w - a, y + d - b, top.z);
}

interface Surface {
  key: string;
  /** The sticker it belongs to, or null for the room's own shelves. */
  uid: number | null;
  order: number;
  outline: Point[];
  /** Where the middle of something this big may go. */
  land: Point[];
  /** How strongly it pulls, at most. Low things pull less, so there is room to stand in front of them. */
  pull: number;
}

const upright = (s: Placed) => Math.abs(s.r) < 0.5;

/** Every surface this sticker could be put on. */
function surfacesFor(shop: ShopId, scene: Scene, me: Placed, shape: Shape): Surface[] {
  const out: Surface[] = [];
  if (shape.how === 'hook') {
    scene.forEach((s, order) => {
      if (s.id !== RAIL.id || s.uid === me.uid || !upright(s)) return;
      const line = [spotOf(s, iso(0, 0, RAIL.z)), spotOf(s, iso(RAIL.w, 0, RAIL.z))];
      const land = [spotOf(s, iso(8, 0, RAIL.z)), spotOf(s, iso(RAIL.w - 8, 0, RAIL.z))];
      out.push({ key: `rail:${s.uid}`, uid: s.uid, order, outline: line, land, pull: Infinity });
    });
    return out;
  }
  if (shape.how !== 'stand' || shape.on === 'floor') return out;
  const [hx, hy] = halfOf(me, shape.foot, 0.25);
  if (shape.on === 'tops')
    (ROOM_SHELVES[shop] ?? []).forEach(({ from, to, z }, i) => {
      // These sit inside an alcove, so the whole width has to fit, not just the base.
      const m = Math.min(hx * 1.9, (to - from) / 2);
      out.push({ key: `room:${i}`, uid: null, order: -1, outline: [room(from, 0, z), room(to, 0, z)], land: [room(from + m, 0, z), room(to - m, 0, z)], pull: Infinity });
    });
  scene.forEach((s, order) => {
    if (s.uid === me.uid || !upright(s)) return;
    topsOf(s.id).forEach((top, i) => {
      if (shape.on === 'seats' && !top.seat) return;
      const [mx, my] = s.f ? [hy / s.k, hx / s.k] : [hx / s.k, hy / s.k];
      const long = 'oval' in top ? top.oval[1] * 2 : Math.max(top.rect.w, top.rect.d);
      // Far too big for it: a cake stand does not belong on a stool.
      if (Math.max(mx, my) * 2 > long * 1.45) return;
      const high = shapeOf(s.id).how === 'wall' ? Infinity : ('oval' in top ? -top.oval[0] : top.z) * s.k;
      out.push({ key: `top:${s.uid}:${i}`, uid: s.uid, order, outline: topPoly(top).map((p) => spotOf(s, p)), land: topPoly(top, mx, my).map((p) => spotOf(s, p)), pull: high * 0.55 });
    });
  });
  return out;
}

/** The surface something is standing on already, if any. */
function restingOn(surfaces: readonly Surface[], base: Point): Surface | null {
  let on: Surface | null = null;
  for (const s of surfaces) {
    const n = nearest(s.outline, base);
    if (Math.hypot(n.x - base.x, n.y - base.y) < 2 && (!on || s.order > on.order)) on = s;
  }
  return on;
}

interface Mark {
  key: string;
  /** The place along the axis, and the part of the moving sticker that goes there (0 = its middle). */
  at: number;
  part: number;
  /** How far the guide line should reach along the other axis. */
  span: readonly [number, number];
}
/** The closest mark along one axis, or null when none is near enough. */
function lineUp(v: number, marks: readonly Mark[], reach: number, held: readonly string[]) {
  let best: { mark: Mark; to: number } | null = null;
  let near = 1;
  for (const mark of marks) {
    const to = mark.at - mark.part;
    const d = Math.abs(v - to) / (reach * (held.includes(mark.key) ? HOLD : 1));
    if (d < near) {
      near = d;
      best = { mark, to };
    }
  }
  return best;
}

const groupOf = (id: string) => {
  const { cat } = STICKER_BY_ID.get(id)!;
  return cat === 'equipment' ? 'furniture' : cat;
};

export type Snapper = (at: Pick<Placed, 'x' | 'y'>, reach: number, held?: readonly string[]) => Snap;

/**
 * Gets ready to move one sticker. Everything about its neighbours is worked out here, once, so each
 * finger movement only has a few numbers to compare.
 */
export function snapper(shop: ShopId, scene: Scene, me: Placed): Snapper {
  const shape = shapeOf(me.id);
  const none = (at: Point, f = me.f): Snap => ({ x: at.x, y: at.y, f, held: [], over: null, guides: { area: null, lines: [] } });
  if (shape.how === 'free') return (at) => none(at);
  if (shape.how === 'wall') return wallSnapper(scene, me, shape, none);

  const foot = shape.how === 'stand' ? shape.foot : undefined;
  const surfaces = surfacesFor(shop, scene, me, shape);
  const others = scene.flatMap((s, order) => {
    const o = shapeOf(s.id);
    if (s.uid === me.uid || o.how !== 'stand') return [];
    const base = baseOf(s, o.foot);
    const on = o.on === 'floor' ? null : restingOn(surfacesFor(shop, scene, s, o), base);
    return [{ s, order, base, on: on?.key ?? null, foot: upright(s) ? o.foot : undefined, half: halfOf(s, o.foot, 0.15) }];
  });
  const start = shape.how === 'hook' ? spotOf(me, [0, shape.y]) : baseOf(me, foot);
  const off = { x: start.x - me.x, y: start.y - me.y };
  const half = halfOf(me, foot, 0.15);
  const stay = rectPoly(Math.min(half[0], 250), Math.min(half[1], 250), Math.max(FLOOR - half[0], 250), Math.max(FLOOR - half[1], 250), 0).map(([x, y]) => ({ x: 500 + x, y: 600 + y }));
  const square = !!foot && upright(me);
  const flat = groupOf(me.id) === 'decor' || groupOf(me.id) === 'signs';

  return (at, reach, held = []) => {
    const raw = { x: at.x + off.x, y: at.y + off.y };
    const keys: string[] = [];
    let p: Point = raw;

    // 1. Land on something?
    let on: Surface | null = null;
    let near = 1;
    for (const s of surfaces) {
      const n = nearest(s.land, raw);
      const d = Math.hypot(n.x - raw.x, n.y - raw.y) / (Math.min(reach, s.pull) * (held.includes(s.key) ? HOLD : 1));
      // When it is right over several, the one in front wins.
      if (d < near || (d === near && d === 0 && on && s.order > on.order)) {
        near = d;
        on = s;
        p = n;
      }
    }
    if (shape.how === 'hook' && !on) return none(at);
    // 2. If not, stay on the floor
    if (on) keys.push(on.key);
    else {
      const n = nearest(stay, raw);
      const d = Math.hypot(n.x - raw.x, n.y - raw.y);
      if (d > reach * (held.includes('floor') ? HOLD : 1)) return none(at);
      if (d > 0.01) keys.push('floor');
      p = n;
    }

    // 3. Line up with the neighbours on the same surface, and furniture with the walls
    const lines: [Point, Point][] = [];
    let over = on?.uid ?? null;
    if (shape.how === 'stand' && upright(me)) {
      const lift = on ? 1 : 0;
      const here = onFloor(p);
      const marks: [Mark[], Mark[]] = [[], []];
      if (square && !lift && !flat) {
        marks[0].push({ key: 'wall-left', at: 0, part: -half[0], span: [here.y - half[1], here.y + half[1]] });
        marks[1].push({ key: 'wall-right', at: 0, part: -half[1], span: [here.x - half[0], here.x + half[0]] });
      }
      let top = on ? on.order : -1;
      for (const o of others) {
        if (o.on !== (on?.key ?? null)) continue;
        if (on && o.base.y < p.y && o.order > top) {
          top = o.order;
          over = o.s.uid;
        }
        if (!lift && groupOf(o.s.id) !== groupOf(me.id)) continue;
        if (Math.hypot(o.base.x - p.x, o.base.y - p.y) > NEAR) continue;
        const there = onFloor(o.base);
        const mid = [here.x, here.y];
        const omid = [there.x, there.y];
        for (const a of [0, 1] as const) {
          const b = a ? 0 : 1;
          const span = [Math.min(mid[b] - half[b], omid[b] - o.half[b]), Math.max(mid[b] + half[b], omid[b] + o.half[b])] as const;
          const add = (name: string, to: number, part: number) => marks[a].push({ key: `${a}${name}:${o.s.uid}`, at: to, part, span });
          if (square && o.foot && !lift) {
            add('low', omid[a] - o.half[a], -half[a]);
            add('high', omid[a] + o.half[a], half[a]);
            // Side by side, when they really are beside each other
            if (Math.abs(mid[b] - omid[b]) < half[b] + o.half[b]) {
              add('after', omid[a] + o.half[a], -half[a]);
              add('before', omid[a] - o.half[a], half[a]);
            }
          } else add('mid', omid[a], 0);
        }
      }
      const fits = (q: Point) => {
        const n = nearest(on ? on.land : stay, q);
        return Math.hypot(n.x - q.x, n.y - q.y) < 1;
      };
      for (const a of [0, 1] as const) {
        const now = onFloor(p);
        const hit = lineUp(a ? now.y : now.x, marks[a], reach * LINE_UP, held);
        if (!hit) continue;
        const q = a ? room(now.x, hit.to) : room(hit.to, now.y);
        if (!fits(q)) continue;
        p = q;
        keys.push(hit.mark.key);
        const [s0, s1] = hit.mark.span;
        const v = hit.mark.at;
        lines.push(a ? [room(s0, v), room(s1, v)] : [room(v, s0), room(v, s1)]);
      }
    }
    return { x: p.x - off.x, y: p.y - off.y, f: me.f, held: keys, over, guides: { area: on?.outline ?? null, lines } };
  };
}

function wallSnapper(scene: Scene, me: Placed, shape: Extract<Shape, { how: 'wall' }>, none: (at: Point, f?: boolean) => Snap): Snapper {
  if (!upright(me)) return (at) => none(at);
  const spanOf = (s: Placed, sh: { w: number; lo: number; hi: number }) => {
    const corner = spotOf(s, [0, 0]);
    const u = ((corner.x - 500) * (s.f ? -1 : 1)) / C30;
    const z = 600 + u / 2 - corner.y;
    return { u: [u, u + (sh.w * s.k) / 2, u + sh.w * s.k], z: [z + sh.lo * s.k, z + ((sh.lo + sh.hi) / 2) * s.k, z + sh.hi * s.k] };
  };
  const others = scene.flatMap((s) => {
    const o = shapeOf(s.id);
    if (s.uid === me.uid || o.how !== 'wall' || !upright(s) || s.f !== onLeftWall(s.x, s.y)) return [];
    return [{ s, ...spanOf(s, o) }];
  });
  // A sign that lies along its wall keeps doing so on the other wall. One turned the "wrong" way on purpose is left alone.
  const follows = me.f === onLeftWall(me.x, me.y);

  return (at, reach, held = []) => {
    if (!follows) return none(at);
    const f = onLeftWall(at.x, at.y);
    const s = { ...me, ...at, f };
    const span = spanOf(s, shape);
    const keys: string[] = [];
    const keep = (v: readonly number[], max: number) => (v[2] - v[0] > max ? 0 : Math.max(0, -v[0]) - Math.max(0, v[2] - max));
    let du = keep(span.u, FLOOR);
    let dz = keep(span.z, WALL);
    const move = () => ({ x: (f ? -1 : 1) * du * C30, y: du / 2 - dz });
    const m = move();
    if (Math.hypot(m.x, m.y) > reach * (held.includes('wall') ? HOLD : 1)) return none(at, f);
    if (du || dz) keys.push('wall');

    const lines: [Point, Point][] = [];
    const place = (u: number, z: number) => (f ? room(0, u, z) : room(u, 0, z));
    const near = others.filter((o) => o.s.f === f);
    const marks = (axis: 'u' | 'z', other: 'u' | 'z') =>
      near.flatMap((o) => [0, 1, 2].map((i): Mark => ({ key: `${axis}${i}:${o.s.uid}`, at: o[axis][i], part: span[axis][i] - span[axis][1], span: [Math.min(o[other][0], span[other][0]), Math.max(o[other][2], span[other][2])] })));
    const z = lineUp(span.z[1] + dz, marks('z', 'u'), reach * LINE_UP, held);
    if (z && !keep(span.z.map((v) => v + z.to - span.z[1]), WALL)) {
      dz = z.to - span.z[1];
      keys.push(z.mark.key);
      lines.push([place(z.mark.span[0], z.mark.at), place(z.mark.span[1], z.mark.at)]);
    }
    const u = lineUp(span.u[1] + du, marks('u', 'z'), reach * LINE_UP, held);
    if (u && !keep(span.u.map((v) => v + u.to - span.u[1]), FLOOR)) {
      du = u.to - span.u[1];
      keys.push(u.mark.key);
      lines.push([place(u.mark.at, u.mark.span[0]), place(u.mark.at, u.mark.span[1])]);
    }
    const d = move();
    return { x: at.x + d.x, y: at.y + d.y, f, held: keys, over: null, guides: { area: null, lines } };
  };
}

/** A new size that keeps a standing sticker's feet where they are. */
export function growFromFeet(s: Placed, k: number): Placed {
  const shape = shapeOf(s.id);
  const next = tidy({ ...s, k });
  if (shape.how !== 'stand') return next;
  const a = baseOf(s, shape.foot);
  const b = baseOf(next, shape.foot);
  return { ...next, x: s.x + a.x - b.x, y: s.y + a.y - b.y };
}
