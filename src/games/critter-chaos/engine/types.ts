import type { AbilityId, AbilityStats } from '../data/abilities';
import type { BossDef, BossMove, EnemyDef } from '../data/creatures';

/** Things that live in the simulation. All of them are pooled and reused (see pool.ts). */

export interface Enemy {
  /** New for every spawn, so a stale reference can be told apart from a reused object. */
  uid: number;
  alive: boolean;
  def: EnemyDef;
  boss: BossDef | null;
  elite: boolean;
  x: number;
  y: number;
  /** Where it is heading (for facing and leaning). */
  vx: number;
  vy: number;
  /** Push from hits, fades quickly. */
  kx: number;
  ky: number;
  /** Height off the ground (hops). */
  z: number;
  r: number;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  xp: number;
  /** Animation clock, with a random start. */
  t: number;
  phase: number;
  flash: number;
  stun: number;
  /** Seconds left trapped in a bubble (for drawing; also stunned). */
  bubbled: number;
  flyCd: number;
  /** Wait before the next bump from something that rolls or flies right through. */
  rollCd: number;
  /** Seconds left moving slowly, and how fast it still goes (1 = normal). */
  slowT: number;
  slowK: number;
  /** Seconds left dancing (for drawing; also stunned). */
  dance: number;
  /** Small state machine used by shooters, circlers, chargers and bosses. */
  state: number;
  st: number;
  ang: number;
  /** Boss extras. */
  move: BossMove | null;
  moveI: number;
  reps: number;
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  fire: number;
  /** Tricks (see tricks.ts): the bend of a curve, which way to look (0 = wherever it is going), who to follow. */
  cx: number;
  cy: number;
  look: number;
  lead: Enemy | null;
  leadUid: number;
}

export type ShotKind = 'acorn' | 'berry' | 'bolt' | 'zap' | 'bubble' | 'mushroom' | 'mini' | 'mine' | 'bomblet' | 'star' | 'wave'
  | 'snowball' | 'banana' | 'puddle' | 'tide' | 'flower' | 'seed';

/** Something the player's critter has launched. */
export interface Shot {
  kind: ShotKind;
  src: AbilityId;
  evo: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  area: number;
  dmg: number;
  age: number;
  life: number;
  pierce: number;
  bounce: number;
  rot: number;
  spin: number;
  /** Seconds until it does its next thing, and between two of them. */
  tick: number;
  rate: number;
  /** Picks a colour or shape variant when drawing. */
  tint: number;
  hits: Int32Array;
  hitI: number;
}

export interface FoeShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  life: number;
  age: number;
  color: string;
}

export interface Gem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  v: number;
  /** 0 blue, 1 green, 2 pink, 3 gold. */
  tier: number;
  pull: boolean;
  age: number;
}

export type PickupKind = 'heart' | 'magnet' | 'bomb' | 'snow' | 'coin' | 'chest';

export interface Pickup {
  kind: PickupKind;
  x: number;
  y: number;
  age: number;
  /** Chests: how fancy. 0 = normal, 1 = boss. */
  tier: number;
  pull: boolean;
}

export interface Zone {
  /** slam: marked circle that lands. lane: marked line (warning only). goo: slippery trail. ink: a puddle that flies in first. */
  kind: 'slam' | 'lane' | 'goo' | 'ink';
  x: number;
  y: number;
  r: number;
  ang: number;
  len: number;
  age: number;
  life: number;
  dmg: number;
  color: string;
  /** Lobbed things fly in from here. */
  fromX: number;
  fromY: number;
  lob: boolean;
}

export interface Friend {
  x: number;
  y: number;
  ang: number;
  cd: number;
}

/** An ability in use during a run. */
export interface Weapon {
  id: AbilityId;
  level: number;
  evolved: boolean;
  /** Final numbers, with passive items and bonuses included. */
  s: AbilityStats;
  cd: number;
  t: number;
  tick: number;
  /** Shots still waiting in this burst. */
  queue: number;
  queueT: number;
  ang: number;
  on: boolean;
  friends: Friend[];
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  hp: number;
  moving: boolean;
  /** Last direction, for aiming when nothing is close. */
  dirX: number;
  dirY: number;
  invuln: number;
  hurtT: number;
  castT: number;
  boost: number;
  slow: number;
  shield: number;
  shieldMax: number;
  xp: number;
  level: number;
  revives: number;
}

export type EventKind =
  | 'hit' | 'pop' | 'elitePop' | 'bossPop' | 'boom' | 'throw' | 'gem' | 'pickup' | 'hurt' | 'block' | 'shieldUp'
  | 'levelup' | 'evolve' | 'upgrade' | 'bossWarn' | 'bossIn' | 'stampede' | 'eliteIn' | 'revive' | 'land' | 'foeShot'
  | 'feature' | 'evoReady' | 'bounce' | 'victory' | 'defeat' | 'bossMove' | 'trapped' | 'finalPop'
  /** Lightning from (x, y) to (a, b). */
  | 'arc'
  | 'beat' | 'splash' | 'burst' | 'perk'
  /** Creature tricks: a hit bounced off a shell, fluff came off, an egg hatched... */
  | 'tonk' | 'fluff' | 'hatch' | 'peek' | 'beep' | 'whizz' | 'squirt';

export interface SimEvent {
  k: EventKind;
  x: number;
  y: number;
  a: number;
  b: number;
  s: string;
}
