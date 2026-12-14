import { rng } from '../render/draw';
import type { LevelDef, ThemeId, Zone } from '../engine/types';
import { LevelBuilder } from './builder';

/**
 * Endless Hop. A very long run stitched together from small, hand-made pieces.
 *
 * Every piece starts and ends with Pip running on flat ground, so any order of pieces is
 * possible to finish as long as each piece is. `endless.test.ts` proves that with the solver.
 */
export const ENDLESS_ID = 'endless-hop';
const BPM = 120;
const SPEED = 8;
/** Beats per world, and how many worlds before the (very distant) finish line. */
const ZONE_BEATS = 56;
const ZONES = 40;

const WORLDS: ReadonlyArray<{ name: string; theme: ThemeId; song: string }> = [
  { name: 'Sunny Start', theme: 'sunny', song: 'sunny' },
  { name: 'Candy Bounce', theme: 'candy', song: 'candy' },
  { name: 'Underwater Rush', theme: 'ocean', song: 'ocean' },
  { name: 'Jungle Jump', theme: 'jungle', song: 'jungle' },
  { name: 'Frosty Slide', theme: 'frost', song: 'frost' },
  { name: 'Dino Valley', theme: 'dino', song: 'dino' },
  { name: 'Neon Galaxy', theme: 'galaxy', song: 'galaxy' },
  { name: 'Cloud Castle', theme: 'cloud', song: 'cloud' },
];

export interface Piece {
  name: string;
  /** Length in beats, including the safe run-out at the end. */
  beats: number;
  /** 0 from the start; 1-3 join in as the run goes on. */
  level: 0 | 1 | 2 | 3;
  /** Big set pieces appear at most once per world. */
  special?: boolean;
  add(b: LevelBuilder, at: number): void;
}

const wave = (t: number) => 0.5 - 0.4 * Math.cos(t * Math.PI * 3);

export const PIECES: readonly Piece[] = [
  { name: 'one spike', beats: 3, level: 0, add: (b, at) => b.spikes(at).sparkArc(at) },
  { name: 'small gap', beats: 3, level: 0, add: (b, at) => b.gap(at, 2) },
  { name: 'two hops', beats: 5, level: 0, add: (b, at) => b.spikes(at).spikes(at + 2) },
  { name: 'wide gap', beats: 3, level: 1, add: (b, at) => b.gap(at, 3).sparkArc(at) },
  { name: 'double spike', beats: 3, level: 1, add: (b, at) => b.spikes(at, 2) },
  { name: 'ledge', beats: 6, level: 1, add: (b, at) => b.step(at, 9).sparkArc(at + 2.5, 1) },
  { name: 'low creature', beats: 4, level: 1, add: (b, at) => b.mover(b.apex(at + 1), 0.9, 0.35, 2, 'low') },
  { name: 'high creature', beats: 4, level: 1, add: (b, at) => b.mover(b.apex(at + 1), 2.4, 0.8, 2, 'high') },
  { name: 'ledge with spike', beats: 7, level: 2, add: (b, at) => b.step(at, 12).spikes(at + 2.6, 1, 1) },
  { name: 'gap then spikes', beats: 5, level: 2, add: (b, at) => b.gap(at, 3).spikes(at + 2, 2) },
  {
    name: 'three gaps',
    beats: 7,
    level: 2,
    add: (b, at) =>
      b
        .gap(at, 3)
        .gap(at + 2, 3)
        .gap(at + 4, 3),
  },
  { name: 'toadstool', beats: 5, level: 2, add: (b, at) => b.padAt(b.x(at)).gapAt(b.x(at) + 1.5, 5) },
  { name: 'steps', beats: 8, level: 3, add: (b, at) => b.step(at, 4, 1).blockAt(b.x(at) + 0.6 + b.jumpLength * 0.35 + 4, 0, 7, 2) },
  { name: 'ring', beats: 6, level: 3, add: (b, at) => b.gapAt(b.x(at) + 1.5, 7).orbAt(b.x(at) + 4.6, 1.8) },
  { name: 'spikes and creature', beats: 6, level: 3, add: (b, at) => b.spikes(at, 2).mover(b.apex(at + 2.5), 0.9, 0.35, 2, 'low') },
  {
    name: 'parasol',
    beats: 11,
    level: 1,
    special: true,
    add: (b, at) => {
      b.parasol(at, 9)
        .padAt(b.x(at + 2))
        .gapAt(b.x(at + 2) + 1.5, 12);
      for (let i = 0; i < 5; i++) b.sparkAt(b.x(at + 2) + 5 + i * 1.7, 4.3 - i * 0.42);
    },
  },
  { name: 'cloud ride', beats: 13, level: 1, special: true, add: (b, at) => b.ride(at, 11, wave) },
];

/** Builds a run. The same seed always gives the same run. */
export function buildEndless(seed: number, zoneCount = ZONES): LevelDef {
  const random = rng(seed);
  const b = new LevelBuilder(BPM, SPEED);
  const zones: Zone[] = [];
  let last = '';
  for (let z = 0; z < zoneCount; z++) {
    const start = z * ZONE_BEATS;
    zones.push({ from: b.x(start), ...WORLDS[z % WORLDS.length] });
    let at = start + 5;
    const end = start + ZONE_BEATS - 2;
    let special = random() < 0.75 ? Math.floor(start + 18 + random() * 12) : Infinity;
    let bubble = start + 8 + Math.floor(random() * 28);
    while (at < end - 3) {
      if (at >= bubble) {
        b.bubble(at - 0.5);
        bubble = Infinity;
        at += 1;
      }
      const wantSpecial = at >= special && z > 0;
      const level = Math.min(3, Math.floor((z * ZONE_BEATS + (at - start)) / 45));
      const options = PIECES.filter((p) => !!p.special === wantSpecial && p.level <= level && at + p.beats <= end && p.name !== last);
      if (wantSpecial) special = Infinity;
      if (!options.length) {
        if (wantSpecial) continue;
        break;
      }
      const piece = options[Math.floor(random() * options.length)];
      piece.add(b, at);
      last = piece.name;
      at += piece.beats;
    }
  }
  return b.build(
    { id: ENDLESS_ID, name: 'Endless Hop', tagline: 'How far can you go?', difficulty: 3, theme: zones[0].theme, song: zones[0].song },
    zoneCount * ZONE_BEATS,
    zones,
  );
}
