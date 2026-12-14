import { useId } from 'react';
import type { Draw } from './animalKit';
import { JUNGLE_ANIMALS } from './animalsJungle';
import { OCEAN_ANIMALS } from './animalsOcean';
import { SAVANNAH_ANIMALS } from './animalsSavannah';
import { WOODLAND_ANIMALS } from './animalsWoodland';

/**
 * The 26 safari animals: original storybook-style SVG, drawn for Letter Safari.
 *
 * Every animal is built from layered groups with shared class names, so one set of CSS
 * animations brings them all to life (see game.css, "Animal behaviours"):
 *   .lsa-body  breathing / walking bob        .lsa-head  looking around, eating
 *   .lsa-eye   blinking                       .lsa-tail  wagging
 *   .lsa-legs  walking                        .lsa-extra wiggly bits (tentacles, ears)
 * Draw new animals in a 200 x 200 box with their feet near y = 185, facing right, using the
 * pieces in animalKit.tsx. Start every gradient or clip id with `u`.
 */
const ART: Record<string, Draw> = { ...SAVANNAH_ANIMALS, ...JUNGLE_ANIMALS, ...OCEAN_ANIMALS, ...WOODLAND_ANIMALS };

export const ANIMAL_ART_IDS = Object.keys(ART);

export type AnimalBehaviour = 'idle' | 'walk' | 'eat' | 'play' | 'celebrate' | 'look' | 'still';

/**
 * An animal. `silhouette` draws it as a dark shape (undiscovered animals in the book).
 * `behaviour` picks a CSS animation set; with reduced motion only blinking remains.
 */
export function AnimalArt({ id, silhouette = false, behaviour = 'idle', size, title }: { id: string; silhouette?: boolean; behaviour?: AnimalBehaviour; size?: number | string; title?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '') + id;
  const draw = ART[id];
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`lsa lsa--${behaviour}${silhouette ? ' lsa--silhouette' : ''}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g className="lsa-root">{draw ? draw(u) : null}</g>
    </svg>
  );
}
