/**
 * Kids Game Hub — Game SDK.
 *
 * The ONLY module games should import from the launcher:
 *   import { defineGame, defineReactGame, type GameSDK } from '@game-sdk';
 */
import type { GameDefinition } from '../types';

export type {
  AgeRange,
  GameCategory,
  GameCleanup,
  GameDefinition,
  GameModule,
  GameSDK,
  GameSection,
  GameSettings,
  GameStatus,
  Orientation,
  OrientationPreference,
  PlayerInfo,
  Unsubscribe,
} from '../types';
export { defineReactGame, type GameProps } from './defineReactGame';
export { createMockSdk, type MockSdk } from './mockSdk';
/** The grown-ups lock: numbers spelled out in words, to type as digits. Use it for any in-game grown-ups area. */
export { checkGateAnswer, createGateQuestion, GATE_LENGTH, type GateQuestion } from '../../settings/gateQuestion';
export { validateGameDefinition } from '../registry';

/** Identity helper that gives `game.config.ts` full type-checking and autocomplete. */
export function defineGame(definition: GameDefinition): GameDefinition {
  return definition;
}
