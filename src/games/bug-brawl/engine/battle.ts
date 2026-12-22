import { abilityById, type AbilityDef, type FxStyle } from '../data/abilities';
import { ARENA_D, ARENA_W, arenaById, climbArena, type ArenaDef, type PropType } from '../data/arenas';
import { CLASSES, DEF_K, type BasicStyle, type ClassDef, type DodgeStyle, type HeavyStyle, type MovementStyle, type SkillFlag, type Stats } from '../data/classes';
import type { Look } from '../data/cosmetics';
import { opponentById, type BossPhase, type OpponentDef, type Personality } from '../data/opponents';
import { speciesById, type SpeciesDef } from '../data/species';
import { aiInput, createAi, type AiState } from './ai';
import { insectStats, loadoutFor, opponentStats, skillEffects, skillFlags, VERSUS_EDGE, type AbilitySlot, type TreeChoices } from './rules';
import { mulberry32 } from './rng';

/**
 * The real-time battle simulation. Runs at a fixed 60 steps per second with no drawing, so it
 * can be tested and simulated quickly (engine/sim.ts plays whole battles in milliseconds).
 *
 * Arena coordinates: x 0..20 left→right, y 0..6 back→front, z = height above the floor.
 * Side 0 is the player's team (the player plus helpers), side 1 the opponents.
 */

export const STEP = 1 / 60;

export interface Input {
  /** Movement, -1..1 on each axis. */
  mx: number;
  my: number;
  /** Attack button is held down. */
  attack: boolean;
  /** Pressed this step. */
  dodge: boolean;
  s1: boolean;
  s2: boolean;
  def: boolean;
  /** Ability buttons still held down (for moves you hold, like the cicada's song). Left out by the AI. */
  hold1?: boolean;
  hold2?: boolean;
  holdDef?: boolean;
  /** Bug Buddies: swap with the bug that is resting. */
  swap?: boolean;
}

export const NO_INPUT: Input = { mx: 0, my: 0, attack: false, dodge: false, s1: false, s2: false, def: false };

export interface FighterSetup {
  species: string;
  level: number;
  /** Opponent definition id (AI personality, abilities, champion phases). */
  opponent?: string;
  tree?: TreeChoices;
  look?: Look;
}

export interface BattleSetup {
  arena: string;
  player: FighterSetup;
  waves: FighterSetup[][];
  easy: boolean;
  seed: number;
  /** Bug Buddies: a second bug that rests on the side and can swap in. */
  buddy?: FighterSetup;
  /** Two players: the second child's bug. No waves are used. */
  rival?: FighterSetup;
  /** Beanstalk Climb: waves that never run out (used instead of `waves`). */
  endless?: (wave: number) => FighterSetup[];
  /** Opponent health and attack multipliers (quicker fights in some modes). */
  foeHp?: number;
  foeAtk?: number | ((wave: number) => number);
  /** Health the player gets back between waves, as a fraction (0.35 unless given). */
  waveHeal?: number;
  /** The player insect is controlled by the AI (simulations, demo). */
  autoplay?: boolean;
  /** AI skill for autoplay (0..1). */
  autoSkill?: number;
}

export type ActionKind = 'basic' | 'charging' | 'heavy' | 'ability' | 'dodge' | 'guard';

export interface Action {
  kind: ActionKind;
  t: number;
  dur: number;
  /** Basic: index in the combo chain. */
  idx?: number;
  hitDone?: boolean;
  hit?: Set<number>;
  /** Heavy: charge level 0..1. */
  power?: number;
  ability?: AbilityDef;
  slot?: AbilitySlot | 'ai';
  phase?: 'windup' | 'active' | 'recover';
  /** Movement direction for charges, dashes and dodges. */
  dx?: number;
  dy?: number;
  /** Leap: start and end. */
  fromX?: number;
  fromY?: number;
  toX?: number;
  toY?: number;
  /** Repeat counter (flurry hits, dash repeats). */
  n?: number;
  next?: number;
  /** Telegraph shown for this action. */
  tele?: Telegraph;
}

export interface Buff {
  stat: keyof Pick<Stats, 'atk' | 'def' | 'speed' | 'atkSpeed'>;
  mult: number;
  t: number;
}

export interface Telegraph {
  shape: 'circle' | 'line';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  r: number;
  t: number;
  dur: number;
  side: 0 | 1;
  /** Opponent moves get a big red warning; the player's own a soft hint. */
  danger: boolean;
}

export interface Projectile {
  id: number;
  side: 0 | 1;
  owner: Fighter;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  power: number;
  knock: number;
  stun: number;
  fx: FxStyle;
  color: string;
  ability?: AbilityDef;
  hit: Set<number>;
  pierce: boolean;
  heavy?: boolean;
  wide?: number;
  homing?: number;
  age: number;
}

export interface Cloud {
  id: number;
  side: 0 | 1;
  owner: Fighter | null;
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
  /** Damage per second as a fraction of the owner's attack. */
  power: number;
  slow: number;
  blind: boolean;
  /** Healing per second for friends, fraction of max health. */
  heal: number;
  fx: FxStyle;
  color: string;
  tick: number;
  /** Drags bugs on the ground towards the middle. */
  pull: number;
}

export interface Trap {
  id: number;
  side: 0 | 1;
  owner: Fighter;
  x: number;
  y: number;
  r: number;
  life: number;
  power: number;
  stun: number;
  armed: number;
  fx: FxStyle;
}

export interface PropState {
  type: PropType;
  x: number;
  y: number;
  r: number;
  hue: number;
  size: number;
  vx: number;
  vy: number;
  spin: number;
  /** Cooldown (flowers, mushrooms) / squash animation. */
  cd: number;
  squash: number;
}

export type BattleEvent =
  | { type: 'hit'; x: number; y: number; z: number; dmg: number; crit: boolean; heavy: boolean; target: number; source: number; fx: FxStyle; color: string; blocked: boolean; side: 0 | 1 }
  | { type: 'dodge'; x: number; y: number; target: number }
  | { type: 'miss'; x: number; y: number }
  | { type: 'swing'; source: number; anim: string; heavy: boolean }
  | { type: 'ability'; source: number; ability: AbilityDef; side: 0 | 1 }
  | { type: 'windup'; source: number; ability: AbilityDef; side: 0 | 1 }
  | { type: 'slam'; x: number; y: number; r: number; fx: FxStyle; color: string; source: number }
  | { type: 'land'; x: number; y: number; big: boolean }
  | { type: 'shield'; target: number; color: string }
  | { type: 'shieldBreak'; target: number }
  | { type: 'heal'; target: number; amount: number }
  | { type: 'summon'; x: number; y: number; source: number }
  | { type: 'shot'; source: number; fx: FxStyle }
  | { type: 'counter'; x: number; y: number; source: number; fx: FxStyle }
  | { type: 'trap'; x: number; y: number }
  | { type: 'stun'; target: number }
  | { type: 'finisher'; source: number }
  | { type: 'ko'; target: number; helper: boolean; side: 0 | 1 }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'pollen'; x: number; y: number }
  | { type: 'dash'; source: number }
  | { type: 'phase'; message: string; source: number }
  | { type: 'wave'; n: number; total: number }
  | { type: 'swap'; source: number; forced: boolean }
  | { type: 'decoy'; x: number; y: number; source: number }
  | { type: 'vanish'; x: number; y: number; source: number }
  | { type: 'dig'; x: number; y: number; up: boolean; source: number }
  | { type: 'fight' }
  | { type: 'end'; win: boolean };

export interface BattleStats {
  damageDealt: number;
  damageTaken: number;
  maxHit: number;
  finishers: number;
  dodges: number;
  helpers: number;
  healed: number;
  abilities: number;
  time: number;
}

export interface BattleResultSummary {
  win: boolean;
  /** Player health left, 0..1. */
  hpLeft: number;
  stats: BattleStats;
  /** Opponent species ids met (for the Bug Book). */
  met: string[];
  /** Opponent ids defeated. */
  defeated: string[];
  /** Waves finished (Beanstalk Climb: leaves climbed). */
  waves: number;
}

let nextId = 1;

export class Fighter {
  readonly id = nextId++;
  readonly sp: SpeciesDef;
  readonly cls: ClassDef;
  readonly opp: OpponentDef | null;
  readonly isPlayer: boolean;
  readonly isHelper: boolean;
  /** A computer opponent (or its helper): slower wind-ups and big warnings, so it stays fair. */
  readonly foe: boolean;
  /** A pretend copy that opponents chase. */
  decoy = false;
  /** Standing still makes it invisible while this lasts. */
  hideT = 0;
  stillT = 0;
  /** Digging underground. */
  under = false;
  /** Just swapped in (drawing only). */
  swapT = 0;
  readonly owner: Fighter | null;
  readonly level: number;
  readonly look: Look;
  readonly name: string;
  side: 0 | 1;
  base: Stats;
  basic: BasicStyle;
  heavy: HeavyStyle;
  dodgeStyle: DodgeStyle;
  move: MovementStyle;
  flags: Set<SkillFlag>;
  abilities: Partial<Record<AbilitySlot, AbilityDef>> = {};
  /** AI abilities (opponents). */
  aiAbilities: AbilityDef[] = [];
  cooldowns: Record<string, number> = {};
  /** Body size (1 = normal) and collision radius. */
  size: number;
  r: number;
  x = 0;
  y = 3;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  facing: 1 | -1 = 1;
  hp: number;
  maxHp: number;
  shield = 0;
  shieldMax = 0;
  shieldT = 0;
  buffs: Buff[] = [];
  armorT = 0;
  slowT = 0;
  slowAmt = 0;
  blindT = 0;
  stunT = 0;
  stunImmuneT = 0;
  rootT = 0;
  iframes = 0;
  hitT = 0;
  lastHurt = 99;
  action: Action | null = null;
  comboIdx = 0;
  comboT = 0;
  dodgeCd = 0;
  charge = 0;
  attackHeld = false;
  /** An attack tap made during another move, done as soon as possible. */
  attackQueued = 0;
  /** Time since the last dodge ended (blade dance / surprise strike). */
  sinceDodge = 99;
  surprise = false;
  ko = false;
  koT = 0;
  gone = false;
  lifetime = Infinity;
  hopT = 0;
  walk = 0;
  speedNow = 0;
  age = 0;
  ai: AiState | null = null;
  phase = 0;
  phaseT = 0;
  personality: Personality;
  victoryT = -1;
  fxColor: string;
  enterT = 0;

  constructor(o: {
    sp: SpeciesDef;
    level: number;
    side: 0 | 1;
    player?: boolean;
    opp?: OpponentDef | null;
    tree?: TreeChoices;
    look?: Look;
    owner?: Fighter;
    helperHp?: number;
    helperAtk?: number;
    lifetime?: number;
  }) {
    this.sp = o.sp;
    this.cls = CLASSES[o.sp.cls];
    this.opp = o.opp ?? null;
    this.isPlayer = !!o.player;
    this.owner = o.owner ?? null;
    this.isHelper = !!o.owner;
    this.level = o.level;
    this.side = o.side;
    this.foe = o.owner ? o.owner.foe : o.side === 1 && !o.player;
    this.look = o.look ?? {};
    this.name = this.opp?.name ?? o.sp.name;
    const effects = o.sp.playable && !this.opp ? skillEffects(this.cls, o.level, o.tree) : [];
    this.flags = skillFlags(effects);
    this.personality = this.opp?.personality ?? 'aggressive';
    this.fxColor = o.sp.playable?.fxColor ?? this.cls.color;
    if (this.isHelper && this.owner) {
      const ob = this.owner.base;
      const tough = this.owner.flags.has('toughHelpers');
      this.base = {
        hp: Math.round(ob.hp * (o.helperHp ?? 0.12) * (tough ? 1.7 : 1)),
        atk: ob.atk * (o.helperAtk ?? 0.35) * (tough ? 1.3 : 1),
        def: ob.def * 0.6,
        speed: Math.max(3.6, CLASSES[o.sp.cls].base.speed * 1.1),
        atkSpeed: 1.2,
        mass: 0.6,
      };
      this.size = 0.5;
      this.lifetime = o.lifetime ?? 12;
      this.fxColor = this.owner.fxColor;
    } else if (this.opp) {
      this.base = opponentStats(this.opp, o.sp, o.level);
      this.size = o.sp.size;
      this.aiAbilities = this.opp.abilities.map(abilityById);
    } else {
      this.base = insectStats(o.sp, o.level, o.tree);
      this.size = o.sp.size;
      const lo = loadoutFor(o.sp, o.level, o.tree);
      this.abilities = lo;
    }
    const p = o.sp.playable;
    this.basic = { ...this.cls.basic, ...(p?.basic ?? {}) };
    this.heavy = this.cls.heavy;
    this.dodgeStyle = { ...this.cls.dodge, ...(p?.dodge ?? {}) };
    this.move = { ...this.cls.movement, ...(p?.movement ?? {}) };
    // opponents that are naturally flyers fly even if their class doesn't
    if (o.sp.art.plan === 'odonata' || o.sp.art.plan === 'bee') this.move = { ...this.move, flying: true, hover: this.move.hover || 0.8, hop: false };
    if (o.sp.art.plan === 'hopper' && !this.isHelper) this.move = { ...this.move, flying: false, hop: true, hover: 0 };
    if (this.flags.has('slippery')) this.dodgeStyle = { ...this.dodgeStyle, cooldown: this.dodgeStyle.cooldown * 0.67 };
    // very big champions grow a little less on screen so the arena never feels cramped
    if (this.size > 1.2) this.size = 1.2 + (this.size - 1.2) * 0.55;
    this.r = 0.68 * this.size;
    this.maxHp = this.base.hp;
    this.hp = this.maxHp;
  }

  get alive() {
    return !this.ko && !this.gone;
  }

  get busy() {
    return !!this.action && this.action.kind !== 'charging';
  }

  buffMult(stat: Buff['stat']): number {
    let m = 1;
    for (const b of this.buffs) if (b.stat === stat) m *= b.mult;
    return m;
  }

  /** Opponents can't find it. */
  get hidden() {
    return this.hideT > 0 && this.stillT > 0.12 && !this.action;
  }

  get flying() {
    return this.move.flying;
  }

  /** Height of the body above the floor (hover + jumps). */
  get height() {
    return this.z + (this.flying && !this.ko ? (this.move.hover ?? 0.8) : 0);
  }
}

export class Battle {
  arena: ArenaDef;
  readonly setup: BattleSetup;
  readonly rng: () => number;
  fighters: Fighter[] = [];
  projectiles: Projectile[] = [];
  clouds: Cloud[] = [];
  traps: Trap[] = [];
  telegraphs: Telegraph[] = [];
  props: PropState[] = [];
  events: BattleEvent[] = [];
  player: Fighter;
  /** Two players: the second child's bug. */
  readonly rival: Fighter | null = null;
  /** Bug Buddies: the bug resting on the side. */
  bench: Fighter | null = null;
  swapCd = 0;
  private team: Fighter[] = [];
  wave = 0;
  phase: 'intro' | 'fight' | 'break' | 'end' = 'intro';
  phaseT = 0;
  time = 0;
  result: BattleResultSummary | null = null;
  stats: BattleStats = { damageDealt: 0, damageTaken: 0, maxHit: 0, finishers: 0, dodges: 0, helpers: 0, healed: 0, abilities: 0, time: 0 };
  met = new Set<string>();
  defeated: string[] = [];
  readonly easy: boolean;
  private uid = 1;
  private autoAi: AiState | null = null;

  constructor(setup: BattleSetup) {
    this.setup = setup;
    this.easy = setup.easy;
    this.rng = mulberry32(setup.seed);
    this.arena = arenaById(setup.arena);
    const ps = speciesById(setup.player.species);
    this.player = new Fighter({ sp: ps, level: setup.player.level, side: 0, player: true, tree: setup.player.tree, look: setup.player.look });
    this.player.x = 4;
    this.player.y = ARENA_D / 2;
    this.player.facing = 1;
    this.fighters.push(this.player);
    this.team.push(this.player);
    if (setup.buddy) {
      this.bench = new Fighter({ sp: speciesById(setup.buddy.species), level: setup.buddy.level, side: 0, player: true, tree: setup.buddy.tree, look: setup.buddy.look });
      this.team.push(this.bench);
    }
    if (setup.rival) {
      const rv = new Fighter({ sp: speciesById(setup.rival.species), level: setup.rival.level, side: 1, player: true, tree: setup.rival.tree, look: setup.rival.look });
      // start close enough for both to be on screen
      this.player.x = ARENA_W / 2 - 4.5;
      rv.x = ARENA_W / 2 + 4.5;
      rv.y = ARENA_D / 2;
      rv.facing = -1;
      if (setup.autoplay) rv.ai = createAi(rv, setup.autoSkill ?? 0.8);
      // a friendly match: pull both bugs' strength towards each other, so either can win
      const mid = { hp: (this.player.base.hp + rv.base.hp) / 2, atk: (this.player.base.atk + rv.base.atk) / 2, def: (this.player.base.def + rv.base.def) / 2 };
      for (const f of [this.player, rv]) {
        f.base = { ...f.base, hp: Math.round((mid.hp * 0.8 + f.base.hp * 0.2) * (VERSUS_EDGE[f.sp.id] ?? 1)), atk: mid.atk * 0.6 + f.base.atk * 0.4, def: mid.def * 0.7 + f.base.def * 0.3 };
        f.maxHp = f.base.hp;
        f.hp = f.maxHp;
      }
      this.rival = rv;
      this.fighters.push(rv);
    }
    if (setup.autoplay) {
      this.autoAi = createAi(this.player, setup.autoSkill ?? 0.8);
      this.player.ai = this.autoAi;
    }
    for (const p of this.arena.props) {
      const r = { mushroom: 0.75, glowshroom: 0.75, flower: 0.7, leaf: 0.75, log: 1.5, stone: 0.65, vine: 1.4, puddle: 1.2 }[p.type];
      this.props.push({ type: p.type, x: p.x, y: p.y, r: r * (p.size ?? 1), hue: p.hue ?? 0, size: p.size ?? 1, vx: 0, vy: 0, spin: 0, cd: 0, squash: 0 });
    }
    if (!setup.rival) this.spawnWave(0);
  }

  get opponents(): Fighter[] {
    return this.fighters.filter((f) => f.side === 1 && !f.isHelper);
  }

  get boss(): Fighter | undefined {
    return this.fighters.find((f) => f.side === 1 && f.opp?.phases && !f.gone);
  }

  private spawnWave(n: number) {
    this.wave = n;
    const wave = (this.setup.endless ? this.setup.endless(n) : this.setup.waves[n]) ?? [];
    wave.forEach((s, i) => {
      const opp = s.opponent ? opponentById(s.opponent) : null;
      const sp = speciesById(s.species);
      const f = new Fighter({ sp, level: s.level, side: 1, opp });
      f.x = ARENA_W - 4 - i * 1.2;
      f.y = wave.length === 1 ? ARENA_D / 2 : 1.6 + (i * (ARENA_D - 3.2)) / Math.max(1, wave.length - 1);
      f.facing = -1;
      f.ai = createAi(f, this.aiSkill(f));
      if (this.easy) f.base = { ...f.base, hp: Math.round(f.base.hp * 0.85), speed: f.base.speed * 0.88, atkSpeed: f.base.atkSpeed * 0.8 };
      const { foeHp = 1, foeAtk = 1 } = this.setup;
      f.base = { ...f.base, hp: Math.max(1, Math.round(f.base.hp * foeHp)), atk: f.base.atk * (typeof foeAtk === 'number' ? foeAtk : foeAtk(this.wave)) };
      f.maxHp = f.base.hp;
      f.hp = f.maxHp;
      f.enterT = 0;
      this.fighters.push(f);
      this.met.add(sp.id);
    });
  }

  private aiSkill(f: Fighter): number {
    const base = Math.min(1, 0.35 + f.level / 40 + (f.opp?.phases ? 0.1 : 0));
    return this.easy ? base * 0.5 : base;
  }

  /** Let the AI play the player's insect (dev helper and demos). */
  setAutoplay(on: boolean, skill = 0.8) {
    this.autoAi = on ? createAi(this.player, skill) : null;
    this.player.ai = this.autoAi;
  }

  /**
   * Bug Buddies: the resting bug jumps in and the other one goes for a rest. Returns false when
   * there's nobody to swap with or it's too soon. `forced` is the hand-over after a knock-out.
   */
  swap(forced = false): boolean {
    const inn = this.bench;
    const out = this.player;
    if (!inn || inn.hp <= 0) return false;
    if (!forced && (this.swapCd > 0 || !out.alive || out.stunT > 0 || out.under || this.phase !== 'fight')) return false;
    inn.x = clamp(out.x, 1, ARENA_W - 1);
    inn.y = clamp(out.y, 0.4, ARENA_D - 0.4);
    inn.z = 0;
    inn.vx = 0;
    inn.vy = 0;
    inn.vz = 0;
    inn.facing = out.facing;
    inn.action = null;
    inn.attackHeld = true; // a button still held from before shouldn't start an attack
    inn.iframes = 0.9;
    inn.enterT = 9;
    inn.swapT = 0.45;
    out.action = null;
    out.charge = 0;
    out.buffs = [];
    out.shield = 0;
    out.slowT = 0;
    out.blindT = 0;
    out.rootT = 0;
    out.hideT = 0;
    this.fighters = [inn, ...this.fighters.filter((f) => f !== out || forced)];
    this.player = inn;
    this.bench = forced ? null : out;
    this.swapCd = 4;
    if (this.autoAi) {
      this.autoAi = createAi(inn, this.autoAi.skill);
      inn.ai = this.autoAi;
    }
    this.events.push({ type: 'swap', source: inn.id, forced });
    return true;
  }

  /** Advance one fixed step. `input` controls the player, `input2` the second player (both ignored on autoplay). */
  step(input: Input = NO_INPUT, input2: Input = NO_INPUT): void {
    const dt = STEP;
    this.time += dt;
    this.phaseT += dt;
    if (this.fighters.some((f) => f.isHelper && f.gone)) this.fighters = this.fighters.filter((f) => !f.isHelper || !f.gone);
    if (this.phase === 'intro') {
      for (const f of this.fighters) f.enterT += dt;
      if (this.phaseT >= 2.0) {
        this.phase = 'fight';
        this.phaseT = 0;
        this.events.push({ type: 'fight' });
      }
      this.updateProps(dt);
      return;
    }
    if (this.phase === 'break') {
      this.updateMotion(dt);
      this.updateProps(dt);
      for (const f of this.fighters) {
        f.enterT += dt;
        if (!f.alive) continue;
        this.coast(f, dt);
        f.hitT = Math.max(0, f.hitT - dt);
        f.swapT = Math.max(0, f.swapT - dt);
      }
      if (this.phaseT >= 1.8) {
        this.fighters = this.fighters.filter((f) => f.side === 0 || !f.gone);
        this.spawnWave(this.wave + 1);
        if (this.setup.arena === 'beanstalk') this.arena = climbArena(this.wave + 1);
        this.events.push({ type: 'wave', n: this.wave + 1, total: this.setup.waves.length });
        this.phase = 'fight';
        this.phaseT = 0;
      }
      return;
    }

    if (this.phase === 'fight') this.stats.time += dt;
    this.swapCd = Math.max(0, this.swapCd - dt);
    if (this.bench && this.phase === 'fight') {
      // resting: health and abilities come back
      const r = this.bench;
      if (r.hp > 0) r.hp = Math.min(r.maxHp, r.hp + r.maxHp * (this.easy ? 0.03 : 0.018) * dt);
      for (const k of Object.keys(r.cooldowns)) r.cooldowns[k] = Math.max(0, r.cooldowns[k] - dt);
      const me = this.player;
      const tired = !!this.autoAi && me.hp / me.maxHp < 0.35 && r.hp / r.maxHp > me.hp / me.maxHp + 0.2;
      if (input.swap || tired) this.swap();
    }
    for (const f of this.fighters) {
      f.age += dt;
      f.enterT += dt;
      if (!f.alive) continue;
      let inp: Input;
      if (this.phase !== 'fight') inp = NO_INPUT;
      else if (f.isPlayer && !f.ai) inp = f === this.rival ? input2 : input;
      else if (f.ai) inp = aiInput(this, f, f.ai, dt);
      else inp = NO_INPUT;
      this.control(f, inp, dt);
    }
    this.updateMotion(dt);
    this.updateProjectiles(dt);
    this.updateClouds(dt);
    this.updateTraps(dt);
    this.updateProps(dt);
    this.telegraphs = this.telegraphs.filter((t) => (t.t += dt) < t.dur + 0.15);
    this.checkEnd();
  }

  // ---- Per-fighter control -------------------------------------------------------------

  private control(f: Fighter, inp: Input, dt: number) {
    // timers
    for (const k of Object.keys(f.cooldowns)) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt * this.cdRate(f));
    f.dodgeCd = Math.max(0, f.dodgeCd - dt * (this.easy && !f.foe ? 1.4 : 1));
    f.buffs = f.buffs.filter((b) => (b.t -= dt) > 0);
    f.armorT = Math.max(0, f.armorT - dt);
    f.slowT = Math.max(0, f.slowT - dt);
    if (f.slowT === 0) f.slowAmt = 0;
    f.blindT = Math.max(0, f.blindT - dt);
    f.iframes = Math.max(0, f.iframes - dt);
    f.hitT = Math.max(0, f.hitT - dt);
    f.stunImmuneT = Math.max(0, f.stunImmuneT - dt);
    f.rootT = Math.max(0, f.rootT - dt);
    f.comboT = Math.max(0, f.comboT - dt);
    f.lastHurt += dt;
    f.sinceDodge += dt;
    f.swapT = Math.max(0, f.swapT - dt);
    f.hideT = Math.max(0, f.hideT - dt);
    f.stillT = Math.hypot(inp.mx, inp.my) < 0.2 ? f.stillT + dt : 0;
    if (f.shieldT > 0) {
      f.shieldT -= dt;
      if (f.shieldT <= 0 && f.shield > 0) this.breakShield(f, false);
    }
    if (f.isHelper) {
      f.lifetime -= dt;
      if (f.lifetime <= 0 || (f.owner && !f.owner.alive)) {
        this.knockOut(f, true);
        return;
      }
    }
    // gentle regeneration: Sweet Nectar skill, and Easy Mode for the player
    if (f.lastHurt > 3 && f.hp < f.maxHp) {
      const rate = (f.flags.has('sweetNectar') ? 0.012 : 0) + (this.easy && !f.foe && !f.isHelper ? 0.01 : 0);
      if (rate > 0) this.heal(f, f.maxHp * rate * dt, false);
    }
    if (f.phaseT > 0) {
      f.phaseT -= dt;
      this.coast(f, dt);
      return;
    }
    if (f.stunT > 0) {
      f.stunT -= dt;
      f.action = null;
      f.charge = 0;
      f.attackHeld = false;
      return;
    }

    const act = f.action;
    const pressed = inp.attack && !f.attackHeld;
    // a tap during a move is remembered until the move ends (then for a short moment)
    if (!act) f.attackQueued = Math.max(0, f.attackQueued - dt);
    if (pressed && act && act.kind !== 'charging') f.attackQueued = 0.35;
    if (act) {
      act.t += dt;
      this.runAction(f, act, inp, dt);
    }
    if (!f.action && f.attackQueued > 0 && !inp.dodge && !inp.s1 && !inp.s2 && !inp.def) {
      f.attackQueued = 0;
      this.startBasic(f);
      f.attackHeld = inp.attack;
    } else if (!f.action) {
      // new actions
      if (inp.dodge && f.dodgeCd <= 0) this.startDodge(f, inp);
      else if (inp.s1 && this.tryAbility(f, 'special1')) {
        /* started */
      } else if (inp.s2 && this.tryAbility(f, 'special2')) {
        /* started */
      } else if (inp.def && this.tryAbility(f, 'defense')) {
        /* started */
      } else if (inp.attack && !f.attackHeld) this.startBasic(f);
      else if (inp.attack && f.attackHeld && f.basic) {
        // held after a basic: start charging a heavy attack
        f.action = { kind: 'charging', t: 0, dur: 99 };
        f.charge = 0;
      }
    } else if (f.action.kind === 'charging') {
      if (inp.dodge && f.dodgeCd <= 0) {
        f.action = null;
        this.startDodge(f, inp);
      } else if (inp.s1 && this.tryAbility(f, 'special1', true)) {
        /* started */
      } else if (inp.s2 && this.tryAbility(f, 'special2', true)) {
        /* started */
      } else if (inp.def && this.tryAbility(f, 'defense', true)) {
        /* started */
      }
    }
    f.attackHeld = inp.attack;

    // movement intent
    const a = f.action;
    let mx = inp.mx;
    let my = inp.my;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    let canMove = !a || a.kind === 'charging' || (a.kind === 'ability' && a.ability?.kind === 'counter') || (a.kind === 'basic' && f.cls.basic.kind === 'projectile') || (a.kind === 'ability' && (a.ability?.kind === 'buff' || a.ability?.kind === 'heal' || a.ability?.kind === 'shield') && a.phase !== 'windup');
    if (f.rootT > 0) canMove = false;
    let speed = this.speedOf(f);
    if (a?.kind === 'charging') speed *= 0.45;
    else if (a?.kind === 'basic') speed *= 0.5;
    else if (a?.kind === 'ability' && a.ability?.kind === 'counter') speed *= a.ability.buff?.speed ? 1 : 0.4;
    if (canMove && (Math.abs(mx) > 0.05 || Math.abs(my) > 0.05)) {
      const tx = mx * speed;
      const ty = my * speed * 0.8;
      const k = Math.min(1, f.move.accel * dt / Math.max(0.5, speed));
      f.vx += (tx - f.vx) * k;
      f.vy += (ty - f.vy) * k;
      if (Math.abs(mx) > 0.2 && (!a || a.kind === 'charging') && !this.nearestEnemy(f, 1.2)) f.facing = mx > 0 ? 1 : -1;
      if (f.move.hop && f.z <= 0 && f.vz <= 0) {
        f.hopT -= dt;
        if (f.hopT <= 0) {
          f.vz = 3.2;
          f.hopT = 0.3;
        }
      }
    } else if (!a || a.kind === 'charging' || canMove) {
      const fr = Math.min(1, f.move.friction * dt);
      f.vx -= f.vx * fr;
      f.vy -= f.vy * fr;
    }
    // face the nearest enemy when standing still, so attacks always go the right way
    if (!a && Math.abs(mx) < 0.2) {
      const e = this.nearestEnemy(f);
      if (e) f.facing = e.x >= f.x ? 1 : -1;
    }
  }

  /** Nobody is steering: roll to a stop. */
  private coast(f: Fighter, dt: number) {
    const k = Math.max(0, 1 - f.move.friction * dt);
    f.vx *= k;
    f.vy *= k;
  }

  private cdRate(f: Fighter): number {
    let r = 1;
    if (f.flags.has('busyWings')) r *= 1.18;
    if (this.easy && !f.foe) r *= 1.25;
    if (f.opp?.phases && f.phase > 0) r /= f.opp.phases[f.phase - 1].cooldown;
    return r;
  }

  speedOf(f: Fighter): number {
    let s = f.base.speed * f.buffMult('speed');
    if (f.slowT > 0) s *= 1 - f.slowAmt;
    for (const p of this.props) if (p.type === 'vine' && !f.flying && Math.hypot(p.x - f.x, (p.y - f.y) * 1.4) < p.r) s *= 0.6;
    if (f.opp?.phases && f.phase > 0) s *= f.opp.phases[f.phase - 1].speed;
    return s;
  }

  private atkSpeedOf(f: Fighter): number {
    let s = f.base.atkSpeed * f.buffMult('atkSpeed');
    if (f.opp?.phases && f.phase > 0) s *= f.opp.phases[f.phase - 1].speed;
    return s;
  }

  // ---- Targeting ---------------------------------------------------------------------------

  enemiesOf(f: Fighter): Fighter[] {
    return this.fighters.filter((e) => e.side !== f.side && e.alive);
  }

  alliesOf(f: Fighter): Fighter[] {
    return this.fighters.filter((e) => e.side === f.side && e.alive);
  }

  nearestEnemy(f: Fighter, within = Infinity): Fighter | null {
    let best: Fighter | null = null;
    let bd = within;
    for (const e of this.enemiesOf(f)) {
      if (e.hidden) continue;
      // prefer main fighters over helpers a little, and always fall for a decoy
      const d = Math.hypot(e.x - f.x, (e.y - f.y) * 1.3) + (e.decoy ? (within > 4 ? -6 : 0) : e.isHelper ? 1.2 : 0);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  private aimAt(f: Fighter, target: Fighter | null): { dx: number; dy: number } {
    if (!target) return { dx: f.facing, dy: 0 };
    const dx = target.x - f.x;
    const dy = target.y - f.y;
    const d = Math.hypot(dx, dy) || 1;
    return { dx: dx / d, dy: dy / d };
  }

  // ---- Basic & heavy attacks -------------------------------------------------------------

  /** Coming out of hiding to attack: the next hit is a surprise. */
  private ambush(f: Fighter) {
    if (f.hideT <= 0) return;
    f.hideT = 0;
    f.surprise = true;
  }

  private startBasic(f: Fighter) {
    this.ambush(f);
    const b = f.basic;
    if (f.comboT <= 0) f.comboIdx = 0;
    const idx = Math.min(f.comboIdx, b.chain.length - 1);
    const target = this.nearestEnemy(f, 6);
    if (target) f.facing = target.x >= f.x ? 1 : -1;
    const period = 1 / this.atkSpeedOf(f);
    const finisher = idx === b.chain.length - 1;
    const windup = f.foe && !f.isHelper ? (this.easy ? 0.4 : 0.22) : 0.06;
    f.action = { kind: 'basic', t: 0, dur: windup + period * (finisher ? 1.15 : 0.85), idx, hitDone: false, power: windup };
    f.comboIdx = idx + 1;
    // lunge assist: step toward the target
    if (target && b.kind === 'melee') {
      const reach = f.r + target.r + b.reach;
      const d = Math.hypot(target.x - f.x, target.y - f.y);
      if (d > reach * 0.7 && d < reach + 2.2) {
        const aim = this.aimAt(f, target);
        const push = (b.lunge + (f.foe ? 0.5 : 1.2)) * Math.min(1, (d - reach * 0.6) / 2);
        f.vx += aim.dx * push * 6;
        f.vy += aim.dy * push * 4;
      }
    }
    this.events.push({ type: 'swing', source: f.id, anim: b.anim, heavy: false });
  }

  private runAction(f: Fighter, a: Action, inp: Input, dt: number) {
    switch (a.kind) {
      case 'basic': {
        const windup = a.power ?? 0;
        if (!a.hitDone && a.t >= windup + 0.06) {
          a.hitDone = true;
          const b = f.basic;
          const idx = a.idx ?? 0;
          const finisher = idx === b.chain.length - 1;
          const mult = b.chain[idx];
          if (b.kind === 'projectile') {
            const target = this.nearestEnemy(f, 12);
            const aim = this.aimAt(f, target);
            const range = b.reach * (f.flags.has('longShot') ? 1.3 : 1);
            const spd = (b.shotSpeed ?? 12) * (f.flags.has('longShot') ? 1.3 : 1);
            this.fire(f, aim.dx, aim.dy, { power: mult, knock: finisher ? b.finisherKnock : b.knock, stun: finisher ? b.finisherStun : 0, speed: spd, range, r: finisher ? 0.32 : 0.22, fx: 'spray', heavy: finisher });
          } else {
            const hits = this.meleeSweep(f, b.reach, { power: mult, knock: finisher ? b.finisherKnock : b.knock, stun: finisher ? b.finisherStun : 0, heavy: finisher, finisher });
            if (finisher && hits > 0 && !f.foe) {
              if (f === this.player) this.stats.finishers++;
              this.events.push({ type: 'finisher', source: f.id });
              if (f.flags.has('finisherFrenzy')) for (const k of Object.keys(f.cooldowns)) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - 1.5);
            }
          }
        }
        if (a.t >= a.dur) {
          f.action = null;
          f.comboT = 0.5;
          if (f.comboIdx >= f.basic.chain.length) {
            f.comboIdx = 0;
            f.comboT = 0;
          }
        }
        break;
      }
      case 'charging': {
        f.charge = Math.min(1, f.charge + dt / 0.8);
        if (!inp.attack) {
          if (a.t >= 0.12) this.startHeavy(f, Math.max(0.35, f.charge));
          else f.action = null;
          f.charge = 0;
        }
        break;
      }
      case 'heavy':
        this.runHeavy(f, a, dt);
        break;
      case 'ability':
        this.runAbility(f, a, inp, dt);
        break;
      case 'dodge': {
        const ds = f.dodgeStyle;
        if (a.t < ds.duration) {
          const sp = ds.distance / ds.duration;
          f.vx = (a.dx ?? 0) * sp;
          f.vy = (a.dy ?? 0) * sp * 0.8;
        }
        if (f.flags.has('windBlade')) {
          for (const e of this.enemiesOf(f)) {
            if (!a.hit) a.hit = new Set();
            if (a.hit.has(e.id)) continue;
            if (Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r + 0.2) {
              a.hit.add(e.id);
              this.dealHit(f, e, { power: 0.9, knock: 5, stun: 0.3, dirX: a.dx ?? f.facing, dirY: 0, melee: true, fx: 'wind' });
            }
          }
        }
        if (a.t >= ds.duration + 0.06) {
          f.action = null;
          f.sinceDodge = 0;
          if (f.flags.has('surpriseStrike')) f.surprise = true;
          if (f.flags.has('bladeDance')) f.buffs.push({ stat: 'atk', mult: 1.4, t: 2 });
        }
        break;
      }
      case 'guard':
        f.vx *= 0.8;
        f.vy *= 0.8;
        if (a.t >= a.dur) f.action = null;
        break;
    }
  }

  private startHeavy(f: Fighter, power: number) {
    this.ambush(f);
    const h = f.heavy;
    const target = this.nearestEnemy(f, 10);
    if (target) f.facing = target.x >= f.x ? 1 : -1;
    const aim = this.aimAt(f, target);
    const a: Action = { kind: 'heavy', t: 0, dur: 0.55, power, hit: new Set(), dx: aim.dx, dy: aim.dy, phase: 'windup' };
    if (h.kind === 'charge') a.dur = 0.15 + (h.distance ?? 3) / 10 + 0.25;
    if (h.kind === 'leap') {
      const d = target ? Math.min(h.distance ?? 5, Math.hypot(target.x - f.x, target.y - f.y)) : 2;
      a.fromX = f.x;
      a.fromY = f.y;
      a.toX = f.x + aim.dx * d;
      a.toY = f.y + aim.dy * d;
      a.dur = 0.65;
    }
    f.action = a;
    this.events.push({ type: 'swing', source: f.id, anim: f.basic.anim, heavy: true });
  }

  private runHeavy(f: Fighter, a: Action, dt: number) {
    const h = f.heavy;
    const p = a.power ?? 0.5;
    const mult = h.mult * (0.7 + 0.5 * p);
    const knock = h.knock * (0.7 + 0.5 * p);
    switch (h.kind) {
      case 'melee':
      case 'slam':
        if (!a.hitDone && a.t >= 0.18) {
          a.hitDone = true;
          if (h.kind === 'melee') this.meleeSweep(f, h.reach, { power: mult, knock, stun: h.stun, heavy: true });
          else this.areaHit(f, f.x, f.y, h.reach, { power: mult, knock, stun: h.stun, fx: 'pollen', heavy: true }, true);
          if (f.flags.has('aftershock')) this.areaHit(f, f.x, f.y, 2.6, { power: 0.6, knock: 3, stun: 0.5, fx: 'horn' }, true);
        }
        break;
      case 'projectile':
        if (!a.hitDone && a.t >= 0.15) {
          a.hitDone = true;
          this.fire(f, a.dx ?? f.facing, a.dy ?? 0, { power: mult, knock, stun: h.stun, speed: 11, range: h.reach, r: 0.45, fx: 'spray', heavy: true });
        }
        break;
      case 'charge': {
        const start = 0.15;
        const runT = (h.distance ?? 3) / 10;
        if (a.t >= start && a.t < start + runT) {
          f.vx = (a.dx ?? f.facing) * 10;
          f.vy = (a.dy ?? 0) * 8;
          for (const e of this.enemiesOf(f)) {
            if (a.hit!.has(e.id)) continue;
            if (this.touching(f, e, h.reach)) {
              a.hit!.add(e.id);
              this.dealHit(f, e, { power: mult, knock, stun: h.stun, dirX: a.dx ?? f.facing, dirY: a.dy ?? 0, melee: true, heavy: true, fx: 'horn' });
            }
          }
        }
        if (a.t >= start + runT && !a.hitDone) {
          a.hitDone = true;
          if (f.flags.has('aftershock')) this.areaHit(f, f.x, f.y, 2.6, { power: 0.6, knock: 3, stun: 0.5, fx: 'horn' }, true);
        }
        break;
      }
      case 'leap': {
        const k = Math.min(1, a.t / a.dur);
        f.x = (a.fromX ?? f.x) + ((a.toX ?? f.x) - (a.fromX ?? f.x)) * k;
        f.y = (a.fromY ?? f.y) + ((a.toY ?? f.y) - (a.fromY ?? f.y)) * k;
        f.z = Math.sin(k * Math.PI) * 2;
        f.vx = 0;
        f.vy = 0;
        f.iframes = Math.max(f.iframes, k < 0.85 ? 0.05 : 0);
        if (k >= 1 && !a.hitDone) {
          a.hitDone = true;
          f.z = 0;
          this.areaHit(f, f.x, f.y, h.reach + 0.3, { power: mult, knock, stun: h.stun, fx: 'wind', heavy: true }, true);
          this.events.push({ type: 'land', x: f.x, y: f.y, big: false });
        }
        break;
      }
    }
    if (a.t >= a.dur) {
      f.action = null;
      if (h.kind === 'leap') f.z = 0;
    }
    void dt;
  }

  /** Melee hit in front of `f`. Returns how many bugs were hit. */
  private meleeSweep(f: Fighter, reach: number, o: { power: number; knock: number; stun: number; heavy?: boolean; finisher?: boolean; fx?: FxStyle }): number {
    let n = 0;
    const assist = f.foe ? 1 : this.easy ? 1.35 : 1.15;
    for (const e of this.enemiesOf(f)) {
      const dx = (e.x - f.x) * f.facing;
      const dy = Math.abs(e.y - f.y);
      if (dx > -e.r * 0.6 && dx < (f.r + reach + e.r) * assist && dy < (0.75 + e.r * 0.6) * assist) {
        if (Math.abs(e.height - f.height) > 2.2 && !e.flying && !f.flying) continue;
        this.dealHit(f, e, { power: o.power, knock: o.knock, stun: o.stun, dirX: f.facing, dirY: (e.y - f.y) * 0.3, melee: true, heavy: o.heavy, fx: o.fx ?? this.fxOf(f) });
        n++;
      }
    }
    this.poke(f.x + f.facing * (f.r + reach * 0.6), f.y, reach * 0.6 + 0.3);
    return n;
  }

  private fxOf(f: Fighter): FxStyle {
    const anim = f.basic.anim;
    return anim === 'slash' ? 'blade' : anim === 'ram' ? 'horn' : anim === 'dart' ? 'wind' : anim === 'sting' ? 'sting' : anim === 'bite' ? 'jaw' : 'spray';
  }

  private touching(f: Fighter, e: Fighter, extra: number) {
    return Math.hypot(e.x - f.x, (e.y - f.y) * 1.2) < f.r + e.r + extra;
  }

  /** Hit everything within `r` of (x, y). */
  private areaHit(f: Fighter, x: number, y: number, r: number, o: { power: number; knock: number; stun: number; fx: FxStyle; heavy?: boolean }, event: boolean) {
    for (const e of this.enemiesOf(f)) {
      const d = Math.hypot(e.x - x, (e.y - y) * 1.15);
      if (d < r + e.r) {
        const nx = d > 0.01 ? (e.x - x) / d : f.facing;
        const ny = d > 0.01 ? (e.y - y) / d : 0;
        this.dealHit(f, e, { power: o.power, knock: o.knock, stun: o.stun, dirX: nx, dirY: ny, melee: true, heavy: o.heavy, fx: o.fx });
      }
    }
    this.poke(x, y, r);
    if (event) this.events.push({ type: 'slam', x, y, r, fx: o.fx, color: f.fxColor, source: f.id });
  }

  // ---- Dodging -------------------------------------------------------------------------------

  private startDodge(f: Fighter, inp: Input) {
    const ds = f.dodgeStyle;
    f.dodgeCd = ds.cooldown;
    f.charge = 0;
    if (ds.kind === 'guard') {
      f.action = { kind: 'guard', t: 0, dur: ds.duration };
      this.events.push({ type: 'dash', source: f.id });
      return;
    }
    let dx = inp.mx;
    let dy = inp.my;
    const e = this.nearestEnemy(f);
    if (ds.kind === 'backflip' || Math.hypot(dx, dy) < 0.2) {
      // away from the nearest enemy
      if (e) {
        const aim = this.aimAt(f, e);
        dx = -aim.dx;
        dy = -aim.dy * 0.6 + (this.rng() - 0.5) * 0.6;
      } else {
        dx = -f.facing;
        dy = 0;
      }
    }
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    // don't dodge into a wall: flip if we would leave the arena
    if (f.x + dx * ds.distance < 0.8 || f.x + dx * ds.distance > ARENA_W - 0.8) dx = -dx * 0.6;
    f.action = { kind: 'dodge', t: 0, dur: ds.duration + 0.06, dx, dy };
    f.iframes = ds.duration + 0.05;
    if (ds.kind === 'hop' || ds.kind === 'backflip') f.vz = ds.kind === 'hop' ? 7 : 5;
    this.events.push({ type: 'dash', source: f.id });
  }

  // ---- Abilities ---------------------------------------------------------------------------

  private tryAbility(f: Fighter, slot: AbilitySlot, fromCharging = false): boolean {
    const ab = f.abilities[slot];
    if (!ab || (f.cooldowns[slot] ?? 0) > 0) return false;
    if (fromCharging) f.charge = 0;
    this.startAbility(f, ab, slot);
    return true;
  }

  /** Starts an ability (AI uses slot 'ai' and the ability id as the cooldown key). */
  startAbility(f: Fighter, ab: AbilityDef, slot: AbilitySlot | 'ai') {
    const key = slot === 'ai' ? ab.id : slot;
    f.cooldowns[key] = ab.cooldown;
    let windup = ab.windup;
    if (ab.kind !== 'hide') this.ambush(f);
    if (f.foe && !f.isHelper) windup = Math.max(windup * (this.easy ? 2.2 : 1.5), this.easy ? 0.8 : 0.5);
    const a: Action = { kind: 'ability', t: 0, dur: windup, ability: ab, slot, phase: 'windup', hit: new Set(), n: 0, next: 0 };
    const target = this.nearestEnemy(f, 30);
    if (target) f.facing = target.x >= f.x ? 1 : -1;
    const aim = this.aimAt(f, target);
    a.dx = aim.dx;
    a.dy = aim.dy;
    // telegraph where it will land
    const tele = this.telegraphFor(f, ab, target, windup);
    if (tele) {
      a.tele = tele;
      this.telegraphs.push(tele);
    }
    f.action = a;
    if (f.isPlayer) this.stats.abilities++;
    this.events.push({ type: 'windup', source: f.id, ability: ab, side: f.side });
  }

  private telegraphFor(f: Fighter, ab: AbilityDef, target: Fighter | null, windup: number): Telegraph | null {
    const danger = f.foe;
    const base = { t: 0, dur: windup, side: f.side, danger };
    const aim = this.aimAt(f, target);
    switch (ab.kind) {
      case 'slam':
        return { ...base, shape: 'circle', x: f.x, y: f.y, r: ab.radius ?? 2 };
      case 'leap': {
        if (!target) return null;
        const d = Math.min(ab.range ?? 6, Math.hypot(target.x - f.x, target.y - f.y));
        return { ...base, shape: 'circle', x: f.x + aim.dx * d, y: f.y + aim.dy * d, r: ab.radius ?? 1.4 };
      }
      case 'charge':
      case 'dash': {
        const d = ab.range ?? 5;
        return { ...base, shape: 'line', x: f.x, y: f.y, x2: f.x + aim.dx * d, y2: f.y + aim.dy * d, r: f.r + 0.4 };
      }
      case 'cloud':
        if (ab.atTarget && target) return { ...base, shape: 'circle', x: target.x, y: target.y, r: ab.radius ?? 2 };
        return danger ? { ...base, shape: 'circle', x: f.x, y: f.y, r: ab.radius ?? 2 } : null;
      case 'projectile':
        if (ab.wide) {
          // waves roll along the arena in lanes; show every lane
          const dir = (target ? target.x >= f.x : f.facing > 0) ? 1 : -1;
          const make = (y: number): Telegraph => ({ ...base, shape: 'line', x: f.x, y, x2: clamp(f.x + dir * (ab.range ?? 10), 0, ARENA_W), y2: y, r: (ab.wide ?? 1) / 1.6 });
          const lanes = this.waveLanes(ab, target ? target.y : f.y);
          for (const y of lanes.slice(1)) this.telegraphs.push(make(y));
          return make(lanes[0]);
        }
        if (!danger) return null;
        return { ...base, shape: 'line', x: f.x, y: f.y, x2: f.x + aim.dx * Math.min(ab.range ?? 8, 9), y2: f.y + aim.dy * Math.min(ab.range ?? 8, 9), r: (ab.size ?? 0.3) + 0.2 };
      case 'flurry':
        return danger ? { ...base, shape: 'circle', x: f.x + f.facing * (f.r + (ab.range ?? 1.4) * 0.6), y: f.y, r: (ab.range ?? 1.4) * 0.8 + 0.3 } : null;
      case 'trap':
        return target ? { ...base, shape: 'circle', x: target.x, y: target.y, r: ab.radius ?? 1 } : null;
      default:
        return null;
    }
  }

  private runAbility(f: Fighter, a: Action, inp: Input, dt: number) {
    const ab = a.ability!;
    if (a.phase === 'windup') {
      if (a.tele) {
        // keep aiming at the target during wind-up so it stays fair but readable
        const target = this.nearestEnemy(f, 30);
        if (target && (ab.kind === 'leap' || ab.kind === 'trap' || (ab.kind === 'cloud' && ab.atTarget))) {
          const follow = f.foe ? 0.35 : 1;
          const aim = this.aimAt(f, target);
          if (ab.kind === 'leap') {
            const d = Math.min(ab.range ?? 6, Math.hypot(target.x - f.x, target.y - f.y));
            a.tele.x += (f.x + aim.dx * d - a.tele.x) * Math.min(1, dt * 6 * follow);
            a.tele.y += (f.y + aim.dy * d - a.tele.y) * Math.min(1, dt * 6 * follow);
          } else {
            a.tele.x += (target.x - a.tele.x) * Math.min(1, dt * 6 * follow);
            a.tele.y += (target.y - a.tele.y) * Math.min(1, dt * 6 * follow);
          }
        }
        if (ab.kind === 'slam') {
          a.tele.x = f.x;
          a.tele.y = f.y;
        }
      }
      if (a.t >= a.dur) {
        a.phase = 'active';
        a.t = 0;
        this.beginActive(f, a);
      }
      return;
    }
    if (a.phase === 'active') {
      this.activeAbility(f, a, inp, dt);
      return;
    }
    // recover
    if (a.t >= a.dur) f.action = null;
  }

  private recover(_f: Fighter, a: Action, t = 0.25) {
    a.phase = 'recover';
    a.t = 0;
    a.dur = t;
  }

  private beginActive(f: Fighter, a: Action) {
    const ab = a.ability!;
    this.events.push({ type: 'ability', source: f.id, ability: ab, side: f.side });
    const target = this.nearestEnemy(f, 30);
    switch (ab.kind) {
      case 'charge': {
        a.dur = (ab.range ?? 5) / 13;
        if (ab.armor) f.armorT = Math.max(f.armorT, a.dur + 0.1);
        if (a.tele) {
          const d = Math.hypot((a.tele.x2 ?? f.x) - f.x, (a.tele.y2 ?? f.y) - f.y) || 1;
          a.dx = ((a.tele.x2 ?? f.x) - f.x) / d;
          a.dy = ((a.tele.y2 ?? f.y) - f.y) / d;
        }
        break;
      }
      case 'leap': {
        a.fromX = f.x;
        a.fromY = f.y;
        if (a.tele) {
          a.toX = a.tele.x;
          a.toY = a.tele.y;
        } else if (target) {
          const aim = this.aimAt(f, target);
          const d = Math.min(ab.range ?? 6, Math.hypot(target.x - f.x, target.y - f.y));
          a.toX = f.x + aim.dx * d;
          a.toY = f.y + aim.dy * d;
        } else {
          a.toX = f.x + f.facing * 2;
          a.toY = f.y;
        }
        a.toX = clamp(a.toX!, 0.6, ARENA_W - 0.6);
        a.toY = clamp(a.toY!, 0.3, ARENA_D - 0.3);
        a.dur = 0.55 + Math.hypot(a.toX - f.x, a.toY - f.y) * 0.03;
        f.facing = a.toX >= f.x ? 1 : -1;
        break;
      }
      case 'slam':
        this.areaHit(f, f.x, f.y, ab.radius ?? 2, { power: ab.power ?? 1, knock: ab.knock ?? 4, stun: ab.stun ?? 0, fx: ab.fx, heavy: true }, true);
        this.recover(f, a, 0.35);
        break;
      case 'decoy': {
        const d = new Fighter({ sp: f.sp, level: f.level, side: f.side, owner: f, helperHp: ab.helperHp ?? 0.2, helperAtk: 0, lifetime: ab.duration, look: f.look });
        d.decoy = true;
        d.size = f.size;
        d.r = f.r;
        d.x = f.x;
        d.y = f.y;
        d.facing = f.facing;
        d.enterT = 9;
        this.fighters.push(d);
        // slip away from the opponent (or past it, when there's no room behind)
        const aim = this.aimAt(f, target);
        const back = f.x - aim.dx * 3;
        f.vx = aim.dx * (back > 1 && back < ARENA_W - 1 ? -13 : 13);
        f.vy = (f.y > ARENA_D / 2 ? -1 : 1) * 6;
        f.iframes = Math.max(f.iframes, 0.7);
        if (ab.buff) this.applyBuffs(f, ab.buff, ab.duration ?? 4, false);
        this.events.push({ type: 'decoy', x: d.x, y: d.y, source: f.id });
        this.recover(f, a, 0.2);
        break;
      }
      case 'hide':
        f.hideT = ab.duration ?? 5;
        f.stillT = 1;
        f.vx = 0;
        f.vy = 0;
        f.action = null;
        this.events.push({ type: 'vanish', x: f.x, y: f.y, source: f.id });
        break;
      case 'song':
        a.power = 0;
        if (ab.armor) f.armorT = Math.max(f.armorT, (ab.duration ?? 1.5) + 0.2);
        a.tele = { shape: 'circle', x: f.x, y: f.y, r: ab.radius ?? 4, t: 0, dur: ab.duration ?? 1.5, side: f.side, danger: f.foe };
        this.telegraphs.push(a.tele);
        break;
      case 'burrow':
        a.dur = ab.duration ?? 1;
        f.under = true;
        f.z = 0;
        a.tele = { shape: 'circle', x: f.x, y: f.y, r: ab.radius ?? 1.6, t: 0, dur: a.dur, side: f.side, danger: f.foe };
        this.telegraphs.push(a.tele);
        this.events.push({ type: 'dig', x: f.x, y: f.y, up: false, source: f.id });
        break;
      case 'flurry':
        a.n = 0;
        a.next = 0;
        a.dur = (ab.count ?? 3) * 0.13 + 0.05;
        break;
      case 'projectile': {
        const aim = this.aimAt(f, target);
        const n = ab.count ?? 1;
        const spread = ab.spread ?? 0;
        const base = Math.atan2(aim.dy, aim.dx);
        if (ab.wide) {
          const dir = a.tele ? Math.sign((a.tele.x2 ?? a.tele.x + f.facing) - a.tele.x) || f.facing : f.facing;
          this.waveLanes(ab, a.tele ? a.tele.y : f.y).forEach((lane, i) => {
            this.fire(f, dir, 0, { power: ab.power ?? 1, knock: ab.knock ?? 4, stun: ab.stun ?? 0, speed: ab.speed ?? 8, range: ab.range ?? 10, r: ab.size ?? 0.5, fx: ab.fx, ability: ab, delay: i * 0.7, lane });
          });
          this.recover(f, a, 0.35);
          break;
        }
        const repeat = f.flags.has('doubleBurst') && a.slot === 'special2' ? 2 : 1;
        for (let rep = 0; rep < repeat; rep++) {
          for (let i = 0; i < n; i++) {
            const ang = spread >= Math.PI * 2 - 0.01 ? base + (i / n) * Math.PI * 2 : n === 1 ? base : base - spread / 2 + (spread * i) / (n - 1);
            const delay = rep * 0.25;
            this.fire(f, Math.cos(ang), Math.sin(ang), {
              power: ab.power ?? 1,
              knock: ab.knock ?? 2,
              stun: ab.stun ?? 0,
              speed: ab.speed ?? 10,
              range: ab.range ?? 8,
              r: ab.size ?? 0.3,
              fx: ab.fx,
              ability: ab,
              delay,
            });
          }
        }
        this.recover(f, a, 0.3);
        break;
      }
      case 'cloud': {
        let x = f.x;
        let y = f.y;
        if (ab.atTarget && a.tele) {
          x = a.tele.x;
          y = a.tele.y;
        }
        this.addCloud(f, x, y, ab);
        // more sand pits open around the first one
        for (let i = 1; i < (ab.count ?? 1); i++) this.addCloud(f, clamp(x + (i % 2 ? 1 : -1) * (4.2 + this.rng() * 1.5), 1.5, ARENA_W - 1.5), 1 + this.rng() * (ARENA_D - 2), ab);
        if (ab.buff) this.applyBuffs(f, ab.buff, ab.duration ?? 4, false);
        if (ab.blind && !ab.atTarget) f.iframes = Math.max(f.iframes, 0.3);
        this.recover(f, a, 0.25);
        break;
      }
      case 'buff':
        this.applyBuffs(f, ab.buff ?? {}, ab.duration ?? 5, !!ab.team);
        if (ab.armor) f.armorT = Math.max(f.armorT, ab.duration ?? 5);
        this.recover(f, a, 0.2);
        break;
      case 'shield': {
        const targets = ab.team ? this.alliesOf(f) : [f];
        const foeMult = f.foe ? 0.5 : 1;
        for (const t of targets) this.giveShield(t, t.maxHp * (ab.shield ?? 0.2) * foeMult, ab.duration ?? 6, ab.fx === 'honey' ? '#FFC21A' : f.fxColor);
        if (ab.armor) f.armorT = Math.max(f.armorT, ab.duration ?? 6);
        if (ab.buff) this.applyBuffs(f, ab.buff, ab.duration ?? 6, !!ab.team);
        if (f.flags.has('unstoppable') && a.slot === 'special2') f.armorT = Math.max(f.armorT, 4);
        this.recover(f, a, 0.2);
        break;
      }
      case 'heal': {
        const amount = f.maxHp * (ab.heal ?? 0.2) * (f.foe ? 0.6 : 1);
        this.heal(f, amount, true);
        if (ab.shield) this.giveShield(f, f.maxHp * ab.shield, ab.duration ?? 5, '#B07A4A');
        if (ab.buff) this.applyBuffs(f, ab.buff, ab.duration ?? 4, false);
        if (f.flags.has('royalJelly')) f.buffs.push({ stat: 'atk', mult: 1.25, t: 5 });
        this.recover(f, a, 0.25);
        break;
      }
      case 'summon': {
        let n = ab.count ?? 2;
        if (f.flags.has('biggerColony')) n += 1;
        const existing = this.fighters.filter((h) => h.owner === f && h.alive && !h.decoy).length;
        const cap = f.foe ? 3 : 5;
        n = Math.max(0, Math.min(n, cap - existing));
        const helperSp = speciesById(f.opp?.helper ?? f.sp.id);
        for (let i = 0; i < n; i++) {
          const h = new Fighter({ sp: helperSp, level: f.level, side: f.side, owner: f, helperHp: ab.helperHp, helperAtk: ab.helperAtk, lifetime: ab.duration, look: {} });
          h.x = clamp(f.x - f.facing * (0.8 + i * 0.4), 0.5, ARENA_W - 0.5);
          h.y = clamp(f.y + (i % 2 ? 1 : -1) * (0.7 + i * 0.3), 0.3, ARENA_D - 0.3);
          h.facing = f.facing;
          h.ai = createAi(h, f.foe ? this.aiSkill(f) * 0.8 : 0.85);
          h.enterT = 0;
          this.fighters.push(h);
          this.events.push({ type: 'summon', x: h.x, y: h.y, source: f.id });
          if (f === this.player) this.stats.helpers++;
        }
        if (ab.buff) this.applyBuffs(f, ab.buff, 6, !!ab.team);
        this.recover(f, a, 0.3);
        break;
      }
      case 'trap': {
        const x = a.tele ? a.tele.x : f.x + f.facing * 2;
        const y = a.tele ? a.tele.y : f.y;
        this.traps.push({ id: this.uid++, side: f.side, owner: f, x, y, r: ab.radius ?? 1, life: ab.duration ?? 8, power: ab.power ?? 1, stun: ab.stun ?? 1, armed: 0.25, fx: ab.fx });
        this.events.push({ type: 'trap', x, y });
        this.recover(f, a, 0.25);
        break;
      }
      case 'counter':
        a.dur = ab.duration ?? 1.6;
        if (ab.buff) this.applyBuffs(f, ab.buff, a.dur, false);
        break;
      case 'dash':
        a.n = 0;
        this.nextDash(f, a);
        break;
    }
  }

  private nextDash(f: Fighter, a: Action) {
    const ab = a.ability!;
    const target = this.nearestEnemy(f, 30);
    const aim = this.aimAt(f, target);
    let dx = aim.dx;
    let dy = aim.dy;
    if (a.n === 0 && a.tele) {
      const d = Math.hypot((a.tele.x2 ?? f.x) - f.x, (a.tele.y2 ?? f.y) - f.y) || 1;
      dx = ((a.tele.x2 ?? f.x) - f.x) / d;
      dy = ((a.tele.y2 ?? f.y) - f.y) / d;
    }
    a.dx = dx;
    a.dy = dy;
    a.hit = new Set();
    a.t = 0;
    a.dur = (ab.range ?? 5) / 16;
    f.facing = dx >= 0 ? 1 : -1;
    f.iframes = Math.max(f.iframes, a.dur);
    this.events.push({ type: 'dash', source: f.id });
  }

  private activeAbility(f: Fighter, a: Action, inp: Input, dt: number) {
    const ab = a.ability!;
    switch (ab.kind) {
      case 'charge': {
        f.vx = (a.dx ?? f.facing) * 13;
        f.vy = (a.dy ?? 0) * 13 * 0.8;
        for (const e of this.enemiesOf(f)) {
          if (a.hit!.has(e.id)) continue;
          if (this.touching(f, e, 0.35)) {
            a.hit!.add(e.id);
            this.dealHit(f, e, { power: ab.power ?? 2, knock: ab.knock ?? 6, stun: ab.stun ?? 0.5, dirX: a.dx ?? f.facing, dirY: (a.dy ?? 0) + (e.y - f.y) * 0.4, melee: true, heavy: true, fx: ab.fx, ability: true });
          }
        }
        if (a.t >= a.dur || f.x <= f.r + 0.05 || f.x >= ARENA_W - f.r - 0.05) {
          f.vx *= 0.3;
          f.vy *= 0.3;
          this.recover(f, a, 0.35);
        }
        break;
      }
      case 'leap': {
        const k = Math.min(1, a.t / a.dur);
        const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        f.x = a.fromX! + (a.toX! - a.fromX!) * ease;
        f.y = a.fromY! + (a.toY! - a.fromY!) * ease;
        f.z = Math.sin(k * Math.PI) * (2.2 + (ab.range ?? 6) * 0.12);
        f.vx = 0;
        f.vy = 0;
        if (k < 0.9) f.iframes = Math.max(f.iframes, 0.05);
        if (k >= 1) {
          f.z = 0;
          this.areaHit(f, f.x, f.y, ab.radius ?? 1.4, { power: ab.power ?? 2, knock: ab.knock ?? 5, stun: ab.stun ?? 0.5, fx: ab.fx, heavy: true }, true);
          this.events.push({ type: 'land', x: f.x, y: f.y, big: f.size > 1.4 });
          this.recover(f, a, 0.35);
        }
        break;
      }
      case 'flurry': {
        const n = ab.count ?? 3;
        a.next = (a.next ?? 0) - dt;
        if ((a.n ?? 0) < n && a.next <= 0) {
          const last = a.n === n - 1;
          const target = this.nearestEnemy(f, 4);
          if (target) {
            f.facing = target.x >= f.x ? 1 : -1;
            const d = Math.hypot(target.x - f.x, target.y - f.y);
            if (d > f.r + target.r + (ab.range ?? 1.4) * 0.6) {
              const aim = this.aimAt(f, target);
              f.vx = aim.dx * 7;
              f.vy = aim.dy * 5;
            }
          }
          this.meleeSweep(f, ab.range ?? 1.4, { power: ab.power ?? 1, knock: last ? (ab.knock ?? 4) : 0.6, stun: last ? (ab.stun ?? 0.3) : 0.12, heavy: last, fx: ab.fx });
          this.events.push({ type: 'swing', source: f.id, anim: f.basic.anim, heavy: last });
          a.n = (a.n ?? 0) + 1;
          a.next = 0.13;
        }
        if (a.t >= a.dur) this.recover(f, a, 0.3);
        break;
      }
      case 'counter': {
        if (a.t >= a.dur) this.recover(f, a, 0.15);
        break;
      }
      case 'song': {
        const full = ab.duration ?? 1.5;
        a.power = Math.min(1, a.t / full);
        f.vx *= Math.max(0, 1 - 8 * dt);
        f.vy *= Math.max(0, 1 - 8 * dt);
        if (a.tele) {
          a.tele.x = f.x;
          a.tele.y = f.y;
        }
        // children hold the button; the computer sings most of the song
        const held = a.slot === 'special1' ? inp.hold1 : a.slot === 'special2' ? inp.hold2 : inp.holdDef;
        const letGo = held === undefined ? a.t >= full * 0.75 : !held;
        if (a.t >= full || (a.t >= 0.2 && letGo)) {
          const k = a.power;
          this.areaHit(f, f.x, f.y, (ab.radius ?? 4) * (0.5 + 0.5 * k), { power: (ab.power ?? 3) * (0.3 + 0.7 * k), knock: (ab.knock ?? 6) * (0.4 + 0.6 * k), stun: (ab.stun ?? 1) * (0.25 + 0.75 * k), fx: ab.fx, heavy: k > 0.4 }, true);
          if (a.tele) a.tele.dur = 0;
          this.recover(f, a, 0.3);
        }
        break;
      }
      case 'burrow': {
        // follow the opponent underground, then stop just before popping up so it can be dodged
        const target = this.nearestEnemy(f, 30);
        const left = a.dur - a.t;
        if (target && left > (f.foe ? 0.4 : 0.16)) {
          const aim = this.aimAt(f, target);
          const sp = Math.min(f.foe ? 9 : 15, Math.hypot(target.x - f.x, target.y - f.y) * 8);
          f.vx = aim.dx * sp;
          f.vy = aim.dy * sp;
        } else {
          f.vx = 0;
          f.vy = 0;
        }
        if (a.tele) {
          a.tele.x = f.x;
          a.tele.y = f.y;
        }
        if (a.t >= a.dur) {
          f.under = false;
          f.vz = 6;
          f.iframes = Math.max(f.iframes, 0.2);
          this.events.push({ type: 'dig', x: f.x, y: f.y, up: true, source: f.id });
          this.areaHit(f, f.x, f.y, ab.radius ?? 1.6, { power: ab.power ?? 2.5, knock: ab.knock ?? 6, stun: ab.stun ?? 0.8, fx: ab.fx, heavy: true }, true);
          this.recover(f, a, 0.35);
        }
        break;
      }
      case 'dash': {
        f.vx = (a.dx ?? f.facing) * 16;
        f.vy = (a.dy ?? 0) * 16 * 0.8;
        for (const e of this.enemiesOf(f)) {
          if (a.hit!.has(e.id)) continue;
          if (this.touching(f, e, 0.35)) {
            a.hit!.add(e.id);
            this.dealHit(f, e, { power: ab.power ?? 2, knock: ab.knock ?? 3, stun: ab.stun ?? 0.3, dirX: a.dx ?? f.facing, dirY: 0, melee: true, heavy: true, fx: ab.fx, ability: true });
          }
        }
        if (a.t >= a.dur) {
          a.n = (a.n ?? 0) + 1;
          if (a.n < (ab.count ?? 1)) {
            f.vx *= 0.2;
            f.vy *= 0.2;
            this.nextDash(f, a);
          } else {
            f.vx *= 0.25;
            f.vy *= 0.25;
            this.recover(f, a, 0.3);
          }
        }
        break;
      }
      default:
        this.recover(f, a, 0.2);
    }
  }

  private applyBuffs(f: Fighter, buff: NonNullable<AbilityDef['buff']>, t: number, team: boolean) {
    const targets = team ? this.alliesOf(f) : [f];
    for (const x of targets) for (const [stat, mult] of Object.entries(buff)) x.buffs.push({ stat: stat as Buff['stat'], mult: mult as number, t });
  }

  private giveShield(f: Fighter, amount: number, t: number, color: string) {
    f.shield = Math.max(f.shield, amount);
    f.shieldMax = f.shield;
    f.shieldT = t;
    this.events.push({ type: 'shield', target: f.id, color });
  }

  private breakShield(f: Fighter, broken: boolean) {
    const owner = f.owner ?? f;
    f.shield = 0;
    f.shieldT = 0;
    if (broken) this.events.push({ type: 'shieldBreak', target: f.id });
    if (owner.flags.has('stickyHoney') && !f.isHelper) this.addCloud(f, f.x, f.y, { id: 'sticky', name: '', description: '', icon: '', kind: 'cloud', fx: 'honey', cooldown: 0, windup: 0, power: 0.2, radius: 2.2, duration: 3, slow: 0.5 });
  }

  heal(f: Fighter, amount: number, event: boolean) {
    if (f.decoy) return;
    if (this.rival) amount *= 0.35; // healers would never lose a two-player match
    const before = f.hp;
    f.hp = Math.min(f.maxHp, f.hp + amount);
    const got = f.hp - before;
    if (this.team.includes(f)) this.stats.healed += got;
    if (event && got > 0) this.events.push({ type: 'heal', target: f.id, amount: Math.round(got) });
  }

  // ---- Damage ------------------------------------------------------------------------------

  dealHit(
    src: Fighter | null,
    tgt: Fighter,
    o: { power: number; knock: number; stun: number; dirX: number; dirY: number; melee: boolean; heavy?: boolean; fx: FxStyle; ability?: boolean; flat?: number },
  ): boolean {
    if (!tgt.alive) return false;
    if (tgt.phaseT > 0 || tgt.under) return false;
    if (tgt.iframes > 0 || (tgt.z > 0.6 && tgt.action?.kind === 'dodge')) {
      if (o.flat !== undefined) return false; // drifting through a cloud isn't dodging an attack
      this.events.push({ type: 'dodge', x: tgt.x, y: tgt.y, target: tgt.id });
      if (tgt === this.player) this.stats.dodges++;
      return false;
    }
    // counter stance
    const ta = tgt.action;
    if (src && ta?.kind === 'ability' && ta.ability?.kind === 'counter' && ta.phase === 'active' && o.flat === undefined) {
      const ab = ta.ability;
      this.events.push({ type: 'counter', x: tgt.x, y: tgt.y, source: tgt.id, fx: ab.fx });
      const near = Math.hypot(src.x - tgt.x, src.y - tgt.y) < 3.5 ? src : this.nearestEnemy(tgt, 3.5);
      tgt.action = null;
      tgt.iframes = 0.3;
      if (near) {
        tgt.facing = near.x >= tgt.x ? 1 : -1;
        this.dealHit(tgt, near, { power: ab.power ?? 2, knock: ab.knock ?? 5, stun: ab.stun ?? 0.8, dirX: tgt.facing, dirY: 0, melee: true, heavy: true, fx: ab.fx, ability: true });
        if (ab.fx === 'spray') this.addCloud(tgt, near.x, near.y, { id: 'foam', name: '', description: '', icon: '', kind: 'cloud', fx: 'mist', cooldown: 0, windup: 0, power: 0.3, radius: 1.6, duration: 2.5, slow: 0.4 });
      }
      return false;
    }
    if (src && src.blindT > 0 && o.flat === undefined && this.rng() < 0.45) {
      this.events.push({ type: 'miss', x: tgt.x, y: tgt.y });
      return false;
    }
    let crit = false;
    let dmg: number;
    if (o.flat !== undefined) dmg = o.flat;
    else {
      let atk = src ? src.base.atk * src.buffMult('atk') : 10;
      if (src) {
        if (src.flags.has('teamwork')) atk *= 1 + 0.08 * this.fighters.filter((h) => h.owner === src && h.alive).length;
        if (src.flags.has('stayBack') && Math.hypot(tgt.x - src.x, tgt.y - src.y) >= 3) atk *= 1.2;
        if (src.flags.has('critFocus') && this.rng() < 0.18) crit = true;
        if (src.surprise) {
          crit = true;
          src.surprise = false;
        }
      }
      const def = tgt.base.def * tgt.buffMult('def');
      dmg = atk * o.power * (DEF_K / (DEF_K + def)) * (0.92 + this.rng() * 0.16);
      if (crit) dmg *= 1.8;
    }
    // two players: after a minute every hit counts for more, so a match never drags on
    if (this.rival) dmg *= 1 + Math.max(0, this.stats.time - 60) / 40;
    if (tgt.flags.has('thickShell')) dmg *= 0.85;
    const guarding = tgt.action?.kind === 'guard';
    if (guarding) dmg *= tgt.dodgeStyle.guardMult ?? 0.25;
    if (this.easy) {
      if (!tgt.foe) dmg *= 0.55;
      else dmg *= 1.1;
    }
    // shields soak damage first
    let blocked = guarding;
    if (tgt.shield > 0) {
      const soak = Math.min(tgt.shield, dmg);
      tgt.shield -= soak;
      dmg -= soak;
      blocked = true;
      if (tgt.shield <= 0.5) this.breakShield(tgt, true);
    }
    dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg));
    tgt.hp -= dmg;
    tgt.hitT = 0.22;
    tgt.lastHurt = 0;
    if (o.flat === undefined) tgt.hideT = 0;
    if (src && src === this.player) {
      this.stats.damageDealt += dmg;
      this.stats.maxHit = Math.max(this.stats.maxHit, dmg);
    }
    if (this.team.includes(tgt)) this.stats.damageTaken += dmg;
    const z = tgt.height + tgt.r * 2;
    this.events.push({ type: 'hit', x: tgt.x, y: tgt.y, z, dmg, crit, heavy: !!o.heavy, target: tgt.id, source: src?.id ?? 0, fx: o.fx, color: src?.fxColor ?? '#fff', blocked, side: tgt.side });

    // spiky shell
    if (src && o.melee && tgt.flags.has('spikyShell') && o.flat === undefined) {
      const back = Math.round(dmg * 0.25 + (blocked ? 4 : 0));
      if (back > 0 && src.alive) {
        src.hp -= back;
        this.events.push({ type: 'hit', x: src.x, y: src.y, z: src.height + src.r * 2, dmg: back, crit: false, heavy: false, target: src.id, source: tgt.id, fx: 'shell', color: tgt.fxColor, blocked: false, side: src.side });
        if (src.hp <= 0) this.knockOut(src, false);
      }
    }

    // knockback and stun
    const boss = !!tgt.opp?.phases;
    const armored = tgt.armorT > 0 || guarding;
    if (!armored && o.knock > 0) {
      const imp = (o.knock / Math.max(0.6, tgt.base.mass)) * (boss ? 0.35 : 1);
      const d = Math.hypot(o.dirX, o.dirY) || 1;
      tgt.vx += (o.dirX / d) * imp;
      tgt.vy += (o.dirY / d) * imp * 0.5;
      if (o.knock >= 6 && !boss && tgt.z <= 0.05) tgt.vz = Math.min(5, o.knock * 0.4);
    }
    if (!armored && o.stun > 0) {
      let s = o.stun;
      if (boss) s = tgt.stunImmuneT > 0 ? 0 : s * 0.45;
      if (tgt.isPlayer && this.easy) s *= 0.5;
      if (s > 0.05) {
        tgt.stunT = Math.max(tgt.stunT, s);
        tgt.action = null;
        tgt.charge = 0;
        if (boss) tgt.stunImmuneT = 3;
        if (s >= 0.5) this.events.push({ type: 'stun', target: tgt.id });
        if (src?.flags.has('cleverTraps')) {
          tgt.slowT = 3;
          tgt.slowAmt = Math.max(tgt.slowAmt, 0.4);
        }
      }
    } else if (!armored && !boss && tgt.foe && tgt.action?.kind === 'basic' && (tgt.action.t < (tgt.action.power ?? 0))) {
      // hitting an opponent while it winds up a basic attack interrupts it
      tgt.action = null;
    }

    // champion phases
    if (boss && tgt.opp?.phases) this.checkPhase(tgt);
    if (tgt.hp <= 0) this.knockOut(tgt, false);
    return true;
  }

  private checkPhase(f: Fighter) {
    const phases: BossPhase[] = f.opp!.phases!;
    const frac = f.hp / f.maxHp;
    while (f.phase < phases.length && frac <= phases[f.phase].at && f.hp > 0) {
      const ph = phases[f.phase];
      f.phase++;
      f.aiAbilities = ph.abilities.map(abilityById);
      f.phaseT = 1.3;
      f.action = null;
      f.stunT = 0;
      f.iframes = 1.3;
      for (const t of this.telegraphs) t.dur = 0;
      this.events.push({ type: 'phase', message: ph.message, source: f.id });
      // push everyone back a little so the child gets a breather
      for (const e of this.enemiesOf(f)) {
        const d = Math.hypot(e.x - f.x, e.y - f.y) || 1;
        if (d < 4) {
          e.vx += ((e.x - f.x) / d) * 6 / Math.max(0.8, e.base.mass);
          e.vy += ((e.y - f.y) / d) * 3;
        }
      }
    }
  }

  private knockOut(f: Fighter, quiet: boolean) {
    if (f.ko) return;
    f.ko = true;
    f.koT = 0;
    f.hp = 0;
    f.action = null;
    f.shield = 0;
    f.buffs = [];
    f.hideT = 0;
    f.under = false;
    if (f.decoy) {
      // pops into a puff of glitter that dazzles anyone close by
      f.gone = true;
      this.addCloud(f.owner ?? f, f.x, f.y, { id: 'glitter', name: '', description: '', icon: '', kind: 'cloud', fx: 'scales', cooldown: 0, windup: 0, power: 0.4, radius: 1.8, duration: 1.8, slow: 0.3, blind: true });
    }
    if (!quiet) {
      f.vx = -f.facing * 4;
      f.vz = 4;
    }
    if (f.side === 1 && !f.isHelper && f.opp) this.defeated.push(f.opp.id);
    this.events.push({ type: 'ko', target: f.id, helper: f.isHelper, side: f.side });
    // helpers go home with their leader
    for (const h of this.fighters) if (h.owner === f && !h.ko) this.knockOut(h, true);
  }

  // ---- Projectiles, clouds, traps --------------------------------------------------------

  private fire(f: Fighter, dx: number, dy: number, o: { power: number; knock: number; stun: number; speed: number; range: number; r: number; fx: FxStyle; heavy?: boolean; ability?: AbilityDef; delay?: number; lane?: number }) {
    const wide = o.ability?.wide;
    if (wide) {
      dx = dx >= 0 ? 1 : -1;
      dy = 0;
    }
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const color = o.fx === 'spray' || o.fx === 'mist' ? f.fxColor : f.fxColor;
    this.projectiles.push({
      id: this.uid++,
      side: f.side,
      owner: f,
      x: f.x + dx * (f.r + 0.2),
      y: o.lane ?? f.y + dy * 0.3,
      z: wide ? 0 : f.height + f.r * 0.8,
      vx: dx * o.speed,
      vy: dy * o.speed * 0.8,
      r: o.r,
      life: o.range / o.speed + (o.delay ?? 0),
      power: o.power,
      knock: o.knock,
      stun: o.stun,
      fx: o.fx,
      color,
      ability: o.ability,
      hit: new Set(),
      pierce: !!wide || (o.ability?.size ?? 0) >= 1,
      heavy: o.heavy || !!wide,
      wide,
      homing: o.ability?.homing,
      age: -(o.delay ?? 0),
    });
    if (!o.delay) this.events.push({ type: 'shot', source: f.id, fx: o.fx });
  }

  private updateProjectiles(dt: number) {
    const keep: Projectile[] = [];
    for (const p of this.projectiles) {
      p.age += dt;
      if (p.age < 0) {
        keep.push(p);
        continue;
      }
      if (p.age - dt < 0) this.events.push({ type: 'shot', source: p.owner.id, fx: p.fx });
      const prey = p.homing ? this.preyOf(p) : null;
      if (prey && p.homing) {
        const sp = Math.hypot(p.vx, p.vy);
        const d = Math.hypot(prey.x - p.x, prey.y - p.y) || 1;
        p.vx += ((prey.x - p.x) / d) * p.homing * dt;
        p.vy += ((prey.y - p.y) / d) * p.homing * dt;
        const k = sp / (Math.hypot(p.vx, p.vy) || 1);
        p.vx *= k;
        p.vy *= k;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      let dead = p.life <= 0 || p.x < -1 || p.x > ARENA_W + 1 || p.y < -0.5 || p.y > ARENA_D + 0.5;
      // logs and stones block shots
      for (const pr of this.props) {
        if (p.wide) break;
        if ((pr.type === 'log' || pr.type === 'stone') && Math.hypot((p.x - pr.x) / (pr.type === 'log' ? 1 : 1), (p.y - pr.y) * (pr.type === 'log' ? 3 : 1.2)) < pr.r + p.r * 0.5) dead = true;
        if (pr.type === 'flower' && pr.cd <= 0 && Math.hypot(p.x - pr.x, p.y - pr.y) < pr.r + p.r) this.pollen(pr);
        if (pr.type === 'leaf' && Math.hypot(p.x - pr.x, p.y - pr.y) < pr.r + p.r) {
          pr.vx += p.vx * 0.15;
          pr.vy += p.vy * 0.15;
          pr.spin += 3;
        }
      }
      if (!dead) {
        for (const e of this.fighters) {
          if (e.side === p.side || !e.alive || p.hit.has(e.id)) continue;
          const touch = p.wide
            ? Math.abs(e.x - p.x) < e.r * 0.7 + p.r && Math.abs(e.y - p.y) < p.wide + e.r * 0.2 && e.height < 1.4
            : Math.hypot(e.x - p.x, (e.y - p.y) * 1.2) < e.r + p.r + 0.1;
          if (touch) {
            p.hit.add(e.id);
            const owner = p.owner;
            const landed = this.dealHit(owner.alive || owner.ko ? owner : null, e, { power: p.power, knock: p.knock, stun: p.stun, dirX: p.vx, dirY: p.vy, melee: false, heavy: p.heavy, fx: p.fx, ability: !!p.ability });
            if (landed && p.ability?.blind) e.blindT = Math.max(e.blindT, p.ability.duration ?? 2);
            if (!p.pierce) {
              dead = true;
              break;
            }
          }
        }
      }
      if (dead) {
        if (p.ability?.splash) this.addCloud(p.owner, p.x, p.y, { ...p.ability, power: (p.ability.power ?? 1) * 0.15 });
        this.events.push({ type: 'miss', x: p.x, y: p.y });
      } else keep.push(p);
    }
    this.projectiles = keep;
  }

  /** Who a steering shot is after. */
  private preyOf(p: Projectile): Fighter | null {
    let best: Fighter | null = null;
    let bd = 99;
    for (const e of this.fighters) {
      if (e.side === p.side || !e.alive || e.hidden || p.hit.has(e.id)) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  /** Which lanes (y) rolling waves use: the first at the target, the next on the other side. */
  private waveLanes(ab: AbilityDef, y: number): number[] {
    const w = ab.wide ?? 1;
    const first = clamp(y, w * 0.8, ARENA_D - w * 0.8);
    const out = [first];
    for (let i = 1; i < (ab.count ?? 1); i++) out.push(first > ARENA_D / 2 ? w * 0.9 : ARENA_D - w * 0.9);
    return out;
  }

  private addCloud(f: Fighter, x: number, y: number, ab: AbilityDef) {
    const sticky = (f.owner ?? f).flags.has('stickyMist');
    const life = ab.duration ?? 4;
    this.clouds.push({
      id: this.uid++,
      side: f.side,
      owner: f,
      x: clamp(x, 0.5, ARENA_W - 0.5),
      y: clamp(y, 0.3, ARENA_D - 0.3),
      r: ab.radius ?? 2,
      life,
      max: life,
      power: ab.power ?? 0,
      slow: Math.min(0.75, (ab.slow ?? 0) + (sticky ? 0.25 : 0)),
      blind: !!ab.blind,
      heal: ab.heal ?? 0,
      fx: ab.fx,
      color: f.fxColor,
      tick: 0,
      pull: ab.pull ?? 0,
    });
  }

  private updateClouds(dt: number) {
    for (const c of this.clouds) {
      c.life -= dt;
      c.tick -= dt;
      const tick = c.tick <= 0;
      if (tick) c.tick = 0.5;
      for (const e of this.fighters) {
        if (!e.alive) continue;
        const inside = Math.hypot(e.x - c.x, (e.y - c.y) * 1.2) < c.r + e.r * 0.5;
        if (!inside) continue;
        if (e.side !== c.side) {
          if (c.pull > 0) {
            // sand slides towards the middle, faster the closer you get; flyers feel it less
            if (e.height > 1.2 || e.under || e.iframes > 0) continue;
            const d = Math.hypot(c.x - e.x, c.y - e.y);
            const k = c.pull * (e.flying ? 0.55 : 1) * (1.15 - Math.min(1, d / c.r) * 0.5) * dt;
            if (d > 0.15) {
              e.x += ((c.x - e.x) / d) * k;
              e.y += ((c.y - e.y) / d) * k;
            }
            if (d > c.r * 0.55) continue;
          }
          if (c.slow > 0 && !e.flying) {
            e.slowT = Math.max(e.slowT, 0.3);
            e.slowAmt = Math.max(e.slowAmt * (e.slowT > 0.3 ? 1 : 0), c.slow);
          } else if (c.slow > 0) {
            e.slowT = Math.max(e.slowT, 0.3);
            e.slowAmt = Math.max(e.slowAmt, c.slow * 0.7);
          }
          if (c.blind) e.blindT = Math.max(e.blindT, 0.4);
          if (tick && c.power > 0 && c.owner) {
            const dmg = c.owner.base.atk * c.power * 0.5 * (DEF_K / (DEF_K + e.base.def));
            this.dealHit(c.owner, e, { power: 0, knock: 0, stun: 0, dirX: 0, dirY: 0, melee: false, fx: c.fx, flat: Math.max(1, dmg) });
          }
        } else if (c.heal > 0 && tick) this.heal(e, e.maxHp * c.heal * 0.5, false);
      }
    }
    this.clouds = this.clouds.filter((c) => c.life > 0);
  }

  private updateTraps(dt: number) {
    for (const t of this.traps) {
      t.life -= dt;
      t.armed -= dt;
      if (t.armed > 0) continue;
      for (const e of this.fighters) {
        if (e.side === t.side || !e.alive || e.flying && e.height > 1.2) continue;
        if (Math.hypot(e.x - t.x, (e.y - t.y) * 1.2) < t.r + e.r * 0.5) {
          t.life = 0;
          e.rootT = Math.max(e.rootT, t.stun);
          this.dealHit(t.owner, e, { power: t.power, knock: 0, stun: t.stun * 0.6, dirX: 0, dirY: 0, melee: false, fx: t.fx, ability: true });
          this.events.push({ type: 'trap', x: t.x, y: t.y });
          break;
        }
      }
    }
    this.traps = this.traps.filter((t) => t.life > 0);
  }

  // ---- Motion, props ------------------------------------------------------------------------

  private updateMotion(dt: number) {
    for (const f of this.fighters) {
      if (f.gone) continue;
      if (f.ko) {
        f.koT += dt;
        // dizzy, then walk off to the nearest side and leave the arena
        if (f.koT > (f.isHelper ? 0.4 : 1.6)) {
          const dir = f.x < ARENA_W / 2 ? -1 : 1;
          f.facing = dir as 1 | -1;
          f.vx = dir * (f.isHelper ? 6 : 4);
          f.vy *= 0.9;
          if (f.x < -1.5 || f.x > ARENA_W + 1.5) f.gone = true;
        } else {
          f.vx *= Math.max(0, 1 - 5 * dt);
          f.vy *= Math.max(0, 1 - 5 * dt);
        }
      }
      // victory pose for the winners
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      // gravity
      const inLeap = f.action?.kind === 'ability' && f.action.ability?.kind === 'leap' && f.action.phase === 'active';
      const inHeavyLeap = f.action?.kind === 'heavy' && f.heavy.kind === 'leap';
      if (!inLeap && !inHeavyLeap) {
        if (f.z > 0 || f.vz > 0) {
          f.vz -= 22 * dt;
          f.z += f.vz * dt;
          if (f.z <= 0) {
            f.z = 0;
            if (f.vz < -6) this.events.push({ type: 'land', x: f.x, y: f.y, big: false });
            f.vz = 0;
          }
        }
      }
      if (!f.ko) {
        f.x = clamp(f.x, f.r, ARENA_W - f.r);
        f.y = clamp(f.y, 0.25, ARENA_D - 0.25);
      } else f.y = clamp(f.y, 0.25, ARENA_D - 0.25);
      f.speedNow = Math.hypot(f.vx, f.vy);
      f.walk += f.speedNow * dt * 2.2;
      // natural slowdown from knockback when no input drives it
      if (f.action?.kind === 'basic' || f.stunT > 0) {
        f.vx *= Math.max(0, 1 - 6 * dt);
        f.vy *= Math.max(0, 1 - 6 * dt);
      }
    }
    // keep bugs from overlapping
    const live = this.fighters.filter((f) => f.alive);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i];
        const b = live[j];
        if (a.under || b.under || a.decoy || b.decoy) continue;
        if (a.z > 0.8 || b.z > 0.8 || a.iframes > 0 || b.iframes > 0) continue;
        const dx = b.x - a.x;
        const dy = (b.y - a.y) * 1.6;
        const d = Math.hypot(dx, dy);
        const min = (a.r + b.r) * 0.85;
        if (d < min && d > 0.0001) {
          const push = (min - d) / 2;
          const wa = b.base.mass / (a.base.mass + b.base.mass);
          a.x -= (dx / d) * push * 2 * wa;
          b.x += (dx / d) * push * 2 * (1 - wa);
          a.y -= (dy / d) * push * wa;
          b.y += (dy / d) * push * (1 - wa);
        }
      }
    }
    // solid props
    for (const f of this.fighters) {
      if (f.gone || f.ko || f.under) continue;
      for (const p of this.props) {
        if (p.type === 'log' || p.type === 'stone') {
          if (f.height > 0.9) continue;
          const sy = p.type === 'log' ? 3 : 1.3;
          const dx = f.x - p.x;
          const dy = (f.y - p.y) * sy;
          const d = Math.hypot(dx, dy);
          const min = p.r + f.r * 0.7;
          if (d < min && d > 0.0001) {
            f.x = p.x + (dx / d) * min;
            f.y = p.y + (dy / d) * min / sy;
          }
        }
      }
    }
  }

  private updateProps(dt: number) {
    for (const p of this.props) {
      p.cd = Math.max(0, p.cd - dt);
      p.squash = Math.max(0, p.squash - dt * 3);
      if (p.type === 'leaf') {
        for (const f of this.fighters) {
          if (!f.alive || f.height > 0.8) continue;
          const dx = p.x - f.x;
          const dy = p.y - f.y;
          const d = Math.hypot(dx, dy);
          if (d < p.r + f.r * 0.6 && d > 0.001) {
            p.vx += (dx / d) * (1.5 + f.speedNow) * dt * 8;
            p.vy += (dy / d) * (1 + f.speedNow) * dt * 5;
            p.spin += f.speedNow * dt * 2;
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.max(0, 1 - 3 * dt);
        p.vy *= Math.max(0, 1 - 3 * dt);
        p.spin *= Math.max(0, 1 - 2 * dt);
        p.x = clamp(p.x, 0.8, ARENA_W - 0.8);
        p.y = clamp(p.y, 0.4, ARENA_D - 0.4);
      }
      if ((p.type === 'mushroom' || p.type === 'glowshroom') && p.cd <= 0) {
        for (const f of this.fighters) {
          if (!f.alive || f.z > 0.05 || f.flying || f.isHelper || f.under || f.hideT > 0) continue;
          if (f.action && f.action.kind !== 'charging' && f.action.kind !== 'basic') continue;
          if (Math.hypot(f.x - p.x, (f.y - p.y) * 1.3) < p.r * 0.8) {
            f.vz = 9.5;
            f.iframes = Math.max(f.iframes, 0.75);
            p.cd = 1.2;
            p.squash = 1;
            this.events.push({ type: 'bounce', x: p.x, y: p.y });
            break;
          }
        }
      }
    }
  }

  /** An attack swept near (x, y): flowers puff pollen, leaves get knocked. */
  private poke(x: number, y: number, r: number) {
    for (const p of this.props) {
      const d = Math.hypot(p.x - x, (p.y - y) * 1.2);
      if (d > r + p.r) continue;
      if (p.type === 'flower' && p.cd <= 0) this.pollen(p);
      if (p.type === 'leaf') {
        const nx = d > 0.01 ? (p.x - x) / d : 1;
        p.vx += nx * 5;
        p.vy += (this.rng() - 0.5) * 3;
        p.spin += 6;
      }
    }
  }

  private pollen(p: PropState) {
    p.cd = 9;
    p.squash = 1;
    this.clouds.push({ id: this.uid++, side: 0, owner: null, x: p.x, y: p.y, r: 1.8, life: 3.5, max: 3.5, power: 0, slow: 0, blind: false, heal: 0.03, fx: 'pollen', color: '#FFE04A', tick: 0, pull: 0 });
    // the meadow is kind to everyone: also heal the other side
    this.clouds.push({ id: this.uid++, side: 1, owner: null, x: p.x, y: p.y, r: 1.8, life: 3.5, max: 3.5, power: 0, slow: 0, blind: false, heal: 0.015, fx: 'pollen', color: 'transparent', tick: 0, pull: 0 });
    this.events.push({ type: 'pollen', x: p.x, y: p.y });
  }

  // ---- End -------------------------------------------------------------------------------

  private checkEnd() {
    if (this.phase !== 'fight') {
      if (this.phase === 'end') for (const f of this.fighters) if (f.victoryT >= 0) f.victoryT += STEP;
      return;
    }
    if (!this.player.alive) {
      if (this.bench && this.bench.hp > 0) {
        // the buddy takes over once the other one has had its dizzy moment
        if (this.player.koT > 1.1) this.swap(true);
        return;
      }
      this.finish(false);
      return;
    }
    const foes = this.fighters.filter((f) => f.side === 1 && !f.isHelper);
    if (foes.length && foes.every((f) => f.ko)) {
      if (this.setup.endless || this.wave + 1 < this.setup.waves.length) {
        this.phase = 'break';
        this.phaseT = 0;
        this.projectiles = [];
        this.clouds = this.clouds.filter((c) => c.side === 0 && c.owner === null);
        this.traps = [];
        this.telegraphs = [];
        const rest = this.setup.waveHeal ?? 0.35;
        this.heal(this.player, this.player.maxHp * rest, true);
        if (this.bench) this.bench.hp = Math.min(this.bench.maxHp, this.bench.hp + this.bench.maxHp * rest);
        this.player.under = false;
        this.player.action = null;
        return;
      }
      this.finish(true);
    }
  }

  private finish(win: boolean) {
    this.phase = 'end';
    this.phaseT = 0;
    this.projectiles = [];
    this.telegraphs = [];
    // the fight is over: nothing left on the floor may hurt the winner (healing pollen can stay)
    this.traps = [];
    this.clouds = this.clouds.filter((c) => c.owner === null);
    for (const f of this.fighters) {
      if (f.alive) {
        f.action = null;
        f.under = false;
        f.hideT = 0;
        f.stunT = 0;
        if (f.side === (win ? 0 : 1)) f.victoryT = 0;
      }
    }
    // helpers on the losing side run home
    for (const f of this.fighters) if (f.alive && f.isHelper && f.side === (win ? 1 : 0)) this.knockOut(f, true);
    this.result = this.summary(win);
    this.events.push({ type: 'end', win });
  }

  /** How the battle has gone so far (the result, once it's over). */
  summary(win: boolean): BattleResultSummary {
    return {
      win,
      hpLeft: this.team.reduce((a, f) => a + Math.max(0, f.hp), 0) / this.team.reduce((a, f) => a + f.maxHp, 0),
      waves: this.wave + (win ? 1 : 0),
      stats: { ...this.stats, damageDealt: Math.round(this.stats.damageDealt), damageTaken: Math.round(this.stats.damageTaken), healed: Math.round(this.stats.healed) },
      met: [...this.met],
      defeated: [...new Set(this.defeated)],
    };
  }

  /** Cooldown progress for the HUD: 0 = ready, 1 = just used. */
  cooldownFrac(slot: AbilitySlot | 'dodge', f: Fighter = this.player): number {
    if (slot === 'dodge') return f.dodgeStyle.cooldown > 0 ? f.dodgeCd / f.dodgeStyle.cooldown : 0;
    const ab = f.abilities[slot];
    if (!ab) return 1;
    return Math.min(1, (f.cooldowns[slot] ?? 0) / ab.cooldown);
  }
}

export function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}
