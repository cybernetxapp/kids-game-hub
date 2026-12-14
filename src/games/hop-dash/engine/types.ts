/**
 * Level data types. Levels are plain data (see ../levels), so new levels never need engine changes.
 *
 * Coordinates are in tiles. 1 tile = the size of Pip, the hero.
 * x grows to the right, y grows UP, and the ground surface is y = 0.
 */

export type ThemeId = 'sunny' | 'candy' | 'ocean' | 'jungle' | 'galaxy' | 'frost' | 'dino' | 'cloud';

/** Solid box. Land on top; bumping the side ends the run. */
export interface BlockObj {
  type: 'block';
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A hazard pointing up, standing on `y`. `h` is 1 (normal) or 0.5 (small). */
export interface SpikeObj {
  type: 'spike';
  x: number;
  y: number;
  h: number;
}

/** Bounce pad: touching it launches Pip high. */
export interface PadObj {
  type: 'pad';
  x: number;
  y: number;
}

/** Air ring: tap while touching it to jump again in mid-air. (x, y) is its centre. */
export interface OrbObj {
  type: 'orb';
  x: number;
  y: number;
}

/** Collectible star. (x, y) is its centre. Each level has exactly three. */
export interface StarObj {
  type: 'star';
  x: number;
  y: number;
}

/** Solid platform that bobs up and down with the music. `y` is its resting top. */
export interface PlatformObj {
  type: 'platform';
  x: number;
  y: number;
  w: number;
  /** Vertical travel either side of `y`, in tiles. */
  amp: number;
  /** One full cycle, in beats. */
  period: number;
  /** 0..1 offset into the cycle. */
  phase: number;
}

/** Round moving hazard (jellyfish, bee, comet...) bobbing around its centre. */
export interface BobberObj {
  type: 'bobber';
  x: number;
  y: number;
  amp: number;
  period: number;
  phase: number;
  /** Radius in tiles. */
  r: number;
}

/** Bubble shield: catch it and the next bump only pops the bubble. (x, y) is its centre. */
export interface BubbleObj {
  type: 'bubble';
  x: number;
  y: number;
}

/** Parasol: from here until `until`, holding while falling makes Pip drift down slowly. */
export interface ParasolObj {
  type: 'parasol';
  x: number;
  y: number;
  until: number;
}

/** Cloud ride: Pip flies from `x` to `until`. Hold to rise, let go to sink. */
export interface RideObj {
  type: 'ride';
  x: number;
  until: number;
}

/** Sparkle that marks a good path. Just for fun: never counted or required. */
export interface SparkObj {
  type: 'spark';
  x: number;
  y: number;
}

/** A friendly signpost with a hint. Purely visual. */
export interface SignObj {
  type: 'sign';
  x: number;
  text: string;
}

export type LevelObject = BlockObj | SpikeObj | PadObj | OrbObj | StarObj | PlatformObj | BobberObj | SignObj | BubbleObj | ParasolObj | RideObj | SparkObj;

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface LevelDef {
  id: string;
  name: string;
  /** One short line shown on the level card. */
  tagline: string;
  difficulty: Difficulty;
  theme: ThemeId;
  /** Song id from audio/songs.ts. */
  song: string;
  bpm: number;
  /** Running speed in tiles per second. */
  speed: number;
  /** x of the finish line. */
  length: number;
  /** Solid ground at y = 0, as [fromX, toX] spans. Anything between spans is a gap. */
  ground: Array<[number, number]>;
  objects: LevelObject[];
  /** Safe x positions on flat ground where Easy Mode saves a checkpoint. */
  checkpoints: number[];
  /** Endless Hop only: the worlds Pip runs through, in order of `from`. */
  zones?: Zone[];
}

/** A stretch of an endless run that has its own scenery and song. */
export interface Zone {
  from: number;
  name: string;
  theme: ThemeId;
  song: string;
}
