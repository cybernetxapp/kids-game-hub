import type { FishDef } from '../data/fish';
import { placeById, residents, type Resident } from '../data/places';
import { RARITY } from '../data/rarity';
import type { PlaceId } from '../data/zones';
import type { Loadout } from './loadout';
import { weightedPick } from './rng';

/** Who can swim at `depth` metres in a place. */
export function residentsAt(depth: number, place: PlaceId = 'ocean'): Resident[] {
  return residents(place).filter((r) => depth >= r.min && depth <= r.max);
}

export const speciesAt = (depth: number, place: PlaceId = 'ocean'): FishDef[] => residentsAt(depth, place).map((r) => r.def);

/**
 * Chance weight at a depth: rarity × bait bonus. Fish are a little less likely right at the
 * edges of their range so zone changes feel gradual. Bait boosts zones of the place it is
 * used in. A fish from a bottle's clue turns up more often.
 */
function weight(r: Resident, depth: number, bait: Loadout['bait'], clue: string | null, place: PlaceId): number {
  const edge = Math.min(depth - r.min, r.max - depth) / Math.max(1, (r.max - r.min) * 0.12);
  const fade = 0.35 + 0.65 * Math.min(1, Math.max(0, edge));
  return RARITY[r.def.rarity].weight * bait(r.def.rarity, placeById(place).world.zoneIndexAtMetres(depth)) * fade * (r.def.id === clue ? 5 : 1);
}

export function pickSpecies(depth: number, rng: () => number, bait: Loadout['bait'], place: PlaceId = 'ocean', clue: string | null = null): FishDef {
  const list = residentsAt(depth, place);
  if (!list.length) {
    // Should never happen with the shipped data, but never leave the sea empty.
    const gap = (r: Resident) => Math.min(Math.abs(depth - r.min), Math.abs(depth - r.max));
    return residents(place).reduce((a, b) => (gap(b) < gap(a) ? b : a)).def;
  }
  return (weightedPick(rng, list, (r) => weight(r, depth, bait, clue, place)) ?? list[0]).def;
}
