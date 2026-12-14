/** Physics tuning. All distances are in tiles, all times in seconds of game time. */

/** Fixed simulation step. Physics never depends on the screen's frame rate. */
export const STEP = 1 / 120;

export const GRAVITY = 64;
/** Apex 2 tiles, 0.5 s in the air. */
export const JUMP_VELOCITY = 16;
/** Bounce pads: apex ~4 tiles. */
export const PAD_VELOCITY = 22.6;
/** Air rings: a fresh, slightly smaller jump. */
export const ORB_VELOCITY = 15;
export const MAX_FALL_SPEED = 28;
/** Time in the air for a normal jump from flat ground. */
export const JUMP_AIR_TIME = (2 * JUMP_VELOCITY) / GRAVITY;

/** Parasol: the fastest Pip can fall while it is open. */
export const GLIDE_FALL_SPEED = 2.2;

/** Cloud ride: how quickly it answers, its top climbing speed, and the height band it stays in. */
export const RIDE_ACCEL = 24;
export const RIDE_SPEED = 5;
export const RIDE_MIN = 0.5;
export const RIDE_MAX = 5.6;

/** Seconds nothing can hurt Pip after a bubble pops. */
export const SAFE_TIME = 1.1;
/** A bubble also rescues Pip from a gap, with a bounce this strong. */
export const RESCUE_VELOCITY = 20;
export const PICKUP_RADIUS = 0.75;

/** Pip's solid box, relative to its bottom-left corner (x, y). */
export const SOLID_LEFT = 0.08;
export const SOLID_RIGHT = 0.92;
export const PLAYER_HEIGHT = 0.92;

/** Below this, Pip has fallen into a gap. */
export const FALL_LIMIT = -3;

export const STAR_RADIUS = 0.62;
export const ORB_RADIUS = 0.85;

/**
 * How forgiving the game is. Easy Mode slows time (so every jump has the same shape and
 * every level stays possible) and makes hitboxes and timing windows kinder.
 */
export interface Rules {
  /** Seconds after running off an edge when a jump still works. */
  coyote: number;
  /** Seconds a tap is remembered before landing. */
  buffer: number;
  /** Pip's hazard box is shrunk by this much on every side. */
  hazardInset: number;
  /** Half width of a spike's deadly core. */
  spikeHalfWidth: number;
  /** Fraction of a spike's height that is deadly. */
  spikeHeight: number;
  /** Landing this close below a ledge's top still counts as landing on it. */
  stepUp: number;
  /** Multiplies the speed of time. */
  timeScale: number;
  /** Moving hazards' deadly radius = r * this. */
  bobberScale: number;
  /** Restart from the last checkpoint instead of the beginning. */
  checkpoints: boolean;
}

export const NORMAL_RULES: Rules = {
  coyote: 0.08,
  buffer: 0.13,
  hazardInset: 0.2,
  spikeHalfWidth: 0.2,
  spikeHeight: 0.6,
  stepUp: 0.3,
  timeScale: 1,
  bobberScale: 0.78,
  checkpoints: false,
};

export const EASY_RULES: Rules = {
  coyote: 0.14,
  buffer: 0.2,
  hazardInset: 0.27,
  spikeHalfWidth: 0.15,
  spikeHeight: 0.5,
  stepUp: 0.45,
  timeScale: 0.8,
  bobberScale: 0.62,
  checkpoints: true,
};

/**
 * Stricter than the real game: no coyote time, no tap buffer, bigger hitboxes.
 * Level tests prove early levels can be beaten even with these, which leaves a comfortable
 * margin for real children with the normal rules.
 */
export const STRICT_RULES: Rules = {
  coyote: 0,
  buffer: 0,
  hazardInset: 0.12,
  spikeHalfWidth: 0.25,
  spikeHeight: 0.68,
  stepUp: 0.15,
  timeScale: 1,
  bobberScale: 0.9,
  checkpoints: false,
};
