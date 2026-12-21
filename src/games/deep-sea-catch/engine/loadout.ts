import { ITEMS_BY_ID, type HookLook, type ItemDef } from '../data/equipment';
import type { Rarity } from '../data/rarity';
import { MAX_PIECES, placeById } from '../data/places';
import type { World } from '../data/zones';
import { gearOf, type DeepSeaSave } from '../progress/save';

/**
 * Turns the player's equipped gear (plus Easy Mode) into the numbers the dive uses.
 * The dive itself never looks at item ids, only at this.
 */
export interface Loadout {
  /** Where this dive happens. */
  world: World;
  /** Deepest the line reaches, metres / world units. */
  maxDepthM: number;
  maxDepthU: number;
  /** World units per second while sinking. */
  descent: number;
  /** Max sideways speed (u/s) and how quickly it is reached (1/s). */
  steerSpeed: number;
  steerAccel: number;
  /** How close (u) the hook must be to a fish to catch it. */
  catchRadius: number;
  magnet: boolean;
  maxFishSize: number;
  coinBonus: number;
  /** Reel speed multiplier. */
  reel: number;
  shieldHits: number;
  sonarUses: number;
  scanner: boolean;
  /** Bait multiplier for a rarity in a zone. */
  bait: (rarity: Rarity, zoneIndex: number) => number;
  /** Species a message in a bottle pointed to: it turns up more often until it is caught. */
  clue: string | null;
  /** Chance that this dive hides a map piece. */
  mapChance: number;
  /** Obstacle frequency multiplier. */
  obstacleMult: number;
  /** Descent multiplier while a catchable fish is in range (gives time to tap). */
  nearSlow: number;
  easy: boolean;
  /** Cosmetic / visual. */
  lineColor: string;
  lineStyle: 'plain' | 'glow' | 'rainbow';
  hookColor: string;
  hookLook: HookLook;
  /** The hook glows and lights a wider circle in the dark. */
  hookGlow: boolean;
  sinkerColor: string;
  /** The sinker leaves a trail of bubbles. */
  sinkerTrail: boolean;
  baitColor: string;
  /** Colour of the rod's sparkles, or null for a rod without any. */
  rodSparkle: string | null;
}

export const BASE_DESCENT = 3.1;

function item(id: string): ItemDef {
  const it = ITEMS_BY_ID.get(id);
  if (!it) throw new Error(`Unknown item ${id}`);
  return it;
}

export function computeLoadout(save: DeepSeaSave): Loadout {
  const eq = gearOf(save);
  const rod = item(eq.rod);
  const line = item(eq.line);
  const sinker = item(eq.sinker);
  const hook = item(eq.hook);
  const bait = item(eq.bait);
  const lineColor = item(eq.lineColor);
  const lvl = (id: string) => save.owned[id] ?? 0;
  const easy = save.easyMode;

  const sink = sinker.sink ?? 1;
  const fins = [1, 1.25, 1.5, 1.8][lvl('gadget-fins')] ?? 1;
  // Heavier sinkers are faster but steer a little wider; fins win that back.
  const control = Math.pow(sink, -0.35) * fins * (easy ? 1.2 : 1);

  const boost = bait.boost;
  const world = placeById(save.place).world;
  const maxDepthM = Math.min(line.depth ?? 100, world.maxM);
  return {
    world,
    maxDepthM,
    maxDepthU: world.metresToUnits(maxDepthM),
    descent: BASE_DESCENT * sink * (easy ? 0.82 : 1),
    steerSpeed: 7.5 * control,
    steerAccel: 9 * control,
    catchRadius: (hook.radius ?? 0.95) * (easy ? 1.35 : 1),
    magnet: !!hook.magnet,
    maxFishSize: rod.maxSize ?? 2,
    coinBonus: rod.coinBonus ?? 0,
    reel: (rod.reel ?? 1) * ([1, 1.3, 1.7, 2][lvl('gadget-reel')] ?? 1),
    shieldHits: [0, 1, 2][lvl('gadget-shield')] ?? 0,
    sonarUses: [0, 1, 3][lvl('gadget-sonar')] ?? 0,
    scanner: lvl('gadget-scanner') > 0,
    bait: (rarity, zoneIndex) => (boost && boost.zones.includes(zoneIndex) ? (boost.mult[rarity] ?? 1) : 1),
    clue: save.clue,
    // Every dive without a piece makes the next one likelier, so it never takes long.
    mapChance: save.mapPieces >= MAX_PIECES ? 0 : Math.min(1, 0.25 + save.mapDry * 0.25),
    obstacleMult: easy ? 0.45 : 1,
    nearSlow: easy ? 0.22 : 0.4,
    easy,
    lineColor: lineColor.color,
    lineStyle: eq.lineColor === 'linec-rainbow' ? 'rainbow' : eq.lineColor === 'linec-glow' ? 'glow' : 'plain',
    hookColor: hook.color,
    hookLook: hook.look ?? 'plain',
    hookGlow: !!hook.glow,
    sinkerColor: sinker.color,
    sinkerTrail: !!sinker.trail,
    baitColor: bait.color,
    rodSparkle: rod.sparkle ? rod.color : null,
  };
}
