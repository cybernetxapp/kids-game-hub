/**
 * How fast a run unfolds. Everything that decides "too quick" or "too hectic" is here, so the feel
 * of the game can be changed in one place. The balance tests play whole runs, so run them after.
 */
export const PACE = {
  /** Stars needed for the next level: base + level * perLevel + level² * perLevelSq. */
  xp: { base: 4, perLevel: 5, perLevelSq: 0.75 },
  /** The level a typical player gains each minute; creatures toughen up to match. */
  levelsPerMinute: 4.5,

  /** No evolution before this many seconds, and at least this long between two of them. */
  evolveFrom: 180,
  evolveGap: 45,

  /** Upgrades in a chest from a golden critter, and from a boss. */
  chest: 1,
  bossChest: 2,
  /** Shiny acorns in those chests (and a few more at random). */
  chestCoins: 20,
  bossChestCoins: 60,
  /** Golden critters: the first one, then the wait, which shrinks a little every minute. Seconds. */
  eliteFrom: 70,
  eliteEvery: 55,
  eliteSooner: 3,
  eliteMin: 22,

  /** How many creatures should be around, by minutes played. */
  crowd: [[0, 5], [0.5, 11], [1, 21], [2, 41], [3, 63], [4, 85], [5, 107], [6, 124], [8, 143], [12, 165]] as readonly (readonly [number, number])[],
  /** How quickly the crowd fills up again: base + minutes * perMinute + missing * perMissing, each second. */
  spawn: { base: 0.77, perMinute: 1.2, perMissing: 0.12 },
  /** Stampedes: the first one, the wait between them (seconds), and how many run in. */
  stampedeFrom: 130,
  stampedeEvery: 75,
  stampede: { base: 7, perMinute: 3.6, max: 28 },

  /** Creature health: 1 + x * a + x² * b + x³ * c, where x is minutes played. */
  toughen: { a: 0.108, b: 0.09, c: 0.0198 },
} as const;
