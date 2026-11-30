import type { LevelDef } from '../engine/types';
import sunnyStart from './01-sunny-start';
import candyBounce from './02-candy-bounce';
import underwaterRush from './03-underwater-rush';
import jungleJump from './04-jungle-jump';
import neonGalaxy from './05-neon-galaxy';

/** Levels in play order. Add a level by writing a file and appending it here. */
export const LEVELS: readonly LevelDef[] = [sunnyStart, candyBounce, underwaterRush, jungleJump, neonGalaxy];

export function levelIndex(id: string): number {
  return LEVELS.findIndex((l) => l.id === id);
}
