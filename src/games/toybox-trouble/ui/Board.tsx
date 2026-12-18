import { memo, useEffect, useMemo, useRef } from 'react';
import { ToyCharacter, type Anim, type Expression } from '../art/Characters';
import { EventIcon, StarIcon, ToyKindIcon } from '../art/Icons';
import { COLS, EVENT_SQUARES, RAMPS, SLIDES, SQUARES, squareCentre, squareKind, squareToCell, cellToSquare, type Ramp, type Slide } from '../engine/board';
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
      <path d={d} fill="none" stroke="#3B2A5A" strokeWidth={5.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={col[0]} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={col[1]} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.look === 'spill' ? '0.1 3' : undefined} />
      <circle cx={a.x * 10} cy={a.y * 10} r={2.4} fill={col[0]} stroke="#3B2A5A" strokeWidth={0.8} />
      <path d="M-1.8 -2 L1.2 0 L-1.8 2 Z" fill={col[0]} stroke="#3B2A5A" strokeWidth={0.6} transform={`translate(${end.x} ${end.y}) rotate(${deg})`} />
    </g>
  );
}

/** Text explaining a square, for screen readers and the tap-to-explain bubble. */
export function describeSquare(sq: number): string {
  const kind = squareKind(sq);
  if (kind === 'start') return `Square ${sq}: Start`;
  if (kind === 'finish') return `Square ${sq}: the Golden Star. Land exactly here to win!`;
  const ramp = RAMPS.find((r) => r.from === sq);
  if (ramp) return `Square ${sq}: toy ramp up to ${ramp.to}`;
  const slide = SLIDES.find((s) => s.from === sq);
  if (slide) return `Square ${sq}: slide down to ${slide.to}`;
  const ev = EVENT_SQUARES[sq];
  if (ev) return `Square ${sq}: ${EVENTS[ev].name}. ${EVENTS[ev].odds}`;
  return `Square ${sq}`;
}

const Squares = memo(function Squares({ onExplain }: { onExplain?: (sq: number) => void }) {
  const cells = [];
  for (let row = COLS - 1; row >= 0; row--) {
    for (let col = 0; col < COLS; col++) {
      const sq = cellToSquare(row, col);
      const kind = squareKind(sq);
      const deco = DECOR[sq];
      const special = kind !== 'plain';
      cells.push(
        <button
          type="button"
          key={sq}
          className={`tt-sq tt-sq--${kind}`}
          style={{ background: kind === 'plain' || kind === 'ramp' || kind === 'slide' ? PALETTE[(row + col) % PALETTE.length] : undefined }}
          data-square={sq}
          aria-label={describeSquare(sq)}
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
const SquareArt = memo(function SquareArt() {
  const out = [];
  for (let sq = 1; sq <= SQUARES; sq++) {
    const kind = squareKind(sq);
    const ev = EVENT_SQUARES[sq];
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

const Paths = memo(function Paths() {
  return (
    <svg className="tt-board__paths" viewBox="0 0 100 100" aria-hidden>
      {SLIDES.map((s) => (
        <SlideArt key={s.from} s={s} />
      ))}
      {RAMPS.map((r) => (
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
  zoomed: boolean;
  /** Square to keep in view when zoomed in. */
  focus: number;
  onExplain?: (sq: number) => void;
}

export const Board = memo(function Board({ tokens, zoomed, focus, onExplain }: BoardProps) {
  const scroller = useRef<HTMLDivElement>(null);
  // Group tokens by square so they can spread out.
  const slots = useMemo(() => {
    const by = new Map<number, number[]>();
    for (const t of tokens) by.set(t.pos, [...(by.get(t.pos) ?? []), t.player]);
    const out = new Map<number, { slot: number; count: number }>();
    for (const ids of by.values()) ids.forEach((p, i) => out.set(p, { slot: i, count: ids.length }));
    return out;
  }, [tokens]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !zoomed) return;
    const c = squareCentre(Math.min(100, Math.max(1, focus)));
    const board = el.firstElementChild as HTMLElement | null;
    if (!board) return;
    const x = (c.x / 10) * board.clientWidth - el.clientWidth / 2;
    const y = (c.y / 10) * board.clientHeight - el.clientHeight / 2;
    if (typeof el.scrollTo === 'function') el.scrollTo({ left: x, top: y, behavior: 'smooth' });
  }, [focus, zoomed]);

  return (
    <div ref={scroller} className={`tt-board-scroll${zoomed ? ' tt-board-scroll--zoomed' : ''}`}>
      <div className="tt-board" role="group" aria-label="Game board, squares 1 to 100">
        <Squares onExplain={onExplain} />
        <Paths />
        <SquareArt />
        <div className="tt-board__tokens">
          {tokens.map((t) => {
            const s = slots.get(t.player) ?? { slot: 0, count: 1 };
            return <Token key={t.player} t={t} slot={s.slot} count={s.count} />;
          })}
        </div>
        <Numbers />
      </div>
    </div>
  );
});
