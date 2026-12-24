import { CLASSIC_MAP, eventAt, FINISH, rampAt, slideAt, START, trainStop, type BoardMap, type EventKind } from './board';
import { isValidMap } from './mapgen';
import {
  BOUNCY_MAX,
  BOUNCY_MIN,
  EVENTS,
  GIFT_FALLBACK_STARS,
  GOLDEN_STARS,
  JACK_BACK,
  JACK_FORWARD,
  JACK_FORWARD_CHANCE,
  ROCKET,
  SLIPPERY,
  TREASURE_STARS,
  TUMBLE,
} from './events';
import { between, shuffle, type Rand } from './rng';

/**
 * The rules of a match, with no React and no timers. `takeTurn` is a pure function: it takes the
 * current state and a die roll and returns the next state plus a "script" of steps the screen
 * animates. Because the whole turn is worked out at once, a turn always resolves completely,
 * events can't fire twice, and nothing can move past square 100.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';
export type MatchMode = 'ai' | 'local';

export interface PlayerStats {
  rolls: number;
  sixes: number;
  ramps: number;
  slides: number;
  events: number;
  blocked: number;
  overshoots: number;
}

export interface MatchPlayer {
  name: string;
  character: string;
  kind: 'human' | 'ai';
  /** The child whose profile is playing: only they earn stars and toys for keeps. */
  home: boolean;
  pos: number;
  /** Wind-Up Key held (one extra roll on a later turn). */
  key: boolean;
  /** Bubble Shield held (stops the next slide or slip back). */
  shield: boolean;
  /** Bonus stars found this match. */
  stars: number;
  /** Toys found this match. */
  toys: string[];
  /** Treasure and Golden Ticket squares already claimed this match. */
  opened: number[];
  /** Event kinds met this match. */
  seen: EventKind[];
  stats: PlayerStats;
}

export interface MatchState {
  version: 1;
  id: string;
  mode: MatchMode;
  difficulty: Difficulty;
  players: MatchPlayer[];
  /** Player indexes in turn order (randomised at the start). */
  order: number[];
  /** Index into `order` of whose turn it is. */
  turn: number;
  /** Completed turns. */
  turnCount: number;
  /** The current player is about to take a bonus roll from their Wind-Up Key. */
  bonusRoll: boolean;
  lastRoll: number | null;
  winner: number | null;
  /** This match's board layout. Missing (older saves, classic matches): the classic board. */
  map?: BoardMap;
}

/** The board a match is played on. */
export function mapOf(state: Pick<MatchState, 'map'>): BoardMap {
  return state.map ?? CLASSIC_MAP;
}

export interface PlayerSetup {
  name: string;
  character: string;
  kind: 'human' | 'ai';
  home?: boolean;
}

export type Step =
  | { t: 'roll'; player: number; value: number; usedKey: boolean; bonus: boolean }
  | { t: 'walk'; player: number; path: number[] }
  | { t: 'overshoot'; player: number; need: number }
  | { t: 'ramp'; player: number; from: number; to: number }
  | { t: 'slide'; player: number; from: number; to: number }
  | { t: 'shield'; player: number; at: number }
  | {
      t: 'event';
      player: number;
      kind: EventKind;
      at: number;
      to?: number;
      stars?: number;
      toy?: string;
      gained?: 'key' | 'shield';
      empty?: boolean;
      /** Jack-in-the-Box: which way it sprang. */
      dir?: 'forward' | 'back';
      text: string;
    }
  | { t: 'win'; player: number }
  | { t: 'bonus'; player: number }
  | { t: 'next'; player: number };

export interface TurnContext {
  /** Random source for event outcomes (the same one used for dice). */
  rand: Rand;
  /** Chooses a toy for a player who found one, or null when none is due. */
  pickToy?: (player: number, state: MatchState) => string | null;
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

const emptyStats = (): PlayerStats => ({ rolls: 0, sixes: 0, ramps: 0, slides: 0, events: 0, blocked: 0, overshoots: 0 });

export function createMatch(opts: { mode: MatchMode; difficulty?: Difficulty; players: PlayerSetup[]; rand: Rand; id?: string; map?: BoardMap }): MatchState {
  const { players, rand } = opts;
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new RangeError('A match needs 2 to 4 players');
  const chars = new Set(players.map((p) => p.character));
  if (chars.size !== players.length) throw new Error('Each player needs a different character');
  if (opts.mode === 'ai') {
    const humans = players.filter((p) => p.kind === 'human').length;
    if (humans !== 1) throw new Error('Computer matches have exactly one human player');
  } else if (players.some((p) => p.kind !== 'human')) throw new Error('Pass-and-play matches are all human');
  const homeIdx = Math.max(0, players.findIndex((p) => p.home));
  return {
    version: 1,
    id: opts.id ?? `m${Math.floor(rand() * 1e9).toString(36)}${Date.now().toString(36)}`,
    mode: opts.mode,
    difficulty: opts.difficulty ?? 'normal',
    players: players.map((p, i) => ({
      name: p.name,
      character: p.character,
      kind: p.kind,
      home: i === homeIdx,
      pos: START,
      key: false,
      shield: false,
      stars: 0,
      toys: [],
      opened: [],
      seen: [],
      stats: emptyStats(),
    })),
    order: shuffle(
      rand,
      players.map((_, i) => i),
    ),
    turn: 0,
    turnCount: 0,
    bonusRoll: false,
    lastRoll: null,
    winner: null,
    ...(opts.map && opts.map.kind !== 'classic' ? { map: opts.map } : {}),
  };
}

export function currentPlayer(state: MatchState): number {
  return state.order[state.turn];
}

/** Players ordered by board position (furthest first). Ties keep turn order. */
export function standings(state: MatchState): number[] {
  const rankOf = new Map(state.order.map((p, i) => [p, i]));
  return state.players
    .map((_, i) => i)
    .sort((a, b) => {
      if (state.winner === a) return -1;
      if (state.winner === b) return 1;
      return state.players[b].pos - state.players[a].pos || rankOf.get(a)! - rankOf.get(b)!;
    });
}

const forward = (pos: number, n: number) => Math.min(FINISH - 1, pos + n);
const back = (pos: number, n: number) => Math.max(START, pos - n);

function clone(state: MatchState): MatchState {
  return {
    ...state,
    order: [...state.order],
    players: state.players.map((p) => ({ ...p, toys: [...p.toys], opened: [...p.opened], seen: [...p.seen], stats: { ...p.stats } })),
  };
}

/**
 * Plays one turn. `roll` must be 1-6 (from `rollDie`). `useKey` spends a held Wind-Up Key for a
 * bonus roll straight after this one. Throws if the match is already won.
 */
export function takeTurn(state: MatchState, input: { roll: number; useKey?: boolean }, ctx: TurnContext): { state: MatchState; steps: Step[] } {
  if (state.winner !== null) throw new Error('The match is over');
  const { roll } = input;
  if (!Number.isInteger(roll) || roll < 1 || roll > 6) throw new RangeError(`Bad roll ${roll}`);
  const s = clone(state);
  const who = currentPlayer(s);
  const p = s.players[who];
  const steps: Step[] = [];
  const isBonus = s.bonusRoll;
  s.bonusRoll = false;
  let earnBonus = false;
  const usedKey = !!input.useKey && p.key && !isBonus;
  if (usedKey) {
    p.key = false;
    earnBonus = true;
  }
  s.lastRoll = roll;
  p.stats.rolls++;
  if (roll === 6) p.stats.sixes++;
  steps.push({ t: 'roll', player: who, value: roll, usedKey, bonus: isBonus });

  const target = p.pos + roll;
  if (target > FINISH) {
    p.stats.overshoots++;
    steps.push({ t: 'overshoot', player: who, need: FINISH - p.pos });
  } else {
    const path: number[] = [];
    for (let sq = p.pos + 1; sq <= target; sq++) path.push(sq);
    steps.push({ t: 'walk', player: who, path });
    p.pos = target;
    if (p.pos === FINISH) {
      s.winner = who;
      steps.push({ t: 'win', player: who });
      return { state: s, steps };
    }
    resolveLanding(s, who, steps, ctx);
  }

  if (earnBonus) {
    s.bonusRoll = true;
    steps.push({ t: 'bonus', player: who });
  } else {
    s.turn = (s.turn + 1) % s.order.length;
    s.turnCount++;
    steps.push({ t: 'next', player: currentPlayer(s) });
  }
  return { state: s, steps };
}

/** What happens on the square a player has just landed on. At most one event and one ramp or slide. */
function resolveLanding(s: MatchState, who: number, steps: Step[], ctx: TurnContext) {
  const p = s.players[who];
  const map = mapOf(s);
  const event = eventAt(p.pos, map);
  if (event) {
    applyEvent(s, map, who, event, steps, ctx);
    // Events are designed to land on plain squares, but if one ever lands on a ramp or slide it
    // is followed once (never another event), so movement can't loop.
    rampOrSlide(map, p, who, steps);
    return;
  }
  rampOrSlide(map, p, who, steps);
}

function rampOrSlide(map: BoardMap, p: MatchPlayer, who: number, steps: Step[]) {
  const ramp = rampAt(p.pos, map);
  if (ramp) {
    steps.push({ t: 'ramp', player: who, from: ramp.from, to: ramp.to });
    p.pos = ramp.to;
    p.stats.ramps++;
    return;
  }
  const slide = slideAt(p.pos, map);
  if (slide) {
    if (p.shield) {
      p.shield = false;
      p.stats.blocked++;
      steps.push({ t: 'shield', player: who, at: p.pos });
      return;
    }
    steps.push({ t: 'slide', player: who, from: slide.from, to: slide.to });
    p.pos = slide.to;
    p.stats.slides++;
  }
}

function moveBack(p: MatchPlayer, who: number, n: number, steps: Step[]): number | null {
  if (p.shield) {
    p.shield = false;
    p.stats.blocked++;
    steps.push({ t: 'shield', player: who, at: p.pos });
    return null;
  }
  return back(p.pos, n);
}

function applyEvent(s: MatchState, map: BoardMap, who: number, kind: EventKind, steps: Step[], ctx: TurnContext) {
  const p = s.players[who];
  const at = p.pos;
  p.stats.events++;
  if (!p.seen.includes(kind)) p.seen.push(kind);
  const push = (e: Omit<Extract<Step, { t: 'event' }>, 't' | 'player' | 'kind' | 'at'>) => steps.push({ t: 'event', player: who, kind, at, ...e });

  switch (kind) {
    case 'jack': {
      if (ctx.rand() < JACK_FORWARD_CHANCE) {
        p.pos = forward(at, JACK_FORWARD);
        push({ to: p.pos, dir: 'forward', text: `Springs you forward ${JACK_FORWARD}!` });
      } else {
        const sp = steps.length;
        const to = moveBack(p, who, JACK_BACK, steps);
        // shield step (if any) was pushed by moveBack: show the event first
        const ev = { t: 'event' as const, player: who, kind, at, dir: 'back' as const, to: to ?? at, text: to === null ? 'Your bubble keeps you safe!' : `Wobbles you back ${JACK_BACK}.` };
        steps.splice(sp, 0, ev);
        if (to !== null) p.pos = to;
      }
      return;
    }
    case 'rocket':
      p.pos = forward(at, ROCKET);
      push({ to: p.pos, text: `Zoom forward ${ROCKET}!` });
      return;
    case 'bouncy': {
      const n = between(ctx.rand, BOUNCY_MIN, BOUNCY_MAX);
      p.pos = forward(at, n);
      push({ to: p.pos, text: `Bounce forward ${n}!` });
      return;
    }
    case 'train': {
      const stop = trainStop(at, map);
      p.pos = Math.min(FINISH - 1, Math.max(at, stop));
      push({ to: p.pos, text: `Choo choo! Ride to square ${p.pos}.` });
      return;
    }
    case 'tumble':
    case 'slippery': {
      const n = kind === 'tumble' ? TUMBLE : SLIPPERY;
      const sp = steps.length;
      const to = moveBack(p, who, n, steps);
      steps.splice(sp, 0, { t: 'event', player: who, kind, at, to: to ?? at, text: to === null ? 'Your bubble keeps you safe!' : kind === 'tumble' ? `Tumble back ${n}.` : `Slip back ${n}.` });
      if (to !== null) p.pos = to;
      return;
    }
    case 'windup':
      if (p.key) {
        push({ empty: true, text: 'You already have a key. Use it before you roll!' });
      } else {
        p.key = true;
        push({ gained: 'key', text: 'Use it on a later turn for an extra roll!' });
      }
      return;
    case 'bubble':
      if (p.shield) {
        push({ empty: true, text: 'Your bubble is still shining!' });
      } else {
        p.shield = true;
        push({ gained: 'shield', text: 'It will stop your next slide or slip!' });
      }
      return;
    case 'treasure': {
      if (p.opened.includes(at)) {
        push({ empty: true, text: 'You already opened this chest.' });
        return;
      }
      p.opened.push(at);
      p.stars += TREASURE_STARS;
      const toy = ctx.pickToy?.(who, s) ?? null;
      if (toy) p.toys.push(toy);
      push({ stars: TREASURE_STARS, toy: toy ?? undefined, text: toy ? `${TREASURE_STARS} stars and a toy!` : `${TREASURE_STARS} bonus stars!` });
      return;
    }
    case 'golden': {
      if (p.opened.includes(at)) {
        push({ empty: true, text: 'This ticket has already been used.' });
        return;
      }
      p.opened.push(at);
      p.stars += GOLDEN_STARS;
      push({ stars: GOLDEN_STARS, text: `${GOLDEN_STARS} bonus stars!` });
      return;
    }
    case 'gift': {
      const toy = ctx.pickToy?.(who, s) ?? null;
      if (toy) {
        p.toys.push(toy);
        push({ toy, text: 'A new toy for your collection!' });
      } else {
        p.stars += GIFT_FALLBACK_STARS;
        push({ stars: GIFT_FALLBACK_STARS, text: `${GIFT_FALLBACK_STARS} bonus stars!` });
      }
      return;
    }
  }
}

/** Checks a saved match is usable (used when resuming). */
export function isValidMatch(raw: unknown): raw is MatchState {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as Partial<MatchState>;
  if (m.version !== 1 || typeof m.id !== 'string' || !Array.isArray(m.players) || !Array.isArray(m.order)) return false;
  const n = m.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS || m.order.length !== n) return false;
  if (new Set(m.order).size !== n || m.order.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) return false;
  if (!Number.isInteger(m.turn) || m.turn! < 0 || m.turn! >= n) return false;
  if (m.winner !== null && m.winner !== undefined) return false;
  if (m.map !== undefined && !isValidMap(m.map)) return false;
  return m.players.every(
    (p) =>
      p &&
      typeof p.name === 'string' &&
      typeof p.character === 'string' &&
      (p.kind === 'human' || p.kind === 'ai') &&
      Number.isInteger(p.pos) &&
      p.pos >= START &&
      p.pos < FINISH &&
      Array.isArray(p.toys) &&
      Array.isArray(p.opened) &&
      Array.isArray(p.seen) &&
      !!p.stats,
  );
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/**
 * Loads a saved match, mending small damage so it can always be played to the end: missing
 * counts become 0, a missing difficulty becomes Normal and exactly one human is the home player
 * (without one, nobody would be paid). Returns null when the match can't be used at all.
 */
export function repairMatch(raw: unknown): MatchState | null {
  if (!isValidMatch(raw)) return null;
  const mode: MatchMode = raw.players.some((p) => p.kind === 'ai') ? 'ai' : 'local';
  const marked = raw.players.findIndex((p) => p.home === true && p.kind === 'human');
  const home = marked >= 0 ? marked : raw.players.findIndex((p) => p.kind === 'human');
  if (home < 0) return null;
  const roll = raw.lastRoll;
  return {
    ...raw,
    mode,
    difficulty: raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'normal',
    turnCount: count(raw.turnCount),
    bonusRoll: raw.bonusRoll === true,
    lastRoll: Number.isInteger(roll) && roll! >= 1 && roll! <= 6 ? roll : null,
    winner: null,
    players: raw.players.map((p, i) => {
      const stats = emptyStats();
      for (const k of Object.keys(stats) as (keyof PlayerStats)[]) stats[k] = count(p.stats[k]);
      return {
        ...p,
        home: i === home,
        key: p.key === true,
        shield: p.shield === true,
        stars: count(p.stars),
        toys: p.toys.filter((t) => typeof t === 'string'),
        opened: p.opened.filter((sq) => Number.isInteger(sq)),
        seen: p.seen.filter((k) => Object.hasOwn(EVENTS, k)),
        stats,
      };
    }),
  };
}
