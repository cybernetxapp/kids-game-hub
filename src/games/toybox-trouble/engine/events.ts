import type { EventKind } from './board';

/**
 * Surprise squares. Every event says exactly what can happen (`odds`), so outcomes are fair and
 * understandable. `timing` separates effects that happen now from ones kept for a later turn.
 */
export interface EventDef {
  kind: EventKind;
  name: string;
  /** Short line shown when it happens. */
  blurb: string;
  /** What can happen, shown in the board guide. */
  odds: string;
  timing: 'now' | 'later';
  good: boolean | 'mixed';
}

export const EVENTS: Readonly<Record<EventKind, EventDef>> = {
  jack: {
    kind: 'jack',
    name: 'Jack-in-the-Box',
    blurb: 'Pop! Out springs a jolly jester!',
    odds: '2 in 3: spring forward 3. 1 in 3: wobble back 2.',
    timing: 'now',
    good: 'mixed',
  },
  treasure: {
    kind: 'treasure',
    name: 'Treasure Chest',
    blurb: 'A treasure chest full of goodies!',
    odds: 'First time each match: 3 bonus stars and a toy to keep.',
    timing: 'now',
    good: true,
  },
  rocket: {
    kind: 'rocket',
    name: 'Rocket Boost',
    blurb: '3, 2, 1... blast off!',
    odds: 'Always zoom forward 5.',
    timing: 'now',
    good: true,
  },
  windup: {
    kind: 'windup',
    name: 'Wind-Up Robot',
    blurb: 'The robot gives you a wind-up key!',
    odds: 'Keep a key. Use it on a later turn for one extra roll.',
    timing: 'later',
    good: true,
  },
  tumble: {
    kind: 'tumble',
    name: 'Toybox Tumble',
    blurb: 'Whoops! The toybox tips over!',
    odds: 'Always tumble back 3.',
    timing: 'now',
    good: false,
  },
  bouncy: {
    kind: 'bouncy',
    name: 'Bouncy Castle',
    blurb: 'Boing, boing, BOING!',
    odds: 'Bounce forward 1, 2 or 3 (all equally likely).',
    timing: 'now',
    good: true,
  },
  gift: {
    kind: 'gift',
    name: 'Mystery Gift',
    blurb: 'A present with a big bow!',
    odds: 'A toy you haven\u2019t found yet (or 2 stars when you have them all).',
    timing: 'now',
    good: true,
  },
  train: {
    kind: 'train',
    name: 'Toy Train',
    blurb: 'All aboard the choo-choo shortcut!',
    odds: 'Always ride the train to its next stop.',
    timing: 'now',
    good: true,
  },
  slippery: {
    kind: 'slippery',
    name: 'Slippery Blocks',
    blurb: 'Wibble, wobble... slip!',
    odds: 'Always slip back 2.',
    timing: 'now',
    good: false,
  },
  golden: {
    kind: 'golden',
    name: 'Golden Ticket',
    blurb: 'A shiny golden ticket!',
    odds: 'First time each match: 5 bonus stars.',
    timing: 'now',
    good: true,
  },
  bubble: {
    kind: 'bubble',
    name: 'Bubble Shield',
    blurb: 'A magic bubble wraps around you!',
    odds: 'Keep a shield. It stops your next slide or slip back.',
    timing: 'later',
    good: true,
  },
};

export const EVENT_KINDS = Object.keys(EVENTS) as EventKind[];

export const JACK_FORWARD = 3;
export const JACK_BACK = 2;
/** Chance the Jack-in-the-Box springs forward. */
export const JACK_FORWARD_CHANCE = 2 / 3;
export const ROCKET = 5;
export const TUMBLE = 3;
export const SLIPPERY = 2;
export const BOUNCY_MIN = 1;
export const BOUNCY_MAX = 3;
export const TREASURE_STARS = 3;
export const GOLDEN_STARS = 5;
export const GIFT_FALLBACK_STARS = 2;
