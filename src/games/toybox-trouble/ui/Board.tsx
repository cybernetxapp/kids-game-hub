import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ToyCharacter, type Anim, type Expression } from '../art/Characters';
import { EventIcon, StarIcon, ToyKindIcon } from '../art/Icons';
import { CLASSIC_MAP, COLS, eventAt, rampAt, slideAt, SQUARES, squareCentre, squareKind, squareToCell, cellToSquare, type BoardMap, type Ramp, type Slide } from '../engine/board';
import { EVENTS } from '../engine/events';
import type { ToyKind } from '../data/toys';

/**
 * The 10 x 10 board. Layers, bottom to top:
 *   1. squares (colours, pictures for special squares)
 *   2. ramps and slides (one SVG in board units: 10 per square)
 *   3. character tokens (move with CSS transitions)
 *   4. square numbers, always on top so they stay readable
 * Squares are buttons only for screen readers and to explain special squares on tap.
 */

export interface TokenView {
  player: number;
  character: string;
  pos: number;
  hat: string | null;
  anim: Anim;
  expr: Expression;
  current: boolean;
  color: string;
  /** Duration of the current move in ms (0 = jump). */
  moveMs: number;
  label: string;
}

const PALETTE = ['#FFF3C9', '#FFE1EC', '#DDF3FF', '#E3F7D6', '#EFE4FF'];
/** Faint toy pictures on some plain squares, to make the board feel like a playroom. */
const DECOR: Record<number, [ToyKind, string, string]> = {
  3: ['blocks', '#FFB547', '#5FC46A'],
  16: ['car', '#E8434A', '#FFD447'],
  27: ['duck', '#FFD23F', '#FF8A3D'],
  35: ['teddy', '#C98A4B', '#F4D2A6'],
  45: ['rocket', '#F2F4FA', '#E8434A'],
  53: ['dino', '#5FC46A', '#FFE07A'],
  67: ['boat', '#5EA8E8', '#FFFFFF'],
  74: ['ball', '#FF6F8E', '#5EA8E8'],
  86: ['drum', '#E8434A', '#FFFFFF'],
  93: ['top', '#9B6CF0', '#FFD447'],
};

/** Tokens sharing a square spread out so each stays visible. Offsets in square units. */
const SPREAD: Record<number, [number, number][]> = {
  1: [[0.06, 0.1]],
  2: [
    [-0.2, 0.12],
    [0.24, 0.12],
  ],
  3: [
    [0.24, -0.16],
    [-0.2, 0.18],
    [0.24, 0.2],
  ],
  4: [
    [0.26, -0.18],
    [-0.22, 0.2],
    [0.26, 0.2],
    [0.02, -0.04],
  ],
};
const SCALE: Record<number, number> = { 1: 0.78, 2: 0.6, 3: 0.52, 4: 0.48 };

const ARROW = (from: { x: number; y: number }, to: { x: number; y: number }) => Math.atan2(to.y - from.y, to.x - from.x);

function RampArt({ r }: { r: Ramp }) {
  const a = squareCentre(r.from);
  const b = squareCentre(r.to);
  const [x1, y1, x2, y2] = [a.x * 10, a.y * 10, b.x * 10, b.y * 10];
  const ang = ARROW(a, b);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(2, Math.floor(len / 10));
  const chevrons = Array.from({ length: n }, (_, i) => (i + 0.7) / (n + 0.4));
  const deg = (ang * 180) / Math.PI;
  return (
    <g className={`tt-ramp tt-ramp--${r.look}`} data-from={r.from} data-to={r.to}>
      <line x1={x1 + 0.6} y1={y1 + 1.3} x2={x2 + 0.6} y2={y2 + 1.3} stroke="rgba(59,42,90,0.28)" strokeWidth={r.look === 'rainbow' ? 6.6 : 5.8} strokeLinecap="round" />
      {r.look === 'rainbow' ? (
        <>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3B2A5A" strokeWidth={6.2} strokeLinecap="round" />
          {['#FF6F8E', '#FFD447', '#5FC46A', '#5EA8E8'].map((c, i) => {
            const off = (i - 1.5) * 1.2;
            const ox = -Math.sin(ang) * off;
            const oy = Math.cos(ang) * off;
            return <line key={c} x1={x1 + ox} y1={y1 + oy} x2={x2 + ox} y2={y2 + oy} stroke={c} strokeWidth={1.25} strokeLinecap="round" />;
          })}
        </>
      ) : r.look === 'blocks' ? (
        <>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3B2A5A" strokeWidth={5.4} strokeLinecap="round" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFE7B3" strokeWidth={3.6} strokeLinecap="round" />
          {Array.from({ length: Math.floor(len / 4.2) }, (_, i) => {
            const t = (i + 0.5) / Math.floor(len / 4.2);
            const cx = x1 + (x2 - x1) * t;
            const cy = y1 + (y2 - y1) * t;
            return <rect key={i} x={cx - 1.5} y={cy - 1.5} width={3} height={3} rx={0.6} fill={['#E8434A', '#5EA8E8', '#5FC46A', '#FFC21A'][i % 4]} transform={`rotate(${deg} ${cx} ${cy})`} />;
          })}
        </>
      ) : (
        <>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3B2A5A" strokeWidth={5.4} strokeLinecap="round" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FF8A3D" strokeWidth={3.6} strokeLinecap="round" />
          {[-1, 1].map((s) => {
            const ox = -Math.sin(ang) * 1.6 * s;
            const oy = Math.cos(ang) * 1.6 * s;
            return <line key={s} x1={x1 + ox} y1={y1 + oy} x2={x2 + ox} y2={y2 + oy} stroke="#FFD9B8" strokeWidth={0.5} />;
          })}
        </>
      )}
      <line x1={x1 + Math.sin(ang) * 1.1} y1={y1 - Math.cos(ang) * 1.1} x2={x2 + Math.sin(ang) * 1.1} y2={y2 - Math.cos(ang) * 1.1} stroke="#fff" strokeWidth={0.55} strokeLinecap="round" opacity={0.55} />
      {chevrons.map((t, i) => {
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        return <path key={i} d="M-1.3 -1.5 L0.6 0 L-1.3 1.5" fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${cx} ${cy}) rotate(${deg})`} />;
      })}
      <circle cx={x1} cy={y1} r={2.2} fill="#FF8A3D" stroke="#3B2A5A" strokeWidth={0.8} />
      <circle cx={x2} cy={y2} r={2.2} fill="#5FC46A" stroke="#3B2A5A" strokeWidth={0.8} />
    </g>
  );
}

function wiggle(a: { x: number; y: number }, b: { x: number; y: number }, amp: number, waves: number, steps = 40) {
  const [x1, y1, x2, y2] = [a.x * 10, a.y * 10, b.x * 10, b.y * 10];
  const ang = Math.atan2(y2 - y1, x2 - x1);
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const off = Math.sin(t * Math.PI * waves) * amp * Math.sin(t * Math.PI);
    const x = x1 + (x2 - x1) * t - Math.sin(ang) * off;
    const y = y1 + (y2 - y1) * t + Math.cos(ang) * off;
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function SlideArt({ s }: { s: Slide }) {
  const a = squareCentre(s.from);
  const b = squareCentre(s.to);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ang = ARROW(a, b);
  const deg = (ang * 180) / Math.PI;
  const end = { x: b.x * 10, y: b.y * 10 };
  if (s.look === 'spring') {
    const d = wiggle(a, b, 2.6, Math.round(len * 3), 120);
    return (
      <g className="tt-slide tt-slide--spring" data-from={s.from} data-to={s.to}>
        <path d={d} fill="none" stroke="rgba(59,42,90,0.25)" strokeWidth={3.4} strokeLinejoin="round" transform="translate(0.6 1.3)" />
        <path d={d} fill="none" stroke="#3B2A5A" strokeWidth={3} strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#E8434A" strokeWidth={1.6} strokeLinejoin="round" />
        <circle cx={a.x * 10} cy={a.y * 10} r={2.4} fill="#E8434A" stroke="#3B2A5A" strokeWidth={0.8} />
        <path d="M-1.8 -2 L1.2 0 L-1.8 2 Z" fill="#E8434A" stroke="#3B2A5A" strokeWidth={0.6} transform={`translate(${end.x} ${end.y}) rotate(${deg})`} />
      </g>
    );
  }
  const d = wiggle(a, b, s.look === 'spill' ? 2.2 : 3.2, Math.max(1, Math.round(len / 1.6)));
  const col = s.look === 'spill' ? ['#2FB7A8', '#A6EEE4'] : ['#9B6CF0', '#D9C8FF'];
  return (
    <g className={`tt-slide tt-slide--${s.look}`} data-from={s.from} data-to={s.to}>
      <path d={d} fill="none" stroke="rgba(59,42,90,0.28)" strokeWidth={5.6} strokeLinecap="round" strokeLinejoin="round" transform="translate(0.6 1.3)" />
      <path d={d} fill="none" stroke="#3B2A5A" strokeWidth={5.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={col[0]} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={col[1]} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.look === 'spill' ? '0.1 3' : undefined} />
      <circle cx={a.x * 10} cy={a.y * 10} r={2.4} fill={col[0]} stroke="#3B2A5A" strokeWidth={0.8} />
      <path d="M-1.8 -2 L1.2 0 L-1.8 2 Z" fill={col[0]} stroke="#3B2A5A" strokeWidth={0.6} transform={`translate(${end.x} ${end.y}) rotate(${deg})`} />
    </g>
  );
}

/** Text explaining a square, for screen readers and the tap-to-explain bubble. */
export function describeSquare(sq: number, map: BoardMap = CLASSIC_MAP): string {
  const kind = squareKind(sq, map);
  if (kind === 'start') return `Square ${sq}: Start`;
  if (kind === 'finish') return `Square ${sq}: the Golden Star. Land exactly here to win!`;
  const ramp = rampAt(sq, map);
  if (ramp) return `Square ${sq}: toy ramp up to ${ramp.to}`;
  const slide = slideAt(sq, map);
  if (slide) return `Square ${sq}: slide down to ${slide.to}`;
  const ev = eventAt(sq, map);
  if (ev) return `Square ${sq}: ${EVENTS[ev].name}. ${EVENTS[ev].odds}`;
  return `Square ${sq}`;
}

const Squares = memo(function Squares({ map, onExplain }: { map: BoardMap; onExplain?: (sq: number) => void }) {
  const cells = [];
  for (let row = COLS - 1; row >= 0; row--) {
    for (let col = 0; col < COLS; col++) {
      const sq = cellToSquare(row, col);
      const kind = squareKind(sq, map);
      const deco = DECOR[sq];
      const special = kind !== 'plain';
      cells.push(
        <button
          type="button"
          key={sq}
          className={`tt-sq tt-sq--${kind}`}
          style={{ background: kind === 'plain' || kind === 'ramp' || kind === 'slide' ? PALETTE[(row + col) % PALETTE.length] : undefined }}
          data-square={sq}
          aria-label={describeSquare(sq, map)}
          tabIndex={special ? 0 : -1}
          onClick={special ? () => onExplain?.(sq) : undefined}
        >
          {kind === 'start' && <span className="tt-sq__start">GO!</span>}
          {!special && deco && (
            <span className="tt-sq__deco">
              <ToyKindIcon kind={deco[0]} color={deco[1]} color2={deco[2]} size="100%" />
            </span>
          )}
        </button>,
      );
    }
  }
  return <div className="tt-board__squares">{cells}</div>;
});


/** Pictures for special squares, drawn above the ramps and slides so they stay visible. */
const SquareArt = memo(function SquareArt({ map }: { map: BoardMap }) {
  const out = [];
  for (let sq = 1; sq <= SQUARES; sq++) {
    const kind = squareKind(sq, map);
    const ev = eventAt(sq, map);
    if (kind !== 'finish' && kind !== 'ramp' && kind !== 'slide' && !ev) continue;
    const { row, col } = squareToCell(sq);
    out.push(
      <span key={sq} className="tt-art-cell" style={{ left: `${col * 10}%`, top: `${(COLS - 1 - row) * 10}%` }}>
        {kind === 'finish' && (
          <span className="tt-sq__art tt-sq__art--finish">
            <StarIcon size="100%" />
          </span>
        )}
        {ev && (
          <span className="tt-sq__art">
            <EventIcon kind={ev} size="100%" />
          </span>
        )}
        {kind === 'ramp' && <span className="tt-sq__badge tt-sq__badge--up">▲</span>}
        {kind === 'slide' && <span className="tt-sq__badge tt-sq__badge--down">▼</span>}
      </span>,
    );
  }
  return (
    <div className="tt-board__art" aria-hidden>
      {out}
    </div>
  );
});

const Paths = memo(function Paths({ map }: { map: BoardMap }) {
  return (
    <svg className="tt-board__paths" viewBox="0 0 100 100" aria-hidden>
      {map.slides.map((s) => (
        <SlideArt key={s.from} s={s} />
      ))}
      {map.ramps.map((r) => (
        <RampArt key={r.from} r={r} />
      ))}
    </svg>
  );
});

const Numbers = memo(function Numbers() {
  const out = [];
  for (let sq = 1; sq <= SQUARES; sq++) {
    const { row, col } = squareToCell(sq);
    out.push(
      <span key={sq} className={`tt-num${sq === 100 ? ' tt-num--finish' : ''}`} style={{ left: `${col * 10}%`, top: `${(COLS - 1 - row) * 10}%` }} aria-hidden>
        {sq}
      </span>,
    );
  }
  return <div className="tt-board__numbers">{out}</div>;
});

function Token({ t, slot, count }: { t: TokenView; slot: number; count: number }) {
  const c = squareCentre(t.pos);
  const [dx, dy] = (SPREAD[count] ?? SPREAD[4])[slot] ?? [0, 0];
  const scale = SCALE[count] ?? 0.48;
  return (
    <div
      className={`tt-token${t.current ? ' tt-token--current' : ''}`}
      data-player={t.player}
      data-square={t.pos}
      aria-label={t.label}
      role="img"
      style={{
        left: `${(c.x + dx) * 10}%`,
        top: `${(c.y + dy) * 10}%`,
        width: `${scale * 10}%`,
        transitionDuration: `${t.moveMs}ms`,
        zIndex: t.current ? 5 : 2 + slot,
        ['--ring' as string]: t.color,
      }}
    >
      <div className="tt-token__ring" />
      <ToyCharacter id={t.character} hat={t.hat} expression={t.expr} anim={t.anim} size="100%" />
      <span className="tt-token__num">{t.player + 1}</span>
      {t.current && <span className="tt-token__arrow" aria-hidden />}
    </div>
  );
}

export interface BoardProps {
  tokens: TokenView[];
  /** true: the whole board fits in the free space. false: close up, following `focus`. */
  overview: boolean;
  /** Square the camera keeps in the middle of the free space. */
  focus: number;
  /** This match's layout (classic when left out). */
  map?: BoardMap;
  onExplain?: (sq: number) => void;
}

export interface Box {
  w: number;
  h: number;
  /** Space covered by the floating panels on each side, in px. */
  l: number;
  t: number;
  r: number;
  b: number;
}

/** Measures the screen and how much of it the floating panels ([data-hud]) cover. */
function useFreeSpace(cam: React.RefObject<HTMLDivElement | null>, focus: number): Box {
  const [box, setBox] = useState<Box>({ w: 0, h: 0, l: 0, t: 0, r: 0, b: 0 });
  useLayoutEffect(() => {
    const el = cam.current;
    const game = el?.closest('.tt-game');
    if (!el || !game) return;
    const measure = () => {
      const v = el.getBoundingClientRect();
      const wide = v.width > v.height * 1.05;
      let l = 0;
      let t = 0;
      let b = 0;
      game.querySelectorAll<HTMLElement>('[data-hud]').forEach((hud) => {
        const r = hud.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const kind = hud.dataset.hud;
        if (wide) {
          // Landscape: the panels stand down the left side; the tool buttons are small, so ignore them.
          if (kind !== 'tools') l = Math.max(l, r.right - v.left);
        } else if (kind !== 'tools' && r.top + r.height / 2 > v.top + v.height / 2) {
          // Portrait: the turn card and standings sit along the bottom.
          b = Math.max(b, v.bottom - r.top);
        } else t = Math.max(t, r.bottom - v.top);
      });
      setBox((o) => {
        const n = { w: v.width, h: v.height, l, t, r: 0, b };
        return o.w === n.w && o.h === n.h && o.l === n.l && o.t === n.t && o.b === n.b ? o : n;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    game.querySelectorAll('[data-hud]').forEach((h) => ro.observe(h));
    return () => ro.disconnect();
    // Panels change size as turns go by (key button, banner), so measure again on every move too.
  }, [cam, focus]);
  return box;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the board goes: its size and its top-left corner on screen. */
export function camera(box: Box, overview: boolean, focus: number, peek: { x: number; y: number }) {
  // Before the first measurement (and in tests) use a sensible screen.
  const w = box.w || 800;
  const h = box.h || 600;
  const freeW = Math.max(120, w - box.l - box.r);
  const freeH = Math.max(120, h - box.t - box.b);
  const gap = 12;
  if (overview) {
    const size = Math.max(200, Math.min(freeW, freeH) - gap * 2);
    return { size, x: box.l + (freeW - size) / 2, y: box.t + (freeH - size) / 2 };
  }
  // Close up: about five and a half squares across the free space, never tiny or huge.
  const sq = clamp(Math.min(freeW, freeH) / 5.5, 56, 120);
  const size = sq * 10;
  const c = squareCentre(clamp(focus, 1, 100));
  const cx = box.l + freeW / 2;
  const cy = box.t + freeH / 2;
  // The board's edge may come a little way into the free space (to show the frame), no further.
  // A drag ("peek") moves the view from where the camera would be, within the same limits.
  const edge = sq * 0.35;
  const fit = (centre: number, at: number, lo: number, free: number, nudge: number) => {
    if (size + edge * 2 <= free) return lo + (free - size) / 2;
    const min = lo + free - size - edge;
    const max = lo + edge;
    return clamp(clamp(centre - at * size, min, max) + nudge, min, max);
  };
  const x = fit(cx, c.x / 10, box.l, freeW, peek.x);
  const y = fit(cy, c.y / 10, box.t, freeH, peek.y);
  return { size, x, y };
}

export const Board = memo(function Board({ tokens, overview, focus, map = CLASSIC_MAP, onExplain }: BoardProps) {
  const cam = useRef<HTMLDivElement>(null);
  const box = useFreeSpace(cam, focus);
  // Group tokens by square so they can spread out.
  const slots = useMemo(() => {
    const by = new Map<number, number[]>();
    for (const t of tokens) by.set(t.pos, [...(by.get(t.pos) ?? []), t.player]);
    const out = new Map<number, { slot: number; count: number }>();
    for (const ids of by.values()) ids.forEach((p, i) => out.set(p, { slot: i, count: ids.length }));
    return out;
  }, [tokens]);

  // Drag to peek around the board; the camera goes back to the toy on its next move.
  const [peek, setPeek] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  useEffect(() => setPeek({ x: 0, y: 0 }), [focus, overview]);

  const onPointerDown = (e: React.PointerEvent) => {
    // Touch screens often send no click after a drag, so don't let it swallow the next tap.
    swallowClick.current = false;
    if (overview || e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: peek.x, py: peek.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 10) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      try {
        cam.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // The pointer may already be gone (a cancelled touch); dragging still works without capture.
      }
    }
    setPeek({ x: d.px + dx, y: d.py + dy });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) {
      swallowClick.current = true;
      setDragging(false);
      // Keep the peek inside the board's limits so the next drag starts from what is shown.
      const at = camera(box, false, focus, { x: 0, y: 0 });
      const now = camera(box, false, focus, { x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
      setPeek({ x: now.x - at.x, y: now.y - at.y });
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (swallowClick.current) {
      swallowClick.current = false;
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const view = camera(box, overview, focus, peek);
  return (
    <div
      ref={cam}
      className={`tt-cam${overview ? ' tt-cam--overview' : ''}${dragging ? ' tt-cam--drag' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={onClickCapture}
    >
      <div className="tt-cam__rig" style={{ width: view.size, height: view.size, transform: `translate3d(${Math.round(view.x)}px, ${Math.round(view.y)}px, 0)` }}>
        <div className="tt-board" role="group" aria-label="Game board, squares 1 to 100">
          <Squares map={map} onExplain={onExplain} />
          <Paths map={map} />
          <SquareArt map={map} />
          <div className="tt-board__tokens">
            {tokens.map((t) => {
              const s = slots.get(t.player) ?? { slot: 0, count: 1 };
              return <Token key={t.player} t={t} slot={s.slot} count={s.count} />;
            })}
          </div>
          <Numbers />
        </div>
      </div>
    </div>
  );
});
