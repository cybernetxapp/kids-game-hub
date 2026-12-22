import { createContext, useContext } from 'react';
import type { GameSDK } from '@game-sdk';
import type { Sfx } from '../audio/Sound';
import type { RoomId, World } from './types';

export type Screen =
  | { name: 'menu' }
  | { name: 'street'; focusX?: number; celebrate?: string }
  | { name: 'studio'; residentId: string | null; tab?: StudioTab; back: Screen }
  | { name: 'house'; houseId: string; room: RoomId }
  | { name: 'exterior'; houseId: string; back: Screen }
  | { name: 'pick-resident'; purpose: 'wardrobe' | 'edit' };

export type StudioTab = 'skin' | 'eyes' | 'face' | 'hair' | 'tops' | 'bottoms' | 'dresses' | 'shoes' | 'outer' | 'acc' | 'special' | 'saved' | 'name';

export interface Game {
  sdk: GameSDK;
  world: World;
  update(fn: (w: World) => World): void;
  sfx(s: Sfx | string): void;
  go(s: Screen): void;
  calm: boolean;
  paused: boolean;
  /** nobody has touched the screen for a while */
  resting: boolean;
}

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const g = useContext(GameContext);
  if (!g) throw new Error('useGame outside GameContext');
  return g;
}
