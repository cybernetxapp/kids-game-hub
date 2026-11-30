import { FISH, type FishDef } from '../data/fish';
import { RARITY } from '../data/rarity';
import type { Loadout } from './loadout';
import { weightedPick } from './rng';

/** Species that can swim at `depth` metres. */
export function speciesAt(depth: number): FishDef[] {
  return FISH.filter((f) => depth >= f.min && depth <= f.max);
}

/**
 * Chance weight of a species at a depth: rarity weight × bait bonus. Fish are a little less
 * likely right at the edges of their range so zone changes feel gradual.
 */
export function speciesWeight(f: FishDef, depth: number, zoneIndex: number, bait: Loadout['bait']): number {
  const span = f.max - f.min;
  const edge = Math.min(depth - f.min, f.max - depth) / Math.max(1, span * 0.12);
  const fade = 0.35 + 0.65 * Math.min(1, Math.max(0, edge));
  return RARITY[f.rarity].weight * bait(f.rarity, zoneIndex) * fade;
}

export function pickSpecies(depth: number, zoneIndex: number, rng: () => number, bait: Loadout['bait']): FishDef {
  const list = speciesAt(depth);
  if (!list.length) {
    // Should never happen with the shipped data, but never leave the sea empty.
    let best = FISH[0];
    let bestD = Infinity;
    for (const f of FISH) {
      const d = Math.min(Math.abs(depth - f.min), Math.abs(depth - f.max));
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  }
  return weightedPick(rng, list, (f) => speciesWeight(f, depth, zoneIndex, bait)) ?? list[0];
}
