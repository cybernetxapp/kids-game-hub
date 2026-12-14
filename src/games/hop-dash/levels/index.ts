import type { LevelDef } from '../engine/types';
import sunnyStart from './01-sunny-start';
import candyBounce from './02-candy-bounce';
import underwaterRush from './03-underwater-rush';
import jungleJump from './04-jungle-jump';
import neonGalaxy from './05-neon-galaxy';
import frostySlide from './06-frosty-slide';
import dinoValley from './07-dino-valley';
import cloudCastle from './08-cloud-castle';

/** Levels in play order. Add a level by writing a file and appending it here. */
export const LEVELS: readonly LevelDef[] = [
  sunnyStart,
  candyBounce,
  underwaterRush,
  jungleJump,
  neonGalaxy,
  frostySlide,
  dinoValley,
  cloudCastle,
];

export function levelIndex(id: string): number {
  return LEVELS.findIndex((l) => l.id === id);
}
