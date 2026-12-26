import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { artOf, roomUrl, VIEW } from '../art';
import { ROOM_H, ROOM_W } from '../art/rooms';
import { STICKER_BY_ID } from '../data/stickers';
import type { ShopId } from '../data/types';
import { clampLook, distanceTo, drag, handle, hitTest, pinch, zoomAt, type Look, type Point } from '../engine/gesture';
import { change, find, raise, tidy, type Placed, type Scene } from '../engine/scene';
import { snapper, type Guides, type Snap, type Snapper } from '../engine/snap';
import { Icon } from './icons';

/**
 * The shop on screen, and every finger on it.
 *
 * One element listens for all touches and works out which sticker is under the finger from the
 * sticker's real outline. While something is moving, only that sticker's own style changes; the scene
 * (and the save) is updated once, when the finger lifts. That is what keeps it smooth on phones.
 *
 * With the snap helper on, a dragged sticker is drawn where it will land, with a glow on what it is
 * landing on. The finger's own position is always kept, so pulling a little further lets go.
 *
 * One finger: tap to pick, drag to move, corner handle to resize and turn. Two fingers: resize and
 * turn the picked sticker, or look closer at the shop if nothing is picked.
 */
export interface StageHandle {
  /** Screen position to scene units, or null when it is not over the stage. */
  toScene(clientX: number, clientY: number): Point | null;
  /** The middle of what is showing, in scene units. */
  middle(): Point;
  /** Pixels per scene unit right now. */
  scale(): number;
  /** Settle anything in mid-air where it is. */
  finish(): void;
  /** Where a sticker held over the shop would settle, in the scene and on screen. Shows the guides. */
  hover(s: Placed): { spot: Placed; px: Point };
  /** The sticker from the tray has gone: put the guides away. */
  leave(): void;
  zoom(): void;
}
interface Props {
  ref?: Ref<StageHandle>;
  shop: ShopId;
  scene: Scene;
  selected: number | null;
  /** The newest sticker gets a little landing bounce. */
  fresh: number | null;
  /** Is the snap helper on? */
  snap: boolean;
  onSelect: (uid: number | null) => void;
  onChange: (scene: Scene) => void;
  onLift?: () => void;
  onSnap?: () => void;
  onZoomed?: (zoomed: boolean) => void;
}

const polysOf = (id: string, flip: boolean) => artOf(id, flip).polys;
const place = (s: Placed, w: number, h: number) => `translate(${s.x - w / 2}px, ${s.y - h / 2}px) rotate(${s.r}deg) scale(${s.k})`;
/** Finger movement that still counts as a tap, in pixels. */
const TAP = 6;
/** How far outside a sticker a finger may land, in pixels. */
const SLOP = 14;
/** How far the snap helper may move a sticker: pixels, then its limits in scene units. */
const REACH = { px: 18, min: 14, max: 40 };
const NOTHING: readonly string[] = [];
const line = (points: readonly Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;

const StickerImage = memo(function StickerImage({ s, fresh }: { s: Placed; fresh: boolean }) {
  const { url, w, h } = artOf(s.id, s.f);
  return (
    <span className="sss-sticker" data-uid={s.uid} data-sticker={s.id} style={{ width: w, height: h, transform: place(s, w, h) }}>
      <img className={fresh ? 'is-fresh' : undefined} src={url} width={w} height={h} alt={STICKER_BY_ID.get(s.id)!.name} draggable={false} />
    </span>
  );
});

type Mode =
  | { kind: 'drag'; from: Placed; a: Point; on: Placed | null; moved: boolean; px: Point }
  | { kind: 'handle'; from: Placed; a: Point }
  | { kind: 'pinch'; from: Placed; ids: [number, number]; a: Point; b: Point }
  | { kind: 'pan'; look: Look; px: Point; moved: boolean }
  | { kind: 'look'; look: Look; ids: [number, number]; a: Point; b: Point };

export function Stage({ ref, shop, scene, selected, fresh, snap, onSelect, onChange, onLift, onSnap, onZoomed }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 360, h: 420 });
  const [look, setLook] = useState<Look>({ z: 1, x: 0, y: 0 });
  const fingers = useRef(new Map<number, Point>());
  const mode = useRef<Mode | null>(null);
  const live = useRef<Placed | null>(null);
  const liveLook = useRef(look);
  const area = useRef<SVGPathElement>(null);
  const lines = useRef<SVGPathElement>(null);
  /** The snap helper at work: for which sticker, and what it is holding on to. */
  const magnet = useRef<{ of: Placed; to: Snapper; last: Snap | null } | null>(null);
  const fit = Math.min(box.w / VIEW.w, box.h / VIEW.h);
  // Handlers read the latest values from here, so they never go stale mid-gesture.
  const now = useRef({ shop, scene, selected, box, fit, snap, onSelect, onChange, onLift, onSnap });
  now.current = { shop, scene, selected, box, fit, snap, onSelect, onChange, onLift, onSnap };

  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => {
      if (el.clientWidth && el.clientHeight) setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Where scene unit (0, 0) sits inside the stage, and the scale, for a given look. */
  const camera = useCallback((l: Look) => {
    const { box: b, fit: f } = now.current;
    const u = f * l.z;
    return { u, x: b.w / 2 + l.x - (VIEW.x + VIEW.w / 2) * u, y: b.h / 2 + l.y - (VIEW.y + VIEW.h / 2) * u };
  }, []);
  const toScene = useCallback(
    (p: Point): Point => {
      const r = root.current!.getBoundingClientRect();
      const c = camera(liveLook.current);
      return { x: (p.x - r.left - c.x) / c.u, y: (p.y - r.top - c.y) / c.u };
    },
    [camera],
  );

  const drawFrame = useCallback(
    (s: Placed | null | undefined) => {
      const el = frame.current;
      if (!el || !s) return;
      const c = camera(liveLook.current);
      const { w, h } = artOf(s.id, s.f);
      const fw = Math.max(48, w * s.k * c.u + 8);
      const fh = Math.max(48, h * s.k * c.u + 8);
      el.style.width = `${fw}px`;
      el.style.height = `${fh}px`;
      el.style.transform = `translate(${c.x + s.x * c.u - fw / 2}px, ${c.y + s.y * c.u - fh / 2}px) rotate(${s.r}deg)`;
    },
    [camera],
  );
  const drawLook = useCallback(
    (l: Look) => {
      liveLook.current = l;
      const c = camera(l);
      layer.current!.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.u})`;
      drawFrame(live.current ?? find(now.current.scene, now.current.selected));
    },
    [camera, drawFrame],
  );
  const drawLive = useCallback(
    (spot: Pick<Placed, 'x' | 'y' | 'k' | 'r'> & { f?: boolean }, over: number | null = null) => {
      const was = live.current!;
      const s = tidy({ ...was, ...spot });
      live.current = s;
      const el = layer.current!.querySelector<HTMLElement>(`[data-uid="${s.uid}"]`);
      const { url, w, h } = artOf(s.id, s.f);
      if (el) {
        el.style.transform = place(s, w, h);
        if (s.f !== was.f) el.querySelector('img')!.src = url;
        const { scene: sc } = now.current;
        el.style.zIndex = over !== null && raise(sc, s.uid, over) !== sc ? '1' : '';
      }
      drawFrame(s);
    },
    [drawFrame],
  );

  const guide = useCallback((g: Guides | null) => {
    area.current?.setAttribute('d', g?.area ? `${line(g.area)}Z` : '');
    lines.current?.setAttribute('d', g ? g.lines.map(line).join('') : '');
  }, []);
  /** Lets the snap helper settle a sticker that is being held at `s`, picked up as it was in `from`. */
  const attract = useCallback(
    (s: Placed, from: Placed): Snap | null => {
      const { shop: here, scene: sc, snap: on } = now.current;
      if (!on) return null;
      let m = magnet.current;
      if (!m || m.of.uid !== s.uid || m.of.id !== s.id) magnet.current = m = { of: s, to: snapper(here, sc, from), last: null };
      const held = m.last?.held ?? NOTHING;
      const { px, min, max } = REACH;
      const next = m.to(s, Math.min(max, Math.max(min, px / camera(liveLook.current).u)), held);
      if (next.held.some((key) => !held.includes(key))) now.current.onSnap?.();
      m.last = next;
      guide(next.guides);
      return next;
    },
    [camera, guide],
  );
  const release = useCallback(() => {
    magnet.current = null;
    guide(null);
  }, [guide]);

  // After React has drawn, line the camera and the frame up with the current state.
  useLayoutEffect(() => {
    const l = clampLook(look, box.w, box.h);
    drawLook(mode.current && (mode.current.kind === 'pan' || mode.current.kind === 'look') ? liveLook.current : l);
  });

  const lift = useCallback((on: boolean) => root.current?.classList.toggle('is-moving', on), []);
  const begin = useCallback((s: Placed) => {
    live.current = s;
  }, []);
  /** Ends whatever is happening and keeps the result. */
  const settle = useCallback(() => {
    const m = mode.current;
    mode.current = null;
    lift(false);
    if (m && (m.kind === 'pan' || m.kind === 'look')) {
      setLook(liveLook.current);
      return;
    }
    const s = live.current;
    const over = magnet.current?.last?.over ?? null;
    live.current = null;
    release();
    if (!s || !m) return;
    const el = layer.current?.querySelector<HTMLElement>(`[data-uid="${s.uid}"]`);
    if (el) el.style.zIndex = '';
    const { scene: sc, onChange: commit } = now.current;
    let next = change(sc, s.uid, s);
    if (over !== null) next = raise(next, s.uid, over);
    if (next !== sc) commit(next);
  }, [lift, release]);

  const stagePoint = (p: Point): Point => {
    const r = root.current!.getBoundingClientRect();
    return { x: p.x - r.left - r.width / 2, y: p.y - r.top - r.height / 2 };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button > 0 || fingers.current.size >= 2) return;
    const px = { x: e.clientX, y: e.clientY };
    fingers.current.set(e.pointerId, px);
    try {
      root.current!.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone, or made by a test */
    }
    const { scene: sc, selected: sel, onSelect: pick } = now.current;
    const at = toScene(px);
    const picked = find(sc, sel);

    if (fingers.current.size === 2) {
      const [i, j] = [...fingers.current.keys()] as [number, number];
      const [p, q] = [fingers.current.get(i)!, fingers.current.get(j)!];
      const m = mode.current;
      const slop = SLOP / camera(liveLook.current).u;
      // Something already on the move is resized. Otherwise it is the picked sticker, or one with both
      // fingers on it; two fingers anywhere else look closer at the shop.
      const moving = (m?.kind === 'drag' && m.moved) || m?.kind === 'handle' ? live.current : null;
      const under = m?.kind === 'drag' && distanceTo(m.from, at, polysOf) <= slop ? m.from : null;
      const target = moving ?? picked ?? under;
      live.current = null;
      release();
      if (target) {
        begin(target);
        if (sel !== target.uid) pick(target.uid);
        lift(true);
        mode.current = { kind: 'pinch', from: target, ids: [i, j], a: toScene(p), b: toScene(q) };
      } else mode.current = { kind: 'look', look: liveLook.current, ids: [i, j], a: stagePoint(p), b: stagePoint(q) };
      return;
    }
    if (picked && (e.target as Element).closest?.('[data-handle]')) {
      begin(picked);
      lift(true);
      mode.current = { kind: 'handle', from: picked, a: at };
      return;
    }
    const slop = SLOP / camera(liveLook.current).u;
    const on = hitTest(sc, at, polysOf, slop);
    // The picked sticker is the one that moves, even when something is stuck on top of it.
    const target = picked && distanceTo(picked, at, polysOf) <= slop ? picked : on;
    if (target) {
      begin(target);
      mode.current = { kind: 'drag', from: target, a: at, on, moved: false, px };
    } else mode.current = { kind: 'pan', look: liveLook.current, px, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    const px = { x: e.clientX, y: e.clientY };
    fingers.current.set(e.pointerId, px);
    const m = mode.current;
    if (!m) return;
    if (m.kind === 'drag') {
      if (!m.moved) {
        if (Math.hypot(px.x - m.px.x, px.y - m.px.y) < TAP) return;
        m.moved = true;
        lift(true);
        if (now.current.selected !== m.from.uid) now.current.onSelect(m.from.uid);
        now.current.onLift?.();
      }
      const to = tidy({ ...m.from, ...drag(m.from, m.a, toScene(px)) });
      const s = attract(to, m.from);
      drawLive(s ? { ...to, x: s.x, y: s.y, f: s.f } : to, s?.over);
    } else if (m.kind === 'handle') drawLive(handle(m.from, m.a, toScene(px)));
    else if (m.kind === 'pinch') {
      const [p, q] = m.ids.map((id) => fingers.current.get(id));
      if (p && q) drawLive(pinch(m.from, m.a, m.b, toScene(p), toScene(q)));
    } else if (m.kind === 'pan') {
      const dx = px.x - m.px.x;
      const dy = px.y - m.px.y;
      if (!m.moved && Math.hypot(dx, dy) < TAP) return;
      m.moved = true;
      const { box: b } = now.current;
      drawLook(clampLook({ ...m.look, x: m.look.x + dx, y: m.look.y + dy }, b.w, b.h));
    } else {
      const [p, q] = m.ids.map((id) => fingers.current.get(id));
      if (!p || !q) return;
      const [a, b] = [stagePoint(p), stagePoint(q)];
      const mid0 = { x: (m.a.x + m.b.x) / 2, y: (m.a.y + m.b.y) / 2 };
      const by = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y));
      const l = zoomAt(m.look, by, mid0);
      drawLook(clampLook({ z: l.z, x: l.x + (a.x + b.x) / 2 - mid0.x, y: l.y + (a.y + b.y) / 2 - mid0.y }, now.current.box.w, now.current.box.h));
    }
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    const m = mode.current;
    // A plain tap picks whatever is on top, or lets go when it lands on nothing.
    if (e.type === 'pointerup' && m && (m.kind === 'drag' || m.kind === 'pan') && !m.moved) now.current.onSelect(m.kind === 'drag' ? (m.on ?? m.from).uid : null);
    // Lifting one finger of two ends the gesture; the one left behind does nothing until it lifts too.
    settle();
  };

  // Losing the window or leaving the shop keeps the sticker where it was last seen.
  useEffect(() => {
    const held = fingers.current;
    return () => {
      held.clear();
      settle();
    };
  }, [settle]);

  const zoomed = look.z > 1.01;
  useEffect(() => onZoomed?.(zoomed), [zoomed, onZoomed]);

  useImperativeHandle(
    ref,
    () => ({
      toScene(x, y) {
        const r = root.current!.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? toScene({ x, y }) : null;
      },
      middle() {
        const c = camera(liveLook.current);
        return { x: (now.current.box.w / 2 - c.x) / c.u, y: (now.current.box.h / 2 - c.y) / c.u };
      },
      scale: () => camera(liveLook.current).u,
      finish() {
        fingers.current.clear();
        settle();
      },
      hover(s) {
        const to = attract(s, s);
        const spot = to ? tidy({ ...s, x: to.x, y: to.y, f: to.f }) : s;
        const r = root.current!.getBoundingClientRect();
        const c = camera(liveLook.current);
        return { spot, px: { x: r.left + c.x + spot.x * c.u, y: r.top + c.y + spot.y * c.u } };
      },
      leave: release,
      zoom() {
        const { box: b, scene: sc, selected: sel } = now.current;
        const l = liveLook.current;
        if (l.z > 1.01) return setLook({ z: 1, x: 0, y: 0 });
        // Zoom towards the picked sticker, or the middle of the shop.
        const s = find(sc, sel);
        const c = camera(l);
        const p = s ? { x: c.x + s.x * c.u - b.w / 2, y: c.y + s.y * c.u - b.h / 2 } : { x: 0, y: 0 };
        const next = zoomAt(l, 2, p);
        setLook(clampLook({ z: next.z, x: next.x - p.x, y: next.y - p.y }, b.w, b.h));
      },
    }),
    [attract, camera, release, settle, toScene],
  );

  const picked = find(scene, selected);
  return (
    <div ref={root} className="sss-stage" role="application" aria-label="Your shop. Tap a sticker to pick it, drag to move it." onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onContextMenu={(e) => e.preventDefault()}>
      <div ref={layer} className="sss-layer" style={{ width: ROOM_W, height: ROOM_H }}>
        <img className="sss-room" src={roomUrl(shop)} width={ROOM_W} height={ROOM_H} alt="" draggable={false} />
        {scene.map((s) => (
          <StickerImage key={s.uid} s={s} fresh={s.uid === fresh} />
        ))}
        <svg className="sss-guides" width={ROOM_W} height={ROOM_H} aria-hidden="true">
          <path ref={area} className="sss-guides__area" />
          <path ref={lines} className="sss-guides__line" />
        </svg>
      </div>
      {picked && (
        <div ref={frame} className="sss-frame" data-testid="frame">
          <span className="sss-frame__handle" data-handle aria-hidden="true">
            <Icon name="handle" size={24} />
          </span>
        </div>
      )}
    </div>
  );
}
