/**
 * The Toybox Trouble board: 100 squares on a 10 x 10 grid, numbered like a traditional race board.
 * Square 1 is bottom-left, row 1 runs left to right, row 2 right to left, and so on up to
 * square 100 (the Golden Star) at the top-left.
 *
 * Special squares:
 * - Toy ramps carry a player forwards (bottom -> top).
 * - Toy slides (obstacles) carry a player backwards (top -> bottom).
 * - Event squares trigger a surprise (see events.ts).
 *
 * The layout is designed so every ramp, slide and event lands on a plain square, so a move can
 * never chain into another special square (tests check this).
 */

export const SQUARES = 100;
export const COLS = 10;
export const FINISH = 100;
export const START = 1;

export type EventKind =
  | 'jack'
  | 'treasure'
  | 'rocket'
  | 'windup'
  | 'tumble'
  | 'bouncy'
  | 'gift'
  | 'train'
  | 'slippery'
  | 'golden'
  | 'bubble';

export interface Ramp {
  from: number;
  to: number;
  /** What the ramp looks like on the board. */
  look: 'track' | 'rainbow' | 'blocks';
}

export interface Slide {
  from: number;
  to: number;
  look: 'slide' | 'spill' | 'spring';
}

/** Toy ramps: forward shortcuts. */
export const RAMPS: readonly Ramp[] = [
  { from: 4, to: 25, look: 'track' },
  { from: 13, to: 32, look: 'blocks' },
  { from: 21, to: 42, look: 'rainbow' },
  { from: 33, to: 49, look: 'track' },
  { from: 40, to: 59, look: 'blocks' },
  { from: 52, to: 70, look: 'rainbow' },
  { from: 62, to: 83, look: 'track' },
  { from: 69, to: 88, look: 'blocks' },
  { from: 77, to: 95, look: 'rainbow' },
];

/** Toy obstacles: slides back down. None drops more than 21 squares. */
export const SLIDES: readonly Slide[] = [
  { from: 18, to: 7, look: 'slide' },
  { from: 26, to: 10, look: 'spill' },
  { from: 38, to: 20, look: 'spring' },
  { from: 47, to: 29, look: 'slide' },
  { from: 56, to: 43, look: 'spill' },
  { from: 66, to: 48, look: 'spring' },
  { from: 81, to: 63, look: 'slide' },
  { from: 89, to: 68, look: 'spill' },
  { from: 96, to: 75, look: 'slide' },
];

/** Event squares. Each square holds one kind of surprise. */
export const EVENT_SQUARES: Readonly<Record<number, EventKind>> = {
  9: 'jack',
  11: 'treasure',
  14: 'bouncy',
  23: 'windup',
  30: 'gift',
  36: 'slippery',
  44: 'rocket',
  50: 'treasure',
  54: 'train',
  58: 'tumble',
  61: 'bubble',
  72: 'golden',
  80: 'jack',
  85: 'treasure',
  91: 'bouncy',
};

/** Toy Train stations: board here, ride to the next stop. */
export const TRAIN_ROUTES: Readonly<Record<number, number>> = { 54: 65 };

export type SquareKind = 'start' | 'finish' | 'ramp' | 'slide' | 'event' | 'treasure' | 'plain';

const rampByFrom = new Map(RAMPS.map((r) => [r.from, r]));
const slideByFrom = new Map(SLIDES.map((s) => [s.from, s]));

export function rampAt(square: number): Ramp | undefined {
  return rampByFrom.get(square);
}
export function slideAt(square: number): Slide | undefined {
  return slideByFrom.get(square);
}
export function eventAt(square: number): EventKind | undefined {
  return EVENT_SQUARES[square];
}

export function squareKind(square: number): SquareKind {
  if (square === START) return 'start';
  if (square === FINISH) return 'finish';
  if (rampByFrom.has(square)) return 'ramp';
  if (slideByFrom.has(square)) return 'slide';
  const ev = EVENT_SQUARES[square];
  if (ev === 'treasure') return 'treasure';
  if (ev) return 'event';
  return 'plain';
}

/** Squares where something happens when you land (used for the "chain-free" design rule). */
export function isSpecial(square: number): boolean {
  const k = squareKind(square);
  return k !== 'plain' && k !== 'start';
}

/** Grid position of a square: row 0 is the BOTTOM row, col 0 is the left column. */
export function squareToCell(square: number): { row: number; col: number } {
  if (!Number.isInteger(square) || square < 1 || square > SQUARES) throw new RangeError(`No square ${square}`);
  const i = square - 1;
  const row = Math.floor(i / COLS);
  const inRow = i % COLS;
  const col = row % 2 === 0 ? inRow : COLS - 1 - inRow;
  return { row, col };
}

/** Inverse of squareToCell. */
export function cellToSquare(row: number, col: number): number {
  const inRow = row % 2 === 0 ? col : COLS - 1 - col;
  return row * COLS + inRow + 1;
}

/** Centre of a square in board units (0-10 across, 0 at the top), for drawing. */
export function squareCentre(square: number): { x: number; y: number } {
  const { row, col } = squareToCell(square);
  return { x: col + 0.5, y: COLS - 1 - row + 0.5 };
}
