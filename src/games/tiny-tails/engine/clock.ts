/**
 * Time providers.
 *
 * The simulation uses TWO separate notions of time, on purpose:
 *  - `now()` is absolute time (ms since 1970, UTC). All need changes, ageing and illness use
 *    the difference between absolute timestamps, so time zones and daylight saving never make
 *    the pet lose or gain time.
 *  - `local(ms)` turns an absolute timestamp into the wall-clock hour where the player is. It is
 *    only used for the day/night cycle (bedtimes, the window sky, the clock on screen).
 *
 * Tests inject their own clock so days and weeks can pass instantly.
 */

export interface LocalTime {
  /** Fractional local hour, 0 <= hour < 24 (e.g. 19.5 = half past seven in the evening). */
  hour: number;
  /** Local calendar day, e.g. "2026-12-1". */
  dayKey: string;
}

export interface Clock {
  now(): number;
  local(ms: number): LocalTime;
}

export function localFromDate(d: Date): LocalTime {
  return {
    hour: d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600,
    dayKey: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
  };
}

/** The real device clock in the device's current time zone. */
export const systemClock: Clock = {
  now: () => Date.now(),
  local: (ms) => localFromDate(new Date(ms)),
};

/**
 * A controllable clock for tests and the dev console. `utcOffsetHours(ms)` gives the local
 * offset at each instant, so tests can model daylight saving switches and travelling between
 * time zones.
 */
export interface FakeClock extends Clock {
  set(ms: number): void;
  advance(ms: number): void;
  setOffset(fn: number | ((ms: number) => number)): void;
}

export function createFakeClock(startMs: number, utcOffsetHours: number | ((ms: number) => number) = 0): FakeClock {
  let t = startMs;
  let offset = typeof utcOffsetHours === 'function' ? utcOffsetHours : () => utcOffsetHours;
  return {
    now: () => t,
    local(ms) {
      const shifted = new Date(ms + offset(ms) * 3_600_000);
      return {
        hour: shifted.getUTCHours() + shifted.getUTCMinutes() / 60 + shifted.getUTCSeconds() / 3600,
        dayKey: `${shifted.getUTCFullYear()}-${shifted.getUTCMonth() + 1}-${shifted.getUTCDate()}`,
      };
    },
    set(ms) {
      t = ms;
    },
    advance(ms) {
      t += ms;
    },
    setOffset(fn) {
      offset = typeof fn === 'function' ? fn : () => fn;
    },
  };
}

/** A clock that runs ahead of the real one by an adjustable amount (dev console "skip time"). */
export function createOffsetClock(base: Clock = systemClock): Clock & { skip(ms: number): void; offset(): number } {
  let extra = 0;
  return {
    now: () => base.now() + extra,
    local: (ms) => base.local(ms),
    skip(ms) {
      extra += ms;
    },
    offset: () => extra,
  };
}

export const HOUR = 3_600_000;
export const MINUTE = 60_000;
export const DAY = 24 * HOUR;

/** True when `hour` is inside a window that may wrap past midnight (e.g. 20 -> 7). */
export function inWindow(hour: number, start: number, end: number): boolean {
  return start <= end ? hour >= start && hour < end : hour >= start || hour < end;
}

export function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
