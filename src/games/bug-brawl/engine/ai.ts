import type { AbilityDef } from '../data/abilities';
import { ARENA_D, ARENA_W } from '../data/arenas';
import type { Personality } from '../data/opponents';
import type { Battle, Fighter, Input } from './battle';
import { ABILITY_SLOTS, type AbilitySlot } from './rules';

/**
 * Opponent brains. Each personality moves and picks attacks differently, so a cricket hops
 * around, a chafer lines up a big charge, a firefly keeps its distance and a bumblebee heals.
 * `skill` (0..1) controls reaction speed and how often they dodge; Easy Mode halves it.
 *
 * The same brain also drives the player's insect in simulations and autoplay (personality picked
 * from its class), which is how the balance tests play hundreds of battles.
 */

export interface AiState {
  skill: number;
  personality: Personality;
  t: number;
  mode: 'approach' | 'hold' | 'retreat' | 'circle' | 'engage';
  modeT: number;
  strafe: 1 | -1;
  /** Time until the next basic attack press is allowed. */
  attackGap: number;
  /** Time until the next ability is allowed. */
  abilityGap: number;
  /** Holding attack for a heavy until this runs out. */
  holdT: number;
  pressed: boolean;
  /** Telegraphs and swings we already decided about. */
  seen: Set<object | number>;
  dodgeNow: boolean;
  dodgeDir: { x: number; y: number };
  hits: number;
  wander: { x: number; y: number };
}

const CLASS_PERSONALITY: Record<string, Personality> = {
  tank: 'heavy',
  attacker: 'aggressive',
  scout: 'evasive',
  support: 'support',
  tactician: 'support',
  ranged: 'ranged',
};

export function createAi(f: Fighter, skill: number): AiState {
  const personality: Personality = f.isHelper ? 'aggressive' : f.opp ? f.opp.personality : CLASS_PERSONALITY[f.cls.id];
  return {
    skill: Math.max(0.05, Math.min(1, skill)),
    personality,
    t: 0,
    mode: 'approach',
    modeT: 0,
    strafe: f.id % 2 ? 1 : -1,
    attackGap: 0.6,
    abilityGap: f.isPlayer ? 0.8 : 2.2,
    holdT: 0,
    pressed: false,
    seen: new Set(),
    dodgeNow: false,
    dodgeDir: { x: 0, y: 0 },
    hits: 0,
    wander: { x: ARENA_W / 2, y: ARENA_D / 2 },
  };
}

interface Option {
  slot: AbilitySlot | 'ai';
  ab: AbilityDef;
}

function readyAbilities(f: Fighter): Option[] {
  if (f.opp) return f.aiAbilities.filter((ab) => (f.cooldowns[ab.id] ?? 0) <= 0).map((ab) => ({ slot: 'ai' as const, ab }));
  const out: Option[] = [];
  for (const slot of ABILITY_SLOTS) {
    const ab = f.abilities[slot];
    if (ab && (f.cooldowns[slot] ?? 0) <= 0) out.push({ slot, ab });
  }
  return out;
}

/** Would this ability be a good idea right now? */
function goodIdea(b: Battle, f: Fighter, ab: AbilityDef, target: Fighter, d: number, hpFrac: number): boolean {
  const range = ab.range ?? 5;
  switch (ab.kind) {
    case 'charge':
      return d > 1.2 && d < range + 0.5 && Math.abs(target.y - f.y) < 2.2;
    case 'dash':
      return d < range + 0.5;
    case 'leap':
      return d > 1.5 && d < range;
    case 'slam':
      return d < (ab.radius ?? 2) * 0.85 + target.r;
    case 'flurry':
      return d < f.r + target.r + (ab.range ?? 1.4) + 0.6;
    case 'projectile':
      return d < range * 0.9 && (d > 2 || (ab.count ?? 1) >= 5 || !!ab.wide || !!ab.homing); // big champion moves come at any distance
    case 'cloud':
      if (ab.atTarget) return d < range;
      return d < (ab.radius ?? 2) + 0.3 || (ab.blind === true && d < 2.5 && f.lastHurt < 1.5);
    case 'buff':
      return d < 5;
    case 'shield':
      return hpFrac < 0.9 && (f.lastHurt < 2 || d < 2.5) && f.shield <= 0;
    case 'heal':
      return hpFrac < 0.6;
    case 'summon':
      return b.fighters.filter((h) => h.owner === f && h.alive).length < 2 && d < 9;
    case 'trap':
      return d > 1.5 && d < range;
    case 'counter':
      return d < 3 && (target.busy || d < 1.8);
    case 'decoy':
    case 'hide':
      return hpFrac < 0.95 && (f.lastHurt < 2 || d < 2.5);
    case 'song':
      return d < (ab.radius ?? 4) * 0.8;
    case 'burrow':
      return d > 1.2 && d < 11;
  }
}

export function aiInput(b: Battle, f: Fighter, ai: AiState, dt: number): Input {
  const inp: Input = { mx: 0, my: 0, attack: false, dodge: false, s1: false, s2: false, def: false };
  ai.t += dt;
  ai.modeT += dt;
  ai.attackGap -= dt;
  ai.abilityGap -= dt;
  const target = b.nearestEnemy(f);
  if (ai.personality === 'dummy') {
    // wander about, never attack
    if (Math.hypot(ai.wander.x - f.x, ai.wander.y - f.y) < 0.6 || ai.modeT > 4) {
      ai.wander = { x: 4 + b.rng() * (ARENA_W - 8), y: 0.8 + b.rng() * (ARENA_D - 1.6) };
      ai.modeT = 0;
    }
    inp.mx = Math.sign(ai.wander.x - f.x) * 0.4;
    inp.my = Math.sign(ai.wander.y - f.y) * 0.3;
    return inp;
  }
  if (!target) {
    // someone is hiding: look around for them
    if (b.enemiesOf(f).length) {
      if (Math.hypot(ai.wander.x - f.x, ai.wander.y - f.y) < 0.6 || ai.modeT > 2) {
        ai.wander = { x: 2 + b.rng() * (ARENA_W - 4), y: 0.8 + b.rng() * (ARENA_D - 1.6) };
        ai.modeT = 0;
      }
      inp.mx = Math.sign(ai.wander.x - f.x) * 0.5;
      inp.my = Math.sign(ai.wander.y - f.y) * 0.4;
    }
    return inp;
  }
  // hiding: stay still until someone is close enough to surprise
  if (f.hideT > 0.4 && Math.hypot(target.x - f.x, target.y - f.y) > f.r + target.r + f.basic.reach * 0.85) return inp;
  const dx = target.x - f.x;
  const dy = target.y - f.y;
  const d = Math.hypot(dx, dy);
  const reach = f.r + target.r + f.basic.reach * (f.basic.kind === 'melee' ? 0.9 : 1);
  const hpFrac = f.hp / f.maxHp;
  const pers = ai.personality;

  // ---- React to danger: telegraphs and incoming swings ------------------------------------
  const react = ai.skill * (pers === 'evasive' ? 0.85 : pers === 'heavy' ? 0.35 : 0.6) * (f.isPlayer ? 1.25 : 1);
  if (f.dodgeCd <= 0 && !f.busy) {
    for (const t of b.telegraphs) {
      if (t.side === f.side || ai.seen.has(t)) continue;
      const left = t.dur - t.t;
      if (left > 0.45) continue;
      ai.seen.add(t);
      if (!inTelegraph(t, f)) continue;
      if (b.rng() < react) {
        // step out sideways
        const away = t.shape === 'circle' ? norm(f.x - t.x, f.y - t.y) : perpAway(t, f);
        inp.dodge = true;
        inp.mx = away.x;
        inp.my = away.y;
        return inp;
      }
    }
    for (const e of b.enemiesOf(f)) {
      const a = e.action;
      if (!a || (a.kind !== 'basic' && a.kind !== 'heavy') || ai.seen.has(a)) continue;
      const ed = Math.hypot(e.x - f.x, e.y - f.y);
      if (ed > e.r + f.r + e.basic.reach + 0.6) continue;
      ai.seen.add(a);
      const chance = react * (a.kind === 'heavy' ? 0.6 : 0.22);
      if (b.rng() < chance) {
        if (f.dodgeStyle.kind === 'guard') {
          inp.dodge = true;
          return inp;
        }
        const away = norm(f.x - e.x, (f.y - e.y) + (b.rng() - 0.5) * 2);
        inp.dodge = true;
        inp.mx = away.x;
        inp.my = away.y;
        return inp;
      }
    }
  }
  if (ai.seen.size > 40) ai.seen.clear();

  // ---- Abilities -----------------------------------------------------------------------------
  if (!f.busy && f.stunT <= 0 && ai.abilityGap <= 0 && b.phase === 'fight') {
    const opts = readyAbilities(f).filter((o) => goodIdea(b, f, o.ab, target, d, hpFrac));
    if (opts.length) {
      // healing first when hurt, then the strongest-looking option, with a bit of randomness
      opts.sort((p, q) => score(q.ab, hpFrac) - score(p.ab, hpFrac) + (b.rng() - 0.5) * 0.6);
      const pick = opts[0];
      const gapBase = f.isPlayer ? 0.4 : f.opp?.phases ? 1.6 : 2.6;
      ai.abilityGap = gapBase / Math.max(0.35, ai.skill) * (0.7 + b.rng() * 0.6);
      if (pick.slot === 'ai') {
        b.startAbility(f, pick.ab, 'ai');
        return inp;
      }
      if (pick.slot === 'special1') inp.s1 = true;
      else if (pick.slot === 'special2') inp.s2 = true;
      else inp.def = true;
      return inp;
    }
  }

  // ---- Movement ------------------------------------------------------------------------------
  const ranged = f.basic.kind === 'projectile';
  let want = 0; // +1 approach, -1 back off, 0 hold
  let strafe = 0;
  switch (pers) {
    case 'aggressive':
    case 'heavy':
    case 'support':
      want = d > reach * 0.85 ? 1 : d < reach * 0.4 ? -0.3 : 0;
      if (ranged) want = d > 6 ? 1 : d < 3.5 ? -1 : 0;
      break;
    case 'defensive':
      if (ai.mode !== 'engage' && ai.modeT > 2.5 + b.rng()) setMode(ai, 'engage');
      if (ai.mode === 'engage' && ai.modeT > 2.5) setMode(ai, 'hold');
      want = ai.mode === 'engage' ? (d > reach * 0.85 ? 1 : 0) : d > 3 ? 0.5 : d < 1.8 ? -0.6 : 0;
      strafe = ai.mode === 'hold' ? 0.4 : 0;
      break;
    case 'evasive':
      if (ai.mode === 'approach') setMode(ai, 'circle');
      if (ai.mode === 'circle' && ai.modeT > 1.4 + b.rng() * 1.4) setMode(ai, 'engage');
      if (ai.mode === 'engage' && (ai.hits >= 2 || ai.modeT > 2.4)) setMode(ai, 'retreat');
      if (ai.mode === 'retreat' && ai.modeT > 0.8) setMode(ai, 'circle');
      want = ai.mode === 'engage' ? (d > reach * 0.85 ? 1 : 0) : ai.mode === 'retreat' ? -1 : d > 4.2 ? 0.6 : d < 2.8 ? -0.7 : 0;
      strafe = ai.mode === 'circle' ? 0.8 : 0;
      break;
    case 'ranged':
      want = d > 6.5 ? 1 : d < 4 ? -1 : 0;
      strafe = 0.35;
      break;
  }
  if (ai.mode === 'engage' && ai.hits >= 2 && pers !== 'evasive') ai.hits = 0;
  // stay off the walls when backing away
  const n = norm(dx, dy);
  let mx = n.x * want;
  let my = n.y * want;
  if (strafe) {
    if (f.y < 0.8) ai.strafe = 1;
    if (f.y > ARENA_D - 0.8) ai.strafe = -1;
    my += ai.strafe * strafe;
    if (b.rng() < dt * 0.3) ai.strafe = -ai.strafe as 1 | -1;
  }
  if (want < 0 && (f.x < 1.5 || f.x > ARENA_W - 1.5)) {
    // cornered: slide along the wall instead
    mx = 0;
    my = (dy > 0 ? -1 : 1) * 0.9;
  }
  // line up vertically for melee
  if (!ranged && want >= 0 && d < reach + 1.5 && Math.abs(dy) > 0.5) my += Math.sign(dy) * 0.6;
  // step out of enemy clouds
  for (const c of b.clouds) {
    if (c.side === f.side || (c.power <= 0 && c.slow <= 0 && c.pull <= 0)) continue;
    if (Math.hypot(f.x - c.x, f.y - c.y) < c.r && ai.skill > 0.3) {
      const away = norm(f.x - c.x, f.y - c.y);
      mx += away.x * 0.8;
      my += away.y * 0.8;
    }
  }
  inp.mx = clampUnit(mx);
  inp.my = clampUnit(my);

  // ---- Attacks -------------------------------------------------------------------------------
  const inRange = ranged ? d < f.basic.reach * 0.95 : d < reach && Math.abs(dy) < 1.1;
  if (ai.holdT > 0) {
    ai.holdT -= dt;
    inp.attack = ai.holdT > 0;
    return inp;
  }
  if (inRange && !f.busy && ai.attackGap <= 0 && b.phase === 'fight') {
    if (!ai.pressed) {
      inp.attack = true;
      ai.pressed = true;
      ai.hits++;
      const slow = (1 - ai.skill) * (f.isPlayer ? 0.2 : 0.7) + (f.foe && !f.isHelper ? 0.15 : 0);
      ai.attackGap = slow * (0.6 + b.rng() * 0.8);
      // finish a combo with a heavy sometimes
      if (f.comboIdx >= f.basic.chain.length - 1 && b.rng() < 0.25 * ai.skill) ai.holdT = 0.75;
    } else ai.pressed = false;
  } else ai.pressed = false;
  return inp;
}

function setMode(ai: AiState, mode: AiState['mode']) {
  ai.mode = mode;
  ai.modeT = 0;
  ai.hits = 0;
}

function score(ab: AbilityDef, hpFrac: number): number {
  if (ab.kind === 'heal') return hpFrac < 0.5 ? 10 : 2;
  if (ab.kind === 'shield') return hpFrac < 0.6 ? 6 : 2;
  if (ab.kind === 'summon') return 4;
  return (ab.power ?? 1) * (ab.count ?? 1) * 0.6 + (ab.stun ?? 0);
}

function inTelegraph(t: { shape: string; x: number; y: number; x2?: number; y2?: number; r: number }, f: Fighter): boolean {
  if (t.shape === 'circle') return Math.hypot(f.x - t.x, (f.y - t.y) * 1.2) < t.r + f.r + 0.3;
  const x2 = t.x2 ?? t.x;
  const y2 = t.y2 ?? t.y;
  const lx = x2 - t.x;
  const ly = y2 - t.y;
  const len2 = lx * lx + ly * ly || 1;
  const k = Math.max(0, Math.min(1, ((f.x - t.x) * lx + (f.y - t.y) * ly) / len2));
  const px = t.x + lx * k;
  const py = t.y + ly * k;
  return Math.hypot(f.x - px, f.y - py) < t.r + f.r + 0.3;
}

function perpAway(t: { x: number; y: number; x2?: number; y2?: number }, f: Fighter) {
  const lx = (t.x2 ?? t.x) - t.x;
  const ly = (t.y2 ?? t.y) - t.y;
  // perpendicular, pointing to whichever side the fighter is on (and away from walls)
  let px = -ly;
  let py = lx;
  if ((f.x - t.x) * px + (f.y - t.y) * py < 0) {
    px = -px;
    py = -py;
  }
  if ((f.y < 0.8 && py < 0) || (f.y > ARENA_D - 0.8 && py > 0)) {
    px = -px;
    py = -py;
  }
  return norm(px, py);
}

function norm(x: number, y: number) {
  const d = Math.hypot(x, y) || 1;
  return { x: x / d, y: y / d };
}

function clampUnit(v: number) {
  return v > 1 ? 1 : v < -1 ? -1 : v;
}
