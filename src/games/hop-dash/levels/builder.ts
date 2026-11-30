import { JUMP_AIR_TIME } from '../engine/constants';
import type { Difficulty, LevelDef, LevelObject, ThemeId } from '../engine/types';

export type CyclePoint = 'high' | 'low' | 'rising' | 'falling';

export interface LevelMeta {
  id: string;
  name: string;
  tagline: string;
  difficulty: Difficulty;
  theme: ThemeId;
  song: string;
}

/**
 * Helper for writing levels on the music's beat grid.
 *
 * Most helpers take a `beat`: the moment the player should TAP. The obstacle is placed so a
 * jump on that beat sails neatly over it, which is what makes the level feel in time with the
 * music. Raw helpers (`blockAt`, `spikeAt`...) take tile positions for anything custom.
 *
 * Pip runs at `speed` tiles per second, so one beat is `tilesPerBeat` tiles.
 */
export class LevelBuilder {
  readonly objects: LevelObject[] = [];
  readonly checkpoints: number[] = [];
  private readonly gaps: Array<[number, number]> = [];
  readonly tilesPerBeat: number;
  /** Horizontal distance of a full jump from flat ground. */
  readonly jumpLength: number;

  constructor(
    readonly bpm: number,
    readonly speed: number,
  ) {
    this.tilesPerBeat = (speed * 60) / bpm;
    this.jumpLength = speed * JUMP_AIR_TIME;
  }

  /** Pip's x (left edge) when the music reaches `beat`. */
  x(beat: number): number {
    return beat * this.tilesPerBeat;
  }

  /** x of Pip's centre at the top of a jump made on `beat`. */
  apex(beat: number): number {
    return this.x(beat) + 0.5 + this.jumpLength / 2;
  }

  // ---- Beat helpers ------------------------------------------------------

  /** A row of `n` spikes to jump over with a tap on `beat`. */
  spikes(beat: number, n = 1, y = 0, h = 1): this {
    const start = this.apex(beat) - n / 2;
    for (let i = 0; i < n; i++) this.spikeAt(start + i, y, h);
    return this;
  }

  /** A gap `w` tiles wide to jump over with a tap on `beat`. */
  gap(beat: number, w: number): this {
    const start = this.apex(beat) - w / 2;
    return this.gapAt(start, w);
  }

  /** A block to hop onto with a tap on `beat`, standing on `y`, `h` tall and `w` long. */
  step(beat: number, w: number, h = 1, y = 0): this {
    return this.blockAt(this.x(beat) + 0.6 + this.jumpLength * 0.35, y, w, h);
  }

  /** A star at the top of a jump made on `beat` from height `y`. */
  starOver(beat: number, y = 0, lift = 0): this {
    return this.starAt(this.apex(beat), y + 2.4 + lift);
  }

  /**
   * A moving hazard at tile `x`, bobbing around `yMid`. `when` sets where it is in its cycle at
   * the moment Pip reaches it: 'high' (run underneath), 'low' (jump over it), or
   * 'rising' / 'falling' (passing the middle).
   */
  mover(x: number, yMid: number, amp: number, period: number, when: CyclePoint, r = 0.55): this {
    return this.bobberAt(x, yMid, amp, period, this.phaseFor(x, period, when), r);
  }

  /** A moving platform starting at tile `x`; `when` is its cycle position as Pip reaches `x`. */
  lift(x: number, y: number, w: number, amp: number, period: number, when: CyclePoint): this {
    return this.platformAt(x, y, w, amp, period, this.phaseFor(x, period, when));
  }

  private phaseFor(x: number, period: number, when: CyclePoint): number {
    const arrivalBeat = (x - 0.5) / this.tilesPerBeat;
    const target = { rising: 0, high: 0.25, falling: 0.5, low: 0.75 }[when];
    return (((target - arrivalBeat / period) % 1) + 1) % 1;
  }

  checkpoint(beat: number): this {
    this.checkpoints.push(this.x(beat));
    return this;
  }

  sign(beat: number, text: string): this {
    this.objects.push({ type: 'sign', x: this.x(beat), text });
    return this;
  }

  // ---- Raw helpers (tile positions) --------------------------------------

  spikeAt(x: number, y = 0, h = 1): this {
    this.objects.push({ type: 'spike', x, y, h });
    return this;
  }

  blockAt(x: number, y: number, w: number, h = 1): this {
    this.objects.push({ type: 'block', x, y, w, h });
    return this;
  }

  gapAt(x: number, w: number): this {
    this.gaps.push([x, x + w]);
    return this;
  }

  starAt(x: number, y: number): this {
    this.objects.push({ type: 'star', x, y });
    return this;
  }

  padAt(x: number, y = 0): this {
    this.objects.push({ type: 'pad', x, y });
    return this;
  }

  orbAt(x: number, y: number): this {
    this.objects.push({ type: 'orb', x, y });
    return this;
  }

  platformAt(x: number, y: number, w: number, amp: number, period: number, phase = 0): this {
    this.objects.push({ type: 'platform', x, y, w, amp, period, phase });
    return this;
  }

  bobberAt(x: number, y: number, amp: number, period: number, phase = 0, r = 0.55): this {
    this.objects.push({ type: 'bobber', x, y, amp, period, phase, r });
    return this;
  }

  /** Finishes the level with the finish line at `finishBeat`. */
  build(meta: LevelMeta, finishBeat: number): LevelDef {
    const length = this.x(finishBeat);
    const gaps = [...this.gaps].sort((a, b) => a[0] - b[0]);
    const ground: Array<[number, number]> = [];
    let from = -40;
    for (const [a, b] of gaps) {
      if (a > from) ground.push([from, a]);
      from = Math.max(from, b);
    }
    ground.push([from, length + 80]);
    const stars = this.objects.filter((o) => o.type === 'star').length;
    if (stars !== 3) throw new Error(`${meta.id}: a level needs exactly 3 stars (has ${stars})`);
    return {
      ...meta,
      bpm: this.bpm,
      speed: this.speed,
      length,
      ground,
      objects: this.objects,
      checkpoints: this.checkpoints,
    };
  }
}
