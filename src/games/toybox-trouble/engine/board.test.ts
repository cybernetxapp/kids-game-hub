import { cellToSquare, EVENT_SQUARES, FINISH, isSpecial, RAMPS, SLIDES, squareCentre, squareKind, squareToCell, TRAIN_ROUTES } from './board';
import { BOUNCY_MAX, BOUNCY_MIN, EVENT_KINDS, JACK_BACK, JACK_FORWARD, ROCKET, SLIPPERY, TUMBLE } from './events';

describe('board numbering', () => {
  it('starts bottom-left and snakes back and forth up to 100 at the top-left', () => {
    expect(squareToCell(1)).toEqual({ row: 0, col: 0 });
    expect(squareToCell(10)).toEqual({ row: 0, col: 9 });
    expect(squareToCell(11)).toEqual({ row: 1, col: 9 });
    expect(squareToCell(20)).toEqual({ row: 1, col: 0 });
    expect(squareToCell(21)).toEqual({ row: 2, col: 0 });
    expect(squareToCell(91)).toEqual({ row: 9, col: 9 });
    expect(squareToCell(100)).toEqual({ row: 9, col: 0 });
  });

  it('gives every square its own cell and maps back again', () => {
    const seen = new Set<string>();
    for (let sq = 1; sq <= 100; sq++) {
      const { row, col } = squareToCell(sq);
      expect(cellToSquare(row, col)).toBe(sq);
      seen.add(`${row},${col}`);
    }
    expect(seen.size).toBe(100);
  });

  it('keeps neighbouring squares next to each other', () => {
    for (let sq = 1; sq < 100; sq++) {
      const a = squareToCell(sq);
      const b = squareToCell(sq + 1);
      expect(Math.abs(a.row - b.row) + Math.abs(a.col - b.col)).toBe(1);
    }
  });

  it('rejects squares off the board', () => {
    expect(() => squareToCell(0)).toThrow();
    expect(() => squareToCell(101)).toThrow();
    expect(() => squareToCell(2.5)).toThrow();
  });

  it('puts square centres inside the 10 x 10 drawing area, 100 at the top', () => {
    expect(squareCentre(1)).toEqual({ x: 0.5, y: 9.5 });
    expect(squareCentre(100)).toEqual({ x: 0.5, y: 0.5 });
  });
});

describe('board layout', () => {
  it('has 8-10 ramps, 8-10 slides and 12-18 event squares', () => {
    expect(RAMPS.length).toBeGreaterThanOrEqual(8);
    expect(RAMPS.length).toBeLessThanOrEqual(10);
    expect(SLIDES.length).toBeGreaterThanOrEqual(8);
    expect(SLIDES.length).toBeLessThanOrEqual(10);
    const events = Object.keys(EVENT_SQUARES).length;
    expect(events).toBeGreaterThanOrEqual(12);
    expect(events).toBeLessThanOrEqual(18);
  });

  it('uses every kind of surprise at least once, with several treasure chests', () => {
    const used = new Set(Object.values(EVENT_SQUARES));
    for (const k of EVENT_KINDS) expect(used.has(k)).toBe(true);
    expect(Object.values(EVENT_SQUARES).filter((k) => k === 'treasure').length).toBeGreaterThanOrEqual(3);
  });

  it('ramps go up, slides go down, and none start on 1 or 100', () => {
    for (const r of RAMPS) {
      expect(r.to).toBeGreaterThan(r.from);
      expect(r.to).toBeLessThan(FINISH);
      expect(r.from).toBeGreaterThan(1);
    }
    for (const s of SLIDES) {
      expect(s.to).toBeLessThan(s.from);
      expect(s.from).toBeLessThan(FINISH);
      expect(s.from - s.to).toBeLessThanOrEqual(21);
    }
  });

  it('never puts two specials on one square', () => {
    const starts = [...RAMPS.map((r) => r.from), ...SLIDES.map((s) => s.from), ...Object.keys(EVENT_SQUARES).map(Number)];
    expect(new Set(starts).size).toBe(starts.length);
    expect(starts).not.toContain(1);
    expect(starts).not.toContain(100);
  });

  it('lands every ramp, slide and fixed event on a plain square, so moves never chain', () => {
    for (const r of RAMPS) expect(isSpecial(r.to)).toBe(false);
    for (const s of SLIDES) expect(isSpecial(s.to)).toBe(false);
    for (const [sqs, kind] of Object.entries(EVENT_SQUARES)) {
      const sq = Number(sqs);
      const dests: number[] = [];
      if (kind === 'jack') dests.push(sq + JACK_FORWARD, sq - JACK_BACK);
      if (kind === 'rocket') dests.push(sq + ROCKET);
      if (kind === 'tumble') dests.push(sq - TUMBLE);
      if (kind === 'slippery') dests.push(sq - SLIPPERY);
      if (kind === 'bouncy') for (let n = BOUNCY_MIN; n <= BOUNCY_MAX; n++) dests.push(sq + n);
      if (kind === 'train') dests.push(TRAIN_ROUTES[sq]);
      for (const d of dests) {
        expect(d).toBeGreaterThan(1);
        expect(d).toBeLessThan(FINISH);
        expect(isSpecial(d), `${kind} on ${sq} lands on special square ${d}`).toBe(false);
      }
    }
  });

  it('labels squares by kind', () => {
    expect(squareKind(1)).toBe('start');
    expect(squareKind(100)).toBe('finish');
    expect(squareKind(4)).toBe('ramp');
    expect(squareKind(18)).toBe('slide');
    expect(squareKind(11)).toBe('treasure');
    expect(squareKind(44)).toBe('event');
    expect(squareKind(2)).toBe('plain');
  });

  it('has a train route for every train station, going forwards', () => {
    for (const [sq, kind] of Object.entries(EVENT_SQUARES)) {
      if (kind !== 'train') continue;
      expect(TRAIN_ROUTES[Number(sq)]).toBeGreaterThan(Number(sq));
    }
  });
});
